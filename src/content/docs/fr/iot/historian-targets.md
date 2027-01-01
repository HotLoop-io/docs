---
title: "Cibles de l'historien"
description: "Envoyez chaque mesure conservée par HotLoop aussi vers la base PostgreSQL, TimescaleDB, SQL Server, InfluxDB, MySQL ou MariaDB de l'usine."
---

HotLoop conserve son propre historique, et cela ne change pas. Mais une usine a déjà une base de données. Le service informatique la sauvegarde, la met à jour, y branche Power BI et en répond lors d'un audit, et personne ne va adopter la nôtre juste pour afficher une tendance. HotLoop écrit donc aussi l'historique dans la leur.

Chaque mesure que conserve l'historien intégré va vers chaque cible : les mêmes mesures, après la même bande morte, avec la même qualité. Ni plus, ni moins. Une tendance tracée depuis la cible et une tendance tracée dans HotLoop concordent, car ce sont les mêmes lignes.

Les cibles existent dans HotLoop IoT, Edge et Gateway. Pas dans le Relay : il n'a pas d'historique propre pour remettre une cible à niveau, et le rôle d'un relais est d'amener les mesures jusqu'à un Gateway, qui peut les écrire n'importe où.

Bases de données dans lesquelles HotLoop écrit :

| Type | Versions testées | <span class="sr-only">Détails</span> |
|---|---|---|
| PostgreSQL et TimescaleDB | PostgreSQL 16 avec TimescaleDB 2.30 | [ci-dessous](#postgresql-et-timescaledb) |
| Microsoft SQL Server | SQL Server 2025 CU9 | [ci-dessous](#microsoft-sql-server) |
| InfluxDB 2 et 3 | InfluxDB 2.9.1 et InfluxDB 3 Core 3.12.0 | [ci-dessous](#influxdb-2-et-3) |
| MySQL et MariaDB | MySQL 26.7.0 et MariaDB 13.0.2 | [ci-dessous](#mysql-et-mariadb) |
| API Kafka (flux d'événements) | Apache Kafka 4.4.0 et Redpanda 26.2.6 ; TLS mutuel, Kerberos, OAuth et registres Avro, JSON Schema et Protobuf sur Apache Kafka 4.4.0 | [ci-dessous](#api-kafka-flux-dévénements) |
| Amazon S3 et magasins compatibles S3 | Garage 2.4.1 (signé dans une région à lui) ; Amazon S3 lui-même vient ensuite | [ci-dessous](#amazon-s3-et-magasins-compatibles-s3) |
| Azure Event Hubs et Microsoft Fabric Eventstream | Apache Kafka 4.4.0 avec la connexion des services ; les services Azure eux-mêmes viennent ensuite | [ci-dessous](#azure-event-hubs-et-microsoft-fabric) |

## Ajoutez une cible

**Paramètres, Cibles de l'historien, Ajouter une cible**, ou `POST /api/historian/targets` (voir [l'API HTTP](/fr/iot/api/#cibles-de-lhistorien)). Réservé aux administrateurs, car une cible est un endroit où partent les données de l'usine, et choisir lequel est une décision d'administrateur. Toute personne qui peut lire les paramètres voit les cibles et l'état de chacune.

Une cible se compose d'un type, d'une adresse (`host` ou `host:port`), d'une base de données, d'une table et d'un identifiant de connexion. Le mot de passe est chiffré avec la même clé que les identifiants des appareils (`HOTLOOP_SECRET_KEY_FILE`, voir [Sauvegardes et restauration](/fr/iot/backup/)) et ne ressort jamais de l'API. Sans clé, une cible avec mot de passe est refusée : un identifiant de base de données en clair dans une sauvegarde est exactement ce que cette clé sert à empêcher.

HotLoop crée la table si elle n'existe pas. Si elle existe mais n'a pas été créée par HotLoop (elle n'a pas les six colonnes ci-dessous), la cible est indisponible et indique quelles colonnes manquent, au lieu de refuser chaque mesure une à une.

## Vérifiez ce qui arrive dans la table de la cible

Les six mêmes colonnes que l'historique propre de HotLoop, si bien qu'une requête écrite pour l'un lit l'autre :

| Colonne | <span class="sr-only">Détails</span> |
|---|---|
| `ts` | Moment où la mesure a été prise, en UTC, à la microseconde |
| `device_id` | L'appareil |
| `tag_name` | Le tag |
| `value` | Le nombre, ou vide pour une mesure de texte |
| `string_val` | Le texte, ou vide pour un nombre |
| `quality` | `good`, `bad` ou `uncertain` |

La clé primaire est `(device_id, tag_name, ts)`, appareil et tag en premier car une tendance demande un tag dans le temps. Cette clé explique aussi pourquoi envoyer une mesure deux fois est sans danger: cela donne une seule ligne. Le rattrapage ci-dessous s'appuie là-dessus.

## Ce qu'il advient des mesures quand une cible est en panne

C'est la partie qui compte, voici donc exactement ce qui se passe.

**L'interrogation ne l'attend jamais.** Les mesures vont vers une cible par une file en mémoire, aussi grande que celle de l'historien intégré (`HOTLOOP_HISTORIAN_QUEUE_SIZE`). Remettre une mesure ne bloque jamais. Une file pleine abandonne sa plus ancienne mesure pour faire de la place, la même règle que suit l'historien intégré, pour la même raison : une file sans limite sur un pod à mémoire limitée finit en OOM kill, et vous perdez alors l'arriéré, les données en direct et le processus. Une cible derrière un pare-feu qui avale chaque paquet est testée pour ne rien retenir : ni l'interrogation, ni l'historien intégré, ni un arrêt.

**Elle se remet à niveau à son retour.** Ce qui attendait dans la file part en premier. Ce que la file a dû abandonner part ensuite, depuis l'historique propre de HotLoop, qui contient déjà chacune de ces mesures. Il n'y a pas de seconde copie sur disque à dimensionner ni à remplir, et le rattrapage fonctionne aussi longtemps que HotLoop garde son historique (`HOTLOOP_HISTORIAN_RETENTION_DAYS`, 90 jours sauf changement de votre part), et non aussi longtemps qu'un tampon dure.

**Un redémarrage en cours de route n'oublie rien.** Ce qui est dû à une cible est une plage de temps inscrite dans sa ligne, pas un tas de mesures en mémoire. Un arrêt propre note exactement ce qui est dû. Un plantage ne le peut pas, donc dès qu'une cible tombe ou se met à perdre des mesures, HotLoop note où cela a commencé, sans borne de fin. Le démarrage suivant envoie tout à partir de là.

**Elle dit à voix haute ce qu'elle ne peut pas envoyer.** Deux choses ne peuvent pas être rattrapées, et les deux vont dans le journal système, avec leur nombre et le moment où elles ont été prises :

- Les mesures plus anciennes que la rétention de HotLoop au retour de la cible. Elles ont aussi disparu de HotLoop. Le journal nomme la plage exacte.
- Les mesures que la base de données de la cible refuse net : une valeur que sa colonne ne peut pas contenir, une contrainte check posée par quelqu'un sur la table. Le lot est scindé jusqu'à trouver les mesures refusées, si bien qu'une mauvaise mesure ne retient jamais les autres, et elles sont comptées comme refusées. C'est signalé au plus une fois par minute, car un tag que la base ne peut pas contenir est refusé à chaque interrogation.

Une base de données qui ne laisse pas du tout entrer HotLoop (mauvais mot de passe, pas de droit d'insertion, une colonne manquante dans la table) est **indisponible**, jamais « en refus ». Les mesures attendent, et dès que quelqu'un corrige le problème, elles arrivent. On n'abandonne qu'un refus portant sur les mesures elles-mêmes.

Chaque étape va dans le journal système, sous le sujet `historian/<id>` :

```
warning  Historian target plant-pg (Plant historian) is down: dial tcp 10.20.0.9:5432: connect: connection refused.
         Readings wait in memory, up to 50000 of them; past that they're sent from HotLoop's own history when it's back.
info     Historian target plant-pg is back after 41m12s down. What waited in memory goes first.
warning  Historian target plant-pg couldn't keep up, and its queue dropped readings taken between
         2026-10-03T10:12:40Z and 2026-10-03T10:43:19Z (182211 readings dropped since HotLoop started).
         They go out from HotLoop's own history next.
info     Historian target plant-pg caught up: 182211 readings taken between 2026-10-03T10:12:40Z and
         2026-10-03T10:43:19Z went out from HotLoop's own history.
```

La carte Paramètres montre la même chose en direct : l'état (`writing`, `catching up`, `down`, `off`), pourquoi la cible est indisponible, combien de mesures attendent et ce qui reste dû.

Le rattrapage attend une minute derrière la mesure la plus récente qui est due, et que l'historien intégré soit à jour, car une mesure encore dans cette file n'est pas encore dans la base. Lire au-delà la ferait sauter définitivement.

## Désactivez une cible, modifiez-la ou supprimez-la

Désactivée, une cible ne reçoit rien et on ne lui doit rien pour la durée de l'arrêt. Ce qu'on lui devait déjà reste dû. Une modification (nouveau mot de passe, nouvelle adresse) la relance avec les nouveaux paramètres, et ce qu'on lui devait reste dû. La supprimer fait oublier ce qu'on lui devait. Ce qu'elle contient déjà reste dans sa base de données.

Seul le HotLoop qui sert l'interface écrit vers les cibles. Un assistant `--mcp-stdio` qui tourne à côté ne le fait pas, sinon tout partirait en double.

## PostgreSQL et TimescaleDB

```json
{"id":"plant-pg","name":"Plant historian","kind":"postgres","address":"db.plant.local","database":"plant",
 "username":"hotloop","password":"...","useTls":true}
```

- Le port par défaut est 5432. La table par défaut est `hotloop_history`, et peut porter un schéma (`history.hotloop`). Le schéma doit exister.
- Si la base de données a l'extension TimescaleDB, la table créée par HotLoop est une hypertable sur `ts`. Si la conversion échoue, la table reste ordinaire, elle accepte toujours toutes les mesures, et le journal système dit pourquoi.
- L'identifiant doit pouvoir se connecter, créer la table la première fois (ou vous la créez, avec les six colonnes ci-dessus) et y insérer. Rien d'autre. Un identifiant qui peut lire la table mais pas y insérer donne une cible indisponible, pas une cible qui refuse des mesures.
- `useTls` vérifie le certificat du serveur (`sslmode=verify-full`). `insecureSkipVerify` chiffre sans le vérifier (`sslmode=require`). Sans `useTls`, la connexion n'est pas chiffrée (`sslmode=disable`).
- NaN et les infinis sont écrits tels quels : `double precision` les accepte.
- Les instructions ne sont pas préparées, donc un PgBouncer en mode transaction devant la base de données convient.

La table, si vous préférez la créer vous-même :

```sql
CREATE TABLE hotloop_history (
    ts         timestamptz      NOT NULL,
    device_id  text             NOT NULL,
    tag_name   text             NOT NULL,
    value      double precision,
    string_val text,
    quality    text             NOT NULL,
    PRIMARY KEY (device_id, tag_name, ts)
);
```

## Microsoft SQL Server

```json
{"id":"plant-sql","name":"Plant historian","kind":"sqlserver","address":"sql.plant.local","database":"plant",
 "username":"hotloop","password":"...","useTls":true}
```

- Le port par défaut est 1433, la table `hotloop_history` dans le schéma `dbo`. Un schéma placé devant (`history.hotloop`) est utilisé tel quel, et doit exister.
- La base de données doit exister. HotLoop crée la table, pas la base.
- La table créée par HotLoop a `ts` en `datetime2(6)`, les noms en `nvarchar`, `value` en `float`, `string_val` en `nvarchar(max)` et la clé primaire `(device_id, tag_name, ts)`. Cette clé explique qu'un nom de tag ne puisse pas dépasser 380 caractères, et qu'un nom plus long soit refusé comme mesure et signalé : une clé clusterisée peut faire 900 octets.
- L'identifiant doit pouvoir se connecter, créer la table la première fois (ou vous la créez, avec ces six colonnes) et y insérer. Un identifiant qui peut lire la table mais pas y insérer donne une cible indisponible, pas une cible qui refuse des mesures.
- **NaN et les infinis sont écrits avec leur heure et leur qualité, sans nombre.** Le `float` de SQL Server ne peut pas les contenir. La mesure est là, et `value` est NULL.
- SQL Server chiffre lui-même l'identifiant, donc le mot de passe ne circule jamais en clair. `useTls` chiffre aussi les mesures et vérifie le certificat du serveur ; `insecureSkipVerify` chiffre sans le vérifier.
- Une mesure déjà présente est ignorée, donc l'envoyer deux fois donne une seule ligne.

La table, si vous préférez la créer vous-même :

```sql
CREATE TABLE dbo.hotloop_history (
    ts         datetime2(6)  NOT NULL,
    device_id  nvarchar(64)  NOT NULL,
    tag_name   nvarchar(380) NOT NULL,
    value      float         NULL,
    string_val nvarchar(max) NULL,
    quality    varchar(16)   NOT NULL,
    CONSTRAINT PK_hotloop_history PRIMARY KEY CLUSTERED (device_id, tag_name, ts)
);
```

## MySQL et MariaDB

```json
{"id":"plant-mysql","name":"Plant historian","kind":"mysql","address":"mysql.plant.local","database":"plant",
 "username":"hotloop","password":"...","useTls":true}
```

Un seul type pour les deux : ils parlent le même protocole et acceptent ici les mêmes instructions, et les deux sont exécutés dans la suite de tests.

- Le port par défaut est 3306, la table `hotloop_history`. Un nom précédé de la base de données (`other.hotloop`) est utilisé tel quel. La base de données doit exister ; HotLoop crée la table, pas la base.
- La table créée par HotLoop est InnoDB, avec `ts` en `DATETIME(6)` en UTC, `value` en `DOUBLE`, `string_val` en `LONGTEXT` et la clé primaire `(device_id, tag_name, ts)`. Les noms sont en `utf8mb4_bin`, car les noms de tag de HotLoop sont sensibles à la casse et la collation par défaut des serveurs ne l'est pas : `Temp` et `TEMP` ne feraient qu'une clé. Cette clé explique qu'un nom de tag ne puisse pas dépasser 512 caractères, et qu'un nom plus long soit refusé comme mesure et signalé.
- **INSERT est le seul privilège nécessaire** une fois la table en place, et CREATE la première fois si vous préférez que HotLoop la crée. Il ne lit pas la table et n'utilise pas `ON DUPLICATE KEY UPDATE`, qui demanderait aussi UPDATE : une mesure déjà présente est un doublon sur la clé primaire, et elle est ignorée.
- **NaN et les infinis sont écrits avec leur heure et leur qualité, sans nombre.** `DOUBLE` ne peut pas les contenir. `value` est NULL.
- Un doublon sur un autre index unique ajouté par quelqu'un n'est pas la même mesure : elle est refusée et signalée, comme une contrainte check.
- `useTls` chiffre et vérifie le certificat du serveur ; `insecureSkipVerify` chiffre sans le vérifier. Sans `useTls`, le mot de passe ne circule quand même pas en clair (la connexion par défaut de MySQL 8 l'envoie chiffré avec la clé du serveur), mais quelqu'un placé au milieu pourrait remplacer cette clé, donc indiquez `useTls` pour tout ce qui n'est pas sur le réseau propre de l'usine.

La table, si vous préférez la créer vous-même :

```sql
CREATE TABLE hotloop_history (
    ts         DATETIME(6)  NOT NULL,
    device_id  VARCHAR(64)  CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL,
    tag_name   VARCHAR(512) CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL,
    value      DOUBLE       NULL,
    string_val LONGTEXT     CHARACTER SET utf8mb4 NULL,
    quality    VARCHAR(16)  NOT NULL,
    PRIMARY KEY (device_id, tag_name, ts)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
```

## InfluxDB 2 et 3

```json
{"id":"plant-influx","name":"Plant historian","kind":"influxdb","address":"influx.plant.local:8086",
 "org":"plant","database":"hotloop","password":"<an API token>","useTls":true}
```

La même cible parle à InfluxDB 2 comme à InfluxDB 3, en HTTP simple (`/api/v2/write`, line protocol, horodatages à la microseconde). Les deux y répondent, donc aucun pilote à figer et rien à choisir.

- Le port par défaut est 8086, celui d'InfluxDB 2. InfluxDB 3 écoute sur 8181 sauf changement, donc indiquez le port.
- `database` est le bucket. `org` est l'organisation d'InfluxDB 2, et InfluxDB 2 en exige une : sans elle, chaque écriture est un 400 qui le dit, et la cible est indisponible avec ce message. InfluxDB 3 n'a pas d'organisations, donc omettez-la.
- `password` est le jeton d'API. Il faut le droit d'écriture sur le bucket (InfluxDB 2) ou sur la base de données (InfluxDB 3). HotLoop ne crée pas le bucket. Un bucket absent donne un 404, ce qui est la cible indisponible, pas des mesures refusées. InfluxDB 3 crée une base de données quand on y écrit.
- `table` est la mesure (measurement), `hotloop_history` sauf indication contraire.
- Une mesure est un point. L'appareil et le tag sont des tags, donc chaque tag HotLoop est une série. Le nombre (`value`) ou le texte (`string_val`) et la qualité (`quality`) sont des champs. Envoyer une mesure deux fois l'écrase elle-même.
- **NaN et les infinis sont écrits avec leur heure et leur qualité, sans champ `value`.** Le line protocol ne permet pas de les écrire.
- InfluxDB fige le type d'un champ pour de bon (par shard dans la 2, par colonne dans la 3). Si autre chose a déjà écrit un nombre dans `string_val` ou du texte dans `value`, les mesures de HotLoop de l'autre type sont refusées, comptées et nommées dans le journal système, et le reste passe.
- Un 401 ou un 403 (un jeton inconnu ou sans droit d'écriture) est la cible indisponible, pas un refus : rien n'est jeté, et les mesures passent dès que le jeton est bon.
- `useTls` passe en `https` et vérifie le certificat ; `insecureSkipVerify` ne le vérifie pas.

### Depuis le chart

Un déploiement peut nommer son InfluxDB pour que personne ne l'ajoute dans Réglages. Dans le chart, c'est `historian.influx` : `address` (hôte:port), `database` (le bucket), `org` et `existingSecret`, qui contient le jeton d'API. Il est activé par défaut et attend une adresse, comme l'éditeur de bord attend un broker. Au démarrage, HotLoop crée une cible portant le nom de `historian.influx.id`. C'est `influxdb` sauf si vous le changez. Si la cible existe déjà, HotLoop la met à jour. Ce que le chart nomme, l'adresse, le bucket, l'organisation et le jeton, appartient au chart. Une cible désactivée dans Réglages reste désactivée. Le starter Unified namespace de l'App Store EmberNET les renseigne. Il utilise l'InfluxDB qu'il installe à côté de HotLoop et de Grafana. L'historique arrive ainsi là où Grafana le lit.

## API Kafka (flux d'événements)

Pas une base de données : un flux. Chaque mesure que conserve l'historien va vers un topic Kafka et, si vous lui donnez un second topic, il en va de même pour chaque ligne que HotLoop écrit dans son propre journal système (alarmes, appareils qui se connectent ou tombent, changements de configuration). Il parle l'API Kafka, donc Apache Kafka, Redpanda et tout autre serveur qui répond à ce protocole l'acceptent. La même file, le même rattrapage depuis l'historique propre de HotLoop, le même « un broker indisponible ne ralentit rien » que pour toute autre cible.

```json
{"id":"plant-stream","name":"Plant event stream","kind":"kafka","address":"kafka1.plant.local:9093,kafka2.plant.local:9093",
 "table":"hotloop.tags","username":"hotloop","password":"...","useTls":true,
 "options":{"sasl":"scram-sha-512","caCert":"-----BEGIN CERTIFICATE-----...","eventsTopic":"hotloop.events"}}
```

- `address` est une liste de brokers séparés par des virgules, port 9092 par défaut. Un seul suffit pour démarrer : le broker indique où sont les autres.
- `table` est le topic des mesures (`hotloop.tags` sauf indication contraire). `options.eventsTopic` est le topic des événements, `hotloop.events` quand vous ajoutez la cible depuis le formulaire ou l'omettez dans l'appel d'API, et vide pour aucun événement. Les deux ne peuvent pas être le même topic.
- HotLoop crée les topics s'ils n'existent pas, avec les partitions et la réplication par défaut du broker. Un identifiant qui ne peut pas les créer donne une cible indisponible avec la raison du broker, donc créez-les d'abord si le vôtre ne peut pas.
- `options.sasl` est `scram-sha-512`, `scram-sha-256` ou `plain`, avec le `username` et le `password`. PLAIN envoie le mot de passe tel quel, donc HotLoop le refuse sans `useTls`. Un identifiant que le broker rejette est **indisponible**, avec « the broker refused the login » dans l'état, jamais « refus de mesures ».
- `useTls` vérifie le certificat du broker. S'il a été signé par votre propre CA, placez la CA dans `options.caCert` au format PEM. `insecureSkipVerify` chiffre sans vérifier.
- Le TLS mutuel, Kerberos, OAuth et un registre de schémas se configurent de la même manière, dans les sections juste en dessous.

### Se connecter

Tout ce qui figure dans cette liste se trouve dans le même formulaire que le reste (Paramètres, Cibles de l'historien) et dans le même corps d'API. Les secrets s'écrivent et ne se relisent jamais : l'API dit lesquels sont stockés (`secretsSet`), et un secret omis dans une mise à jour reste tel quel, tandis que `""` l'efface. Ils sont scellés avec la clé de `HOTLOOP_SECRET_KEY_FILE`, comme le mot de passe.

**TLS mutuel.** Pour un broker qui demande un certificat à chaque client (`ssl.client.auth=required`). Mettez le certificat client, et toute chaîne derrière lui, dans `options.clientCert` au format PEM et sa clé dans `secrets.clientKey`. Cela fonctionne avec ou sans connexion SASL par-dessus, et demande `useTls`. Un broker qui veut un certificat et n'en reçoit pas est **down**, avec les mots du broker lui-même (`tls: certificate required`).

```json
{"kind":"kafka","address":"kafka.plant.local:9095","useTls":true,
 "options":{"caCert":"-----BEGIN CERTIFICATE-----...","clientCert":"-----BEGIN CERTIFICATE-----..."},
 "secrets":{"clientKey":"-----BEGIN PRIVATE KEY-----..."}}
```

**Kerberos (SASL/GSSAPI).** `options.sasl` vaut `gssapi`. `username` est le principal, `user` ou `user@REALM`. Donnez le realm dans `options.kerberosRealm` (ou écrivez-le dans le principal) et le KDC dans `options.kerberosKdc`, `host` ou `host:port` (88 sauf indication), et HotLoop écrit le `krb5.conf` ; ou collez un `krb5.conf` complet de votre cru dans `options.kerberosConfig`, qui l'emporte. Le nom de service du broker est `kafka` sauf si `options.kerberosService` dit autre chose, et le ticket que HotLoop demande est `service/broker-host`, avec l'hôte exactement tel que le broker l'annonce. Connectez-vous avec le `password`, ou avec un keytab dans `secrets.keytab` (le fichier keytab, en base64). Cela fonctionne sur TLS (`SASL_SSL`) et sans (`SASL_PLAINTEXT`). Un KDC qui refuse le principal met la cible **down**, avec la raison du KDC.

```json
{"kind":"kafka","address":"kafka.plant.local:9093","username":"hotloop","useTls":true,
 "options":{"sasl":"gssapi","kerberosRealm":"PLANT.EXAMPLE","kerberosKdc":"kdc.plant.local"},
 "secrets":{"keytab":"BQIAAAA..."}}
```

**OAuth (SASL/OAUTHBEARER).** `options.sasl` vaut `oauthbearer`. HotLoop est un client de votre fournisseur d'identité (Keycloak, Entra ID, Okta, tout ce qui a l'octroi par identifiants client) : `username` est l'identifiant client, `options.oauthTokenUrl` le point de terminaison du jeton, `secrets.oauthSecret` le secret client et `options.oauthScope` une portée facultative. HotLoop prend un jeton à la connexion et le garde jusqu'à ce qu'il soit sur le point d'expirer. Il demande `useTls`, parce qu'un jeton porteur vaut un mot de passe pour qui le lit. Un secret que le fournisseur d'identité refuse met la cible **down** avec sa réponse ; un jeton que le broker n'accepte pas relève du broker.

```json
{"kind":"kafka","address":"kafka.plant.local:9096","username":"hotloop-kafka","useTls":true,
 "options":{"sasl":"oauthbearer","oauthTokenUrl":"https://idp.plant.local/realms/plant/protocol/openid-connect/token"},
 "secrets":{"oauthSecret":"..."}}
```

### Écrire via un registre de schémas

Donnez `options.registryUrl` et les enregistrements portent leur schéma par numéro, comme les écrivent les sérialiseurs de Confluent, si bien que les consommateurs propres de Confluent, ksqlDB, Flink, Spark et kcat les lisent sans aucun code de notre part. Cela fonctionne avec tout registre qui parle l'API REST de Confluent : Confluent Schema Registry, Apicurio Registry (son adresse `/apis/ccompat/v7`), Karapace, celui de Redpanda.

- `options.registryFormat` vaut `avro` (la valeur par défaut dès qu'il y a une URL de registre), `json` (JSON Schema) ou `protobuf`.
- `options.registryUser` et `secrets.registryPassword` sont l'identifiant basique du registre, quand il en a un.
- HotLoop enregistre ses schémas sous `<topic>-value` (le nom de sujet par défaut du registre) chaque fois que la cible se connecte. Enregistrer ce que le registre contient déjà ne fait rien. Si le sujet contient un schéma avec lequel celui-ci n'est pas compatible, la cible est **down** avec les mots du registre, au lieu d'écrire des enregistrements que personne ne peut lire.
- Avec `https`, le `caCert` et `insecureSkipVerify` de la cible s'appliquent aussi au registre.

La valeur de chaque enregistrement est le format de fil : l'octet `0`, l'identifiant de schéma de 4 octets du registre (big endian), pour Protobuf l'index de message `0`, puis la charge : Avro binaire, Protobuf ou, pour JSON Schema, le même JSON que ci-dessus. La clé reste `deviceId/tag`. `content-type` dit `application/avro`, `application/x-protobuf` ou `application/json`.

Les schémas disent la même chose que le JSON, champ par champ. Une lecture est `ts` (`timestamp-micros` en Avro, `ts_micros` en Protobuf, une chaîne date-heure en JSON Schema), `deviceId`, `tag`, `value` (nullable), `text` (nullable), `nonFinite`, `quality` et `unit` ; un événement est `at`, `severity`, `category`, `subject`, `actor`, `message` et `detail`, qui est le JSON que la ligne portait comme texte en Avro et Protobuf. Un champ n'est jamais qu'ajouté, avec une valeur par défaut, si bien qu'un registre réglé sur la compatibilité ascendante continue de les accepter.

Avro est l'encodeur propre de HotLoop au-dessus de [hamba/avro](https://github.com/hamba/avro) (MIT) ; Protobuf est écrit avec l'encodage de fil de la bibliothèque protobuf de Go.

**Ce qui arrive sur le topic des mesures.** Un objet JSON par mesure, avec la clé `deviceId/tag` pour que les mesures d'un tag restent dans l'ordre sur une partition :

```json
{"ts":"2026-10-31T12:00:00.123456Z","deviceId":"press-01","tag":"Zone1_Temp","value":21.5,"quality":"good","unit":"°C"}
{"ts":"2026-10-31T12:00:00Z","deviceId":"press-01","tag":"Program","value":null,"text":"Grade A","quality":"good"}
{"ts":"2026-10-31T12:00:00Z","deviceId":"press-01","tag":"Speed","value":null,"nonFinite":"NaN","quality":"bad"}
```

Un nombre est `value` ; le texte est `text` avec `value` nul ; JSON ne peut pas porter NaN ni un infini, donc ceux-ci indiquent `nonFinite` (`NaN`, `+Inf`, `-Inf`) et `value` est nul. On ne fait qu'ajouter des champs à ce format, jamais le modifier. En-têtes : `hotloop-type: reading` et `content-type: application/json`. L'horodatage propre de l'enregistrement est le moment où il a été produit ; l'heure de la mesure est `ts`.

**Ce qui arrive sur le topic des événements.** Un objet JSON par ligne du journal système, avec son sujet comme clé (ou sa catégorie quand il n'en a pas), `hotloop-type: event` :

```json
{"at":"2026-10-31T12:00:00.456Z","severity":"warning","category":"alarm","subject":"press-01/Zone1_Temp",
 "actor":"system","message":"Zone 1 is over 250","detail":{"limit":250,"value":251.5}}
```

`detail` est le JSON que portait la ligne, en JSON, ou du texte quand ce n'était pas du JSON. Les lignes concernant les cibles de l'historien elles-mêmes sont exclues, sinon un broker indisponible signalerait sa propre panne à lui-même.

**C'est au moins une fois, et les événements sont au mieux.**
- Mesures: la livraison est acquittée par chaque réplica synchronisé, et le rattrapage après une panne recouvre ce qui était déjà parti, donc une mesure peut arriver deux fois. `deviceId`, `tag` et `ts` désignent un doublon; un consommateur qui y tient écarte la répétition. Une mesure qui n'atteint jamais le broker est due et envoyée depuis l'historique propre de HotLoop, comme pour une base de données.
- Les événements sont le flux en direct. Il n'existe pas d'historique à partir duquel les rattraper, donc un événement produit pendant l'absence du broker, ou au-delà d'un tampon plein, est perdu, et l'état de la cible le compte (`eventsLost`) et la carte Paramètres l'indique.
- Un broker qui disparaît au milieu d'une écriture rend la cible **indisponible** en 25 secondes, et les mesures de cette écriture sont dues. (franz-go attendrait sinon indéfiniment une écriture dont il ne peut pas prouver qu'elle n'est pas arrivée ; HotLoop le laisse abandonner, ce qui explique qu'un doublon soit possible.)
- Une mesure que le broker n'acceptera jamais (plus grosse que ce qu'un message peut être) est refusée isolément, comptée et nommée dans le journal système, et le reste de son lot part quand même.

## Azure Event Hubs et Microsoft Fabric

Des lectures vers Azure Event Hubs, et vers un Microsoft Fabric Eventstream par son point de terminaison personnalisé. Les deux répondent sur l'API Kafka au port 9093. Ce sont deux types, `eventhubs` et `fabric`. Tout ce qui précède vaut pour eux. C'est le même JSON sur le topic, la même file, le même rattrapage, le même au-moins-une-fois. Ce qu'ils règlent pour vous, c'est la connexion.

```json
{"id":"cloud","name":"Plant to Azure","kind":"eventhubs",
 "password":"Endpoint=sb://plant.servicebus.windows.net/;SharedAccessKeyName=send;SharedAccessKey=...;EntityPath=press-line"}
```

- Le mot de passe est la **chaîne de connexion** qu'Azure remet pour l'event hub. Elle se trouve sous Settings, Shared access policies. Pour Fabric, c'est le point de terminaison personnalisé de l'Eventstream, onglet Kafka. HotLoop lit le namespace dans `Endpoint=` et le hub dans `EntityPath=`, si bien que la chaîne seule suffit à faire une cible complète. Donnez aussi `address` (`name.servicebus.windows.net`) et `table` (le hub) quand la chaîne est celle du namespace. Elle n'a pas d'`EntityPath`.
- TLS est activé, la connexion est SASL PLAIN avec l'utilisateur `$ConnectionString`, et le port est le 9093. Rien de cela ne peut être changé sur ces types, et `insecureSkipVerify` est ignoré.
- **L'event hub doit exister.** Azure n'en crée pas quand un client Kafka le demande, donc HotLoop ne tente pas de le faire. Un hub absent, c'est la cible hors service, avec « there is no event hub named ... ». Elle se reconnecte seule dès que le hub est créé.
- Le flux du journal système (`eventsTopic`) est désactivé sauf si vous le réglez par l'API sur un second hub que vous avez créé.
- Le producteur demande à chaque réplique de confirmer et ne demande pas d'écriture idempotente. Une nouvelle tentative peut arriver deux fois, ce que le flux dit déjà : `deviceId`, `tag` et `ts` la nomment.
- Une stratégie d'accès partagé avec **Send** suffit. Un namespace de niveau Basic n'a aucun point de terminaison Kafka (limite d'Azure) : utilisez Standard ou supérieur.

**Vérifié :** la connexion, la chaîne de connexion, le hub manquant et tout le contrat de la cible (coupure, redémarrage, broker bloqué, rétention). La preuve est un vrai Apache Kafka 4.4.0 avec TLS, la connexion `$ConnectionString` et la création automatique de topics désactivée. **Ensuite :** le même contrat exécuté contre un namespace Azure Event Hubs et un Fabric Eventstream.

## Amazon S3 et magasins compatibles S3

Des lectures écrites sous forme d'objets dans Amazon S3, ou dans tout ce qui parle son API. Ce sont Garage (le magasin qu'EmberNET exploite lui-même), MinIO, Ceph, Wasabi et Cloudflare R2. Un objet par lot, du JSON délimité par des sauts de ligne, une lecture par ligne. C'est le même JSON que le type Kafka place sur un topic (voir plus haut). Ainsi, ce qui lit l'un lit l'autre. Athena, Fabric, Spark et DuckDB le lisent tel quel.

```json
{"id":"archive","name":"Plant archive","kind":"s3","address":"","database":"plant-archive","table":"hotloop",
 "username":"AKIA...","password":"<secret access key>","options":{"region":"us-east-2"}}
```

- `address` est le point de terminaison. Vide, cela signifie Amazon S3 dans `options.region` (`s3.us-east-2.amazonaws.com`, sur TLS). Un magasin à vous est `host:port`, avec `useTls` activé ou non selon sa configuration. Les points de terminaison d'Amazon sont adressés avec le bucket dans le nom d'hôte. Tous les autres l'ont dans le chemin, ce que veulent Garage et MinIO.
- `database` est le bucket et `table` est le dossier qu'il contient (`hotloop` sauf indication contraire). Le bucket doit exister : HotLoop n'en crée aucun.
- `username` est l'identifiant de la clé d'accès et `password` la clé d'accès secrète. La clé doit avoir `s3:PutObject` et `s3:ListBucket` (HotLoop regarde le bucket à la connexion, puis écrit).
- `options.region` est la région pour laquelle la requête est signée, `us-east-1` sauf indication contraire. Garage ne répond qu'à celle avec laquelle il a été configuré, et le dit.
- La CA d'un magasin dont le certificat est le sien va dans `options.caCert`, comme pour Kafka.

**À quoi ressemblent les clés :** `hotloop/dt=2026-12-06/hh=14/20261206T143000.123456Z-1a2b3c4d.jsonl`. Le dossier et l'heure sont ceux de la première lecture du lot (UTC). La fin est constituée de huit chiffres hexadécimaux du hachage du lot lui-même. Le même lot envoyé deux fois donne la même clé et se remplace lui-même. Le rattrapage après une coupure recouvre ce qui est parti en direct. Un lot qui ne fait que se recouvrir est un autre objet. Le flux est donc au-moins-une-fois, comme celui du type Kafka. `deviceId`, `tag` et `ts` nomment un doublon. Les dossiers `dt=` et `hh=` sont ce qu'Athena et Spark lisent comme partitions.

Une mauvaise clé met la cible hors service. Il en va de même d'un mauvais secret, d'une mauvaise région et d'un bucket absent. Le statut montre ce que S3 a dit. Il n'y a aucun SDK Amazon dans HotLoop. HotLoop signe lui-même les requêtes avec Signature Version 4. Le test confronte le signataire aux exemples résolus d'Amazon.

**Vérifié :** tout le contrat de la cible (coupure, redémarrage, magasin bloqué, rétention), les refus de connexion et de région, et chaque objet relu. La preuve est Garage 2.4.1. Le signataire est vérifié contre deux exemples tirés de la documentation d'Amazon. **Ensuite :** le même contrat exécuté contre Amazon S3 lui-même.

HotLoop parle l'API Kafka via [franz-go](https://github.com/twmb/franz-go) (BSD-3-Clause), avec son paquet Kerberos reposant sur [gokrb5](https://github.com/jcmturner/gokrb5) (sous licence permissive) et golang.org/x/oauth2 (BSD-3-Clause) pour le jeton OAuth, le tout cité dans `NOTICE`. Il a ajouté environ 5 MiB au binaire.

## Avec quoi il a été testé

Chaque type de cible a été exécuté contre la vraie base de données ou le vrai broker, à travers une panne réellement coupée puis rétablie : la cible finit par contenir exactement ce que contient HotLoop, un redémarrage pendant la panne se rattrape au démarrage suivant, et une cible qui se fige ne retient ni l'interrogation ni l'historien intégré.

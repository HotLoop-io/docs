---
title: "Cibles de l'historien"
description: "Envoyez chaque mesure conservée par HotLoop aussi vers la base PostgreSQL, TimescaleDB, SQL Server, InfluxDB, MySQL ou MariaDB de l'usine."
---

Votre usine a déjà une base de données. L'informatique la sauvegarde, la met à jour, y branche Power BI et en répond lors d'un audit. HotLoop garde aussi son propre historique, et cela ne change pas. Personne ne devrait adopter une seconde base pour obtenir une tendance : HotLoop écrit donc aussi l'historique dans la vôtre.

Chaque lecture que garde l'historien intégré va vers chaque cible. Ce sont les mêmes lectures, après la même bande morte, avec la même qualité. Une tendance tirée de la cible et une tendance tracée dans HotLoop concordent, parce que ce sont les mêmes lignes.

Les cibles existent dans HotLoop IoT, Edge et Gateway. Le Relay n'a pas d'historique propre dont rattraper une cible : son travail tout entier est d'amener les lectures à un Gateway, qui peut les écrire n'importe où.

HotLoop écrit dans ces bases de données :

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

Allez dans **Paramètres, Cibles d'historien, Ajouter une cible**, ou appelez `POST /api/historian/targets` (voir [l'API HTTP](/fr/iot/api/#cibles-de-lhistorien)). Seul un admin peut en ajouter une. Une cible est un endroit où vont les données de l'usine, et décider où est l'affaire d'un admin. Toute personne qui peut lire les paramètres voit les cibles et comment chacune se porte.

Une cible, c'est un type, une adresse (`host` ou `host:port`), une base de données, une table et un identifiant de connexion. HotLoop scelle le mot de passe avec la même clé que les identifiants d'appareils (`HOTLOOP_SECRET_KEY_FILE`, voir [Sauvegardes et restauration](/fr/iot/backup/)). L'API ne le renvoie jamais. Sans clé, une cible avec mot de passe est refusée. Cette clé existe justement pour qu'un identifiant de base de données n'apparaisse jamais en clair dans une sauvegarde.

HotLoop crée la table si elle n'existe pas. Si la table existe sans que HotLoop l'ait créée, et qu'il lui manque les six colonnes ci-dessous, la cible passe alors en panne et dit quelles colonnes manquent. C'est mieux que de refuser chaque mesure une par une.

## Vérifiez ce qui arrive dans la table de la cible

La table a les mêmes six colonnes que l'historique propre de HotLoop, si bien qu'une requête écrite pour l'une lit l'autre :

| Colonne | <span class="sr-only">Détails</span> |
|---|---|
| `ts` | Moment où la mesure a été prise, en UTC, à la microseconde |
| `device_id` | L'appareil |
| `tag_name` | Le tag |
| `value` | Le nombre, ou vide pour une mesure de texte |
| `string_val` | Le texte, ou vide pour un nombre |
| `quality` | `good`, `bad` ou `uncertain` |

La clé primaire est `(device_id, tag_name, ts)`. L'appareil et le tag viennent en premier, car une tendance demande un tag dans le temps. La clé explique aussi pourquoi envoyer une mesure deux fois est sans effet : c'est une seule ligne. Le rattrapage ci-dessous s'appuie là-dessus.

## Ce qu'il advient des mesures quand une cible est en panne

Voici exactement ce qui se passe quand une cible est en panne, car c'est la partie qui compte.

**L'acquisition n'attend jamais une cible.** Les mesures vont vers une cible par une file en mémoire, dimensionnée comme celle de l'historien intégré (`HOTLOOP_HISTORIAN_QUEUE_SIZE`). Remettre une mesure ne bloque jamais. Une file pleine rejette sa plus ancienne mesure pour faire de la place. L'historien intégré suit la même règle pour la même raison. Une file sans limite sur un pod à mémoire plafonnée finit en OOM kill : vous perdez l'arriéré, les données en direct et le processus. Une cible derrière un pare-feu qui avale chaque paquet est testée pour ne rien retenir. L'acquisition, l'historien intégré et un arrêt continuent leur chemin.

**Elle rattrape son retard au retour.** Ce qui attendait dans la file part d'abord. Viennent ensuite les mesures que la file a dû rejeter, reprises dans l'historique propre de HotLoop, qui les garde toutes. Vous ne dimensionnez aucune seconde copie sur disque et n'en remplissez aucune. Le rattrapage fonctionne tant que HotLoop garde son historique (`HOTLOOP_HISTORIAN_RETENTION_DAYS`, 90 jours par défaut).

**Un redémarrage au milieu n'oublie rien.** Ce qui est dû à une cible est une plage de temps écrite dans sa ligne, et non un tas de mesures en mémoire. Un arrêt propre écrit exactement ce qui est dû. Un plantage ne le peut pas, alors HotLoop note où les ennuis ont commencé, sans borne de fin. Il le fait à l'instant où une cible tombe ou se met à rejeter. Le démarrage suivant envoie tout depuis ce point.

**Elle dit à voix haute ce qu'elle ne peut pas envoyer.** Deux choses ne se rattrapent pas, et toutes deux vont dans le journal système, avec combien et quand :

- Les mesures plus anciennes que la rétention de HotLoop au retour de la cible. Elles ont disparu de HotLoop aussi, et le journal nomme la plage exacte.
- Les mesures que la base de la cible refuse net. Exemple : une valeur que sa colonne ne peut pas contenir, ou une contrainte de contrôle que quelqu'un a posée sur la table. HotLoop découpe le lot jusqu'à trouver les mesures que la base ne prendra pas. Une seule mauvaise mesure ne retient jamais les autres, et HotLoop les compte comme refusées. Il le signale au plus une fois par minute, car un tag que la base ne peut pas contenir est refusé à chaque scrutation.

Une base qui ne laisse pas du tout entrer HotLoop est **en panne**, jamais « en refus ». Cela couvre un mauvais mot de passe, l'absence de droit d'insertion et une colonne manquante dans la table. Les mesures attendent, et dès que quelqu'un corrige, elles arrivent. HotLoop n'abandonne une mesure que lorsque le refus tient à la mesure elle-même.

Une base qui accepte la connexion sans jamais répondre est **en panne** elle aussi, et HotLoop garde au plus trois tentatives en attente sur elle. Le statut dit pourquoi, et la tentative suivante part dès que l'une des trois se termine. Un boîtier d'usine dont la base reste bloquée toute une journée garde trois connexions ouvertes, toujours trois, sans pile qui grossit.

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

La carte des Paramètres montre la même chose en direct. Elle montre l'état (`writing`, `catching up`, `down`, `off`) et pourquoi la cible est en panne. Elle montre combien attend et ce qui reste dû.

Le rattrapage attend une minute derrière la mesure la plus récente qui lui est due. Il attend aussi que l'historien intégré ait suivi. Une mesure encore dans cette file n'est pas encore dans la base. La dépasser la ferait sauter pour de bon.

## Désactiver une cible, la modifier ou la supprimer

Désactivée, une cible ne reçoit rien et ne se voit rien devoir pour la période où elle est éteinte. Ce qui lui était déjà dû reste dû. Une modification (nouveau mot de passe, nouvelle adresse) repart de zéro avec les nouveaux réglages. Ce qui lui était dû reste dû. Supprimer une cible oublie ce qui lui était dû, et ce qu'elle détient déjà reste dans sa base.

Seul le HotLoop qui sert l'interface écrit vers les cibles. Un assistant `--mcp-stdio` qui tourne à côté ne le fait pas, car tout partirait en double.

## PostgreSQL et TimescaleDB

```json
{"id":"plant-pg","name":"Plant historian","kind":"postgres","address":"db.plant.local","database":"plant",
 "username":"hotloop","password":"...","useTls":true}
```

- Le port vaut 5432 par défaut, et la table `hotloop_history`. La table peut porter un schéma (`history.hotloop`), qui doit exister.
- Si la base a l'extension TimescaleDB, la table que crée HotLoop est une hypertable sur `ts`. Si en faire une échoue, la table reste simple et accepte toutes les lectures, et le journal système dit pourquoi.
- L'identifiant doit pouvoir se connecter, créer la table la première fois et y insérer. Vous pouvez créer la table vous-même, avec les six colonnes ci-dessus. L'identifiant n'a besoin de rien de plus. Un identifiant qui peut lire la table mais pas y insérer est une cible en panne, pas une cible qui refuse des lectures.
- `useTls` vérifie le certificat du serveur (`sslmode=verify-full`), tandis que `insecureSkipVerify` chiffre sans le vérifier (`sslmode=require`). Sans `useTls`, la connexion n'est pas chiffrée (`sslmode=disable`).
- NaN et les infinis entrent tels quels, parce que `double precision` les contient.
- Les instructions ne sont pas préparées, si bien qu'un PgBouncer en mode transaction devant la base convient.

Voici la table, si vous préférez la créer vous-même :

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

- Le port vaut 1433 par défaut, et la table `hotloop_history` dans le schéma `dbo`. Un schéma devant (`history.hotloop`) est utilisé tel quel et doit exister.
- La base doit exister, parce que HotLoop crée la table et non la base.
- La table que crée HotLoop a `ts` en `datetime2(6)` et les noms en `nvarchar`. Elle a `value` en `float` et `string_val` en `nvarchar(max)`. La clé primaire est `(device_id, tag_name, ts)`. Cette clé explique qu'un nom de tag puisse faire 380 caractères au plus. HotLoop refuse un nom plus long comme lecture et le dit, parce qu'une clé clusterisée peut faire 900 octets.
- L'identifiant doit pouvoir se connecter, créer la table la première fois et y insérer. Vous pouvez créer la table vous-même, avec ces six colonnes. Un identifiant qui peut lire la table mais pas y insérer est une cible en panne, pas une cible qui refuse des lectures.
- **NaN et les infinis entrent avec leur heure et leur qualité et sans nombre.** Le `float` de SQL Server ne peut pas les contenir : la lecture est là et `value` est NULL.
- SQL Server chiffre lui-même l'identifiant : le mot de passe ne circule donc jamais en clair. `useTls` chiffre aussi les lectures et vérifie le certificat du serveur. `insecureSkipVerify` chiffre sans le vérifier.
- Une lecture déjà présente est sautée : l'envoyer deux fois donne une seule ligne.

Voici la table, si vous préférez la créer vous-même :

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

Un seul type couvre les deux. Ils parlent le même protocole et prennent ici les mêmes instructions, et les deux passent dans la suite de tests.

- Le port vaut 3306 par défaut, et la table `hotloop_history`. Un nom précédé de la base (`other.hotloop`) est utilisé tel quel. La base doit exister, parce que HotLoop crée la table et non la base.
- La table que crée HotLoop est InnoDB. Son `ts` est un `DATETIME(6)` en UTC, son `value` un `DOUBLE` et son `string_val` un `LONGTEXT`. La clé primaire est `(device_id, tag_name, ts)`. Les noms sont `utf8mb4_bin`. Les noms de tags de HotLoop distinguent la casse et le classement par défaut des serveurs ne le fait pas : `Temp` et `TEMP` seraient une seule clé. Cette clé explique qu'un nom de tag puisse faire 512 caractères au plus. HotLoop refuse un nom plus long comme lecture et le dit.
- **INSERT est le seul privilège nécessaire** une fois la table là. Ajoutez CREATE la première fois si vous préférez que HotLoop crée la table. HotLoop ne lit pas la table et n'utilise pas `ON DUPLICATE KEY UPDATE`, qui exigerait aussi UPDATE. Une lecture déjà présente est un doublon sur la clé primaire, et HotLoop la saute.
- **NaN et les infinis entrent avec leur heure et leur qualité et sans nombre.** `DOUBLE` ne peut pas les contenir : `value` est donc NULL.
- Un doublon sur un autre index unique qu'on a ajouté n'est pas la même lecture. HotLoop le refuse et le dit, comme une contrainte de vérification.
- `useTls` chiffre et vérifie le certificat du serveur, tandis que `insecureSkipVerify` chiffre sans le vérifier. Sans `useTls`, le mot de passe ne circule quand même pas en clair : la connexion par défaut de MySQL 8 l'envoie chiffré avec la clé du serveur. Quiconque se trouve au milieu peut toutefois échanger cette clé : dites `useTls` pour tout ce qui n'est pas sur le câblage propre de l'usine.

Voici la table, si vous préférez la créer vous-même :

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

Une cible parle à InfluxDB 2 et InfluxDB 3, en HTTP simple (`/api/v2/write`, protocole de ligne, horodatages en microsecondes). Les deux y répondent : il n'y a donc aucun pilote à figer et rien à choisir.

- Le port vaut 8086 par défaut, celui d'InfluxDB 2. InfluxDB 3 écoute sur 8181 sauf changement : donnez donc le port.
- `database` est le bucket. `org` est l'organisation d'InfluxDB 2, et InfluxDB 2 en veut une. Sans elle, chaque écriture est un 400 qui le dit, et la cible est en panne avec ce message. InfluxDB 3 n'a pas d'organisations : omettez-la.
- `password` est le jeton d'API, et il lui faut l'écriture sur le bucket (InfluxDB 2) ou sur la base (InfluxDB 3). HotLoop ne crée pas le bucket. Un bucket qui n'existe pas est un 404, ce qui signifie cible en panne et non lectures refusées. InfluxDB 3 crée une base quand on y écrit.
- `table` est la mesure, `hotloop_history` sauf indication contraire.
- Une lecture est un point. L'appareil et le tag sont des tags : chaque tag de HotLoop est donc une série. Le nombre (`value`) ou le texte (`string_val`) et la qualité (`quality`) sont des champs. Envoyer une lecture deux fois l'écrase elle-même.
- **NaN et les infinis entrent avec leur heure et leur qualité et sans champ `value`.** Le protocole de ligne ne peut pas les écrire.
- InfluxDB fige le type d'un champ pour de bon (par shard dans la 2, par colonne dans la 3). Supposez que quelque chose d'autre ait déjà écrit un nombre dans `string_val` ou du texte dans `value` : les lectures de HotLoop de l'autre sorte sont alors refusées, comptées et nommées dans le journal système. Le reste entre.
- Un 401 ou 403 est une cible en panne et non un refus : il désigne un jeton que HotLoop ne connaît pas, ou qui ne peut pas écrire. HotLoop ne jette rien, et les lectures entrent dès que le jeton est bon.
- `useTls` passe en `https` et vérifie le certificat, et `insecureSkipVerify` ne le vérifie pas.

### Depuis le chart

Un déploiement peut nommer son InfluxDB, si bien que personne n'a à l'ajouter dans Réglages. Dans le chart, c'est `historian.influx` : `address` (hôte:port), `database` (le bucket), `org`, et `existingSecret` contenant le jeton d'API. Il est activé par défaut et attend une adresse, comme le publieur d'Edge attend un broker. Au démarrage, HotLoop crée une cible nommée par `historian.influx.id`, soit `influxdb` sauf changement. Si la cible existe déjà, HotLoop la met à jour.

Le chart possède ce qu'il nomme : l'adresse, le bucket, l'organisation et le jeton. Une cible qu'on a désactivée dans Réglages reste désactivée. Le démarrage Unified namespace du Store EmberNET les remplit. Il utilise l'InfluxDB qu'il installe à côté de HotLoop et de Grafana, si bien que l'historique atterrit là où Grafana lit.

## API Kafka (flux d'événements)

Une cible Kafka est un flux et non une base de données. Chaque lecture que garde l'historien va vers un topic Kafka. Donnez-lui un second topic, et chaque ligne que HotLoop écrit dans son propre journal système y va aussi : alarmes, appareils qui montent et tombent, changements de configuration. Elle parle l'API Kafka : Apache Kafka, Redpanda et tout ce qui répond à ce protocole l'acceptent. Elle utilise la même file et le même rattrapage depuis l'historique propre de HotLoop que toute autre cible. Elle fait aussi la même promesse : un broker en panne ne ralentit rien.

```json
{"id":"plant-stream","name":"Plant event stream","kind":"kafka","address":"kafka1.plant.local:9093,kafka2.plant.local:9093",
 "table":"hotloop.tags","username":"hotloop","password":"...","useTls":true,
 "options":{"sasl":"scram-sha-512","caCert":"-----BEGIN CERTIFICATE-----...","eventsTopic":"hotloop.events"}}
```

- `address` est une liste de brokers, séparés par des virgules, port 9092 sauf indication. Un seul suffit pour démarrer, parce que le broker dit où sont les autres.
- `table` est le topic des lectures (`hotloop.tags` sauf indication contraire). `options.eventsTopic` est le topic des événements : c'est `hotloop.events` quand vous ajoutez la cible par le formulaire ou l'omettez dans l'appel d'API, et vide pour aucun événement. Les deux ne peuvent pas être le même topic.
- HotLoop crée les topics s'ils n'existent pas, avec les partitions et la réplication par défaut du broker. Un identifiant qui ne peut pas les créer est une cible en panne avec la raison du broker. Créez d'abord les topics si le vôtre ne peut pas.
- `options.sasl` vaut `scram-sha-512`, `scram-sha-256` ou `plain`, avec `username` et `password`. PLAIN envoie le mot de passe tel quel : HotLoop le refuse donc sans `useTls`. Un identifiant que le broker refuse est **en panne**, avec « the broker refused the login » dans l'état. Ce n'est jamais « refuse des lectures ».
- `useTls` vérifie le certificat du broker, et un certificat de votre propre CA va dans `options.caCert` au format PEM. `insecureSkipVerify` chiffre sans vérifier.
- TLS mutuel, Kerberos, OAuth et un registre de schémas se configurent de la même façon, dans les sections ci-dessous.

### Se connecter

Tout ici se trouve sur le même formulaire que le reste (Réglages, Cibles d'historien), et dans le même corps d'API. HotLoop écrit les secrets et ne les relit jamais, et l'API dit lesquels sont stockés (`secretsSet`). Un secret omis d'une mise à jour reste tel quel, et `""` l'efface. HotLoop les scelle avec la clé de `HOTLOOP_SECRET_KEY_FILE`, comme le mot de passe.

**TLS mutuel.** À utiliser pour un broker qui demande un certificat à chaque client (`ssl.client.auth=required`). Mettez le certificat client, et toute chaîne derrière lui, dans `options.clientCert` au format PEM. Mettez sa clé dans `secrets.clientKey`. Il fonctionne avec ou sans identifiant SASL par-dessus, et exige `useTls`. Un broker qui veut un certificat et n'en reçoit aucun est **en panne**, avec ses propres mots (`tls: certificate required`).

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

**OAuth (SASL/OAUTHBEARER).** Mettez `options.sasl` à `oauthbearer`. HotLoop est un client de votre fournisseur d'identité, et tout ce qui accepte l'octroi par identifiants de client convient (Keycloak, Entra ID, Okta). `username` est l'id client et `options.oauthTokenUrl` est le endpoint de jeton. `secrets.oauthSecret` est le secret client, et `options.oauthScope` est une portée facultative. HotLoop prend un jeton quand une connexion s'ouvre et le garde jusqu'à ce qu'il soit sur le point d'expirer. Il exige `useTls`, parce qu'un jeton porteur vaut un mot de passe pour qui le lit. Un secret que le fournisseur d'identité refuse est **en panne** avec sa réponse. Un jeton que le broker n'accepte pas, c'est l'affaire du broker.

```json
{"kind":"kafka","address":"kafka.plant.local:9096","username":"hotloop-kafka","useTls":true,
 "options":{"sasl":"oauthbearer","oauthTokenUrl":"https://idp.plant.local/realms/plant/protocol/openid-connect/token"},
 "secrets":{"oauthSecret":"..."}}
```

### Écrire via un registre de schémas

Donnez `options.registryUrl` et les enregistrements portent leur schéma par numéro, comme les écrivent les sérialiseurs de Confluent, si bien que les consommateurs propres de Confluent, ksqlDB, Flink, Spark et kcat les lisent sans aucun code de notre part. Cela fonctionne avec tout registre qui parle l'API REST de Confluent : Confluent Schema Registry, Apicurio Registry (son adresse `/apis/ccompat/v7`), Karapace, celui de Redpanda.

- `options.registryFormat` vaut `avro` (par défaut dès qu'il y a une URL de registre), `json` (JSON Schema) ou `protobuf`.
- `options.registryUser` et `secrets.registryPassword` sont l'identifiant de base du registre, quand il en a un.
- HotLoop enregistre ses schémas sous `<topic>-value` (le nommage de sujet par défaut du registre) à chaque connexion de la cible. Enregistrer ce que le registre détient déjà ne fait rien. Si le sujet détient un schéma avec lequel celui-ci entre en conflit, la cible est **en panne** avec les mots du registre. Elle n'écrit aucun enregistrement que personne ne peut lire.
- Avec `https`, le `caCert` et `insecureSkipVerify` de la cible s'appliquent aussi au registre.

La valeur de chaque enregistrement est le format de fil : l'octet `0`, l'identifiant de schéma de 4 octets du registre (big endian), pour Protobuf l'index de message `0`, puis la charge : Avro binaire, Protobuf ou, pour JSON Schema, le même JSON que ci-dessus. La clé reste `deviceId/tag`. `content-type` dit `application/avro`, `application/x-protobuf` ou `application/json`.

Les schémas disent la même chose que le JSON, champ par champ. Une lecture est `ts` (`timestamp-micros` en Avro, `ts_micros` en Protobuf, une chaîne date-heure en JSON Schema), `deviceId`, `tag`, `value` (nullable), `text` (nullable), `nonFinite`, `quality` et `unit` ; un événement est `at`, `severity`, `category`, `subject`, `actor`, `message` et `detail`, qui est le JSON que la ligne portait comme texte en Avro et Protobuf. Un champ n'est jamais qu'ajouté, avec une valeur par défaut, si bien qu'un registre réglé sur la compatibilité ascendante continue de les accepter.

Avro est l'encodeur propre de HotLoop au-dessus de [hamba/avro](https://github.com/hamba/avro) (MIT) ; Protobuf est écrit avec l'encodage de fil de la bibliothèque protobuf de Go.

**Ce qui arrive sur le topic des lectures.** HotLoop écrit un objet JSON par lecture. La clé est `deviceId/tag`, si bien que les lectures d'un tag restent dans l'ordre sur une partition :

```json
{"ts":"2026-10-31T12:00:00.123456Z","deviceId":"press-01","tag":"Zone1_Temp","value":21.5,"quality":"good","unit":"°C"}
{"ts":"2026-10-31T12:00:00Z","deviceId":"press-01","tag":"Program","value":null,"text":"Grade A","quality":"good"}
{"ts":"2026-10-31T12:00:00Z","deviceId":"press-01","tag":"Speed","value":null,"nonFinite":"NaN","quality":"bad"}
```

Un nombre est `value`, et un texte est `text` avec `value` nul. JSON ne peut pas porter NaN ni un infini : ceux-ci disent `nonFinite` (`NaN`, `+Inf`, `-Inf`) et `value` est nul. HotLoop ne fait qu'ajouter un champ à cela et n'en change jamais un. Les en-têtes sont `hotloop-type: reading` et `content-type: application/json`. L'horodatage propre de l'enregistrement est le moment où il a été produit, et l'heure de la lecture est `ts`.

**Ce qui arrive sur le topic des événements.** HotLoop écrit un objet JSON par ligne du journal système. La clé est son sujet, ou sa catégorie quand il n'en a pas, et l'en-tête est `hotloop-type: event` :

```json
{"at":"2026-10-31T12:00:00.456Z","severity":"warning","category":"alarm","subject":"press-01/Zone1_Temp",
 "actor":"system","message":"Zone 1 is over 250","detail":{"limit":250,"value":251.5}}
```

`detail` est le JSON que portait la ligne, sous forme de JSON, ou du texte quand ce n'était pas du JSON. HotLoop laisse de côté les lignes sur les cibles d'historien elles-mêmes, parce qu'un broker en panne se signalerait en panne à lui-même.

**Les lectures sont au moins une fois, et les événements au mieux.**

- Lectures : toutes les répliques synchronisées du broker accusent la livraison. Le rattrapage après une panne recoupe ce qui est parti avant : une lecture peut donc arriver deux fois. `deviceId`, `tag` et `ts` nomment un doublon, et un consommateur que cela intéresse écarte la répétition. Une lecture qui n'atteint jamais le broker est due et renvoyée depuis l'historique propre de HotLoop, comme pour une base de données.
- Événements : c'est le flux en direct, sans historique dont rattraper. Un événement produit pendant que le broker est absent, ou au-delà d'un tampon plein, est perdu. L'état de la cible le compte (`eventsLost`), et la carte des Réglages le dit.
- Un broker qui disparaît au milieu d'une écriture met la cible **en panne** en 25 secondes. Les lectures de cette écriture sont dues. franz-go attendrait sinon indéfiniment une écriture dont il ne peut prouver qu'elle n'est pas arrivée. HotLoop le laisse renoncer, et c'est pourquoi un doublon est possible.
- Une lecture plus grosse que ce qu'un message peut être est une lecture que le broker ne prendra jamais. HotLoop la refuse de lui-même, la compte et la nomme dans le journal système. Le reste de son lot part quand même.

## Azure Event Hubs et Microsoft Fabric

Envoyez des lectures vers Azure Event Hubs, ou vers un Eventstream Microsoft Fabric par son endpoint personnalisé. Les deux répondent à l'API Kafka au port 9093. Ce sont deux types, `eventhubs` et `fabric`. Tout ce qui précède s'applique : le JSON sur le topic, la file, le rattrapage et la promesse au moins une fois sont les mêmes. Ce qu'ils fixent pour vous, c'est la connexion.

```json
{"id":"cloud","name":"Plant to Azure","kind":"eventhubs",
 "password":"Endpoint=sb://plant.servicebus.windows.net/;SharedAccessKeyName=send;SharedAccessKey=...;EntityPath=press-line"}
```

- Le mot de passe est la **chaîne de connexion** qu'Azure donne pour l'event hub. Elle se trouve sous Réglages, Politiques d'accès partagé. Pour Fabric, c'est le endpoint personnalisé de l'Eventstream, onglet Kafka. HotLoop lit l'espace de noms dans `Endpoint=` et le hub dans `EntityPath=` : la chaîne seule suffit donc à faire une cible entière. Donnez aussi `address` (`name.servicebus.windows.net`) et `table` (le hub) quand la chaîne est celle de l'espace de noms et n'a pas d'`EntityPath`.
- TLS est activé, la connexion est SASL PLAIN avec l'utilisateur `$ConnectionString`, et le port est 9093. Rien de cela ne peut être changé sur ces types, et `insecureSkipVerify` est ignoré.
- **L'event hub doit exister.** Azure n'en crée pas quand un client Kafka le demande : HotLoop n'essaie donc pas. Un hub qui n'existe pas est la cible en panne, avec « there is no event hub named ... ». Elle se connecte toute seule une fois le hub créé.
- Le flux du journal système (`eventsTopic`) est désactivé sauf si vous le réglez par l'API sur un second hub que vous avez créé.
- Le producteur demande à chaque réplica de confirmer. Il ne demande pas d'écriture idempotente. Une nouvelle tentative peut arriver deux fois, ce que le flux dit déjà : `deviceId`, `tag` et `ts` la nomment.
- Une politique d'accès partagé avec **Send** suffit. Un espace de noms de niveau Basic n'a aucun endpoint Kafka (limite d'Azure) : utilisez Standard ou plus.

**Vérifié :** la connexion, la chaîne de connexion, le hub manquant et le contrat de la cible, contre Apache Kafka 4.4.0. Le contrat couvre la panne, le redémarrage, le broker bloqué et la rétention. Le broker tournait avec TLS, la connexion `$ConnectionString` et la création automatique de topics désactivée. **Ensuite :** le même contrat contre un espace de noms Azure Event Hubs et un Eventstream Fabric.

## Amazon S3 et magasins compatibles S3

Vous pouvez écrire des lectures sous forme d'objets vers Amazon S3 ou tout ce qui parle son API : Garage (le stockage qu'EmberNET exploite lui-même), MinIO, Ceph, Wasabi et Cloudflare R2. Chaque lot est un objet JSON délimité par des sauts de ligne, une lecture par ligne. C'est le même JSON que le type Kafka met sur un topic (voir plus haut) : ce qui lit l'un lit l'autre, et Athena, Fabric, Spark et DuckDB le lisent tel quel.

```json
{"id":"archive","name":"Plant archive","kind":"s3","address":"","database":"plant-archive","table":"hotloop",
 "username":"AKIA...","password":"<secret access key>","options":{"region":"us-east-2"}}
```

- `address` est le endpoint. Vide veut dire Amazon S3 dans `options.region` (`s3.us-east-2.amazonaws.com`, en TLS). Un stockage à vous est `host:port`, avec `useTls` activé ou non selon sa configuration. Les endpoints propres d'Amazon mettent le bucket dans le nom d'hôte. Tous les autres le mettent dans le chemin, ce que veulent Garage et MinIO.
- `database` est le bucket et `table` le dossier qu'il contient (`hotloop` sauf indication contraire). Le bucket doit exister, parce que HotLoop n'en crée aucun.
- `username` est l'id de clé d'accès et `password` la clé d'accès secrète. La clé exige `s3:PutObject` et `s3:ListBucket`, parce que HotLoop regarde le bucket à la connexion, et écrit.
- `options.region` est la région pour laquelle la requête est signée, `us-east-1` sauf indication contraire. Garage ne répond qu'à celle avec laquelle il a été configuré, et le dit.
- La CA d'un stockage à certificat propre va dans `options.caCert`, comme pour Kafka.

**À quoi ressemblent les clés :** `hotloop/dt=2026-12-06/hh=14/20261206T143000.123456Z-1a2b3c4d.jsonl`. Le dossier et l'heure sont ceux de la première lecture du lot (UTC). La fin est huit chiffres hexadécimaux du hachage du lot lui-même. Le même lot envoyé deux fois donne la même clé et se remplace. Le rattrapage après une panne recoupe ce qui est parti en direct. Un lot qui ne fait que recouper est un autre objet : le flux est donc au moins une fois, comme celui du type Kafka. `deviceId`, `tag` et `ts` nomment un doublon. Les dossiers `dt=` et `hh=` sont ce qu'Athena et Spark lisent comme partitions.

Une mauvaise clé est la cible en panne. Il en va de même d'un mauvais secret, d'une mauvaise région et d'un bucket absent. L'état dit ce que S3 a dit. Aucun SDK Amazon n'est dans HotLoop : HotLoop signe lui-même les requêtes avec la Signature Version 4, et son test tient le signataire aux exemples travaillés d'Amazon.

**Vérifié :** tout le contrat de la cible, les refus de connexion et de région, et chaque objet relu, contre Garage 2.4.1. Le contrat couvre la panne, le redémarrage, le stockage bloqué et la rétention. Le signataire a été vérifié contre deux exemples de la documentation d'Amazon. **Ensuite :** le même contrat contre Amazon S3 lui-même.

HotLoop parle l'API Kafka via [franz-go](https://github.com/twmb/franz-go) (BSD-3-Clause), avec son paquet Kerberos reposant sur [gokrb5](https://github.com/jcmturner/gokrb5) (sous licence permissive) et golang.org/x/oauth2 (BSD-3-Clause) pour le jeton OAuth, le tout cité dans `NOTICE`. Il a ajouté environ 5 MiB au binaire.

## Avec quoi il a été testé

Chaque type de cible a été exécuté contre la vraie base de données ou le vrai broker, à travers une panne réellement coupée puis rétablie : la cible finit par contenir exactement ce que contient HotLoop, un redémarrage pendant la panne se rattrape au démarrage suivant, et une cible qui se fige ne retient ni l'interrogation ni l'historien intégré.

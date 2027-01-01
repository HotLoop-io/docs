---
title: "Sauvegardes et restauration"
description: "Prenez des instantanés logiques de la base, restaurez-les avec une garde contre un schéma plus récent, et sauvegardez à part la clé des mots de passe."
---

:::note[Couvre aussi ce qui arrive]
Cette page couvre aussi quelques éléments plus récents que HotLoop core 4.33.1, la dernière version. Certaines parties peuvent ne pas figurer dans ce que vous avez installé. Les [notes de version](/fr/releases/) disent ce qui a changé.
:::

HotLoop sauvegarde les données de votre usine chaque jour et les restaure d'une seule commande. Un disque mort vous coûte alors une restauration, pas une reconstruction. Depuis la 4.12.0, il prend des instantanés logiques de l'historien, limités aux données des tables, et les restaure. Les sauvegardes sont activées par défaut, chaque jour (`HOTLOOP_BACKUP_ENABLED`, `HOTLOOP_BACKUP_INTERVAL` 24h), dans le binaire comme dans le chart Helm. Elles vont sous `HOTLOOP_BACKUP_DIR`, qui vaut par défaut `backups` dans le répertoire de données de HotLoop, soit `HOTLOOP_DATA_DIR`, sinon `/data` s'il est inscriptible, sinon `~/.local/share/hotloop`. Un déploiement sans volume de sauvegarde configuré n'écrit donc jamais de sauvegardes en silence dans le système de fichiers éphémère d'un conteneur.

## Ce que vous apporte une sauvegarde

Une sauvegarde est un instantané de chaque ligne de chaque table de données utilisateur. Chaque sauvegarde est un répertoire avec un fichier par table et un petit `manifest.json`. Le manifeste contient la version de HotLoop, les migrations que la base avait appliquées et l'horodatage, ainsi que le nombre de lignes de chaque table et ses colonnes avec leurs types.

## Où s'arrêtent les sauvegardes et où commence votre propre plan

- **Pas `pg_dump`/`pg_restore`.** L'image d'exécution du Gateway (`gcr.io/distroless/static-debian12:nonroot`) est volontairement un binaire statique et rien d'autre : ni shell, ni gestionnaire de paquets, ni binaire externe d'aucune sorte. Tout passe ici par la même connexion à la base que l'application détient déjà.
- **Pas une sauvegarde du schéma.** Le schéma est reconstruit automatiquement à chaque démarrage (`HOTLOOP_DB_MIGRATE`, activé par défaut). Une sauvegarde ne capture que les *données* des tables, et une restauration suppose toujours que le schéma a d'abord été reconstruit par ces migrations.
- **Pas de récupération à un instant donné.** Il n'y a ni archivage WAL ni réplication continue : une sauvegarde est un instantané du moment où elle a tourné. Tout ce qui est écrit après elle et avant la suivante n'est pas couvert.
- **Pas de stockage hors de la machine.** Le répertoire de sauvegarde (`HOTLOOP_BACKUP_DIR`, adossé au PVC `backup.persistence` du chart) reste un seul volume dans le même cluster. Mettre les sauvegardes sur un stockage durable, répliqué ou hors ligne est l'affaire de l'exploitant : copiez le volume vers un stockage objet, prenez un instantané du PVC, ou utilisez ce que votre infrastructure fournit. HotLoop considère le stockage durable comme la responsabilité de l'infrastructure et ne réinvente pas un adaptateur multi-cloud pour cela.

## Protégez les fichiers de sauvegarde

Les fichiers de sauvegarde sont sensibles. Le fichier `users.copy` contient les hachages bcrypt des mots de passe et des PIN kiosque. `sessions.copy` et `write_audit.copy` contiennent les enregistrements de sessions et la piste d'audit des écritures. Les fichiers sont créés en mode `0640` (le répertoire de sauvegarde en `0750`). Un fichier déjà présent est une erreur, jamais écrasé. C'est un plancher, pas un substitut à la protection du volume : gardez le volume de sauvegarde sur un stockage chiffré au repos et limitez qui et quoi peut le lire. Donnez le même soin à toute copie hors de la machine.

Le fichier `devices.copy` contient l'adresse et la configuration de protocole de chaque appareil, telles que stockées, y compris les identifiants avec lesquels les drivers se connectent. Leur lisibilité dépend de la clé, plus bas. Depuis la 4.15.1, l'API masque chaque identifiant d'appareil à chaque rôle, admin compris, mais un fichier de sauvegarde n'est pas derrière l'API. Voir [Authentification et utilisateurs](/fr/iot/authentication/#où-les-identifiants-restent-en-clair).

## Identifiants d'appareils et clé secrète

Une sauvegarde se copie sur un portable, un partage et un ticket : les identifiants qu'elle contient sont donc chiffrés. La clé n'est jamais dans la base ni dans une sauvegarde.

- **Avec `HOTLOOP_SECRET_KEY_FILE` défini** (le chart le définit, avec une clé qu'il génère à l'installation et conserve à travers les mises à niveau et les désinstallations), chaque identifiant à clé est chiffré dans la base. Cela couvre le `password` des appareils OPC UA, CODESYS, MQTT, HTTP, MTConnect et UniFi, le `community` et les phrases secrètes des appareils SNMP, les valeurs d'en-tête HTTP et MTConnect comme les clés d'API, le mot de passe de chaque autre broker MQTT que la découverte écoute, et le mot de passe de chaque cible d'historien. `devices.copy`, `mqtt_sources.copy` et `historian_targets.copy` contiennent le texte chiffré. Le manifeste liste la clé utilisée sous `secretKeyIds` : un identifiant, jamais la clé.
- **Sans elle**, ces identifiants restent dans la base et dans `devices.copy` en clair, et HotLoop le dit dans son journal de démarrage. Sans clé, vous ne pouvez pas enregistrer de consoles UniFi, de brokers MQTT avec mot de passe ni de cibles d'historien avec mot de passe. Définissez-en une et redémarrez : tout ce qui est déjà stocké est chiffré à ce démarrage.
- **Un identifiant écrit dans une URL ou dans un texte est scellé lui aussi** : `mqtt://user:pass@host`, une valeur de requête `?token=` ou `?api_key=`, ou un `body` HTTP qui mentionne un mot de passe. L'adresse ou l'option d'un appareil qui en contient un est scellée en entier, et les drivers la récupèrent exactement comme saisie. Une URL sans rien de secret reste lisible. Sans clé, ces valeurs sont en clair comme le reste, et le journal de démarrage le dit. Avec une clé, tout ce qui est déjà stocké est scellé à ce démarrage. L'option password reste le meilleur endroit pour en mettre un.

**La restauration exige la même clé.** `--restore-from` vérifie le manifeste avant de charger une ligne, et refuse une sauvegarde chiffrée avec une clé que le HotLoop qui restaure n'a pas. L'erreur nomme la clé qu'il lui faut. Restaurez avec ce fichier de clé monté. Si la clé est perdue pour de bon, ajoutez `--restore-keep-unreadable-credentials` : tout le reste revient. Chaque appareil dont l'identifiant ne peut pas être ouvert reste à l'arrêt, en disant de quelle clé il a besoin, jusqu'à ce que quelqu'un saisisse de nouveau l'identifiant. Une sauvegarde faite avant l'existence d'une clé se restaure n'importe où, et ses identifiants sont chiffrés dès la fin de la restauration.

**Gardez la clé là où la sauvegarde n'est pas.** Une clé stockée à côté de ses sauvegardes ne protège rien. Avec le chart, c'est le Secret `<release>-secret-key`, que vous sauvegardez séparément, comme le reste des secrets du cluster.

## Ce qui est sauvegardé, et dans quel ordre

Chaque table de données utilisateur, dans l'ordre de dépendance des clés étrangères (une table vient toujours après toutes les tables vers lesquelles pointent ses propres clés étrangères) :

```
devices → tags → tag_latest → alarm_definitions → alarm_state →
alarm_events → automations → automation_runs → blueprints → scripts → script_runs →
recipes → recipe_versions → recipe_applications → events → write_audit →
settings → users → sessions → user_certificates → energy_meters → energy_meter_state →
energy_buckets → fleet_members → report_definitions →
report_runs → entity_state_log → tag_history
```

Cette liste est abrégée, et `backup.Tables` est la liste complète, avec les tables d'entités et d'équipements et `entity_last_state`. Le `entity_state_log` du journal est partitionné par mois dans les deux modes d'historique. Il passe juste avant `tag_history`, la seule table plus grosse. Une restauration charge ses lignes avant que ses partitions mensuelles n'existent : elles atterrissent dans sa partition par défaut. Au démarrage d'un Gateway qui enregistre, la maintenance du journal crée les partitions du mois dernier et de ce mois-ci autour des lignes qui leur appartiennent, et supprime les lignes plus anciennes de la partition par défaut à mesure qu'elles dépassent la rétention : la rétention atteint ainsi chaque ligne restaurée. Voir [Journal](/fr/iot/logbook/).

Les scripts reviennent avec leur historique. Une exécution que la sauvegarde a saisie en cours de route revient `running`. Le premier démarrage du Gateway la marque annulée, `interrupted by restart`, comme une exécution coupée par un plantage, car rien ne reprend une exécution. Voir [Scripts](/fr/iot/scripts/).

Les recettes reviennent avec chaque version et chaque application. Une application que la sauvegarde a saisie à mi-chemin revient `applying`. Le premier démarrage du Gateway la marque `failed`, avec son identifiant d'appel dans l'audit des écritures, car rien n'en reprend une et rien n'en annule une. Voir [Recettes de consigne](/fr/iot/recipes/).

`schema_migrations` est exclue délibérément : `store.Migrate` la reconstruit, ainsi que le DDL de chaque table, à partir des migrations intégrées. C'est la seule entrée de `backup.ExcludedTables`, qui consigne pourquoi chaque table exclue l'est.

La liste est tenue à la main, et c'est ainsi qu'une table peut être ajoutée par une migration puis silencieusement absente de toutes les sauvegardes. Deux tests s'en prémunissent, et les deux s'exécutent contre une vraie base de données dans les deux modes de stockage. Les tables des rapports planifiés (`report_definitions`, `report_runs`) sont les premières tables ajoutées sous ces garde-fous. Les fichiers de sortie des rapports sont sur le volume des rapports et ne font pas partie d'une sauvegarde de base de données. `tag_history` est chargée en dernier à la restauration : elle n'a pas de clé étrangère propre et c'est de loin la plus grande table, si bien que chaque petite table de configuration échoue vite, si elle doit échouer, avant même que cette longue étape ne commence.

**`settings` a une exception délibérée.** La ligne `history_mode` est écrite par `store.ensureHistorySchema` lui-même, une seule fois, à l'instant où `Migrate` construit un schéma à partir de rien : elle enregistre si *ce serveur* a construit `tag_history` comme hypertable TimescaleDB ou comme table partitionnée native, ce qui est un fait sur la base contre laquelle `Migrate` vient de tourner, pas sur l'usine. Elle est exclue de la sauvegarde comme de la restauration de `settings` : restaurer sur une cible aux capacités différentes (ou même sur un `Migrate` tout frais contre le même genre de serveur) la décision historique d'une installation source réécrirait cette ligne pour décrire une forme que la cible n'a pas réellement. Le `Migrate` de la cible a déjà fait le bon choix avant que `Restore` ne regarde `settings`, et ce choix est laissé tel quel.

## Prendre une sauvegarde à la demande

- `POST /api/backup` (`backup.run`, réservé aux administrateurs) fait une sauvegarde immédiatement et renvoie le manifeste.
- `GET /api/backup` (`backup.read`, réservé aux administrateurs) liste ce qui se trouve sur le volume de sauvegarde : nom, taille sur disque, et manifeste (liste des tables, nombre de lignes, version de HotLoop, horodatage) de chacune.

Les deux sont réservés à l'admin par omission du rôle operator, le même resserrement que `fleet.restart`/`fleet.config`/`notify.test` appliquent déjà à d'autres actions opérationnelles, « à faire maintenant » ou d'administration. Les nombres de lignes d'une liste de sauvegardes, `users` et `sessions` compris, relèvent plus du diagnostic d'administration que des lectures d'atelier (appareils, tags, alarmes) que le rôle operator est censé voir : `backup.read` n'a donc pas été ramené à une permission plus basse comme le sont certaines lectures. C'est un jugement, pas une contrainte technique, et il pourra être revu quand un vrai flux de travail d'opérateur en aura besoin.

## Planifier les sauvegardes et fixer leur durée de conservation

`HOTLOOP_BACKUP_INTERVAL` (par exemple `24h`) lance une sauvegarde à intervalle fixe. C'est volontairement un simple intervalle, pas un analyseur d'expressions cron, parce que le besoin réaliste est « sauvegarde ça de temps en temps » et que ce projet ne construit rien pour un besoin que personne n'a encore. Le laisser vide (ou `0`) désactive le planificateur ; le endpoint à la demande fonctionne toujours, pour un opérateur ou un cron externe qui préfère le déclencher lui-même.

`HOTLOOP_BACKUP_RETAIN` (par défaut `7`) conserve les N répertoires de sauvegarde les plus récents et supprime les plus anciens après chaque sauvegarde réussie. `0` ou moins conserve tout, un choix que l'exploitant doit faire délibérément sur un petit volume.

## Restaurer une sauvegarde

**Sur un Gateway en marche, un administrateur restaure par l'API ou MCP.** `POST /api/backup/{name}/restore` (`backup.restore`, réservé aux administrateurs) et l'outil MCP `restore_backup` prennent un nom de la liste des sauvegardes. Chaque table que porte la sauvegarde est vidée puis chargée depuis elle en une seule transaction, si bien qu'une sauvegarde que le schéma ne peut pas contenir, ou un échec en cours de route, laisse la base exactement comme elle était. Au commit, les identifiants d'appareils stockés sont scellés avec la clé de ce HotLoop et le runtime se recharge sur l'usine restaurée. Un corps facultatif, `{"keepUnreadableCredentials": true}`, restaure une sauvegarde dont les identifiants sont scellés avec une clé que ce HotLoop n'a pas ; chacun de ces appareils redemande alors ses identifiants. La table des sessions fait partie de la sauvegarde, donc les personnes connectées reviennent comme elles l'étaient à sa prise.

Sur une machine neuve, ou sans rien qui tourne, la même restauration est une option du binaire, lancée une fois sur une base vide fraîchement migrée :

```sh
hotloop --restore-from=/data/backups/20260918T220000Z
```

Un standby fait la même chose à chaque démarrage avec `--restore-latest-if-empty=/data/backups` : il charge la sauvegarde la plus récente du répertoire seulement quand la base ne contient rien de ces données, et sort avec 0 sans rien toucher quand elle en contient, quand le répertoire n'a pas encore de sauvegarde ou quand la plus récente est encore en cours d'arrivée (une sauvegarde compte une fois son manifeste présent, et le manifeste est écrit en dernier). Une sauvegarde qu'il ne peut pas charger, issue d'un schéma plus récent ou scellée avec une clé que ce HotLoop n'a pas, est une erreur et le pod ne démarre pas vide. Le chart l'exécute comme conteneur d'initialisation quand `backup.restoreLatestIfEmpty` vaut true, ce qu'EmberCORE active sur la seconde installation d'une paire de redondance.

Ce que cela fait, dans l'ordre :

1. Charge la configuration et se connecte à la base de données exactement comme un démarrage ordinaire : `store.Open` exécute les mêmes migrations et construit le schéma dans lequel la restauration va charger les données.
2. **Refuse une sauvegarde qu'elle ne peut pas charger sans rien perdre** : une réalisée avec un schéma plus récent que celui de cette base de données, ou une avec une table ou une colonne que cette version n'a plus. Les deux sont vérifiés avant de charger une seule ligne. Voir « Restaurer vers une version différente » ci-dessous.
3. **L'option refuse si une table cible contient déjà des données** au-delà de ce que `Migrate` vient de semer (l'unique ligne `history_mode` de `settings`), si bien qu'une table avec ne serait-ce qu'une ligne existante arrête toute la restauration avant tout `COPY FROM STDIN`. La route de l'API est le moyen de restaurer sur une base qui contient des données.
4. Charge chaque table, dans l'ordre de dépendance, dans une seule transaction, dans les colonnes que nomme le manifeste.
5. Réinitialise la séquence sous-jacente de chaque table dont la clé primaire est `bigserial` (`tags`, `alarm_events`, `automation_runs`, `events`, `write_audit`, `sessions`) à un de plus que le plus haut identifiant restauré : `COPY FROM STDIN` charge des valeurs d'identifiant explicites sans toucher à la séquence, donc l'omettre ferait entrer en collision la toute prochaine insertion ordinaire avec une ligne restaurée.
6. Recompte chaque table et compare au nombre de lignes du manifeste, dans la même transaction toujours ouverte.
7. Valide seulement quand chaque compte correspond. Une différence, ou toute erreur à une étape antérieure, annule toute la transaction : la base cible reste exactement aussi vide qu'on l'a trouvée, jamais chargée à moitié.
8. Se termine. Rien d'autre ne démarre dans le processus : ni planificateur d'interrogation, ni moteur d'alarmes, ni serveur d'API. Une restauration n'a besoin d'aucun d'eux, et démarrer l'exécution contre une base de données en cours de restauration serait un danger en soi.

### Passer à PostgreSQL 17

Cette sauvegarde est faite par l'application en cours d'exécution, via sa connexion à la base de données en cours d'exécution, elle ne peut donc pas être la sauvegarde du passage de PostgreSQL 16 à 17 : ce passage a lieu avant le démarrage de la base de données. La sécurité de la mise à niveau elle-même est qu'elle n'écrit jamais dans le répertoire PostgreSQL 16, qu'elle garde intact sous `pgdata.pg16` (la page k3s et Helm, « PostgreSQL 17 »). Faites tout de même cette sauvegarde sur l'ancienne version avant de mettre à niveau, car c'est la copie qui vit hors de la machine. La restaurer dans la nouvelle base de données est la restauration ordinaire ci-dessous : elle transporte des lignes, pas le moteur, donc la version majeure qui les a écrites lui est indifférente.

### Restaurer vers une version différente

La version avec laquelle vous restaurez est rarement celle qui a fait la sauvegarde. La sauvegarde a été faite il y a des mois avec ce qui tournait alors, et la machine que vous reconstruisez exécute celle d'aujourd'hui. Voici donc ce qui se restaure sur quoi.

**Une ancienne sauvegarde sur un HotLoop plus récent : oui.** C'est le cas qui compte, et il est testé depuis tous les niveaux de schéma qui ont existé, de `0001_core` à aujourd'hui, sur TimescaleDB et sur PostgreSQL simple, avec l'application démarrée ensuite.

- Chaque manifeste consigne les colonnes de chaque table, noms et types. La restauration charge chaque fichier exactement dans ces colonnes, par nom. Une colonne ajoutée depuis la sauvegarde prend sa valeur par défaut. `entity_id`, `service` et `call_id` de `write_audit` reviennent vides sur chaque ligne d'audit antérieure aux services d'entités, ce qui est ce que ces lignes étaient : de simples écritures de tags.
- Une table ajoutée depuis la sauvegarde reste vide, et l'application remplit ce qu'elle peut au démarrage. La première synchronisation du registre d'entités donne à chaque tag restauré son entité de lecture, à chaque tag armé son entité de commande et à chaque définition d'alarme son entité d'alarme, avec les noms que le registre leur aurait donnés. Les appareils d'une sauvegarde antérieure à l'arbre des équipements y sont placés selon le texte de leur site, zone et ligne pendant la restauration elle-même, comme la mise à niveau les y a placés. Ce qui n'a jamais été dans la sauvegarde ne peut pas revenir : libellés, entités composites, et noms d'entités qu'un opérateur a personnalisés après la sauvegarde.

**Une sauvegarde plus récente sur un HotLoop plus ancien : non, refusée.** Le manifeste consigne chaque migration appliquée à la base de données de la sauvegarde. S'il en contient une que cette base de données n'a jamais exécutée, la restauration s'arrête avant de charger une ligne et le dit :

```
refusing to restore: this backup was taken by HotLoop <its version> with the
database schema at <its newest migration>, which is newer than this database's
schema at <this database's newest migration> (HotLoop <this version>). ...
Restore it with HotLoop <its version> or a later release
```

« Plus récente » désigne des migrations, pas des chaînes de version. Une chaîne de version dit quel binaire a fait la sauvegarde, et les builds de développement, les versions candidates et les branches de correctif font de leur comparaison une supposition. Les migrations disent ce qu'était réellement le schéma, et elles sont comparées comme un ensemble, donc une migration manquante est repérée où qu'elle tombe dans l'ordre. Les versions figurent dans le message parce que la version est ce sur quoi vous pouvez agir : avec quelle version restaurer.

**Une sauvegarde avec une colonne que cette version n'a plus : refusée, par nom.** Le jour où une migration supprime, renomme ou change le type d'une colonne, une sauvegarde antérieure contient des données pour lesquelles la nouvelle table n'a pas de place. La restauration ne devine pas. Elle nomme chacune de ces colonnes, dans toutes les tables, avant de charger quoi que ce soit :

- une colonne que la table en cours n'a pas est refusée, sauf si `backup.columnRenames` l'associe à son nouveau nom. Une migration qui renomme une colonne ajoute cette entrée, et un test restaurant une sauvegarde antérieure, dans le même changement. Il n'y a aucun renommage aujourd'hui, donc la table est vide ;
- une colonne dont le type a changé est refusée. Le COPY binaire ne transporte pas de types, donc les octets seraient lus comme le nouveau type ou rejetés en cours de route ;
- une colonne que la table en cours a ajoutée en `NOT NULL` sans valeur par défaut est refusée, parce que rien ne peut la remplir.

La sortie est la même pour les trois : restaurer avec la version qui a fait la sauvegarde, puis mettre à niveau cette base de données sur place, ce qui est la manière dont la migration était prévue pour rencontrer ces données.

Charger par nom couvre aussi le changement que personne ne remarque : une colonne supprimée puis rajoutée, ou une table reconstruite, de sorte que les colonnes se retrouvent dans un autre ordre. Charger par position mettrait les valeurs d'une colonne dans une autre sans erreur chaque fois que les types concordent. Par nom, chacune tombe où elle doit.

**Les sauvegardes faites avant que les manifestes ne consignent tout cela** (toute sauvegarde faite avant cette version) n'ont ni listes de colonnes ni schéma. Elles se restaurent quand même :

- Sans listes de colonnes, la restauration se rabat sur la position. Un fichier avec moins de colonnes que la table va dans les premières colonnes de la table, et le reste prend ses valeurs par défaut. C'est correct pour tous les schémas jusqu'ici, car toutes les migrations à ce jour n'ont fait qu'ajouter des colonnes, et `ALTER TABLE ADD COLUMN` ajoute toujours à la fin. Un fichier avec plus de colonnes que la table est refusé par PostgreSQL lui-même.
- Sans schéma, la restauration suppose que la sauvegarde est aussi récente que possible : `0007_service_audit.sql`, la migration la plus récente à l'époque où les manifestes ont commencé à l'enregistrer. Cette hypothèse ne peut que refuser une restauration qui aurait fonctionné, jamais en laisser passer une qui n'aurait pas fonctionné. En pratique, elle ne refuse rien, parce que tout HotLoop doté de cette vérification a déjà exécuté toutes les migrations jusqu'à celle-là.

La première sauvegarde que fait cette version consigne tout, donc le repli ne compte que pour les sauvegardes déjà présentes sur un volume de sauvegarde.

### Procédure de restauration, pas à pas

1. Amenez le répertoire de sauvegarde sur la machine ou le volume que le binaire `hotloop` du déploiement cible peut lire : c'est le moment où la copie hors machine du volume de sauvegarde faite par l'exploitant revient en jeu.
2. Pointez `HOTLOOP_DB_*` vers la base de données **cible**. Elle doit être joignable et ne contenir encore aucune donnée dans les tables sauvegardées (une base de données neuve et vide est le cas normal ; le schéma sera construit à l'étape 3).
3. Lancez `hotloop --restore-from=<path to the backup directory>`.
4. Lisez la dernière ligne du journal : `restore complete` avec le nombre de tables et de lignes, ou une erreur expliquant exactement ce qui a été refusé et pourquoi.
5. Démarrez `hotloop` normalement contre cette même base de données.

## Passer d'une base de données à une autre

Une sauvegarde est la même chose quelle que soit la base de données qui l'a faite : des fichiers COPY binaires de PostgreSQL et un manifeste qui nomme le type Postgres de chaque colonne. Passer une usine d'une base de données à une autre revient donc à une sauvegarde sur l'ancienne et une restauration dans la nouvelle. Rien d'autre.

- **SQLite vers Postgres ou TimescaleDB.** Pour une machine qui a dépassé son fichier : faites une sauvegarde, pointez `HOTLOOP_DB_*` vers le nouveau serveur (`HOTLOOP_DB_TYPE=postgres`), restaurez. Sur un serveur TimescaleDB, l'historique atterrit dans une hypertable.
- **Postgres ou TimescaleDB vers SQLite.** Pour une usine qui redescend sur une petite machine, faites la même chose dans l'autre sens, avec `HOTLOOP_DB_TYPE=sqlite`.
- **De Postgres simple vers TimescaleDB, et inversement.** Le mode d'historique est persistant, donc pointer un Gateway vers le Postgres simple d'une machine IoT conserve ses partitions. Pour obtenir une hypertable, restaurez dans un TimescaleDB neuf. Dans l'autre sens, vous obtenez des partitions.

Ce qui est vérifié à l'entrée est ce qui est vérifié pour toute restauration : chaque colonne par nom et par type face à la cible, avec les colonnes de SQLite lues comme leurs types Postgres, si bien qu'une sauvegarde de l'un se restaure dans l'autre ou est refusée pour la même raison qu'ailleurs. `history_mode` n'est jamais copié : la cible garde ce que ses propres migrations ont décidé. Les séquences sont correctes des deux côtés : sur Postgres, `fixSequences` les déplace, et l'AUTOINCREMENT de SQLite avance tout seul au-delà de tout identifiant qui y est restauré.

## Prendre un instantané avant une mise à jour

Activé par défaut (`snapshot.enabled` dans le chart, demande `backup.enabled`). Quand une mise à jour Helm fait passer la release à une autre version du chart, un Job de pré-mise à jour exécute `hotloop --snapshot-to=/data/backups/snapshots/<the version it left>` avant de rien changer, et laisse un ConfigMap marqueur nommé `<release>-snap-<version>` (points remplacés par des tirets) une fois l'instantané complet. L'instantané est une sauvegarde comme une autre, prise en une seule lecture cohérente, conservée dans un répertoire à part pour que la rétention des sauvegardes quotidiennes ne la compte ni ne la supprime jamais.

- **Aucune migration ne s'exécute avant.** Le Job est la nouvelle image pointée sur l'ancienne base, donc il ouvre la base sans migrer, et il sauvegarde les tables que cette base possède : une table qu'ajoute la nouvelle release n'y est pas et n'a rien à perdre. Cela signifie aussi que la première mise à jour vers une release qui a cette fonction est couverte même si la release quittée n'a pas la commande d'instantané.
- **Un instantané qui ne peut pas être pris arrête la mise à jour.** Rien n'est changé sans lui.
- **Le retour en arrière remet les données.** Le retour en un geste du tableau de bord vers une version dont le marqueur existe définit `snapshot.restore`, et le chart exécute `hotloop --snapshot-restore` dans un conteneur d'initialisation, une fois la base de données joignable et avant le démarrage de l'application, le pod plus récent ayant disparu. Il remplace toutes les tables que l'instantané contient en une seule transaction, exactement comme la restauration de l'API, et laisse `.restored` dans le répertoire de l'instantané en nommant l'instantané qu'il a remis, si bien qu'un redémarrage du pod ne remet jamais le même instantané par-dessus ce que l'usine a écrit depuis. Ce que l'usine a écrit après la mise à jour et avant le retour en arrière est remplacé par l'instantané : l'instantané est le point où revient le retour en arrière.
- **Ce qu'il peut atteindre.** La restauration fait partie du chart vers lequel on revient, si bien que le premier retour en arrière qui ramène des données est un retour vers une version qui a cette fonction.

## Désactiver et réactiver les sauvegardes

Un admin les désactive ou les réactive depuis Réglages, Services intégrés, ou avec le `save_settings` de MCP (`ui.backupEnabled`, true ou false). Désactivé arrête la planification et le bouton Lancer une sauvegarde (les routes de sauvegarde répondent que les sauvegardes sont désactivées) ; activé démarre une nouvelle planification à partir de ce moment. Les sauvegardes déjà faites restent sur le volume dans les deux cas. Le choix est conservé dans la base, l'emporte sur `HOTLOOP_BACKUP_ENABLED`, et survit à un redémarrage et à une mise à niveau ; la variable n'est que la valeur par défaut d'une installation qui n'a jamais choisi. L'entrée montre si le service tourne, et quand il est activé sans tourner, pourquoi (une sauvegarde n'a pas pu démarrer). Chaque changement figure dans le journal système avec son auteur.

## Configuration

| Variable | Valeur par défaut | <span class="sr-only">Détails</span> |
|---|---|---|
| `HOTLOOP_BACKUP_ENABLED` | `true` | Activé dans le binaire et le chart ; `false` désactive la planification et les routes de l'API. Un choix fait dans Réglages l'emporte |
| `HOTLOOP_BACKUP_DIR` | `/data/backups` | Où les sauvegardes sont écrites ; prévu pour être un PVC (`backup.persistence` dans le chart) |
| `HOTLOOP_BACKUP_RETAIN` | `7` | Les N sauvegardes les plus récentes sont conservées ; `0` ou moins conserve tout |
| `HOTLOOP_BACKUP_INTERVAL` | non défini | p. ex. `24h` ; non défini signifie à la demande seulement |

`--restore-from=<dir>` est une option de ligne de commande du binaire `hotloop`, pas une variable d'environnement ; voir « Restaurer une sauvegarde » ci-dessus.

## Ce contre quoi il a tourné

HotLoop a été exécuté sur de vrais équipements et de vrais serveurs, et sur du bare metal le 2026-11-17.

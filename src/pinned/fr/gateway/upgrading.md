---
title: "Mettre à niveau HotLoop Gateway vers {{hotloop}}"
description: "Mettez à niveau HotLoop Gateway depuis toute version. Huit parcours : helm upgrade simple, migrations ajoutées, passage à PostgreSQL 17."
sidebar:
  label: "Mise à niveau"
---

Huit chemins vers {{hotloop}}, et ils n'ont rien en commun. Depuis 4.25.7, c'est un simple `helm upgrade`. Il ajoute quatre migrations et un volume d'enregistrements. Le volume ne fait rien tant qu'une caméra n'est pas configurée pour enregistrer. Depuis 4.24.7, c'est un simple `helm upgrade` qui ajoute deux migrations et active la connexion X.509 du serveur OPC UA. Depuis 4.22.1, c'est un simple `helm upgrade` qui ajoute cinq tables et colonnes et monte l'hôte en lecture seule pour la santé de la machine, donc vérifiez votre profil Pod Security. Depuis 4.18.11, c'est un simple `helm upgrade`, mais deux choses changent ce que fait une usine en marche, alors lisez-les d'abord. Depuis 4.18.10, le moteur de base de données change sous vos pieds, et mieux vaut le savoir avant que cela arrive. Depuis 4.17.0, c'est un simple `helm upgrade`, avec quelques valeurs par défaut qui ont bougé. Depuis 4.16.0, on passe d'abord par 4.17.0, et ensuite un nouveau Secret fait autant partie des données de votre usine que la base de données. Depuis 4.3.1, c'est un chart renommé qu'un simple `helm upgrade` ne peut pas toucher, et on passe par 4.16.0 et 4.17.0 en chemin. Les notes de version couvrent un saut à la fois, et aucune ne couvre le saut par-dessus une version, donc cette page ne promet pas que cela fonctionne. Trouvez le chemin qui est le vôtre et lisez-le en entier avant de toucher une usine en marche.

:::caution[Depuis 4.20.2 ou plus ancien : un client OPC UA en Basic256 n'arrive plus à se connecter]
4.21.0 a désactivé `Basic128Rsa15` et `Basic256` par défaut, aussi bien sur les mises à niveau que sur les nouvelles installations. Le serveur ne les liste plus et refuse un client qui en demande un par son nom. Vérifiez si l'un de vos clients OPC UA (la connexion d'Ignition l'indique) ne parle rien de plus récent que `Basic256`, et faites-le passer à `Basic256Sha256`. S'il ne peut pas, `HOTLOOP_OPCUA_SERVER_ALLOW_DEPRECATED_POLICIES=true` (chart `opcuaServer.allowDeprecatedPolicies: true`) rétablit les deux, et le serveur l'indique au démarrage. 4.21.0 ajoute aussi la migration 0027, une nouvelle table, donc la mise à niveau est par ailleurs un simple `helm upgrade`. Le contrôle de la version a démarré 4.20.2 sur le schéma migré et cela a fonctionné, donc la table n'est pas une raison pour qu'un retour arrière soit risqué.
:::

:::note[Les anciens charts se récupèrent par URL]
L'index du dépôt de charts garde les charts du Gateway jusqu'à 4.16.0, donc `hotloop/hotloop --version 4.17.0` se résout, et les archives sont aussi servies par URL. Les commandes ci-dessous pour 4.16.0 et 4.17.0 désignent le chart par son URL, comme `https://hotloop.io/hotloop/hotloop-4.17.0.tgz`, et cela marche dans les deux cas. IoT et Edge commencent à 4.18.10.
:::

## Mise à niveau depuis 4.25.7

Un simple `helm upgrade`, et rien de ce qui est déjà sur la machine ne change. Quatre migrations s'exécutent au premier démarrage, et chacune ne fait qu'ajouter. Ce sont `0033_protocol_definitions` et `0034_energy_role`. Ce sont aussi `0035_camera_recording` et `0036_net_finds_adapters`. Aucun nouveau Secret et aucune valeur par défaut modifiée.

- **Les charts ajoutent un volume d'enregistrements.** `recordings.persistence` vaut 50Gi par défaut. Il ne fait rien tant qu'une caméra n'est pas configurée pour enregistrer.

## Mettre à niveau depuis 4.24.7

Un simple `helm upgrade`, et rien de ce qui est déjà sur la machine ne change. Deux migrations s'exécutent au premier démarrage et chacune ne fait qu'ajouter : `0031_unifi_known_home` et `0032_security_levels`. Un retour à 4.24.7 fonctionne sur le nouveau schéma, et il a été testé ainsi.

- **La connexion X.509 sur le serveur OPC UA est activée.** `opcuaServer.allowX509` vaut `true` dans les charts, et un certificat ne se connecte que comme l'utilisateur auquel un administrateur l'a rattaché.
- **Le Service du broker publie 1883 et 8883 par nom.** Quel que soit le port sur lequel le pod écoute, chaque client du cluster continue d'appeler `<release>-broker:1883`, si bien qu'un pod sur le réseau du nœud à côté du broker propre au nœud fonctionne sans rien changer de votre côté.

## Mise à niveau depuis 4.22.1

Un simple `helm upgrade`, et rien de ce qui est déjà sur la machine ne change. Cinq migrations s'exécutent au premier démarrage et chacune ne fait qu'ajouter : `0028_unifi_port_cycles`, `0029_energy`, `0030_energy_demand`, `0031_unifi_known_home` et `0032_security_levels`. Les deux valeurs par défaut de [Mettre à niveau depuis 4.24.7](#mettre-à-niveau-depuis-4247) s'appliquent ici aussi. Une sauvegarde faite sur 4.22.1 se restaure ici, et une sauvegarde faite ici ne se restaure pas sur une version plus ancienne, donc faites une sauvegarde d'abord si vous pouvez revenir en arrière.

- **Le chart monte maintenant l'hôte en lecture seule pour la santé de la machine.** Les charts Gateway et Edge montent la racine de l'hôte et `/proc` pour que le tableau de bord EmberNet puisse lire le disque, le processeur et la mémoire de la machine. Aucun privilège n'est ajouté. Un cluster au profil Pod Security restreint refuse un hostPath, donc mettez-y `opcuaServer.dashboard.boxHealth.enabled: false` avant de mettre à niveau. [Installer le Gateway](/fr/gateway/install/#santé-du-boîtier-et-montage-de-lhôte) donne les valeurs.
- **Les fonctions terminées sont maintenant activées par défaut.** Partout où un chart a la fonction, `broker.enabled`, `opcuaServer.enabled`, `reports.enabled`, `backup.enabled` (quotidienne, `backup.interval: 24h`), `notify.enabled` avec tous les canaux d'alarme, `edgePublish.enabled`, `monitoring.serviceMonitor.enabled` (rendu seulement là où les CRD de l'opérateur Prometheus sont installés) et `ingress.enabled` valent true. L'Ingress n'a pas de nom d'hôte, donc il répond à tout hôte que sert votre classe d'ingress : renseignez `ingress.hosts[0].host` pour le limiter à un seul nom. Un canal d'alarme ou le publicateur Edge sans destination attend et le dit, et un administrateur lui donne une destination dans Paramètres, "Où vont les alarmes et les mesures". Une valeur que votre propre fichier définit l'emporte toujours, et chacune mise à `false` ne génère ni écouteur, ni Service, ni volume, ni Ingress.
- **Un nouvel identifiant qui peut lire et rien d'autre.** Le chart crée `embernet-dashboard-read` et son Secret `<release>-opcua-dashboard` à la première installation de cette version et ne le renouvelle jamais.
- **Les commandes UniFi existent et sont désactivées.** Cinq types de points peuvent commander une console, et chacun reste en lecture seule jusqu'à ce qu'une personne arme ce tag. Le compte de la console doit être Administrateur local pour que cela fonctionne.
- **L'unité de mise à niveau Quadlet s'ignore d'elle-même.** `hotloop-db-upgrade` ne s'exécute que lorsque le volume contient encore des données PostgreSQL 16, donc sur une machine déjà en 17 elle apparaît inactive, pas en échec. Prenez les nouveaux fichiers d'unité dans `deploy/quadlet/`.
- **Les charts conservent le Secret des identifiants à la désinstallation,** comme le volume de la base. Pour repartir de zéro, supprimez le Secret à la main avec le volume.

## Mise à niveau depuis 4.18.11

Pourquoi le faire : les agents par MCP peuvent écrire, une valeur écrite dans un tag mis à l'échelle arrive dans le registre comme vous l'entendiez, un runtime CODESYS se lit par les noms que son programmeur a donnés aux variables, HotLoop peut envoyer les mesures et le journal système vers un broker Kafka, OPC UA PubSub sur UADP marche dans les deux sens, et une installation depuis la boutique vous connecte sous votre propre nom. [Les notes de la version 4.19.4](/fr/releases/hotloop-4-19-4/) donnent la liste complète, [4.19.5](/fr/releases/hotloop-4-19-5/) en est la version multi-architecture, et [4.19.8](/fr/releases/hotloop-4-19-8/) ajoute une correction du Journal de bord et des sélecteurs de tags qui cherchent dans toute l'usine. 4.19.0 à 4.19.3, 4.19.6 et 4.19.7 ont été étiquetées et jamais publiées, donc aucune n'existe comme point de départ.

```bash
helm repo update
helm upgrade hotloop hotloop/hotloop --version {{hotloop}} \
  --namespace hotloop --reset-then-reuse-values
```

Idem pour `hotloop-edge`, `hotloop-iot` et `hotloop-edge-relay`. La base de données est déjà en PostgreSQL 17 depuis 4.18.11, et rien ici ne la change, donc un `helm rollback` vers 4.18.11 ne pose pas de problème.

- **Les agents peuvent écrire.** `allowMcpWrites` est activé par défaut dans le code et dans les trois charts. Un déploiement qui a `allowWrites` activé et n'a jamais défini `allowMcpWrites` obtient les écritures des agents à cette mise à niveau, par la même barrière que l'écran. Un déploiement qui a enregistré `allowMcpWrites: false` reste désactivé. Si vous voulez les agents en lecture seule, mettez-le à `false` avant de mettre à niveau.
- **Le point d'accès MCP a toujours un jeton.** Un binaire seul ou une unité Quadlet qui n'en a jamais défini en génère un au premier démarrage et le garde dans sa base. `hotloop mcp-token` l'affiche, et un agent pointé sur `/mcp` sans jeton cesse de fonctionner tant que vous ne lui donnez pas celui-là.
- **Tags mis à l'échelle.** Écrivez 55.5 dans un tag d'échelle 0.1 et 555 arrive dans le registre, là où 55 arrivait avant. Si quelqu'un saisissait des valeurs brutes pour contourner cela, cela envoie maintenant dix fois trop. Passez en revue chaque tag avec une échelle ou un décalage que quelqu'un écrit à la main, depuis une automatisation ou une recette, et changez ces nombres en valeurs d'ingénierie au même moment que la mise à niveau.
- **Les heures sont en `Z`.** Toute heure écrite par l'API est en UTC. Un script qui lisait votre décalage local reçoit maintenant `Z`.
- **Une migration,** `0026`, ajoute une colonne `options` aux cibles de l'historien, vide pour toutes les cibles existantes.

## Mise à niveau depuis 4.18.10

Pourquoi le faire : la base de données est maintenant PostgreSQL 17, et la machine fait le passage toute seule. Vous obtenez aussi des [intégrations](/fr/iot/integrations/) avec SNMP et BACnet/IP, une connexion en mode kiosque, l'escalade des alarmes et une interface qui s'installe sur un téléphone. [Les notes de la version 4.18.11](/fr/releases/hotloop-4-18-11/) donnent la liste. Ce qui suit est la partie qui mord.

PostgreSQL n'ouvre pas le répertoire de données d'une autre version majeure, donc un simple changement d'image aurait laissé chaque machine existante avec une base qui ne peut pas démarrer. HotLoop ne vous demande pas d'exporter puis de recharger. Le premier démarrage après la mise à niveau exécute un script avant la base, et le script fait le passage.

```bash
helm repo update hotloop
helm upgrade <release> hotloop/hotloop --version {{hotloop}} --reset-then-reuse-values
```

Idem pour `hotloop-edge` et `hotloop-iot`. Faites d'abord une sauvegarde sur 4.18.10 et copiez-la hors de la machine. La sauvegarde de HotLoop est faite par l'application en marche à travers la base en marche, donc elle ne peut pas être faite à l'étape qui s'exécute avant le démarrage de la base.

### Ce qui se passe au premier démarrage depuis 4.18.10

- **Le pod de la base reste en `Init`, et l'application l'attend.** Sur le chart, ce sont deux conteneurs init du pod de la base : l'ancienne image remet son installation PostgreSQL 16 et la nouvelle image exécute `pg_upgrade`, en mode copie, vers un nouveau répertoire à côté de l'ancien. Elle démarre une fois le nouveau serveur pour prouver qu'il s'ouvre, et seulement alors échange les noms. La durée dépend de vos données, donc surveillez le journal la première fois sur une grosse base : `kubectl logs <release>-postgresql-0 -c pg-upgrade`. Sur Quadlet, c'est `hotloop-db-upgrade.container`, une unité oneshot que l'unité de la base requiert : `journalctl -u hotloop-db-upgrade`.
- **Il faut à peu près autant d'espace libre que vos données en occupent, et il vérifie avant de commencer.** S'il n'y a pas la place, il s'arrête avec les données 16 exactement comme elles étaient et la base non démarrée. Libérez du disque et relancez-le.
- **`pgdata.pg16` reste sur le volume, et c'est à vous de le supprimer.** L'ancien répertoire est renommé et laissé là. C'est toute la base PostgreSQL 16 telle qu'elle était à la mise à niveau, donc votre sauvegarde et votre chemin de retour, et elle est aussi grosse que la base. Quand la machine a tourné en 17 aussi longtemps que vous le voulez :

  ```bash
  # chart
  kubectl -n hotloop exec hotloop-postgresql-0 -c postgresql -- rm -rf /var/lib/postgresql/data/pgdata.pg16
  # Quadlet
  sudo rm -rf "$(sudo podman volume inspect hotloop-db --format '{{.Mountpoint}}')/pgdata.pg16"
  ```

- **Un échec vous laisse où vous étiez.** Si quelque chose échoue avant l'échange, les données 16 sont intactes et la base ne démarre pas sur un répertoire à moitié construit. Sur le chart, le pod reste en `Init:Error`. Sur Quadlet, l'unité de mise à niveau échoue et l'unité de la base derrière ne démarre jamais. Corrigez ce que dit le journal et relancez.
- **`helm rollback` vers 4.18.10 ne démarrera pas sa base.** C'est la réserve. Un retour arrière remet l'image de la base sur PostgreSQL 16, et 16 n'ouvre pas un répertoire 17. Rien n'est perdu et rien n'est à moitié changé, la base ne démarre simplement pas. La retrouver passe par l'échange de [Revenir en arrière](/fr/install/helm/#revenir-en-arrière) sur la page k3s et Helm : arrêter la base, déplacer `pgdata` vers `pgdata.pg17` et `pgdata.pg16` vers `pgdata`. **Cela abandonne toutes les écritures faites en 17 depuis la mise à niveau,** car `pgdata.pg16` est la base telle qu'elle était à ce moment. Avancez dès que vous le pouvez. L'échange inverse marche une fois, et la mise à niveau suivante refuse de s'exécuter tant qu'un `pgdata.pg16` est en travers. C'est documenté, pas exécuté par un test.
- **Les machines Quadlet ne sont pas touchées par cela.** La mise à jour automatique de Podman ne revient en arrière que pour l'application, jamais pour la base, et l'application 4.18.10 lit sans problème une base PostgreSQL 17, car les migrations ne font qu'ajouter. Une machine Quadlet qui annule une mise à jour continue de tourner.
- **Une nouvelle migration, `0025_kiosk_pin`.** Elle ne fait qu'ajouter des colonnes, toutes avec une valeur par défaut, donc 4.18.10 fonctionne sur le schéma qu'elle laisse.
- **Un verrouillage est actif, sur toute installation.** Dix mots de passe ou PIN erronés d'affilée verrouillent ce compte pendant 5 minutes, et un administrateur peut le déverrouiller. Un script qui réessaie un mauvais mot de passe plus de dix fois commence à recevoir `429`. `HOTLOOP_AUTH_LOCKOUT_ATTEMPTS=0` le désactive.
- **Désactiver la mise à niveau.** `database.postgresql.upgrade.enabled: false` supprime les conteneurs init, et un volume encore en 16 empêche alors la base de démarrer. Laissez-le activé. Activé, une nouvelle installation télécharge quand même l'image PostgreSQL 16 une fois par nœud, car l'image d'un conteneur init est tirée avant son exécution.

### Quadlet et l'Edge Relay

Copiez les nouveaux `hotloop-db.container`, `hotloop-db-upgrade.container` et `hotloop-db-upgrade.sh` depuis le répertoire de votre produit dans `deploy/quadlet/` vers le répertoire des unités, exécutez `systemctl daemon-reload` et redémarrez `hotloop-db.service`. L'unité de la base requiert l'unité de mise à niveau, donc une machine qui n'a reçu que la nouvelle unité de la base ne démarre pas sur des données 16, et dit pourquoi. L'Edge Relay n'a pas de base et rien à faire. Il sort en {{hotloop}} car tous les produits sortent ensemble.

### Changements de l'API depuis 4.18.10

- **Nouvelles routes :** `GET` et `PUT /api/notify/escalation`, `GET /manifest.webmanifest` et `GET /sw.js` (sans session, car un téléphone les demande avant que personne ne soit connecté), `GET /api/integrations` avec `POST /api/integrations/{id}/probe` et `/setup`, `POST /api/auth/kiosk`, `POST /api/auth/activity`, `PUT` et `DELETE /api/users/{username}/pin`, et `DELETE /api/users/{username}/lockout`.
- **Une nouvelle autorisation, `notify.escalation`,** réservée aux administrateurs. Les rôles lecteur et opérateur ne l'ont pas reçue.
- **Deux nouveaux protocoles,** `snmp` et `bacnet`, dans `GET /api/protocols`. Le journal des alarmes a deux nouveaux types d'événement, `escalated` et `escalation-ended`, et un script qui suppose l'ancienne liste les rencontrera.
- **Les heures reviennent en UTC,** toutes celles que renvoie l'historique. Un script qui comparait les chaînes voit le décalage devenir `Z`. Un script qui compare des instants ne voit rien.

## Mise à niveau depuis 4.17.0

Pourquoi le faire : le Gateway n'est plus la seule image. IoT et Edge sont nouveaux, la base de données est un réglage, les appareils qui s'annoncent en MQTT apparaissent tout seuls, l'historique peut être écrit dans la propre base de l'usine, et une machine qui suit `:stable` annule toute seule une mauvaise mise à jour. Ce dernier point ne marche que parce que les migrations ne font qu'ajouter. [Les notes de la version 4.18.10](/fr/releases/hotloop-4-18-10/) donnent la liste.

C'est un simple `helm upgrade`. Nous avons rendu les charts Gateway 4.17.0 et {{hotloop}} côte à côte avec les mêmes valeurs : les mêmes huit objets, les mêmes sélecteurs, les mêmes volume claims.

```bash
helm repo update hotloop
helm upgrade <release> hotloop/hotloop --version {{hotloop}} --reset-then-reuse-values
```

`--reset-then-reuse-values`, ou votre fichier de valeurs avec `-f`. `--reuse-values` seul se rend correctement cette fois, mais il rejoue les valeurs de 4.17.0 et supprime toutes les valeurs par défaut ajoutées par cette version, ce qui vous fait retomber sur l'ancienne limite de file ci-dessous sans le vouloir.

### Ce qui se passe au premier démarrage depuis 4.17.0

- **Les migrations 0016 à 0025 s'exécutent :** `0016_mqtt_discovery`, `0017_broker_logins`, `0018_mqtt_sources`, `0019_historian_targets`, `0020_net_finds`, `0021_mqtt_source_dialects`, `0022_mqtt_source_shelly`, `0023_dashboards` (la table où sont enregistrés les tableaux de bord que vous construisez) et `0024_tag_no_data` (une colonne `no_data` sur les tags, vide pour tous les tags existants, ce qui est ce que ces tags faisaient déjà) et `0025_kiosk_pin` (des colonnes pour un hash de PIN, la limite d'inactivité d'une session et les compteurs de verrouillage). Toutes additives. `pg_dump` d'abord, comme toujours.
- **`edgePublish.queueMaxBytes` vaut 64 MiB par défaut, et non illimité.** Cela ne compte que si vous publiez vers l'amont en Sparkplug. Au-delà de la limite, les mesures les plus anciennes sont abandonnées et comptées. Une file illimitée remplit le volume lors d'une coupure assez longue, ce qui est pire, mais c'est une valeur par défaut modifiée. 64 MiB font environ 248,000 mesures, environ deux minutes à 2,000 mesures par seconde, donc dimensionnez-la selon votre propre débit (environ 240 octets par mesure), ou mettez `0` pour l'ancien comportement. HotLoop avertit au démarrage quand vous le faites. Une version mise à niveau avec `--reuse-values` garde ce qu'elle avait.
- **Identifiants du broker.** Les identifiants de `HOTLOOP_BROKER_USERS` donnent toujours accès à tout, comme avant, car personne ne devrait passer à une usine dont le trafic Sparkplug rebondit sur des règles qu'il n'a jamais écrites. Les identifiants que vous créez dans Paramètres, MQTT portent les règles de sujet d'un profil. Un broker sans `HOTLOOP_BROKER_USERS` démarre maintenant, et seuls HotLoop et les identifiants créés en lui y entrent.
- **La base passe de PostgreSQL 16 à 17 à ce premier démarrage,** toute seule, et il faut de l'espace disque libre. [La section 4.18.10](#mise-à-niveau-depuis-41810) explique comment cela se passe, et c'est la partie à lire en premier.
- **Revenir à 4.17.0 est maintenant un échange de base, pas un `helm rollback`.** Le schéma n'a fait que grandir et 4.17.0 fonctionne dessus, mais la base de 4.17.0 est en PostgreSQL 16 et n'ouvrira pas le répertoire 17 laissé par la mise à niveau ; l'échange inverse est décrit dans la section 4.18.10. Faites quand même une sauvegarde avant de mettre à niveau. À partir de là, l'application compte aussi de combien sa base est en avance, et refuse de démarrer, en nommant les deux versions, quand la base a deux versions d'avance sur elle.
- **Envie d'un autre produit ?** D'IoT à Edge puis au Gateway, vous gardez chaque appareil, tag, entité, automatisation, alarme, utilisateur et heure d'historique. Faites une sauvegarde, puis `helm upgrade hotloop hotloop/hotloop-edge` sur la même release. [La gamme](/fr/products/) explique comment. Redescendre d'un produit n'est pas un geste à faire sur une machine à laquelle vous tenez.

### L'Edge Relay et Quadlet

Mettez aussi à niveau le chart du relais avec `--reset-then-reuse-values`. Les utilisateurs de Quadlet prennent le nouveau `edge-relay.container` : il suit `:stable` au lieu de figer 4.17.0, et il porte le healthcheck et `--sdnotify=healthy` qui font annuler une mauvaise mise à jour. Sans ces deux éléments, une mise à jour morte est signalée comme un succès. Un fichier d'appareils poussé depuis le Gateway s'applique maintenant en direct, sans redémarrage, alors que sur 4.17.0 il en attendait un. [La page d'installation de l'Edge Relay](/fr/edge-relay/install/) donne l'unité en entier.

Le Gateway a maintenant des unités Quadlet, ce que 4.17.0 n'avait pas. Elles sont dans le répertoire `gateway/` de [Podman Quadlet](/fr/install/quadlet/), et [la page d'installation du Gateway](/fr/gateway/install/#podman-quadlet) donne les étapes.

### Changements de l'API depuis 4.17.0

- **Nouvelles routes :** `/api/discovery` et ses actions `accept`, `ignore`, `unignore` et `review`, `/api/network-discovery` et ses `probe`, `accept`, `ignore` et `unignore`, `/api/mqtt/brokers`, `/api/broker/logins`, `/api/historian/targets`, `GET /api/entities/{entity_id}/image` et `POST /api/fleet/{id}/update`, qui approuve la mise à jour d'image qu'un relais retient. Rien n'a été supprimé.
- **`GET /api/status` indique `product` et `features`,** et le digest de l'image. Un script demande au lieu de sonder. Une route d'une fonction que le produit n'a pas répond `404` avec `{"error":...,"product":...,"feature":...}`.
- **Nouvelle autorisation :** `fleet.update`, réservée aux administrateurs. Le rôle opérateur n'a pas changé.

## Mise à niveau depuis 4.16.0

C'est le saut vers 4.17.0, et depuis 4.17.0 vous continuez vers {{hotloop}} avec [la section ci-dessus](#mise-à-niveau-depuis-4170). Tout ce qui suit a été prouvé contre 4.17.0.

Pourquoi le faire : 4.16.0 a des bogues sur lesquels une usine en marche peut tomber, et 4.17.0 les corrige. La ligne de commande peut avaler un Set, si bien qu'un opérateur voit la ligne se fermer, croit que la consigne est partie, et rien n'a été écrit. Enregistrer une règle dans l'éditeur, même pour la renommer, remet discrètement son budget d'exécution à cinq minutes. Un fichier d'appareils poussé vers un Edge Relay n'arrive jamais, alors que le Gateway dit `config pushed`. Et un déploiement depuis l'App Store EmberNet perd son tenant. En plus des corrections, vous obtenez les [recettes](/fr/iot/recipes/), les [scripts](/fr/iot/scripts/), les [blueprints](/fr/iot/blueprints/), les [assistants](/fr/iot/helpers/), le [journal de bord](/fr/iot/logbook/), les nouvelles étapes d'[automatisation](/fr/iot/automations/), [UniFi](/fr/iot/unifi/) en lecture seule, et [MCP](/fr/iot/mcp/) qui passe de 16 outils à 25.

C'est un simple `helm upgrade`. Nous avons rendu les deux charts dans les deux versions : chaque sélecteur et chaque volume claim sont identiques, et le seul nouvel objet est le Secret de la clé.

```bash
helm upgrade <release> https://hotloop.io/hotloop/hotloop-4.17.0.tgz --reset-then-reuse-values
```

`--reset-then-reuse-values`, ou votre fichier de valeurs avec `-f`. **Pas `--reuse-values`.** Cela rejoue les valeurs de 4.16.0 et supprime toutes les valeurs par défaut ajoutées par ce chart, et le rendu meurt sur la première dont il a besoin (`nil pointer evaluating interface {}.enabled`, à cause de `secretKey`). Rien ne change sur le cluster quand cela arrive, donc relancez simplement de la bonne façon.

### Ce qui se passe au premier démarrage

Nous l'avons vérifié en exécutant l'image 4.16.0 publiée sur une base, puis 4.17.0 sur la même.

- **Les migrations 0009 à 0015 s'exécutent :** `0009_helpers`, `0010_logbook`, `0011_scripts`, `0012_tag_device_class`, `0013_recipes`, `0014_blueprints` et `0015_unifi`. Toutes additives. Sur une usine vide, elles ont pris un cinquième de seconde. Sur la vôtre, elles prennent le temps que prend votre base. `pg_dump` d'abord, comme toujours.
- **Les mots de passe de vos appareils sont chiffrés.** Le chart crée `<release>-secret-key` à cette mise à niveau (elle n'existait pas en 4.16.0), et le Gateway scelle chaque identifiant enregistré à ce démarrage et le dit dans son journal : `encrypted stored device credentials devices=N`. Les appareils continuent de se connecter, et personne n'a rien à ressaisir.
- **À partir de là, cette clé fait partie de vos données.** Démarrez le Gateway sans elle et chaque appareil avec un mot de passe scellé reste à l'arrêt, en réessayant, avec une erreur qui nomme la clé dont il a besoin. Une sauvegarde faite après la mise à niveau ne se restaure que là où cette clé est montée, et `--restore-from` la refuse par son nom partout ailleurs. Si la clé est perdue pour de bon, `--restore-keep-unreadable-credentials` ramène tout le reste et laisse ces appareils à l'arrêt jusqu'à ce que quelqu'un ressaisisse les mots de passe. Une sauvegarde de 4.16.0 se restaure partout, et ses identifiants sont scellés dès la fin de la restauration.
- **Revenir à 4.16.0** sur la même base démarre (nous l'avons essayé), mais 4.16.0 ne sait rien du scellement. Il donne à chaque appareil le texte scellé comme mot de passe, donc tout ce qui vérifie un mot de passe le refuse. Si vous devez revenir, restaurez le `pg_dump` fait avant la mise à niveau. C'est toute la raison pour laquelle vous l'avez fait.
- **Vous rendez le chart au lieu de l'installer ?** La clé est générée par un `lookup` que seul un vrai `helm install` ou `helm upgrade` peut faire. Tout ce qui exécute `helm template` et applique le résultat obtient une nouvelle clé à chaque rendu, et la synchronisation suivante verrouille dehors chaque mot de passe scellé. Créez votre propre clé avec `hotloop gen-secret-key`, mettez-la dans un Secret que vous gérez et renseignez `secretKey.existingSecret`. Helm, Fleet et l'App Store EmberNet installent pour de vrai et n'ont pas besoin de cela.

Donc la nouvelle tâche après cette mise à niveau : sauvegardez `<release>-secret-key` comme vous sauvegardez les autres secrets du cluster, et gardez-la ailleurs qu'à côté de vos sauvegardes. Une clé posée à côté des sauvegardes qu'elle protège ne protège rien. [Installer](/fr/gateway/install/#sauvegardez-la-clé-avant-den-avoir-besoin) donne le reste de ce que couvre la clé.

### L'Edge Relay

Le relais est aussi en 4.17.0, publié depuis la même étiquette. Mettez son chart à niveau en 4.17.0, par le même genre d'URL, `https://hotloop.io/hotloop/hotloop-edge-relay-4.17.0.tgz`, et avec la même règle d'option : `--reset-then-reuse-values` ou votre fichier de valeurs. `--reuse-values` sur le relais n'échoue même pas. Il supprime la nouvelle valeur par défaut `pushedDevicesFile` du chart, rend la variable vide, et une poussée retombe aussitôt sur le montage en lecture seule. Ensuite, sachez quatre choses.

- **Un fichier d'appareils poussé vit dans `/data/pushed-devices.json`** (`HOTLOOP_EDGE_RELAY_PUSHED_FILE`, le `pushedDevicesFile` du chart), sur le volume du relais. Il l'emporte sur les `devices` du chart tant qu'il existe, à travers les redémarrages, les replanifications et un `helm upgrade` qui change `devices`. Le relais journalise le fichier dont il a démarré. Pour revenir au fichier local, `DELETE /api/fleet/{id}/config` sur le Gateway (`fleet.config`) pendant que le relais est connecté, puis redémarrez-le. Ce redémarrage est celui de 4.17.0. Depuis 4.18.10, un relais connecté revient sur-le-champ.
- **Une ancienne poussée peut revenir.** Une poussée faite vers un relais 4.16.0 n'est jamais arrivée, mais le broker la garde toujours, retenue, et un relais 4.17.0 la récupère à son premier démarrage et l'exécute. Si elle est périmée, effacez-la avec le même `DELETE` juste après la mise à niveau et redémarrez le relais. Depuis 4.18.10, l'effacement s'applique en direct et le redémarrage n'est pas nécessaire.
- **Quadlet : prenez le nouveau `edge-relay.container`.** L'unité de 4.17.0 figeait 4.17.0 et définissait `HOTLOOP_EDGE_RELAY_PUSHED_FILE`, et l'actuelle le définit aussi, mais suit `:stable`. Sans cette ligne, une poussée échoue toujours sur la racine en lecture seule. [La page d'installation de l'Edge Relay](/fr/edge-relay/install/#quadlet) donne l'unité en entier.
- **`persistence.enabled=false` démarre maintenant,** sur un emptyDir plafonné à `persistence.size`. Sachez ce que cela coûte avant de le choisir : chaque fois que le pod est remplacé, vous perdez la file d'envoi, tout fichier d'appareils poussé et le certificat client OPC UA. Tout ce qui compte pour vous va sur un PVC, ce qui est le choix par défaut.

### Ce qu'un script contre l'API remarquera

- **Une heure qui n'a pas eu lieu est omise.** Pas `null`, omise. 4.16.0 envoyait `0001-01-01T00:00:00Z` pour `lastRun` sur une règle ou un script jamais exécuté, `lastPoll` et `lastGood` sur un appareil jamais interrogé, `clearedAt`, `ackedAt` et `shelvedUntil` sur une alarme en cours, `raisedAt` sur une jamais déclenchée, les mêmes champs sur l'événement `alarm` du flux en direct, et quelques autres. C'est ainsi qu'une règle qui ne s'était jamais exécutée affichait "Dernière exécution il y a 739887 j". Si votre code teste l'an un, testez plutôt la présence du champ.
- **Les opérateurs reçoivent de nouvelles autorisations dès la mise à niveau :** `helpers.write`, `scripts.run`, `recipes.apply` et `blueprints.apply`. Vos opérateurs peuvent donc définir des assistants, exécuter des scripts, appliquer des recettes et créer des règles depuis des blueprints tout de suite. Écrire des scripts, recettes et blueprints (`scripts.write`, `recipes.write`, `blueprints.write`) est réservé aux administrateurs. Tout le monde les lit. Une recette peut aussi nommer son propre `recipes.apply.<name>`.
- **Nouvelles routes :** `/api/helpers`, `/api/logbook`, `/api/scripts`, `/api/recipes`, `/api/blueprints`, `POST /api/automations/{id}/blueprint-upgrade`, celles d'UniFi (`/api/devices/{id}/network` et `/api/unifi/{id}/...`) et `DELETE /api/fleet/{id}/config`.
- **Les tags portent `deviceClass`**, et il passe jusqu'à leurs entités.
- **Les règles portent `blueprintId`, `blueprintVersion` et `blueprintInputs`.** Une règle écrite à la main n'en a aucun. Enregistrer une règle la remplace toujours entièrement, et un corps ne peut pas déplacer une règle vers un autre blueprint ou une autre version.

## Mise à niveau depuis 4.3.1

4.3.1 a été publiée en août, et rien après elle ne l'a été avant 4.16.0. Tout de 4.4.0 à 4.15.3 a été fusionné et jamais publié, donc en quittant 4.3.1 vous prenez tout d'un seul saut, sous un nouveau nom, avec une nouvelle image, un nouveau chart et une nouvelle licence. Cette section vous mène à 4.16.0, la version contre laquelle cette procédure a été prouvée. À partir de là, [Mise à niveau depuis 4.16.0](#mise-à-niveau-depuis-4160) ci-dessus est la mise à niveau simple vers 4.17.0, et [Mise à niveau depuis 4.17.0](#mise-à-niveau-depuis-4170) est celle d'après. Lisez les trois avant de toucher une usine en marche. Elles sont courtes, et plus courtes que d'expliquer au directeur d'usine pourquoi l'historien est vide.

### Nouveau nom partout

| Quoi | 4.3.1 | 4.16.0 et suivantes |
|---|---|---|
| Image | `ghcr.io/embernet-ai/industrial-iot` | `ghcr.io/hotloop-io/hotloop` |
| Dépôt de charts | l'ancienne adresse, maintenant un 404 | `https://hotloop.io/hotloop` |
| Chart | `industrial-iot` | `hotloop` |
| Variables d'environnement | `IIOT_*` | `HOTLOOP_*` (depuis 4.9.0) |

### Ce n'est pas un simple helm upgrade

Le nom du chart est inscrit dans les sélecteurs du Deployment et du StatefulSet, et Kubernetes refuse catégoriquement de changer un sélecteur sur place. Pointez l'ancienne release vers le nouveau chart et cela échoue simplement. Gardez le nom de la release et le namespace, puis :

1. Faites un `pg_dump` de la base. Ceinture et bretelles. Vous serez content de l'avoir fait.
2. Supprimez l'ancien Deployment (`<release>`) et le StatefulSet (`<release>-postgresql`). Le volume de la base est son propre claim, et il reste en place.
3. Ajoutez le dépôt et mettez à niveau avec le fichier de valeurs avec lequel vous faisiez tourner 4.3.1 :

   ```bash
   helm upgrade <release> https://hotloop.io/hotloop/hotloop-4.16.0.tgz \
     -n <namespace> -f your-4.3.1-values.yaml
   ```

   C'est le chart 4.16.0 par son URL, ce qui marche avant d'ajouter le dépôt. Une fois sur 4.16.0, ajoutez le dépôt (`helm repo add hotloop https://hotloop.io/hotloop`) pour les sauts suivants.

   Rien dans ce fichier n'a été retiré du chart. Renommez tout `IIOT_` de `extraEnv` en `HOTLOOP_`, et retirez un remplacement de `image.repository` si vous en aviez un. N'utilisez pas `--reuse-values`. Il saute toutes les valeurs par défaut ajoutées par ce chart depuis 4.3.1, soit plus de la moitié de ses clés, et vous feriez tourner un chart qui n'est que trous.

Les noms, le mot de passe de base du Secret et le volume claim se rendent à l'identique de ceux de 4.3.1, donc le nouveau pod de la base monte les anciennes données. Le Gateway migre le schéma vers l'avant au démarrage, et met à jour TimescaleDB de 2.29.1 à 2.30.1 au passage.

Nous l'avons vérifié en rendant les deux charts côte à côte. L'étape 1 est votre chemin de retour : si la mise à niveau vous surprend, vous avez un export d'il y a cinq minutes, et nous voulons le savoir à [info@hotloop.ai](mailto:info@hotloop.ai).

### Ce qui se comporte différemment

- **Il y a une connexion.** Avant 4.4.0, il n'y en avait aucune. Le chart crée un compte `admin` à la première installation ; [Installer](/fr/gateway/install/#se-connecter) donne la commande qui relit le mot de passe.
- **Les écritures sont désactivées par défaut**, agents compris, depuis 4.4.0. Si votre fichier de valeurs 4.3.1 n'a jamais défini `safety.allowWrites`, chaque écriture que vos opérateurs et règles faisaient est refusée après la mise à niveau jusqu'à ce que vous le définissiez. C'est voulu, et c'est le moment de vérifier ce qui est armé avant de le réactiver.
- **Un fuseau horaire qui ne se charge pas arrête le démarrage.** `HOTLOOP_TIMEZONE` ou `TZ` défini sur une valeur bidon tournait avant en UTC sans rien dire, ce qui décale discrètement chaque rapport, planning et changement d'équipe de plusieurs heures.
- **Les identifiants d'appareils sont relus comme `[redacted]`** pour tous les rôles, administrateur compris (4.15.1). Enregistrer un appareil avec ce marqueur conserve le mot de passe enregistré.
- **Les réglages d'interrogation sont `HOTLOOP_POLL_INTERVAL`, `HOTLOOP_MIN_POLL_INTERVAL` et `HOTLOOP_POLL_TIMEOUT`.** L'ancien écran Paramètres disait de définir `HOTLOOP_POLL_INTERVAL_MS`, `HOTLOOP_MIN_POLL_INTERVAL_MS` et `HOTLOOP_TIMEOUT_MS`, que rien ne lisait jamais. Si vous les avez définies, elles ne faisaient rien. Renommez-les.
- **Les tags OPC UA que vous avez importés gardent le type avec lequel ils ont été importés.** Discover tags traitait chaque nœud comme un float. Il lit maintenant le vrai type de chaque nœud, mais les tags importés avant gardent `float`, et le serveur OPC UA de HotLoop publie un tag sous son type déclaré, donc un tag texte arrive dans Ignition en `Bad_TypeMismatch`. Déclarez vos tags texte en `string`.
- **Edge publish a maintenant un bloc de valeurs.** Si vous le définissiez par `extraEnv`, déplacez-le vers `edgePublish:` et supprimez les variables, sinon elles sont définies deux fois.
- **Le serveur OPC UA indique `HotLoop`** comme fabricant, là où les versions précédentes utilisaient un autre nom de fabricant. Si un client ou un script d'inventaire compare avec cette chaîne, changez-le avant qu'il cesse de correspondre.
- **La licence.** Les conditions ont changé après 4.3.1. Les conditions actuelles sont sur [la page Licence]({{LICENSE_URL}}).

### Changements de l'API depuis 4.3.1

Si vous avez un script ou une intégration contre l'API, voici la liste. Tout le reste ne fait qu'ajouter. Les changements de 4.16.0 à 4.17.0 [ci-dessus](#ce-quun-script-contre-lapi-remarquera) s'y ajoutent, tout comme ceux de 4.17.0 à {{hotloop}} [au-dessus](#changements-de-lapi-depuis-4170).

- **Les listes vides sont `[]`, jamais `null`,** dans chaque réponse et chaque événement de flux, à toute profondeur. `GET /api/runs`, les automatisations, les tags d'un appareil, l'audit des écritures, les utilisateurs, les événements d'alarme, les sparklines et une fenêtre d'historique vide répondaient `null`. Un `null` que vous voyez encore n'est jamais une liste ; c'est un champ nullable documenté, comme le `equipment_id` d'une entité.
- **Les intervalles de `/api/history` sans bonne mesure sont `null`,** et se dessinent comme des trous, et les mauvaises mesures restent hors des moyennes de tendance. Une tendance et un rapport sur la même heure disent maintenant la même chose.
- **Une erreur que l'API ne sait pas placer est un 500** avec une référence dans le journal du serveur, pas un 400. Un appareil qui échoue sur une écriture ou une exploration est un 502. [La barrière d'écriture](/fr/gateway/write-gate/#ce-que-répond-chaque-refus) donne tous les statuts qu'une écriture peut recevoir.
- **`alarm.turn_on`, et tout autre service qu'une entité d'alarme n'accepte pas, est un 400** ("unknown service"). Avant, il répondait succès et ne faisait rien, ce qui est la pire réponse possible.
- **Retirer de la mise en attente une alarme qui ne l'est pas est un 409.** Avant, cela remettait l'alarme à normal quoi qu'elle fasse, ce qui pouvait effacer de la liste une alarme disparue et non acquittée, exactement celle que l'ISA-18.2 existe pour y garder.
- **Le JSON d'un tag porte toujours `minValue`, `maxValue` et `hasRange`,** et `hasRange` seul dit s'il y a une plage. Une plage commençant à 0 ressemblait avant à une absence de minimum.
- **Nouveau : `?dry_run=true` sur `POST /api/services/{domain}/{service}`.** Il exécute les contrôles de la barrière, n'écrit rien, n'audite rien et répond avec le refus que donnerait l'appel réel. `dry_run` accepte `true` ou `false` et rien d'autre ; `yes` est un 400, car une devinette dans le mauvais sens transforme une question en commande.
- **`GET /api/settings`** nomme dans `envVar` la variable d'où une valeur vient réellement, valeurs de repli comprises, et une variable définie sur une chaîne vide compte comme non définie.

Les [notes de version](https://hotloop.io/releases/core/) donnent le reste de ce qui a changé, version par version jusqu'à 4.4.0. Une fois en 4.16.0 et l'historien toujours plein, passez à [Mise à niveau depuis 4.16.0](#mise-à-niveau-depuis-4160), puis à [Mise à niveau depuis 4.17.0](#mise-à-niveau-depuis-4170).

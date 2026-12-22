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
L'index du dépôt de charts conserve les charts du Gateway jusqu'à 4.18.10, si bien que `hotloop/hotloop --version 4.18.10` se résout. IoT et Edge commencent à 4.18.10.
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

Idem pour `hotloop-edge`, `hotloop-iot` et `hotloop-relay`. La base de données est déjà en PostgreSQL 17 depuis 4.18.11, et rien ici ne la change, donc un `helm rollback` vers 4.18.11 ne pose pas de problème.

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

### Quadlet et le Relay

Copiez les nouveaux `hotloop-db.container`, `hotloop-db-upgrade.container` et `hotloop-db-upgrade.sh` depuis le répertoire de votre produit dans `deploy/quadlet/` vers le répertoire des unités, exécutez `systemctl daemon-reload` et redémarrez `hotloop-db.service`. L'unité de la base requiert l'unité de mise à niveau, donc une machine qui n'a reçu que la nouvelle unité de la base ne démarre pas sur des données 16, et dit pourquoi. Le Relay n'a pas de base et rien à faire. Il sort en {{hotloop}} car tous les produits sortent ensemble.

### Changements de l'API depuis 4.18.10

- **Nouvelles routes :** `GET` et `PUT /api/notify/escalation`, `GET /manifest.webmanifest` et `GET /sw.js` (sans session, car un téléphone les demande avant que personne ne soit connecté), `GET /api/integrations` avec `POST /api/integrations/{id}/probe` et `/setup`, `POST /api/auth/kiosk`, `POST /api/auth/activity`, `PUT` et `DELETE /api/users/{username}/pin`, et `DELETE /api/users/{username}/lockout`.
- **Une nouvelle autorisation, `notify.escalation`,** réservée aux administrateurs. Les rôles lecteur et opérateur ne l'ont pas reçue.
- **Deux nouveaux protocoles,** `snmp` et `bacnet`, dans `GET /api/protocols`. Le journal des alarmes a deux nouveaux types d'événement, `escalated` et `escalation-ended`, et un script qui suppose l'ancienne liste les rencontrera.
- **Les heures reviennent en UTC,** toutes celles que renvoie l'historique. Un script qui comparait les chaînes voit le décalage devenir `Z`. Un script qui compare des instants ne voit rien.

## Mise à niveau depuis 4.17.0

Les charts antérieurs à 4.18.10 ne sont plus publiés, le chemin de mise à niveau commence donc à 4.18.10. Suivez la section de 4.18.10.

## Mise à niveau depuis 4.16.0

Les charts antérieurs à 4.18.10 ne sont plus publiés, le chemin de mise à niveau commence donc à 4.18.10. Suivez la section de 4.18.10.

## Mise à niveau depuis 4.3.1

Les charts antérieurs à 4.18.10 ne sont plus publiés, le chemin de mise à niveau commence donc à 4.18.10. Suivez la section de 4.18.10.

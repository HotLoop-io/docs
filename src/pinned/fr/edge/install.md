---
title: "Installer HotLoop Edge {{hotloop}}"
description: "Installez HotLoop Edge sur k3s avec Helm ou sur un PC industriel avec Podman Quadlet. OPC UA et Sparkplug sont actifs dès le premier démarrage."
sidebar:
  label: "Installation"
---

HotLoop Edge est sorti pour la première fois dans la 4.18.10. L'image est `ghcr.io/hotloop-io/hotloop-edge:{{hotloop}}`, construite pour amd64, arm64 et arm/v7, et le chart est `hotloop-edge` dans le même dépôt Helm que le reste de la gamme. Les deux se téléchargent sans connexion. Il n'y a pas de voie Docker ni Compose, et un simple `podman run` lancé depuis un shell qui meurt avec la session n'est pas une installation.

Un cluster utilise Helm. Un PC industriel ou une carte ARM économique sans cluster utilise Podman Quadlet. La base de données se choisit une seule fois : TimescaleDB (par défaut), PostgreSQL simple ou un fichier SQLite sans aucun conteneur de base de données.

## Helm

```bash
helm repo add hotloop https://hotloop.io/hotloop
helm repo update
helm install hotloop hotloop/hotloop-edge --version {{hotloop}} \
  --namespace hotloop --create-namespace
```

Appelez la release `hotloop`, quel que soit le produit. Le nom de la release est celui que portent le volume de la base, les Secrets et le Service, et le garder permet à un site de passer plus tard à un produit supérieur.

Cela déploie Edge, avec TimescaleDB 2.30.1 sur PostgreSQL 17 à côté, sur un volume de 20 Gi, avec 90 jours d'historique. Le chart génère le mot de passe de la base, le jeton MCP et un mot de passe administrateur dans le Secret de la release, et les réutilise à chaque mise à niveau. Il génère aussi `<release>-secret-key`, la clé qui chiffre chaque mot de passe d'appareil que HotLoop conserve. Cette clé fait partie de vos données, et [la page d'installation de la Gateway](/fr/gateway/install/#sauvegardez-la-clé-avant-den-avoir-besoin) explique pourquoi et comment la sauvegarder. C'est la même clé.

Pour PostgreSQL simple ou un fichier SQLite, mettez `database.type` à `postgresql` ou `sqlite` à l'installation. Un fichier SQLite, c'est un seul écrivain sur un seul disque local : une seule réplique, et jamais NFS. Changer de base plus tard passe par une sauvegarde et une restauration, car la nouvelle base démarre vide. [Sauvegardes](/fr/iot/backup/) contient la restauration.

### Se connecter

L'utilisateur est `admin`. Les notes d'installation affichent la commande qui relit le mot de passe :

```bash
kubectl -n hotloop get secret hotloop \
  -o jsonpath='{.data.admin-password}' | base64 -d
kubectl -n hotloop port-forward svc/hotloop 8080:8080
```

Ouvrez `http://localhost:8080`. Les écritures sont désactivées à la livraison : chaque tag est en lecture seule tant que personne ne l'arme, et `safety.allowWrites` reste à `false` jusqu'à ce que vous décidiez que ce boîtier peut déplacer des machines. [La porte d'écriture](/fr/gateway/write-gate/) détaille chaque contrôle, dans l'ordre.

### Ce qu'ajoute Edge, et où le pointer

Les deux sont activés dès la première installation, et chacun reste inactif tant qu'il n'a pas ce qu'il lui faut, si bien qu'aucun n'empêche l'installation ni le démarrage. Mettez l'un ou l'autre à `false` et il ne génère ni listener, ni Service, ni volume, ni Ingress.

**Le serveur OPC UA** est activé (`opcuaServer.enabled`), sur le port 4840, avec l'authentification activée et un identifiant `opcua-reader` généré qu'un administrateur voit sous Paramètres. Fixez `opcuaServer.endpointHost` au nom par lequel un client joint la machine, pour que le certificat y corresponde. [Le serveur OPC UA](/fr/edge/opc-ua-server/) explique le modèle de sécurité, et un client écrit un tag armé via Safe writes.

**La santé du boîtier et le montage de l'hôte.** Le serveur OPC UA du chart sert aussi la santé de ce boîtier (CPU, mémoire, disque, et gigue temps réel quand un agent écrit le fichier) pour le tableau de bord EmberNet, et il crée pour le tableau de bord un identifiant qui peut lire les tags et les valeurs, rien d'autre. C'est activé par défaut : le chart monte la racine de l'hôte sur `/host` et son `/proc` sur `/host/proc`, tous deux en lecture seule, sans ajouter de privilège. Un cluster qui applique le profil Pod Security restreint refuse un hostPath, et il faut alors mettre `opcuaServer.dashboard.boxHealth.enabled: false` pour ne plus avoir ni périphérique ni montage, ou `opcuaServer.dashboard.boxHealth.hostMount: false` pour garder le périphérique, avec la lecture du disque et du CPU signalée comme mauvaise en indiquant quoi monter. [Le serveur OPC UA](/fr/edge/opc-ua-server/#santé-de-la-machine-pour-le-tableau-de-bord-embernet) donne le reste.

**La publication Sparkplug** est activée (`edgePublish.enabled`) et attend une destination. Fixez `edgePublish.broker` et `edgePublish.group`, ou faites-les saisir par un administrateur sous Paramètres, "Où vont les alarmes et les mesures" (ce qui y est enregistré l'emporte sur les valeurs, et le publieur edge le prend au prochain redémarrage). Fixez aussi `edgePublish.node`, sinon l'id du nœud est le nom de la release. La file d'envoi différé vit sur un volume de 1 Gi, `edgePublish.queueMaxBytes` vaut par défaut 64 MiB (environ 248 000 mesures : environ deux minutes à 2 000 mesures par seconde, à environ 240 octets la mesure), et au-delà les plus anciennes mesures sont abandonnées et comptées. `0` signifie sans limite, et une panne assez longue remplit alors le volume. La publication edge demande `replicaCount` 1, et le chart refuse de se générer sinon. [Publication edge et store-and-forward](/fr/edge/edge-publish/) explique ce qu'elle fait quand la liaison montante tombe.

### Ce qu'il faut régler avant qu'une vraie usine le voie

| Valeur | Par défaut | Pourquoi la modifier |
|---|---|---|
| `plant.name`, `plant.siteId` | `HotLoop`, vide | Le nom de l'usine sur les écrans, dans les pages et pour les autres sites. |
| `global.timezone` | `America/New_York` | Les planifications et les changements d'équipe s'y réfèrent. Ce doit être un vrai nom de fuseau. |
| `publicUrl` | vide | L'adresse à laquelle un téléphone sur le Wi-Fi de l'usine joint HotLoop. Sans elle, les notifications n'ont pas de lien de retour. |
| `safety.allowWrites` | `false` | Le commutateur général. Désactivé, rien n'écrit sur une machine, d'où que ce soit. |
| `historian.retentionDays` | `90` | Nombre de jours d'historique conservés. |
| `database.postgresql.persistence.size` | `20Gi` | C'est là que vit votre historique. Dimensionnez-le selon votre nombre de tags et la rétention ci-dessus. |
| `opcuaClient.persistence.enabled` | `false` | Activez-le avant d'ajouter un appareil OPC UA sécurisé, pour que les certificats du client survivent à un redémarrage. |
| `secretKey.existingSecret` | vide | Un Secret que vous gérez, contenant la clé des mots de passe d'appareils. Renseignez-le si vous rendez le chart avec `helm template`. |

## Podman Quadlet

Quadlet transforme les conteneurs en vrais services systemd : ils démarrent au boot sans personne de connecté, redémarrent quand ils meurent et écrivent dans le journal. Il faut **Podman 5.0 ou plus récent**. Debian Bookworm fournit la 4.3, qui n'a pas du tout Quadlet, donc une carte ARM a besoin de Debian Trixie ou plus récent. Mettez le volume de la base sur un SSD USB et non sur la carte SD.

Les unités sont dans le répertoire `edge/` du dépôt HotLoop, sous `deploy/quadlet/`, et portent les mêmes noms que celles d'IoT et de la Gateway. [Podman Quadlet](/fr/install/quadlet/) explique chaque fichier.

```bash
sudo cp hotloop.network hotloop.container hotloop-db.container \
  hotloop-db.volume hotloop-data.volume /etc/containers/systemd/

openssl rand -hex 24 | sudo podman secret create hotloop-db-password -
sudo podman run --rm ghcr.io/hotloop-io/hotloop-edge:stable gen-secret-key \
  | sudo podman secret create hotloop-secret-key -
printf '%s' 'a long admin password' \
  | sudo podman run --rm -i ghcr.io/hotloop-io/hotloop-edge:stable hash-password \
  | sudo podman secret create hotloop-admin-password-hash -

sudo systemctl daemon-reload
sudo systemctl start hotloop.service
sudo systemctl status hotloop.service hotloop-db.service
curl -s localhost:8080/api/status
```

Ouvrez ensuite `http://<this box>:8080` et connectez-vous en tant que `admin`. Gardez une copie de la clé ailleurs que sur ce boîtier, car la perdre oblige à ressaisir chaque mot de passe d'appareil.

L'unité ne publie que le port 8080. Le serveur OPC UA (4840) et le broker MQTT intégré (1883) sont activés dans le conteneur. Pour joindre l'un ou l'autre depuis l'extérieur de la machine, ajoutez une ligne `PublishPort=` pour lui dans `hotloop.container`. L'unité Quadlet garde 90 jours d'historique par défaut, comme le chart.

Vous voulez PostgreSQL simple sur Edge ? C'est l'unité TimescaleDB avec `Environment=HOTLOOP_HISTORIAN_TIMESCALE=false` ajouté à `hotloop.container`. Vous voulez un fichier SQLite ? Utilisez les fichiers de `edge/sqlite/` et rien du répertoire du dessus, car ils partagent les noms d'unités : ce sont `hotloop.container` et `hotloop-data.volume`, et deux secrets, `hotloop-secret-key` et `hotloop-admin-password-hash`.

L'unité suit `:stable`, et Podman la met à jour une fois la minuterie activée :

```bash
sudo systemctl enable --now podman-auto-update.timer
```

Une nouvelle image migre la base de données au démarrage, et si elle ne peut pas démarrer, Podman remet la précédente. Le conteneur de la base ne suit pas `:stable`, si bien qu'une mise à jour de la base de données est toujours une étape que vous décidez. [Mises à jour sûres](/fr/install/auto-update/) dit ce que fait une mise à jour, ce qu'un retour arrière ne peut pas défaire et comment suspendre les mises à jour jusqu'à votre feu vert. Faites une sauvegarde avant d'activer les mises à jour.

## Passer à un produit supérieur

D'IoT à Edge puis à la Gateway, on conserve chaque appareil, tag, entité, automatisation, alarme, utilisateur et heure d'historique. Sous Quadlet, cela consiste à copier le `hotloop.container` et le `hotloop-db.container` du produit supérieur par-dessus les vôtres, et [la gamme](/fr/products/) donne la forme Helm. Le passage a été exécuté sous Quadlet, IoT puis Edge puis la Gateway sur un même volume de base, et en `helm upgrade` sur un vrai cluster. Redescendre d'un produit n'est pas un passage à faire sur un boîtier auquel vous tenez, alors faites d'abord une sauvegarde.

## Jusqu'où il a été exécuté

Les unités Quadlet d'Edge ont été exécutées sous systemd, sans root, y compris une mise à jour qui migre, ne démarre pas et est annulée. Une vraie carte ARM sous systemd en root et les images arm 32 bits ont été exécutées sur du matériel réel, sur machine physique (2026-11-17).

## Licence

HotLoop Edge est sous le HotLoop Source License Agreement 1.0. Sous le HotLoop Source License Agreement 1.0, il est gratuit à l'usage et à code source disponible. Chaque version passe sous AGPL-3.0 ou ultérieure quatre ans après sa publication. L'usage domestique est gratuit, tout comme celui des écoles, des organisations à but non lucratif et des administrations pour leur propre activité. Voir [la page de licence](/fr/license/) et [Utiliser HotLoop en entreprise](/fr/business/).

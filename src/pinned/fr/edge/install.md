---
title: "Installez HotLoop Edge {{hotloop}} sur k3s ou PC"
description: "Installez HotLoop Edge sur k3s avec Helm ou sur un PC industriel avec Podman Quadlet, serveur OPC UA et publication Sparkplug actifs dès le premier démarrage."
sidebar:
  label: "Installation"
---

Vous pouvez faire lire votre machine par Edge dans l'heure, et deux voies d'installation le maintiennent en marche quand le shell qui l'a lancé a disparu. HotLoop Edge est sorti pour la première fois en 4.18.10. L'image est `ghcr.io/hotloop-io/hotloop-edge:{{hotloop}}`, construite pour amd64, arm64 et arm/v7, et le chart est `hotloop-edge`, dans le même dépôt Helm que le reste de la gamme. Les deux se téléchargent sans connexion. Un simple `podman run` sert à essayer, et les deux voies ci-dessous sont les installations qui restent en marche.

Un cluster utilise Helm, et un PC industriel ou un boîtier à bas coût sans cluster utilise Podman Quadlet. Vous choisissez la base de données une seule fois : TimescaleDB (par défaut), PostgreSQL simple, ou un fichier SQLite sans aucun conteneur de base de données.

## Installez sur un cluster avec Helm

```bash
helm repo add hotloop https://hotloop.io/hotloop
helm repo update
helm install hotloop hotloop/hotloop-edge --version {{hotloop}} \
  --namespace hotloop --create-namespace
```

Appelez la release `hotloop`, quel que soit le produit. Le volume de la base, les Secrets et le Service portent le nom de la release : garder ce nom permet à un site de passer plus tard à un produit supérieur.

Cela déploie Edge, avec TimescaleDB 2.30.1 sur PostgreSQL 17 à côté, sur un volume de 20 Gi, avec 90 jours d'historique. Le chart génère le mot de passe de la base, le jeton MCP et un mot de passe administrateur dans le Secret de la release, et les réutilise à chaque mise à niveau. Il génère aussi `<release>-secret-key`, la clé qui chiffre chaque mot de passe d'appareil que HotLoop conserve. Cette clé fait partie de vos données, et [la page d'installation de la Gateway](/fr/gateway/install/#sauvegardez-la-clé-avant-den-avoir-besoin) explique pourquoi et comment la sauvegarder. C'est la même clé.

Pour PostgreSQL simple ou un fichier SQLite, mettez `database.type` à `postgresql` ou `sqlite` à l'installation. Un fichier SQLite, c'est un seul écrivain sur un seul disque local : une seule réplique, et jamais NFS. Changer de base plus tard passe par une sauvegarde et une restauration, car la nouvelle base démarre vide. [Sauvegardes](/fr/iot/backup/) contient la restauration.

### Connectez-vous et ouvrez le premier écran

L'utilisateur est `admin`. Les notes d'installation affichent la commande qui relit le mot de passe :

```bash
kubectl -n hotloop get secret hotloop \
  -o jsonpath='{.data.admin-password}' | base64 -d
kubectl -n hotloop port-forward svc/hotloop 8080:8080
```

Ouvrez `http://localhost:8080`. Chaque tag démarre en lecture seule tant que personne ne l'arme, et `safety.allowWrites` reste à `false` jusqu'à ce que vous décidiez que ce boîtier peut déplacer des machines. [La porte d'écriture](/fr/gateway/write-gate/) détaille chaque contrôle, dans l'ordre.

### Pointez le serveur OPC UA et la publication Sparkplug vers votre usine

Les deux sont actifs dès la première installation. Chacun reste en veille jusqu'à avoir ce qu'il lui faut, donc aucun des deux n'arrête l'installation ni le démarrage. Mettez l'un ou l'autre à `false` et il ne crée ni listener, ni Service, ni volume, ni Ingress.

**Le serveur OPC UA** est activé (`opcuaServer.enabled`), sur le port 4840, avec l'authentification activée et un identifiant `opcua-reader` généré qu'un administrateur voit sous Paramètres. Fixez `opcuaServer.endpointHost` au nom par lequel un client joint la machine, pour que le certificat y corresponde. [Le serveur OPC UA](/fr/edge/opc-ua-server/) explique le modèle de sécurité, et un client écrit un tag armé via Safe writes.

**La santé du boîtier et le montage de l'hôte.** Le serveur OPC UA du chart sert aussi la santé de ce boîtier (CPU, mémoire, disque, et gigue temps réel quand un agent écrit le fichier) pour le tableau de bord EmberNET, et il crée pour le tableau de bord un identifiant qui peut lire les tags et les valeurs, rien d'autre. C'est activé par défaut : le chart monte la racine de l'hôte sur `/host` et son `/proc` sur `/host/proc`, tous deux en lecture seule, sans ajouter de privilège. Un cluster qui applique le profil Pod Security restreint refuse un hostPath, et il faut alors mettre `opcuaServer.dashboard.boxHealth.enabled: false` pour ne plus avoir ni périphérique ni montage, ou `opcuaServer.dashboard.boxHealth.hostMount: false` pour garder le périphérique, avec la lecture du disque et du CPU signalée comme mauvaise en indiquant quoi monter. [Le serveur OPC UA](/fr/edge/opc-ua-server/#santé-de-la-machine-pour-le-tableau-de-bord-embernet) donne le reste.

**La publication Sparkplug** est activée (`edgePublish.enabled`) et attend une destination. Fixez `edgePublish.broker` et `edgePublish.group`, ou faites-les saisir par un administrateur sous Paramètres, "Où vont les alarmes et les mesures" (ce qui y est enregistré l'emporte sur les valeurs, et le publieur edge le prend au prochain redémarrage). Fixez aussi `edgePublish.node`, sinon l'id du nœud est le nom de la release. La file d'envoi différé vit sur un volume de 1 Gi, `edgePublish.queueMaxBytes` vaut par défaut 64 MiB (environ 248 000 mesures : environ deux minutes à 2 000 mesures par seconde, à environ 240 octets la mesure), et au-delà les plus anciennes mesures sont abandonnées et comptées. `0` signifie sans limite, et une panne assez longue remplit alors le volume. La publication edge demande `replicaCount` 1, et le chart refuse de se générer sinon. [Publication edge et store-and-forward](/fr/edge/edge-publish/) explique ce qu'elle fait quand la liaison montante tombe.

### Réglez ces valeurs avant qu'une vraie usine dépende d'Edge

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

## Installez sur un PC avec Podman Quadlet

Quadlet transforme les conteneurs en vrais services systemd. Ils démarrent au boot sans personne connecté, redémarrent s'ils s'arrêtent et écrivent dans le journal. Il demande **Podman 5.0 ou plus**. Debian Bookworm fournit Podman 4.3, qui n'a pas Quadlet : un boîtier à bas coût doit donc passer sur Trixie ou plus récent. Mettez le volume de la base sur un SSD USB et non sur la carte SD.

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

Ouvrez ensuite `http://<this box>:8080` et connectez-vous en `admin`. Gardez une copie de la clé ailleurs que sur ce boîtier : avec la clé, vous ne retapez jamais le mot de passe d'un appareil.

L'unité publie le port 8080. Le serveur OPC UA (4840) et le broker MQTT intégré (1883) sont actifs dans le conteneur, et une ligne `PublishPort=` dans `hotloop.container` atteint l'un ou l'autre depuis l'extérieur du boîtier. L'unité Quadlet garde 90 jours d'historique par défaut, comme le chart.

Pour PostgreSQL simple, prenez l'unité TimescaleDB et ajoutez `Environment=HOTLOOP_HISTORIAN_TIMESCALE=false` à `hotloop.container`. Pour un fichier SQLite, utilisez les fichiers de `edge/sqlite/` et rien du répertoire au-dessus, car ils partagent des noms d'unité : `hotloop.container`, `hotloop-data.volume` et deux secrets, `hotloop-secret-key` et `hotloop-admin-password-hash`.

L'unité suit `:stable`, et Podman la met à jour une fois la minuterie activée :

```bash
sudo systemctl enable --now podman-auto-update.timer
```

Une nouvelle image migre la base au démarrage, et si elle ne peut pas démarrer, Podman remet la précédente. Le conteneur de la base ne suit pas `:stable` : vous choisissez quand la base est mise à jour. [Mises à jour sûres](/fr/install/auto-update/) explique ce que fait une mise à jour, ce qu'un retour arrière ne peut pas défaire et comment suspendre les mises à jour jusqu'à votre signal. Faites une sauvegarde avant d'activer les mises à jour.

## Passez à un produit supérieur sans perdre l'historique

Passer d'IoT à Edge puis au Gateway conserve chaque appareil, tag, entité, automatisation, alarme, utilisateur et heure d'historique. Sur Quadlet, il suffit de copier `hotloop.container` et `hotloop-db.container` du produit supérieur par-dessus les vôtres, et [la gamme](/fr/products/) donne la forme Helm. Ce passage a été exécuté sur Quadlet, d'IoT à Edge puis au Gateway sur un même volume de base, et en `helm upgrade` sur un vrai cluster. Faites d'abord une sauvegarde, et laissez le boîtier sur son produit une fois monté en gamme.

## Éprouvé sous systemd et sur du vrai matériel

Les unités Quadlet d'Edge ont tourné sous systemd, sans privilèges, y compris une mise à jour qui migre, échoue au démarrage et revient en arrière. Un vrai boîtier à bas coût sous systemd en root et les images arm 32 bits ont tourné sur du vrai matériel, en bare metal (2026-11-17).

## Utilisez Edge gratuitement sous la HotLoop Source License

HotLoop Edge est sous le HotLoop Source License Agreement 1.0. Sous le HotLoop Source License Agreement 1.0, il est gratuit à l'usage et à code source disponible. Chaque version passe sous AGPL-3.0 ou ultérieure quatre ans après sa publication. L'usage domestique est gratuit, tout comme celui des écoles, des organisations à but non lucratif et des administrations pour leur propre activité. Voir [la page de licence](/fr/license/) et [Utiliser HotLoop en entreprise](/fr/business/).

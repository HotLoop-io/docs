---
title: "Installer HotLoop Gateway {{hotloop}} avec Helm"
description: "Installez HotLoop Gateway depuis le chart Helm sur k3s ou Kubernetes, connectez-vous et réglez les quelques valeurs clés avant qu'une vraie usine en dépende."
sidebar:
  label: "Installation"
---

Vous pouvez faire tourner dès aujourd'hui l'historien du Gateway sur votre cluster. HotLoop Gateway {{hotloop}} est livré comme image de conteneur pour amd64 et arm64, d'environ 70 Mo sur amd64 et 65 Mo sur arm64, et comme chart Helm. Les deux se téléchargent sans connexion. Il garde les noms sous lesquels il est sorti jusqu'en 4.17.0, image `ghcr.io/hotloop-io/hotloop` et chart `hotloop`, donc personne qui l'utilise n'a rien à changer. Vous avez déjà une version plus ancienne ? Suivez [Mise à niveau](/fr/gateway/upgrading/) plutôt que d'installer par-dessus. C'est un simple `helm upgrade` depuis la 4.17.0, et cela se fait par étapes depuis la 4.16.0 et la 4.3.1.

Deux voies d'installation gardent le Gateway en marche quand le shell qui l'a lancé a disparu : le chart Helm sur n'importe quel Kubernetes, k3s compris, et Podman Quadlet sur un boîtier qui n'est pas dans un cluster, plus bas. Un simple `podman run` sert à essayer, et ces deux-là sont les installations.

## Installez sur un cluster avec Helm

```bash
helm repo add hotloop https://hotloop.io/hotloop
helm repo update
helm install hotloop hotloop/hotloop --version {{hotloop}} \
  --namespace hotloop --create-namespace
```

Cela déploie le Gateway, avec TimescaleDB 2.30.1 à côté sur un volume de 20 Gi, qui garde 90 jours d'historique. La base est un réglage, `database.type` : `timescaledb` est la valeur par défaut, `postgresql` exécute PostgreSQL 17 simple et `sqlite` exécute le Gateway sur un fichier sans aucun pod de base, avec une seule réplique et un stockage local, jamais NFS. Passer de l'une à l'autre plus tard, c'est une sauvegarde et une restauration, car la nouvelle base démarre vide. Un boîtier qui contient déjà des données PostgreSQL 16 passe en 17 à sa prochaine mise à niveau sans rien exécuter de votre part, donc [lisez comment cela se passe](/fr/gateway/upgrading/#mise-à-niveau-depuis-41810) avant de toucher une usine en production. Le chart génère le mot de passe de la base, le jeton MCP et un mot de passe administrateur dans le Secret de la release, et les réutilise à chaque mise à niveau : un `helm upgrade` garde donc tous les mots de passe et vous laisse connecté à votre propre usine.

## Sauvegardez la clé avant d'en avoir besoin

Le chart génère aussi un second Secret, `<release>-secret-key` (`hotloop-secret-key` avec la commande ci-dessus). Il contient la clé qui chiffre chaque mot de passe que HotLoop garde pour un appareil : un `password` OPC UA, MQTT, HTTP, MTConnect ou UniFi, les valeurs d'en-tête HTTP et MTConnect comme les clés d'API, le mot de passe de chaque autre broker MQTT écouté par la découverte et le mot de passe de chaque cible de l'historien. La clé se trouve hors de la base et hors de toute sauvegarde : un export qui sort sur un portable contient du texte chiffré et non les clés de l'usine.

Le chart conserve ce Secret entre les mises à niveau, et aussi après un `helm uninstall`, car une base laissée sur son volume ne sert à rien pour ses identifiants sans lui. Cela veut dire aussi que **la clé fait partie de vos données.** Démarrez le Gateway sans elle et chaque appareil avec un mot de passe scellé reste à l'arrêt, en réessayant, avec une erreur qui nomme la clé dont il a besoin. Une sauvegarde se restaure là où cette clé est montée, et `--restore-from` la refuse nommément partout ailleurs.

Sauvegardez donc le Secret comme vous sauvegardez les autres secrets du cluster, et gardez-le loin de vos sauvegardes. Une clé posée à côté des sauvegardes qu'elle protège ne protège rien.

**Vous rendez le chart au lieu de l'installer ? Apportez votre propre clé.** La clé est générée par un `lookup` que seuls un vrai `helm install` ou `helm upgrade` peuvent faire. Tout ce qui exécute `helm template` et applique le résultat obtient une nouvelle clé à chaque rendu, et la synchronisation suivante verrouille tous les mots de passe scellés. Créez une clé avec `hotloop gen-secret-key`, mettez-la dans un Secret que vous gérez sous la clé `secret.key`, et nommez ce Secret dans `secretKey.existingSecret`. Helm, Fleet et l'App Store EmberNET installent tous pour de vrai et n'ont pas besoin de cela.

Pour qu'un identifiant soit chiffré, mettez-le dans `password`, car un identifiant écrit dans une URL (`mqtt://user:pass@host`) ou dans du texte libre reste en clair. [Identifiants d'appareil](/fr/iot/protocols/#identifiants-dappareil) donne la liste complète de ce qui est chiffré.

## Connectez-vous et ouvrez le premier écran

L'utilisateur est `admin`. Les notes d'installation affichent la commande qui relit le mot de passe :

```bash
kubectl -n hotloop get secret hotloop \
  -o jsonpath='{.data.admin-password}' | base64 -d
kubectl -n hotloop port-forward svc/hotloop 8080:8080
```

Ouvrez `http://localhost:8080`. Le compte administrateur est un amorçage, pas un bouton de réinitialisation. Une fois qu'il existe, changer `auth.admin.password` puis mettre à niveau ne change rien : un mot de passe défini dans l'interface survit donc au prochain déploiement.

Ajoutez maintenant un appareil, découvrez ses tags et essayez d'écrire dans l'un d'eux. Chaque tag démarre en lecture seule et s'arme un par un, et `safety.allowWrites` reste désactivé jusqu'à ce que vous décidiez que ce pod peut déplacer des machines. Votre premier jour avec HotLoop se termine avec chaque machine qui ne fait que ce que vous avez demandé.

## Santé du boîtier et montage de l'hôte

Le serveur OPC UA du chart sert aussi la santé de ce boîtier (CPU, mémoire, disque et gigue temps réel quand un agent écrit le fichier) pour le tableau de bord EmberNET, et il crée pour le tableau de bord un identifiant qui peut lire les tags et les valeurs et rien d'autre, son mot de passe étant gardé dans le Secret `<release>-opcua-dashboard` d'une mise à niveau à l'autre. Les montages sont activés par défaut : le chart monte la racine de l'hôte sur `/host` et son `/proc` sur `/host/proc`, tous deux en lecture seule, et n'ajoute aucun privilège. Un cluster qui applique le profil Pod Security restreint refuse un hostPath ; il faut alors mettre `opcuaServer.dashboard.boxHealth.enabled: false` pour n'avoir ni appareil ni montage, ou `opcuaServer.dashboard.boxHealth.hostMount: false` pour garder l'appareil avec le disque et le CPU marqués invalides et qui dit quoi monter. Le drop-in Quadlet est `deploy/quadlet/opcua-dashboard.conf`.

## Réglez ces valeurs avant qu'une vraie usine dépende du Gateway

Mettez-les dans un fichier de valeurs et installez avec `-f`. Tout ce que vous passez avec `--set` disparaît à la mise à niveau suivante : un réglage dont vous aurez encore besoin va donc dans un fichier de valeurs.

| Valeur | Par défaut | Pourquoi la modifier |
|---|---|---|
| `plant.name`, `plant.siteId` | `HotLoop`, vide | Le nom de l'usine sur les écrans, dans les pages et pour les autres sites. |
| `global.timezone` | `America/New_York` | Les plannings, les rapports et les changements d'équipe s'y règlent. Ce doit être un vrai nom de fuseau (`America/Chicago`, pas `CST`), car un fuseau qui ne se charge pas arrête le démarrage au lieu de tourner discrètement en UTC. |
| `publicUrl` | vide | L'adresse à laquelle un téléphone sur le Wi-Fi de l'usine joint HotLoop. Sans elle, les notifications n'ont pas de lien de retour et ntfy n'a pas de bouton Acquitter. |
| `safety.allowWrites` | `false` | L'interrupteur général. Désactivé, rien n'écrit sur une machine, d'où que ce soit. Activez-le une fois le déploiement revu. |
| `safety.allowMcpWrites` | `true` | Laisse les agents écrire par la même porte, activé depuis la 4.19.4. Il suit l'interrupteur général : avec `safety.allowWrites` désactivé, rien n'écrit, agents compris. Mettez-le à `false` et les agents peuvent toujours lire toute l'usine sans jamais écrire. Les charts définissent toujours un jeton MCP, donc `/mcp` n'est jamais ouvert. |
| `database.postgresql.persistence.size` | `20Gi` | C'est là que vit votre historique. Dimensionnez-le selon votre nombre de tags et `historian.retentionDays` (90). |
| `logbook.retentionDays` | `90` | Jours de changements d'état d'entités que garde le [journal de bord](/fr/iot/logbook/). `0` garde tout jusqu'à ce que le volume soit plein, et le Gateway vous en avertit au démarrage. |
| `secretKey.existingSecret` | vide | Un Secret que vous gérez, contenant la clé des mots de passe d'appareil. Laissez-le vide et le chart en crée un. Renseignez-le si vous rendez le chart avec `helm template`. |
| `database.type` | `timescaledb` | Sur quelle base l'application tourne : `timescaledb`, `postgresql` ou `sqlite`. Un réglage, pas une autre image. |
| `plant.latitude`, `plant.longitude` | vide | Où se trouve l'usine, en degrés décimaux, pour que [le soleil](/fr/iot/sun/) soit calculé sur le boîtier. Les deux ou aucune. |
| `edgePublish.queueMaxBytes` | `67108864` | La limite de la file de coupure quand vous publiez vers l'amont en Sparkplug, 64 MiB. Au-delà, les lectures les plus anciennes sont abandonnées et comptées. `0` signifie illimité, et une coupure assez longue remplit alors le volume. |
| `database.postgresql.enabled` | `true` | Mettez `false` et remplissez `database.external` pour utiliser votre propre PostgreSQL. Avec l'extension TimescaleDB vous avez une hypertable, sans elle un partitionnement natif. |
| `opcuaClient.persistence.enabled` | `false` | Activez-le avant d'ajouter un appareil OPC UA sécurisé. Sans lui, les certificats du client n'ont nulle part où survivre à un redémarrage, et l'appareil refuse de se connecter plutôt que de vous faire réapprouver la confiance des deux côtés après chaque redéploiement. |
| `ingress` | activé, tout hôte | L'Ingress répond à tout hôte que sert votre classe d'ingress. Fixez `ingress.hosts[0].host` pour le limiter à un nom, ou `ingress.enabled: false` pour n'en avoir aucun. |

Chaque tag démarre en lecture seule, et cela protège vos machines. Même avec `safety.allowWrites` activé, un tag reste en lecture seule jusqu'à ce que vous l'armiez séparément, et chaque valeur est vérifiée par rapport à la plage du tag et refusée, jamais tronquée. [La porte d'écriture](/fr/gateway/write-gate/) détaille chaque contrôle, dans l'ordre.

## Installez sur un boîtier avec Podman Quadlet

Utilisez Quadlet pour un boîtier qui n'est pas dans un cluster. Il transforme les conteneurs en vrais services systemd qui démarrent au boot sans personne connecté, redémarrent s'ils s'arrêtent et écrivent dans le journal. Il demande **Podman 5.0 ou plus**. Debian Bookworm fournit Podman 4.3, qui n'a pas Quadlet : un boîtier à bas coût doit donc passer sur Trixie ou plus récent. Mettez le volume de la base sur un SSD USB et non sur la carte SD.

Les unités se trouvent dans le répertoire `gateway/` du dépôt HotLoop, sous `deploy/quadlet/`. [Podman Quadlet](/fr/install/quadlet/) explique chaque fichier.

```bash
sudo cp hotloop.network hotloop.container hotloop-db.container \
  hotloop-db.volume hotloop-data.volume /etc/containers/systemd/

openssl rand -hex 24 | sudo podman secret create hotloop-db-password -
sudo podman run --rm ghcr.io/hotloop-io/hotloop:stable gen-secret-key \
  | sudo podman secret create hotloop-secret-key -
printf '%s' 'a long admin password' \
  | sudo podman run --rm -i ghcr.io/hotloop-io/hotloop:stable hash-password \
  | sudo podman secret create hotloop-admin-password-hash -

sudo systemctl daemon-reload
sudo systemctl start hotloop.service
sudo systemctl status hotloop.service hotloop-db.service
curl -s localhost:8080/api/status
```

Ouvrez ensuite `http://<this box>:8080` et connectez-vous en `admin`. Les trois secrets sont le mot de passe de la base, la clé des mots de passe d'appareils (sauvegardez-la ailleurs que sur ce boîtier, pour la même raison que plus haut) et le hash bcrypt du mot de passe de l'administrateur, qui remplace le mot de passe lui-même. L'unité garde 90 jours d'historique et suit `:stable`.

Pour PostgreSQL simple au lieu de TimescaleDB, ajoutez `Environment=HOTLOOP_HISTORIAN_TIMESCALE=false` à `hotloop.container`. Pour un fichier SQLite, utilisez les fichiers de `gateway/sqlite/` et rien du répertoire au-dessus, car ils partagent des noms d'unité : `hotloop.container` et `hotloop-data.volume`, et deux secrets, `hotloop-secret-key` et `hotloop-admin-password-hash`.

Activez le minuteur de Podman une fois par boîtier et le Gateway se met à jour tout seul :

```bash
sudo systemctl enable --now podman-auto-update.timer
```

Le conteneur de la base ne suit pas `:stable` : vous choisissez quand la base est mise à niveau, et une mise à jour qui ne peut pas démarrer revient en arrière. [Mises à jour sûres](/fr/install/auto-update/) explique ce que fait une mise à jour, ce qu'un retour arrière ne peut pas défaire et comment suspendre les mises à jour jusqu'à votre signal. Ce sont les unités qui ont réellement tourné : sans privilèges sous systemd, y compris une mise à jour qui migre, échoue au démarrage et revient en arrière. Elles ont depuis tourné en bare metal (2026-11-17).

## Ajoutez votre premier appareil et voyez arriver les tags

Ajoutez un appareil, découvrez ses tags et regardez-les arriver. [Protocoles](/fr/iot/protocols/) dit jusqu'où chaque pilote a été éprouvé, y compris les deux qui ont tourné sur du matériel réel le 2026-11-17, S7comm et EtherNet/IP. Si vous l'exploitez sous EmberCORE, EmberCORE le trouve tout seul et le relaie à l'adresse interne du cluster, sans ingress.

## Utilisez le Gateway gratuitement sous la HotLoop Source License

HotLoop Gateway est sous le HotLoop Source License Agreement 1.0. Sous le HotLoop Source License Agreement 1.0, il est gratuit à l'usage et à code source disponible. Chaque version passe sous AGPL-3.0 ou ultérieure quatre ans après sa publication. L'usage domestique est gratuit, tout comme celui des écoles, des organisations à but non lucratif et des administrations pour leur propre activité. Voir [la page de licence](/fr/license/) et [Utiliser HotLoop en entreprise](/fr/business/).

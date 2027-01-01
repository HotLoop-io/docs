---
title: "Installez HotLoop Relay avec Helm ou Quadlet"
description: "Faites tourner HotLoop Relay sur un cluster avec Helm, ou sur un boîtier à bas coût ou un PC industriel avec Podman Quadlet, fichiers d'unité inclus."
sidebar:
  label: "Installation"
---

Deux voies d'installation gardent les mesures de votre machine transmises quand la liaison tombe. HotLoop Relay tourne depuis le chart Helm sur un cluster ou depuis une unité Podman Quadlet sur un boîtier qui n'en fait pas partie. Les deux démarrent au boot et redémarrent s'ils s'arrêtent. Un simple `podman run` depuis une session SSH est un moyen rapide d'essayer le Relay. Le conteneur part avec la session quand quelqu'un se déconnecte, et l'historien se retrouve avec un trou que personne ne remarque : utilisez donc Helm ou Quadlet pour un Relay qui compte.

Quelle que soit la voie choisie, le Relay a besoin de deux choses : un broker où publier et un id de groupe Sparkplug. L'image se télécharge sans connexion.

## Mettez à niveau sur place un Edge Relay existant

Edge Relay est désormais HotLoop Relay. Une installation déjà en marche continue de fonctionner. L'image `ghcr.io/hotloop-io/hotloop-edge-relay` est la même image, `:stable` compris. Mettez à niveau une release Helm existante avec le chart `hotloop-edge-relay`, pour que le sélecteur du pod reste le même. Une nouvelle installation utilise `hotloop-relay`. Le binaire `/edge-relay` est le même fichier que `/relay`. `HOTLOOP_EDGE_RELAY_*` est lu quand `HOTLOOP_RELAY_*` n'est pas défini. Le fichier Quadlet `edge-relay.container` installe toujours `edge-relay.service`. N'installez qu'un seul des deux fichiers, `edge-relay.container` ou `relay.container`. Le sujet de configuration `hotloop/edge-relay-config/<group>/<node>` ne change pas.

:::note[Si vous venez de la 4.17.0 ou de la 4.16.0]
Mettez le chart à niveau avec `--reset-then-reuse-values`, et les utilisateurs de Quadlet prennent le nouveau `relay.container`, qui suit `:stable` au lieu d'épingler une version. [Mise à niveau depuis la 4.18.10](/fr/gateway/upgrading/#quadlet-et-le-relay) a la partie du Relay.
:::

## Décrivez vos appareils et vos tags dans un fichier d'appareils

Les deux méthodes lisent le même document : les appareils à interroger et les tags à lire dessus.

```json
{
  "devices": [
    {
      "id": "press-01",
      "name": "Press 1",
      "protocol": "opcua",
      "address": "opc.tcp://press-01.local:4840",
      "enabled": true,
      "pollIntervalMs": 1000
    }
  ],
  "tags": [
    {
      "deviceId": "press-01",
      "name": "Zone1_Temp",
      "address": "ns=2;s=Zone1.Temp",
      "dataType": "float",
      "enabled": true
    }
  ]
}
```

Ce sont les mêmes formes d'appareil et de tag que celles acceptées par l'API du Gateway, vérifiées avec les mêmes règles : un appareil a besoin d'un protocole que HotLoop connaît, et un tag a besoin d'un appareil qui existe. En plus, le Relay attrape les deux erreurs qu'un fichier édité à la main fait et qu'une base de données aurait attrapées. Il refuse un id d'appareil déclaré deux fois et un tag qui pointe vers un appareil jamais déclaré.

Le Relay lit le fichier local au démarrage et de nouveau quand un envoi est effacé, donc redémarrez le Relay après l'avoir modifié. Un fichier d'appareils envoyé depuis un Gateway est celui qui s'applique en direct, et il l'emporte sur le fichier local tant qu'il existe.

Le fichier peut aussi porter une liste `discovery` de brokers MQTT que le Relay écoute pour trouver des appareils qui s'annoncent d'eux-mêmes, en lecture seule. [La référence](/fr/relay/reference/) donne le format.

Le bloc `config` d'un appareil peut contenir des identifiants, comme le `username` et le `password` OPC UA. Ils sont dans ce fichier en clair, et le Relay n'a aucune API derrière laquelle les cacher, donc l'endroit où vit le fichier compte. Les deux voies ci-dessous s'en occupent.

## Installez sur un cluster avec Helm

```bash
helm repo add hotloop https://hotloop.io/hotloop
helm repo update
helm install press-line-3 hotloop/hotloop-relay \
  --version {{hotloop}} --namespace hotloop --create-namespace \
  --set edgePublish.broker=tcp://gateway.plant.local:1883 \
  --set edgePublish.group=Plant1 \
  --set edgePublish.node=press-line-3 \
  -f devices.yaml
```

Réglez `edgePublish.broker` et `edgePublish.group`, car le chart refuse de s'afficher sans eux. Réglez aussi `edgePublish.node`. Laissé vide, c'est le nom d'hôte du pod, et le pod d'un Deployment reçoit un nouveau nom à chaque remplacement. Après le prochain drainage de nœud, le parc du Gateway et chaque hôte Sparkplug en amont verraient un tout nouveau nœud de périphérie, et celui que vous avez enregistré apparaîtrait hors ligne.

Mot de passe du broker : mettez-le dans `edgePublish.password`, ou nommez un Secret avec une clé `password` dans `edgePublish.existingSecret`. Activez `edgePublish.tls` si le broker parle TLS.

`devices.yaml` contient les deux mêmes listes que le fichier d'appareils, sous `devices:` et `tags:` :

```yaml
devices:
  - id: press-01
    name: Press 1
    protocol: opcua
    address: "opc.tcp://press-01.local:4840"
    enabled: true
    pollIntervalMs: 1000
tags:
  - deviceId: press-01
    name: Zone1_Temp
    address: "ns=2;s=Zone1.Temp"
    dataType: float
    enabled: true
```

Cela finit dans un ConfigMap et dans l'enregistrement de la release Helm. Quiconque peut lire les ConfigMaps du namespace peut les lire. Si un appareil porte un mot de passe, mettez tout le fichier d'appareils dans un Secret sous la clé `devices.json` et nommez-le. Le Secret est monté à la place du ConfigMap, et `devices` et `tags` sont ignorés :

```bash
kubectl -n hotloop create secret generic press-devices --from-file=devices.json
helm upgrade press-line-3 hotloop/hotloop-relay --version {{hotloop}} \
  --reset-then-reuse-values --set devicesSecret=press-devices
```

Utilisez `--reset-then-reuse-values` et évitez `--reuse-values`. Le simple rejoue les valeurs que la release a déjà et ignore toute valeur par défaut ajoutée par un chart plus récent. Sur un Relay installé en 4.16.0, il abandonne `pushedDevicesFile`, donc un envoi retourne mourir sur le montage en lecture seule, et rien n'échoue pour vous le dire.

Les notes d'installation avertissent ensuite qu'aucun appareil n'est configuré, car elles comptent la liste `devices` du chart, que vous avez laissée vide. Vérifiez plutôt `/status` :

```bash
kubectl -n hotloop logs deploy/press-line-3
kubectl -n hotloop port-forward svc/press-line-3 8081:8081
curl localhost:8081/status
```

### La file de transmission et son volume

La file de transmission vit sur son propre PVC, de 256Mi par défaut (`persistence.size`), donc les mesures en tampon survivent au déplacement du pod. Le même volume contient le certificat client OPC UA et son magasin de confiance dans `/data/opcua-client-pki`. Un serveur sécurisé fait alors confiance au Relay une fois, et non après chaque redémarrage.

`edgePublish.queueMaxBytes` vaut 64 MiB par défaut (`67108864`), alors qu'il valait `0`, sans limite. Au-delà du plafond, les mesures les plus anciennes sont abandonnées et comptées. Cela fait environ 248 000 mesures, soit environ deux minutes à 2 000 mesures par seconde : dimensionnez-le avec votre propre débit, environ 240 octets par mesure avec des noms de tag courts (mesuré sur la même file dans Edge 4.21.1), et gardez-le bien sous `persistence.size`. Mettez `0` et c'est de nouveau sans limite : une coupure de broker assez longue remplit alors le volume au lieu d'abandonner les vieilles mesures, un volume plein est une seconde coupure empilée sur la première, et les notes d'installation le disent. Un Relay mis à niveau avec `--reuse-values` garde ce qu'il avait.

Vous pouvez tourner avec `persistence.enabled=false` depuis la 4.17.0 (en 4.16.0, cela tuait le Relay au démarrage). Le Relay utilise alors un emptyDir dans `/data`, plafonné à `persistence.size`. Chaque remplacement du pod perd la file de transmission et chaque mesure qu'elle contient. Un drainage de nœud, une éviction, un `kubectl delete pod` et un `helm upgrade` qui renouvelle le pod le remplacent tous. Le remplaçant perd aussi tout fichier d'appareils envoyé, donc le Relay revient aux `devices` du chart, et il perd le certificat client OPC UA, donc chaque serveur sécurisé refait confiance au Relay à partir de zéro. Les notes d'installation affichent cet avertissement. Cela convient pour un essai, et un Relay dont les mesures comptent garde le PVC.

Un fichier d'appareils envoyé vit sur ce même volume, dans `/data/pushed-devices.json` (`pushedDevicesFile` dans les valeurs du chart). Il l'emporte sur les `devices` du chart tant qu'il existe, à travers les redémarrages, les replanifications et un `helm upgrade` qui change `devices`. Le Relay journalise le fichier dont il a démarré. Pour revenir à la liste du chart, effacez l'envoi avec `DELETE /api/fleet/{id}/config` sur le Gateway pendant que le Relay est connecté, et il passe aussitôt à la liste du chart. Un envoi s'applique aussi en direct, sans redémarrage.

## Installez sur un boîtier avec Podman Quadlet

Utilisez Quadlet sur un boîtier à bas coût ou un PC industriel hors de tout cluster. Il transforme le conteneur en vrai service systemd. Le service démarre au boot sans personne connecté, redémarre s'il s'arrête et écrit dans le journal. Cette unité a tourné sur Podman 4.9.3, et ses clés ont été vérifiées avec le binaire `quadlet` de Podman 5.8.6. Debian Bookworm fournit Podman 4.3, qui n'a pas Quadlet, donc utilisez Trixie ou plus récent.

L'unité et son volume de données se trouvent dans `deploy/quadlet/` dans le dépôt HotLoop, à côté de `devices.example.json`. Créez d'abord les répertoires :

```bash
sudo mkdir -p /etc/containers/systemd /etc/relay
```

Enregistrez ceci sous `/etc/containers/systemd/relay.container`, et changez le broker, le groupe et le nœud pour cette machine :

```ini
[Unit]
Description=HotLoop Relay
Documentation=https://hotloop.io/docs/relay/reference/
After=network-online.target
Wants=network-online.target

[Container]
# Every box tracks :stable, so this line never needs editing.
Image=ghcr.io/hotloop-io/hotloop-relay:stable
AutoUpdate=registry
ContainerName=relay

# The image has no shell or curl, so the binary asks itself. A JSON array,
# not a string, because a string runs through /bin/sh -c and there isn't one.
HealthCmd=["/relay", "--healthcheck"]
HealthInterval=10s
HealthRetries=3
HealthStartPeriod=20s
Notify=healthy
# Podman 4.9 reads Notify=healthy as plain true. Without this line a broken
# release is not rolled back there.
PodmanArgs=--sdnotify=healthy

# The image digest, written by the ExecStartPre below, for the Gateway's fleet list.
EnvironmentFile=/run/relay/relay.env

Environment=HOTLOOP_EDGE_PUBLISH_BROKER=tcp://gateway.example.local:1883
Environment=HOTLOOP_EDGE_PUBLISH_GROUP=Plant1
Environment=HOTLOOP_EDGE_PUBLISH_NODE=press-line-3
# The outage queue's limit, 64 MiB.
Environment=HOTLOOP_EDGE_PUBLISH_QUEUE_MAX_BYTES=67108864
Environment=HOTLOOP_RELAY_DEVICES_FILE=/etc/relay/devices.json
# Where a pushed device file lands, instead of failing on the read-only
# mount below. It wins over the file above for as long as it exists.
Environment=HOTLOOP_RELAY_PUSHED_FILE=/data/pushed-devices.json
Environment=HOTLOOP_LOG_LEVEL=info

# Delete this line if the broker takes anonymous connections.
Secret=relay-broker-password,type=env,target=HOTLOOP_EDGE_PUBLISH_PASSWORD

Volume=/etc/relay/devices.json:/etc/relay/devices.json:ro,Z
Volume=relay-data.volume:/data

# Only reachable from this host, so /status needs no auth.
PublishPort=127.0.0.1:8081:8081

User=65532:65532
ReadOnly=true
Tmpfs=/tmp
NoNewPrivileges=true
DropCapability=all

[Service]
Restart=always
RestartSec=5
# Exit status 75 is a relay stopping because an operator approved an update.
SuccessExitStatus=75

RuntimeDirectory=relay
ExecStartPre=/bin/sh -c '/usr/bin/podman image exists ghcr.io/hotloop-io/hotloop-relay:stable || /usr/bin/podman pull ghcr.io/hotloop-io/hotloop-relay:stable'
ExecStartPre=/bin/sh -c 'echo HOTLOOP_IMAGE_DIGEST=$$(/usr/bin/podman image inspect --format "{{.Digest}}" ghcr.io/hotloop-io/hotloop-relay:stable) > /run/relay/relay.env'

# A bad image fails three healthchecks in about a minute, and then it is rolled back.
TimeoutStartSec=120

[Install]
WantedBy=multi-user.target
```

Et ceci sous `/etc/containers/systemd/relay-data.volume`. Il contient la file de transmission et tout fichier d'appareils poussé. C'est un volume nommé pour qu'il survive à un `podman system prune`, et pour que son propriétaire corresponde à l'utilisateur non root du conteneur sans chown :

```ini
[Volume]
```

Placez le fichier d'appareils dans `/etc/relay/devices.json`, puis :

```bash
printf '%s' 'your-broker-password' | \
  sudo podman secret create relay-broker-password -
sudo systemctl daemon-reload
sudo systemctl start relay.service
sudo systemctl status relay.service
curl localhost:8081/status
```

Si votre broker accepte les connexions anonymes, ignorez le secret et supprimez la ligne `Secret=`, ce qui convient à un réseau OT isolé. Le `:Z` sur le montage du fichier d'appareils est pour SELinux, et sans effet sur une distribution qui n'en a pas.

Pour changer les appareils depuis le boîtier, modifiez le fichier et lancez `sudo systemctl restart relay.service`. Un fichier d'appareils envoyé depuis le Gateway n'a besoin de rien de tout cela, car il s'applique en direct. Tant qu'un envoi est en place, c'est ce que le Relay exécute et depuis quoi il démarre, donc vos modifications du fichier local ne prennent effet qu'une fois l'envoi effacé avec `DELETE /api/fleet/{id}/config` sur le Gateway. Quand quelque chose semble anormal, faites `sudo journalctl -u relay.service` avant tout. Le Relay dit sur quel fichier il est, et pourquoi il a rejeté un fichier d'appareils ou un envoi, et le lire prend moins de temps que de douter de votre JSON.

### Laissez Podman mettre à jour le Relay et revenir d'une mauvaise image

L'unité suit `:stable`, et Podman la met à jour une fois son minuteur activé :

```bash
sudo systemctl enable --now podman-auto-update.timer
```

Quand la minuterie se déclenche, Podman télécharge `:stable`, et si l'empreinte a changé il redémarre l'unité sur la nouvelle image. L'unité n'est pas active tant que le healthcheck propre du Relay ne passe pas, donc si la nouvelle image ne le passe jamais, Podman remet la précédente et la démarre. Une version qui ne peut pas démarrer coûte quelques minutes sur un boîtier, et le Relay ne reste pas à l'arrêt. La file de transmission et un fichier d'appareils envoyé vivent sur le volume de données, qu'une nouvelle image ne touche pas. La liste de parc du Gateway montre la version et l'empreinte d'image de chaque Relay et journalise une ligne quand l'une change.

Podman met à jour chaque conteneur étiqueté de la machine quand il s'exécute, pas seulement celui-ci. Un site qui veut qu'une personne dise quand a deux options facultatives, toutes deux dans `deploy/quadlet/`. `relay-hold.conf` retient les mises à jour jusqu'à ce qu'un administrateur du Gateway les approuve avec `POST /api/fleet/{id}/update`, et il demande la minuterie coupée pour toute la machine. `update-window.conf` ne laisse la minuterie se déclencher que dans une fenêtre, comme le dimanche à 03:00. Le Gateway liste ce que chaque Relay exécute maintenant. La retenue a été exécutée avec une vraie mise à jour retenue 30 secondes puis acceptée sur approbation, et la page de référence, [Mettre à jour un Relay](/fr/relay/reference/#mettre-à-jour-un-relay), a tout ce qu'elle fait et ne peut pas faire.

## Gérez chaque Relay depuis un seul Gateway

La gestion de parc est activée par défaut dans le Gateway. Sans `HOTLOOP_FLEET_BROKER`, il écoute sur le broker intégré du Gateway lui-même, donc un Relay pointé vers le Gateway apparaît sans rien configurer. Pour utiliser un autre broker, pointez `HOTLOOP_FLEET_BROKER` vers le broker sur lequel les Relay publient, avec `HOTLOOP_FLEET_USER`, `HOTLOOP_FLEET_PASSWORD` et `HOTLOOP_FLEET_TLS` s'il en a besoin. Le chart du Gateway n'a pas de valeurs de parc propres, donc elles vont dans son `extraEnv` :

```yaml
extraEnv:
  - name: HOTLOOP_FLEET_ENABLED
    value: "true"
  - name: HOTLOOP_FLEET_BROKER
    value: tcp://gateway.plant.local:1883
```

Enregistrez ensuite chaque Relay par son groupe et son nœud. Un Relay qui apparaît sur le broker devient membre du parc quand vous l'enregistrez. Faites un `POST` de ceci vers `/api/fleet` en tant qu'utilisateur avec `fleet.write` :

```json
{
  "id": "press-line-3",
  "name": "Press line 3",
  "group": "Plant1",
  "nodeId": "press-line-3",
  "statusUrl": "http://press-line-3.hotloop.svc:8081"
}
```

`statusUrl` est facultatif. Sans lui, le Gateway sait si le Relay est en ligne ou non grâce aux births et deaths. Avec lui, le Gateway interroge aussi le `/status` du Relay pour la profondeur de la file et le nombre d'appareils. Un Relay qu'il ne peut pas joindre s'affiche comme injoignable, jamais comme un zéro sain. L'unité Quadlet ci-dessus publie le 8081 sur `127.0.0.1`. Changez `PublishPort=` pour qu'un Gateway sur un autre boîtier atteigne `/status`, et alors n'importe qui sur ce réseau l'atteint aussi.

À partir de là, le Gateway suit le Relay. Il peut envoyer `POST /api/fleet/{id}/rebirth`, `POST /api/fleet/{id}/restart`, `POST /api/fleet/{id}/update` ou `POST /api/fleet/{id}/config`. Ce dernier est l'envoi, disponible depuis la 4.17.0 et appliqué en direct depuis la 4.18.10. `DELETE /api/fleet/{id}/config` efface un envoi, et le Relay revient aussitôt à son fichier local. Vous pilotez tout cela par l'API et MCP. Avant de vous y fier, verrouillez l'ACL du broker pour que seul le Gateway puisse publier des commandes et des fichiers d'appareils. [La vue d'ensemble](/fr/relay/overview/#qui-peut-lui-donner-des-ordres) dit pourquoi.

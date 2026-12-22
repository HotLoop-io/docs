---
title: "Installer le Relay avec Helm ou Quadlet"
description: "Exécutez HotLoop Relay sur un cluster avec Helm, ou sur un petit boîtier ou PC industriel en service systemd avec Podman Quadlet. Unités complètes."
sidebar:
  label: "Installation"
---

## Mettre à jour un Edge Relay déjà installé

Edge Relay s'appelle maintenant HotLoop Relay. Une installation déjà en service continue de fonctionner. L'image `ghcr.io/hotloop-io/hotloop-edge-relay` est la même image, `:stable` compris. Mettez à jour une release Helm existante avec le chart `hotloop-edge-relay`, pour que le sélecteur du pod reste le même. Une installation neuve utilise `hotloop-relay`. `/edge-relay` est le même binaire que `/relay`, et `HOTLOOP_EDGE_RELAY_*` est lu quand la variable `HOTLOOP_RELAY_*` correspondante n'est pas définie. Le fichier Quadlet `edge-relay.container` installe toujours `edge-relay.service`. Ne l'installez pas à côté de `relay.container`. Le sujet de configuration `hotloop/edge-relay-config/<group>/<node>` ne change pas.

Deux méthodes prises en charge, toutes deux en conteneurs, toutes deux démarrant au boot et redémarrant en cas d'arrêt : le chart Helm sur un cluster, et une unité Podman Quadlet sur une machine qui n'en fait pas partie. Un simple `podman run` lancé depuis une session SSH n'en fait pas partie. C'est ainsi qu'une machine de périphérie cesse discrètement de transmettre la première fois que quelqu'un se déconnecte et que le conteneur part avec, et personne ne s'en aperçoit avant que l'historian ait un trou. Il n'y a pas non plus de voie Docker.

Quelle que soit la méthode, le relay a besoin de deux choses : un broker sur lequel publier et un identifiant de groupe Sparkplug. L'image se télécharge sans connexion.

:::note[Si vous venez de la 4.17.0 ou de la 4.16.0]
À partir de la 4.17.0, mettez le chart à niveau avec `--reset-then-reuse-values`, et les utilisateurs de Quadlet prennent le nouveau `relay.container`, qui suit `:stable` au lieu de figer la 4.17.0. [Mise à niveau depuis la 4.17.0](/fr/gateway/upgrading/#le-relay-et-quadlet) contient la partie du relay. Le relay de la 4.16.0 ne pouvait recevoir un fichier d'appareils poussé dans aucune des deux installations ci-dessous : l'envoi échouait sur un montage en lecture seule pendant que le Gateway affichait `config pushed`, et `persistence.enabled=false` ne démarrait même pas. La 4.17.0 a corrigé les deux, et [Mise à niveau depuis la 4.16.0](/fr/gateway/upgrading/#le-relay) contient cette partie, y compris l'envoi périmé que le broker peut renvoyer au premier démarrage.
:::

## Le fichier d'appareils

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

Ce sont les mêmes formes d'appareil et de tag que celles de l'API du Gateway, vérifiées avec les mêmes règles : un appareil a besoin d'un protocole que HotLoop connaît, et un tag a besoin d'un appareil qui existe. En plus, le relay refuse un identifiant d'appareil déclaré deux fois et un tag qui pointe vers un appareil jamais déclaré, les deux erreurs qu'un fichier édité à la main fait et qu'une base de données aurait attrapées à votre place.

Le fichier local est lu au démarrage, et de nouveau quand un envoi est effacé. Modifiez-le, redémarrez le relay. Il n'est pas surveillé. Un fichier d'appareils poussé depuis un Gateway est celui qui s'applique en direct, et il l'emporte sur celui-ci tant qu'il existe.

Le fichier peut aussi contenir une liste `discovery` de brokers MQTT que le relay écoute pour découvrir des appareils qui s'annoncent, en lecture seule. [La référence](/fr/relay/reference/) donne le format.

Le bloc `config` d'un appareil peut contenir des identifiants, comme le `username` et le `password` d'OPC UA. Ils sont dans ce fichier en clair, et le relay n'a pas d'API derrière laquelle les cacher, donc l'emplacement du fichier compte. Les deux voies ci-dessous s'en occupent.

## Helm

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

`edgePublish.broker` et `edgePublish.group` sont obligatoires, et le chart refuse de se générer sans eux. Définissez aussi `edgePublish.node`. Laissé vide, c'est le nom d'hôte du pod, et le pod d'un Deployment reçoit un nouveau nom à chaque remplacement. Après le prochain drain de nœud, la flotte du Gateway et tous les hôtes Sparkplug en amont voient un nœud de périphérie tout neuf, et celui que vous aviez enregistré apparaît hors ligne.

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

Elles finissent dans un ConfigMap et dans l'enregistrement de la release Helm, et quiconque peut lire les ConfigMaps du namespace peut les lire. Si un appareil porte un mot de passe, mettez tout le fichier d'appareils dans un Secret sous la clé `devices.json` et nommez-le à la place. Le Secret est monté à la place du ConfigMap, et `devices` et `tags` sont ignorés :

```bash
kubectl -n hotloop create secret generic press-devices --from-file=devices.json
helm upgrade press-line-3 hotloop/hotloop-relay --version {{hotloop}} \
  --reset-then-reuse-values --set devicesSecret=press-devices
```

`--reset-then-reuse-values`, pas `--reuse-values`. Le simple rejoue les valeurs que la release a déjà et saute toute valeur par défaut qu'un chart plus récent a ajoutée. Lancez-le sur un relay installé en 4.16.0 et il perd `pushedDevicesFile`, donc un envoi se remet à échouer sur le montage en lecture seule, sans que rien n'échoue pour vous prévenir.

Les notes d'installation avertiront alors qu'aucun appareil n'est configuré. Elles comptent la liste `devices` du chart, que vous avez laissée vide. Vérifiez plutôt `/status`:

```bash
kubectl -n hotloop logs deploy/press-line-3
kubectl -n hotloop port-forward svc/press-line-3 8081:8081
curl localhost:8081/status
```

### La file de transmission et son volume

La file de transmission vit sur son propre PVC, de 256Mi par défaut (`persistence.size`), de sorte que les lectures en tampon survivent au déplacement du pod. Le même volume contient le certificat client OPC UA et son magasin de confiance dans `/data/opcua-client-pki`, pour qu'un serveur sécurisé fasse confiance au relay une fois, pas après chaque redémarrage.

`edgePublish.queueMaxBytes` vaut 64 MiB par défaut (`67108864`), alors qu'il valait `0`, sans limite. Au-delà du plafond, les lectures les plus anciennes sont abandonnées et comptées. Cela fait environ 248 000 lectures, environ deux minutes à 2 000 lectures par seconde, alors dimensionnez-le d'après votre propre débit, environ 240 octets par lecture avec des noms de tag courts (mesuré sur la même file dans Edge 4.21.1), et gardez-le nettement sous `persistence.size`. Mettez-le à `0` et il est de nouveau sans limite : une panne de broker assez longue remplit alors le volume au lieu d'abandonner les anciennes lectures, un volume plein est une seconde panne empilée sur la première, et les notes d'installation le disent. Un relay mis à niveau avec `--reuse-values` garde ce qu'il avait.

`persistence.enabled=false` démarre depuis la 4.17.0 (en 4.16.0 il tuait le relay au démarrage), avec un emptyDir sur `/data` plafonné à `persistence.size`. Sachez ce que cela coûte avant de le choisir : chaque fois que le pod est remplacé (un drain de nœud, une éviction, un `kubectl delete pod`, un `helm upgrade` qui le redéploie), il perd la file de transmission et toutes les lectures qui y sont en tampon, tout fichier d'appareils poussé (le relay revient discrètement aux `devices` du chart) et le certificat client OPC UA, donc chaque serveur sécurisé doit de nouveau faire confiance au relay. Les notes d'installation affichent cet avertissement. Convient pour un essai. Pour un relay dont les lectures comptent, gardez le PVC.

Un fichier d'appareils poussé vit sur ce même volume, dans `/data/pushed-devices.json` (`pushedDevicesFile` dans les valeurs du chart), et l'emporte sur les `devices` du chart tant qu'il existe, à travers les redémarrages, les replanifications et un `helm upgrade` qui change `devices`. Le relay journalise le fichier depuis lequel il a démarré. Pour revenir à la liste du chart, effacez l'envoi avec `DELETE /api/fleet/{id}/config` sur le Gateway pendant que le relay est connecté, et il bascule sur la liste du chart sur-le-champ. Un envoi s'applique aussi en direct, sans redémarrage.

## Quadlet

Pour un Pi ou un PC industriel hors de tout cluster. Quadlet transforme le conteneur en un vrai service systemd : il démarre au boot sans que personne soit connecté, redémarre s'il s'arrête et journalise dans le journal. Cette unité a été exécutée sur Podman 4.9.3, et ses clés ont été vérifiées avec le binaire `quadlet` de Podman 5.8.6. Raspberry Pi OS Bookworm fournit la 4.3, qui n'a aucun Quadlet, utilisez donc Trixie ou plus récent.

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

Le broker accepte les connexions anonymes ? Sautez le secret et supprimez la ligne `Secret=`. Sur un réseau OT isolé, c'est une vraie configuration, pas une erreur à contourner. Le `:Z` sur le montage du fichier d'appareils sert à SELinux, et est sans effet sur une distribution qui n'en a pas.

Pour modifier les appareils depuis la machine : éditez le fichier, puis `sudo systemctl restart relay.service`. Un fichier d'appareils poussé depuis le Gateway n'a besoin de rien de tout cela, car il s'applique en direct. Tant qu'un envoi est en place, c'est ce que le relay exécute et ce depuis quoi il démarre, donc vos modifications du fichier local ne font rien tant que vous n'avez pas effacé l'envoi avec `DELETE /api/fleet/{id}/config` sur le Gateway. Quand quelque chose semble anormal, faites d'abord `sudo journalctl -u relay.service`. Le relay dit sur quel fichier il est, et pourquoi il a rejeté un fichier d'appareils ou un envoi, et le lire prend moins de temps que de douter de votre JSON.

### Mises à jour

L'unité suit `:stable`, et Podman la met à jour une fois son minuteur activé :

```bash
sudo systemctl enable --now podman-auto-update.timer
```

Quand le minuteur se déclenche, Podman tire `:stable`, et si le digest a changé il redémarre l'unité sur la nouvelle image. L'unité n'est pas considérée démarrée tant que le healthcheck du relay lui-même ne passe pas, donc si la nouvelle image ne le passe jamais, Podman remet la précédente et la démarre. Une release qui ne démarre pas coûte quelques minutes sur une machine, et non un relay qui reste à l'arrêt. La file de transmission et un fichier d'appareils poussé vivent sur le volume de données, qu'une nouvelle image ne touche pas. La liste de flotte du Gateway affiche la version et le digest d'image de chaque relay et journalise une ligne quand l'un change.

Podman met à jour tous les conteneurs étiquetés de la machine quand il s'exécute, pas seulement celui-ci. Un site qui veut qu'une personne décide du moment a deux options, toutes deux dans `deploy/quadlet/`. `relay-hold.conf` retient les mises à jour jusqu'à ce qu'un administrateur sur le Gateway les approuve avec `POST /api/fleet/{id}/update`, et il exige le minuteur désactivé pour toute la machine. `update-window.conf` ne laisse le minuteur se déclencher que dans une fenêtre, comme le dimanche à 03:00. Le Gateway ne peut pas vous dire qu'une mise à jour attend, seulement ce que chaque relay exécute maintenant. La rétention a été testée avec une vraie mise à jour retenue pendant 30 secondes puis appliquée sur approbation, et la page de référence, [Mettre à jour un relay](/fr/relay/reference/#mettre-à-jour-un-relay), détaille tout ce qu'elle fait et ne peut pas faire.

## Ensuite : le gérer depuis un Gateway

La gestion de flotte est désactivée dans le Gateway tant que vous ne l'activez pas, car un Gateway sans relays n'a pas de broker à viser. Mettez `HOTLOOP_FLEET_ENABLED` à `true` et pointez `HOTLOOP_FLEET_BROKER` vers le même broker que celui sur lequel les relays publient, avec `HOTLOOP_FLEET_USER`, `HOTLOOP_FLEET_PASSWORD` et `HOTLOOP_FLEET_TLS` s'il en a besoin. Le chart du Gateway n'a pas de valeurs de flotte propres, elles vont donc dans son `extraEnv` :

```yaml
extraEnv:
  - name: HOTLOOP_FLEET_ENABLED
    value: "true"
  - name: HOTLOOP_FLEET_BROKER
    value: tcp://gateway.plant.local:1883
```

Enregistrez ensuite chaque relay par son groupe et son nœud. Un relay qui apparaît simplement sur le broker n'est pas membre de la flotte tant que quelqu'un ne le dit pas. Envoyez en `POST` ceci à `/api/fleet` en tant qu'utilisateur ayant `fleet.write` :

```json
{
  "id": "press-line-3",
  "name": "Press line 3",
  "group": "Plant1",
  "nodeId": "press-line-3",
  "statusUrl": "http://press-line-3.hotloop.svc:8081"
}
```

`statusUrl` est facultatif. Sans lui, le Gateway sait si le relay est en ligne ou hors ligne grâce aux naissances et aux morts. Avec lui, le Gateway interroge aussi le `/status` du relay pour la profondeur de la file et le nombre d'appareils, et un relay qu'il ne peut pas joindre apparaît comme injoignable, jamais comme un zéro sain. L'unité Quadlet ci-dessus ne publie 8081 que sur `127.0.0.1`, donc un Gateway sur une autre machine ne peut pas joindre `/status` tant que vous n'avez pas changé `PublishPort=`, et il devient alors joignable par n'importe qui sur ce réseau.

À partir de là, le Gateway suit le relay et peut lui envoyer `POST /api/fleet/{id}/rebirth`, `POST /api/fleet/{id}/restart`, `POST /api/fleet/{id}/update` ou `POST /api/fleet/{id}/config`. Ce dernier est l'envoi, qui fonctionne depuis la 4.17.0 et ne l'a jamais fait en 4.16.0, et s'applique en direct depuis la 4.18.10. `DELETE /api/fleet/{id}/config` efface un envoi, et le relay revient sur-le-champ à son fichier local. Tout cela passe uniquement par l'API : il n'y a pas d'écran de flotte dans l'interface du Gateway. Avant de vous fier à tout cela, verrouillez l'ACL du broker pour que seul le Gateway puisse publier des commandes et des fichiers d'appareils. [La vue d'ensemble](/fr/relay/overview/#qui-peut-lui-donner-des-ordres) explique pourquoi.

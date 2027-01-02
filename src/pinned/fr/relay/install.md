---
title: "Installez HotLoop Relay avec Helm ou Quadlet"
description: "Faites tourner HotLoop Relay sur un cluster avec Helm, ou sur un boîtier à bas coût ou un PC industriel avec Podman Quadlet, fichiers d'unité inclus."
sidebar:
  label: "Installation"
---

Deux chemins d'installation gardent les mesures de votre machine transmises quand la liaison tombe. HotLoop Relay tourne depuis le chart Helm sur un cluster. Sur un boîtier hors cluster, il tourne depuis une unité Podman Quadlet. Les deux démarrent au boot et redémarrent quand ils meurent. Un simple `podman run` depuis une session SSH est une façon rapide d'essayer le Relay. Le conteneur part avec la session quand quelqu'un se déconnecte. L'historien se retrouve alors avec un trou que personne ne remarque, alors utilisez Helm ou Quadlet pour un Relay qui compte.

Quelle que soit la voie choisie, le Relay a besoin de deux choses : un broker où publier et un id de groupe Sparkplug. L'image se télécharge sans connexion.

## Mettez à niveau sur place un Edge Relay existant

Edge Relay est désormais HotLoop Relay. Une installation déjà en marche continue de fonctionner. L'image `ghcr.io/hotloop-io/hotloop-edge-relay` est la même image, `:stable` compris. Mettez à niveau une release Helm existante avec le chart `hotloop-edge-relay`, pour que le sélecteur du pod reste le même. Une nouvelle installation utilise `hotloop-relay`. Le binaire `/edge-relay` est le même fichier que `/relay`. `HOTLOOP_EDGE_RELAY_*` est lu quand `HOTLOOP_RELAY_*` n'est pas défini. Le fichier Quadlet `edge-relay.container` installe toujours `edge-relay.service`. N'installez qu'un seul des deux fichiers, `edge-relay.container` ou `relay.container`. Le sujet de configuration `hotloop/edge-relay-config/<group>/<node>` ne change pas.

:::note[Si vous venez de la 4.17.0 ou de la 4.16.0]
Mettez le chart à jour avec `--reset-then-reuse-values`. Les utilisateurs de Quadlet prennent le nouveau `relay.container`, qui suit `:stable` au lieu d'épingler une version. [Mettre à jour depuis la 4.18.10](/fr/gateway/upgrading/#quadlet-et-le-relay) donne la part du Relay.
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

Ce sont les mêmes formes d'appareils et de tags que prend l'API du Gateway, vérifiées avec les mêmes règles. Un appareil demande un protocole que HotLoop connaît, et un tag demande un appareil qui existe. En plus, le Relay attrape les deux erreurs que fait un fichier édité à la main et qu'une base de données aurait attrapées. Il refuse un id d'appareil déclaré deux fois et un tag qui pointe vers un appareil jamais déclaré.

Le Relay lit le fichier local au démarrage et de nouveau quand une poussée est effacée. Redémarrez le Relay après l'avoir modifié. Un fichier d'appareils poussé depuis un Gateway s'applique en direct. Il l'emporte sur le fichier local tant qu'il existe.

Le fichier peut aussi porter une liste `discovery` de brokers MQTT. Le Relay les écoute, en lecture seule, pour les appareils qui s'annoncent. [La référence](/fr/relay/reference/) donne le format.

Le bloc `config` d'un appareil peut contenir des identifiants, comme un `username` et un `password` OPC UA. Ils se trouvent en clair dans ce fichier. Le Relay n'a pas d'API derrière laquelle les cacher, alors l'endroit où le fichier se trouve compte. Les deux chemins ci-dessous le couvrent.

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

Réglez `edgePublish.broker` et `edgePublish.group`, car le chart refuse de s'afficher sans eux. Réglez aussi `edgePublish.node`. Laissé vide, c'est le nom d'hôte du pod, qui change chaque fois qu'un Deployment remplace le pod. Après le prochain drain de nœud, la flotte du Gateway et chaque hôte Sparkplug en amont verraient un nouveau nœud de bord. Celui que vous avez enregistré apparaîtrait hors ligne.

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

Ils finissent dans un ConfigMap et dans l'enregistrement de la release Helm. Quiconque peut lire les ConfigMaps du namespace peut les lire. Si un appareil porte un mot de passe, mettez tout le fichier d'appareils dans un Secret sous la clé `devices.json`. Nommez ce Secret à la place. Le Secret est monté à la place du ConfigMap, et `devices` et `tags` sont ignorés :

```bash
kubectl -n hotloop create secret generic press-devices --from-file=devices.json
helm upgrade press-line-3 hotloop/hotloop-relay --version {{hotloop}} \
  --reset-then-reuse-values --set devicesSecret=press-devices
```

Utilisez `--reset-then-reuse-values` et évitez `--reuse-values`. Le simple rejoue les valeurs que la release a déjà et saute tout défaut qu'un chart plus récent a ajouté. Sur un Relay installé en 4.16.0, il perd `pushedDevicesFile`. Une poussée retombe alors aussitôt sur le montage en lecture seule, et rien n'échoue pour vous le dire.

Les notes d'installation avertissent alors qu'aucun appareil n'est configuré. Elles comptent la liste `devices` du chart, que vous avez laissée vide. Vérifiez plutôt `/status` :

```bash
kubectl -n hotloop logs deploy/press-line-3
kubectl -n hotloop port-forward svc/press-line-3 8081:8081
curl localhost:8081/status
```

### La file de transmission et son volume

La file de transmission vit sur son propre PVC, de 256Mi par défaut (`persistence.size`), donc les mesures en tampon survivent au déplacement du pod. Le même volume contient le certificat client OPC UA et son magasin de confiance dans `/data/opcua-client-pki`. Un serveur sécurisé fait alors confiance au Relay une fois, et non après chaque redémarrage.

`edgePublish.queueMaxBytes` vaut 64 MiB par défaut (`67108864`), là où c'était `0`, sans limite. Au-delà du plafond, les mesures les plus anciennes sont supprimées et comptées. Cela fait environ 248 000 mesures, soit environ deux minutes à 2 000 mesures par seconde. Dimensionnez-la selon votre propre débit. Une mesure prend environ 240 octets avec des noms de tag courts, mesuré sur la même file dans Edge 4.21.1. Gardez-la nettement sous `persistence.size`. Réglez-la à `0` et elle est de nouveau sans limite. Une coupure de broker assez longue remplit alors le volume au lieu de supprimer les vieilles mesures. Un volume plein est une seconde panne empilée sur la première, et les notes d'installation le disent. Un Relay mis à jour avec `--reuse-values` garde ce qu'il avait.

Vous pouvez tourner avec `persistence.enabled=false` depuis la 4.17.0 (en 4.16.0, cela tuait le Relay au démarrage). Le Relay utilise alors un emptyDir sur `/data` plafonné à `persistence.size`. Chaque remplacement de pod perd la file de transmission et chaque mesure qui y était en tampon. Un drain de nœud, une éviction, un `kubectl delete pod` et un `helm upgrade` qui renouvelle le pod le remplacent tous. Le remplaçant perd aussi tout fichier d'appareils poussé, si bien que le Relay revient aux `devices` du chart. Il perd aussi le certificat client OPC UA, si bien que chaque serveur sécurisé refait confiance au Relay depuis zéro. Les notes d'installation affichent cet avertissement. Cela convient à un essai, et un Relay dont les mesures comptent garde le PVC.

Un fichier d'appareils poussé vit sur ce même volume, à `/data/pushed-devices.json` (`pushedDevicesFile` dans les valeurs du chart). Il l'emporte sur les `devices` du chart tant qu'il existe. Cela tient à travers les redémarrages, les replanifications et un `helm upgrade` qui change `devices`. Le Relay journalise le fichier depuis lequel il a démarré. Pour revenir à la liste du chart, effacez la poussée pendant que le Relay est connecté. Envoyez `DELETE /api/fleet/{id}/config` au Gateway. Il bascule aussitôt sur la liste du chart. Une poussée s'applique aussi en direct, sans redémarrage.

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

Et ceci en `/etc/containers/systemd/relay-data.volume`. Il contient la file de transmission et tout fichier d'appareils poussé. Comme c'est un volume nommé, il survit à un `podman system prune`. Sa propriété correspond à l'utilisateur non root du conteneur sans chown :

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

Pour changer les appareils depuis le boîtier, modifiez le fichier et lancez `sudo systemctl restart relay.service`. Un fichier d'appareils poussé depuis le Gateway n'a besoin de rien de tout cela, car il s'applique en direct. Tant qu'une poussée est en place, c'est ce que le Relay exécute et depuis quoi il démarre. Vos modifications du fichier local prennent effet une fois la poussée effacée avec `DELETE /api/fleet/{id}/config` sur le Gateway. Quand quelque chose semble faux, lancez `sudo journalctl -u relay.service` avant toute autre chose. Le Relay dit sur quel fichier il est et pourquoi il a rejeté un fichier d'appareils ou une poussée. Lire cela prend moins de temps que douter de votre JSON.

### Laissez Podman mettre à jour le Relay et revenir d'une mauvaise image

L'unité suit `:stable`, et Podman la met à jour une fois son minuteur activé :

```bash
sudo systemctl enable --now podman-auto-update.timer
```

Quand le minuteur se déclenche, Podman tire `:stable`, et si le digest a changé, il redémarre l'unité sur la nouvelle image. L'unité n'est pas active tant que le contrôle de santé du Relay ne passe pas. Si la nouvelle image n'y parvient jamais, Podman remet la précédente et la démarre. Une version qui ne démarre pas coûte quelques minutes sur un boîtier, et le Relay ne reste pas arrêté. La file de transmission et un fichier d'appareils poussé vivent sur le volume de données, que la nouvelle image ne touche pas. La liste de flotte du Gateway montre la version et le digest d'image de chaque Relay et journalise une ligne quand l'un change.

Podman met à jour chaque conteneur étiqueté de la machine quand il s'exécute, pas seulement celui-ci. Un site qui veut qu'une personne dise quand a deux options, toutes deux dans `deploy/quadlet/`. `relay-hold.conf` retient les mises à jour jusqu'à ce qu'un admin du Gateway les approuve avec `POST /api/fleet/{id}/update`. Il demande que le minuteur soit arrêté pour toute la machine. `update-window.conf` ne laisse le minuteur se déclencher que dans une fenêtre, comme le dimanche à 03:00. Le Gateway liste ce que chaque Relay exécute maintenant. La retenue a été exécutée avec une vraie mise à jour retenue 30 secondes, puis acceptée sur approbation. La page de référence [Mettre à jour un Relay](/fr/relay/reference/#mettre-à-jour-un-relay) dit tout ce qu'elle fait et ne fait pas.

## Gérez chaque Relay depuis un seul Gateway

La gestion de flotte est activée par défaut dans le Gateway. Sans `HOTLOOP_FLEET_BROKER`, il écoute sur le broker embarqué du Gateway. Un Relay pointé vers le Gateway apparaît alors sans rien configurer. Pour utiliser un autre broker, pointez `HOTLOOP_FLEET_BROKER` vers le broker sur lequel les Relays publient. Ajoutez `HOTLOOP_FLEET_USER`, `HOTLOOP_FLEET_PASSWORD` et `HOTLOOP_FLEET_TLS` s'il en a besoin. Le chart du Gateway n'a pas de valeurs de flotte à lui, alors elles vont dans son `extraEnv` :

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

Dès lors, le Gateway suit le Relay. Il peut envoyer `POST /api/fleet/{id}/rebirth`, `POST /api/fleet/{id}/restart`, `POST /api/fleet/{id}/update` ou `POST /api/fleet/{id}/config`. Cette dernière est la poussée, disponible depuis la 4.17.0 et appliquée en direct depuis la 4.18.10. `DELETE /api/fleet/{id}/config` efface une poussée, et le Relay revient aussitôt à son fichier local. Vous pilotez tout cela par l'API et MCP. Avant de compter sur quoi que ce soit, verrouillez l'ACL du broker. Seul le Gateway devrait publier des commandes et des fichiers d'appareils. [La vue d'ensemble](/fr/relay/overview/#qui-peut-lui-donner-des-ordres) dit pourquoi.

---
title: "Installer HotLoop Flow avec Podman ou Helm"
description: "Lancez HotLoop Flow avec Podman ou Quadlet, sur Kubernetes avec Helm ou depuis les sources. Il démarre verrouillé, fixez d'abord un mot de passe admin."
sidebar:
  label: "Installation"
---

Faites tourner HotLoop Flow sur un boîtier ou sur tout un cluster, avec le compte administrateur et le secret d'identifiants déjà en place. HotLoop Flow {{flow}} est la version actuelle. Il est publié sous `ghcr.io/hotloop-io/hotloop-flow:{{flow}}`, une image pour amd64 et arm64 (celle d'amd64 pesait 45.64 Mo selon Podman en 2.8.0), avec un chart Helm et les sources pour le compiler vous-même.

L'image est distroless, s'exécute sous un utilisateur non root et ne contient aucun shell, si bien que quiconque n'a rien à faire là n'a rien où s'accrocher. Choisissez votre voie : Podman pour un boîtier, Quadlet pour en faire un service, Helm pour un cluster.

Flow démarre verrouillé. Il lui faut un compte administrateur, parce qu'un flux peut exécuter des commandes. Il lui faut aussi un secret d'identifiants, qui chiffre chaque mot de passe de broker et de base de données enregistré avec vos flux. Chaque voie ci-dessous configure les deux.

Le contexte et les fils durables vivent dans un fichier SQLite, `state.db`, sur le volume de données, si bien qu'un redémarrage les conserve. Gardez ce volume. Avec `persistence.enabled` à false dans le chart, il survit au redémarrage d'un conteneur mais pas au remplacement d'un pod.

## Podman

Commencez par générer un hachage de mot de passe. L'image n'a pas de shell, donc le hachage est une sous-commande du binaire lui-même. Il refuse tout mot de passe de moins de huit caractères.

```bash
podman run --rm ghcr.io/hotloop-io/hotloop-flow:{{flow}} hash-password -password 'something-long'
```

Faites ensuite le secret d'identifiants et notez-le quelque part où vous le retrouverez dans un an :

```bash
openssl rand -hex 32
```

Lancez-le ensuite. Mettez les deux valeurs entre apostrophes. Un hachage bcrypt est plein de signes dollar, et votre shell les interpréterait sinon.

```bash
podman run -d --name hotloop-flow -p 1880:1880 -v hotloop-flow-data:/data \
  -e HOTLOOP_FLOW_ADMIN_USER=admin \
  -e HOTLOOP_FLOW_ADMIN_PASSWORD_HASH='<the hash>' \
  -e HOTLOOP_FLOW_CREDENTIAL_SECRET='<the secret>' \
  ghcr.io/hotloop-io/hotloop-flow:{{flow}}
```

Ouvrez `http://localhost:1880/` et connectez-vous en tant que `admin`. `/health` répond avec la version dès que le processus est lancé, et `/ready` dit si le runtime a réellement démarré.

Conservez ce secret. Tout ce que Flow chiffre sur le volume n'est lisible qu'avec lui. Recréez le conteneur avec un autre, et chaque mot de passe de broker enregistré est perdu. Cela ressemble à un démarrage propre, jusqu'à ce que MQTT cesse de s'authentifier.

## Quadlet

Pour un service qui démarre au boot et se relance tout seul. Il faut Podman 4.4 ou plus récent. Mettez les secrets dans un fichier que vous seul pouvez lire :

```bash
mkdir -p ~/.config/hotloop-flow ~/.config/containers/systemd
umask 077
cat > ~/.config/hotloop-flow/hotloop-flow.env <<'EOF'
HOTLOOP_FLOW_ADMIN_USER=admin
HOTLOOP_FLOW_ADMIN_PASSWORD_HASH=<the hash>
HOTLOOP_FLOW_CREDENTIAL_SECRET=<the secret>
EOF
```

Décrivez ensuite le conteneur à systemd. Enregistrez ceci sous `~/.config/containers/systemd/hotloop-flow.container` :

```ini
[Unit]
Description=HotLoop Flow
After=network-online.target
Wants=network-online.target

[Container]
Image=ghcr.io/hotloop-io/hotloop-flow:{{flow}}
ContainerName=hotloop-flow
PublishPort=1880:1880
Volume=hotloop-flow-data:/data
EnvironmentFile=%h/.config/hotloop-flow/hotloop-flow.env

[Service]
Restart=always

[Install]
WantedBy=default.target
```

```bash
systemctl --user daemon-reload
systemctl --user start hotloop-flow
```

Un service utilisateur démarre au boot et survit à votre session lorsque le lingering est activé pour votre compte : `loginctl enable-linger`. Avec le lingering, il continue de tourner après votre déconnexion et après un redémarrage.

## Helm

Le chart fonctionne sur n'importe quel Kubernetes, k3s compris.

```bash
helm repo add hotloop-flow https://hotloop.io/hotloop-flow/
helm install line3-flows hotloop-flow/hotloop-flow
```

Le chart génère le mot de passe administrateur et le secret d'identifiants à la première installation. À chaque mise à niveau, il les relit dans le Secret existant, si bien que vos identifiants enregistrés restent lisibles. Les notes d'installation indiquent comment lire le mot de passe. Pour la version ci-dessus :

```bash
kubectl get secret line3-flows-auth -o jsonpath='{.data.admin-password}' | base64 -d
kubectl port-forward svc/line3-flows 1880:8080
```

L'utilisateur est `admin`.

Une version correspond à une instance, et le chart fixe `replicaCount: 1`, ce qui garde une source de vérité unique pour l'instance. Chaque instance conserve l'état des flux et des connexions actives vers les brokers et les automates. Deux pods derrière un même Service s'abonneraient tous les deux et écriraient tous les deux, et InfluxDB stockerait chaque mesure en double. Pour en faire tourner davantage, installez une autre version avec ses propres flux. Deux versions peuvent aussi se partager une tâche, avec un bail qui ne laisse qu'une seule d'entre elles écrire sur les équipements à la fois, comme dans [un secours à chaud avec bail](/fr/flow/failover/).

Il est aussi léger. Le `resources.preset` par défaut est `small`, qui demande 10m de CPU et 64Mi de mémoire. Le processus de Flow a mesuré 16.6 MiB résidents au repos, il se planifie donc sur un nœud en périphérie avec 64Mi de marge. La demande par défaut de 512Mi du chart node-red y resterait en Pending.

Le pod s'exécute sous l'uid 65532 sur un système de fichiers racine en lecture seule, sans élévation de privilèges, avec seccomp `RuntimeDefault` et toutes les capacités Linux retirées, découverte comprise.

Le chart a trois modes réseau :

| Mode | Ce qu'il obtient | Instances par nœud |
|---|---|---|
| `cluster` | Une ClusterIP, et tout ce que le cluster route. Le défaut, et la bonne réponse sauf si vous avez besoin de la couche 2. | Illimitées |
| `host` | Les interfaces, la table ARP et le domaine de diffusion de l'hôte. | Une, puisque le port appartient au nœud |
| `macvlan` | Ses propres MAC et IP sur le VLAN cible, sur le segment où sont les automates. Nécessite Multus. | Illimitées |

`macvlan` est la raison d'être des modes, car un pod qui ne voit que ce que le cluster lui route ne peut pas scanner un réseau d'automates. Chaque instance porte sa propre adresse, si bien que les instances partagent un segment sans collision de ports. Le [README de Flow](https://github.com/HotLoop-io/hotloop-flow#deploying-on-kubernetes) détaille les modes et les profils de ressources.

:::note[Où le chart a été exécuté]
Le chart a été installé et éprouvé sur un cluster k3s de quatre nœuds, dans le mode réseau `cluster` par défaut. L'essai a couvert la connexion, un flux déployé par l'API, ce flux survivant au redémarrage d'un pod, les mises à niveau et un déploiement depuis l'App Store EmberNET via Fleet. Les modes `host` et `macvlan` se génèrent, passent le lint, sont rejetés quand ils sont mal configurés et ont tourné sur du matériel réel (2026-11-17).
:::

## Un VLAN par onglet

Un onglet, un sous-flux ou un simple nœud peut lier ses connexions à une interface réseau. Un même Flow peut donc garder un onglet par machine sur un boîtier dont l'unique port porte un VLAN pour chacune, même si tous les VLAN ont le même sous-réseau et les mêmes adresses d'équipement. Sur un onglet, définissez la variable d'environnement `FLOW_NETWORK_INTERFACE` et chaque nœud client qu'il contient en hérite. Le nœud `modbus-server` a le même champ, de sorte que deux serveurs peuvent écouter sur la même adresse et le même port, un par VLAN.

Le pod doit voir l'interface VLAN, alors exécutez-le avec le réseau de l'hôte : `network.mode: host` dans le chart, ou `Network=host` dans une unité Quadlet. Lier un socket à une interface ne demande aucune capacité sous Linux 5.7 et suivants. Sur un noyau plus ancien, il faut `CAP_NET_RAW`, et la valeur de chart `bindToInterface.netRaw` (par défaut `false`) ajoute cette seule capacité et aucune autre. L'essai en laboratoire a utilisé deux espaces de noms réseau partageant `192.168.1.0/24`.

## Depuis l'App Store EmberNET

Faire tourner Flow ne demande aucune étape EmberNET. Le chart porte les libellés que cherche l'App Store EmberNET, donc si vous utilisez déjà EmberCORE, Flow figure dans son catalogue et apparaît sous forme de vignette.

Pour un tenant sur son propre cluster, EmberCORE le déploie via Fleet, ce qui demande EmberCORE 4.9.37 ou plus récent. Le chart place les libellés de tenant d'EmberCORE sur tout ce qu'il crée.

La vignette déployée affiche le bon nom et la bonne icône. Le pod et le Service portent l'annotation `embernet.ai/app-icon`, qui pointe par défaut vers l'icône du chart, si bien qu'EmberCORE n'a jamais à deviner une icône d'après le nom de la version. Définissez `embernet.appIcon` pour utiliser la vôtre et servez-la avec `Access-Control-Allow-Origin`, sinon la vignette s'affiche vide. Le libellé `embernet.ai/app-name` est le nom du chart. L'instance se trouve dans `app.kubernetes.io/instance` et dans le nom du Service, et aucun sélecteur n'a changé, donc la mise à niveau sur place ne pose pas de problème.

Les [notes de version](https://hotloop.io/releases/flow/) listent toutes les versions jusqu'à 0.1.0.

## Depuis les sources

Il vous faut Go et Node. L'éditeur est compilé en premier et intégré au binaire avec `go:embed`, si bien que tout binaire produit par une compilation Go embarque l'éditeur.

```bash
git clone https://github.com/HotLoop-io/hotloop-flow.git
cd hotloop-flow
(cd web && npm ci && npm run build)
go build -o hotloop-flow ./cmd/hotloop-flow
```

Le répertoire de données par défaut est `/data`, qui convient à un conteneur. Sur votre portable, pointez-le ailleurs :

```bash
export HOTLOOP_FLOW_DATA_DIR=./data
export HOTLOOP_FLOW_ADMIN_USER=admin
export HOTLOOP_FLOW_ADMIN_PASSWORD_HASH="$(./hotloop-flow hash-password -password 'something-long')"
export HOTLOOP_FLOW_CREDENTIAL_SECRET='<the secret>'
./hotloop-flow
```

## Si vous venez d'Emberwire 0.1.0

La 2.x marque une rupture nette avec la 0.1.0. Les variables `EMBERWIRE_*` sont désormais `HOTLOOP_FLOW_*`. Les deux types de nœuds de configuration de base de données sont `hotloop-flow-influxdb` et `hotloop-flow-postgres`, les modules WASM exportent `hotloop_flow_*`, les métriques sont `hotloop_flow_*` et l'en-tête de déploiement est `HotLoop-Flow-Deployment-Rev`.

Flow ne peut pas lire un fichier d'identifiants de la 0.1.0. Au démarrage, il nomme le fichier, indique qu'Emberwire l'a écrit et vous demande de le mettre de côté et de ressaisir les identifiants. L'image 0.1.0 reste disponible sous `ghcr.io/embernet-ai/emberwire:0.1.0`, et les [notes de version](https://hotloop.io/releases/flow/) listent chaque rupture.

---
title: "Déploiement de Flow"
description: "Flow sur Kubernetes avec Helm, sur une machine avec Podman et Quadlet, ou avec un simple podman run, plus les sauvegardes et le secret à ne jamais perdre."
---

Trois voies d'entrée, toutes avec la même image, `ghcr.io/hotloop-io/hotloop-flow`, construite pour amd64 et arm64 :

| Vous avez | Utilisez |
|---|---|
| Un cluster Kubernetes, dont k3s sur une carte ARM | [Helm](#kubernetes) |
| Une machine Linux sous systemd | [Podman avec Quadlet](#podman-avec-quadlet) |
| Dix minutes et de la curiosité | [`podman run`](#podman-run) |

Pas de fichier Docker Compose, et il n'y en aura pas. Quadlet confie le conteneur à systemd. Systemd sait déjà relancer les choses, les ordonner après le réseau et conserver leurs journaux. Un second superviseur par-dessus n'est qu'un élément de plus qui peut être en panne au moment où vous en avez besoin.

## Ce dont toute installation a besoin

Quelle que soit la voie choisie, Flow ne démarre pas sans trois choses:

- **Un compte administrateur.** Un nom d'utilisateur et un **hachage bcrypt** de son mot de passe, jamais le mot de passe lui-même, et `hotloop-flow hash-password -password '...'` en produit un. L'image peut l'exécuter pour vous. Tout ce qui n'est pas un hachage bcrypt provoque une erreur au démarrage, si bien qu'un mot de passe en clair ne finit jamais par accident dans un fichier de configuration.
- **Un secret d'identifiants.** Il chiffre chaque mot de passe de broker et chaque identifiant de base de données que contiennent vos flux. **Perdez-le et ces identifiants disparaissent**, et cela ressemble à un démarrage parfaitement propre jusqu'à ce que MQTT cesse de s'authentifier. Générez-le une fois, stockez-le quelque part qui survive à la machine, et ne laissez jamais rien le régénérer.
- **Un endroit où `/data` vit.** Les flux, les identifiants et trois générations de sauvegardes y vont. Un conteneur sans volume fonctionne jusqu'à son redémarrage.

Le contexte (de flux, global et de nœud) est conservé dans un fichier SQLite, `state.db`, sur ce même volume. Il survit à un redémarrage, quelle que soit la façon de déployer. Les files d'attente des fils durables aussi. Un conteneur sans volume ne garde le contexte que jusqu'à son remplacement. Ce qui est écrit, à quelle fréquence et ce que cela coûte à une carte flash se trouve dans [État durable, mesuré](/fr/flow/durable-state/).

---

## Kubernetes

```bash
helm repo add hotloop-flow https://hotloop.io/hotloop-flow/
helm install line3-flows hotloop-flow/hotloop-flow
```

C'est toute l'installation, sur n'importe quel cluster. Le chart génère le mot de passe administrateur et le secret d'identifiants à la première installation. Il stocke les deux dans un Secret nommé d'après la version. Relisez le mot de passe avec :

```bash
kubectl get secret line3-flows-auth -o jsonpath='{.data.admin-password}' | base64 -d
```

**À la mise à niveau, il relit les deux dans ce Secret au lieu d'en créer de nouveaux.** Ainsi, chaque identifiant du PVC reste lisible après une mise à niveau.

Pour choisir les vôtres :

```bash
helm install line3-flows hotloop-flow/hotloop-flow \
  --set auth.passwordHash="$(podman run --rm ghcr.io/hotloop-io/hotloop-flow:2.23.2 hash-password -password 'something-long')" \
  --set hotloopFlow.credentialSecret="$(openssl rand -hex 32)"
```

`auth.password` prend un mot de passe en clair et le hache à l'installation, si vous préférez. `auth.passwordHash` l'emporte quand les deux sont définis.

### Une instance, un pod

Plusieurs instances signifie plusieurs **versions**, pas plusieurs réplicas, et le chart fixe `replicaCount: 1`, ce qui garde une source de vérité unique pour l'instance. Flow conserve l'état des flux et des connexions ouvertes vers les brokers et les automates. Deux pods derrière un même Service s'abonneraient tous les deux et écriraient tous les deux, et votre historien recevrait tout en double. Besoin de plus ? Installez une seconde version avec ses propres flux.

### Ressources

Des préréglages, pas des chiffres bruts. `resources.preset` vaut `small` (par défaut), `medium`, `large` ou `custom` :

| Préréglage | Requêtes | Limites |
|---|---|---|
| `small` | 10m CPU, 64Mi | 500m CPU, 256Mi |
| `medium` | 50m CPU, 128Mi | 1 CPU, 512Mi |
| `large` | 200m CPU, 512Mi | 2 CPU, 2Gi |

Au repos, le processus occupe environ 16.6 MiB résidents (méthode et commande dans [docs/bench/](/fr/flow/benchmarks/#mémoire)). `small` se planifie donc sur un nœud en périphérie avec 64Mi de marge.

Flow lit la limite mémoire du conteneur au démarrage et demande à l'environnement d'exécution Go de garder son tas sous 85 % de cette limite. Le ramasse-miettes travaille alors davantage à mesure que le tas approche de la limite, au lieu de laisser le tas doubler et de se faire tuer. Le journal l'indique au démarrage (`memory limit for the collector`). Si vous définissez vous-même `GOMEMLIMIT`, c'est lui qui l'emporte. La limite doit laisser de la place à ce qui est vivant. Un fichier de flux d'environ 13,000 nœuds occupe à peu près 800 MiB, donc dimensionnez une usine de cette taille à 3Gi ou plus avec `custom`.

### Modes réseau

C'est pour cela que Flow mérite une place sur un site industriel. Un moteur de flux qui ne voit que ce que le cluster lui route ne peut pas faire l'inventaire d'un segment OT.

| `network.mode` | Ce qu'il obtient | Instances par nœud |
|---|---|---|
| `cluster` | ClusterIP. Ce que le cluster route. La valeur par défaut, et la bonne réponse sauf besoin de L2. | illimité |
| `host` | Les interfaces, la table ARP et le domaine de diffusion du nœud. | une, le port est celui du nœud |
| `macvlan` | Ses **propres MAC et IP** sur le VLAN cible, directement sur le segment des automates. Nécessite Multus. | illimité |

`macvlan` est le choix pour plusieurs instances sur un même nœud **et** sur le segment OT. Il n'y a pas de collision de ports, car chaque instance a sa propre adresse. Définissez `network.macvlan.master` sur l'interface du nœud dans ce VLAN et renseignez `network.macvlan.ipam`.

### Ce que le pod a le droit de faire

Distroless non root sous l'uid 65532, système de fichiers racine en lecture seule, pas d'élévation de privilèges, seccomp `RuntimeDefault`, toutes les capacités retirées. La découverte est incluse. `scan` ne fait que des connexions TCP, qui ne demandent aucune capacité, et il termine la poignée de main au lieu de laisser des connexions à moitié ouvertes sur un automate.

Une seule valeur ajoute une capacité, et seulement si vous la définissez : `bindToInterface.netRaw`. Un nœud peut lier ses connexions à une interface réseau (`SO_BINDTODEVICE`), pour un boîtier dont le port transporte un VLAN par machine, avec le même sous-réseau sur tous. Sous Linux 5.7 et suivants, cela ne demande aucune capacité et la valeur reste `false`. Sur un noyau plus ancien, il faut `CAP_NET_RAW`. Mettez-la à `true` et le pod ajoute cette seule capacité, toutes les autres restant retirées. Le pod doit aussi voir les interfaces de l'hôte, ce qui correspond à `network.mode: host`. La façon dont un onglet choisit son interface est décrite dans node-red-types.md.

### Usines avec un VLAN par machine

Un boîtier, un port, un VLAN par sécheuse, chaque VLAN avec le même `192.168.1.0/24` et les mêmes adresses d'équipement. Lancez un seul Flow avec `network.mode: host` et donnez à l'onglet de chaque sécheuse la variable d'environnement `FLOW_NETWORK_INTERFACE` (`enp2s0.14`, `enp2s0.15` et les autres). Chaque client de cet onglet n'atteint alors que son propre VLAN. Avec Podman et Quadlet, `Network=host`, et `AddCapability=NET_RAW` seulement sur un noyau antérieur à 5.7. Les détails, l'ordre dans lequel un nœud choisit son interface et ce qui a été éprouvé se trouvent dans node-red-types.md.

### Connexion depuis le tableau de bord EmberCORE

Quand le tableau de bord déploie Flow depuis l'App Store, il transmet au chart sa clé publique (`embernetSignin.publicKey`). À partir de là, le tableau de bord est la porte d'entrée. Il place un jeton signé par lui dans `X-Embernet-Assertion` sur chaque requête qu'il relaie, websocket de l'éditeur compris. Flow vérifie quatre choses avec cette clé : la signature (ES256), l'émetteur (`embernet-dashboard`), que le jeton a été émis pour cette application dans ce tenant, et son expiration. L'audience est `<tenant>/<release>`, si bien qu'un jeton destiné à une autre application n'ouvre rien ici. L'expiration est d'environ une minute, il n'y a donc rien à révoquer et un rôle modifié dans le tableau de bord s'applique à la requête suivante.

L'autorisation vient de la table des rôles du tenant dans le tableau de bord. `*` donne un accès complet. `read` est en lecture seule : il couvre les flux, la palette, les paramètres et l'état, sans pouvoir rien modifier, sans journal de déploiement et sans inject. Un rôle qui n'est ni l'un ni l'autre, ou aucun rôle, n'a aucun accès. Une personne connectée de cette façon apparaît dans le journal de déploiement et la piste d'audit sous `dashboard:<email>`.

Désactivé tant que la clé n'est pas définie. Sans clé, Flow ignore l'en-tête et se comporte comme toujours. Avec une clé, un mauvais jeton est refusé net et rien d'autre dans la requête ne le rattrape. La connexion administrateur et les jetons bearer continuent de fonctionner à côté, comme accès de secours pour le personnel et l'automatisation. L'éditeur affiche « Ouvrez ceci depuis le tableau de bord EmberCORE » à la place de son propre formulaire de connexion (`embernetSignin.hideLoginForm`).

Sur un pod que vous exécutez vous-même, montez le PEM et définissez `HOTLOOP_FLOW_ASSERTION_PUBLIC_KEY_FILE` et `HOTLOOP_FLOW_ASSERTION_AUDIENCE`. Flow refuse de démarrer avec une clé illisible ou sans audience.

### Les valeurs que vous toucherez vraiment

| Valeur | Par défaut | À quoi elle sert |
|---|---|---|
| `image.tag` | la version applicative du chart | Fixez-la. Le tag explicite est le mécanisme de mise à jour. |
| `persistence.size`, `persistence.storageClass` | `2Gi`, valeur par défaut du cluster | Où vit `/data`. |
| `store.context.persist`, `store.context.flushInterval` | activé, `30s` | Le contexte entre les redémarrages, et combien de temps une valeur modifiée attend avant d'être écrite. Un kill -9 perd cette durée. |
| `store.durable.maxBytes`, `store.durable.ackFlush` | 256 MiB, `100ms` | Le quota disque des fils durables, et combien de temps un message livré attend d'être marqué comme terminé. |
| `store.synchronous` | `normal` | `full` fait un fsync de chaque commit. Plus sûr face à une coupure de courant, plus dur pour la carte. |
| `trace.enabled`, `trace.perSecond` | activé, `1000` | Le suivi des messages, ce qui se cache derrière le clic sur un message de débogage pour voir où il est allé. `perSecond` plafonne les nouveaux suivis par seconde pour qu'une ligne rapide n'en paie pas le prix ; `0` suit chaque message. |
| `trace.traces`, `trace.maxHops`, `trace.maxMessageBytes`, `trace.maxBytes` | `256`, `512`, `16384`, `16777216` | Combien de suivi est conservé, en mémoire, et jamais plus. Un redémarrage repart d'une liste vide. |
| `trace.otlp.endpoint` | vide | L'adresse OTLP/HTTP d'un collecteur OpenTelemetry, comme `http://collector:4318`. Vide signifie pas d'export. `trace.otlp.serviceName` et `trace.otlp.interval` l'accompagnent. |
| `trace.otlp.headersSecret.name`, `.key` | vide, `headers` | Un Secret contenant les en-têtes du collecteur sous forme de paires `Name=value` séparées par des virgules, pour la clé d'API d'un collecteur hébergé. Il parvient au pod sous forme de variable d'environnement et ne touche jamais le ConfigMap. |
| `history.retain` | `100` | Combien d'enregistrements de déploiement sont conservés sous `/data/deployments`. `0` les garde tous, ce qui est une décision sur le disque, puisque chaque enregistrement est une copie du fichier de flux. |
| `history.git.url` | vide | Reflète chaque déploiement dans un dépôt git sous forme de commit de la personne qui a déployé. Vide signifie désactivé. `history.git.branch`, `.path`, `.emailDomain` et `.username` l'accompagnent, et laissés vides, ils prennent les valeurs par défaut du binaire. |
| `history.git.passwordSecret.name`, `.key` | vide, `password` | Un Secret contenant le jeton d'accès à ce dépôt. Il parvient au pod sous la forme `HOTLOOP_FLOW_GIT_PASSWORD` et ne touche jamais le ConfigMap. |
| `stations.dashboardUrl`, `stations.tenant`, `stations.dashboardTokenSecret.name`, `.key`, `stations.deployTokenSecret.name`, `.key` | vide, vide, vide, `token`, vide, `token` | Envoie un fichier de flux à chaque installation Flow que le tenant exécute dans EmberNET, avec une vérification après chacune ([Envoi vers les stations d'un tenant](/fr/flow/stations/)). Les quatre valeurs du tableau de bord, du tenant et des deux noms de Secret sont définies, ou aucune ; un rendu avec seulement certaines est refusé. Chaque Secret contient un jeton et est monté comme fichier, jamais placé dans le ConfigMap. Le jeton de déploiement est celui que les stations acceptent et exige `flows.read`, `flows.write` et `status.read`. |
| `failover.urlSecret.name`, `.key`, `failover.name`, `failover.ttl`, `failover.renewEvery`, `failover.writeMargin` | vide, `url`, `flow`, `15s`, un tiers du ttl, `5s` | Une paire de failover : deux installations partagent un bail dans un PostgreSQL, l'une écrit vers les équipements et l'autre retient ses écritures jusqu'à ce qu'elle prenne le relais ([Veille chaude avec un bail](/fr/flow/failover/)). Désactivé tant que le Secret n'est pas nommé. La clé du Secret contient l'URL PostgreSQL et est montée comme fichier, jamais placée dans le ConfigMap. |
| `audit.maxBytes`, `audit.keep` | 16 MiB, `4` | Quand `/data/audit.log` effectue sa rotation, et combien de fichiers archivés restent à côté. |
| `tests.gate`, `tests.timeout` | activée, `2m` | `true` refuse un déploiement dont les flux échouent à `/data/flows.test.yaml`. Sans suite, rien n'échoue et le déploiement passe. `false` déploie sans vérifier. |
| `discovery.enabled`, `discovery.allowedCIDRs` | activé, les plages privées | Les nœuds de scan, bornés par la liste. Nommez vos propres réseaux pour la remplacer. Activé avec une liste vide, il refuse de démarrer. |
| `exec.enabled`, `exec.allowedCommands` | désactivé, une courte liste d'outils de terrain dans le chart | Le nœud exec est livré désactivé. Activez-le et nommez les commandes qu'un flux peut exécuter. Activé avec une liste vide, il refuse de démarrer. |
| `files.allowedPaths` | vide | Arborescences supplémentaires que les nœuds de fichiers peuvent atteindre au-delà de `/data`. |
| `secrets.mounts` | vide | Secrets à monter en lecture seule, chacun `{secretName, mountPath}`, pour les fichiers d'un tls-config et `ew_credentialFiles`. Chaque chemin rejoint le périmètre des secrets et jamais celui des nœuds de fichiers. |
| `plugins.enabled` | activé | [Plugins](/fr/flow/plugins/). Activé, avec `plugins.trustedKeys` vide, tout plugin est refusé. |
| `plugins.trustedKeys`, `plugins.grants` | vide | Les clés d'éditeur à croire, et ce que chaque plugin peut utiliser par nom (`clock`, `random`, `context.flow`, `context.global`). Un flux qui utilise un plugin demandant davantage fait échouer le déploiement. |
| `plugins.maxMemoryMiB`, `plugins.maxTimeout` | `64`, `5s` | La mémoire maximale et la durée maximale qu'on peut donner à un nœud de plugin. |
| `plugins.volume`, `plugins.mountPath`, `plugins.dir` | vide, `/etc/hotloop-flow/plugins`, vide | Comment les fichiers de plugins arrivent. Sans volume : copiez-les dans `plugins/` sur le volume de données. Un volume est n'importe quelle source de volume Kubernetes (un claim existant, un ConfigMap, un Secret), montée en lecture seule à `mountPath`, et `dir` la suit. |
| `metrics.serviceMonitor.enabled` | désactivé | Collecte par Prometheus Operator. |
| `ingress.enabled` | désactivé | Si vous le voulez joignable depuis l'extérieur du cluster. |

Chaque valeur `trace.*`, `store.*`, `history.*`, `audit.*` et `tests.*` doit atterrir dans le champ du même nom de `config.yaml`. Un rendu par défaut doit aussi égaler les valeurs par défaut du binaire, si bien qu'un réglage de `values.yaml` fait toujours dans le processus ce qu'il annonce.

Le Service écoute sur 8080 et transmet au 1880 du binaire. Tout le reste est documenté à côté de la valeur dans `charts/hotloop-flow/values.yaml`.

---

## Podman avec Quadlet

Pour un seul boîtier qui ne fait pas tourner Kubernetes : un PC industriel, une passerelle, une VM à côté de l'historien. Quadlet transforme un court fichier d'unité en service systemd qui exécute le conteneur. Flow démarre alors au boot, redémarre s'il tombe et journalise dans le journal comme tout le reste du boîtier.

Il vous faut un Podman livré avec Quadlet (`/usr/libexec/podman/quadlet` existe). Les étapes ci-dessous ont été exécutées exactement comme écrites, en root, sur Podman 4.9.3 avec l'image 2.0.5. Flow a démarré, accepté une connexion, accepté un déploiement, puis est revenu après `systemctl restart` avec ses flux et ses identifiants chiffrés intacts.

**1. Gardez les deux secrets hors du fichier d'unité.** Les secrets Podman vivent en dehors, si bien que l'unité peut être copiée, versionnée et relue sans rien porter d'important.

```bash
printf '%s' "$(podman run --rm ghcr.io/hotloop-io/hotloop-flow:2.23.2 \
  hash-password -password 'something-long')" | podman secret create hotloop-flow-admin-hash -
printf '%s' "$(openssl rand -hex 32)" | podman secret create hotloop-flow-credential-secret -
```

`printf '%s' "$(...)"` supprime le saut de ligne final. Sans lui, le saut de ligne fait partie du secret, et un hachage terminé par un saut de ligne ne correspond à rien.

**2. L'unité.** `/etc/containers/systemd/hotloop-flow.container` :

```ini
[Unit]
Description=HotLoop Flow
Wants=network-online.target
After=network-online.target

[Container]
ContainerName=hotloop-flow
Image=ghcr.io/hotloop-io/hotloop-flow:2.23.2
PublishPort=1880:1880
Volume=hotloop-flow-data:/data
Environment=HOTLOOP_FLOW_ADMIN_USER=admin
Environment=HOTLOOP_FLOW_LOG_FORMAT=json
Secret=hotloop-flow-admin-hash,type=env,target=HOTLOOP_FLOW_ADMIN_PASSWORD_HASH
Secret=hotloop-flow-credential-secret,type=env,target=HOTLOOP_FLOW_CREDENTIAL_SECRET
ReadOnly=true
NoNewPrivileges=true
DropCapability=ALL

[Service]
Restart=always
TimeoutStopSec=30

[Install]
WantedBy=multi-user.target
```

**3. Démarrez-la.**

```bash
systemctl daemon-reload
systemctl start hotloop-flow.service
journalctl -u hotloop-flow -f
```

Quadlet génère le service lors de `daemon-reload`, et la section `[Install]` le fait démarrer au boot. Aucune étape `systemctl enable` n'est nécessaire. La documentation de Podman dit qu'une unité générée ne peut pas être activée, et le générateur applique lui-même `[Install]`.

Sans root, cela fonctionne de la même façon avec le fichier dans `~/.config/containers/systemd/`, `systemctl --user` à la place de `systemctl` et `WantedBy=default.target`. Lancez aussi `loginctl enable-linger <user>`, sinon systemd arrête les services de cet utilisateur à sa déconnexion, et Flow avec eux. C'est le comportement documenté de [Podman](https://docs.podman.io/en/latest/markdown/podman-systemd.unit.5.html) et de systemd. L'unité en root ci-dessus est celle que nous avons exécutée.

**Pousser vers les autres stations du tenant** depuis cette unité demande quatre réglages et deux secrets Podman montés comme fichiers (voir [Pousser vers les stations d'un tenant](/fr/flow/stations/)). Créez les secrets avec `podman secret create`, puis ajoutez à `[Container]` :

```ini
Environment=HOTLOOP_FLOW_STATIONS_DASHBOARD_URL=https://dashboard.example
Environment=HOTLOOP_FLOW_STATIONS_TENANT=acme
Environment=HOTLOOP_FLOW_STATIONS_DASHBOARD_TOKEN_FILE=/run/secrets/stations-dashboard-token
Environment=HOTLOOP_FLOW_STATIONS_DEPLOY_TOKEN_FILE=/run/secrets/stations-deploy-token
Secret=hotloop-flow-dashboard-token,type=mount,target=stations-dashboard-token
Secret=hotloop-flow-station-token,type=mount,target=stations-deploy-token
```

Les quatre réglages ou aucun : Flow refuse de démarrer avec seulement certains d'entre eux. Créez le jeton de déploiement avec `hotloop-flow token` et donnez-le à chaque station comme jeton d'API avec `flows.read`, `flows.write` et `status.read`.

**Une paire de basculement** est composée de deux unités comme celle-ci, chacune avec son propre volume et les trois mêmes lignes dans chaque section `[Container]` (voir [Un secours à chaud avec bail](/fr/flow/failover/)). Le nom d'hôte de la seconde unité lui est propre, si bien que les deux ne partagent jamais un nom de détenteur :

```ini
Environment=HOTLOOP_FLOW_FAILOVER_URL_FILE=/run/secrets/flow-lease-url
Environment=HOTLOOP_FLOW_FAILOVER_NAME=line3
Secret=hotloop-flow-lease-url,type=mount,target=flow-lease-url
```

**Mettre à niveau**, c'est changer le tag dans `Image=`, puis `daemon-reload` et `restart`. Les flux, les identifiants et le secret restent où ils étaient. Fixez le tag. `:latest` sur un site industriel signifie que vous découvrez ce qui a changé quand ça casse.

**Activer des fonctions** demande d'autres lignes `Environment=`. Ce sont `HOTLOOP_FLOW_EXEC_ENABLED` et `HOTLOOP_FLOW_EXEC_ALLOWED_COMMANDS`, `HOTLOOP_FLOW_DISCOVERY_ENABLED` et `HOTLOOP_FLOW_DISCOVERY_CIDRS`, et le reste du tableau du [README](/fr/flow/configuration/#surcharges-par-variables-denvironnement). Pour les réglages propres au fichier (TTL de session, générations de sauvegarde, délais d'expiration), montez un fichier YAML et pointez `HOTLOOP_FLOW_CONFIG` vers lui.

Pour la découverte sur un segment OT, `Network=host` donne au conteneur les interfaces propres de la machine. Même compromis que le mode `host` sur Kubernetes : une instance par port.

---

## `podman run`

Pour essayer, pas pour exploiter une ligne :

```bash
podman run --rm -p 1880:1880 -v hotloop-flow-data:/data \
  -e HOTLOOP_FLOW_ADMIN_USER=admin \
  -e HOTLOOP_FLOW_ADMIN_PASSWORD_HASH="$(podman run --rm ghcr.io/hotloop-io/hotloop-flow:2.23.2 hash-password -password 'something-long')" \
  -e HOTLOOP_FLOW_CREDENTIAL_SECRET="$(openssl rand -hex 32)" \
  ghcr.io/hotloop-io/hotloop-flow:2.23.2
```

Ouvrez ensuite <http://localhost:1880>. Ce secret d'identifiants est nouveau à chaque exécution de la commande, si bien qu'un identifiant enregistré lors d'une exécution n'est pas lisible à la suivante. C'est suffisant pour jeter un coup d'œil. C'est précisément pour cela que l'installation Quadlet le garde dans un secret Podman.

L'image est distroless non root, sans shell, si bien qu'il n'y a rien où faire `exec` et rien pour pivoter.

---

## Sauvegardes

Tout ce qui mérite d'être conservé se trouve dans `/data`. Il s'agit de `flows.json`, `credentials.json`, `flows.json.bak.1` à `.bak.3`, du journal de déploiement dans `deployments/` (un fichier par déploiement), de la piste d'audit dans `audit.log`, des inscriptions à la double authentification dans `mfa.json` et des sessions de connexion dans `sessions.json`. Les enregistrements du journal et les inscriptions sont chiffrés avec le même secret que les identifiants, et les sessions sont des hachages. `git-mirror/` n'est qu'un clone, reconstruit depuis le dépôt s'il est perdu. Sauvegardez le répertoire et le secret d'identifiants, **séparément**. Le fichier d'identifiants est inutile sans le secret, et c'est voulu. Une sauvegarde qui contient les deux au même endroit livre les deux à celui qui la vole.

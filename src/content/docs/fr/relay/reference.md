---
title: "Référence de Relay"
description: "Le nœud Sparkplug B sans interface qui interroge et relaie : ce qu'il fait, chaque réglage, la file sur disque, la config de flotte et le déploiement."
---

:::note[Couvre aussi ce qui arrive]
Cette page est en partie plus récente que HotLoop core 4.34.9, si bien que les [notes de version](/fr/releases/) disent ce que contient votre installation.
:::

Edge Relay s'appelle maintenant Relay, et le produit est HotLoop Relay. HotLoop Edge est un autre produit et reste tel qu'il était.

Une installation déjà en marche continue de fonctionner, et ces anciens identifiants font toujours ce qu'ils faisaient :

| <span class="sr-only">Détails</span> | Maintenant | Fonctionne toujours |
|---|---|---|
| Image | `ghcr.io/hotloop-io/hotloop-relay` | `ghcr.io/hotloop-io/hotloop-edge-relay` est la même image, `:stable` compris |
| Chart Helm | `hotloop-relay` | `hotloop-edge-relay` est toujours publié. Mettez à jour une release existante avec ce chart pour que le sélecteur du pod reste le même. Une nouvelle installation utilise `hotloop-relay` |
| Binaire dans l'image | `/relay` | `/edge-relay` est le même fichier |
| Environnement | `HOTLOOP_RELAY_DEVICES_FILE`, `HOTLOOP_RELAY_PUSHED_FILE`, `HOTLOOP_RELAY_LISTEN_ADDR`, `HOTLOOP_RELAY_UPDATE_MODE` | `HOTLOOP_EDGE_RELAY_*` est lu quand le nouveau nom n'est pas défini. Le nouveau nom l'emporte quand les deux le sont |
| Quadlet | `deploy/quadlet/relay.container` | `edge-relay.container` installe toujours `edge-relay.service` et garde le volume `edge-relay-data`. N'installez pas les deux unités |
| App Store | carte « HotLoop Relay », chart `hotloop-relay`, étiquette `HotLoop-Relay` | le chart `hotloop-edge-relay` met toujours à jour une app installée sous ce nom. Le titre de sa carte est HotLoop Relay. Son étiquette reste `HotLoop-Edge-Relay` pour que la boutique retrouve l'icône |
| Topic de configuration | `hotloop/edge-relay-config/<group>/<node>` | inchangé. Un Gateway et un relay déjà déployés parlent ce topic |

Un Relay continue de transmettre vos mesures pendant une coupure de liaison, depuis un boîtier sans base de données. Depuis la 4.6.0, c'est un second binaire qui tourne seul. C'est un nœud de bord Sparkplug B qui interroge et transmet, sans base de données, sans interface web, sans authentification et sans chemin d'écriture. Il tourne sur un boîtier bon marché ou un petit PC industriel en bordure. De là, il transmet tout ce qu'il lit à un Gateway complet qui a une vraie base de données. Le publieur est le publieur Sparkplug B qu'a ajouté la 4.5.0.

La note de la 4.5.0 disait que la publication en bordure était une fonction à activer dans le processus du Gateway complet. Elle appelait le Relay « pas encore l'édition autonome plus légère », et le Relay est cette édition.

## Un Relay ne lie que ce qu'il lui faut pour interroger et transmettre

**Un autre binaire, avec bien moins de dépendances.** Il ne porte ni base de données, ni interface web, ni authentification, ni serveur ni client MCP. Il n'a ni moteur d'automatisation ni registre d'entités. Aucun interrupteur `HOTLOOP_RELAY_MODE` ne se trouve dans le Gateway pour couper des fonctions. Un test le vérifie. Il échoue si l'un de ces paquets se glisse par un paquet partagé.

**Un Relay lit et transmet, et rien de plus.** Servir une interface, prendre une écriture ou répondre à un appel d'outil MCP demande quelqu'un à qui rattacher l'action. Ce binaire n'en a volontairement aucun, car un relais ne décide rien et ne confirme rien à un humain.

**La configuration vient d'un fichier, et un relais n'a pas d'API de configuration à lui.** Les appareils et les tags viennent d'un fichier JSON local lu au démarrage. Ils peuvent aussi venir d'un fichier que le Gateway pousse par le broker, qui s'applique en direct (voir [Poussée de configuration](#envoi-de-configuration-480)). Rien n'écoute sur le relais une nouvelle configuration. Le seul accès est la connexion au broker qu'il ouvre déjà vers l'extérieur.

## Comment tout s'articule

En interne, le Relay réutilise le vrai moteur d'interrogation du Gateway et ne le réimplémente pas. Le code du worker, de la reconnexion, de la temporisation et de la boucle d'interrogation tourne ici sans changement, comme il le fait en production dans le Gateway. Ce qui diffère, c'est *où vont la configuration et l'historique*. L'écriture d'historique ne fait rien, car ce binaire transmet au lieu de stocker. Les appels de journal système que le Gateway enverrait à une table de base de données deviennent une ligne de journal structurée.

Tout ce qui suit une interrogation est exactement le code que le Gateway utilise quand `HOTLOOP_EDGE_PUBLISH_ENABLED` est réglé. Cela couvre le pilote, le bus de tags, le publieur Sparkplug et la file de transmission sur disque. Voyez la page Edge publish pour ce que fait ce publieur. Elle couvre les naissances, les numéros de séquence, la mise en tampon pendant une coupure et le rejeu à la reconnexion. Rien de cela n'a changé ici, car ce binaire est une autre façon d'arriver au même appel `Offer()`.

## Décrivez vos appareils et vos tags dans un seul fichier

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

Un tag prend tout ce que prennent les tags du Gateway, `noData` compris. C'est une liste de valeurs brutes qui veulent dire « pas de mesure » (le 0x8005 d'un enregistreur), chacune avec une raison. Un canal mort se lit alors mauvais sur le relais et dans le flux Sparkplug, au lieu d'un nombre. Voir [Valeurs sans donnée](/fr/iot/protocols/#valeurs-sans-données).

Le fichier utilise les mêmes formes JSON `Device` et `Tag` que l'API du Gateway. Les mêmes règles le valident, si bien qu'un appareil demande un protocole connu et qu'un tag demande un appareil qui existe. Un seul fichier peut faire deux erreurs qu'une base de données attraperait, alors le relais vérifie les deux. Ce sont un id d'appareil déclaré deux fois et un tag qui pointe vers un appareil jamais déclaré.

Les vingt et un pilotes de protocole du Gateway sont tous compilés :

- OPC UA, Modbus, MQTT/Sparkplug B, EtherNet/IP, S7comm, MTConnect, HTTP, BACnet/IP, CODESYS et SNMP.
- OPC UA PubSub, Box health, Shelly, IEC 61850, ONVIF, Bambu Lab, les protocoles texte et série et Firmata.
- UniFi Network, UniFi Protect et UniFi Access.

Le format du fichier d'appareils est celui du Gateway.

### Discovery (4.18.10)

Un relais peut écouter un broker MQTT pour les appareils qui s'annoncent, comme le fait le Gateway (voir [Découverte MQTT](/fr/iot/mqtt-discovery/)). Il lit et transmet tout ce qu'il entend, alors nommez les brokers dans le fichier d'appareils :

```json
{
  "devices": [],
  "tags": [],
  "discovery": [
    {
      "id": "yard",
      "broker": "10.0.0.5:1883",
      "username": "hotloop",
      "password": "...",
      "prefix": "homeassistant",
      "listenOnly": true,
      "tasmota": true,
      "shelly": true
    }
  ]
}
```

`id` compte de 1 à 63 lettres minuscules, chiffres et `-`, et n'est pas `embedded`. `broker`, `username`, `password`, `useTls` et `insecureSkipVerify` sont ce que prennent les réglages MQTT du Gateway, vérifiés par le même code. `prefix` vaut `homeassistant` par défaut, et `tasmota` et `shelly` sont activés. Un fichier qui ne nomme aucun broker ne change rien au fonctionnement d'un relay.

Ce que le relais entend devient des appareils et des tags, créés par le code que le Gateway exécute. Ce code lit le format `homeassistant/`, celui propre à Tasmota et les statuts de Shelly. Ils sont interrogés et transmis en Sparkplug comme tout autre. L'id d'un appareil vient de l'id du broker et de ce que l'appareil dit être. Il est identique à chaque fois (`disc-<identity>-<hash>`), si bien qu'un relais qui redémarre nomme ses métriques pareil. Un appareil apparaît quelques secondes après son annonce. Un appareil retiré quitte la naissance du nœud lors d'une renaissance. Ni l'un ni l'autre ne coûte la session Sparkplug ou la file de transmission. Un fichier poussé qui ajoute ou retire un broker s'applique aussi en direct.

**Rien de ce qu'il découvre ne peut être armé, et aucune vérification n'en est la raison.** Chaque tag que crée la découverte est en lecture seule, comme sur le Gateway. Chaque appareil qu'elle crée n'est pas accepté, car personne sur un relais ne peut en accepter un. Un relais n'a aucun chemin d'écriture. Une commande vers un point découvert, ou vers n'importe quel point, est refusée bien avant d'approcher un appareil. Le test demande à un relais où les écritures sont permises d'actionner une pompe découverte. Il vérifie ensuite que le topic de commande de la pompe est resté silencieux.

Un appareil que vous pouvez commander arrive sur un relais par l'autre sens. Vous l'acceptez sur un Gateway, armez les points voulus et poussez le fichier. Deux appareils comptent pour un seul quand ils partagent une identité et un id de broker ou une adresse. Quand le fichier en contient un, sa copie l'emporte. Le relais ne fait aucune copie découverte, si bien qu'un appareil n'est jamais transmis deux fois.

`listenOnly` est activé par défaut, si bien que le relais ne publie rien vers ce broker :

- Aucun message de naissance qui ferait se ré-annoncer un publieur.
- Aucun `status_update` de Shelly.
- Aucune requête d'alimentation de Tasmota.

Un appareil qui ne parle que lorsqu'il change se lit inconnu jusqu'à ce qu'il le fasse. Désactivez `listenOnly` et ce sont les seules choses que le relais envoie, vers les topics que nomme DISCOVERY.md.

Un relais ne garde rien de ce qu'il a entendu. Les configurations `homeassistant/` et Tasmota sont retenues sur leur broker, si bien qu'elles reviennent à son démarrage. Un Shelly dit ses statuts chaque fois que quelque chose change. Un Shelly resté silencieux depuis le démarrage du relais apparaît quand il parle. C'est la différence avec le Gateway, avec l'absence de base de données pour se souvenir d'un appareil accepté.

Pour chaque broker, `/status` dit sous `discovery` s'il écoute et s'il est connecté. Il donne aussi les messages reçus, abandonnés et refusés, les problèmes qu'il a, et les appareils et tags créés. Il garde hors du rapport l'endroit où se trouve un broker et le topic sur lequel un problème est survenu.

### Identifiants dans le fichier d'appareils (4.15.0)

Le pilote OPC UA du relais est celui du Gateway. Un appareil peut porter un `username` et un `password` OPC UA dans son bloc `config`. Un appareil de tout autre protocole le peut aussi : mots de passe MQTT et HTTP, en-têtes HTTP et identifiants dans une adresse. Les options de sécurité sont dans [Pilotes natifs](/fr/iot/protocols/#opc-ua-sécurité-et-identifiants). Les identifiants sont en clair dans le fichier d'appareils, et le relais n'a pas d'API derrière laquelle les cacher. La rédaction d'API ajoutée au Gateway en 4.15.1 ne s'y applique pas (voir [Authentification et utilisateurs](/fr/iot/authentication/#où-les-identifiants-restent-en-clair)). L'endroit où se trouve le fichier compte donc :

- **Dans le chart Helm, utilisez `devicesSecret`.** Le chart rend les appareils et les tags de ses valeurs dans un ConfigMap. Quiconque peut lire les ConfigMaps du namespace peut le lire, et Helm en garde une copie dans l'enregistrement de la release. Pour les appareils à identifiants, mettez tout le fichier d'appareils dans un Secret sous la clé `devices.json`. Nommez ce Secret dans `devicesSecret`, et il est monté à la place du ConfigMap, qui n'est alors pas créé.
- **Un fichier d'appareils poussé les porte aussi.** Un fichier poussé avec `POST /api/fleet/{id}/config` est publié, retenu, sur un topic MQTT. Le broker doit porter du TLS et limiter qui peut lire `hotloop/edge-relay-config/#`. Sinon, quiconque peut s'y abonner peut lire chaque identifiant qu'il contient. Le relais écrit un fichier poussé en mode `0600` sur son volume de données. C'est `/data/pushed-devices.json` dans le chart et dans l'unité Quadlet. Il est donc aussi sur le PVC, et non dans un Secret.
- **Un appareil OPC UA sécurisé garde un certificat et un magasin de confiance.** Ils vivent sous `/data/opcua-client-pki` (`HOTLOOP_OPCUA_CLIENT_PKI_DIR`), sur le même volume de persistance que la file de transmission. Avec la persistance du chart désactivée, c'est un emptyDir, si bien que chaque nouveau pod fait un nouveau certificat. Chaque serveur sécurisé doit lui refaire confiance (voir « Tourner sans volume persistant » plus bas). Un appareil anonyme sur un canal non sécurisé s'en moque. Approuvez le certificat d'un serveur comme sur le Gateway, en le déplaçant de `rejected/` vers `trusted/`. Faites-le sur le volume du relais.

## Commandes à distance (4.7.0)

Le Relay prend trois commandes Sparkplug NCMD. Toutes trois arrivent par la connexion qu'il ouvre déjà vers l'extérieur, si bien qu'aucune connexion entrante n'est requise :

- **Redémarrage** (`Node Control/Reboot`) existe depuis la 4.7.0. Le relais publie son propre NDEATH propre et s'arrête. Son superviseur le relance : le `Restart=always` d'une unité Quadlet, ou le `restartPolicy: Always` par défaut d'un Deployment.

- **Mise à jour** (`Node Control/Update`) est un opérateur qui approuve la mise à jour d'image qu'un relais retient. Elle agit sur un relais réglé pour retenir les mises à jour. Voir [Mettre à jour un relais](#mettre-à-jour-un-relay).

Rien du côté du relais ne décide qui peut envoyer ces commandes. Voyez la page de gestion de flotte pour le gestionnaire de flotte côté Gateway qui les envoie. Elle nomme aussi l'exigence d'ACL du broker, qui est la vraie frontière d'autorisation.

## Mettre à jour un relay

Le Gateway ne met pas un relais à jour, car il n'a aucun moyen d'entrer sur le boîtier. Le relais ne peut pas remplacer son propre conteneur. La « mise à jour à distance » veut donc dire deux choses selon les deux façons de l'installer. Cette page dit laquelle, car une promesse que la plateforme ne peut pas tenir est pire que pas de promesse.

**Chaque boîtier HotLoop suit une seule règle : suivre `:stable`, ne jamais épingler.** Un relais épinglé à `4.17.0` a exactement l'âge du jour où quelqu'un l'a installé. Personne ne pense à retourner sur un plancher d'usine pour le monter. L'image qu'un relais suit est donc `ghcr.io/hotloop-io/hotloop-relay:stable`, et chaque version déplace ce tag. Ce qui diffère, c'est qui redémarre le relais dessus.

### Quadlet sur un boîtier bon marché ou un petit PC industriel : il se met à jour seul

L'unité de [`deploy/quadlet`](/fr/install/quadlet/) suit `:stable` et porte le label que cherche la mise à jour automatique de Podman. Activez le minuteur une fois par machine :

```sh
sudo systemctl enable --now podman-auto-update.timer
```

Quand le minuteur se déclenche, Podman tire `:stable`. Si le digest a changé, il redémarre l'unité sur la nouvelle image. Trois choses rendent cela sûr à laisser seul, et les trois ont été prouvées en les exécutant :

- **Un relais qui ne peut pas revenir est remis.** L'unité a un contrôle de santé (`/relay --healthcheck`, car l'image n'a ni shell ni curl pour en lancer un). Elle dit à systemd qu'elle n'est pas active tant qu'il ne passe pas. Si la nouvelle image n'y parvient jamais, Podman remet l'image précédente sous `:stable` et démarre celle-là. Une version qui ne démarre pas coûte quelques minutes sur un boîtier, et le relais ne reste pas arrêté. Sur Podman 4.9 (Ubuntu 24.04), `Notify=healthy` seul ne fait pas cela. Podman le lit comme un simple `true` et déclare le relais actif dès que son conteneur démarre. Il rapporte alors la mise à jour comme un succès alors que le relais est mort. L'unité règle `--sdnotify=healthy` explicitement pour cette raison.
- **Le Gateway voit chaque mise à jour.** Un relais met sa version et le digest de son image dans chaque naissance. La liste de flotte du Gateway montre les deux par relais. Elle écrit une ligne dans le journal système quand l'un change. La ligne donne ce que c'était, ce que c'est maintenant et les deux digests. C'est la piste d'audit, et elle couvre une mise à jour de toute cause, y compris un opérateur sur le boîtier.
- **Une mise à jour laisse les données tranquilles.** La file de transmission et un fichier d'appareils poussé vivent sur le volume de données, qu'une nouvelle image ne touche pas. Le coût est l'interrogation pendant le redémarrage du relais, quelques secondes au plus.

Le digest qu'un relais rapporte est ce qu'affiche `podman image inspect --format '{{.Digest}}'` sur ce boîtier. La mise à jour automatique suit ce digest. Podman peut connaître une image par plus d'un digest, et il les liste sous `RepoDigests`. Cela arrive quand un registre stocke un autre format de manifeste que celui avec lequel travaille Podman. Comparez le digest de la même façon sur chaque relais, et non à l'en-tête d'un registre.

### Quadlet, retenir les mises à jour jusqu'à l'approbation d'un opérateur (optionnel)

Certains sites préfèrent dire quand, comme un relais sur une ligne qui ne peut pas cligner pendant un poste. Ce choix est `relay-hold.conf`, un drop-in systemd, et ce n'est jamais le défaut. Avec lui, le relais rapporte `"updateMode": "approve"` et le minuteur est arrêté. Rien ne se met à jour tant qu'un admin n'envoie pas `POST /api/fleet/{id}/update` depuis le Gateway. Le relais sort alors avec le statut 75, et systemd le relance sur l'image qu'il a. Un travail séparé attend qu'il soit sain et lance `podman auto-update`. Celui-ci apporte la nouvelle image s'il y en a une, avec le même retour arrière. S'il n'y en a pas, le relais a cligné pour rien. Cela a été prouvé avec une vraie mise à jour, retenue 30 secondes pendant que le relais tournait sans y toucher, puis acceptée sur approbation.

La retenue a deux coûts à connaître :

- Le minuteur doit être arrêté pour toute la machine. La mise à jour automatique de Podman agit sur chaque conteneur étiqueté et on ne peut pas lui dire d'en sauter un. Un boîtier qui doit l'exécuter pour autre chose ne peut pas retenir ce relais.
- Le Gateway liste ce que chaque relais exécute maintenant, alors comparez la liste de flotte avec ce qu'est `:stable` avant d'approuver. Une approbation ne porte aucune image, car on ne peut dire au relais que de se mettre à jour vers ce que suit sa propre unité.

### Helm : vous lancez `helm upgrade`

Un pod ne peut pas se remplacer lui-même, et un Deployment est à Helm de le changer. Le chart n'a donc pas de mise à jour à distance. Le `image.tag` du chart vaut par défaut son `appVersion`, qui est la version, donc :

```sh
helm repo update
helm upgrade relay hotloop/hotloop-relay --reuse-values
```

met le pod sur la nouvelle version. La stratégie du chart arrête l'ancien pod avant de démarrer le nouveau (`maxSurge: 0`). La file de transmission est un fichier à écrivain unique sur un volume, si bien qu'un trou s'ouvre pendant le démarrage du nouveau pod. Le Gateway voit quand même la nouvelle version dans la naissance suivante du relais et journalise le changement. Sous Helm, un relais rapporte sa version et pas de digest d'image. Un conteneur ne peut pas voir son propre digest, et Kubernetes ne le lui transmet pas. `Node Control/Update` ne fait rien ici et le relais le dit dans son journal, car Helm est l'approbation.

### Ce que le Relay laisse au Gateway, et pourquoi

- **Images signées et liste d'autorisation de digests.** Le Gateway ne peut imposer ni l'un ni l'autre sur un boîtier où il n'a aucun accès. Un contrôle que le relais exécute sur lui-même est un contrôle qu'un relais compromis saute. Podman vérifie les signatures au moment du tirage (`policy.json`), ce qui est l'endroit qui marche. Vous mettez cette politique en place, et `:stable` est approuvé comme n'importe quel tag.
- **Déploiement par étapes.** Chaque relais d'un boîtier suit le même tag sur son propre minuteur. Une flotte se met donc à jour sur l'étalement du minuteur et non par vagues. Le retour arrière ci-dessus limite une mauvaise version. Pour échelonner volontairement, retenez les sites qui doivent attendre avec le drop-in de retenue et approuvez-les dans votre ordre.

## Envoi de configuration (4.8.0)

Un nouveau fichier d'appareils peut être poussé sur un topic MQTT distinct, simple (non Sparkplug), retenu. Voyez la section « Poussée de configuration » de la page de gestion de flotte pour le côté Gateway. Jusqu'à la 4.17, une poussée ne faisait que préparer le fichier, si bien que le relais continuait d'interroger l'ancienne liste jusqu'à un redémarrage. Chaque changement de ce qu'un relais interroge était donc un redémarrage du relais. Le redémarrage coûtait sa session broker et chaque session d'appareil qu'il tenait. Un boîtier comme celui-ci est censé rester des mois sans qu'on y touche. Maintenant, une poussée s'applique à l'instant où elle arrive.

- **Poussée pendant que ce relais tourne :** les octets sont validés avec les mêmes règles que `LoadDeviceFile` applique au démarrage. Ils sont enregistrés dans `HOTLOOP_RELAY_PUSHED_FILE`, ou par-dessus `HOTLOOP_RELAY_DEVICES_FILE` quand il n'est pas réglé (voir plus bas), et appliqués en direct. Le relais enregistre d'abord. Une liste qui a tourné sans être enregistrée reviendrait en silence au démarrage suivant.
- **Une mauvaise poussée est refusée et l'ancienne liste continue de tourner.** Une poussée qui ne s'analyse pas, ne se valide pas ou ne peut pas être enregistrée ne change rien. Les appareils en marche et le fichier sur disque restent comme ils étaient. Invalide veut dire un appareil en double, un tag sur un appareil que personne n'a déclaré, ou un protocole inconnu. Le journal dit pourquoi. `/status` aussi, sous `config.rejected`, où l'écran de flotte du Gateway le prend.
- **Poussée pendant que le relais est hors ligne :** rien n'est là pour la recevoir avant le démarrage suivant. À ce démarrage, le relais attend quelques secondes une poussée retenue, puis charge son fichier d'appareils local. S'il en arrive une, il démarre directement dessus. Une poussée qui arrive après ces deux secondes s'applique en direct comme toute autre.
- **Le broker rend la poussée retenue à chaque reconnexion.** Le relais connaît le fichier qu'il exécute par son sha256, si bien que les mêmes octets qui arrivent de nouveau ne changent rien.

### Ce qu'une application en direct conserve, et ce qu'elle change

Le relais détermine ce qui a changé entre le fichier qu'il exécute et le nouveau, appareil par appareil. Il ne touche qu'à cela :

- **Un appareil qui n'a pas changé garde sa session.** Il garde la même connexion TCP vers l'automate et le même abonnement OPC UA. Ses mesures n'ont aucun trou.
- **Un appareil modifié** (adresse, protocole, intervalle d'interrogation, timeout, bloc de configuration ou tags) est reconnecté avec la nouvelle définition.
- **Un nouvel appareil** est connecté et commence à être interrogé.
- **Un appareil retiré** (ou désormais `"enabled": false`) est déconnecté.
- **La session Sparkplug reste active.** Pas de NDEATH, pas de reconnexion, même bdSeq, et la file de transmission n'est pas touchée. Un rechargement pendant une coupure de broker laisse chaque mesure en tampon dans la file. Elles se vident au retour du broker, comme sans rechargement.

Sur le fil, le relais est un nœud de bord Sparkplug B, et chaque tag est une métrique de nœud nommée `device/tag`. Ce qui change, c'est l'ensemble de métriques du nœud. Sparkplug donne à un nœud une seule façon de le changer, une nouvelle NBIRTH, qui remplace entièrement la dernière. Donc :

- **Les métriques disparues** sont un appareil retiré, ou un tag retiré ou désactivé. Elles sont envoyées une dernière fois dans un NDATA comme nulles. Puis le nœud renaît sans elles, avec la même session, le même bdSeq et seq revenu à 0. C'est la même renaissance que provoque un `Node Control/Rebirth`. Un hôte a le droit de garder la dernière valeur d'une métrique qu'une nouvelle naissance omet. L'hôte Sparkplug propre au Gateway le fait exactement, d'où la valeur nulle. Grâce à elle, une vanne que vous avez retirée du relais ne reste pas éternellement sur sa dernière bonne mesure, l'air en bonne santé.
- **Les nouvelles métriques** entrent dans une naissance à la première interrogation de leur appareil, comme toute métrique au démarrage. Une naissance ne nomme jamais une métrique avant qu'il y ait une mesure derrière.
- **Les mesures d'un tag retiré encore dans la file de transmission** sont abandonnées quand la file se vide. Une ligne de journal les compte. La naissance du nœud ne porte plus cette métrique. Sparkplug n'a aucun moyen légal d'envoyer des mesures pour une métrique que la naissance ne porte pas. Les envoyer voudrait dire un alias dont aucun hôte n'a jamais été informé.

Modifier le fichier d'appareils local à la main demande toujours un redémarrage. Le relais le lit au démarrage et quand une poussée est effacée, et ne le surveille pas. Sous le chart, c'est de toute façon ce que fait un `helm upgrade` qui change `devices`.

### Où vit un fichier poussé, et quel fichier l'emporte

Les deux installations prises en charge montent le fichier d'appareils local en lecture seule. Le chart le monte depuis un ConfigMap (ou un Secret) et l'unité Quadlet comme un bind `:ro`. Les deux tournent aussi sur un système de fichiers racine en lecture seule. Jusqu'à la 4.16.0, le relais écrivait une poussée juste à côté de ce fichier. Sur l'une ou l'autre installation, chaque poussée mourait donc avec

```
a pushed config was rejected; keeping the current one and continuing to run
error="write /etc/relay/devices.json.tmp: open /etc/relay/devices.json.tmp: read-only file system"
```

et le relais continuait d'interroger l'ancienne liste, alors que le Gateway disait `config pushed` et que le redémarrage passait. Le correctif donne à la poussée sa propre place :

- **`HOTLOOP_RELAY_PUSHED_FILE`** est l'endroit où une poussée est écrite. Le chart le règle sur `/data/pushed-devices.json` sur le PVC (`pushedDevicesFile` dans values.yaml). L'unité Quadlet règle le même chemin sur son volume de données nommé. Les deux survivent au conteneur, et le PVC survit à une replanification, ce qui est voulu. Un emptyDir serait aussi inscriptible, mais il disparaît dès que le pod bouge. Un relais qui retourne en silence à son ancienne liste d'appareils après un drain de nœud a le même bogue. Il demande seulement plus d'étapes.
- **Le fichier poussé l'emporte.** Au démarrage, le relais charge le fichier poussé s'il existe, et le local sinon. Cela tient après un redémarrage et après une replanification. Cela tient après que le broker perd la poussée retenue (un redémarrage de Mosquitto sans persistance). Cela tient aussi après un `helm upgrade` qui change `devices` ou `tags`. La poussée est le changement plus récent et délibéré. Le broker rendrait de toute façon la copie retenue au démarrage suivant. Laisser gagner le fichier local ne durerait qu'un redémarrage. Les premières lignes du journal disent depuis quel fichier il a démarré. Une poussée se lit `booting from the pushed device file; the local one is ignored until the push is cleared`.
- **Revenir au fichier local** (les `devices` du chart, ou `/etc/relay/devices.json` sous Quadlet), c'est `DELETE /api/fleet/{id}/config` sur le Gateway. La suppression efface la poussée retenue sur le broker, si bien qu'aucun démarrage ultérieur ne l'applique. Un relais connecté à ce moment charge son fichier local et supprime son fichier poussé. Il journalise `the config push was cleared; the local device file takes over`. Il applique le fichier local en direct, comme une poussée. Si le fichier local ne se charge pas, le relais garde le fichier poussé en marche et sur disque. Il le dit dans le journal et dans `/status`. Le supprimer d'abord laisserait un relais qui démarre sur un fichier cassé à son redémarrage suivant. Corrigez le fichier local et renvoyez la suppression. Faites-le pendant que le relais est **en ligne**, car un effacement n'est pas retenu. Un relais hors ligne à ce moment ne l'apprend jamais, et garde son fichier poussé. Remettez-le en marche et renvoyez la suppression, ce qui est sans risque à répéter.
- Un fichier poussé qui existe mais ne se charge pas est journalisé comme une erreur. Cela arrive avec une panne de disque, ou avec une version ultérieure aux règles plus strictes. Le relais démarre depuis le fichier local et reste en marche.
- Avec `HOTLOOP_RELAY_PUSHED_FILE` non réglé, une poussée écrase `HOTLOOP_RELAY_DEVICES_FILE` lui-même, le comportement de la 4.8.0. Cela ne convient qu'à un binaire nu avec un fichier d'appareils inscriptible. Il n'y a alors aucune copie séparée qu'un effacement puisse abandonner.

Si une poussée « n'a pas pris », regardez le journal du relais avant toute autre chose. Il dit depuis quel fichier il a démarré, ou pourquoi la poussée a été rejetée.

## Lire la santé du relais en HTTP

Le relais répond à deux points d'accès, tous deux sans authentification et tous deux en lecture seule :

- `GET /healthz` dit que le processus est en marche, et rien de plus. Un appareil déconnecté ne veut pas dire que ce processus est malsain.
- `GET /status` est un instantané de ce que fait le relais. C'est une surface de supervision et non une copie réduite de l'écran Glass du Gateway. Il ne porte aucune valeur de tag, aucune adresse d'appareil et aucune configuration.

L'instantané `/status` vous donne :

- Le nombre d'appareils par état de connexion, le nombre de tags, la profondeur de la file de transmission et la liste des protocoles compilés.
- `uplink`, qui dit si le broker est connecté et si un rejeu est en cours. Il dit aussi ce que contient la file de transmission, son poids sur disque et ce qu'elle a abandonné à sa limite. Voir la page Edge publish, « Quand la liaison montante est coupée ».
- `version`, `imageDigest` et `updateMode`, qui disent de quelle version il s'agit et s'il retient les mises à jour.
- `config`, qui dit quel fichier d'appareils tourne : `source` (`local` ou `pushed`), `path`, son `digest` sha256, `appliedAt` et `rejected`. Le champ `rejected` est le dernier fichier que le relais a refusé et pourquoi, jusqu'à ce qu'une poussée ultérieure s'applique.
- `discovery`, quand le fichier nomme un broker. Il dit comment va chacun et combien d'appareils il a trouvés (voir [Découverte](#discovery-41810)).

`/status` rapporte le digest et non le fichier, si bien que le Gateway peut le comparer à ce qu'il a poussé. Les adresses et les identifiants du fichier ne sortent jamais sur un port sans authentification. 

Aucun des deux points d'accès n'a d'authentification devant lui. Un relais n'a pas de base d'utilisateurs, pas de magasin de sessions et pas de système d'identité pour en bâtir une. Un seul jeton partagé serait du théâtre et non de la sécurité pour deux points d'accès qui n'exposent rien de sensible. Faites tourner le relais derrière le périmètre réseau derrière lequel l'appareil lui-même se trouve. Le mode `auth.insecure` du Gateway documente la même attente pour un déploiement derrière un proxy de confiance.

## Configuration

| Variable | Par défaut | <span class="sr-only">Détails</span> |
|---|---|---|
| `HOTLOOP_RELAY_DEVICES_FILE` | n/a | Obligatoire. Chemin du fichier d'appareils décrit plus haut |
| `HOTLOOP_RELAY_PUSHED_FILE` | unset | Où est conservé un fichier d'appareils poussé ; il l'emporte sur celui ci-dessus tant qu'il existe. Doit être inscriptible et persistant ; le chart et l'unité Quadlet utilisent `/data/pushed-devices.json`. Voir [Où vit un fichier poussé](#où-vit-un-fichier-poussé-et-quel-fichier-lemporte) |
| `HOTLOOP_RELAY_LISTEN_ADDR` | `:8081` | Le serveur de `/healthz` et `/status` |
| `HOTLOOP_RELAY_UPDATE_MODE` | `auto` | `auto` laisse la mise à jour au superviseur et ignore une approbation du Gateway ; `approve` retient les mises à jour jusqu'à ce qu'une arrive. Voir [Mettre à jour un relay](#mettre-à-jour-un-relay) |
| `HOTLOOP_IMAGE_DIGEST` | unset | Le digest de l'image dont ce relay est issu, tel que son superviseur le connaît. L'unité Quadlet le définit avant chaque démarrage. Rapporté dans `/status` et dans chaque birth ; vide est acceptable |
| `HOTLOOP_LOG_LEVEL` | `info` | |
| `HOTLOOP_POLL_INTERVAL` | `5s` | Intervalle d'interrogation par défaut ; le `pollIntervalMs` propre à un appareil le remplace |
| `HOTLOOP_MIN_POLL_INTERVAL` | `100ms` | Plancher imposé à chaque appareil, quel que soit son propre réglage |
| `HOTLOOP_POLL_TIMEOUT` | `10s` | Timeout par interrogation par défaut ; le `timeoutMs` propre à un appareil le remplace |
| `HOTLOOP_MAX_CONCURRENT_POLLS` | `32` | Appareils qui peuvent être en cours d'interrogation en même temps |
| `HOTLOOP_RECONNECT_MIN` / `HOTLOOP_RECONNECT_MAX` | `1s` / `60s` | Bornes de temporisation entre tentatives de reconnexion, avec gigue |
| `HOTLOOP_RING_SIZE` | `120` | Échantillons par tag conservés pour les diagnostics proches de `/status` |
| `HOTLOOP_OPCUA_CLIENT_PKI_DIR` | `/data/opcua-client-pki` | Le certificat du pilote OPC UA et ses magasins `trusted/` et `rejected/` ; le `pkiDir` propre à un appareil le remplace. Seul un appareil OPC UA sécurisé y touche |

Les noms de variables et les défauts sont identiques à `RuntimeConfig` du Gateway. Voyez sa section « Polling » dans la page k3s et Helm pour les mêmes réglages exprimés en valeurs Helm. Les deux binaires chargent cette configuration par la même fonction `config.LoadRuntimeConfig()`, si bien qu'il n'y a pas deux copies qui puissent diverger.

Toute variable `HOTLOOP_EDGE_PUBLISH_*` que documente la page Edge publish s'applique aussi, avec une différence. `HOTLOOP_EDGE_PUBLISH_ENABLED` est ignorée et la transmission est toujours active, car publier ce qu'il lit est toute la raison d'être de ce binaire. Ce n'est pas une fonction facultative, comme sur le Gateway.

## Ce contre quoi il a tourné

HotLoop a été exécuté sur du vrai matériel et de vrais serveurs, et sur du matériel réel le 2026-11-17.

## Déployez-le avec Helm ou Quadlet

Deux chemins pris en charge, tous deux des conteneurs, démarrent le relais et le gardent en marche une fois le shell qui l'a lancé disparu :

- **`charts/hotloop-relay`** est un chart Helm k3s, séparé du chart propre au Gateway (`charts/hotloop`). Un relais est un artefact vraiment différent. Il tourne souvent dans un cluster différent, plus petit, que le Gateway vers lequel il transmet. Vous déclarez les appareils et les tags dans `values.yaml`, et le chart les rend dans un ConfigMap. La file de transmission vit sur un petit PVC (voir « Tourner sans volume persistant » plus bas avant de le désactiver).
- **`deploy/quadlet`** est une unité Podman Quadlet. Elle est pour un boîtier bon marché ou un petit PC industriel hors de tout cluster k3s. Quadlet transforme le conteneur en vrai service systemd qui démarre au boot, redémarre en cas d'échec et journalise dans journald. Voyez le README de ce répertoire pour les étapes d'installation.

Les deux utilisent la même image et les mêmes variables d'environnement documentées plus haut.

Chaque version publie les deux, à partir de la 4.16.0. L'image est `ghcr.io/hotloop-io/hotloop-relay` :

- Tags : la version, plus `major.minor`, `major`, `latest` et `stable`. L'unité Quadlet suit `stable` (voir [Mettre à jour un relais](#mettre-à-jour-un-relay)).
- Architectures : amd64 et arm64, plus arm 32 bits (arm/v7) dès la première version après la 4.17.0. Une installation d'OS 32 bits est exactement le boîtier sur lequel un relais finit.

Le chart est dans le même dépôt Helm que celui du Gateway :

```sh
helm repo add hotloop https://hotloop.io/hotloop/
helm install relay hotloop/hotloop-relay \
  --namespace hotloop --create-namespace \
  --set edgePublish.broker=tcp://gateway.example.local:1883 \
  --set edgePublish.group=Plant1
```

### Tourner sans volume persistant

`persistence.enabled=false` vous donne un relais qui tourne sans PVC. En 4.16.0, il ne tournait même pas. Rien n'était monté sur `/data` et la racine est en lecture seule. Le relais mourait au démarrage avec `open forward queue at /data/forward.db: no such file or directory`. Maintenant `/data` est un emptyDir, plafonné à `persistence.size`, et tout ce que le relais écrit y atterrit.

Un emptyDir vit aussi longtemps que le pod. Un redémarrage de conteneur dans le même pod le garde, et un nouveau pod non. Vous avez un nouveau pod lors d'un drain de nœud, de la mort d'un nœud, d'une éviction ou d'un `kubectl delete pod`. Vous en avez un aussi lors de tout `helm upgrade` qui renouvelle le Deployment. À chaque fois, vous perdez :

- **La file de transmission.** Chaque lecture mise en tampon pendant que le broker était hors service est perdue, et rien côté Gateway ne sait qu'elle manque.
- **Un fichier d'appareils poussé.** Le relais redémarre de nouveau sur les `devices` du chart sans se plaindre. Cela dure jusqu'à ce que le Gateway pousse de nouveau ou que le broker rejoue une poussée retenue. C'est exactement la panne que le PVC est là pour empêcher, et le désactiver vous y ramène.
- **Le certificat client OPC UA et le magasin de confiance.** Chaque serveur sécurisé doit faire confiance au nouveau certificat, et l'opérateur doit approuver à nouveau le certificat de chaque serveur.

Une file sans limite (`queueMaxBytes: 0` ; le défaut est 64 MiB) remplit le plafond lors d'une coupure assez longue. Le pod est alors évincé et vous perdez les trois d'un coup. C'est quand même mieux que de remplir le disque du nœud sous tout ce qui s'y trouve. Les notes d'installation affichent un avertissement quand la persistance est désactivée. Cela convient à un essai. Pour un relais dont les mesures comptent, donnez-lui le PVC.

### Depuis l'App Store EmberNET

Le store liste le relais comme HotLoop Relay, un par nœud. Un déploiement du store remet trois choses au chart. Ce sont le nom affiché (le nom de la release), un sélecteur de nœud et les étiquettes du tenant. Le store n'a aucun formulaire pour demander autre chose. Le relais ne peut pas tourner sans broker ni groupe Sparkplug. Un déploiement du store du relais s'arrête donc au rendu. L'erreur dans le journal du job helm-install nomme ce qui manque et affiche la commande exacte pour le corriger.

Le chart n'a pas de broker par défaut, car aucun broker n'est vrai pour l'usine de tout le monde. Un relais pointé vers une adresse inventée aurait l'air déployé alors qu'il ne transmet rien. Le relais ne peut pas non plus attendre un fichier d'appareils poussé. Une poussée arrive par la connexion au broker qu'il n'a pas encore.

La solution est de mettre les deux valeurs dans ce que le store a écrit, et l'installation se relance toute seule :

```sh
# a node on the local cluster: add them under spec.valuesContent
kubectl -n default edit helmchart hotloop-relay-<node>

# a tenant on its own cluster (Fleet): add them under spec.helm.values
kubectl -n fleet-default edit helmop hotloop-relay-<node>
```

```yaml
edgePublish:
  broker: tcp://<gateway-or-broker>:1883
  group: <sparkplug group id>
```

Une fois en marche, il apparaît dans Running Apps sous le nom donné par le store. Il a l'icône HotLoop, est limité au tenant qui l'a déployé et n'a pas de bouton LAUNCH. Le chart l'étiquette `embernet.ai/gui-type: none`. `/healthz` et `/status` sont faits pour une sonde et le curl d'un opérateur, pas pour une page dans une iframe.

Le relais et le Gateway partagent un numéro de version. Une version ne démarre pas à moins que les deux charts portent la version du tag. L'unité Quadlet du relais doit aussi suivre `:stable`. Le relais reçoit donc une nouvelle version à chaque version, que son propre code ait changé ou non. Vous avez un seul numéro à demander, et aucun chart de relais qui pointe vers une image de relais que personne n'a poussée.

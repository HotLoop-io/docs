---
title: "Le broker MQTT intégré"
description: "Un broker dans le même processus, pour qu'une petite machine suffise à toute l'installation, avec listeners, comptes et les réglages qui l'activent."
---

:::note[Couvre aussi ce qui arrive]
Cette page couvre aussi quelques éléments plus récents que HotLoop core 4.33.1, la dernière version. Certaines parties peuvent ne pas figurer dans ce que vous avez installé. Les [notes de version](/fr/releases/) disent ce qui a changé.
:::

Une petite installation ne devrait pas avoir besoin d'un second boîtier rien que pour MQTT. HotLoop exécute donc son propre broker MQTT dans le même processus, depuis la 4.11.0. Il est actif par défaut (`HOTLOOP_BROKER_ENABLED`), dans le binaire comme dans le chart Helm. Il écoute sur :1883.

Le Service des charts Helm publie toujours 1883, et 8883 quand TLS est activé. Les ports sont `broker.service.port` et `broker.tls.service.port`, et tous deux pointent vers les ports nommés du conteneur. Votre nœud exécute déjà un broker sur 1883 ? Définissez `broker.port` pour que le pod écoute ailleurs. Il reste joignable sur `<release>-broker:1883`.

Si un autre broker occupe le port, le broker intégré reste inactif et le dit dans le journal. HotLoop démarre quand même. Définissez `HOTLOOP_BROKER_LISTEN_ADDR` sur une adresse libre, ou désactivez-le. Un port que vous avez choisi et qui ne peut pas être lié reste une erreur. Un déploiement qui exécute déjà Mosquitto ou EMQX n'a rien vers quoi pointer ceci. Un second broker à côté d'un broker existant n'est pas une valeur par défaut sûre qu'il faudrait deviner.

## Pourquoi HotLoop exécute lui-même un broker

La publication en périphérie et la gestion de parc se connectent toutes deux vers l'extérieur à un broker MQTT via `BrokerAddress`. La publication en périphérie, c'est le Gateway qui agit comme nœud de périphérie Sparkplug, et la gestion de parc suit les relays enregistrés. Ni l'une ni l'autre n'a jamais exécuté de broker elle-même, ce qui convient quand un déploiement en a déjà un. Ce peut être une instance Mosquitto existante, ou une exécutée à côté de HotLoop pour d'autres raisons. Ce n'est pas acceptable comme seule option. HotLoop existe pour réduire les pièces mobiles dont dépend un atelier. Une seconde infrastructure juste pour le hub Sparkplug d'un Gateway ajoute une pièce mobile par la porte de derrière.

Avec `HOTLOOP_BROKER_ENABLED=true`, le même processus écoute les connexions MQTT sur sa propre adresse. Pointez plutôt la publication en périphérie, la gestion de parc ou le `HOTLOOP_EDGE_PUBLISH_BROKER` d'un relay externe vers `localhost:1883`. Dans le cluster, utilisez l'adresse du Service du Gateway lui-même.

## Choisissez le broker intégré ou un broker dédié

**Utilisez-le** pour un seul Gateway, une poignée de relays et un trafic qu'un broker intégré peut absorber. Il partage un processus avec l'historien, le moteur d'alarmes et l'API HTTP. C'est le cas courant que vise tout ce projet : une usine, un boîtier, une infrastructure minimale.

**Utilisez un broker dédié** quand il vous faut une vraie montée en charge. Cela veut dire plusieurs applications hôtes Sparkplug indépendantes, un fan-out très élevé, un pontage entre sites, du clustering ou une mise à l'échelle horizontale. Cela veut aussi dire les outils d'exploitation d'un broker : métriques détaillées, ACL dynamiques, écosystèmes de plugins. Exécutez Mosquitto, EMQX ou un autre broker dédié. Pointez vers lui l'`EdgePublishConfig` et le `FleetConfig` du Gateway, comme dans tout autre déploiement. Le broker intégré est pour les déploiements qui n'auraient sinon aucun broker.

## Les connexions, et ce que chacune peut toucher

Trois sortes de connexions entrent, et elles ne sont pas égales.

**Les connexions créées dans HotLoop** (Settings, MQTT, ou `/api/broker/logins` dans [L'API HTTP](/fr/iot/api/)) portent des règles : les topics sur lesquels la connexion peut publier et ceux auxquels elle peut s'abonner. `%u` dans une règle est le nom de la connexion elle-même et `%p` le préfixe de discovery. Elles partent d'un profil et vous pouvez les modifier ensuite :

| Profil | Publier | S'abonner | Pour |
|---|---|---|---|
| `shelly` | `%u/#`, `shellies/announce` | `%u/#`, `shellies/command`, `%p/status` | un Shelly Gen2 ou plus récent, connexion nommée d'après le préfixe de son topic MQTT |
| `esphome` | `%u/#`, `%p/+/%u/+/config`, `esphome/discover/%u` | `%u/#`, `%p/status`, `esphome/discover` | un nœud ESPHome, connexion nommée d'après le nœud |
| `tasmota` | `tele/%u/#`, `stat/%u/#`, `tasmota/discovery/+/config`, `tasmota/discovery/+/sensors` | `cmnd/%u/#`, `cmnd/tasmotas/#` | un appareil Tasmota, connexion nommée d'après son topic |
| `zigbee2mqtt` | `%u/#`, `%p/#` | `%u/#`, `%p/status` | un pont Zigbee2MQTT, connexion nommée d'après son topic de base |
| `integration` | rien | `#` | un tableau de bord, un historien, vous avec MQTT Explorer |
| `full` | `#` | `#` | n'importe quoi, toute l'usine |

Nommez la connexion d'un Shelly d'après son préfixe de topic et il s'annonce et rapporte sous son propre nom. Il ne peut pas publier sur `cmnd/boiler/POWER`. Il ne peut pas annoncer un appareil au nom d'un autre. Il ne peut pas s'abonner à `#` et lire l'usine. Le broker vérifie chaque publication, chaque abonnement et chaque message sortant, si bien qu'un joker astucieux ne peut pas étirer une règle. Il vérifie aussi le testament (last will) quand le client se connecte. La bibliothèque du broker publie les testaments sans demander à personne. Une connexion dont le testament pointe vers un endroit où elle ne peut pas publier n'entre donc pas. Sinon, une prise bon marché laisserait un `ON` retenu sur la chaudière et se débrancherait elle-même.

Un changement sur une connexion prend effet au prochain paquet de ce client. Restreignez-la et l'appareil connecté perd ces topics aussitôt. Supprimez-la et le client encore accroché ne peut plus rien faire, ni se reconnecter. Les mots de passe sont des hashes bcrypt dans `broker_logins`, qui figure dans toutes les sauvegardes, et l'API ne répond jamais avec l'un ou l'autre.

Zigbee2MQTT est le cas à part. Un seul pont annonce tous les appareils de sa radio, si bien que son profil publie n'importe où sous le préfixe. C'est le travail du pont, et c'est pourquoi l'écran Discovered montre qui a annoncé quoi.

**`HOTLOOP_BROKER_USERS`** est l'ancienne liste de paires `user:password`. Seul le premier deux-points sépare, si bien qu'un mot de passe peut en contenir un. Chacune peut tout faire, sur tous les topics, exactement comme en 4.16 et 4.17. Personne ne met à jour vers une usine dont le trafic Sparkplug se met soudain à rebondir sur une ACL qu'il n'a jamais écrite. Cela fait aussi de chacune de ces connexions une clé de toute l'usine. Passez vos appareils à des connexions créées dans HotLoop. Gardez celles de l'environnement pour ce qui a besoin de tout : le parc, un relay, l'éditeur edge. HotLoop les vérifie en temps constant et refuse un nom d'utilisateur accompagné d'un mauvais mot de passe.

**Anonyme** laisse quiconque atteint le port tout faire. Son réglage est `HOTLOOP_BROKER_ALLOW_ANONYMOUS`, par défaut `false`. Vous l'activez par déploiement, pour un LAN de confiance ou un banc d'essai. HotLoop ne décide jamais de lui-même que c'est acceptable, et l'écran Discovered l'indique en rouge tant qu'il est actif. Cela n'assouplit rien pour un client qui envoie un nom d'utilisateur : un mauvais mot de passe reste un mauvais mot de passe.

Un broker sans `HOTLOOP_BROKER_USERS` et avec l'anonyme désactivé démarre sans problème. Tant que personne ne crée de connexion dans HotLoop, la seule chose qui puisse se connecter est HotLoop.

Les autres brokers appliquent leurs propres ACL, la même frontière que trace [la gestion de parc](/fr/gateway/fleet/). Sur Mosquitto ou EMQX, [la découverte MQTT](/fr/iot/mqtt-discovery/) fournit une ACL pour la connexion de HotLoop lui-même.

## Découvrez les appareils sur le broker, avec la connexion propre à HotLoop

Avec le broker actif, HotLoop y écoute les appareils qui s'annoncent (voir [la découverte MQTT](/fr/iot/mqtt-discovery/)). Le broker note quelle connexion et quel client ont publié chaque configuration de discovery, et l'écran Discovered l'affiche. Un appareil accepté depuis une connexion et annoncé par une autre est retenu pour un humain. Le journal porte un avertissement : "Kitchen re-announced by login garage-node; it was accepted from kitchen-node". Soit quelqu'un a déplacé l'appareil vers une nouvelle connexion, soit une connexion se fait passer pour un appareil qu'elle n'est pas. Une personne tranche.

Le client propre de HotLoop sur ce broker est l'écouteur de discovery et les pilotes des appareils découverts. Il se connecte avec une connexion que le broker crée à chaque démarrage et ne garde qu'en mémoire. Il peut tout faire. Il n'y a rien à configurer pour lui, rien sur disque et rien dans une sauvegarde. C'est une connexion différente après chaque redémarrage.

## Chiffrez les connexions du broker avec TLS

Un listener TCP en clair (`HOTLOOP_BROKER_LISTEN_ADDR`, par défaut `:1883`) est toujours disponible dès que le broker est activé. Définissez `HOTLOOP_BROKER_TLS_ENABLED=true` pour ajouter un second listener, indépendant. Pointez `HOTLOOP_BROKER_TLS_CERT_FILE` et `HOTLOOP_BROKER_TLS_KEY_FILE` vers son certificat et sa clé. Le listener est `HOTLOOP_BROKER_TLS_LISTEN_ADDR`, par défaut `:8883`. Les deux listeners fonctionnent en même temps quand TLS est activé, et rien ne ferme celui en clair. Pour n'autoriser que TLS, imposez-le au niveau réseau, avec une NetworkPolicy ou une règle de pare-feu. Le chart laisse de la même façon l'exposition réseau plus large à `networkPolicy.ingress`.

Un broker qui n'accepte les identifiants qu'en clair pose le même problème qu'un canal SMTP qui en fait autant. Le problème est ici plus direct, parce que ce processus est celui qui demande le mot de passe. Le listener TLS est un second socket, séparé. Mosquitto, EMQX et la plupart des brokers MQTT utilisent la même forme pour un port en clair à côté d'un port TLS. Cela convient à MQTT, qui n'a pas de mise à niveau en bande largement implémentée.

HotLoop ne génère aucun certificat de lui-même, autosigné ou autre, parce que rien en aval ne ferait confiance à un certificat inventé. Vous fournissez un vrai certificat, issu d'une CA interne, de `cert-manager` ou de toute autre source.

## Éteignez et rallumez le broker sans redémarrage

Un administrateur éteint ou rallume le broker dans Settings, Built-in services. Le `save_settings` de MCP fait de même avec `ui.brokerEnabled`, true ou false. Éteint, il ferme le port MQTT et déconnecte tous les clients. Les appareils passés par le broker se lisent bad, en indiquant que leur broker ne tourne pas ici. Allumé, il rouvre le port avec une nouvelle connexion interne. Discovery écoute à nouveau et ces appareils se reconnectent, sans redémarrage. Les connexions créées dans HotLoop sont conservées. Le choix est gardé dans la base de données et l'emporte sur `HOTLOOP_BROKER_ENABLED`. Il survit à un redémarrage et à une mise à niveau. La variable n'est que la valeur par défaut d'une installation qui n'a jamais choisi. L'entrée indique si le broker tourne. Quand il est activé mais ne tourne pas, elle dit pourquoi, par exemple qu'un autre broker du boîtier occupe son port. Chaque changement figure dans le journal système avec son auteur.

## Les réglages qui contrôlent le broker

| Variable | Par défaut | <span class="sr-only">Détails</span> |
|---|---|---|
| `HOTLOOP_BROKER_ENABLED` | `true` | Activé dans le binaire et le chart ; `false` désactive le broker. Un choix fait dans Réglages l'emporte |
| `HOTLOOP_BROKER_LISTEN_ADDR` | `:1883` | Le listener TCP en clair |
| `HOTLOOP_BROKER_TLS_ENABLED` | `false` | Ajoute un second listener TLS indépendant |
| `HOTLOOP_BROKER_TLS_LISTEN_ADDR` | `:8883` | Utilisé seulement quand TLS est activé |
| `HOTLOOP_BROKER_TLS_CERT_FILE` / `_KEY_FILE` | n/a | Obligatoires quand TLS est activé |
| `HOTLOOP_BROKER_ALLOW_ANONYMOUS` | `false` | Choix par déploiement ; ne l'activez jamais par défaut |
| `HOTLOOP_BROKER_USERS` | aucun | `user:password,user2:password2`. Chacun peut tout faire ; voir plus haut. Les connexions avec règles se créent dans HotLoop |
| `HOTLOOP_BROKER_DISCOVERY` | `true` | Écoute les appareils qui s'annoncent ; voir [la découverte MQTT](/fr/iot/mqtt-discovery/) |
| `HOTLOOP_BROKER_DISCOVERY_PREFIX` | `homeassistant` | Le préfixe de topic sous lequel arrivent les annonces |

## Ce contre quoi il a tourné

HotLoop a été exécuté sur du vrai matériel et de vrais serveurs, et sur du matériel réel le 2026-11-17.

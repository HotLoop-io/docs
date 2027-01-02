---
title: "Passerelle PLC, historiens PLC et MQTT"
description: "Gardez chaque mesure avec un historien d'automate et MQTT dans un boîtier, plus la gestion d'alarmes ISA-18.2 et une passerelle à vingt et un pilotes natifs."
sidebar:
  label: "Vue d'ensemble"
---

:::note[{{hotloop}} est disponible]
Quatre produits sortent d'un même tag : [IoT](/fr/iot/overview/), [Edge](/fr/edge/overview/), le Gateway et le [Relay](/fr/relay/overview/), chacun avec sa propre image et son propre chart. Les quatre sont construits pour amd64 et arm64 en {{hotloop}}. Les trois petits le sont aussi pour arm/v7. Le Gateway garde `ghcr.io/hotloop-io/hotloop:{{hotloop}}` et le chart `hotloop` de `https://hotloop.io/hotloop`, et les deux se téléchargent sans connexion. [Installez le Gateway](/fr/gateway/install/).

La mise à niveau garde vos données, et la voie dépend de votre point de départ. Depuis la 4.18.11, c'est un `helm upgrade`, et les agents peuvent écrire ensuite : lisez donc les deux changements. Depuis la 4.17.0, c'est un simple `helm upgrade`. Évitez `--reuse-values`, car quelques valeurs par défaut ont bougé. Depuis la 4.16.0 ou la 4.3.1, vous passez d'abord par la 4.17.0. [Lisez d'abord la page de mise à niveau](/fr/gateway/upgrading/) et vous saurez ici ce qu'un déploiement bloqué vous apprendrait autrement.
:::

Un historien, un serveur d'alarmes, un moteur de règles et un tas de colle, ce sont quatre systèmes à quatre rythmes, et vous passez vos nuits à chercher lequel s'est arrêté. HotLoop Gateway les remplace par un seul chart. Il interroge automates et serveurs dans leurs propres protocoles et garde chaque mesure avec sa qualité dans un historien. Il lève des alarmes ISA-18.2 qui préviennent un téléphone, exécute des automatisations sur l'ensemble et confie toute l'usine aux agents par MCP. Un site fait tourner le Gateway et sa base de données, et rien d'autre.

Le Gateway peut aussi commander des équipements, donc chaque valeur destinée à un appareil passe par [une seule porte d'écriture](/fr/gateway/write-gate/). Chaque tag est en lecture seule tant que personne ne l'arme. Une valeur hors de sa plage est refusée au lieu d'être tronquée. Chaque tentative est auditée avant de toucher le fil, refus compris.

Il est écrit en Go de zéro, en un seul binaire statique sur une base distroless, sans sidecar ni interpréteur. Il tourne sous un utilisateur non root, toutes les capacités retirées, sur un système de fichiers racine en lecture seule.

## Gardez l'historique de l'automate près de la machine avec un logiciel d'historien industriel

L'historique a sa place près de l'automate : le logiciel d'historien industriel du Gateway stocke chaque mesure avec sa qualité. Il ne vous faut ni clé de licence ni serveur séparé, et l'indicateur de qualité vous dit quelles valeurs croire. [Installez HotLoop gratuitement et commencez à enregistrer](/fr/iot/install/).

## Enregistrez chaque sujet MQTT et chaque événement d'alarme dans le même boîtier

L'historien MQTT stocke chaque sujet. La gestion d'alarmes ISA-18.2 garde chaque événement dans le journal, si bien que la gestion d'alarmes ne vit plus dans un tableur. Le logiciel industriel de gestion d'alarmes qui tient ce journal fait partie du même boîtier. [Téléchargez HotLoop](/fr/iot/install/) et commencez à enregistrer.

## Commencez par la page qui correspond à votre métier

Ces pages valent pour {{hotloop}} et pour chaque version jusqu'à la 4.16.0 :

- [Installation](/fr/gateway/install/) couvre Helm depuis le chart publié ou Podman Quadlet sur un boîtier. Elle couvre aussi la clé à sauvegarder et les quelques valeurs à régler avant qu'une vraie usine le voie.
- [Mise à niveau](/fr/gateway/upgrading/) est la procédure qui garde vos données depuis la 4.17.0, la 4.16.0 ou la 4.3.1. Elle liste chaque changement d'API sur lequel un script butera.
- [La porte d'écriture](/fr/gateway/write-gate/) liste chaque contrôle entre une requête et une machine, dans l'ordre où le code les exécute, et ce que répond chaque refus.
- [Pilotes natifs](/fr/iot/protocols/) liste les vingt et un, et les huit autres protocoles qui arrivent par le mode passerelle.
- [Automatisations](/fr/iot/automations/) couvre déclencheurs, conditions et actions. Elle explique aussi pourquoi une règle est compilée à l'enregistrement et non quand elle se déclenche à 3 h du matin.
- [Accès pour les agents](/fr/iot/mcp/) : la Gateway comme serveur et client MCP, et comment une seule Gateway lit tous les sites.

Nouveautés de la 4.19.4, absentes de la 4.18.11 :

- Les agents écrivent par la même porte que l'écran (MCP est actif dans chaque produit, et le point d'accès a toujours un jeton).
- Une valeur écrite dans un tag mis à l'échelle arrive dans le registre comme vous l'aviez voulu.
- Un runtime CODESYS se lit par les noms de sa Symbol Configuration.
- Un flux d'événements Kafka rejoint les cibles de l'historien.
- OPC UA PubSub sur UADP s'abonne et publie, et `hostNetwork` est un réglage du chart.

La 4.19.5 est sa construction multi-architecture. La 4.19.8 ajoute une correction du Logbook et des sélecteurs de tags qui cherchent dans toute l'usine. [Les notes de version](/fr/releases/hotloop-4-19-4/) disent ce que chacune vous apporte, et ce qu'elle coûte.

Nouveautés de la 4.18.11, absentes de la 4.18.10 : la base de données est PostgreSQL 17, avec une mise à niveau qui s'exécute seule. SNMP et BACnet/IP arrivent par un seul flux d'intégrations. Vous avez aussi la connexion en mode kiosque avec verrouillage, l'escalade des alarmes et une interface qui s'installe sur un téléphone. [Les notes de version](/fr/releases/hotloop-4-18-11/) disent ce que chacune vous apporte, et ce qu'elle coûte.

Nouveautés de la 4.18.10, absentes de la 4.17.0 : la gamme à quatre produits et le choix de la base de données. Vous avez aussi MQTT, la découverte réseau, les cibles de l'historien et des boîtiers qui se mettent à jour seuls. [Les notes de version](/fr/releases/hotloop-4-18-10/) disent ce que chacune vous apporte.

Nouveautés de 4.17.0 par rapport à 4.16.0 :

- [Recettes](/fr/iot/recipes/), [Scripts](/fr/iot/scripts/), [Blueprints](/fr/iot/blueprints/), [Assistants](/fr/iot/helpers/), [Journal d'activité](/fr/iot/logbook/) et [UniFi Network](/fr/iot/unifi/). [Les notes de version](/fr/releases/hotloop-4-17-0/) disent ce que chacun vous apporte.

## Chaque mesure, alarme et entité garde son sens

**Historien.** Le Gateway utilise TimescaleDB par défaut (sur PostgreSQL 17 depuis la 4.18.11), et PostgreSQL simple ou un fichier SQLite conviennent aussi, car [la base de données est un réglage](/fr/releases/hotloop-4-18-10/). La table d'historique est une hypertable quand l'extension est là et partitionnée nativement par plage quand elle n'y est pas : PostgreSQL simple fonctionne au lieu d'échouer. Réglez une bande morte par tag. Un capteur qui vacille sur son dernier bit écrirait sinon une ligne à chaque scrutation, et mille tags lus chaque seconde font environ 86 millions de lignes par jour.

**Alarmes.** Le Gateway suit ISA-18.2, y compris l'état que la plupart des systèmes maison oublient : `rtn-unack`, une alarme qui s'est effacée toute seule avant que personne la voie. Acquittée et revenue à la normale sont deux axes distincts. Le déclenchement passager de 03:00 est toujours dans la liste quand l'équipe du matin arrive, au lieu de disparaître sans être vu. Les bandes mortes asymétriques et les temporisations d'activation et de désactivation évitent qu'une valeur limite fasse vibrer la liste jusqu'à en faire un bruit que personne ne lit. La mise en attente plafonne à 24 heures, car une mise en attente sans fin est une suppression que personne n'a consignée.

**Qualité.** Chaque mesure porte bonne, incertaine ou mauvaise, et mauvaise veut dire que la valeur est inconnue, jamais zéro. Les alarmes gardent leur état sur une mesure mauvaise au lieu de l'évaluer, donc un instrument mort se voit comme un instrument mort et non comme une perturbation du procédé. Les tendances et les rapports n'agrègent que les bonnes mesures et comptent ce qu'ils ont écarté. Une période sans aucune bonne mesure n'a aucune valeur. Zéro est une mesure (une vanne fermée, un débit nul), et personne n'a pris celle-ci.

**Entités.** Vous travaillez avec la pompe d'alimentation, pas avec le registre 40001. Chaque tag reçoit une entité sans effort. Un moteur, une vanne ou une boucle PID est une entité construite à partir des tags qui la composent vraiment, et tout est rattaché à une seule arborescence d'usine ISA-95. Règles, écrans et agents se lisent comme l'usine et non comme une table de registres. Un moteur tourne quand son contact de marche le dit, jamais parce que nous lui avons dit de démarrer.

**Notifications.** Le Gateway notifie par ntfy, Gotify, Discord, webhook et e-mail. Appuyez sur Acquitter sur votre téléphone et l'alarme est acquittée dans le Gateway, par un lien signé, qui expire et ne sert qu'une fois. Le bot Discord a été testé contre un substitut qui applique le protocole documenté de Discord.

## Conduisez l'usine avec des écrans qui disent la vérité

**Board** est l'écran qu'on laisse sur un mur. Les tags épinglés sont des jauges dont les limites d'alarme sont dessinées là où elles tombent vraiment sur l'arc, avec la dernière minute d'historique dessous. La disposition est stockée avec l'usine et non dans un navigateur, si bien que le PC de panneau en atelier et le portable du bureau montrent le même tableau.

**Entités** est l'usine telle qu'on en parle, chaque chose à sa place dans l'arborescence. La qualité est dessinée avant la valeur. Une mesure mauvaise montre sa dernière bonne valeur en gris hachuré, si bien que rien de ce que vous ne pouvez pas croire n'a l'air de ce que vous pouvez croire. Un opérateur qui se fie à un chiffre périmé, c'est ainsi qu'un réservoir déborde. **Usine** est l'éditeur d'arborescence.

**Vue d'ensemble, Appareils, Tags, Tendances, Alarmes, Automatisations et Protocoles** sont les écrans de travail. 4.17.0 en ajoute quatre : **Journal de bord** est la chronologie, **Scripts** exécute des séquences nommées avec un formulaire pour leurs champs, **Recettes de consignes** applique un jeu de consignes et montre exactement ce qui est parti (une valeur qui n'a pas été relue s'affiche en orange, jamais en vert), et **Blueprints de règles** transforme une règle à trous en vraie règle, avec **Vérifier d'abord** qui montre ce qu'elle ferait avant qu'elle existe. Depuis 4.18.10, **Appareils** liste aussi ce que la découverte a trouvé, en lecture seule jusqu'à ce qu'un administrateur l'accepte. **Sites** lit sur plusieurs usines, et un site qui ne répond pas est affiché comme injoignable, avec la raison, et laissé hors de la synthèse. Compter une usine injoignable comme zéro alarme, c'est ainsi qu'un siège décide que tout va bien la pire nuit de l'année.

**Réglages** montre avec quoi le Gateway tourne réellement : chaque réglage, sa valeur effective et si elle vient de la base de données, d'une variable d'environnement ou de la valeur par défaut. Quand il fait quelque chose d'inattendu, c'est ici que vous trouvez pourquoi. Les interrupteurs de sécurité y sont en lecture seule, parce que le contrôle maître qui dit si ce processus peut commander des équipements se trouve hors de la session de navigateur qui émet les écritures.

## Commencez petit et montez jusqu'au Gateway sans rien refaire

HotLoop est une seule base de code livrée en quatre produits, tous publiés ensemble depuis un même tag : IoT, Edge, le Gateway et le Relay. Le Gateway est le haut de gamme. Il a tout d'IoT et d'Edge, plus la gestion de parc, la consolidation multisite et les rapports planifiés. Les fonctions séparent les produits, mais jamais les protocoles. Chaque produit parle tous les protocoles que nous avons, donc personne n'achète un palier au-dessus pour lire l'automate de son établi. Installez le Gateway et un seul chart remplace l'historien, le serveur d'alarmes, le moteur de règles et la colle. [La gamme](/fr/products/) dit ce que porte chacun.

Les quatre sont installables aujourd'hui, tous en {{hotloop}}. Le Relay a sa propre image et son propre chart, environ 20 Mo contre 70 pour le Gateway, sans base de données ni interface. La Gestion de parc du Gateway suit et commande chaque Relay enregistré par l'API et MCP (`/api/fleet`).

Vous l'utilisez dans une usine ? [Utiliser HotLoop en entreprise](/fr/business/) couvre les licences et la façon de nous joindre.

## Voyez ce qu'a apporté chaque version

Chaque version a ses propres notes, et les notes rassemblent le détail au même endroit.

- [4.25.0](/fr/releases/hotloop-4-25-0/) : un projet Ignition Perspective arrive sous forme de Glass qui conduit la ligne, des niveaux de sécurité décident qui peut faire écrire quel équipement, le serveur OPC UA accepte les écritures via Safe writes, une sauvegarde se restaure sur un Gateway en marche et les clés d'OPC UA PubSub tournent toutes seules. Cette construction est en amd64 uniquement, et la 4.25.1 est la petite montée qui construit les images arm.
- [4.24.6](/fr/releases/hotloop-4-24-6/) : chaque fonction a un seul nom dans le menu, les écrans et l'aide, dans les quatorze langues. Cette version est pour amd64 seulement, et 4.24.7 est la petite mise à jour qui compile les images arm.
- [4.24.0](/fr/releases/hotloop-4-24-0/) : les écrans sont des P&ID, avec des cuves, des pompes et des vannes reliées par des tuyaux qui tracent eux-mêmes leur chemin en angles droits, transportent un fluide et se retracent quand un symbole bouge ; les alarmes propres à un automate CODESYS apparaissent dans la liste des alarmes et un acquittement retourne à l'automate ; une exécution de script se termine toujours, et le volume de données d'une machine se lit toujours. Cette version est amd64 seulement, et la suivante est le petit correctif qui construit les images arm.
- [4.23.6](/fr/releases/hotloop-4-23-6/) : UniFi Protect, Access et les prises de PDU, un appareil Shelly, la sécurité et les métadonnées d'OPC UA PubSub, un appareil Modbus muet qui lit mauvais sur chaque point, et les fonctions terminées activées dès le premier démarrage, avec les canaux d'alarme et le publieur edge qui attendent une destination sous Paramètres. Elle porte aussi les changements de 4.23.4 et 4.23.5, parce qu'aucune des deux n'a été publiée. Cette version est amd64 seulement, et la suivante est le petit correctif qui construit les images arm.
- [4.23.3](/fr/releases/hotloop-4-23-3/) : n'importe quel symbole de n'importe quel écran peut être affiché et coloré par une règle sur un tag, et un écran WebVisu garde ses masquages et ses couleurs d'alarme quand il arrive. Cette version est amd64 seulement.
- [4.23.2](/fr/releases/hotloop-4-23-2/) : une visualisation CODESYS s'importe comme un écran, la machine remonte sa propre santé au tableau de bord EmberNET derrière un identifiant qui peut lire et rien d'autre, et un compteur d'énergie peut porter une charge de puissance. Cette version est amd64 seulement, et la suivante est le petit correctif qui construit les images arm.
- [4.23.1](/fr/releases/hotloop-4-23-1/) : stations météo et compteurs d'énergie, l'interface web en treize langues de plus, des tableaux de bord qui s'exportent vers un fichier et s'importent dans une autre installation, et les premières commandes vers une console UniFi. 4.23.0 a été taguée et jamais publiée, donc cette version porte ce que ses notes listent. Cette compilation est amd64 uniquement.
- [4.22.1](/fr/releases/hotloop-4-22-1/) : la compilation multi-architecture de 4.22.0, sans changement du produit.
- [4.22.0](/fr/releases/hotloop-4-22-0/) : une page de panneau remplit son écran de bord à bord, à toute taille, l'écran Alarmes importe un fichier Export Alarms de CODESYS, et les appareils OPC UA PubSub sur une même adresse et un même port partagent un socket. Cette compilation est amd64 uniquement, et 4.22.1 est le petit incrément qui construit les images arm.
- [4.21.1](/fr/releases/hotloop-4-21-1/) : la compilation multi-architecture de 4.21.0, sans changement du produit.
- [4.21.0](/fr/releases/hotloop-4-21-0/) : un client peut se connecter au serveur OPC UA avec un certificat X.509 qu'un administrateur a rattaché à un utilisateur (désactivé jusqu'à `HOTLOOP_OPCUA_SERVER_ALLOW_X509=true`), les mots de passe OPC UA de 65 à 72 octets fonctionnent, et les politiques de sécurité obsolètes `Basic128Rsa15` et `Basic256` sont désactivées par défaut, y compris lors des mises à niveau (`HOTLOOP_OPCUA_SERVER_ALLOW_DEPRECATED_POLICIES=true` les rétablit pour un ancien client). L'import d'alarmes CODESYS lit une alarme Outside range comme un lo et un hi. Une migration, 0027, qui ne fait qu'ajouter une table.
- [4.20.2](/fr/releases/hotloop-4-20-2/) : un appareil EtherNet/IP avec deux tags ou plus dans un lot ne fait plus paniquer sa scrutation, et `version` affiche la version sans configuration. La première version du cœur sous l'EmberNET Source License 1.0.
- [4.20.1](/fr/releases/hotloop-4-20-1/) : la compilation multi-architecture de 4.20.0, sans changement du produit.
- [4.20.0](/fr/releases/hotloop-4-20-0/) : la nouvelle interface web est la page à `/` et l'ancienne disparaît, avec les mêmes écrans et commandes, les couleurs de HotLoop, les écrans regroupés en Exploiter, Usine, Construire et Système, et une barre de cinq sur téléphone. MCP peut changer tout ce qu'il peut lire : 128 outils, soixante-quatre qui modifient la configuration et trente-sept pour les fonctions propres à l'administrateur, chacun étant une route de l'API exécutée par son propre gestionnaire avec l'autorisation de cette route, un motif obligatoire et l'agent dans la ligne d'audit, derrière `allowMcpWrites`. Cette compilation est amd64 uniquement, et la version suivante construit les images arm.
- [4.19.11](/fr/releases/hotloop-4-19-11/) : les cartes de tableau de bord de consigne et de page de symboles, une écriture vers un tag CODESYS ou OPC UA relue depuis l'automate, un appareil CODESYS lu une fois par seconde, des alarmes importées depuis un projet CODESYS, les écrans UniFi qui tracent une courbe avant le chiffre à côté, et une destination Kafka ou Redpanda qui dit pourquoi un broker refuse les écritures. Cette compilation est amd64 uniquement, et la version suivante est le petit incrément qui construit les images arm.
- [4.19.10](/fr/releases/hotloop-4-19-10/) : la compilation multi-architecture de 4.19.8, sans changement du produit. Il n'y a pas de 4.19.9.
- [4.19.8](/fr/releases/hotloop-4-19-8/) : le bouton Entrées plus anciennes du Journal de bord garde sa page, et chaque sélecteur de tag cherche dans toute l'usine. Elle porte aussi les changements de 4.19.6 et 4.19.7, car aucune n'a été publiée.
- [4.19.5](/fr/releases/hotloop-4-19-5/) : la compilation multi-architecture de 4.19.4, sans rien d'autre.
- [4.19.4](/fr/releases/hotloop-4-19-4/) : écritures des agents et un jeton sur chaque point d'accès MCP, écritures mises à l'échelle qui tombent juste, CODESYS par nom de symbole, un flux d'événements Kafka, OPC UA PubSub sur UADP et `hostNetwork`. Il n'y a pas de 4.19.0 à 4.19.3, et les notes disent pourquoi.
- [4.18.11](/fr/releases/hotloop-4-18-11/) : PostgreSQL 17 avec une mise à niveau qui s'exécute seule (lisez celle-ci avant de mettre à niveau une usine en marche), SNMP et BACnet/IP par un seul flux d'intégrations, connexion kiosque avec verrouillage, escalade des alarmes et une interface qui s'installe sur un téléphone.
- [4.18.10](/fr/releases/hotloop-4-18-10/) : la gamme de quatre produits, un choix de base de données, MQTT et la découverte du réseau, des destinations d'historien et des boîtiers qui se mettent à jour seuls. Il n'y a pas de 4.18.0 à 4.18.9, et les notes disent pourquoi.
- [4.17.0](/fr/releases/hotloop-4-17-0/) : recettes, scripts, blueprints, assistants, le journal de bord et UniFi Network, en lecture seule.

## Utilisez le Gateway gratuitement sous la HotLoop Source License

HotLoop Gateway est sous la HotLoop Source License Agreement 1.0, comme tous les produits HotLoop. Sous le HotLoop Source License Agreement 1.0, il est gratuit à l'usage et à code source disponible. Chaque version passe sous AGPL-3.0 ou ultérieure quatre ans après sa publication. L'usage domestique est gratuit, tout comme celui des écoles, des organisations à but non lucratif et des administrations pour leur propre activité. Il n'y a aucune clé de licence et rien ne se débloque à l'exécution. [La page Licence](/fr/license/) donne le texte, et [Utiliser HotLoop en entreprise](/fr/business/) couvre les deux façons de l'exploiter au travail.

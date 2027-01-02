---
title: "HotLoop Relay : comble les coupures"
description: "Interrogez vos machines depuis un petit boîtier, transmettez chaque mesure en Sparkplug B et mettez en file sur disque si le lien tombe, sans base de données."
sidebar:
  label: "Vue d'ensemble"
---

Une liaison montante qui tombe à 3 h du matin ne devrait jamais laisser un trou dans votre historique. HotLoop Relay est le nœud sans interface qui le comble. Il se place sur un boîtier bon marché ou un petit PC industriel à côté des machines. Il les interroge avec les pilotes propres du Gateway. Puis il transmet chaque mesure en Sparkplug B à un Gateway qui a une vraie base de données. Quand la liaison tombe, le Relay met en file sur disque et rejoue au retour du lien. L'historien en amont récupère la coupure, tant qu'elle tient dans la file. La file est plafonnée à 64 MiB par défaut. Un Relay ne lie aucune base de données, aucun serveur web, aucun moteur d'automatisation et aucun registre d'entités. Un test vérifie les dépendances du binaire.

La version actuelle est {{hotloop}}. L'image est `ghcr.io/hotloop-io/hotloop-relay:{{hotloop}}`, construite pour amd64, arm64 et arm/v7, d'environ 20 Mo et tirée sans connexion. Un Relay finit souvent sur un boîtier ARM 32 bits bon marché ou une installation Debian 32 bits. Le chart est `hotloop-relay` depuis `https://hotloop.io/hotloop`. La 4.16.0 est la première version à le publier, et arm/v7 est arrivé avec la 4.18.10.

Le Relay partage son numéro de version avec le Gateway. Une version refuse de sortir si les deux charts ne portent pas la version du tag. L'unité Quadlet doit aussi suivre `:stable`. Le Relay reçoit donc une nouvelle version à chaque publication, que son code ait changé ou non. Vous ne posez la question que pour un seul numéro de version, et un chart de Relay ne peut jamais pointer vers une image que personne n'a poussée. [Installez HotLoop Relay](/fr/relay/install/).

Vous mettez à niveau un Relay ? [Mise à niveau depuis la 4.18.10](/fr/gateway/upgrading/#quadlet-et-le-relay) a la partie du Relay.

## Un Relay ne lie que ce qu'il lui faut pour interroger et transmettre

Le Relay est son propre binaire, et ce n'est pas un Gateway plus petit dont on a coupé les options. Il ne lie jamais la base de données, l'interface web et son authentification, le moteur d'automatisation, le registre d'entités ni MCP. Chaque build est vérifié, si bien qu'aucun de ces paquets ne se glisse par un paquet partagé. Aucun mode Relay ne se cache dans le Gateway. Un mode est un interrupteur, et une mauvaise variable d'environnement sur un boîtier sans surveillance peut le basculer. Un paquet qui n'a jamais été lié ne peut pas être activé.

Les écritures, les écrans et les réponses d'agents ont besoin d'une personne connectée à qui rattacher l'action. Un Relay n'a pas d'utilisateurs, donc il lit et transmet, et c'est tout son travail.

La configuration vient d'un seul fichier JSON sur le boîtier, qui contient les appareils et les tags. Le Gateway peut aussi pousser un fichier d'appareils par la connexion au broker que le Relay ouvre déjà vers l'extérieur. Cet envoi s'applique en direct. Le Relay n'écoute jamais une nouvelle configuration venant du réseau.

## Interrogez, transmettez et survivez depuis un petit boîtier

- **Interroge** avec le moteur propre du Gateway. Ce sont les mêmes workers et la même reconnexion avec temporisation. Ce sont aussi les vingt et un pilotes du Gateway, d'OPC UA et Modbus à BACnet/IP, CODESYS, SNMP et la famille UniFi. Depuis la 4.18.10, il écoute aussi les brokers MQTT que vous nommez dans le fichier d'appareils. Il lit ce qui s'y annonce (ESPHome, Zigbee2MQTT, Tasmota, Shelly). Rien de ce qu'il découvre ne peut être armé, car un Relay n'a aucun chemin d'écriture. Depuis la 4.17.0, il interroge aussi une console UniFi, en lecture seule. Il lit les tags que son fichier d'appareils déclare et seulement les comptes de clients par réseau, sans surveillance OT. Un bogue de pilote corrigé dans le Gateway est corrigé ici.
- **Transmet** comme nœud de bord Sparkplug B. Les naissances, les numéros de séquence et les morts suivent la spécification, si bien qu'une reconnexion annonce le nœud exactement une fois.
- **Survit à la chute de la liaison.** Les mesures sont mises en file dans un seul fichier sur disque. Quand le broker revient, la file se vide avant qu'aucune mesure en direct parte, de la plus ancienne à la plus récente. Chaque mesure rejouée porte `is_historical`, donc l'hôte en amont ne prend jamais un rejeu pour la valeur actuelle du tag. La livraison est au moins une fois, donc ce qui la consomme tolère un doublon après un plantage en plein rejeu.
- **Dimensionne sa file selon votre coupure.** Le plafond par défaut est 64 MiB, soit environ 248 000 mesures, c'est-à-dire environ deux minutes à 2 000 mesures par seconde. Dimensionnez-la avec votre propre débit. Une mesure prend environ 240 octets avec des noms de tag courts, mesuré sur la même file dans Edge 4.21.1. Au-delà du plafond, les mesures les plus anciennes sont abandonnées et comptées. Mettez `0` pour aucun plafond, et une coupure assez longue remplit le volume. [Installation](/fr/relay/install/) explique comment le régler.
- **Répond à deux points d'accès en lecture seule** sur le port 8081, si bien que la supervision voit le boîtier sans connexion. `/healthz` dit que le processus est en marche. `/status` donne le nombre d'appareils par état de connexion, le nombre de tags, la profondeur de la file et les protocoles compilés. Il donne aussi la connexion au broker, la version, le digest de l'image et le mode de mise à jour. Il dit quel fichier d'appareils tourne et lequel a été refusé. Ils ne renvoient aucune valeur de tag, aucune adresse et aucune configuration. Tous deux sont sans authentification. Il n'y a pas de base d'utilisateurs où accrocher une connexion, et un jeton partagé n'ajoute aucune vraie protection. Gardez-les derrière le même périmètre que le boîtier.
- **Prend les ordres d'un Gateway.** Enregistrez un Relay dans la gestion de flotte du Gateway, par l'API ou MCP. Le Gateway le suit par ses naissances et ses morts. Il peut envoyer une renaissance, un redémarrage, un nouveau fichier d'appareils, ou l'approbation d'une mise à jour qu'il retient. Un fichier d'appareils poussé s'applique en direct, sans redémarrage. Un redémarrage est une commande à part. Il coupe la session broker du Relay et chaque session d'appareil qu'il tient. Un boîtier qui tourne pendant des mois ne devrait pas subir cela pour un changement de configuration.

## Qui peut lui donner des ordres

Le Gateway vérifie les permissions à son API, où `fleet.rebirth` couvre une renaissance. `fleet.restart`, `fleet.update` et `fleet.config` couvrent un redémarrage, une approbation de mise à jour et une poussée, et tous sont réservés à l'admin. Les commandes voyagent ensuite par le broker. Quiconque peut publier sur le topic NCMD Sparkplug du Relay peut faire exactement ce que fait le Gateway. Il en va de même pour quiconque peut publier sur `hotloop/edge-relay-config/#`.

Verrouillez donc le broker. Son ACL ne laisse publier NCMD et le sujet de configuration qu'aux identifiants propres du Gateway. Mettez TLS sur le broker avant de pousser un fichier d'appareils qui contient des mots de passe. Un envoi est publié en mode retenu, donc quiconque peut s'abonner à ce sujet peut lire chaque identifiant du fichier.

## Éprouvé avec de vrais brokers et de vrais appareils

Le Relay a été exécuté de bout en bout contre un vrai broker Mosquitto. Une mesure a traversé tout le binaire et est arrivée chez un abonné MQTT simple sous la forme d'un NDATA Sparkplug B à la valeur correcte. Les commandes de parc et l'envoi de configuration ont été exécutés contre un vrai broker, y compris un envoi retenu avant même le démarrage du Relay.

L'application en direct a été exécutée contre de vrais appareils Modbus TCP et OPC UA. Un seul envoi ajoute un appareil, en retire un, en modifie un autre et en laisse un quatrième tranquille. L'appareil qui n'a pas changé ne voit aucun NDEATH ni session perdue. Un changement appliqué pendant que le broker est coupé vide toute la file ensuite, même quand les mesures s'accumulent.

Les mises à jour ont aussi été exécutées. Cela couvre le retour arrière de l'unité Quadlet et la retenue facultative. Une vraie mise à jour a été retenue pendant que le Relay tournait sans y toucher, puis acceptée sur approbation. Sur Podman 4.9, l'unité règle `--sdnotify=healthy` elle-même, si bien qu'une mise à jour morte ne se signale jamais comme un succès.

Ce binaire a tourné en bare metal (2026-11-17). Ses pilotes OPC UA, Modbus, EtherNet/IP et S7comm sont le même code que celui du Gateway.

[Installez HotLoop Relay](/fr/relay/install/) à côté de vos machines, et votre prochaine coupure de liaison laisse un enregistrement comblé, pas un trou. Vous l'exploitez dans une usine ? [Utiliser HotLoop en entreprise](/fr/business/) couvre les licences et la façon de nous joindre.

## Utilisez le Relay gratuitement sous la HotLoop Source License

Le Relay est sous le HotLoop Source License Agreement 1.0, comme tout produit HotLoop. Sous le HotLoop Source License Agreement 1.0, il est gratuit à l'usage et à code source disponible. Chaque version passe sous AGPL-3.0 ou ultérieure quatre ans après sa publication. L'usage domestique est gratuit, tout comme celui des écoles, des organisations à but non lucratif et des administrations pour leur propre activité. [La page de licence](/fr/license/) contient le texte.

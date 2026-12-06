---
title: "IHM de périphérie : HotLoop Edge"
description: "IHM de périphérie avec HotLoop Glass à la machine : IoT, serveur OPC UA, publication Sparkplug B et stockage et retransmission sans liaison."
sidebar:
  label: "Vue d'ensemble"
---

:::note[Edge est disponible, depuis la version 4.18.10]
L'image est `ghcr.io/hotloop-io/hotloop-edge:{{hotloop}}`, construite pour amd64, arm64 et arm/v7, d'environ 37 Mo sur amd64 et 34 Mo sur arm, et le chart est `hotloop-edge` depuis `https://hotloop.io/hotloop`. Les deux se téléchargent sans connexion. Les unités Quadlet sont dans le répertoire `edge/` de [Podman Quadlet](/fr/install/quadlet/). [Installez-le](/fr/edge/install/). Avant la 4.18.10, la Gateway pouvait tourner en périphérie et publier du Sparkplug vers l'amont, et elle le fait depuis la 4.5.0, mais il fallait toute la Gateway pour cela.
:::

Edge est un boîtier fixé à côté d'une ligne. Il lit la machine, exécute les règles sur la machine, continue de travailler quand le WAN tombe et dit au reste de l'usine ce qu'il a vu. Il passe par la même porte d'écriture que tout le reste.

Il a tout ce qu'a [IoT](/fr/iot/overview/), et deux choses en plus.

## IHM de périphérie, juste à la machine

Vous avez besoin d'un écran à côté de la machine. HotLoop Glass est une IHM de périphérie dans un navigateur, sur n'importe quel boîtier économique à côté de la machine. C'est un logiciel d'IHM pour PC de panneau avec mode kiosque : associez un écran à un affichage physique et le mode panneau l'ouvre en plein écran. Utilisez-le à côté d'Ignition Edge, ou choisissez-le comme alternative à Ignition Edge sur les sites qui n'ont pas besoin de licence. [Essayez HotLoop gratuitement](/fr/edge/install/).

## Ce qu'Edge ajoute

- **[Publication Sparkplug et store-and-forward](/fr/edge/edge-publish/).** Il publie vers l'amont tout ce qu'il lit, comme un nœud de périphérie Sparkplug B. Quand la liaison tombe, il met en mémoire tampon sur disque et rejoue dans l'ordre au retour de la liaison, si bien que l'historien en amont reçoit la coupure comblée et non un trou, tant que la coupure tient dans la file. La file fait 64 MiB par défaut, soit environ 248 000 lectures : environ 41 minutes à 100 lectures par seconde, environ deux minutes à 2 000. Au-delà, les lectures les plus anciennes partent d'abord, chacune comptée, et `edgePublish.queueMaxBytes` l'augmente. Les lectures vont en mémoire pendant que le broker les confirme, et sur disque seulement quand il s'arrête, et un test coupe la liaison en charge, tue le processus en pleine coupure et compte chaque lecture. Un arrêt brutal avec la liaison active peut encore coûter environ une interrogation de lectures, et la page le dit, chiffres à l'appui.
- **[Serveur OPC UA](/fr/edge/opc-ua-server/).** Sécurisé, et un client écrit dans un tag inscriptible par Safe writes, avec le même armement et le même audit que toute autre écriture. Le SCADA que vous possédez déjà voit chaque tag sans nouveau pilote, et Ignition 8.3.9 l'a lu de bout en bout. Il est activé dès le premier démarrage, sur le port 4840.

Les écrans locaux et la logique continuent de tourner sans liaison, et un test démarre le vrai binaire contre une liaison qui avale tout pour le prouver. Un boîtier qui redémarre pendant une coupure du WAN revient avec ses écrans et ses alarmes, alors qu'avant la 4.18.10 il bouclait en panne sans écrans ni alarmes jusqu'au retour du WAN. HotLoop Glass est là où vivent les écrans, et il se trouve dans [IoT](/fr/iot/dashboards/). Un panneau partagé connecte les personnes avec un PIN ou un badge, de sorte que chaque écriture nomme une personne, et il les déconnecte quand il reste inactif. Glass dessine des symboles de procédé reliés par des tuyaux, avec des faceplates de moteur et de vanne à côté, et sa vue haute performance est la page grise ISA-101 pour les opérateurs.

## Ce qu'il n'a pas

Pas de parc, pas de multi-site, pas de rapports planifiés. Cela relève de la [Gateway](/fr/gateway/overview/), et ce n'est pas dans le binaire Edge.

## Bases de données

SQLite, PostgreSQL ou TimescaleDB, avec le même binaire. Le chart et les unités Quadlet font tourner TimescaleDB par défaut et gardent 90 jours d'historique sauf changement. Dans le chart, c'est `database.type`, et `HOTLOOP_DB_TYPE=sqlite` met le boîtier sur un fichier, sans conteneur de base de données. [La gamme](/fr/products/) a le tableau.

## L'installer

[La page d'installation d'Edge](/fr/edge/install/) couvre Helm et Podman Quadlet, avec les commandes. Passer un site d'IoT à Edge puis à la Gateway conserve chaque appareil, tag, entité, automatisation, alarme, utilisateur et heure d'historique, et [la gamme](/fr/products/) explique comment.

Vous l'utilisez dans une usine ? [Utiliser HotLoop en entreprise](/fr/business/) couvre la licence et la façon de nous joindre.

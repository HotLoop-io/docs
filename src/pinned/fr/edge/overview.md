---
title: "HotLoop Edge : IHM de périphérie sans WAN"
description: "Placez une IHM de périphérie près de la machine avec HotLoop Glass, un serveur OPC UA et la publication Sparkplug B, et gardez chaque mesure quand le WAN tombe."
sidebar:
  label: "Vue d'ensemble"
---

:::note[Edge est disponible depuis la version 4.18.10]
Récupérez l'image `ghcr.io/hotloop-io/hotloop-edge:{{hotloop}}`, compilée pour amd64, arm64 et arm/v7, ou le chart `hotloop-edge` depuis `https://hotloop.io/hotloop`. L'image pèse environ 68 Mo sur amd64 et 64 Mo sur arm, et les deux se téléchargent sans connexion. Les unités Quadlet se trouvent dans le répertoire `edge/` de [Podman Quadlet](/fr/install/quadlet/), et [la page d'installation](/fr/edge/install/) détaille chaque voie. La Gateway publie du Sparkplug vers l'amont depuis la périphérie depuis la 4.5.0. Depuis la 4.18.10, Edge fait le même travail dans sa propre petite image.
:::

Une panne de WAN ne devrait jamais éteindre l'écran de votre machine, et avec Edge ce n'est pas le cas. Edge est un boîtier fixé à côté de la ligne. Il lit la machine et exécute vos règles sur place, si bien que la ligne reste visible. Quand le lien revient, il raconte au reste de l'usine ce qu'il a vu. Chaque écriture passe par la même porte d'écriture que le reste de HotLoop.

Il a tout ce qu'a [IoT](/fr/iot/overview/), plus deux choses qui comptent en périphérie.

## Mettez une IHM de périphérie devant l'opérateur

Il vous faut un écran à côté de la machine, et il doit continuer à fonctionner. HotLoop Glass est une IHM de périphérie dans un navigateur, sur n'importe quel boîtier économique à côté de la machine. C'est un logiciel d'IHM pour PC panel avec un mode kiosque IHM. Vous liez un écran à un affichage physique, et le mode panel l'ouvre en plein cadre. Utilisez-le à côté d'Ignition Edge, ou choisissez-le comme alternative à Ignition Edge sur les sites sans licence. [Installez HotLoop Edge sur votre boîtier](/fr/edge/install/).

## Gardez chaque mesure quand le WAN tombe

- **[Publication Sparkplug et stockage et retransmission](/fr/edge/edge-publish/).** Edge publie tout ce qu'il lit vers l'amont comme nœud de périphérie Sparkplug B. Quand le lien tombe, Edge met en tampon sur disque et rejoue dans l'ordre dès son retour. L'historien en amont reçoit la panne comblée et non un trou, tant que la panne tient dans la file. La file fait 64 Mio par défaut, soit environ 248 000 mesures. Cela couvre environ 41 minutes à 100 mesures par seconde, et environ deux minutes à 2000. Au-delà, les plus anciennes partent d'abord et chacune est comptée, et `edgePublish.queueMaxBytes` relève la limite. Les mesures restent en mémoire jusqu'à la confirmation du broker et passent sur disque quand il s'arrête. Un test coupe le lien sous charge, tue le processus en pleine panne et compte chaque mesure. Lien actif, un arrêt brutal coûte au plus une interrogation de mesures.
- **[Serveur OPC UA](/fr/edge/opc-ua-server/).** Le serveur est sécurisé. Un client écrit une balise inscriptible via les Écritures sûres, avec le même armement et le même audit que toute autre écriture. Le SCADA que vous possédez déjà voit chaque balise sans nouveau pilote. Ignition 8.3.9 l'a lu de bout en bout. Il est actif dès le premier démarrage, sur le port 4840.

Les écrans et la logique locaux continuent de tourner quand la liaison montante est coupée. Un test démarre le vrai binaire face à un lien qui avale tout pour le prouver. Un boîtier qui redémarre pendant une panne de WAN repart avec ses écrans et ses alarmes. Avant la 4.18.10, il bouclait en plantage, sans écrans ni alarmes, jusqu'au retour du WAN. HotLoop Glass est l'endroit où vivent les écrans, et il se trouve dans [IoT](/fr/iot/dashboards/). Un panneau partagé connecte les personnes par PIN ou badge, si bien que chaque écriture porte un nom. Il les déconnecte quand il reste inactif. Glass dessine des symboles de procédé reliés par des tuyaux, avec des faces avant de moteurs et de vannes à côté. Sa vue haute performance est la page grise ISA-101 pour les opérateurs.

## Utilisez Edge à la machine et la Gateway entre les sites

Edge couvre un boîtier à côté d'une ligne. La gestion de flotte, les synthèses multisites et les rapports planifiés relèvent de la [Gateway](/fr/gateway/overview/). Ils ne font pas partie du binaire Edge.

## Choisissez la base de données adaptée au boîtier

Edge fonctionne avec SQLite, PostgreSQL ou TimescaleDB depuis le même binaire. Le chart et les unités Quadlet utilisent TimescaleDB par défaut et gardent 90 jours d'historique sauf changement. Dans le chart, c'est `database.type`, et `HOTLOOP_DB_TYPE=sqlite` place le boîtier sur un fichier sans conteneur de base de données. [La gamme](/fr/products/) contient le tableau.

## Installez Edge et gardez la ligne visible

[La page d'installation d'Edge](/fr/edge/install/) présente Helm et Podman Quadlet, avec les commandes. Passer un site au produit supérieur conserve chaque appareil, balise, entité, automatisation, alarme, utilisateur et heure d'historique. [La gamme](/fr/products/) donne les étapes. Installez Edge maintenant, et la prochaine panne de WAN trouvera vos écrans, alarmes et historique déjà actifs sur le boîtier.

Vous l'utilisez dans une usine ? [Utiliser HotLoop en entreprise](/fr/business/) couvre la licence et la façon de nous joindre.

---
title: "Vue d'ensemble de HotLoop IoT"
description: "HotLoop IoT est la base d'automatisation : entités, automatisations, écrans Glass, alarmes, MQTT et tous les pilotes natifs, en Go, sur SQLite ou Postgres."
sidebar:
  label: "Vue d'ensemble"
---

:::note[IoT est disponible, depuis la version 4.18.10]
L'image est `ghcr.io/hotloop-io/hotloop-iot:{{hotloop}}`, construite pour amd64, arm64 et arm/v7, d'environ 63 Mo sur amd64 et 58 Mo sur une carte ARM, et le chart est `hotloop-iot` depuis `https://hotloop.io/hotloop`. Les deux se téléchargent sans connexion. Les unités Quadlet sont dans le répertoire `iot/` de [Podman Quadlet](/fr/install/quadlet/). [Installez-le](/fr/iot/install/). Les pages de cette section disent à quoi chaque fonction a été confrontée, et quand une page suit `main` et non la release, elles le disent aussi.
:::

IoT est la base sur laquelle Edge et la Gateway sont construits. Si la machine que vous avez devant vous est une carte ARM, un NUC dans un placard, un ensemble de prises et de capteurs connectés ou un automate sur un établi, c'est celui-là. C'est la plus petite image des trois produits complets, et elle embarque tout ce qui rend HotLoop utile : les entités, les règles, les alarmes et l'unique porte d'écriture que rien ne contourne.

Un produit plus grand ne lui retire jamais rien. [Edge](/fr/edge/overview/) est IoT plus la couche machine. La [Gateway](/fr/gateway/overview/) est Edge plus la couche site. Tout ce qui figure sur ces pages est dans les deux.

## Ce qu'a IoT

- **Les entités et l'arbre de l'usine.** Chaque tag reçoit une entité dont l'identifiant ne change jamais, accrochée à un seul arbre ISA-95. [Entités](/fr/iot/entities/), [l'arbre de l'usine](/fr/iot/equipment/).
- **Automatisations, modèles de règles, scripts et recettes de consignes.** Des règles compilées à l'enregistrement, des séquences nommées et des jeux de consignes qui passent par la porte d'écriture. [Automatisations](/fr/iot/automations/), [modèles de règles](/fr/iot/blueprints/), [scripts](/fr/iot/scripts/), [recettes de consignes](/fr/iot/recipes/).
- **Assistants, journal et soleil.** Les valeurs qui appartiennent à vos équipes, une seule chronologie de tout ce qui s'est passé, et le lever du soleil calculé sur le boîtier. [Assistants](/fr/iot/helpers/), [journal](/fr/iot/logbook/), [le soleil](/fr/iot/sun/).
- **Glass, notifications et accès pour les agents.** Des écrans HotLoop Glass construits par rôle, des alarmes qui préviennent un téléphone et un agent qui peut lire l'usine et ne toucher que ce que vous avez armé. [HotLoop Glass](/fr/iot/dashboards/), [notifications](/fr/iot/notifications/), [accès pour les agents](/fr/iot/mcp/).
- **Tous les pilotes natifs (dont un runtime CODESYS par nom de symbole et OPC UA PubSub sur UADP), MQTT avec découverte et un broker intégré.** [Pilotes natifs](/fr/iot/protocols/), [le broker](/fr/iot/broker/), [découverte MQTT](/fr/iot/mqtt-discovery/), [découverte réseau](/fr/iot/network-discovery/).
- **Des appareils qui se branchent directement, et des imports depuis ce que vous utilisez aujourd'hui.** Les appareils série et texte, les cartes Arduino, les caméras ONVIF et les appareils Shelly deviennent des tags sans aucun cloud entre les deux. Une sauvegarde Home Assistant et un projet Ignition Perspective arrivent en règles, scripts et écrans Glass, et les alarmes propres d'un automate CODESYS apparaissent dans la liste d'alarmes. [Appareils série et texte](/fr/iot/serial-protocols/), [Arduino](/fr/iot/firmata/), [caméras ONVIF](/fr/iot/onvif/), [Shelly](/fr/iot/shelly/), [le pack maison](/fr/iot/home-pack/), [import Home Assistant](/fr/iot/home-assistant-import/), [import Perspective](/fr/iot/perspective-import/), [alarmes CODESYS](/fr/iot/codesys-alarms/).
- **UniFi, en lecture seule jusqu'à ce que vous armiez une commande,** et **un historique écrit dans votre propre base de données ou dans un broker Kafka.** UniFi lit le réseau, et les quelques points qui sont des commandes (une LED de repérage, un redémarrage, un cycle d'alimentation PoE, l'activation ou la coupure d'un réseau sans fil, le blocage d'un client) ne font rien tant que quelqu'un n'a pas marqué ce tag comme inscriptible. [UniFi](/fr/iot/unifi/), [cibles de l'historien](/fr/iot/historian-targets/).
- **Météo, énergie, écrans qui voyagent et treize autres langues.** Une station de toit est une entité. Un compteur est un tag lu comme de l'énergie consommée, conservée par tranches de 15 minutes avec un tarif et une pénalité de puissance. Un écran Glass s'exporte dans un fichier et s'importe dans une autre installation, et une visualisation CODESYS s'importe comme écran. L'interface web parle anglais et treize autres langues. [Énergie](/fr/iot/energy/), [météo](/fr/iot/weather/), [fichiers d'écran](/fr/iot/screen-file/), [Import d'écrans CODESYS](/fr/iot/codesys-screen-import/), [langues](/fr/iot/languages/).
- **Utilisateurs, sauvegardes et migrations qui ne font qu'ajouter.** [Authentification](/fr/iot/authentication/), [sauvegardes](/fr/iot/backup/), [migrations](/fr/iot/migrations/) et [l'API HTTP](/fr/iot/api/).

[La porte d'écriture](/fr/gateway/write-gate/) est la page à lire avant qu'une vraie usine voie quoi que ce soit de tout cela. Elle s'applique à tous les produits.

## Ce qu'il n'a pas

Pas de serveur OPC UA, pas de publication Sparkplug avec stockage et retransmission, pas de parc, pas de multi-site, pas de rapports planifiés. Ils ne sont pas désactivés dans IoT, ils ne sont pas dans le binaire, si bien qu'aucune variable d'environnement et aucun mauvais jour ne peut les activer. L'API garde toutes ses routes malgré tout, et une route pour quelque chose qu'IoT n'a pas répond `404` et nomme le produit qui l'a.

## Bases de données

SQLite ou PostgreSQL. Le chart et les unités Quadlet font tourner PostgreSQL 17 par défaut, avec 30 jours d'historique, et `HOTLOOP_DB_TYPE=sqlite` met le tout sur un fichier sans aucun conteneur de base de données. Dans le chart, c'est `database.type`, et demander `timescaledb` au chart d'IoT fait échouer l'installation. Changer de base de données passe par une sauvegarde et une restauration. [La gamme](/fr/products/) a le tableau, et [Sauvegardes](/fr/iot/backup/) la restauration.

## L'installer

Helm ou Podman Quadlet, les deux mêmes voies que le reste de la gamme, et [la page d'installation d'IoT](/fr/iot/install/) a les commandes des deux. Les boîtiers suivent `:stable` et se mettent à jour seuls, et [cette page](/fr/install/auto-update/) dit ce qui se passe quand une mise à jour ne peut pas démarrer.

Vous l'utilisez dans une usine ? [Utiliser HotLoop en entreprise](/fr/business/) couvre la licence et la façon de nous joindre.

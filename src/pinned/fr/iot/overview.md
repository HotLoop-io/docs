---
title: "HotLoop IoT : la base sur un seul boîtier"
description: "Faites tourner entités, automatisations, écrans Glass, alarmes, découverte MQTT et pilotes natifs sur un seul boîtier, avec SQLite ou Postgres."
sidebar:
  label: "Vue d'ensemble"
---

:::note[IoT est disponible, depuis la version 4.18.10]
L'image est `ghcr.io/hotloop-io/hotloop-iot:{{hotloop}}`. Elle est construite pour amd64, arm64 et arm/v7, environ 63 Mo sur amd64 et 58 Mo sur un boîtier économique. Le chart est `hotloop-iot`, à `https://hotloop.io/hotloop`. Les deux se téléchargent sans connexion. Les unités Quadlet se trouvent dans le répertoire `iot/` de [Podman Quadlet](/fr/install/quadlet/). [Installez-le](/fr/iot/install/). Les pages de cette section disent contre quoi chaque fonction a été exécutée. Quand une page suit `main` et non la version publiée, elle le dit aussi.
:::

Vous voulez que chaque lecture soit conservée, chaque alarme levée et rien déplacé par accident, sur un petit boîtier. IoT est la base sur laquelle Edge et le Gateway sont construits. Il porte les entités, les règles, les alarmes et l'unique porte d'écriture que rien ne contourne. C'est la plus petite image des trois produits complets. Choisissez IoT pour une carte ARM économique, un NUC dans un placard, des prises et capteurs connectés, ou un seul automate.

[Edge](/fr/edge/overview/) est IoT plus la couche machine, et le [Gateway](/fr/gateway/overview/) est Edge plus la couche site. Un produit plus grand n'enlève jamais rien à IoT : tout ce qui figure sur ces pages est dans les deux.

## Tout ce que vous obtenez dans IoT

- **Les entités et l'arbre de l'usine.** Chaque tag reçoit une entité dont l'identifiant ne change jamais, accrochée à un seul arbre ISA-95. [Entités](/fr/iot/entities/), [l'arbre de l'usine](/fr/iot/equipment/).
- **Automatisations, modèles de règles, scripts et recettes de consignes.** Des règles compilées à l'enregistrement, des séquences nommées et des jeux de consignes qui passent par la porte d'écriture. [Automatisations](/fr/iot/automations/), [modèles de règles](/fr/iot/blueprints/), [scripts](/fr/iot/scripts/), [recettes de consignes](/fr/iot/recipes/).
- **Assistants, journal et soleil.** Les valeurs qui appartiennent à vos équipes, une seule chronologie de tout ce qui s'est passé, et le lever du soleil calculé sur le boîtier. [Assistants](/fr/iot/helpers/), [journal](/fr/iot/logbook/), [le soleil](/fr/iot/sun/).
- **Glass, notifications et accès des agents.** Les écrans Glass se construisent par rôle et les alarmes appellent un téléphone. Un agent lit l'usine et ne touche que ce que vous avez armé. [HotLoop Glass](/fr/iot/dashboards/), [notifications](/fr/iot/notifications/), [accès des agents](/fr/iot/mcp/).
- **Tous les pilotes natifs (dont un runtime CODESYS par nom de symbole et OPC UA PubSub sur UADP), MQTT avec découverte et un broker intégré.** [Pilotes natifs](/fr/iot/protocols/), [le broker](/fr/iot/broker/), [découverte MQTT](/fr/iot/mqtt-discovery/), [découverte réseau](/fr/iot/network-discovery/).
- **Des appareils qui se branchent directement, et des imports depuis ce que vous utilisez aujourd'hui.** Les appareils série et texte, les cartes Arduino, les caméras ONVIF et les appareils Shelly deviennent des tags sans cloud entre les deux. Une sauvegarde Home Assistant et un projet Ignition Perspective arrivent sous forme de règles, de scripts et d'écrans Glass. Les alarmes propres à un automate CODESYS atterrissent dans la liste des alarmes. [Appareils série et texte](/fr/iot/serial-protocols/), [Arduino](/fr/iot/firmata/), [caméras ONVIF](/fr/iot/onvif/), [Shelly](/fr/iot/shelly/), [le pack maison](/fr/iot/home-pack/), [import Home Assistant](/fr/iot/home-assistant-import/), [import Perspective](/fr/iot/perspective-import/), [alarmes CODESYS](/fr/iot/codesys-alarms/).
- **UniFi, en lecture seule jusqu'à ce que vous armiez une commande,** et **un historique écrit dans votre propre base ou sur un broker Kafka.** UniFi lit le réseau. Les quelques points qui sont des commandes (une LED de localisation, un redémarrage, un cycle d'alimentation PoE, un réseau sans fil activé ou désactivé, le blocage d'un client) ne font rien tant que quelqu'un n'a pas rendu ce tag inscriptible. [UniFi](/fr/iot/unifi/), [cibles d'historien](/fr/iot/historian-targets/).
- **Météo, énergie, écrans qui voyagent, et treize langues de plus.** Une station de toit est une seule entité. Un compteur est un tag lu comme de l'énergie consommée, conservée par tranches de 15 minutes avec un tarif et une pointe de puissance. Un écran Glass s'exporte dans un fichier et s'importe dans une autre installation. Une visualisation CODESYS s'importe comme écran. L'interface web parle anglais et treize autres langues. [Énergie](/fr/iot/energy/), [météo](/fr/iot/weather/), [fichiers d'écran](/fr/iot/screen-file/), [import d'écrans CODESYS](/fr/iot/codesys-screen-import/), [langues](/fr/iot/languages/).
- **Utilisateurs, sauvegardes et migrations qui ne font qu'ajouter.** [Authentification](/fr/iot/authentication/), [sauvegardes](/fr/iot/backup/), [migrations](/fr/iot/migrations/) et [l'API HTTP](/fr/iot/api/).

[La porte d'écriture](/fr/gateway/write-gate/) est la page à lire avant qu'une vraie usine voie quoi que ce soit de tout cela. Elle s'applique à tous les produits.

## IoT reste petit : les couches machine et site vivent dans Edge et le Gateway

Edge et le Gateway portent le serveur OPC UA et la publication Sparkplug avec store-and-forward. Ils portent aussi le parc, le multisite et les rapports planifiés. Rien de tout cela n'est désactivé dans IoT, parce que rien n'en figure dans le binaire : aucune variable d'environnement et aucun mauvais jour ne peuvent l'activer. L'API garde quand même chaque route, et une route pour une fonction qu'IoT n'a pas répond `404` et nomme le produit qui l'a.

## Choisir SQLite ou PostgreSQL pour votre boîtier

IoT tourne sur SQLite ou PostgreSQL. Le chart et les unités Quadlet utilisent PostgreSQL 17 par défaut, avec 30 jours d'historique conservés. `HOTLOOP_DB_TYPE=sqlite` met tout sur un fichier, sans aucun conteneur de base de données. Dans le chart, c'est `database.type`, et demander `timescaledb` au chart IoT fait échouer l'installation. Passer à une autre base est une sauvegarde et une restauration. [La gamme](/fr/products/) a le tableau, et [Sauvegardes](/fr/iot/backup/) la restauration.

## L'installer avec Helm ou Podman Quadlet

Les deux méthodes sont les mêmes que pour le reste de la gamme. [La page d'installation d'IoT](/fr/iot/install/) donne les commandes des deux. Les boîtiers suivent `:stable` et se mettent à jour tout seuls, et [cette page](/fr/install/auto-update/) dit ce qui se passe quand une mise à jour ne démarre pas.

[Lancez une démo gratuite](https://hotloop.io/free-demo/) et lisez votre premier appareil dans l'heure.

Vous l'utilisez dans une usine ? [Utiliser HotLoop en entreprise](/fr/business/) couvre la licence et la façon de nous joindre.

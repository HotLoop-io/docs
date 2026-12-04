---
title: "Notes de version: HotLoop core 4.25.0"
description: "Ce qu'apporte HotLoop core 4.25.0, ce qui change à la mise à jour et ce qu'il faut lire avant de toucher une usine en production."
sidebar:
  label: "4.25.0"
---

Un projet Ignition Perspective arrive sous forme de Glass, avec les mêmes écrans, les mêmes faceplates et les mêmes boutons, et les boutons écrivent. Les niveaux de sécurité décident quelle personne peut faire quelle écriture sur quel équipement, et le serveur l'impose. Les panneaux Glass gagnent des tendances, de la matière en mouvement, une bannière d'alarmes, des thèmes clair et sombre et de vraies mises en page pour téléphone.

## Ce qui a changé

- **Import Perspective.** Un projet Perspective issu d'une sauvegarde de gateway ou d'un export de projet arrive sous forme de panneaux Glass. Chaque vue conserve sa mise en page, ses composants, ses couleurs, ses bindings, ses faceplates, ses popups avec leurs paramètres, ses docks, sa navigation et ses contrôles de rôle. Les expressions et les gestionnaires d'événements Python arrivent tels qu'ils ont été écrits et s'exécutent dans la page comme le serveur les lit. Les tags que les écrans écrivent sont marqués inscriptibles, et le rapport d'import énumère tout ce qui n'a pas pu être converti. Rien n'est abandonné en silence. `POST /api/dashboards/import/perspective` et l'outil MCP `perspective_import` sont un essai à blanc sauf indication contraire.
- **La carte de panneau Glass.** Tout un écran d'opérateur dans une seule carte : des bindings qui suivent l'usine, des boutons qui écrivent par Safe writes, des popups qui s'ouvrent sur l'écran avec les paramètres que leur donne celui qui les ouvre, des docks et la navigation entre panneaux.
- **Éléments et mises en page de panneau.** Un sparkline lié à un tag, de la matière qui circule le long d'une ligne, une bannière d'alarmes par priorité avec acquittement, des thèmes de panneau clair et sombre, une mise en page dessinée pour téléphone, un faceplate pour téléphone, des chiffres tabulaires pour les nombres qui changent, et des popups qui défilent quand elles sont plus hautes que l'écran.
- **Niveaux de sécurité.** Des niveaux nommés qu'une personne détient, définis dans Paramètres, Utilisateurs, et des niveaux qu'un tag exige pour être écrit. Le serveur contrôle chaque écriture, depuis n'importe quel écran, client ou jeton, et la refuse avec `403` en indiquant les niveaux requis. Les administrateurs ont tous les niveaux, personne ne perd donc une écriture qu'il avait. L'import définit les niveaux à partir des protections qu'utilisaient les anciens écrans.
- **Les grandes usines s'ouvrent vite.** Equipment entities dessine une fenêtre de tuiles à la fois et laisse une recherche se stabiliser. Sur une usine de 11 840 tags, Equipment entities et Tags s'ouvrent chacun en moins de 15 secondes, là où les deux dépassaient le délai.
- **OPC UA PubSub Security Key Service.** Les clés tournent et personne ne les saisit. Un Gateway ou un Edge répond à `GetSecurityKeys` par son serveur OPC UA, activé par défaut, et son éditeur et son abonné PubSub suivent ce service ou celui d'un autre fournisseur.
- **Tableaux, structures et découverte PubSub.** L'éditeur envoie un tableau ou une structure comme un seul champ, construit à partir de plusieurs tags. Un abonné demande à un éditeur ses métadonnées, ses endpoints et sa configuration de writers, et l'éditeur répond, validé avec la pile .NET de l'OPC Foundation.
- **Écritures sur le serveur OPC UA.** Un client écrit un tag inscriptible par le serveur OPC UA, par Safe writes, avec le même armement et le même audit que toute autre écriture. La connexion par certificat X.509 est activée par défaut dans le binaire et dans les charts.
- **SNMP set et BACnet WriteProperty.** Un tag armé est écrit par un SNMP set ou un BACnet WriteProperty via Safe writes, avec les priorités BACnet et relinquish, validé sur un agent réel et un appareil réel.
- **Restaurer une sauvegarde sur un gateway en marche.** Un administrateur restaure une sauvegarde nommée par l'API ou MCP en une seule transaction. Une sauvegarde que le schéma ne peut pas contenir, ou un échec en cours de route, laisse la base de données telle qu'elle était.
- **Interrupteurs de service dans Paramètres.** Le serveur OPC UA, le store and forward, le broker et les sauvegardes ont chacun un interrupteur sur l'écran des paramètres, dans les quatorze langues.
- **UniFi.** HotLoop coupe puis rétablit le port d'un switch par la console, pour n'importe quel port et pour le dernier appareil inconnu d'un réseau OT. L'Overview trace le débit descendant et montant de chaque WAN. La surveillance OT connaît le port sur lequel un automate a été placé la première fois et lève une alarme quand son câble apparaît sur un autre port ou un autre switch, validé sur un vrai UDM Pro.
- **Le Service du broker reste sur 1883.** Les charts Gateway et Edge publient le broker sur 1883 et 8883 quel que soit le port sur lequel écoute le pod, de sorte qu'un pod sur le réseau du nœud, à côté du broker propre au nœud, garde tous les clients du cluster en service.

## Migrations

- `0031_unifi_known_home` : à quel endroit appartient un client UniFi surveillé.
- `0032_security_levels` : `users.levels` et `tags.write_levels`.

Les deux ne font qu'ajouter. Un retour à la 4.24.7 fonctionne sur le nouveau schéma ; il a été testé ainsi.

## Changements de l'API

- Nouveau : `POST /api/dashboards/import/perspective`, `GET /api/panels`, `GET /api/panels/compile`, `GET /api/tags/kinds`, `POST /api/backup/{name}/restore`.
- Nouveau champ : `securityLevels` sur `POST /api/users` et `PUT /api/users/{username}`, ainsi que dans la réponse de connexion et dans `GET /api/auth/session`. Un `PUT` qui l'omet conserve les niveaux de la personne.
- Nouveau champ : `writeLevels` sur un tag. Un tag enregistré sans lui garde les niveaux qu'il a.
- Nouveau refus : une écriture sur un tag dont la personne ne détient pas les niveaux répond `403` et nomme les niveaux requis.
- Nouvel outil MCP : `perspective_import`.
- OPC UA : `GetSecurityKeys` sur le serveur, et écritures sur les tags inscriptibles.

## Mise à jour depuis la 4.24.7

Un simple `helm upgrade`. Les deux migrations s'exécutent au premier démarrage. Aucun nouveau secret.

Deux valeurs par défaut changent. La connexion X.509 sur le serveur OPC UA est activée (`opcuaServer.allowX509: true`), et un certificat ne se connecte que sous l'utilisateur auquel il est associé. Le Service du broker publie 1883 et 8883 par nom, quel que soit le port sur lequel écoute le pod.

---
title: "Notes de version: HotLoop core 4.24.6"
description: "Ce qu'apporte HotLoop core 4.24.6, ce qui change à la mise à jour et ce qu'il faut lire avant de toucher une usine en production."
sidebar:
  label: "4.24.6"
---

Chaque fonction a un seul nom, le même dans le menu, dans les écrans, dans le texte d'aide et sur hotloop.io.

## Ce qui a changé

- **Un nom par fonction dans le menu.** Alarm management, Automation rules, Rule blueprints, Procedures, Setpoint recipes, Energy monitoring, Equipment entities, Plant tree, Multi-site roll-up, Agent access et The Board. La vue Discovered de l'écran Devices s'appelle Device discovery.
- **Les éléments à l'intérieur d'une fonction portent le même nom.** Un script est une procedure partout où on en choisit, lance ou construit un. Un helper est une operator value. L'arbre des équipements est le plant tree partout où un écran le mentionne. Alarm shelving et Alarm paging nomment ces deux parties dans leur texte d'aide, et toute écriture passe par Safe writes, le nom que porte la porte d'écriture dans chaque invite.
- **La ligne du journal opérateur.** La note que laisse une configuration d'appareil quand son premier écran Glass n'a pas pu être enregistré dit écran Glass, le dernier endroit où subsistait l'ancien mot.
- **Les OPC UA Services restent sur 4840.** Les charts Edge et Gateway publient le serveur OPC UA par le Service de la version et par `<release>-opcua` sur `opcuaServer.service.port` (4840 par défaut), avec le port cible sur le port nommé du conteneur. Déplacer le serveur sur 4850 dans le réseau du nœud, à côté d'un runtime CODESYS qui occupe 4840, ne vide plus le Task Manager du dashboard. Les commentaires des brokers dans les valeurs du chart disent désormais que le broker démarre sans utilisateur.
- **Les quatorze langues.** Les mots qui entourent chaque nom sont traduits simplement en espagnol, français, italien, allemand, norvégien, bulgare, grec, coréen, japonais, vietnamien, hindi, chinois et arabe à partir de la base terminologique commune de HotLoop. Safe writes reste Safe writes dans toutes les langues, comme Glass reste Glass.

## Migrations

Aucun.

## Changements de l'API

Aucun. Aucune route, permission, réglage, table de base de données, nom d'outil MCP, fichier d'écran ni clé de configuration n'a changé. `/api/scripts`, `scripts.run`, `/api/equipment`, `call_script`, `script:<id>`, `HOTLOOP_NOTIFY_ENABLED` et le reste sont comme avant : chaque script, favori, agent et fichier enregistré continue de fonctionner.

## Mise à jour depuis la 4.24.5

Un `helm upgrade` simple. Pas de migration et pas de nouveau secret.

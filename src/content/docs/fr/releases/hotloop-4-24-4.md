---
title: "Notes de version: HotLoop core 4.24.4"
description: "Ce qu'apporte HotLoop core 4.24.4, ce qui change à la mise à jour et ce qu'il faut lire avant de toucher une usine en production."
sidebar:
  label: "4.24.4"
---

Les écrans que vous construisez dans HotLoop ont un nom : Glass. Le menu dit Glass, et chaque libellé, titre, état vide et texte d'aide qui appelait un écran « tableau de bord » dit écran Glass ; cela se lit pareil dans les quatorze langues, car Glass est le nom du produit et reste Glass partout où on le lit. Construite pour amd64 seulement ; la version multi-architecture suit comme version suivante.

## Ce qui a changé

- **HotLoop Glass.** L'entrée Dashboards du menu devient Glass, avec ses boutons Nouveau, Paramètres, Exporter et Importer, ses états vides et son texte d'aide. Les mots qui l'entourent sont traduits simplement en espagnol, français, italien, allemand, norvégien, bulgare, grec, coréen, japonais, vietnamien, hindi, chinois et arabe. L'application installée sur un téléphone propose un raccourci Glass à côté d'Alarmes. Voir [HotLoop Glass](/fr/iot/dashboards/), qui garde son nom pour que tous les liens continuent de fonctionner.
- **Les messages disent Glass aussi.** La ligne du Logbook qui dit qui a créé, enregistré, importé ou supprimé un écran, la raison qu'un bouton d'écriture laisse dans la piste d'audit (`Glass screen <id> / <card>`), les erreurs que renvoient un enregistrement ou un import, et les descriptions des outils MCP qui créent, modifient, exportent et importent un écran utilisent tous le nouveau nom. Voir [Accès pour les agents](/fr/iot/mcp/) et [Fichiers d'écran](/fr/iot/screen-file/).

## Migrations

Aucun.

## Changements de l'API

Aucun. Aucune route, permission, réglage, table de base de données ni fichier d'écran n'a changé. `/api/dashboards`, `dashboards.read` et `dashboards.write`, l'adresse `#dashboards` de l'écran, le sujet `dashboard:<id>` dans le Logbook et le format de fichier `hotloop-screen` sont inchangés : tout script, signet, adresse de panneau et écran enregistré continue donc de fonctionner.

## Mise à jour depuis la 4.24.3

Un simple `helm upgrade`. Aucune migration et aucun nouveau secret. Le libellé d'une ligne du Logbook ou d'une raison d'audit écrite avant la mise à jour ne change pas ; les nouvelles disent écran Glass.

## Ce qui n'est pas éprouvé

- Le texte d'écran dans les treize langues autres que l'anglais suit le glossaire commun de HotLoop. Un lecteur natif de chaque langue ne l'a pas relu.

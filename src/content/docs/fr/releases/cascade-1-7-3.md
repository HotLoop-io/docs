---
title: "Notes de version : HotLoop Cascade 1.7.3"
description: "Le contenu de HotLoop Cascade 1.7.3, ce qui change à la mise à jour et ce qu'il faut lire avant de toucher à une usine en production."
sidebar:
  label: "1.7.3"
---

## Ce dont il s'agit

La 1.7.3 est la 1.7.1 aussi sur arm64. Un boîtier économique et tout autre boîtier arm reçoivent désormais la version que les boîtiers amd64 ont déjà, avec Cascade comme client MCP : des étapes d'agent qui utilisent les outils des serveurs MCP que vous ajoutez, l'approbation d'une personne devant les outils que vous choisissez, et l'étape MCP: call a tool. Le code est celui de la 1.7.1, le chart ne change que sa version, et chaque réglage, route, écran et outil est celui de la 1.7.1.

## Mise à jour et retour arrière

Pas de migration. `helm upgrade` vers la 1.7.3, ou laissez `:stable` faire rouler les unités Quadlet. Revenir à la 1.7.1 est sans risque, parce que rien n'a changé dans la base de données.

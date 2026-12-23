---
title: "Notes de version : HotLoop Cascade 1.6.3"
description: "Le contenu de HotLoop Cascade 1.6.3, ce qui change à la mise à jour et ce qu'il faut lire avant de toucher à une usine en production."
sidebar:
  label: "1.6.3"
---

## Ce dont il s'agit

1.6.3 est la 1.6.2 aussi sur arm64. Un boîtier économique et toute autre machine arm reçoit maintenant la version que les machines amd64 ont déjà, avec le Credential vault et Safe writes nommés sur chaque écran et dans chaque langue. Le code est celui de la 1.6.2, le chart ne change que sa version, et chaque réglage, route, écran et outil est ce qu'a la 1.6.2.

## Mise à jour et retour arrière

Aucune migration. Lancez `helm upgrade` vers la 1.6.3, ou laissez `:stable` mettre à jour les unités Quadlet. Remettre la 1.6.2 est sans danger, car rien n'a changé dans la base de données.

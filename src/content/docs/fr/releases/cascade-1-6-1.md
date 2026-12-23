---
title: "Notes de version : HotLoop Cascade 1.6.1"
description: "Le contenu de HotLoop Cascade 1.6.1, ce qui change à la mise à jour et ce qu'il faut lire avant de toucher à une usine en production."
sidebar:
  label: "1.6.1"
---

## Ce dont il s'agit

1.6.1 est la 1.6.0 aussi sur arm64. Un boîtier économique et toute autre machine arm reçoivent maintenant la version que les machines amd64 avaient déjà. Le code est celui de la 1.6.0, le chart ne change que sa version, et chaque réglage, route, écran et outil est ce que la 1.6.0 propose, y compris les approbations, les étapes d'IA, Git, les instances protégées et les connecteurs.

## Mise à jour et retour arrière

Aucune migration. Lancez `helm upgrade` vers la 1.6.1, ou laissez `:stable` mettre à jour les unités Quadlet. Remettre la 1.6.0 est sans danger, car rien n'a changé dans la base de données.

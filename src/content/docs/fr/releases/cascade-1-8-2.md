---
title: "Notes de version : HotLoop Cascade 1.8.2"
description: "Le contenu de HotLoop Cascade 1.8.2, ce qui change à la mise à jour et ce qu'il faut lire avant de toucher à une usine en production."
sidebar:
  label: "1.8.2"
---

## Ce dont il s'agit

La 1.8.2 est la 1.8.1 aussi sur arm64. Un boîtier économique et tout autre boîtier arm reçoivent désormais la version que les boîtiers amd64 ont déjà : le client MCP qui propose ML-KEM-1024 avec P-384 comme seul échange post-quantique.

## Mise à jour et retour arrière

Pas de migration. `helm upgrade` vers la 1.8.2, ou laissez `:stable` faire rouler les unités Quadlet. Revenir à la 1.8.1 est sans risque, parce que rien n'a changé dans la base de données.

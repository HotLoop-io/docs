---
title: "Notes de version : HotLoop Cascade 1.9.4"
description: "Le contenu de HotLoop Cascade 1.9.4, ce qui change à la mise à jour et ce qu'il faut lire avant de toucher à une usine en production."
sidebar:
  label: "1.9.4"
---

## Ce dont il s'agit

La 1.9.4 est la 1.9.2 aussi sur arm64. Chaque boîtier arm reçoit désormais ce que les boîtiers amd64 ont déjà : des réponses qui arrivent pendant que le modèle écrit, des evals qui notent un workflow avant la mise en service d'un changement, la recherche dans vos propres documents avec un filtre de droits et une connexion qui supporte un à-coup de la base de données.

## Mise à jour et retour arrière

Pas de migration. `helm upgrade` vers la 1.9.4, ou laissez `:stable` faire rouler les unités Quadlet. Revenir à la 1.9.2 est sans risque, parce que rien n'a changé dans la base de données.

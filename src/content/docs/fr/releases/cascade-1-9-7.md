---
title: "Notes de version : HotLoop Cascade 1.9.7"
description: "Le contenu de HotLoop Cascade 1.9.7, ce qui change à la mise à jour et ce qu'il faut lire avant de toucher à une usine en production."
sidebar:
  label: "1.9.7"
---

## Ce dont il s'agit

1.9.7 est 1.9.6 aussi sur arm64. Chaque boîtier arm reçoit désormais ce que les boîtiers amd64 ont déjà. Cascade s'ouvre dans le tableau de bord EmberNet avec votre session déjà ouverte, et personne ne saisit un mot de passe deux fois.

## Mise à jour et retour arrière

Pas de migration. `helm upgrade` vers la 1.9.7, ou laissez `:stable` faire rouler les unités Quadlet. Revenir à la 1.9.6 est sans risque, parce que rien n'a changé dans la base de données.

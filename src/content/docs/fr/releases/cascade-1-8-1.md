---
title: "Notes de version : HotLoop Cascade 1.8.1"
description: "Le contenu de HotLoop Cascade 1.8.1, ce qui change à la mise à jour et ce qu'il faut lire avant de toucher à une usine en production."
sidebar:
  label: "1.8.1"
---

## Ce dont il s'agit

La 1.8.1 rend les connexions du client MCP aussi solides que possible. Quand un workflow appelle un autre serveur MCP en TLS, Cascade propose désormais ML-KEM-1024 avec P-384 comme échange de clés post-quantique et écarte les hybrides plus petits, donc un serveur satisfait l'échange le plus fort ou la connexion utilise les courbes classiques. La page MCP dit la même chose.

## Mise à jour et retour arrière

Pas de migration. `helm upgrade` vers la 1.8.1, ou laissez `:stable` faire rouler les unités Quadlet. Revenir à la 1.8.0 est sans risque, parce que rien n'a changé dans la base de données.

---
title: "Notes de version: HotLoop core 4.34.2"
description: "Ce qu'apporte HotLoop core 4.34.2, ce qui change à la mise à jour et ce qu'il faut lire avant de toucher une usine en production."
sidebar:
  label: "4.34.2"
---

4.34.2 passe le tunnel Flux des charts Edge, IoT et core en 2.3.13. Chaque installation avec sidecar Flux reçoit le tunnel à jour à sa prochaine mise à jour. Rien ne change dans la façon dont le tunnel démarre, s'authentifie ou ce qu'il atteint.

Lancez un simple `helm upgrade`, et chaque réglage et chaque mesure sont conservés. Il n'y a aucune nouvelle migration.

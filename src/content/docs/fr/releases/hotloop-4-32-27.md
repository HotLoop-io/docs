---
title: "Notes de version: HotLoop core 4.32.27"
description: "Ce qu'apporte HotLoop core 4.32.27, ce qui change à la mise à jour et ce qu'il faut lire avant de toucher une usine en production."
sidebar:
  label: "4.32.27"
---

Votre installation atteint les services de téléphonie et d'alerte de l'usine via Flux dès son premier démarrage. Le tunnel ouvre sa route avec l'accès dont il a besoin, donc il ne redémarre plus sans fin sur les nœuds du Store.

Lancez un simple `helm upgrade`, et chaque réglage et chaque mesure sont conservés.

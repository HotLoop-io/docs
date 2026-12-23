---
title: "Notes de version: HotLoop core 4.32.16"
description: "Ce qu'apporte HotLoop core 4.32.16, ce qui change à la mise à jour et ce qu'il faut lire avant de toucher une usine en production."
sidebar:
  label: "4.32.16"
---

Une base de données lente ne ressemble plus à un boîtier mort, car le contrôle de disponibilité répond en deux secondes et nomme la cause. Votre orchestrateur lit « database not answering » au lieu d'une sonde expirée. HotLoop est prêt dès que la base de données répond.

Lancez un simple `helm upgrade`, et chaque réglage et chaque mesure sont conservés.

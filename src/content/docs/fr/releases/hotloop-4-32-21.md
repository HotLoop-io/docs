---
title: "Notes de version: HotLoop core 4.32.21"
description: "Ce qu'apporte HotLoop core 4.32.21, ce qui change à la mise à jour et ce qu'il faut lire avant de toucher une usine en production."
sidebar:
  label: "4.32.21"
---

Une alarme d'automate que vous acquittez après sa disparition reste désormais acquittée, si bien qu'un seul acquittement suffit. L'accès des agents affiche les écritures des agents comme refusées dès que les écritures sont coupées, si bien que l'écran correspond à ce que vos agents peuvent faire. Une station de terrain lit son carburant, sa consommation, sa prévision de ravitaillement, son alarme antivol et les heures de son groupe électrogène dans des fichiers.

Lancez un simple `helm upgrade`, et chaque réglage et chaque mesure sont conservés.

---
title: "Notes de version: HotLoop core 4.32.8"
description: "Ce qu'apporte HotLoop core 4.32.8, ce qui change à la mise à jour et ce qu'il faut lire avant de toucher une usine en production."
sidebar:
  label: "4.32.8"
---

Une alarme arrive sur un téléphone sans aucune appli. Settings a une nouvelle destination SMS : saisissez l'endpoint de votre système téléphonique EmberNet, le token qu'il a donné à ce déploiement et les numéros à joindre, et chaque alarme à la priorité du canal arrive en un court SMS avec sa priorité, son nom, son message et sa source.

Une rafale d'alarmes devient un seul SMS qui nomme les trois premières et compte les autres, donc un téléphone vibre une fois et non quarante. Un numéro qui échoue ne retient jamais les autres. Le chart reprend les mêmes réglages sous `notify.sms`, et le SMS est disponible dans chaque langue que parle HotLoop.

Mettez à jour par un simple `helm upgrade`. Pas de migration et pas de nouveau secret.

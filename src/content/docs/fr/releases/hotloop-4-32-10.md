---
title: "Notes de version: HotLoop core 4.32.10"
description: "Ce qu'apporte HotLoop core 4.32.10, ce qui change à la mise à jour et ce qu'il faut lire avant de toucher une usine en production."
sidebar:
  label: "4.32.10"
---

Une alarme sur un cluster de tenant arrive sur un téléphone. Quand EmberNet a créé l'identité Flux de la version, HotLoop lance le tunnel Flux d'EmberNet à côté de l'application, et le canal SMS appelle votre système téléphonique à travers lui, avec l'adresse déjà remplie. Rien à câbler à la main.

Une installation sans identité Flux démarre et tourne exactement comme avant, sans tunnel et sans SMS. Le tunnel n'apparaît que lorsque l'identité existe.

Mettez à jour par un simple `helm upgrade`. Pas de migration et pas de nouveau secret.

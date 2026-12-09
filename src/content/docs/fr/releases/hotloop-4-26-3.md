---
title: "Notes de version: HotLoop core 4.26.3"
description: "Ce qu'apporte HotLoop core 4.26.3, ce qui change à la mise à jour et ce qu'il faut lire avant de toucher une usine en production."
sidebar:
  label: "4.26.3"
---

La 4.26.3 embarque la 4.26.2, la 4.26.1 et la 4.26.0 et tout ce qu'elles contiennent. Aucune des trois n'a atteint `:stable`. Elle corrige aussi la mise en place des tests qui a arrêté la 4.26.2 avant sa publication.

## Ce qui a changé

- **Les fonctions d'énergie, de caméras, de radios, de protocoles et d'historien** des 4.26.0 à 4.26.2 arrivent ici. Vous obtenez l'import de sauvegardes de maison connectée et le pack maison, les compteurs d'énergie et l'enregistrement des caméras. Vous obtenez l'assistant Matter, Thread, Zigbee et Z-Wave. Vous obtenez la bibliothèque de protocoles signée avec Draft with AI et la découverte des adaptateurs série. Vous obtenez AWS IoT Core en TLS mutuel et les historiens Event Hubs, Fabric et S3.

## Mise à niveau depuis 4.25.7

Un simple `helm upgrade`. Les migrations `0033` à `0036` ne font qu'ajouter. Aucun nouveau secret, aucune valeur par défaut modifiée.

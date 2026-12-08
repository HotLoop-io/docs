---
title: "Notes de version: HotLoop core 4.26.3"
description: "Ce qu'apporte HotLoop core 4.26.3, ce qui change à la mise à jour et ce qu'il faut lire avant de toucher une usine en production."
sidebar:
  label: "4.26.3"
---

La 4.26.3 embarque la 4.26.2, la 4.26.1 et la 4.26.0 et tout ce qu'elles contiennent, parce qu'aucune des trois n'a atteint `:stable`, et corrige la mise en place des tests qui a arrêté la 4.26.2 avant sa publication.

## Ce qui a changé

- **Les fonctions d'énergie, de caméras, de radios, de protocoles et d'historien** des 4.26.0, 4.26.1 et 4.26.2 arrivent ici : l'import de sauvegardes de maison connectée et le pack maison, les compteurs d'énergie, l'enregistrement des caméras, l'assistant Matter, Thread, Zigbee et Z-Wave, la bibliothèque de protocoles signée avec Draft with AI, la découverte des adaptateurs série, AWS IoT Core en TLS mutuel, et les historiens Event Hubs, Fabric et S3.

## Mise à niveau depuis 4.25.7

Un simple `helm upgrade`. Les migrations `0033` à `0036` ne font qu'ajouter. Aucun nouveau secret, aucune valeur par défaut modifiée.

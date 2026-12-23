---
title: "Notes de version: HotLoop core 4.31.2"
description: "Ce qu'apporte HotLoop core 4.31.2, ce qui change à la mise à jour et ce qu'il faut lire avant de toucher une usine en production."
sidebar:
  label: "4.31.2"
---

Une mise à jour ne reste plus bloquée sur son propre crochet d'instantané.

- **Les mises à jour se terminent.** Le Job d'instantané avant mise à jour ne pouvait pas joindre la base de données à travers la politique réseau du chart, donc il attendait et retenait la mise à jour. Les charts du Gateway, d'Edge et d'IoT le laissent désormais passer.
- **Mise à jour depuis la 4.31.1.** Un simple `helm upgrade` sur le chart que vous avez installé. Pas de migration et pas de nouveau secret.

Les notes complètes sont dans le README.

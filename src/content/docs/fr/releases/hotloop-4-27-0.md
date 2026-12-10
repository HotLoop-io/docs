---
title: "Notes de version: HotLoop core 4.27.0"
description: "Ce qu'apporte HotLoop core 4.27.0, ce qui change à la mise à jour et ce qu'il faut lire avant de toucher une usine en production."
sidebar:
  label: "4.27.0"
---

Un foyer a des gens dedans. La 4.27.0 ajoute des rôles de foyer (adult, kid et guest). Elle ajoute des appels que l'assistant vocal fait comme la personne qui a parlé. Elle ajoute la présence, pour qu'un téléphone dise où se trouve sa personne. Les cartes Glass choisissent leur tag dans une arborescence de tags. L'historien InfluxDB se règle depuis le chart. Le chart accepte les sidecars.

## Ce qui a changé

- **Rôles de foyer.** Un kid commande lumières, ventilateurs et interrupteurs et lit les pièces. Un guest commande les lumières. Un adult fait ce que fait un operator et voit où se trouve le foyer.
- **Appels comme la personne qui a parlé.** L'assistant vocal agit pour une personne avec les permissions de cette personne, et son nom figure dans l'audit.
- **Présence.** Les entités `person` et `zone` suivent chaque téléphone, pour des règles comme « quand Kim rentre ».
- **Une arborescence de tags sur les cartes Glass.** Les cartes valeur, jauge, consigne et tendance se lient à un tag en le choisissant.
- **InfluxDB depuis le chart, et le chemin de l'arborescence comme tag `uns`.**
- **Sidecars dans le chart.** `extraContainers`, `extraVolumes` et `shareProcessNamespace`.

## Changements de l'API

Nouvelles routes : `GET /api/presence`, `PUT /api/presence/zones`, `PUT /api/presence/persons` et `POST /api/presence/report`. Nouvelles permissions : `presence.read`, `presence.report`, `presence.write`, `users.actas` et `values.write.<domain>`. Voir [l'API HTTP](/fr/iot/api/).

## Mise à jour depuis la 4.26.5

Un simple `helm upgrade`. Aucune migration, aucun nouveau secret, aucun changement de valeur par défaut pour un compte existant.

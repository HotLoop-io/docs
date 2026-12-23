---
title: "Notes de version: HotLoop core 4.32.19"
description: "Ce qu'apporte HotLoop core 4.32.19, ce qui change à la mise à jour et ce qu'il faut lire avant de toucher une usine en production."
sidebar:
  label: "4.32.19"
---

Quarante machines se lisent d'un coup d'œil sur un seul écran Glass, donc celle qui a besoin de vous se repère aussitôt. Chaque tuile porte l'état, l'étape, le temps de cycle et les mesures de la machine, et un toucher ouvre l'écran propre à cette machine. Les bits d'alarme remplissent une grille compacte, et une valeur comme -1234.5 s'affiche en entier à toute taille. Un tableau mural sur TV s'adapte au 1080p et au 4K sans défilement, et passe en sombre quand son adresse indique theme=dark.

Lancez un simple `helm upgrade`, et chaque réglage et chaque mesure sont conservés.

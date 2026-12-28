---
title: "Notes de version: HotLoop core 4.33.0"
description: "Ce qu'apporte HotLoop core 4.33.0, ce qui change à la mise à jour et ce qu'il faut lire avant de toucher une usine en production."
sidebar:
  label: "4.33.0"
---

Une caméra à laquelle personne ne peut poser de question n'est qu'une image, et cette version fait répondre votre atelier.

Un écran pour tout ce que voient les caméras. L'écran Vision réunit la vue en direct, les zones, les postes, les balises lumineuses et les actions du fichier de règles, avec un plan de qui se trouve dans chaque zone et de ce que couvre chaque caméra calibrée, en 14 langues.

Un temps au poste fiable. Les postes comptent le temps que les personnes passent au poste et les cycles machine à côté, parce que les deux viennent des mêmes zones de vision.

Un Edge qui dit la vérité quand la liaison est coupée. L'Edge signale les mesures qu'il conserve pendant que sa liaison montante est coupée, et son journal dit combien elle lui a vraiment coûté.

Modbus sur le réseau de votre choix. Un appareil Modbus se lie à l'interface réseau que vous nommez, ce qui garde son trafic sur le réseau de l'usine quand le boîtier en a plusieurs.

Lancez un simple `helm upgrade`, et chaque réglage et chaque mesure sont conservés. Il n'y a aucune nouvelle migration.

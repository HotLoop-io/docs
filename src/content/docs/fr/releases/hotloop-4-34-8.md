---
title: "Notes de version: HotLoop core 4.34.8"
description: "Ce qu'apporte HotLoop core 4.34.8, ce qui change à la mise à jour et ce qu'il faut lire avant de toucher une usine en production."
sidebar:
  label: "4.34.8"
---

Le tunnel Flux qui tourne à côté de HotLoop garde son certificat post-quantique à chaque redémarrage. Il tourne maintenant depuis un petit volume à lui. Le certificat ML-DSA qui lui est délivré reste avec lui quand le pod est recréé. Chaque lien se connecte donc avec des clés post-quantiques.

Une cible d'historien dont la base accepte les connexions sans jamais répondre garde au plus trois tentatives en attente. Elle reste Down et dit pourquoi. Un boîtier d'usine en ajoutait une environ toutes les minutes tant que la panne durait.

La liste d'alarmes se lit en langage clair. Vous voyez « active, not acknowledged » et « cleared, not acknowledged », et non le mot d'état du serveur.

HotLoop ajoute un pilote d'imprimantes Bambu Lab sur le MQTT local propre à l'imprimante. Il vérifie l'imprimante contre la CA de Bambu. Chaque état, température, travail et emplacement AMS est un tag, et cinq tags de commande s'arment à la demande. Le travail, le filament et l'avis d'une imprimante s'affichent en texte sur chaque carte Glass. Un emplacement AMS dit en mots ce qu'il contient.

Lancez un simple `helm upgrade`, et chaque réglage et chaque mesure sont conservés. Il n'y a aucune nouvelle migration.

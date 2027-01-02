---
title: "Notes de version: HotLoop core 4.34.8"
description: "Ce qu'apporte HotLoop core 4.34.8, ce qui change à la mise à jour et ce qu'il faut lire avant de toucher une usine en production."
sidebar:
  label: "4.34.8"
---

Le tunnel Flux qui tourne à côté de HotLoop garde son certificat post-quantique à chaque redémarrage. Il tourne maintenant depuis un petit volume à lui, si bien que le certificat ML-DSA qui lui est délivré reste avec lui quand le pod est recréé, et chaque lien se connecte avec des clés post-quantiques.

Une cible d'historien dont la base accepte les connexions sans jamais répondre garde au plus trois tentatives en attente, reste Down et dit pourquoi, là où un boîtier d'usine en ajoutait une environ toutes les minutes tant que la panne durait.

La liste d'alarmes se lit en langage clair : « active, not acknowledged » et « cleared, not acknowledged » à la place du mot d'état que le serveur envoie.

HotLoop ajoute un pilote d'imprimante Bambu Lab par le MQTT local de l'imprimante, vérifié contre la CA de Bambu, avec chaque état, température, travail et emplacement AMS en tag et cinq tags de commande qui s'arment à la demande. Le travail, le filament et l'avis d'une imprimante s'affichent en texte sur chaque carte Glass, et un emplacement AMS dit en mots ce qu'il contient.

Lancez un simple `helm upgrade`, et chaque réglage et chaque mesure sont conservés. Il n'y a aucune nouvelle migration.

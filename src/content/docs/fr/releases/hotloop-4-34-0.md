---
title: "Notes de version: HotLoop core 4.34.0"
description: "Ce qu'apporte HotLoop core 4.34.0, ce qui change à la mise à jour et ce qu'il faut lire avant de toucher une usine en production."
sidebar:
  label: "4.34.0"
---

Glass dessine d'un toucher son propre clavier à l'écran, son pavé numérique et son pavé PIN dans les 14 langues, donc un écran qui exécute Firefox en mode kiosque n'a pas besoin de clavier propre. Les paramètres ont une carte Clavier avec Automatique, Toujours ou Désactivé pour l'écran devant vous, et l'adresse d'un écran comme `/?screen=press&keys=off` le règle pour cet écran seul. Le pavé reste affiché pendant un appui lent, donc le clic tombe là où vous avez visé. Le pilote S7 sert de nouveaux tags sur une connexion active, des écritures par bloc, des écritures d'un seul bit qui ne changent que ce bit, et des octets bruts, tandis que chaque lecture et écriture du Gateway exécute le même code qu'avant. Flow envoie ses écritures par la même porte d'écriture et le même journal d'audit que le Gateway, car cette porte vit désormais dans driverkit. Une application mobile alignée sur l'application web. Elle a maintenant l'écran Vision, la tuile machine, les grilles de bits, les téléviseurs muraux, les brokers MQTT, les cibles d'historien, les certificats OPC UA, l'escalade d'alarmes, les blueprints, les protocoles, les sites, les événements et les utilisateurs. Une alarme levée sur les tags d'une caméra porte désormais l'instantané de cette caméra.

Lancez un simple `helm upgrade`, et chaque réglage et chaque mesure sont conservés. Il n'y a aucune nouvelle migration.

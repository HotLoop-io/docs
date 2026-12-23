---
title: "Notes de version: HotLoop core 4.32.7"
description: "Ce qu'apporte HotLoop core 4.32.7, ce qui change à la mise à jour et ce qu'il faut lire avant de toucher une usine en production."
sidebar:
  label: "4.32.7"
---

Un site qui perd sa liaison garde chaque lecture, et désormais l'historique du Gateway les garde aussi. Quand un Edge se reconnecte et envoie ce qu'il a stocké, le Gateway classe chaque lecture à l'instant où elle a été prise, donc une tendance à travers une coupure est une seule ligne sans rupture. La valeur en direct reste ce que le site lit maintenant.

Une station distante lance HotLoop Edge depuis systemd sur le boîtier lui-même, donc elle continue de lire et de journaliser sans aucune liaison. La nouvelle unité de station ouvre les ports série et USB du boîtier et active les écritures, et son installateur prépare les secrets depuis l'image déjà sur le disque. Des fichiers de tags prêts à l'emploi amènent un chargeur solaire Victron et un shunt de batterie en VE.Direct, déjà mis à l'échelle en volts et en ampères. Seize alarmes et quatre rapports planifiés se chargent aussi depuis des fichiers, donc vous réglez seulement les limites d'alarme sur l'écran Alarms pour votre parc de batteries.

Mettez à jour par un simple `helm upgrade`. Pas de migration et pas de nouveau secret.

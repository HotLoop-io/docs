---
title: "Notes de version: HotLoop core 4.32.6"
description: "Ce qu'apporte HotLoop core 4.32.6, ce qui change à la mise à jour et ce qu'il faut lire avant de toucher une usine en production."
sidebar:
  label: "4.32.6"
---

HotLoop lit un poste électrique. Le nouveau driver IEC 61850 amène dans HotLoop les relais et les disjoncteurs d'un poste en MMS, et un IED logiciel est livré avec lui pour que vous puissiez l'essayer sans poste. HotLoop TV fonctionne désormais sur Roku en plus d'Android TV, dessiné nativement depuis le même appairage, la même playlist et le même flux en direct. Settings a une carte Wall TVs où un admin saisit le code qu'affiche une télé, la nomme, choisit ses écrans Glass, puis voit, renomme et désappaire chaque télé appairée.

Les événements de la console arrivent désormais toujours au journal, dans l'ordre, classés sous le switch qu'un client a rejoint, même quand la base de données est occupée. Fermer un tiroir ou une invite ne déplace plus la page. Mettez à jour par un simple `helm upgrade`. Pas de migration et pas de nouveau secret.

La 4.32.5 a été étiquetée mais jamais construite, donc cette version apporte tout ce qu'elle devait apporter.

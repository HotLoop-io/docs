---
title: "Versionshinweise: HotLoop core 4.32.10"
description: "Was HotLoop core 4.32.10 bringt, was sich beim Update ändert und was Sie lesen sollten, bevor Sie eine laufende Anlage anfassen."
sidebar:
  label: "4.32.10"
---

Ein Alarm auf einem Tenant-Cluster erreicht ein Handy. Wenn EmberNet die Flux-Identität des Releases angelegt hat, führt HotLoop den eigenen Flux-Tunnel von EmberNet neben der App aus, und der Kanal für Textnachrichten wählt Ihre Telefonanlage durch ihn an, mit schon eingetragener Adresse. Nichts von Hand zu verdrahten.

Eine Installation ohne Flux-Identität startet und läuft genau wie bisher, ohne Tunnel und ohne SMS. Der Tunnel erscheint nur, wenn die Identität da ist.

Aktualisieren Sie mit einem einfachen `helm upgrade`. Keine Migration und kein neues Secret.

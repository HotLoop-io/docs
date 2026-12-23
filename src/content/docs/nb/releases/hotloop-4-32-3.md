---
title: "Utgivelsesnotater: HotLoop core 4.32.3"
description: "Hva HotLoop core 4.32.3 gir deg, hva som endrer seg ved oppgradering og hva du bør lese før du rører et anlegg i drift."
sidebar:
  label: "4.32.3"
---

Chartene for Gateway og Edge monterer verten med HostToContainer-propagering. Når en node slipper et volum en annen app brukte, som et Longhorn-volum der poden har flyttet seg, slipper HotLoop det også, så volumet kobles fra og appen starter på sin nye node. Oppgrader med en vanlig `helm upgrade`. Ingen migrering og ingen ny hemmelighet.

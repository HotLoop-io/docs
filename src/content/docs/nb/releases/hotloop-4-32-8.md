---
title: "Utgivelsesnotater: HotLoop core 4.32.8"
description: "Hva HotLoop core 4.32.8 gir deg, hva som endrer seg ved oppgradering og hva du bør lese før du rører et anlegg i drift."
sidebar:
  label: "4.32.8"
---

En alarm når en telefon uten noen app. Settings har en ny mottaker for tekstmeldinger: skriv inn endepunktet til EmberNet-telefonsystemet ditt, tokenet det ga denne installasjonen og numrene som skal nås, så kommer hver alarm på kanalens prioritet som én kort tekstmelding med prioritet, navn, melding og kilde.

En byge av alarmer blir én tekstmelding som navngir de tre første og teller resten, så en telefon vibrerer én gang og ikke førti. Ett nummer som feiler, holder aldri tilbake de andre. Chartet tar de samme innstillingene under `notify.sms`, og tekstmeldingen finnes på hvert språk HotLoop snakker.

Oppgrader med en vanlig `helm upgrade`. Ingen migrering og ingen ny hemmelighet.

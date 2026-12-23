---
title: "Utgivelsesnotater: HotLoop core 4.32.10"
description: "Hva HotLoop core 4.32.10 gir deg, hva som endrer seg ved oppgradering og hva du bør lese før du rører et anlegg i drift."
sidebar:
  label: "4.32.10"
---

En alarm på en tenant-klynge når en telefon. Når EmberNet har laget utgivelsens Flux-identitet, kjører HotLoop EmberNets egen Flux-tunnel ved siden av appen, og kanalen for tekstmeldinger ringer telefonsystemet ditt gjennom den, med adressen utfylt. Ingenting å koble for hånd.

En installasjon uten Flux-identitet starter og kjører akkurat som før, uten tunnel og uten tekstmeldinger. Tunnelen dukker bare opp når identiteten finnes.

Oppgrader med en vanlig `helm upgrade`. Ingen migrering og ingen ny hemmelighet.

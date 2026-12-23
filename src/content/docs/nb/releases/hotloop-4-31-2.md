---
title: "Utgivelsesnotater: HotLoop core 4.31.2"
description: "Hva HotLoop core 4.31.2 gir deg, hva som endrer seg ved oppgradering og hva du bør lese før du rører et anlegg i drift."
sidebar:
  label: "4.31.2"
---

En oppdatering henger ikke lenger på sin egen øyeblikksbilde-krok.

- **Oppdateringer blir ferdige.** Øyeblikksbilde-jobben før oppgraderingen kom ikke til databasen gjennom chartets nettverkspolicy, så den ventet og holdt oppdateringen tilbake. Chartene for Gateway, Edge og IoT slipper den nå inn.
- **Oppgradere fra 4.31.1.** En vanlig `helm upgrade` på chartet du installerte. Ingen migrering og ingen ny hemmelighet.

De fullstendige notatene står i README.

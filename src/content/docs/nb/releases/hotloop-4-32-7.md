---
title: "Utgivelsesnotater: HotLoop core 4.32.7"
description: "Hva HotLoop core 4.32.7 gir deg, hva som endrer seg ved oppgradering og hva du bør lese før du rører et anlegg i drift."
sidebar:
  label: "4.32.7"
---

Et anlegg som mister forbindelsen beholder hver måling, og nå beholder også Gatewayens historikk dem. Når en Edge kobler til igjen og sender det den lagret, legger Gatewayen hver måling inn i det øyeblikket den ble tatt, så en trend gjennom et avbrudd er én ubrutt linje. Live-verdien er fortsatt det anlegget leser nå.

En fjern stasjon kjører HotLoop Edge fra systemd på selve boksen, så den fortsetter å lese og logge uten noen forbindelse. Den nye stasjonsenheten åpner serie- og USB-portene på boksen og slår på skriving, og installasjonsprogrammet setter opp hemmelighetene fra avbildet som allerede ligger på disken. Ferdige tag-filer henter inn en Victron-solcellelader og en batteri-shunt over VE.Direct, allerede skalert til volt og ampere. Seksten alarmer og fire planlagte rapporter lastes også fra filer, så du bare justerer alarmgrensene på skjermen Alarms til batteribanken din.

Oppgrader med en vanlig `helm upgrade`. Ingen migrering og ingen ny hemmelighet.

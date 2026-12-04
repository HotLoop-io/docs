---
title: "Utgivelsesnotater: HotLoop core 4.24.6"
description: "Hva HotLoop core 4.24.6 gir deg, hva som endrer seg ved oppgradering og hva du bør lese før du rører et anlegg i drift."
sidebar:
  label: "4.24.6"
---

Hver funksjon har ett navn, det samme i menyen, i skjermbildene, i hjelpeteksten og på hotloop.io.

## Hva som er endret

- **Ett navn per funksjon i menyen.** Alarm management, Automation rules, Rule blueprints, Procedures, Setpoint recipes, Energy monitoring, Equipment entities, Plant tree, Multi-site roll-up, Agent access og The Board. Visningen Discovered i skjermbildet Devices heter Device discovery.
- **Delene inni en funksjon bruker samme navn.** Et skript er en procedure overalt der du velger, kjører eller bygger ett. En helper er en operator value. Utstyrstreet er plant tree overalt der et skjermbilde nevner det. Alarm shelving og Alarm paging navngir disse to delene i hjelpeteksten, og all skriving går gjennom Safe writes, navnet skriveporten svarer med i hver forespørsel.
- **Linjen i operatørloggen.** Notatet et enhetsoppsett legger igjen når det første Glass-skjermbildet ikke ble lagret, sier Glass-skjermbilde, det siste stedet det gamle ordet sto igjen.
- **OPC UA Services blir på 4840.** Edge- og Gateway-chartene publiserer OPC UA-serveren gjennom release-Servicen og `<release>-opcua` på `opcuaServer.service.port` (standard 4840), med målporten på containerens navngitte port. Å flytte serveren til 4850 på nodens nettverk, ved siden av en CODESYS-runtime som holder 4840, tømmer ikke lenger Task Manager i dashbordet. Kommentarene om brokerne i chart-verdiene sier nå at brokeren starter uten brukere.
- **Alle fjorten språk.** Ordene rundt hvert navn er oversatt enkelt til spansk, fransk, italiensk, tysk, norsk, bulgarsk, gresk, koreansk, japansk, vietnamesisk, hindi, kinesisk og arabisk fra HotLoops felles termbase. Safe writes forblir Safe writes på alle språk, slik Glass forblir Glass.

## Migreringer

Ingen.

## API-endringer

Ingen. Ingen rute, tillatelse, innstilling, databasetabell, MCP-verktøynavn, skjermfil eller konfigurasjonsnøkkel er endret. `/api/scripts`, `scripts.run`, `/api/equipment`, `call_script`, `script:<id>`, `HOTLOOP_NOTIFY_ENABLED` og resten er som de var, så hvert skript, bokmerke, hver agent og lagret fil fortsetter å fungere.

## Oppgradere fra 4.24.5

En vanlig `helm upgrade`. Ingen migrering og ingen ny secret.

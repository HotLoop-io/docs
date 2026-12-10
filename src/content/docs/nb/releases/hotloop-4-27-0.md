---
title: "Utgivelsesnotater: HotLoop core 4.27.0"
description: "Hva HotLoop core 4.27.0 gir deg, hva som endrer seg ved oppgradering og hva du bør lese før du rører et anlegg i drift."
sidebar:
  label: "4.27.0"
---

Et hjem har mennesker i seg. 4.27.0 legger til husholdningsroller (adult, kid og guest). Den legger til kall stemmeassistenten gjør som personen som snakket. Den legger til tilstedeværelse, slik at en telefon sier hvor personen er. Glass-kort velger taggen sin fra et tagtre. InfluxDB-historikeren settes fra chartet. Chartet tar imot sidecars.

## Hva som er endret

- **Husholdningsroller.** En kid styrer lys, vifter og brytere og leser rommene. En guest styrer lys. En adult gjør det en operator gjør og ser hvor husholdningen er.
- **Kall som personen som snakket.** Stemmeassistenten handler for en person med den personens tillatelser, og navnet står i revisjonen.
- **Tilstedeværelse.** Entitetene `person` og `zone` følger hver telefon, for regler som «når Kim kommer hjem».
- **Et tagtre på Glass-kort.** Verdi-, måler-, settpunkt- og trendkort knyttes til en tag ved at velge den.
- **InfluxDB fra chartet, og trestien som `uns`-taggen.**
- **Sidecars i chartet.** `extraContainers`, `extraVolumes` og `shareProcessNamespace`.

## API-endringer

Nye ruter: `GET /api/presence`, `PUT /api/presence/zones`, `PUT /api/presence/persons` og `POST /api/presence/report`. Nye tillatelser: `presence.read`, `presence.report`, `presence.write`, `users.actas` og `values.write.<domain>`. Se [HTTP-API-et](/nb/iot/api/).

## Oppgradere fra 4.26.5

En enkel `helm upgrade`. Ingen migrering, ingen ny hemmelighet, ingen endret standard for en eksisterende konto.

---
title: "Utgivelsesnotater: HotLoop core 4.24.4"
description: "Hva HotLoop core 4.24.4 gir deg, hva som endrer seg ved oppgradering og hva du bør lese før du rører et anlegg i drift."
sidebar:
  label: "4.24.4"
---

Skjermbildene du bygger i HotLoop har et navn: Glass. Menyen sier Glass, og hver etikett, tittel, tomtilstand og hjelpetekst som kalte et skjermbilde dashbord, sier Glass-skjermbilde; det leses likt på alle fjorten språk, fordi Glass er produktets navn og forblir Glass uansett hvor det leses. Bygget bare for amd64; multi-arch-bygget følger som neste versjon.

## Hva som er endret

- **HotLoop Glass.** Menypunktet Dashbord heter nå Glass, med knappene Ny, Innstillinger, Eksporter og Importer, tomtilstandene og hjelpeteksten. Ordene rundt er oversatt enkelt til spansk, fransk, italiensk, tysk, norsk, bulgarsk, gresk, koreansk, japansk, vietnamesisk, hindi, kinesisk og arabisk. Appen installert på en telefon tilbyr en Glass-snarvei ved siden av Alarmer. Se [HotLoop Glass](/nb/iot/dashboards/), som beholder navnet slik at hver lenke fortsatt fungerer.
- **Meldingene sier også Glass.** Logglinjen som sier hvem som bygde, lagret, importerte eller slettet et skjermbilde, årsaken en skriveknapp legger igjen i revisjonssporet (`Glass screen <id> / <card>`), feilene en lagring eller en import svarer med, og beskrivelsene av MCP-verktøyene som bygger, endrer, eksporterer og importerer et skjermbilde bruker alle det nye navnet. Se [Agenttilgang](/nb/iot/mcp/) og [Skjermfiler](/nb/iot/screen-file/).

## Migreringer

Ingen.

## API-endringer

Ingen. Ingen rute, tillatelse, innstilling, databasetabell eller skjermfil er endret. `/api/dashboards`, `dashboards.read` og `dashboards.write`, `#dashboards`-adressen til skjermbildet, `dashboard:<id>`-emnet i loggen og filformatet `hotloop-screen` er som de var, så hvert skript, bokmerke, panel-adresse og lagrede skjermbilde fortsetter å fungere.

## Oppgradere fra 4.24.3

En vanlig `helm upgrade`. Ingen migrering og ingen ny hemmelighet. Ordlyden i en logglinje eller en revisjonsårsak skrevet før oppgraderingen endres ikke; nye sier Glass-skjermbilde.

## Hva som ikke er bevist

- Skjermteksten på de tretten andre språkene enn engelsk følger HotLoops felles ordliste. En morsmålsleser av hvert språk har ikke gått gjennom den.

---
title: "Utgivelsesnotater: HotLoop Cascade 1.7.1"
description: "Hva HotLoop Cascade 1.7.1 inneholder, hva som endres ved oppgradering og hva du bør lese før du rører et anlegg i drift."
sidebar:
  label: "1.7.1"
---

## Hva dette er

1.7.1 gjør Cascade til en MCP-klient. Til nå kunne en agent styre Cascade utenfra, gjennom MCP-serveren. Nå kan en arbeidsflyt nå ut den andre veien: Et KI-agentsteg kan bruke verktøyene til MCP-servere som noen andre driver, som en historiker, et vedlikeholdssystem eller en leverandørs tjeneste, på samme måte som det bruker de andre arbeidsflytene dine.

## Legg til en server, velg verktøyene

En MCP-server er en ny type legitimasjon, MCP-server. Adressen og tokenet ligger i legitimasjonshvelvet som enhver annen hemmelighet, forseglet, aldri vist igjen og aldri i en logg. Den snakker de gjeldende MCP-transportene over TLS, går ut gjennom utgangspolicyen som hvert kall en arbeidsflyt gjør, og tar imot et CA-sertifikat hvis serveren bruker din egen myndighet.

På agentsteget legger du til serveren og trykker Last inn verktøyene. Cascade kobler til, lister det serveren tilbyr, og du krysser av for verktøyene agenten kan bruke, eller lar alle stå på. Oppdater spør serveren på nytt. Et verktøy du ikke valgte, tilbys aldri, og hvis modellen ber om det likevel, får den beskjed om at det ikke finnes, og serveren kalles aldri.

## En person kan si ja først

For hver server velger du når et kall venter: aldri, for hvert verktøy, for hvert verktøy som endrer noe, eller for verktøyene du krysser av. Et kall som venter, stopper kjøringen slik Be om godkjenning gjør, på samme side, med verktøyet, serveren og de nøyaktige argumentene foran godkjenneren. Godkjenner hen, går kallet ut. Avviser hen, eller lar tiden gå ut, får agenten beskjed om at det ble avslått, og fortsetter. Ingenting kalles ved et nei.

Hvert kall er en rad i revisjonsloggen: hvilken server, hvilket verktøy, hvordan det endte og hvem som godkjente det. Den navngir argumentene og aldri verdiene deres.

## Ett verktøy fra en arbeidsflyt

Det nye steget MCP: call a tool kaller ett enkelt verktøy med argumentene du gir, uten noen modell, og legger svaret på elementet. Sett et Be om godkjenning-steg foran når en person skal bestemme.

## Også i denne utgivelsen

Alt dette er i redigeringsprogrammet på alle fjorten språk. MCP-serveren merker nå verktøyene som bare leser, som skrivebeskyttet, slik at en agentplattform som spør før en endring, kan skille dem. API-et har én ny rute, `POST /api/v1/credentials/{credential}/mcp-tools`, og MCP-serveren har ett nytt verktøy, `list_mcp_tools`, som gjør at det blir 92. MCP-siden har hele klientdelen.

## Oppgradere, og gå tilbake

Ingen migreringer. Kjør `helm upgrade` til 1.7.1, eller la `:stable` rulle Quadlet-enhetene. Å sette 1.6.3 tilbake er trygt, fordi ingenting i databasen endret seg, selv om en arbeidsflyt som bruker en MCP-server ikke vil kjøre der.

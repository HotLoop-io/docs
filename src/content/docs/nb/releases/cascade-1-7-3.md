---
title: "Utgivelsesnotater: HotLoop Cascade 1.7.3"
description: "Hva HotLoop Cascade 1.7.3 inneholder, hva som endres ved oppgradering og hva du bør lese før du rører et anlegg i drift."
sidebar:
  label: "1.7.3"
---

## Hva dette er

1.7.3 er 1.7.1 også på arm64. En rimelig boks og hver annen arm-boks får nå utgivelsen amd64-bokser allerede har, med Cascade som MCP-klient: agentsteg som bruker verktøyene til MCP-servere du legger til, en persons godkjenning foran verktøyene du velger, og steget MCP: call a tool. Koden er 1.7.1s, chartet endrer bare versjonen sin, og hver innstilling, rute, skjerm og verktøy er det 1.7.1 har.

## Oppgradere, og gå tilbake

Ingen migreringer. `helm upgrade` til 1.7.3, eller la `:stable` rulle Quadlet-enhetene. Å sette 1.7.1 tilbake er trygt, fordi ingenting i databasen endret seg.

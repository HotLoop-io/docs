---
title: "Utgivelsesnotater: HotLoop Cascade 1.6.2"
description: "Hva HotLoop Cascade 1.6.2 inneholder, hva som endres ved oppgradering og hva du bør lese før du rører et anlegg i drift."
sidebar:
  label: "1.6.2"
---

## Hva dette er

1.6.2 gir to ting i Cascade navnene HotLoop bruker overalt. Stedet der de lagrede påloggingene, nøklene og tokenene dine bor, er Credential vault, i menyen og på siden sin. Kontrollen hver skriving til anlegget krysser, er Safe writes, i hjelpen for HotLoop-skrivetrinnet og i det MCP-serveren forteller en agent. Alle fjorten språk sier det, og motoren, API-et, filformatet og hver innstilling er det 1.6.1 har.

## Oppgradere, og gå tilbake

Ingen migreringer. Kjør `helm upgrade` til 1.6.2, eller la `:stable` rulle Quadlet-enhetene. Å sette 1.6.1 tilbake er trygt, fordi ingenting i databasen endret seg.

---
title: "Utgivelsesnotater: HotLoop Cascade 1.9.4"
description: "Hva HotLoop Cascade 1.9.4 inneholder, hva som endres ved oppgradering og hva du bør lese før du rører et anlegg i drift."
sidebar:
  label: "1.9.4"
---

## Hva dette er

1.9.4 er 1.9.2 også på arm64. Hver arm-boks får nå det amd64-bokser allerede har: svar som strømmer mens modellen skriver, evals som gir poeng til en workflow før en endring går live, søk i dine egne dokumenter med et tilgangsfilter og en pålogging som tåler et databaseglipp.

## Oppgradere, og gå tilbake

Ingen migreringer. `helm upgrade` til 1.9.4, eller la `:stable` rulle Quadlet-enhetene. Å sette 1.9.2 tilbake er trygt, fordi ingenting i databasen endret seg.

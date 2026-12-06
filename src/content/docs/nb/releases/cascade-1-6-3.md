---
title: "Utgivelsesnotater: HotLoop Cascade 1.6.3"
description: "Hva HotLoop Cascade 1.6.3 inneholder, hva som endres ved oppgradering og hva du bør lese før du rører et anlegg i drift."
sidebar:
  label: "1.6.3"
---

## Hva dette er

1.6.3 er 1.6.2 også på arm64. En Raspberry Pi og hver annen arm-maskin får nå utgaven amd64-maskiner allerede har, med Credential vault og Safe writes navngitt på hver skjerm og i hvert språk. Koden er 1.6.2s, chartet endrer bare versjonen sin, og hver innstilling, rute, skjerm og verktøy er det 1.6.2 har.

## Oppgradere, og gå tilbake

Ingen migreringer. Kjør `helm upgrade` til 1.6.3, eller la `:stable` rulle Quadlet-enhetene. Å sette 1.6.2 tilbake er trygt, fordi ingenting i databasen endret seg.

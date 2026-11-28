---
title: "Utgivelsesnotater: HotLoop Cascade 1.6.1"
description: "Hva HotLoop Cascade 1.6.1 inneholder, hva som endres ved oppgradering og hva du bør lese før du rører et anlegg i drift."
sidebar:
  label: "1.6.1"
---

## Hva dette er

1.6.1 er 1.6.0 også på arm64. En Raspberry Pi og alle andre arm-maskiner får nå utgivelsen amd64-maskiner allerede hadde. Koden er 1.6.0 sin, chartet endrer bare versjonen sin, og hver innstilling, rute, skjerm og hvert verktøy er det 1.6.0 har, inkludert godkjenninger, AI-trinn, Git, beskyttede instanser og kontakter.

## Oppgradere, og gå tilbake

Ingen migreringer. Kjør `helm upgrade` til 1.6.1, eller la `:stable` rulle Quadlet-enhetene. Å sette 1.6.0 tilbake er trygt, fordi ingenting i databasen endret seg.

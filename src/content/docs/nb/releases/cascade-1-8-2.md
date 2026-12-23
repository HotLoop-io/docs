---
title: "Utgivelsesnotater: HotLoop Cascade 1.8.2"
description: "Hva HotLoop Cascade 1.8.2 inneholder, hva som endres ved oppgradering og hva du bør lese før du rører et anlegg i drift."
sidebar:
  label: "1.8.2"
---

## Hva dette er

1.8.2 er 1.8.1 også på arm64. En rimelig boks og hver annen arm-boks får nå utgivelsen amd64-bokser allerede har: MCP-klienten som tilbyr ML-KEM-1024 med P-384 som sin eneste postkvantum-utveksling.

## Oppgradere, og gå tilbake

Ingen migreringer. `helm upgrade` til 1.8.2, eller la `:stable` rulle Quadlet-enhetene. Å sette 1.8.1 tilbake er trygt, fordi ingenting i databasen endret seg.

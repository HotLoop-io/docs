---
title: "Utgivelsesnotater: HotLoop Cascade 1.8.1"
description: "Hva HotLoop Cascade 1.8.1 inneholder, hva som endres ved oppgradering og hva du bør lese før du rører et anlegg i drift."
sidebar:
  label: "1.8.1"
---

## Hva dette er

1.8.1 gjør MCP-klientens tilkoblinger så sterke som de kan bli. Når en workflow kaller en annen MCP-server over TLS, tilbyr Cascade nå ML-KEM-1024 med P-384 som postkvantum-nøkkelutveksling og dropper de mindre hybridene, så en server møter enten den sterkeste utvekslingen, eller tilkoblingen bruker de klassiske kurvene. MCP-siden sier det samme.

## Oppgradere, og gå tilbake

Ingen migreringer. `helm upgrade` til 1.8.1, eller la `:stable` rulle Quadlet-enhetene. Å sette 1.8.0 tilbake er trygt, fordi ingenting i databasen endret seg.

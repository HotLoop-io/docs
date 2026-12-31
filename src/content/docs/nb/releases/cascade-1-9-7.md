---
title: "Utgivelsesnotater: HotLoop Cascade 1.9.7"
description: "Hva HotLoop Cascade 1.9.7 inneholder, hva som endres ved oppgradering og hva du bør lese før du rører et anlegg i drift."
sidebar:
  label: "1.9.7"
---

## Hva dette er

1.9.7 er 1.9.6 også på arm64. Hver arm-boks får nå det amd64-boksene allerede har. Cascade åpnes i EmberNet-dashbordet med innloggingen du allerede har, og ingen skriver et passord to ganger.

## Oppgradere, og gå tilbake

Ingen migreringer. `helm upgrade` til 1.9.7, eller la `:stable` rulle Quadlet-enhetene. Å sette 1.9.6 tilbake er trygt, fordi ingenting i databasen endret seg.

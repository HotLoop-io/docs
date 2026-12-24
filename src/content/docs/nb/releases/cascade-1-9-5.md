---
title: "Utgivelsesnotater: HotLoop Cascade 1.9.5"
description: "Hva HotLoop Cascade 1.9.5 inneholder, hva som endres ved oppgradering og hva du bør lese før du rører et anlegg i drift."
sidebar:
  label: "1.9.5"
---

## Hva dette er

Med 1.9.5 fungerer et volum montert på /data uten videre. Bildet holder dataene sine i /data, så databasen, nøkkelen og filene havner på volumet du ga det, uten noen innstilling å huske.

## Hva som er endret

- **Data i /data som standard.** Bildet eier /data for brukeren uten rettigheter, så et navngitt volum eller en montert mappe der rommer alt uten HOTLOOP_CASCADE_DATA_DIR.
- **Eksisterende installasjoner beholder dataene sine.** En installasjon med databasen eller nøkkelen i den gamle mappen under hjemmekatalogen leser dem videre, og HOTLOOP_CASCADE_DATA_DIR gjelder fortsatt først når du setter den.
- **Identitetssiden.** SCIM-oppdagelsesdokumentet navngir identitetssiden på hotloop.io/docs, som svarer 200.

## Oppgradere, og gå tilbake

Ingen migreringer. `helm upgrade` til 1.9.5, eller la `:stable` rulle Quadlet-enhetene. Å sette 1.9.4 tilbake er trygt, fordi ingenting i databasen endret seg.

---
title: "Utgivelsesnotater: HotLoop Cascade 1.9.6"
description: "Hva HotLoop Cascade 1.9.6 inneholder, hva som endres ved oppgradering og hva du bør lese før du rører et anlegg i drift."
sidebar:
  label: "1.9.6"
---

## Hva dette er

1.9.6 åpner Cascade inni EmberNet-dashbordet med innloggingen du allerede har. Dashbordet går god for deg ved hver forespørsel, så ingen skriver et passord to ganger.

## Hva som er endret

- **Innlogging fra dashbordet.** Gi Cascade dashbordets offentlige nøkkel, så sjekker det den signerte headeren dashbordet sender. Dashbordrollen din blir Cascade-rollen din, og en endring i dashbordet gjelder fra neste forespørsel.
- **Én sjekk i hele HotLoop.** Gateway, Flow og Cascade verifiserer dashbordets token med samme kode, så en rettelse når alle tre.
- **Åpnes i dashbordets ramme.** Med innlogging fra dashbordet slått på lastes redigeringssidene inni dashbordet. Alt annet i innholdspolicyen er som det var.
- **Chart-verdier.** Chartet tar imot den offentlige nøkkelen i `embernetSignin`, monterer den og forteller dashbordet at det logger folk inn.
- **Ved siden av de andre innloggingene.** Lokale kontoer, OIDC, LDAP, SAML og SCIM fungerer akkurat som før.

## Oppgradere, og gå tilbake

Ingen migreringer. `helm upgrade` til 1.9.6, eller la `:stable` rulle Quadlet-enhetene. Å sette 1.9.5 tilbake er trygt, fordi ingenting i databasen endret seg.

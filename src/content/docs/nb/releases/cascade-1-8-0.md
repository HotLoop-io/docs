---
title: "Utgivelsesnotater: HotLoop Cascade 1.8.0"
description: "Hva HotLoop Cascade 1.8.0 inneholder, hva som endres ved oppgradering og hva du bør lese før du rører et anlegg i drift."
sidebar:
  label: "1.8.0"
---

## Hva dette er

1.8.0 gir editoren et ordentlig tastatur. Trykk Ctrl+K (Cmd+K på Mac) fra hvilken som helst skjerm, så tar en palett deg til Workflows, Executions, Insights, Variables, Credentials, Projects eller hvilken som helst innstillingsside ved å skrive noen få bokstaver. Trykk / for å hoppe til søkefeltet på skjermen du er på. Trykk ?, så vises hver tast skjermen forstår, på ditt språk.

## Å jobbe med en workflow fra tastene

Klikk på et steg og kopier, klipp ut eller lim det inn med Ctrl+C, Ctrl+X og Ctrl+V. Kopien går til den ekte utklippstavlen din, så den kan limes inn i en annen workflow. Ctrl+D dupliserer steget ved siden av originalen. Ctrl+Z angrer, Ctrl+Shift+Z og Ctrl+Y gjør om, og en byge med skriving er ett steg tilbake, ikke én bokstav. Piltastene dytter det valgte steget, med Shift for et større hopp. Delete fjerner det, Ctrl+S lagrer, og Escape slipper utvalget.

## Escape lukker det som ligger øverst

Menyen Settings og paletten lukkes med Escape og setter fokus tilbake på knappen du åpnet dem fra. Ingenting av dette utløses mens du skriver i et felt, og ingen nettlesersnarvei tas.

## Oppgradere, og gå tilbake

Ingen migreringer. `helm upgrade` til 1.8.0, eller la `:stable` rulle Quadlet-enhetene. Å sette 1.7.3 tilbake er trygt, fordi ingenting i databasen endret seg. Lisensteksten i avbildet har nå delen om beskyttet materiale, med samme ordlyd som resten av HotLoop.

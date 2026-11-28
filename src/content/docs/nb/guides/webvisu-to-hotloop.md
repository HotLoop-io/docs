---
title: "Konverter CODESYS WebVisu til HTML5"
description: "Konverter CODESYS WebVisu til HTML5 i HotLoop: eksporter visualiseringen fra IDE-en og importer den som en Glass-skjerm på de samme PLS-variablene."
sidebar:
  label: "WebVisu til HotLoop"
---

Operatørene dine har allerede en CODESYS-skjerm. Slik konverterer du CODESYS WebVisu til HTML5: du kjører skjermen i HotLoop, i hvilken som helst nettleser og utenfor runtimen, på de samme PLS-variablene.

## Før du begynner

HotLoop må lese PLS-en. [HotLoop for CODESYS](/nb/codesys/overview/) gjør det gjennom runtimens egen OPC UA-server, uten at noe installeres i CODESYS. PLS-en publiserer variablene med en Symbol Configuration i IDE-en, og skjermen leser dem med navnene programmereren ga dem.

## 1. Eksporter fra IDE-en

Velg visualiseringen i prosjekttreet og bruk **Prosjekt, Eksporter**, som skriver en `.export`-fil. Ikke bruk **Eksporter PLCopenXML**, som ikke har noen visualisering i seg, og HotLoop sier fra hvis du velger den. En TwinCAT `.TcVIS`-fil går gjennom den samme konverteren.

## 2. Les filen

På Glass-skjermen velger du **Importer**, velger `.export`-filen og trykker **Les filen**. Før noe lagres, forteller den deg:

- visualiseringen den fant, og spør hvilken hvis filen har flere,
- hver tag skjermen leser som denne installasjonen ikke har,
- **verdt å se på**: hvert element den ikke kunne legge på skjermen, med årsaken.

## 3. Koble variablene

Variablene kommer som `plc/<GVL>.<variable>`. Koble enheten `plc` til HotLoop-enheten PLS-en står på, så flytter alle taggene seg samtidig, eller koble dem én og én.

## 4. Importer

Ingenting lagres før ingenting er i veien. En knapp eller et settpunkt på en tag som ikke er markert som skrivbar, avvises, på samme måte som i en bygging, så skjermen har aldri en kontroll som skriveporten ville avvist.

## Det du får

Avlesninger, etiketter, lamper, brytere, knapper, målere og rørene og beholderne bak dem kommer med, hvert element på sin pikselplass og skjermen tegnet som ett skalert bilde, så den holder formen på et veggpanel og på en telefon. Invisible- og Toggle color-variabler blir regler på symbolene. [CODESYS-skjermimport](/nb/iot/codesys-screen-import/) har hele tabellen og listen over det som ikke kommer med, sagt på én linje hver i importen og aldri droppet i det stille.

## Deretter

Åpne skjermen, sjekk avlesningene mot anlegget og legg settpunkt- og knappekortene der operatørene dine venter dem. Herfra er en importert skjerm og en håndbygd skjerm like: den eksporteres som en [skjermfil](/nb/iot/screen-file/), får en versjon ved hver lagring og går til en annen installasjon på samme måte.

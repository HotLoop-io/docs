---
title: "Konverter CODESYS WebVisu til HTML5"
description: "Konverter CODESYS WebVisu til HTML5 i HotLoop: eksporter visualiseringen fra IDE-en og importer den som en Glass-skjerm på de samme PLS-variablene."
sidebar:
  label: "WebVisu til HotLoop"
---

Operatørene dine har allerede en CODESYS-skjerm. Konverter CODESYS WebVisu til HTML5 og kjør skjermen i HotLoop, utenfor runtimen, på de samme PLS-variablene. Den åpnes i alle nettlesere.

## Før du begynner: la HotLoop lese PLS-en

[HotLoop for CODESYS](/nb/codesys/overview/) leser PLS-en gjennom runtimens egen OPC UA-server, uten at noe installeres i CODESYS. PLS-en publiserer variablene med en Symbol Configuration i IDE-en. Skjermen leser dem med navnene programmereren ga dem.

## 1. Eksporter fra IDE-en

Velg visualiseringen i prosjekttreet og bruk **Project, Export**, som skriver en `.export`-fil. **Export PLCopenXML** inneholder ingen visualisering, og HotLoop sier fra hvis du velger den. En TwinCAT-fil `.TcVIS` går gjennom den samme konverteren.

## 2. Les filen og se hva som kommer inn før noe lagres

På Glass-skjermen velger du **Importer**, velger `.export`-filen og trykker **Les filen**. Før noe lagres, forteller den deg:

- visualiseringen den fant, og spør hvilken hvis filen har flere,
- hver tag skjermen leser som denne installasjonen fortsatt trenger,
- **Verdt et blikk**: hvert element som ble utelatt fra skjermen, med årsaken.

## 3. Knytt PLS-variablene til taggene dine i ett grep

Knytt enheten `plc` til HotLoop-enheten PLS-en din sitter på, så flytter alle taggene seg. Du kan også knytte dem én og én. Variablene kommer inn som `plc/<GVL>.<variable>`.

## 4. Importer når ingenting står i veien

Ingenting lagres før ingenting står i veien. En knapp eller et settpunkt på en tag som ikke er merket skrivbar, avvises, på samme måte som i et bygg. Skjermen har aldri en kontroll som skriveporten ville avvist.

## Dette får du: hele skjermen, på pikselen riktig sted

Visninger, etiketter, lamper, brytere, knapper, målere og rørene og beholderne bak dem kommer med. Hvert element står på pikselen riktig sted, og skjermen tegnes som ett skalert bilde. Den beholder formen på et veggpanel og på en telefon. Variabler for usynlighet og fargeskifte blir regler på symbolene. [CODESYS-skjermimporten](/nb/iot/codesys-screen-import/) har hele tabellen og listen over det som ikke kommer med. Importen sier fra om hvert enkelt i én linje og dropper aldri noe i stillhet.

## Åpne deretter skjermen og gjør den til din

Åpne skjermen. Sammenlign visningene med anlegget, og plasser så settpunkt- og knappekortene der operatørene dine forventer dem. Herfra er en importert skjerm og en håndbygd skjerm det samme. Hver eksporteres som en [skjermfil](/nb/iot/screen-file/) og får en versjon ved hver lagring. Hver går til en annen installasjon på samme måte.

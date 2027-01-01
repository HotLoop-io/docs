---
title: "LabVIEW-alternativer: importer VI-ene dine"
description: "LabVIEW-alternativer som leser VI-ene dine: importer VI-en, kjør benken på diagrammet og åpne panelet på en telefon. HotLoop FlowLab er gratis å starte med."
sidebar:
  label: "Import av LabVIEW VI"
---

Du har LabVIEW-programmer, og FlowLab kjører den samme typen testbenk. Importer en VI, så åpner FlowLab den og lister hva som er i den og hva som fortsatt trenger hånden din. Du starter fra VI-ens egen kobling, aldri fra en blank side.

## Gjør LabVIEWs jobb på et anlegg du eier

Du vil ha LabVIEWs jobb på fabrikkgulvet. HotLoop er kompatibel med LabVIEW og gjør den samme jobben. Det kobler til maskinen, beholder historikken og legger en skjerm i nettleseren. [Sett opp en gratis demo](https://hotloop.io/free-demo/).

## LabVIEW-alternativer som tenker i dataflyt

I et FlowLab-diagram kjører hver node én gang, når hver koblet inngang har en verdi. To noder uten ledning mellom seg kjører samtidig. Slik tenker en benk: les en enhet, tolk den, sjekk at den er stabil, vis den, skriv den ned.

While- og for-løkker bærer en verdi fra én runde til neste. En feil går på en egen ledning. En kjørelinje gir deg highlight execution, prober, brytepunkter og enkeltsteg. FlowLab har 37 egne node-typer.

[Åpne FlowLab i dokumentasjonen.](/nb/flow/flowlab/)

## Ta med LabVIEW-VI-ene dine og behold koblingen

Importer en .vi, så åpner FlowLab den som en diagramfane med VI-ens egne ledninger. Du får konstantene med verdiene sine og hver frontpanel-terminal som en kontroll eller en indikator. Kall til andre VI-er kommer med navn, og løkker og case-strukturer kommer med innholdet sitt.

Alle 425 VI-ene i NIs MIT-lisensierte ikonredigerer gikk gjennom leseren. Antallet ledninger stemte med den uavhengige referanseleseren på hver eneste. En primitiv kommer som en navngitt node, koblet der den var. Bytt den mot FlowLab-noden som gjør den samme jobben, så kjører diagrammet. Importdialogen lister hva som kom med før noe legges til.

[Importer en LabVIEW VI, trinn for trinn.](/nb/guides/labview-vi-import/)

## Importer en VI fra Flow-editoren eller admin-API-et

I Flow-editoren velger du **Importer** og velger `.vi`-filen. Dialogen lister hvert gap, og ingenting legges til før du trykker **Importer**. Å lese en VI lagrer og deployer ingenting.

Over admin-API-et kaller du `POST /flows/import-vi` med filens navn og VI-en som base64. En agent kaller verktøyet `import_vi`.

## Se nøyaktig hva som kommer med

- VI-ens beskrivelse og versjonen av LabVIEW som lagret den.
- Navnene på frontpanelet, i den rekkefølgen filen har dem.
- Blokkdiagrammet, som en FlowLab-diagramfane med VI-ens egne ledninger.
- Konstanter med verdiene lest etter type, og hver frontpanel-terminal som en kontroll eller en indikator.
- Kall til andre VI-er med navn, løkker og case-strukturer, og diagrammet til hver struktur som en egen fane.
- Frie etiketter og kommentarer på diagrammet.

Resultatet kommer som flyter. En kommentar på den første sier alt dette, så en importert VI aldri går for å være et diagram du har tegnet.

## Det du fullfører for hånd

LabVIEW nummererer primitivene sine, og tabellen over hva hvert nummer gjør, blir værende inne i LabVIEW. En primitiv kommer som en navngitt LabVIEW-node, koblet der den var. Bytt den mot FlowLab-noden som gjør den samme jobben, så kjører diagrammet. Feillisten navngir hver enkelt.

FlowLab gjetter aldri i stedet. Et gjett gir tall som ser riktige ut og ikke er det, det verste svaret på en testbenk.

Hver gang lister dialogen hva leseren lar stå urørt:

- innstillingene inne i nodene,
- standardverdiene, områdene og formatene til frontpanelets kontroller,
- utformingen av frontpanelet,
- innholdet i VI-ene den kaller.

Hver kalte VI er en egen fil, så importer den også.

## Bevis: Leseren kjørte over 425 ekte VI-er

Leseren kjørte over alle 425 VI-ene i NIs MIT-lisensierte ikonredigerer, lagret av LabVIEW. På hver eneste er antallet ledninger lik antallet signaler den uavhengige pylabview-leseren finner i samme fil. Ingen ledning mangler kilde eller eier, og ingen VI avvises. [FlowLab](/nb/flow/flowlab/) har resten av diagrammodellen. [Flow-hurtigstarten](/nb/flow/quick-start/) gir deg en runtime å importere til.

## Svar på spørsmålene testingeniører stiller først

### Hva er de beste LabVIEW-alternativene for en testbenk?

HotLoop FlowLab beholder VI-ene dine og tegner dataflyten i en nettleser. Det importerer en .vi, kjører på Linux og skriver en TDMS-logg du åpner med NIs egne verktøy.

### Kan FlowLab åpne en LabVIEW VI?

Ja. Velg .vi-en i Importer-dialogen i Flow-editoren. FlowLab leser frontpanel-navnene og blokkdiagrammet. Det omfatter konstanter, terminaler, kall til andre VI-er, løkker, case-strukturer og ledningene mellom dem. Det lister hva som kom med før noe legges til.

### Finnes det et gratis LabVIEW-alternativ for Linux?

Ja. FlowLab kjører på Linux og åpnes i en nettleser. Bruk av HotLoop hjemme er gratis, og det samme gjelder skoler, ideelle organisasjoner og offentlige organer. Forretningsbruk går gjennom EmberNET, der det også er gratis.

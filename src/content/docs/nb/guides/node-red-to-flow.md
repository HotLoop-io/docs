---
title: "Node-RED-alternativer som kjører flytene dine"
description: "Node-RED-alternativer som kjører flows.json: HotLoop Flow legger til tak på hver kø, deployloggføring, sporing og ferdige Glass-skjermer."
sidebar:
  label: "Fra Node-RED til Flow"
---

Du bygde det i Node-RED, og det fungerer. Kjør den samme flows.json i HotLoop Flow. Du ser ved skrivebordet hva som trenger hånden din, før en linje forteller deg det.

## Et Node-RED-alternativ du kan ta i produksjon

Wildveksten i Node-RED koster deg. HotLoop tar de samme tilkoblingene inn i et system du eier, med 20 innebygde drivere og HotLoop Glass-skjermer. [Sett opp en gratis demo](https://hotloop.io/free-demo/).

## Et Node-RED-HMI du kan ta i produksjon

Du har bygd flytene, og nå trenger du et Node-RED-HMI som holder i produksjon. HotLoop Glass er det HMI-et. [Sett opp en gratis demo](https://hotloop.io/free-demo/).

## Node-RED-alternativer som beholder flytene dine

Flow leser Node-REDs v1 flows.json, den flate JSON-tabellen bak hver Node-RED-eksport og hver oppføring i flytbiblioteket. Pek den på filen din, så kjører den. En node-type som er ukjent for denne versjonen, overlever lasting og lagring med alle egenskaper intakte. Du kan kjøre en flyt her og levere den tilbake til Node-RED etterpå.

Vi kjørte Node-REDs egne 62 innspilte eksempelflyter gjennom begge runtimene. Flow gir det Node-RED gir på alle 62. Flow lister hver node det hopper over før du deployer, så hver overraskelse skjer ved skrivebordet ditt.

[Les migreringsguiden.](/nb/flow/migrating-from-node-red/)

## Et Node-RED-HMI som kommer ferdig

Et Node-RED-HMI betyr at du bygger skjermen selv. Glass-kort kommer ferdige: målere, trender, skriveknapper og alarmlister. Én layout foldes fra en panel-PC til en telefon. Hver skriving en knapp gjør, møter Safe writes, så skjermen aldri styrer en maskin av seg selv.

[Se hvordan Glass fungerer.](https://hotloop.io/features/#glass)

## 1. Ta flytfilen

Flow leser Node-REDs v1 `flows.json`, den flate JSON-tabellen bak hver Node-RED-eksport og hver oppføring i flytbiblioteket. Den laster og lagrer byte for byte, så filen i git forblir den samme når en pod starter på nytt. En endring av én egenskap er en diff på én linje.

## 2. Kjør importrapporten

```bash
hotloop-flow import flows.json
```

Rapporten lister hver node-type i filen, også de inne i subflyter. Den deler dem inn i støttet, delvis støttet med gapet beskrevet og ikke støttet. En node som peker på en manglende eller feil type konfigurasjonsnode, nevnes med ID-en den lette etter.

## 3. Les gapene mot kompatibilitetsmatrisen

Hver node sier hvordan den står seg mot Node-RED: full, delvis, avvikende eller bare i Flow. En test får bygget til å feile hvis en node hevder delvis kompatibilitet uten å liste hva som mangler. Hele matrisen er [Node-RED-kompatibilitet](/nb/flow/compatibility/).

Avvikene er bevisste. Hver mottaker ved en fan-out får sin egen kopi. `exec`-noden kjører fra en tillatelsesliste uten shell, og filnodene er avgrenset. Hver kø har et tak, slik [Mottrykk, synlig](/nb/flow/back-pressure/) forklarer.

## 4. Behold community-nodene et anlegg er avhengig av

Flow kjører Node-RED-typene for Modbus, dashboard (tegnet som HotLoop Glass), PostgreSQL og e-post nativt i Go. Hver beholder sitt eget typenavn, og en flyt som bruker dem, lastes og kjører uendret.

Andre community-noder trenger Node.js fordi de er npm-pakker. Hver enkelt feiler for seg selv, med typen oppgitt, og resten av flyten starter. For det du skriver selv, tar [signerte WebAssembly-plugins](/nb/flow/plugins/) plassen til en npm-pakke.

## 5. Ta med påloggingsdataene dine og sett administratorkontoen

Node-REDs `flows_cred.json` importeres skrivebeskyttet. Alt som leses på den måten, krypteres på nytt med autentisert kryptering neste gang du lagrer. Sett administratorkontoen og påloggingshemmeligheten Flow trenger før første oppstart, slik [hurtigstarten](/nb/flow/quick-start/) viser.

## 6. Sjekk tidsplanene, JSONata og Link Call, og deployer så

- **Tidsplaner.** En Inject på crontab utløses samme minutt som Node-REDs ville gjort. Det ble kontrollert mot 22 620 utløsninger i seks tidssoner, på begge sider av reelle klokkeendringer.
- **JSONata.** Flows egen motor består 1 673 av de 1 686 publiserte testtilfellene. De 13 som feiler, er festet i en test med årsaken til hver. `$moment` forteller deg hva du skal bruke i stedet for å feile i stillhet.
- **Link Call.** Den fungerer, med returmodusen til Link Out.

Deretter deployer du. Deployen viser endringen på lerretet og i ord. Den ber om et notat og beholder en oppføring du kan sammenligne og rulle tilbake. [Ta med Node-RED-flytene dine](/nb/flow/migrating-from-node-red/) har den lange versjonen av hvert trinn. [Installer HotLoop Flow](/nb/flow/install/) får en runtime i gang.

## Svar på spørsmålene kjøpere stiller først

### Hva er det beste Node-RED-alternativet for industriell automasjon?

HotLoop Flow beholder flytene dine. Det kjører den samme flows.json. Det legger til et tak på hver kø, en oppføring for hver deploy, sporing, avspilling og en forseglet Function-node.

### Kan jeg importere Node-RED-flytene mine til HotLoop Flow?

Ja. Flow leser den flate flows.json som hver Node-RED-eksport er skrevet i, og kjører den. En fil lastes og lagres byte for byte, så en endring av én egenskap forblir en diff på én linje i git.

### Finnes det et Node-RED-HMI som fungerer rett ut av esken?

Ja. HotLoop Glass gir deg målere, trender, skriveknapper og alarmlister som ferdige kort, så du slipper å bygge skjermen. Hver skriving går gjennom Safe writes.

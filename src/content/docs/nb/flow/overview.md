---
title: "Flow: koble, og gjennomgå som kode"
description: "En visuell flytmotor for fabrikkgulvet i én Go-binær, med tak på hver kø, gjennomgåbare utrullinger og dine Node-RED-flyter lastet uendret."
---

**Koble anlegget. Se det over som kode.**

Flytmotoren din skal aldri være grunnen til at en linje blir stille. HotLoop Flow er en visuell flytmotor skrevet i Go. Du kobler sensorer, brokere, PLS-er og databaser sammen på et lerret, og Flow kjører koblingene i én statisk binærfil. Binærfilen passer på en rimelig boks. Planleggeren holder gang i det hele når en sensor snakker raskere enn det som leser den.

## Node-RED-alternativer og LabVIEW-alternativer

### Et Node-RED-alternativ du kan sette i produksjon

Node-RED-villveksten koster deg. HotLoop tar de samme forbindelsene inn i et system du eier, med 19 innebygde drivere og HotLoop Glass til skjermene. [Prøv HotLoop gratis](https://hotloop.io/docs/flow/install/).

### Node-RED-HMI du kan sette i produksjon

Du har bygget flytene. Nå trenger du en Node-RED-HMI som holder i produksjon. HotLoop Glass er den HMI-en. [Prøv HotLoop gratis](https://hotloop.io/docs/flow/install/).

### Samme jobb, på et anlegg du eier

Du vil ha LabVIEWs jobb på produksjonsgulvet. HotLoop er kompatibel med LabVIEW og gjør den samme jobben: kobler til maskinen, beholder historikken og legger en skjerm i nettleseren. [Prøv HotLoop gratis](https://hotloop.io/docs/flow/install/).

[Node-RED-alternativer](https://hotloop.io/node-red-alternative/) beholder din `flows.json`, og [LabVIEW-alternativer](https://hotloop.io/labview-alternative/) starter fra dine VI-er i FlowLab. Begge leser anlegget du allerede driver.

Dette får du ut av det en dårlig natt:

- **Hver kø har et tak, og Flow teller hver melding som ikke får plass.** En rask sensor foran en treg historian hoper seg opp, blokkerer eller forkaster etter policyen du valgte. Hver nodes kølengde, toppverdi og antall forkastede vises i en graf, så du ser det komme.
- **Når historianen er nede en time, venter målingene dine på disk.** Merk en kobling som varig, og når noden bak slutter å ta imot meldinger, går de til disk i rekkefølge. De er der fortsatt etter en `kill -9`. Mens noden er frisk, skrives ingenting. [Lagre og videresende](/nb/flow/store-and-forward/) ble bevist mot en ekte InfluxDB som stod stoppet i ti minutter.
- **Hver node kjører for seg selv.** Én goroutine per node, så en Function-node som tygger på en stor nyttelast, koster deg én kjerne. Redigeringsvinduet og alle andre flyter på boksen går videre.
- **Flytfilen leses som kode du kan gjennomgå.** Den lastes og lagres byte for byte, så en endring i én egenskap er en diff på én linje. Hver lagring er atomisk, med tre sikkerhetskopier bak seg. Hver utrulling er [en post](/nb/flow/deploys/): hvem, når, hvorfor og de nøyaktige bytene. Hvilke som helst to av dem kan [sammenlignes node for node](/nb/flow/deploys/#diffen-leses-som-en-gjennomgang), i API-et, på kommandolinjen og i `git diff`. Hver enkelt kan [rulles tilbake](/nb/flow/deploys/#sett-det-tilbake), legitimasjon inkludert.
- **Den starter låst.** Flow starter bare med autentisering satt opp, så et åpent redigeringsvindu er aldri standard. `exec`-noden leveres avslått, mens filnodene er stengt inne i datakatalogen. Legitimasjon er AES-256-GCM under en Argon2id-nøkkel.

De eksisterende Node-RED-flytene dine lastes uendret, så [Flow-importen](/nb/flow/migrating-from-node-red/) gir dem de samme takene, gjennomgåbare utrullingene og den låste starten. Koble anlegget, gjennomgå det som kode, og hold det i gang gjennom et historian-avbrudd eller en sensorflom.

Gjeldende utgivelse er `2.23.2`. Avbildet er `ghcr.io/hotloop-io/hotloop-flow:2.23.2` for amd64 og arm64, Helm-repoet er `https://hotloop.io/hotloop-flow/`, og [Rulle ut Flow](/nb/flow/deploying/) dekker Kubernetes, Podman og Quadlet. Det har 117 nodetyper for meldinger og 39 for FlowLab-diagrammer. Hjemmebruk er gratis, og det samme gjelder skoler, ideelle organisasjoner og offentlig sektor. Bruk gjennom EmberNET, HotLoops premier-utrullingsplattform, er uten begrensninger, forretningsbruk inkludert, under HotLoop Source License Agreement.

## Tallene

Hvert tall nedenfor er en absolutt måling du kan gjenta på din egen maskinvare. Tre kjøringer hver, og området er det som skrives ut.

| Mål | Resultat |
|---|---|
| Binær, linux/amd64, statisk | **41.7 MB** |
| Image, amd64 | **45.64 MB** |
| Fra start til første besvarte forespørsel | **0.05 s** |
| RSS, uten last | **16.4 til 16.7 MiB** |
| RSS, topp under HTTP-lasten under | **26.4 til 28.5 MiB** |
| HTTP, flyt med fem noder, 8 forbindelser | **13.0k til 15.3k req/s** |
| HTTP-latens p50 / p99 | **0.39 til 0.41 ms / 1.78 til 4.03 ms** |
| Motor, kjede med fem noder, uten I/O | **2.20 til 3.11 µs per melding**, 3.9 KB allokert |

HTTP-raden går gjennom hele HTTP-stakken, fordi det er det en klient av flyten din ser. Under metning lager hver kjøretid kø, og køen setter halen, så p99 flytter seg mer enn p50 mellom kjøringene.

### Resultater på en rimelig ARM64-boks

Den samme flyten og de samme kommandoene ble kjørt 2026-10-22 på et rimelig ARM-kort (8 GB, fire Cortex-A76-kjerner) med klokka begrenset til 2.0 GHz. Det kjørte det publiserte arm64-bildet `2.2.0` som en pod, alene på noden bortsett fra klustertjenestene. Hvert resultat er tre kjøringer, med området skrevet ut.

| Mål | Resultat |
|---|---|
| Fra start til første besvarte forespørsel | **0.10 til 0.46 s** |
| RSS, uten last | **88.0 til 88.3 MiB** |
| RSS, topp under HTTP-lasten | **40.3 til 40.5 MiB** |
| HTTP, flyt med fem noder, 8 forbindelser, 30 s | **13.2k til 13.4k req/s** |
| HTTP-latens p50 / p99 | **0.48 ms / 2.72 til 2.78 ms** |
| Motor, kjede med fem noder, uten I/O | **7.74 til 8.15 µs per melding**, 4.0 KB allokert |
| HTTP, samme kommando holdt i 600 s | **11.4k req/s**, p50 0.58 ms, p99 3.00 ms |

Holdt på full last i 600 sekunder leverte kortet fortsatt 11.4k forespørsler i sekundet. Det nådde den myke temperaturgrensen på under et minutt og strupet farten fra omtrent to minutter inn. Resten av tiden gikk det på 83 til 86 C med klokka på 1.5 til 1.7 GHz. [Benchmark-siden](/nb/flow/benchmarks/#resultater-på-en-rimelig-arm64-boks) har hele kjøringen på kortet.

[Referansetestsiden](/nb/flow/benchmarks/) har metoden og de målte grensene.

Skal du bruke den i et anlegg? [Bruke HotLoop i en bedrift](/nb/business/) dekker lisensen og hvordan du når oss.

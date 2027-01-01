---
title: "Slik installerer du HotLoop Transmitter"
description: "Installer biblioteket i CODESYS-biblioteksdepotet, legg det til i prosjektet og løs enhver blokkfeil med tabellen."
---

Du trenger CODESYS 3.5 SP22 eller nyere og en runtime der målet har komponentene SysSocket og SysTimeRtc. CODESYS Control-runtimene for Linux SL har begge. SysTimeRtc er nytt i 1.1.0 og gir tidsstempelet.

## Installer alt i ett steg med CODESYS Installer

Siden 1.1.0 følger også `HotLoopTransmitter-1.3.0.package` med utgivelsen, og du finner den på https://hotloop.io/hotloop-transmitter/1.3.0/HotLoopTransmitter-1.3.0.package. Installer den med CODESYS Installer i IDE-en: Tools, CODESYS Installer. Eller hopp over vinduet og bruk kommandolinjen, `PackageManagerCLI.exe --profile="<your profile>" --install=<file>.package --targetProfiles="<your profile>"`. Installeren legger biblioteket i biblioteksdepotet til den profilen, under selskapet HotLoop. Gå deretter til trinn 3 nedenfor. Pakken er det samme biblioteket som `.library`-filen, i en ZIP som Installeren leser, så begge veier gir samme bibliotek.

## Installer fra biblioteksfilen, trinn for trinn

1. Last ned `HotLoopTransmitter-1.3.0.library` fra https://hotloop.io/hotloop-transmitter/1.3.0/HotLoopTransmitter-1.3.0.library, og kontroller den mot `SHA256SUMS` i samme mappe (`sha256sum -c SHA256SUMS`).
2. I CODESYS IDE: Tools, Library Repository, Install, velg filen. Den ligger nå i arkivet under firmaet HotLoop.
3. Åpne Library Manager for applikasjonen i prosjektet ditt, Add Library, og velg HotLoop Transmitter. SysSocket, SysTimeRtc og grensesnittbibliotekene deres følger med som avhengigheter og trenger ingenting fra deg.
4. Deklarer en `HLTX.FB_HLTX_Publisher`, legg til feltene dine, og kall den hver syklus (README har eksempelet).
5. Last ned til kontrolleren. Målet må kunne nås fra kontrollerens nettverk; for multicast må bryterne i nettverket føre gruppen videre.

Filen `.compiled-library` er det samme biblioteket uten kildekoden. Installer den for å holde Structured Text skjult i Library Manager. Den ligger i samme mappe, som `HotLoopTransmitter-1.3.0.compiled-library`.

Enhver UDP-lytter på målporten viser hva som kommer inn. Et lite Go-program fungerer fint, fordi det lytter på en port eller blir med i en multicast-gruppe. Det skriver ut hver datagram som én JSON-linje med hex.

## Legg til HotLoop Alarms for PLS-ens egne alarmer

Siden 1.2.0 ligger også `HotLoopAlarms-1.0.0.0.library` og `HotLoopAlarms-1.0.0.0.compiled-library` i samme mappe. De er biblioteket for en PLS-s egne alarmer. Installer en av dem på samme måte som Transmitter-biblioteket og legg den til i applikasjonens Library Manager. Prosjektet trenger en Alarm Configuration, og HotLoop 4.23.6 og nyere leser blokken.

## Løs en blokkfeil med tabellen

| `eError` | Betydning | Gjør |
|---|---|---|
| `NoFields` | ingen felt ble lagt til | kall en `Add`-metode før du aktiverer |
| `BadInterval` | `tPublishingInterval` er under 1 ms | sett den |
| `BadAddress` | `sDestination` er ikke en IPv4-adresse med punktum | rett den |
| `SocketCreate`, `SocketOption` | kjøretiden avviste et socketkall; `diLastSocketResult` har koden | blokken prøver på nytt selv etter `tRetry` |
| `TooBig` | feltene får ikke plass i 1472 byte | publiser færre, eller bruk to publishere med ulike writer id |
| `BadField` | en lagret adresse ble slettet | `Clear()` og legg til feltene på nytt |

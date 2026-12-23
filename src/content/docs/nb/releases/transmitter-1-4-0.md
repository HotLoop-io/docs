---
title: "Utgivelsesnotater: HotLoop Transmitter 1.4.0"
description: "Se hvor lenge hver oppgave i hver CODESYS-kjøretid bruker, fra én blokk i programmet. Nåværende, gjennomsnitt, lengste og jitter, på skjermen i EmberCORE."
---

## Nytt

- FB_HLTX_TaskInfo leser en oppgaves egen statistikk inn i vanlige variabler, tallene CODESYS' oppgavemonitor viser.

- Gi instansen navnet `HLTX_Task<name>`, så beholder HotLoop for CODESYS den uten endring i profilen.

- EmberCORE viser hver oppgave under syklustidene til kjøretiden: nåværende, gjennomsnittlig og lengste syklus, og jitter.

- Et prosjekt på 1.3.0 oppfører seg som før. Blokken er bare der når du deklarerer den.

Du ser nå hvor lenge hver oppgave i hver CODESYS-kjøretid bruker, uten en trace-økt. Én blokk legger kjøretidens egen oppgavestatistikk i vanlige variabler, og HotLoop og EmberCORE leser dem. Et prosjekt på 1.3.0 sender de samme bytene som før.

Installer den nye `.library`, eller åpne `.package` med CODESYS Installer. Endre bibliotekversjonen i Library Manager i prosjektet ditt til 1.4.0.0 og kompiler. HotLoop Alarms 1.0.0.0 følger med uendret.

Last ned `.library`, `.compiled-library` eller `.package` for Transmitter. Legg til `.library` eller `.compiled-library` for HotLoop Alarms. Begge ligger på [hotloop.io/hotloop-transmitter/1.4.0/](https://hotloop.io/hotloop-transmitter/1.4.0/HotLoopTransmitter-1.4.0.library). Kontroller filene mot `SHA256SUMS` i samme mappe. [Installasjonssiden](https://hotloop.io/docs/transmitter/install/) har resten.

---
title: "Utgivelsesnotater HotLoop for CODESYS 0.3.15"
description: "Syklustidene til CODESYS-kjøretiden din når EmberCORE uten endring i profilen."
sidebar:
  label: "0.3.15"
---

## Hva som er endret

- Provisioner 0.5.0 beholder hver HLTX_Task-variabel PLS-en har, ved siden av profilens egne.

- EmberCORE viser oppgavene som syklustidene til den kjøretiden: nåværende, gjennomsnittlig og lengste syklus, og jitter.

- Chartet pakker fortsatt inn HotLoop 4.28.0.

Se hvor lenge hver oppgave i CODESYS-kjøretiden din bruker. Et program som kaller blokken FB_HLTX_TaskInfo fra HotLoop Transmitter viser nå syklustidene sine uten endring i profilen.

Ingenting å legge til for hånd. Provisioner finner HLTX_Task-variablene PLS-en eksporterer og beholder dem på enheten, og EmberCORE viser dem. Den kjørte mot en ekte CODESYS-kjøretid ved siden av HotLoop 4.28.0.

Installer den fra hotloop.io/hotloop-codesys/ eller fra EmberCORE App Store.

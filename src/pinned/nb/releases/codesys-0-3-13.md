---
title: "Utgivelsesnotater HotLoop for CODESYS 0.3.13"
description: "Chartet pakker inn HotLoop 4.27.1. Volumet for kameraopptak bindes til nodens egen lagring. Imagene har amd64, arm64 og arm/v7."
sidebar:
  label: "0.3.13"
---

## Hva som er endret

- Chartet pakker inn HotLoop 4.27.1, tre minor-versjoner etter 0.3.12.

- Fem volumer bindes til local-path uten noe å stille inn: databasen, OPC UA-sertifikatet, videresendingskøen, sikkerhetskopiene og kameraopptakene.

- HotLoops image har amd64, arm64 og arm/v7.

HotLoop 4.27.1 kommer til CODESYS-noden din med kameraopptakene sine. De bindes til nodens egen lagring som de fire andre volumene, så ingenting venter på en lagringsklasse ingen har laget.

0.3.13 ble installert på en ekte klynge ved siden av en ekte CODESYS-runtime på nodens nettverk. Provisioneren laget enheten, alarmen og skjermbildet uten noe håndarbeid. PLS-ens variabler leste bra, og begge podene og runtimen kom tilbake av seg selv etter sletting.

Installer den fra hotloop.io/hotloop-codesys/ eller fra EmberCORE App Store.

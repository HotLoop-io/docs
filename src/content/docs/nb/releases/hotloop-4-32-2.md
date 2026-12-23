---
title: "Utgivelsesnotater: HotLoop core 4.32.2"
description: "Hva HotLoop core 4.32.2 gir deg, hva som endrer seg ved oppgradering og hva du bør lese før du rører et anlegg i drift."
sidebar:
  label: "4.32.2"
---

Hver Glass-skjerm har et tastatur. Dette er den første utgivelsen med det; versjonsnumrene 4.32.0 og 4.32.1 ble aldri utgitt.

- **Hopp hvor som helst.** Ctrl+K åpner en palett med skjermer, / hopper til søket på skjermen du er på, og ? viser hver tast på ditt språk.
- **Escape slipper.** Den lukker den øverste dialogen, skuffen eller velgeren og setter fokus tilbake dit du var.
- **Bygg med tastene.** Sett fokus på et kort, og flytt, dupliser, slett, kopier, lim inn, angre, gjør om og lagre det uten musa.
- **Namespace-bindinger fyller treet.** En binding skrevet fra et broker-topic med edge-noden foran plasserer nå taggen også i publisheren og historikken.
- **Ignition-rebirth.** En Gateway som er Sparkplug-vert ber nodene sine om en rebirth når den kobler til, og `docs/EDGE-VS-IGNITION-EDGE.md` setter Edge ved siden av Ignition Edge funksjon for funksjon.
- **Én HotLoop-app for Android.** Glass, alarmer som pushes og kvitteres, trender, Flow og Cascade i én innebygd app for telefon og nettbrett.
- **HotLoop TV på Samsung og LG.** Pakket for Tizen og webOS med HotLoop-logoen på hver skjerm.
- **Standbyer starter fra den nyeste sikkerhetskopien.** En planlagt overlevering ber først om en sikkerhetskopi og starter standbyen fra den, og beholder de gamle dataene, og en pod som starter på nytt gjenoppretter aldri oppå det den har.
- **Lim inn en fil.** Ctrl+V legger en fil i filfeltet som vises.
- **Oppgradere fra 4.31.3.** En vanlig `helm upgrade` på chartet du installerte. Ingen migrering og ingen ny hemmelighet.

De fullstendige notatene står i README.

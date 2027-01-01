---
title: "HotLoop for CODESYS: utprøvd på ekte runtime"
description: "Se hva HotLoop for CODESYS er kjørt mot, fra en levende CODESYS-runtime på en k3s-node til bare metal, og hva som er publisert."
sidebar:
  label: "Status"
---

Før du setter HotLoop ved siden av en PLS, vil du vite hva det egentlig er kjørt mot. Denne siden lister det som er publisert og det som er bevist.

## Hent det publiserte chartet og provisioner-imaget

- **Chartet.** `hotloop-codesys` {{codesys}} ligger i indeksen på `{{codesysChartRepo}}`, publisert 2026-12-20, med hver tidligere versjon ved siden av. Det pakker inn HotLoop {{codesysNeeds}}. [Utgivelsesnotatene](/nb/releases/codesys-0-3-5/) sier hva hvert chart endret, så du vet hva som flyttet seg før du installerer {{codesys}}.
- **Provisioner-imaget.** `ghcr.io/hotloop-io/hotloop-provision` på 0.3.3 hentes uten innlogging for amd64 og arm64, og chartet kjører det.
- **App Store-oppføringen.** EmberCORE App Store lister det, og EmberNET installerer det på tenanten din.

## Hva det er kjørt mot: en ekte runtime på en k3s-node

Chartet kjørte på en k3s-node med Store-formede verdier. Samme node kjørte en ekte CODESYS Control for Linux SL 4.22.0.0-runtime med et demoprogram og et HotLoop Edge-image. Det leverte alt dette:

- Enheten, taggene (ingen skrivbare), alarmen og skjermen dukket opp uten noe håndtrinn.
- Hver verdi leste bra og beveget seg.
- Podene kom tilbake etter at en pod ble slettet.
- Gjennom en runtime-omstart ble installasjonen lest som dårlig med årsaken "PLS-ens runtime svarer ikke". Den kom tilbake av seg selv rundt 88 sekunder senere.
- En signert innlogging fra dashbordet logget en person inn som operatør eller administrator. En feil app, en feil tenant, en utløpt, en feil utsteder og en manipulert ble hver avvist.
- Det publiserte chartet rendres fra den levende indeksen med Helm.

HotLoop-kjernens CODESYS-driver er koblingen under. Den er verifisert live mot en CODESYS Control for Linux SL 4.22.0.0-runtime for lesing og skriving. Alt har også kjørt på bare metal (2026-11-17).

## Én profil lager én skjerm og én eller flere enheter

En profil lager én skjerm, og den lager én enhet fra `device` eller flere av hvilken som helst protokoll fra `devices`. [Veikartet](/nb/codesys/roadmap/) sier hva som kommer neste.

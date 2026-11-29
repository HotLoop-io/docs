---
title: "Slik installerer du HotLoop"
description: "Slik installeres hvert HotLoop-produkt: Helm på k3s eller Kubernetes, eller Podman Quadlet på en boks som følger stable-taggen og oppdaterer seg selv."
sidebar:
  label: "Installasjon"
---

Det er to måter å kjøre et HotLoop-produkt på for alvor: Helm på k3s eller et hvilket som helst Kubernetes, eller Podman med Quadlet på en boks som ikke står i en klynge. Ingen Docker, ingen Compose og ingen løs `podman run` fra et skall som dør med økten. En vanlig `podman run` går fint for å prøve, og Flow-siden sier det, men det er ikke en installasjon.

## Velg veien

| Du har | Bruk | Side |
|---|---|---|
| En k3s- eller Kubernetes-klynge | Helm | [k3s og Helm](/nb/install/helm/) |
| En Pi, en NUC eller en liten industri-PC, uten klynge | Podman Quadlet | [Podman Quadlet](/nb/install/quadlet/) |
| Begge deler, og du vil vite hvordan oppdateringer oppfører seg | | [Trygge oppdateringer](/nb/install/auto-update/) |

## Hva du kan installere i dag

| Produkt | Siste utgivelse | Helm | Quadlet | Start her |
|---|---|---|---|---|
| [HotLoop IoT](/nb/iot/overview/) | {{hotloop}} | Ja | Ja | [Installer IoT](/nb/iot/install/) |
| [HotLoop Edge](/nb/edge/overview/) | {{hotloop}} | Ja | Ja | [Installer Edge](/nb/edge/install/) |
| [HotLoop Gateway](/nb/gateway/overview/) | {{hotloop}} | Ja | Ja | [Installer Gateway](/nb/gateway/install/) |
| [HotLoop Edge Relay](/nb/edge-relay/overview/) | {{hotloop}} | Ja | Ja | [Installer Edge Relay](/nb/edge-relay/install/) |
| [HotLoop Flow](/nb/flow/overview/) | {{flow}} | Ja | Ja | [Installer Flow](/nb/flow/install/) |
| [HotLoop Cascade](/nb/cascade/overview/) | {{cascade}} | Ja, uten innlogging | Ja, uten innlogging, se [Cascade med Podman Quadlet](/nb/cascade/quadlet/) | [Kjøre Cascade](/nb/cascade/running/) |
| [HotLoop for CODESYS](/nb/codesys/overview/) | {{codesys}} | Ja, eller EmberCORE App Store | Nei | [Installer HotLoop for CODESYS](/nb/codesys/install/) |
| [HotLoop Transmitter](/nb/transmitter/overview/) | 1.3.0 | Nei, det er et CODESYS-bibliotek | Nei, det er et CODESYS-bibliotek | [Installer Transmitter](/nb/transmitter/install/) |

HotLoop IoT, Edge, Gateway og Edge Relay kommer fra én tagg, i takt, så de deler et versjonsnummer. Flow, Cascade, HotLoop for CODESYS og Transmitter har sitt eget. Quadlet-enhetene for IoT, Edge og Gateway trenger Podman 5.0 eller nyere, og releens enhet ble kjørt på Podman 4.9.3. Raspberry Pi OS Bookworm leveres med 4.3, som ikke har Quadlet i det hele tatt, så en Pi trenger Trixie eller nyere.

## Installer fra EmberNet App Store

På EmberNet er installasjonen App Store. Den kjører den samme Helm-charten for deg, på noden du velger, så du trenger ingen chart å legge til, ingen verdifil og ingen kommandolinje. Vi tok tiden på en ekte node: 1 minutt og 25 sekunder fra App Store åpnes til levende målinger på tavlen.

<figure>
<video controls preload="none" playsinline width="1920" height="1080" poster="/embernet-install/poster.webp" aria-label="HotLoop Gateway installeres fra EmberNet App Store, fra start til levende data på 1 minutt og 25 sekunder" style="width:100%;height:auto;aspect-ratio:16/9">
<source src="/embernet-install/install-hotloop-on-embernet.mp4" type="video/mp4" />
<source src="/embernet-install/install-hotloop-on-embernet.webm" type="video/webm" />
Nettleseren din kan ikke spille av denne videoen. <a href="/embernet-install/install-hotloop-on-embernet.mp4">Last den ned</a>.
</video>
<figcaption>Ett opptak, i sanntid. Klokken går fra App Store åpnes til HotLoop leser data, og ventetiden under installasjonen vises i firedoblet hastighet.</figcaption>
</figure>

1. Åpne **App Store** i EmberCORE.

   ![EmberCORE App Store med filtrene Kategori, Utgiver og Sortering](/embernet-install/hotloop-install-01-app-store.webp)

2. Velg kategorien **HotLoop**, og trykk **Distribuer** på HotLoop Gateway. Hvert HotLoop-produkt har sitt eget kort i denne kategorien.

   ![App Store filtrert på kategorien HotLoop, med kortene HotLoop Cascade, Edge, Edge Relay, Flow, Gateway og IoT](/embernet-install/hotloop-install-02-hotloop-apps.webp)

3. Velg noden, og trykk **Distribuer** igjen.

   ![Dialogen for å distribuere HotLoop Gateway med en valgt node](/embernet-install/hotloop-install-03-choose-node.webp)

4. EmberCORE bekrefter installasjonen, og HotLoop Gateway dukker opp under **Apper som kjører** med versjonen sin og Flux-adressen sin.

   ![Meldingen fra EmberCORE om at HotLoop Gateway installeres på noden](/embernet-install/hotloop-install-04-installing.webp)

   ![Apper som kjører med HotLoop Gateway i drift, versjonen, Flux-adressen online og knappene Start, Åpne, Pod-skall, Enhetsskall og Fjern](/embernet-install/hotloop-install-05-running.webp)

5. Trykk **Start**. EmberCORE logger deg inn, og HotLoop åpnes med boksens egen tilstand allerede i avlesning, så det første du ser er levende data.

   ![HotLoop Gateway åpnet i EmberCORE og pålogget, med én enhet, 4 av 4 tagger som rapporterer og ingen alarmer, med Glass i menyen](/embernet-install/hotloop-install-06-hotloop-signed-in.webp)

6. Fest taggene du bryr deg om, så blir de levende målere på tavlen.

   ![Dialogen for å feste tagger til tavlen, med taggene for CPU, minne og disk på noden](/embernet-install/hotloop-install-07-pin-a-tag.webp)

   ![HotLoop-tavlen med levende målere for CPU-, minne- og diskbruk på noden, med Glass i menyen](/embernet-install/hotloop-install-08-board-live.webp)

EmberNet-dokumentasjonen går gjennom den samme installasjonen side for side: [HotLoop Gateway på EmberNet](https://docs.embernet.ai/docs/app-store/hotloop).

## Før du setter en på et ekte anlegg

- Les [skriveporten](/nb/gateway/write-gate/). Den er lik i alle produkter, og det er derfor ingenting flytter en maskin du ikke har armert.
- Legg databasen på en USB-SSD og ikke på SD-kortet, hvis det er en Pi. Historikken skriver hele dagen, hver dag, og SD-kort dør nettopp av det.
- Ta sikkerhetskopi av nøkkelen til enhetspassordene. Den ligger ikke i databasen og ikke i en sikkerhetskopi, så den er en del av dataene dine. [Sikkerhetskopier](/nb/iot/backup/) forklarer hvordan.
- Ta en sikkerhetskopi før du flytter en lokasjon opp et produkt eller oppgraderer på tvers av en utgivelse, og kopier den bort fra boksen.

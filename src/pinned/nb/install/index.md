---
title: "Installer HotLoop og les PLS-en din i dag"
description: "Installer et hvilket som helst HotLoop-produkt med Helm på k3s eller med Podman Quadlet på en boks, og la hver boks følge stable-taggen og oppdatere seg selv."
sidebar:
  label: "Installasjon"
---

Du vil at HotLoop skal lese utstyret ditt uten et langt oppsett, og to ekte installasjonsveier tar deg dit. Bruk Helm på k3s eller et hvilket som helst Kubernetes, eller Podman med Quadlet på en boks som ikke står i en klynge. Begge fortsetter å kjøre etter at skallet som startet dem er borte. En enkel `podman run` er en rask måte å prøve på, og siden om Flow sier det, men det er ikke en installasjon.

## Velg installasjonsveien som passer boksen din

| Du har | Bruk | Side |
|---|---|---|
| En k3s- eller Kubernetes-klynge | Helm | [k3s og Helm](/nb/install/helm/) |
| En ARM-boks, en NUC eller en liten industri-PC, uten klynge | Podman Quadlet | [Podman Quadlet](/nb/install/quadlet/) |
| Begge deler, og du vil vite hvordan oppdateringer oppfører seg | | [Trygge oppdateringer](/nb/install/auto-update/) |

## Installer ett av åtte produkter i dag

| Produkt | Siste utgivelse | Helm | Quadlet | Start her |
|---|---|---|---|---|
| [HotLoop IoT](/nb/iot/overview/) | {{hotloop}} | Ja | Ja | [Installer IoT](/nb/iot/install/) |
| [HotLoop Edge](/nb/edge/overview/) | {{hotloop}} | Ja | Ja | [Installer Edge](/nb/edge/install/) |
| [HotLoop Gateway](/nb/gateway/overview/) | {{hotloop}} | Ja | Ja | [Installer Gateway](/nb/gateway/install/) |
| [HotLoop Relay](/nb/relay/overview/) | {{hotloop}} | Ja | Ja | [Installer Relay](/nb/relay/install/) |
| [HotLoop Flow](/nb/flow/overview/) | {{flow}} | Ja | Ja | [Installer Flow](/nb/flow/install/) |
| [HotLoop Cascade](/nb/cascade/overview/) | {{cascade}} | Ja, uten innlogging | Ja, uten innlogging, se [Cascade med Podman Quadlet](/nb/cascade/quadlet/) | [Kjøre Cascade](/nb/cascade/running/) |
| [HotLoop for CODESYS](/nb/codesys/overview/) | {{codesys}} | Ja, eller EmberCORE App Store | Nei | [Installer HotLoop for CODESYS](/nb/codesys/install/) |
| [HotLoop Transmitter](/nb/transmitter/overview/) | 1.3.0 | Nei, det er et CODESYS-bibliotek | Nei, det er et CODESYS-bibliotek | [Installer Transmitter](/nb/transmitter/install/) |

HotLoop IoT, Edge, Gateway og Relay kommer fra én tag i takt, så de deler versjonsnummer. Flow, Cascade, HotLoop for CODESYS og Transmitter har hvert sitt. Quadlet-enhetene for IoT, Edge og Gateway trenger Podman 5.0 eller nyere, og enheten for Relay ble kjørt på Podman 4.9.3. Debian Bookworm leveres med Podman 4.3, som ikke har Quadlet, så en rimelig boks hører hjemme på Trixie eller nyere.

## Installer fra EmberNET App Store på 1 minutt og 7 sekunder

På EmberNET er App Store selve installasjonen. Den kjører samme Helm-chart for deg på noden du velger, så du slipper chart, verdifil og kommandolinje. Vi tok tiden på en ekte node: 1 minutt og 7 sekunder fra du åpner App Store til du ser levende målinger på tavlen.

<figure>
<video controls preload="none" playsinline width="1920" height="1080" poster="/embernet-install/poster.webp" aria-label="Installing HotLoop Gateway from the EmberNET App Store, start to live data in 1 minute 7 seconds" style="width:100%;height:auto;aspect-ratio:16/9">
<source src="/embernet-install/install-hotloop-on-embernet.mp4" type="video/mp4" />
<source src="/embernet-install/install-hotloop-on-embernet.webm" type="video/webm" />
Nettleseren din kan ikke spille av denne videoen. <a href="/embernet-install/install-hotloop-on-embernet.mp4">Last den ned</a>.
</video>
<figcaption>One take, real time. The clock runs from the moment the App Store opens until HotLoop is reading data, and the wait for the install is shown at four times speed.</figcaption>
</figure>

1. Åpne **App Store** i EmberCORE.

   ![EmberCORE App Store med filtrene Kategori, Utgiver og Sortering](/embernet-install/hotloop-install-01-app-store.webp)

2. Velg kategorien **HotLoop**, og trykk **Distribuer** på HotLoop Gateway. Hvert HotLoop-produkt har sitt eget kort i denne kategorien.

   ![App Store filtrert på kategorien HotLoop, med kortene HotLoop Cascade, Edge, Relay, Flow, Gateway og IoT](/embernet-install/hotloop-install-02-hotloop-apps.webp)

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

EmberNET-dokumentasjonen går gjennom den samme installasjonen side for side: [HotLoop Gateway på EmberNET](https://embernet.ai/docs/app-store/hotloop).

## Beskytt dataene dine før et ekte anlegg avhenger av dem

- Les [skriveporten](/nb/gateway/write-gate/). Den er lik i alle produkter, og det er derfor ingenting flytter en maskin du ikke har armert.
- På en rimelig boks bør du legge databasen på en USB-SSD og ikke på SD-kortet. Historikken skriver hele dagen, hver dag, og SD-kort slites ut av akkurat det.
- Ta sikkerhetskopi av nøkkelen til enhetspassordene. Den ligger utenfor databasen og utenfor en sikkerhetskopi, så den er en del av dataene dine. [Sikkerhetskopier](/nb/iot/backup/) forklarer hvordan.
- Ta en sikkerhetskopi før du flytter en lokasjon opp et produkt eller oppgraderer på tvers av en utgivelse, og kopier den bort fra boksen.

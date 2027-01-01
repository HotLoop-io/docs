---
title: "HotLoop Edge: HMI på kanten uten WAN"
description: "Sett et HMI på kanten ved maskinen med HotLoop Glass, OPC UA-server og Sparkplug B-publisering, og behold hver måling når WAN-et faller."
sidebar:
  label: "Oversikt"
---

:::note[Edge finnes fra versjon 4.18.10]
Hent imaget `ghcr.io/hotloop-io/hotloop-edge:{{hotloop}}`, bygget for amd64, arm64 og arm/v7, eller charten `hotloop-edge` fra `https://hotloop.io/hotloop`. Imaget er omtrent 68 MB på amd64 og 64 MB på arm, og begge lastes ned uten pålogging. Quadlet-enhetene ligger i katalogen `edge/` i [Podman Quadlet](/nb/install/quadlet/), og [installasjonssiden](/nb/edge/install/) viser hver vei. Gatewayen har publisert Sparkplug oppover fra kanten siden 4.5.0. Siden 4.18.10 gjør Edge den samme jobben i sitt eget lille image.
:::

Et WAN-brudd skal aldri gjøre skjermen ved maskinen din svart, og med Edge gjør det ikke det. Edge er en boks montert ved siden av linjen. Den leser maskinen og kjører reglene dine på stedet, så linjen holder seg synlig. Når lenken kommer tilbake, forteller den resten av anlegget hva den så. Hver skriving går gjennom den samme skriveporten som resten av HotLoop.

Den har alt [IoT](/nb/iot/overview/) har, pluss to ting som teller på kanten.

## Sett et HMI på kanten foran operatøren

Du trenger en skjerm ved maskinen, og den må fortsette å virke. HotLoop Glass er HMI på kanten i en nettleser, på en hvilken som helst rimelig boks ved maskinen. Det er HMI-programvare for panel-PC med en HMI-kioskmodus. Du binder et bilde til en fysisk skjerm, og panelmodus åpner det fullt ut. Bruk det ved siden av Ignition Edge, eller velg det som alternativ til Ignition Edge på anlegg uten lisens. [Installer HotLoop Edge på boksen din](/nb/edge/install/).

## Behold hver måling når WAN-et faller

- **[Sparkplug-publisering og lagre og send videre](/nb/edge/edge-publish/).** Edge publiserer alt det leser oppover som en Sparkplug B-kantnode. Når lenken dør, bufrer Edge til disk og spiller av i rekkefølge så snart den kommer tilbake. Historianen oppstrøms får avbruddet fylt inn og ikke et hull, så lenge avbruddet får plass i køen. Køen er 64 MiB som standard, omtrent 248 000 målinger. Det dekker omtrent 41 minutter ved 100 målinger i sekundet, og omtrent to minutter ved 2000. Utover det går de eldste først, og hver enkelt telles, og `edgePublish.queueMaxBytes` hever grensen. Målinger ligger i minnet til megleren bekrefter dem og går til disk når den stopper. En test kutter lenken under last, dreper prosessen midt i avbruddet og teller hver måling. Med lenken oppe koster et hardt avbrudd høyst omtrent én polling av målinger.
- **[OPC UA-server](/nb/edge/opc-ua-server/).** Serveren er sikret. En klient skriver en skrivbar tagg gjennom Sikre skrivinger, med samme armering og revisjon som enhver annen skriving. SCADA-systemet du allerede eier ser hver tagg uten ny driver. Ignition 8.3.9 har lest den fra ende til annen. Den er på fra første oppstart, på port 4840.

Lokale skjermer og logikk fortsetter å kjøre med opplenken nede. En test starter den ekte binærfilen mot en lenke som sluker alt, for å bevise det. En boks som starter på nytt under et WAN-brudd kommer opp med skjermene og alarmene sine. Før 4.18.10 gikk den i krasjløkke, uten skjermer og alarmer, til WAN-et kom tilbake. HotLoop Glass er stedet der skjermene bor, og det står i [IoT](/nb/iot/dashboards/). Et delt panel logger folk inn med PIN eller adgangskort, så hver skriving har et navn. Det logger dem ut når det står inaktivt. Glass tegner prosesssymboler forbundet med rør, med motor- og ventilfrontpaneler ved siden av. Høyytelsesvisningen er den grå ISA-101-siden for operatører.

## Bruk Edge ved maskinen og Gateway på tvers av anlegg

Edge dekker én boks ved én linje. Flåtestyring, oppsummeringer på tvers av anlegg og planlagte rapporter hører til [Gateway](/nb/gateway/overview/). De er ikke en del av Edge-binærfilen.

## Velg databasen som passer boksen

Edge kjører på SQLite, PostgreSQL eller TimescaleDB fra den samme binærfilen. Charten og Quadlet-enhetene bruker TimescaleDB som standard og beholder 90 dager med historikk hvis du ikke endrer det. I charten er det `database.type`, og `HOTLOOP_DB_TYPE=sqlite` setter boksen på en fil uten databasecontainer. [Produktoversikten](/nb/products/) har tabellen.

## Installer Edge og hold linjen synlig

[Installasjonssiden for Edge](/nb/edge/install/) har Helm og Podman Quadlet, med kommandoene. Å flytte et anlegg opp ett produkt beholder hver enhet, tagg, entitet, automasjon, alarm, bruker og time med historikk. [Produktoversikten](/nb/products/) har trinnene. Installer Edge nå, så finner neste WAN-brudd skjermene, alarmene og historikken dine allerede i gang på boksen.

Skal du bruke det i et anlegg? [Bruke HotLoop i en bedrift](/nb/business/) dekker lisens og hvordan du kommer i kontakt med oss.

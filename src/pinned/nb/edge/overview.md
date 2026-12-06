---
title: "Edge-HMI: oversikt over HotLoop Edge"
description: "Edge-HMI med HotLoop Glass ved maskinen: IoT pluss en OPC UA-server, Sparkplug B-publisering og lagre-og-send som tåler et brudd i forbindelsen."
sidebar:
  label: "Oversikt"
---

:::note[Edge er ute, først utgitt i 4.18.10]
Imaget er `ghcr.io/hotloop-io/hotloop-edge:{{hotloop}}`, bygget for amd64, arm64 og arm/v7, omtrent 37 MB på amd64 og 34 MB på arm, og chartet er `hotloop-edge` fra `https://hotloop.io/hotloop`. Begge lastes ned uten innlogging. Quadlet-enhetene ligger i `edge/`-mappen i [Podman Quadlet](/nb/install/quadlet/). [Installer det](/nb/edge/install/). Før 4.18.10 kunne Gateway kjøre ute ved maskinen og publisere Sparkplug oppover, og det har den kunnet siden 4.5.0, men da trengte du hele Gateway.
:::

Edge er en boks som skrus fast ved siden av en linje. Den leser maskinen, kjører reglene på maskinen, fortsetter å virke når WAN går ned og forteller resten av anlegget hva den så. Den bruker samme skriveport som alt annet.

Den har alt [IoT](/nb/iot/overview/) har, og to ting til.

## Edge-HMI, rett ved maskinen

Du trenger en skjerm ved siden av maskinen. HotLoop Glass er edge-HMI i en nettleser, på en hvilken som helst rimelig boks ved siden av maskinen. Det er HMI-programvare for panel-PC med kioskmodus: bind et skjermbilde til en fysisk skjerm, så åpner panelmodus det i fullskjerm. Bruk det ved siden av Ignition Edge, eller velg det som et alternativ til Ignition Edge på anlegg som ikke trenger lisens. [Prøv HotLoop gratis](/nb/edge/install/).

## Hva Edge legger til

- **[Sparkplug-publisering og lagre og videresende](/nb/edge/edge-publish/).** Den publiserer alt den leser oppover som en Sparkplug B-edgenode. Når linken dør, bufrer den til disk og spiller av i rekkefølge når linken kommer tilbake, slik at historianen oppstrøms får avbruddet etterfylt og ikke et hull, så lenge avbruddet får plass i køen. Køen er 64 MiB som standard, omtrent 248 000 målinger: omtrent 41 minutter ved 100 målinger i sekundet, omtrent to minutter ved 2 000. Utover det går de eldste målingene først, hver eneste talt, og `edgePublish.queueMaxBytes` øker grensen. Målinger går til minnet mens brokeren bekrefter dem og til disk bare når den slutter, og en test kutter linken under last, dreper prosessen midt i avbruddet og teller hver måling. Et hardt stopp med linken oppe kan fortsatt koste omtrent én poll med målinger, og siden sier det, med tallene.
- **[OPC UA-server](/nb/edge/opc-ua-server/).** Sikret, og en klient skriver til en skrivbar tag gjennom Safe writes, med samme armering og samme revisjon som alle andre skrivinger. SCADA-en du allerede har, ser hver tag uten ny driver, og Ignition 8.3.9 har lest den fra ende til annen. Den er på fra første oppstart, på port 4840.

De lokale skjermbildene og logikken fortsetter å gå med linken nede, og en test starter den ekte binærfilen mot en link som sluker alt, for å bevise det. En boks som starter på nytt under et WAN-avbrudd kommer opp med skjermbildene og alarmene sine, mens den før 4.18.10 gikk i krasjløkke uten skjermbilder og alarmer til WAN kom tilbake. HotLoop Glass er der skjermbildene bor, og det står i [IoT](/nb/iot/dashboards/). Et delt panel logger personer inn med PIN eller adgangskort, slik at hver skriving navngir en person, og logger dem ut når det står ubrukt. Glass tegner prosesssymboler forbundet med rør, med motor- og ventilfaceplates ved siden av, og høyytelsesvisningen er den grå ISA-101-siden for operatører.

## Hva den ikke har

Ingen flåte, ingen flere lokasjoner og ingen planlagte rapporter. Det hører til [Gateway](/nb/gateway/overview/), og det er ikke i Edge-binærfilen.

## Databaser

SQLite, PostgreSQL eller TimescaleDB, fra samme binærfil. Chartet og Quadlet-enhetene kjører TimescaleDB som standard og beholder 90 dagers historikk med mindre du endrer det. I chartet er det `database.type`, og `HOTLOOP_DB_TYPE=sqlite` setter boksen på en fil uten databasecontainer. [Produktoversikten](/nb/products/) har tabellen.

## Installere det

[Installasjonssiden for Edge](/nb/edge/install/) har Helm og Podman Quadlet, med kommandoene. Å flytte en lokasjon fra IoT til Edge til Gateway beholder hver enhet, tag, entitet, automasjon, alarm, bruker og time med historikk, og [produktoversikten](/nb/products/) har fremgangsmåten.

Skal du bruke det i et anlegg? [Bruke HotLoop i en bedrift](/nb/business/) dekker lisens og hvordan du kommer i kontakt med oss.

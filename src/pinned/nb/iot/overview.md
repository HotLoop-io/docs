---
title: "HotLoop IoT: automasjon på én boks"
description: "Kjør entiteter, automasjoner, Glass-skjermbilder, alarmer, MQTT-oppdagelse og native drivere på én boks. HotLoop IoT kjører på SQLite eller Postgres."
sidebar:
  label: "Oversikt"
---

:::note[IoT er ute, først utgitt i 4.18.10]
Bildet er `ghcr.io/hotloop-io/hotloop-iot:{{hotloop}}`. Det bygges for amd64, arm64 og arm/v7, omtrent 63 MB på amd64 og 58 MB på en rimelig boks. Chartet er `hotloop-iot` fra `https://hotloop.io/hotloop`. Begge hentes uten innlogging. Quadlet-enhetene ligger i mappen `iot/` i [Podman Quadlet](/nb/install/quadlet/). [Installer det](/nb/iot/install/). Sidene i denne delen sier hva hver funksjon er kjørt mot. Der en side følger `main` og ikke utgivelsen, sier den også det.
:::

Du vil ha hver lesing lagret, hver alarm utløst og ingenting flyttet ved en feil, på en liten boks. IoT er basen Edge og Gateway er bygd på. Den bærer entitetene, reglene, alarmene og den ene skriveporten ingenting går utenom. Det er det minste bildet av de tre fullstendige produktene. Velg IoT for et rimelig ARM-kort, en NUC i et skap, smartplugger og sensorer, eller én PLS.

[Edge](/nb/edge/overview/) er IoT pluss maskinlaget, og [Gateway](/nb/gateway/overview/) er Edge pluss anleggslaget. Et større produkt tar aldri noe bort fra IoT, så alt på disse sidene finnes i begge.

## Alt du får i IoT

- **Entiteter og anleggstreet.** Hver tag får en entitet med en id som aldri endres, hengt på ett ISA-95-tre. [Entiteter](/nb/iot/entities/), [anleggstreet](/nb/iot/equipment/).
- **Automasjoner, regel-blueprints, skript og settpunktoppskrifter.** Regler som kompileres når du lagrer, navngitte sekvenser og settpunktsett som går gjennom skriveporten. [Automasjoner](/nb/iot/automations/), [regel-blueprints](/nb/iot/blueprints/), [skript](/nb/iot/scripts/), [settpunktoppskrifter](/nb/iot/recipes/).
- **Hjelpere, loggboken og solen.** Verdiene folkene dine eier, én tidslinje over alt som skjedde, og soloppgang regnet ut på boksen. [Hjelpere](/nb/iot/helpers/), [loggbok](/nb/iot/logbook/), [solen](/nb/iot/sun/).
- **Glass, varsler og agenttilgang.** Glass-skjermbilder bygges per rolle, og alarmer kaller opp en telefon. En agent leser fabrikken og rører bare det du har armert. [HotLoop Glass](/nb/iot/dashboards/), [varsler](/nb/iot/notifications/), [agenttilgang](/nb/iot/mcp/).
- **Alle innebygde drivere (en CODESYS-runtime etter symbolnavn og OPC UA PubSub over UADP inkludert), MQTT med oppdagelse og en innebygd broker.** [Innebygde drivere](/nb/iot/protocols/), [brokeren](/nb/iot/broker/), [MQTT-oppdagelse](/nb/iot/mqtt-discovery/), [nettverksoppdagelse](/nb/iot/network-discovery/).
- **Enheter som kobles rett på, og import fra det du kjører i dag.** Serielle og tekstbaserte enheter, Arduino-kort, ONVIF-kameraer og Shelly-enheter blir tagger uten sky imellom. En Home Assistant-sikkerhetskopi og et Ignition Perspective-prosjekt kommer over som regler, skript og Glass-skjermbilder. Egne alarmer fra en CODESYS-PLS havner i alarmlisten. [Serielle og tekstbaserte enheter](/nb/iot/serial-protocols/), [Arduino](/nb/iot/firmata/), [ONVIF-kameraer](/nb/iot/onvif/), [Shelly](/nb/iot/shelly/), [hjempakken](/nb/iot/home-pack/), [Home Assistant-import](/nb/iot/home-assistant-import/), [Perspective-import](/nb/iot/perspective-import/), [CODESYS-alarmer](/nb/iot/codesys-alarms/).
- **UniFi, skrivebeskyttet til du armerer en kommando,** og **historikk skrevet til din egen database eller en Kafka-megler.** UniFi leser nettverket. De få punktene som er kommandoer (en locate-LED, en omstart, en PoE-strømsykling, et trådløst nettverk på eller av, en klientblokkering), gjør ingenting før noen markerer den taggen som skrivbar. [UniFi](/nb/iot/unifi/), [Historian-mål](/nb/iot/historian-targets/).
- **Vær, energi, skjermbilder som reiser og tretten språk til.** En takstasjon er én entitet. En måler er en tag som leses som brukt energi, lagret i 15-minuttersbøtter med tariff og effektledd. Et Glass-skjermbilde eksporteres til en fil og importeres i en annen installasjon. En CODESYS-visualisering importeres som et skjermbilde. Nettgrensesnittet snakker engelsk og tretten språk til. [Energi](/nb/iot/energy/), [vær](/nb/iot/weather/), [skjermfiler](/nb/iot/screen-file/), [CODESYS-skjermimport](/nb/iot/codesys-screen-import/), [språk](/nb/iot/languages/).
- **Brukere, sikkerhetskopier og migreringer som bare legger til.** [Autentisering](/nb/iot/authentication/), [sikkerhetskopier](/nb/iot/backup/), [migreringer](/nb/iot/migrations/) og [HTTP-API-et](/nb/iot/api/).

[Skriveporten](/nb/gateway/write-gate/) er den ene siden du bør lese før et ekte anlegg ser noe av dette. Den gjelder for alle produkter.

## IoT forblir lite: maskin- og anleggslagene ligger i Edge og Gateway

Edge og Gateway bærer OPC UA-serveren og Sparkplug-publisering med lagre og videresende. De bærer også flåte, flere anlegg og planlagte rapporter. Ingenting av det er slått av i IoT, for ingenting av det ligger i binærfilen. Ingen miljøvariabel og ingen dårlig dag kan slå det på. API-et beholder uansett hver rute, og en rute for noe IoT ikke har, svarer `404` og nevner produktet som har det.

## Velg SQLite eller PostgreSQL for boksen din

IoT kjører på SQLite eller PostgreSQL. Chartet og Quadlet-enhetene kjører PostgreSQL 17 som standard, med 30 dagers historikk. `HOTLOOP_DB_TYPE=sqlite` legger alt på én fil, helt uten databasecontainer. I chartet er det `database.type`, og å be IoT-chartet om `timescaledb` får installasjonen til å feile. Å bytte til en annen database er en sikkerhetskopi og en gjenoppretting. [Produktoversikten](/nb/products/) har tabellen, og [Sikkerhetskopier](/nb/iot/backup/) har gjenopprettingen.

## Installer med Helm eller Podman Quadlet

De to måtene er de samme som for resten av produktlinjen. [Installasjonssiden for IoT](/nb/iot/install/) har kommandoene for begge. Boksene følger `:stable` og oppdaterer seg selv, og [den siden](/nb/install/auto-update/) sier hva som skjer når en oppdatering ikke starter.

[Sett opp en gratis demo](https://hotloop.io/free-demo/) og les den første enheten din samme time.

Skal du bruke det i et anlegg? [Bruke HotLoop i en bedrift](/nb/business/) dekker lisens og hvordan du kommer i kontakt med oss.

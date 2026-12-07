---
title: "HotLoop-veikart"
description: "Hva HotLoop core tilbyr i dag og hva det gjør videre: drivere, Glass-skjermbilder, Edge, flåtestyring og OPC UA PubSub."
---

HotLoop core er IoT, Edge, Gateway og Edge Relay: én kodebase, én versjon, én utgivelse for alle fire. Alt under Klart i dag er med i pakken i dag. Neste er hva hvert punkt kommer til å gjøre når det kommer.

De andre linjene har egne veikart: <a href="/nb/flow/roadmap/">Flow</a>, <a href="/nb/cascade/roadmap/">Cascade</a>, <a href="/nb/codesys/roadmap/">HotLoop for CODESYS</a> og <a href="/nb/transmitter/roadmap/">Transmitter</a>. <a href="/nb/products/">Produktlinjen</a> viser alle åtte side om side.

## Klart i dag

- **Nitten innebygde drivere i ett program.** OPC UA, Modbus TCP/RTU, MQTT og Sparkplug B, EtherNet/IP, S7comm, MTConnect, HTTP og REST, UniFi Network, SNMP, BACnet/IP, CODESYS, OPC UA PubSub, Shelly, Firmata, ONVIF, UniFi Protect, UniFi Access, tekst- og serielle protokoller og Box health. Ingen plugin å installere og ingen driverpakke å kjøpe.
- **Et anleggstre med en entitet for hver tag.** Ett ISA-95-tre, id-er som aldri endres, og motorer, ventiler og PID-sløyfer bygd av tagene de virkelig er, så regler, skjermbilder og agenter leses som anlegget.
- **Hjelpere, skript, settpunktoppskrifter, regel-blueprints og loggboken.** Regler som kompileres når du lagrer, navngitte sekvenser, et produktskifte brukt som ett kontrollert steg og lest tilbake, én tidslinje over alt som har skjedd og solen regnet ut på boksen.
- **Glass-skjermbilder for panel, vegg og telefon.** Skjermbilder per rolle, prosesssymboler forbundet med rør, høyytelsesvisningen, innlogging med PIN eller adgangskort på delte paneler, CODESYS-skjermer importert som Glass-skjermbilder og skjermfiler som flytter mellom installasjoner.
- **Veiledede integrasjoner og oppdagelse.** ESPHome-, Zigbee2MQTT-, Tasmota- og Shelly-enheter på MQTT, og enheter som melder seg selv over mDNS, SSDP og DHCP. Alt kommer inn skrivebeskyttet til du armerer det.
- **Energi, vær og alarmvarsling.** Målere lest som energi med tariffer og effektavgift, en takstasjon som én entitet og ISA-18.2-alarmer som varsler en telefon.
- **UniFi, lese og styre.** Network, Protect, Access og strøm. Klienter identifisert på MAC, en OT-overvåking som alarmerer på alt nytt, strømsykluser på porter med pause og beskyttede opplenker, og en selvhelbredende blueprint som sykler porten til en stille enhet én gang og så alarmerer.
- **Historian-mål.** Historikk skrevet til din egen database eller ut som en Kafka-hendelsesstrøm.
- **OPC UA PubSub.** Abonner og publiser over UADP, med signerte og krypterte meldinger, også gjennom en multicast-ruter.
- **Interoperabilitet med Ignition.** OPC UA lest begge veier med Ignition 8.3.9 over en sikret kanal.
- **Edge.** En OPC UA-server for SCADA-et du allerede har, og Sparkplug-publisering med lagre og videresende som holder anlegget i gang uten forbindelse.
- **Edge Relay og flåtestyring.** En liten videresender uten database og skjerm, og en Gateway som følger og styrer hvert registrerte relay.
- **Agenttilgang.** Mer enn 170 verktøy slik at en agent leser anlegget og bare rører det du har armert, gjennom Safe writes.
- **Safe updates og Safe writes.** Bokser følger `:stable` og ruller seg selv tilbake når en oppdatering ikke starter, og hver skriving går gjennom én port med revisjonsspor.

## Neste

- **Roterende nøkler for OPC UA PubSub.** En Security Key Service, slik at signerte og krypterte PubSub-nøkler roterer i stedet for å stå fast.
- **PubSub med Siemens og Beckhoff.** Matrise- og strukturfelt i det HotLoop publiserer, oppdagelsesforespørsler som sendes og besvares, og kjøringer mot Siemens- og Beckhoff-publisere.
- **Brytere i innstillingsskjermen.** Slå OPC UA-serveren, lagre og videresende, MQTT-brokeren og sikkerhetskopier på eller av fra Innstillinger, se om hver kjører, og behold valget gjennom hver omstart og oppgradering, på alle 14 språk.
- **OPC UA mot flere servere.** KEPServerEX, WinCC, Siemens og Beckhoff, med hver kjøring publisert.
- **Rapporter der du leser dem.** Levering gjennom ekte e-postleverandører, til Excel og Google Sheets, og i nettleseren på en telefon.

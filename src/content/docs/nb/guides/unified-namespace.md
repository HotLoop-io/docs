---
title: "Samlet navnerom-programvare på Sparkplug B"
description: "Bygg et samlet navnerom på MQTT Sparkplug B: Relay publiserer fra maskinene, en megler er knutepunktet og Gateway er primærverten."
sidebar:
  label: "Samlet navnerom"
---

Et samlet navnerom er ett sted, vanligvis en MQTT-megler, der hver maskin publiserer dataene sine under et konsekvent navn. Alt som trenger en verdi, leser den der og går aldri til enheten. HotLoop gir deg hver rolle med deler som allerede leveres.

| Rolle | HotLoop-del | Hva den gjør |
|---|---|---|
| Edge-node | [Relay](/nb/relay/overview/) | Poller maskinene og publiserer dem som Sparkplug B, med en diskkø for avbrudd. |
| Knutepunkt | [Den innebygde megleren](/nb/iot/broker/), eller din egen | Bærer navnerommet. |
| Primærvert | [Gateway](/nb/gateway/overview/) | Følger fødsler og dødsfall, beholder historikken, utløser alarmer og skriver målinger til databasen din. |

## Programvare for samlet navnerom, matet av 21 innebygde drivere

Slutt å la dataene ligge i separate strømmer, for HotLoop skriver dem inn i ett navnerom du eier. [Sett opp en gratis demo](https://hotloop.io/free-demo/).

## MQTT Sparkplug B-primærvert, laget etter spesifikasjonen

HotLoop gjør det spesifikasjonen ber om og de fleste integrasjoner hopper over. Den publiserer en retained STATE-birth med en tilhørende will, så edge-nodene ser at verten faller ut uten tidsavbrudd. Den følger sekvensen til hver node og ber en node melde seg på nytt når den hopper over et nummer eller verten kobler til igjen. Den knytter hver death til riktig birth, så et utdatert death-sertifikat aldri tar ned den gjeldende økten.

[Sett opp en gratis demo og koble til den første noden din.](https://hotloop.io/free-demo/)

## Programvare for samlet navnerom av deler som leveres i dag

Dataene fra hver maskin havner på ett sted, med navn og tilstand. HotLoop gir deg hver del. Relay publiserer fra maskinen og en MQTT-megler er knutepunktet. Gateway fungerer som Sparkplug-primærvert og beholder historikken og alarmene. Kjør den innebygde megleren, eller pek alt mot Mosquitto, EMQX eller en annen megler. Installer med Helm eller Podman Quadlet.

[Bygg ditt samlede navnerom, trinn for trinn.](https://hotloop.io/unified-namespace/)

## Trinn 1: velg megleren som passer anlegget ditt

Et anlegg med en håndfull relays trenger bare den innebygde megleren, på som standard på port 1883. Uavhengige Sparkplug-verter, svært høy fan-out, brobygging mellom anlegg eller klynging krever Mosquitto, EMQX eller en annen dedikert megler. Pek Gateway og relayene mot den. [Megler-siden](/nb/iot/broker/) trekker grensen.

## Trinn 2: sett en Relay på hver maskin og gi navnerommet navn

[Installer relayen](/nb/relay/install/), sett `edgePublish.broker`, en `edgePublish.group` for anlegget og en stabil `edgePublish.node` per maskin. Gruppe- og nodenavnene blir første del av hvert topic. Velg dem slik du vil at navnerommet skal leses.

Hver relay poller med Gateways egne drivere, blant annet OPC UA, Modbus, EtherNet/IP, S7comm, MTConnect og HTTP. Den sender hver verdi videre som en Sparkplug B edge-node. Enhetsfilene står i [Modbus til MQTT](/nb/guides/modbus-to-mqtt/) og [OPC UA til MQTT](/nb/guides/opc-ua-to-mqtt/).

## Trinn 3: gjør Gateway til primærvert og les navnerommet

Legg til megleren som en MQTT-enhet og les navnerommet med `spb:`-adresser.

```
spb:Plant|press-line-3||Node/Uptime       a node-level metric
spb:Plant|press-line-3|press-01|Zone1_Temp   a device metric
```

Den retained `STATE`-birth bærer en tilhørende will, så edge-nodene ser at verten faller ut uten tidsavbrudd. Den følger det løpende sekvensnummeret til hver node og ber om en rebirth når en mangler. [Protokollsiden](/nb/iot/protocols/#mqtt-og-sparkplug-b) har detaljene.

## Hold navnerommet helt når nettverket faller ut

En relay legger målinger i en kø på disk. Når megleren er tilbake, spiller den dem av i rekkefølge, hver merket `is_historical`, så navnerommet fyller hullet. Køen rommer opptil 64 MiB som standard.

## Legg til neste maskin fra Gateway, uten å besøke boksen

En enhetsfil som sendes fra Gateway, gjelder live på en relay uten omstart. Å legge til en enhet er en endring i Gateway, ikke et besøk ved boksen. [Flåtestyring](/nb/gateway/fleet/) dekker hvordan du registrerer relays og sender filer.

## Svar på spørsmålene kjøpere stiller først

### Hva er MQTT Sparkplug B?

Sparkplug B gir MQTT-topics og payloads en struktur. Births kunngjør hva en node har, og deaths kunngjør at den er borte. Sekvensnumre lar en vert oppdage et hull og be om en rebirth. HotLoop implementerer begge sider.

### Fungerer HotLoop som Sparkplug B-primærvert?

Ja. HotLoop fungerer som en fullverdig primær vertsapplikasjon. Den publiserer en retained STATE-birth med en tilhørende will og følger sekvensen til hver node. Den ber også om rebirths og knytter hver death til riktig birth.

### Er HotLoop programvare for samlet navnerom?

Ja. Relay er Sparkplug B edge-noden, og en MQTT-megler er knutepunktet. Gateway er primærverten som beholder historikken og alarmene.

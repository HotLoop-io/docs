---
title: "OPC UA-gateway til MQTT som Sparkplug B"
description: "Gjør en OPC UA-server om til MQTT Sparkplug B og server den tilbake som OPC UA, med en gateway som abonnerer og aldri poller. Gratis, uten lisensnøkler."
sidebar:
  label: "OPC UA til MQTT"
---

Maskinen din kjører en OPC UA-server, og resten av anlegget vil ha verdiene på MQTT. HotLoop abonnerer på serveren, publiserer hver verdi på nytt som Sparkplug B og serverer den tilbake som OPC UA.

Tjueen innebygde drivere samler OPC UA, Modbus og Sparkplug B i ett navnerom du eier. Det er gratis, uten lisensnøkler. [Sett opp en gratis demo](https://hotloop.io/free-demo/) på din egen OPC UA-server.

## Ha OPC UA PubSub i samme strøm som resten av anlegget

OPC UA PubSub går inn i samme strøm som alle andre drivere, så ett navnerom bærer hele anlegget. [Sett opp en gratis demo](https://hotloop.io/free-demo/).

## Pek Relay mot serveren og les den første noden

Oppgi serveren og node-ID-ene i én enhetsfil, så leser Relay dem.

```json
{
  "devices": [
    {
      "id": "press-01",
      "name": "Press 1",
      "protocol": "opcua",
      "address": "opc.tcp://press-01.local:4840",
      "enabled": true,
      "pollIntervalMs": 1000
    }
  ],
  "tags": [
    {
      "deviceId": "press-01",
      "name": "Zone1_Temp",
      "address": "ns=2;s=Zone1.Temp",
      "dataType": "float",
      "enabled": true
    }
  ]
}
```

[Installer Relay](/nb/relay/install/) med Helm eller Podman Quadlet og oppgi megleren og gruppen din. Taggene dukker da opp som en Sparkplug B edge-node.

## La serveren sende hver endring i stedet for å polle ved hver skanning

OPC UA-driveren ber serveren om å sende en verdi når den endrer seg. Serveren setter en rate den kan holde, så ingen skanning gjentar det samme spørsmålet.

En server som avviser et abonnement, får samlede lesinger, og enheten fortsetter å kjøre. Hvis et abonnement ikke leverer noe, leser driveren til enheten kobler til igjen. En tapt første publisering lar aldri et settpunkt stå med dårlig kvalitet.

## Koble til en sikret server med brukernavn og passord

Driveren har kjørt mot Ignition 8.3.9 begge veier, med brukernavn og passord over en sikret kanal. Sertifikatet og trust store til en sikret server ligger i relayens datavolum og overlever at poden flyttes. [Protokollsiden](/nb/iot/protocols/#opc-ua) lister alt annet den har kjørt mot.

## Server verdiene tilbake til SCADA-systemet som OPC UA

HotLoop Edge og Gateway kjører sin egen [OPC UA-server](/nb/edge/opc-ua-server/). Et SCADA-system leser det de samler inn, selv fra enheter som aldri har snakket OPC UA. Bruk Gateway som det ene OPC UA-endepunktet for en hel linje.

## Gå videre med Modbus, et samlet navnerom og lagre og videresende

- [Modbus til MQTT](/nb/guides/modbus-to-mqtt/), for enheter som snakker Modbus.
- [Et samlet navnerom på Sparkplug B](/nb/guides/unified-namespace/).
- [Edge-publisering og lagre og videresende](/nb/edge/edge-publish/).

---
title: "Modbus TCP-gateway og Modbus til MQTT"
description: "En Modbus TCP-gateway for PLS-er, frekvensomformere og målere: fire ordrekkefølger, 40001-nummerering og Modbus til MQTT i ett steg. Gratis, uten lisensnøkler."
sidebar:
  label: "Modbus til MQTT"
---

Måleren, frekvensomformeren eller PLS-en din snakker Modbus, og noe lenger opp vil ha verdiene på MQTT. HotLoop er den korteste veien, og den fortsetter å virke når nettverket faller ut. Velg en av tre veier etter hva boksen skal brukes til.

| Vei | Bruk den når |
|---|---|
| [Relay](/nb/relay/overview/) | Du vil ha en headless boks ved maskinen som poller og videresender, uten database og uten skjerm. |
| [Gateway, Edge eller IoT](/nb/gateway/overview/) | Du vil ha skjermer, alarmer og en historian ved siden av pollingen, og en megler i samme prosess. |
| [Flow](/nb/flow/overview/) | Du vil koble det selv, med en transformasjon mellom registeret og topicet. |

## En Modbus til MQTT-gateway for linjen du allerede kjører

Flytt Modbus til MQTT i ett hopp og behold taggene i et navnerom du eier. [Sett opp en gratis demo](https://hotloop.io/free-demo/).

## Modbus TCP-gateway: velg ordrekkefølgen manualen din oppgir

Leverandørene er uenige om hvilket register som kommer først i en float32. HotLoop støtter alle fire ordrekkefølgene, ABCD, CDAB, BADC og DCBA, under navnene leverandørmanualene oppgir. Sett en standard for enheten og overstyr den per tag. Resultatet er flyttallet enheten faktisk har, ved første lesing.

[Prøv dine egne to registre i demoen for ordrekkefølge.](https://hotloop.io/integrations/modbus/#wo-title)

## Modbus til MQTT i ett steg

HotLoop leser Modbus TCP- og RTU-enheter og publiserer dem til MQTT-megleren din, som vanlige topics eller som Sparkplug B. Den serverer de samme verdiene på OPC UA. Sett den headless Relay på en hvilken som helst rimelig boks ved maskinen. Målingene havner i en diskkø når opplenken faller ut og spilles av igjen når den kommer tilbake. Du beholder dataene og slipper limkoden.

[Følg Modbus til MQTT trinn for trinn.](https://hotloop.io/modbus-to-mqtt/)

## En PLS-gateway for hele anlegget

Modbus har vært arbeidshesten for anleggsdata siden 1979. HotLoop er en PLS-gateway med tjueen innebygde drivere. Den samme boksen leser OPC UA, EtherNet/IP, S7comm, MTConnect og mer ved siden av Modbus. Modbus-driveren ble verifisert mot ekte Modbus-servere over TCP på bare metal, testet 2026-11-17. Hver driver oppgir hva den ble testet mot. Legg til historikken og alarmene i HotLoop Gateway, så dekker ett verktøy hele anlegget.

[Se HotLoop Gateway.](https://hotloop.io/gateway/)

## Publiser Modbus fra en Relay med én enhetsfil

Gi relayen en megler å publisere til og en Sparkplug-gruppe-ID. Den leser én enhetsfil, og `protocol` og `address` gjør enheten til en Modbus-enhet.

```json
{
  "devices": [
    {
      "id": "meter-01",
      "name": "Line meter",
      "protocol": "modbus",
      "address": "10.0.1.50:502",
      "enabled": true,
      "pollIntervalMs": 1000
    }
  ],
  "tags": [
    {
      "deviceId": "meter-01",
      "name": "Voltage",
      "address": "holding:100:float32:CDAB",
      "dataType": "float",
      "enabled": true
    }
  ]
}
```

Installer relayen med [Helm eller Podman Quadlet](/nb/relay/install/) og pek den mot megleren. Hver måling går da ut som en Sparkplug B edge-node, med births, sekvensnumre og deaths etter spesifikasjonen.

## Skriv registeradressen slik manualen oppgir den

Modbus-feil er stille. Et flyttall over to registre med feil ordrekkefølge er et plausibelt tall som ikke er sannheten. Les disse fire linjene før du stoler på en skjerm.

```
holding:100:float32:CDAB    a float across registers 100-101, word-swapped
holding:40:bit3             bit 3 of register 40
input:12:int16              a signed input register
coil:5                      a single coil
```

- **Ordrekkefølge.** Alle fire rekkefølgene, `ABCD`, `CDAB`, `BADC` og `DCBA`, støttes. Sett en standard for enheten med `byteOrder` og overstyr per tag med det fjerde feltet.
- **Nummerering.** Adressene er rå og nullbaserte. Hvis tegningene dine bruker nummerering i stil med 40001, sett `oneBased: true` og skriv tallene fra tegningene.
- **Blokker.** Tilstøtende og nesten tilstøtende registre slås sammen til én forespørsel, så seksti tagger blir en håndfull lesinger.

[Protokollsiden](/nb/iot/protocols/#modbus-tcprtu) har hele referansen og sier hva driveren har kjørt mot.

## Behold hver måling når opplenken faller ut

Relayen legger målinger i en kø i en fil på disk. Når megleren er tilbake, tømmes køen med den eldste først, før live-målinger går ut. Hver avspilte måling er merket `is_historical`, så verten lenger opp aldri forveksler en avspilling med tagens nåværende verdi. Køen rommer opptil 64 MiB som standard. Leveringen skjer minst én gang, så sørg for at det som bruker den, godtar en duplikat etter et krasj midt i avspillingen.

## Publiser fra Gateways egen megler uten å rulle ut noe ekstra

HotLoop kjører en MQTT-megler i samme prosess, på som standard og lyttende på port 1883. Legg Modbus-enheten til i Gateway og publiser til den megleren med [edge-publisering](/nb/edge/edge-publish/). En liten installasjon har ikke noe ekstra å rulle ut. For mange anlegg eller tung fan-out, pek den mot Mosquitto, EMQX eller en annen dedikert megler. [Siden om den innebygde megleren](/nb/iot/broker/) sier når du bør bruke hvilken.

## Omform verdien med Flow før den når topicet

Flow har Modbus-lese- og skrivenoder og MQTT 5-noder. Koble en Modbus-lesing til en MQTT-ut, med en Function- eller Change-node imellom for å omforme verdien. [Hurtigstarten](/nb/flow/quick-start/) får Flow i gang.

## Gå videre med et samlet navnerom, OPC UA og Relay

- [Bygg et samlet navnerom på Sparkplug B](/nb/guides/unified-namespace/) med den samme relayen.
- [OPC UA til MQTT](/nb/guides/opc-ua-to-mqtt/), for enheter som snakker OPC UA.
- [Installer Relay](/nb/relay/install/).

## Svar på spørsmålene kjøpere stiller først

### Hva er en Modbus TCP-gateway?

En Modbus TCP-gateway leser registre fra PLS-er, frekvensomformere og målere og sender verdiene videre til det som trenger dem. HotLoop gjør det med en innebygd Modbus-driver. Den serverer verdiene over OPC UA, MQTT og Sparkplug B.

### Hvordan får jeg Modbus til MQTT?

HotLoop poller Modbus TCP- og RTU-enheter og publiserer dem til en MQTT-megler, som vanlige topics eller som Sparkplug B. Den headless Relay gjør samme jobb på en rimelig boks ved maskinen. Den legger målinger i en diskkø til opplenken er tilbake.

### Er HotLoop en PLS-gateway for mer enn Modbus?

Ja. HotLoop leveres med tjueen innebygde drivere. De omfatter OPC UA, Modbus TCP og RTU, MQTT og Sparkplug B, EtherNet/IP, S7comm, MTConnect, BACnet/IP og SNMP. Hver driver oppgir hva den ble testet mot.

---
title: "Gateway da OPC UA a MQTT in Sparkplug B"
description: "Trasforma un server OPC UA in MQTT Sparkplug B e restituiscilo come OPC UA, con un gateway che si sottoscrive senza polling. Gratis, senza chiavi di licenza."
sidebar:
  label: "OPC UA a MQTT"
---

La tua macchina ha un server OPC UA e il resto dello stabilimento vuole quei valori su MQTT. HotLoop si sottoscrive al server, ripubblica ogni valore come Sparkplug B e lo serve di nuovo come OPC UA.

Venti driver nativi riuniscono OPC UA, Modbus e Sparkplug B in un unico namespace che è tuo. È gratuito, senza chiavi di licenza. [Configura una demo gratuita](https://hotloop.io/free-demo/) sul tuo server OPC UA.

## Tieni OPC UA PubSub nello stesso flusso del resto dello stabilimento

OPC UA PubSub entra nello stesso flusso di ogni altro driver, così un unico namespace porta l'intero stabilimento. [Configura una demo gratuita](https://hotloop.io/free-demo/).

## Punta il Relay al server e leggi il tuo primo nodo

Indica il server e gli id dei nodi in un unico file di dispositivo, e il Relay li legge.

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

[Installa il Relay](/it/relay/install/) con Helm o Podman Quadlet e indica il tuo broker e il gruppo. I tag compaiono allora come un nodo edge Sparkplug B.

## Lascia che il server invii ogni cambiamento invece di fare polling a ogni scansione

Il driver OPC UA chiede al server di inviare un valore quando cambia. Il server stabilisce una frequenza che può sostenere, così nessuna scansione ripete la stessa domanda.

Un server che rifiuta una sottoscrizione riceve letture a blocchi, e il dispositivo continua a funzionare. Se una sottoscrizione non consegna nulla, il driver legge finché il dispositivo si riconnette. Una prima pubblicazione persa non lascia mai un setpoint con lettura cattiva.

## Connettiti a un server protetto con nome utente e password

Il driver ha girato con Ignition 8.3.9 in entrambi i sensi, con nome utente e password su un canale protetto. Il certificato e il trust store di un server protetto stanno nel volume dati del relay e sopravvivono allo spostamento del pod. [La pagina dei protocolli](/it/iot/protocols/#opc-ua) elenca tutto il resto con cui è stato provato.

## Restituisci i valori al tuo SCADA come OPC UA

HotLoop Edge e il Gateway eseguono un proprio [server OPC UA](/it/edge/opc-ua-server/). Un SCADA legge ciò che raccolgono, anche da dispositivi che non hanno mai parlato OPC UA. Usa il Gateway come unico endpoint OPC UA di un'intera linea.

## Vai avanti con Modbus, un namespace unificato e lo store-and-forward

- [Da Modbus a MQTT](/it/guides/modbus-to-mqtt/), per i dispositivi che parlano Modbus.
- [Un namespace unificato su Sparkplug B](/it/guides/unified-namespace/).
- [Pubblicazione edge e store-and-forward](/it/edge/edge-publish/).

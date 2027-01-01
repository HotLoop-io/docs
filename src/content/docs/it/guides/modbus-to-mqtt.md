---
title: "Gateway Modbus TCP e da Modbus a MQTT"
description: "Gateway Modbus TCP per PLC, azionamenti e contatori: quattro ordini di parola, numerazione 40001, da Modbus a MQTT in un passo. Gratis, senza chiavi di licenza."
sidebar:
  label: "Da Modbus a MQTT"
---

Il tuo contatore, azionamento o PLC parla Modbus, e qualcosa a monte vuole quei valori su MQTT. HotLoop è la strada più breve e continua a funzionare quando la rete cade. Scegli una delle tre vie in base a cosa serve il dispositivo.

| Via | Usala quando |
|---|---|
| [Relay](/it/relay/overview/) | Vuoi un dispositivo headless accanto alla macchina che interroga e inoltra, senza database e senza schermo. |
| [Gateway, Edge o IoT](/it/gateway/overview/) | Vuoi schermate, allarmi e uno storico accanto al polling, e un broker nello stesso processo. |
| [Flow](/it/flow/overview/) | Vuoi cablarlo tu stesso, con una trasformazione tra il registro e il topic. |

## Un gateway da Modbus a MQTT per la linea che usi già

Porta Modbus su MQTT in un solo passaggio e tieni i tag in un namespace che è tuo. [Configura una demo gratuita](https://hotloop.io/free-demo/).

## Gateway Modbus TCP: scegli l'ordine di parola stampato sul tuo manuale

I produttori non sono d'accordo su quale registro venga per primo in un float32. HotLoop supporta tutti e quattro gli ordini di parola, ABCD, CDAB, BADC e DCBA, con i nomi stampati nei manuali dei produttori. Imposta un valore predefinito per il dispositivo e sovrascrivilo per tag. Il risultato è il float che il dispositivo contiene, alla prima lettura.

[Prova i tuoi due registri nella demo dell'ordine di parola.](https://hotloop.io/integrations/modbus/#wo-title)

## Da Modbus a MQTT in un solo passaggio

HotLoop legge i dispositivi Modbus TCP e RTU e li pubblica sul tuo broker MQTT, come topic semplici o come Sparkplug B. Serve gli stessi valori su OPC UA. Metti il Relay headless su qualsiasi dispositivo economico accanto alla macchina. Le letture si accodano su disco quando il collegamento verso l'alto cade e vengono riprodotte quando torna. Tieni i dati e perdi il codice di raccordo.

[Segui da Modbus a MQTT passo dopo passo.](https://hotloop.io/modbus-to-mqtt/)

## Un gateway PLC per tutto lo stabilimento

Modbus è il cavallo di battaglia dei dati di stabilimento dal 1979. HotLoop è un gateway PLC con venti driver nativi. Lo stesso dispositivo legge OPC UA, EtherNet/IP, S7comm, MTConnect e altro accanto a Modbus. Il driver Modbus è stato verificato su veri server Modbus via TCP su hardware reale, testato il 2026-11-17. Ogni driver indica con cosa è stato testato. Aggiungi lo storico e gli allarmi in HotLoop Gateway e un solo strumento copre l'intero sito.

[Scopri HotLoop Gateway.](https://hotloop.io/gateway/)

## Pubblica Modbus da un Relay con un solo file di dispositivo

Dai al relay un broker su cui pubblicare e un id di gruppo Sparkplug. Legge un file di dispositivo, e `protocol` e `address` rendono il dispositivo un dispositivo Modbus.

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

Installa il relay con [Helm o Podman Quadlet](/it/relay/install/) e puntalo verso il broker. Ogni lettura esce poi come nodo edge Sparkplug B, con nascite, numeri di sequenza e morti secondo la specifica.

## Scrivi l'indirizzo del registro come lo stampa il manuale

Gli errori Modbus passano inosservati. Un float su due registri con l'ordine di parola sbagliato è un numero plausibile che non è la verità. Leggi queste quattro righe prima di fidarti di una schermata.

```
holding:100:float32:CDAB    a float across registers 100-101, word-swapped
holding:40:bit3             bit 3 of register 40
input:12:int16              a signed input register
coil:5                      a single coil
```

- **Ordine di parola.** Tutti e quattro gli ordini, `ABCD`, `CDAB`, `BADC` e `DCBA`, sono supportati. Imposta un valore predefinito per il dispositivo con `byteOrder` e sovrascrivilo per tag con il quarto campo.
- **Numerazione.** Gli indirizzi sono grezzi e partono da zero. Se i tuoi schemi usano la numerazione tipo 40001, imposta `oneBased: true` e scrivi i numeri degli schemi.
- **Blocchi.** I registri adiacenti e quasi adiacenti si fondono in una sola richiesta, così sessanta tag diventano una manciata di letture.

La [pagina dei protocolli](/it/iot/protocols/#modbus-tcprtu) contiene il riferimento completo e indica con cosa è stato provato il driver.

## Conserva ogni lettura quando il collegamento verso l'alto cade

Il relay accoda le letture in un file su disco. Quando il broker torna, la coda si svuota partendo dalla più vecchia, prima che escano le letture in tempo reale. Ogni lettura riprodotta è marcata `is_historical`, così l'host a monte non scambia mai una riproduzione per il valore corrente del tag. La coda contiene fino a 64 MiB per impostazione predefinita. La consegna è almeno una volta, quindi assicurati che chi la consuma accetti un duplicato dopo un crash a metà riproduzione.

## Pubblica dal broker del Gateway senza distribuire nulla in più

HotLoop esegue un broker MQTT nello stesso processo, attivo per impostazione predefinita, in ascolto sulla porta 1883. Aggiungi il dispositivo Modbus al Gateway e pubblica su quel broker con [la pubblicazione edge](/it/edge/edge-publish/). Una piccola installazione non ha nulla in più da distribuire. Per molti siti o un fan-out intenso, puntalo su Mosquitto, EMQX o un altro broker dedicato. [La pagina del broker integrato](/it/iot/broker/) spiega quando usare quale.

## Rimodella il valore con Flow prima che arrivi al topic

Flow ha nodi di lettura e scrittura Modbus e nodi MQTT 5. Collega una lettura Modbus a un'uscita MQTT, con un nodo Function o Change in mezzo per rimodellare il valore. La [guida rapida](/it/flow/quick-start/) mette in funzione Flow.

## Vai avanti con un namespace unificato, OPC UA e il Relay

- [Costruisci un namespace unificato su Sparkplug B](/it/guides/unified-namespace/) con lo stesso relay.
- [Da OPC UA a MQTT](/it/guides/opc-ua-to-mqtt/), per i dispositivi che parlano OPC UA.
- [Installa il Relay](/it/relay/install/).

## Le risposte alle domande che chi compra pone per prime

### Che cos'è un gateway Modbus TCP?

Un gateway Modbus TCP legge i registri di PLC, azionamenti e contatori e passa i valori a ciò che ne ha bisogno. HotLoop lo fa con un driver Modbus nativo. Serve i valori su OPC UA, MQTT e Sparkplug B.

### Come porto Modbus su MQTT?

HotLoop interroga i dispositivi Modbus TCP e RTU e li pubblica su un broker MQTT, come topic semplici o come Sparkplug B. Il Relay headless fa lo stesso lavoro su un dispositivo economico accanto alla macchina. Accoda le letture su disco finché il collegamento verso l'alto non torna.

### HotLoop è un gateway PLC per qualcosa di più di Modbus?

Sì. HotLoop include venti driver nativi. Tra questi ci sono OPC UA, Modbus TCP e RTU, MQTT e Sparkplug B, EtherNet/IP, S7comm, MTConnect, BACnet/IP e SNMP. Ogni driver indica con cosa è stato testato.

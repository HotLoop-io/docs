---
title: "Software per namespace unificato Sparkplug B"
description: "Costruisci un namespace unificato su MQTT Sparkplug B: i Relay pubblicano dalle macchine, un broker fa da hub e il Gateway è l'host primario."
sidebar:
  label: "Namespace unificato"
---

Un namespace unificato è un unico posto, di solito un broker MQTT, dove ogni macchina pubblica i propri dati con un nome coerente. Tutto ciò che ha bisogno di un valore lo legge lì e non va mai al dispositivo. HotLoop ti dà ogni ruolo con componenti che esistono già.

| Ruolo | Componente HotLoop | Cosa fa |
|---|---|---|
| Nodo edge | [Relay](/it/relay/overview/) | Interroga le macchine e le pubblica come Sparkplug B, con una coda su disco per le interruzioni. |
| Hub | [Il broker integrato](/it/iot/broker/), o il tuo | Trasporta il namespace. |
| Host primario | [Gateway](/it/gateway/overview/) | Tiene traccia di nascite e morti, conserva lo storico, genera allarmi e scrive le letture nel tuo database. |

## Software per il namespace unificato, alimentato da 21 driver nativi

Smetti di lasciare i dati in flussi separati: HotLoop li scrive in un unico namespace che è tuo. [Configura una demo gratuita](https://hotloop.io/free-demo/).

## Host primario MQTT Sparkplug B, fedele alla specifica

HotLoop fa ciò che la specifica richiede e che la maggior parte delle integrazioni salta. Pubblica una nascita STATE retained con un will corrispondente, così i nodi edge vedono cadere l'host senza attendere alcun timeout. Tiene traccia della sequenza di ogni nodo e chiede a un nodo di annunciarsi di nuovo quando salta un numero o l'host si riconnette. Abbina ogni morte alla nascita giusta, così un certificato di morte obsoleto non abbatte mai la sessione corrente.

[Configura una demo gratuita e collega il tuo primo nodo.](https://hotloop.io/free-demo/)

## Software per namespace unificato con componenti già disponibili oggi

I dati di ogni macchina arrivano in un unico posto con un nome e uno stato. HotLoop ti dà ogni componente. I Relay pubblicano dalla macchina e un broker MQTT fa da hub. Il Gateway fa da host primario Sparkplug e conserva lo storico e gli allarmi. Usa il broker integrato, oppure punta tutto su Mosquitto, EMQX o qualsiasi altro broker. Installa con Helm o Podman Quadlet.

[Costruisci il tuo namespace unificato, passo dopo passo.](https://hotloop.io/unified-namespace/)

## Passo 1: scegli il broker adatto al tuo stabilimento

Uno stabilimento con una manciata di relay ha bisogno solo del broker integrato, attivo per impostazione predefinita sulla porta 1883. Host Sparkplug indipendenti, un fan-out molto alto, il bridging tra siti o il clustering richiedono Mosquitto, EMQX o un altro broker dedicato. Punta il Gateway e i relay verso di esso. [La pagina del broker](/it/iot/broker/) traccia il confine.

## Passo 2: metti un Relay su ogni macchina e dai un nome al namespace

[Installa il relay](/it/relay/install/), imposta `edgePublish.broker`, un `edgePublish.group` per lo stabilimento e un `edgePublish.node` stabile per macchina. I nomi del gruppo e del nodo diventano la prima parte di ogni topic. Sceglili come vuoi che si legga il namespace.

Ogni relay interroga con i driver del Gateway stesso, tra cui OPC UA, Modbus, EtherNet/IP, S7comm, MTConnect e HTTP. Inoltra ogni valore come nodo edge Sparkplug B. I file di dispositivo sono in [Da Modbus a MQTT](/it/guides/modbus-to-mqtt/) e [Da OPC UA a MQTT](/it/guides/opc-ua-to-mqtt/).

## Passo 3: fai del Gateway l'host primario e leggi il namespace

Aggiungi il broker come dispositivo MQTT e leggi il namespace con indirizzi `spb:`.

```
spb:Plant|press-line-3||Node/Uptime       a node-level metric
spb:Plant|press-line-3|press-01|Zone1_Temp   a device metric
```

La sua nascita `STATE` retained porta un will corrispondente, così i nodi edge vedono cadere l'host senza attendere alcun timeout. Tiene traccia del numero di sequenza progressivo di ogni nodo e chiede un rebirth quando ne manca uno. [La pagina dei protocolli](/it/iot/protocols/#mqtt-e-sparkplug-b) ha i dettagli.

## Mantieni completo il namespace quando la rete cade

Un relay accoda le letture su disco. Quando il broker torna, le riproduce in ordine, ciascuna marcata `is_historical`, così il namespace riempie il vuoto. La coda contiene fino a 64 MiB per impostazione predefinita.

## Aggiungi la macchina successiva dal Gateway, senza andare fisicamente sul dispositivo

Un file di dispositivo inviato dal Gateway si applica a caldo su un relay, senza riavvio. Aggiungere un dispositivo è una modifica fatta al Gateway, non una visita al dispositivo. [La gestione della flotta](/it/gateway/fleet/) spiega come registrare i relay e inviare i file.

## Le risposte alle domande che chi compra pone per prime

### Che cos'è MQTT Sparkplug B?

Sparkplug B dà una struttura ai topic e ai payload MQTT. Le nascite annunciano ciò che un nodo possiede e le morti annunciano che se n'è andato. I numeri di sequenza permettono a un host di accorgersi di un buco e di chiedere un rebirth. HotLoop implementa entrambi i lati.

### HotLoop funziona come host primario Sparkplug B?

Sì. HotLoop agisce come un'applicazione host primaria completa. Pubblica una nascita STATE retained con un will corrispondente e tiene traccia della sequenza di ogni nodo. Richiede anche i rebirth e abbina ogni morte alla nascita giusta.

### HotLoop è un software per namespace unificato?

Sì. Il Relay è il nodo edge Sparkplug B e un broker MQTT è l'hub. Il Gateway è l'host primario che conserva lo storico e gli allarmi.

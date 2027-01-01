---
title: "Installa HotLoop e leggi il tuo PLC oggi"
description: "Installa qualsiasi prodotto HotLoop con Helm su k3s o Podman Quadlet su un dispositivo, e lascia che segua il tag stable e si aggiorni da solo."
sidebar:
  label: "Installazione"
---

Vuoi che HotLoop legga le tue apparecchiature senza una lunga messa in opera, e due vere strade di installazione ti ci portano. Usa Helm su k3s o su qualsiasi Kubernetes, oppure Podman con Quadlet su un dispositivo che non sta in un cluster. Entrambe continuano a girare anche dopo che la shell che le ha avviate non c'è più. Un semplice `podman run` va bene per provare, e la pagina di Flow lo dice, ma non è un'installazione.

## Scegli la strada di installazione adatta al tuo dispositivo

| Hai | Usa | Pagina |
|---|---|---|
| Un cluster k3s o Kubernetes | Helm | [k3s e Helm](/it/install/helm/) |
| Una scheda ARM economica, un NUC o un piccolo PC industriale, senza cluster | Podman Quadlet | [Podman Quadlet](/it/install/quadlet/) |
| L'uno o l'altro, e vuoi sapere come si comportano gli aggiornamenti | | [Aggiornamenti sicuri](/it/install/auto-update/) |

## Installa oggi uno degli otto prodotti

| Prodotto | Ultimo rilascio | Helm | Quadlet | Da dove iniziare |
|---|---|---|---|---|
| [HotLoop IoT](/it/iot/overview/) | {{hotloop}} | Sì | Sì | [Installa IoT](/it/iot/install/) |
| [HotLoop Edge](/it/edge/overview/) | {{hotloop}} | Sì | Sì | [Installa Edge](/it/edge/install/) |
| [HotLoop Gateway](/it/gateway/overview/) | {{hotloop}} | Sì | Sì | [Installa il Gateway](/it/gateway/install/) |
| [HotLoop Relay](/it/relay/overview/) | {{hotloop}} | Sì | Sì | [Installa il Relay](/it/relay/install/) |
| [HotLoop Flow](/it/flow/overview/) | {{flow}} | Sì | Sì | [Installa Flow](/it/flow/install/) |
| [HotLoop Cascade](/it/cascade/overview/) | {{cascade}} | Sì, senza login | Sì, senza login, vedi [Cascade con Podman Quadlet](/it/cascade/quadlet/) | [Eseguire Cascade](/it/cascade/running/) |
| [HotLoop for CODESYS](/it/codesys/overview/) | {{codesys}} | Sì, oppure l'App Store di EmberCORE | No | [Installa HotLoop for CODESYS](/it/codesys/install/) |
| [HotLoop Transmitter](/it/transmitter/overview/) | 1.3.0 | No, è una libreria CODESYS | No, è una libreria CODESYS | [Installa Transmitter](/it/transmitter/install/) |

HotLoop IoT, Edge, Gateway e Relay escono da un unico tag, in blocco, quindi condividono il numero di versione. Flow, Cascade, HotLoop for CODESYS e Transmitter hanno il proprio. Le unità Quadlet di IoT, Edge e Gateway richiedono Podman 5.0 o successivo, e quella di Relay è stata provata su Podman 4.9.3. Debian Bookworm include Podman 4.3, che non ha Quadlet, quindi un dispositivo a basso costo deve passare a Trixie o successivo.

## Installa dall'App Store di EmberNET in 1 minuto e 7 secondi

Su EmberNET l'installazione è l'App Store. Esegue per te lo stesso chart Helm sul nodo che scegli, così salti il chart, il file dei valori e la riga di comando. L'abbiamo cronometrato su un nodo reale: 1 minuto e 7 secondi dall'apertura dell'App Store alle letture dal vivo sulla bacheca.

<figure>
<video controls preload="none" playsinline width="1920" height="1080" poster="/embernet-install/poster.webp" aria-label="Installing HotLoop Gateway from the EmberNET App Store, start to live data in 1 minute 7 seconds" style="width:100%;height:auto;aspect-ratio:16/9">
<source src="/embernet-install/install-hotloop-on-embernet.mp4" type="video/mp4" />
<source src="/embernet-install/install-hotloop-on-embernet.webm" type="video/webm" />
Il browser non può riprodurre questo video. <a href="/embernet-install/install-hotloop-on-embernet.mp4">Scaricalo</a>.
</video>
<figcaption>One take, real time. The clock runs from the moment the App Store opens until HotLoop is reading data, and the wait for the install is shown at four times speed.</figcaption>
</figure>

1. In EmberCORE aprite l'**App Store**.

   ![L'App Store di EmberCORE con i filtri Categoria, Editore e Ordinamento](/embernet-install/hotloop-install-01-app-store.webp)

2. Scegliete la categoria **HotLoop**, poi premete **Distribuisci** su HotLoop Gateway. Ogni prodotto HotLoop ha la sua scheda in questa categoria.

   ![L'App Store filtrato sulla categoria HotLoop, con le schede HotLoop Cascade, Edge, Relay, Flow, Gateway e IoT](/embernet-install/hotloop-install-02-hotloop-apps.webp)

3. Scegliete il nodo e premete di nuovo **Distribuisci**.

   ![La finestra per distribuire HotLoop Gateway con un nodo scelto](/embernet-install/hotloop-install-03-choose-node.webp)

4. EmberCORE conferma l'installazione e HotLoop Gateway compare in **App in esecuzione** con la sua versione e il suo indirizzo Flux.

   ![Il messaggio di EmberCORE che HotLoop Gateway si sta installando sul nodo](/embernet-install/hotloop-install-04-installing.webp)

   ![App in esecuzione con HotLoop Gateway attivo, la sua versione, il suo indirizzo Flux online e i pulsanti Avvia, Apri, Shell del pod, Shell del dispositivo e Rimuovi](/embernet-install/hotloop-install-05-running.webp)

5. Premete **Avvia**. EmberCORE vi fa accedere e HotLoop si apre con lo stato del dispositivo già in lettura: la prima cosa che vedete sono dati in tempo reale.

   ![HotLoop Gateway aperto in EmberCORE con l'accesso già fatto, con un dispositivo, 4 tag su 4 che riportano e nessun allarme, con Glass nel menu](/embernet-install/hotloop-install-06-hotloop-signed-in.webp)

6. Fissate i tag che vi interessano e diventano indicatori in tempo reale sulla bacheca.

   ![La finestra per fissare i tag alla bacheca, con i tag di CPU, memoria e disco del nodo](/embernet-install/hotloop-install-07-pin-a-tag.webp)

   ![La bacheca di HotLoop con indicatori in tempo reale per CPU, memoria e disco del nodo, con Glass nel menu](/embernet-install/hotloop-install-08-board-live.webp)

La documentazione di EmberNET segue la stessa installazione pagina per pagina: [HotLoop Gateway su EmberNET](https://embernet.ai/docs/app-store/hotloop).

## Proteggi i tuoi dati prima che un vero impianto dipenda da loro

- Leggi [il write gate](/it/gateway/write-gate/). È identico in ogni prodotto, ed è il motivo per cui nulla muove una macchina che non hai armato.
- Su un dispositivo a basso costo, metti il database su un SSD USB e non sulla scheda SD. Lo storico scrive tutto il giorno, tutti i giorni, e le schede SD si consumano proprio per questo.
- Fai il backup della chiave delle password dei dispositivi. Sta fuori dal database e fuori da un backup, quindi fa parte dei tuoi dati. [Backup](/it/iot/backup/) spiega come.
- Fai un backup prima di far salire un sito a un altro prodotto o di aggiornare tra due rilasci, e copialo fuori dal dispositivo.

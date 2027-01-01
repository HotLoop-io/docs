---
title: "HotLoop Edge: HMI di bordo anche senza WAN"
description: "Metti un HMI di bordo accanto alla macchina con HotLoop Glass, un server OPC UA e la pubblicazione Sparkplug B, e conserva ogni lettura quando cade la WAN."
sidebar:
  label: "Panoramica"
---

:::note[Edge è disponibile dalla versione 4.18.10]
Scarica l'immagine `ghcr.io/hotloop-io/hotloop-edge:{{hotloop}}`, compilata per amd64, arm64 e arm/v7, oppure il chart `hotloop-edge` da `https://hotloop.io/hotloop`. L'immagine pesa circa 68 MB su amd64 e 64 MB su arm, ed entrambi si scaricano senza login. Le unità Quadlet sono nella directory `edge/` di [Podman Quadlet](/it/install/quadlet/), e [la pagina di installazione](/it/edge/install/) descrive ogni percorso. Il Gateway pubblica Sparkplug verso monte dal bordo dalla 4.5.0. Dalla 4.18.10, Edge fa lo stesso lavoro nella sua piccola immagine.
:::

Un guasto della WAN non dovrebbe mai spegnere lo schermo della tua macchina, e con Edge non lo fa. Edge è una scatola fissata accanto alla linea. Legge la macchina ed esegue le tue regole sul posto, così la linea resta visibile. Quando il collegamento torna, racconta al resto dell'impianto ciò che ha visto. Ogni scrittura passa dallo stesso cancello di scrittura del resto di HotLoop.

Ha tutto ciò che ha [IoT](/it/iot/overview/), più due cose che contano sul bordo.

## Metti un HMI di bordo davanti all'operatore

Serve uno schermo accanto alla macchina, e deve continuare a funzionare. HotLoop Glass è un HMI di bordo nel browser, su qualsiasi scatola economica accanto alla macchina. È un software HMI per panel PC con una modalità chiosco HMI. Colleghi una schermata a un display fisico e la modalità pannello la apre a pieno schermo. Usalo accanto a Ignition Edge, oppure sceglilo come alternativa a Ignition Edge nei siti senza licenza. [Installa HotLoop Edge sulla tua scatola](/it/edge/install/).

## Conserva ogni lettura quando cade la WAN

- **[Pubblicazione Sparkplug e store-and-forward](/it/edge/edge-publish/).** Edge pubblica verso monte tutto ciò che legge come nodo di bordo Sparkplug B. Quando il collegamento cade, Edge accumula su disco e riproduce in ordine appena torna. Lo storico a monte riceve il buco riempito e non un vuoto, finché l'interruzione sta nella coda. La coda è di 64 MiB per impostazione predefinita, circa 248.000 letture. Copre circa 41 minuti a 100 letture al secondo e circa due minuti a 2000. Oltre, le letture più vecchie escono per prime e ognuna viene contata, e `edgePublish.queueMaxBytes` alza il limite. Le letture restano in memoria finché il broker non le conferma e passano su disco quando si ferma. Un test interrompe il collegamento sotto carico, termina il processo a metà interruzione e conta ogni lettura. Con il collegamento attivo, un arresto brusco costa al massimo circa una scansione di letture.
- **[Server OPC UA](/it/edge/opc-ua-server/).** Il server è protetto. Un client scrive un tag scrivibile tramite le Scritture sicure, con lo stesso armamento e lo stesso audit di ogni altra scrittura. Lo SCADA che hai già vede ogni tag senza nuovi driver. Ignition 8.3.9 l'ha letto da capo a fondo. È attivo dal primo avvio, sulla porta 4840.

Schermate e logica locali continuano a funzionare con il collegamento a monte interrotto. Un test avvia il binario reale contro un collegamento che inghiotte tutto per dimostrarlo. Una scatola che si riavvia durante un guasto della WAN riparte con le sue schermate e i suoi allarmi. Prima della 4.18.10 andava in crash loop, senza schermate né allarmi, finché non tornava la WAN. HotLoop Glass è dove vivono le schermate, ed è in [IoT](/it/iot/dashboards/). Un pannello condiviso fa accedere le persone con PIN o badge, così ogni scrittura porta un nome. Le disconnette quando resta inattivo. Glass disegna simboli di processo uniti da tubazioni, con le faceplate di motori e valvole accanto. La sua vista ad alte prestazioni è la pagina grigia ISA-101 per gli operatori.

## Usa Edge alla macchina e il Gateway tra i siti

Edge copre una scatola accanto a una linea. La gestione della flotta, i riepiloghi multisito e i report pianificati appartengono al [Gateway](/it/gateway/overview/). Non fanno parte del binario Edge.

## Scegli il database adatto alla scatola

Edge funziona con SQLite, PostgreSQL o TimescaleDB dallo stesso binario. Il chart e le unità Quadlet usano TimescaleDB per impostazione predefinita e conservano 90 giorni di storico salvo modifiche. Nel chart è `database.type`, e `HOTLOOP_DB_TYPE=sqlite` mette la scatola su un file senza container di database. [La gamma](/it/products/) ha la tabella.

## Installa Edge e tieni visibile la linea

[La pagina di installazione di Edge](/it/edge/install/) ha Helm e Podman Quadlet, con i comandi. Passare un sito al prodotto superiore conserva ogni dispositivo, tag, entità, automazione, allarme, utente e ora di storico. [La gamma](/it/products/) ha i passaggi. Installa Edge ora, e il prossimo guasto della WAN troverà schermate, allarmi e storico già attivi sulla scatola.

Lo usate in uno stabilimento? [Usare HotLoop in un'azienda](/it/business/) spiega la licenza e come contattarci.

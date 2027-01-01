---
title: "HotLoop Transmitter: panoramica"
description: "Pubblica i valori del PLC in rete come OPC UA PubSub (UADP) con una sola libreria CODESYS in Structured Text. Nessun'altra libreria, nessun configuratore."
---

HotLoop Transmitter mette i valori del PLC in rete come OPC UA PubSub, secondo la Parte 14. È una libreria che inserisci nel progetto CODESYS. È un trasmettitore nel senso dell'anello di strumentazione: mette il valore di processo sul cavo perché chiunque lo legga.

È scritta in Structured Text sopra l'UDP di `SysSocket`. Non richiede altre librerie, licenze aggiuntive né configuratori. Aggiungi la libreria e chiami un function block una volta per ciclo. Un NetworkMessage UADP parte poi a ogni intervallo di pubblicazione, verso un indirizzo unicast o un gruppo multicast.

Poche righe di Structured Text bastano perché un PLC CODESYS alimenti qualsiasi subscriber OPC UA PubSub, HotLoop compreso. Ogni messaggio porta un timestamp dall'orologio del PLC, e `bTimestamp` lo disattiva.

## Gira dentro la scansione stessa del PLC, in Structured Text

La libreria gira dentro la scansione stessa del PLC, nel runtime IEC 61131-3, e il progetto la referenzia. Un runtime CODESYS esegue Structured Text, ed è il linguaggio in cui è scritta. I test e gli strumenti attorno (lo strumento di cattura, il verificatore) sono in Go.

## Pubblica i primi valori in due passaggi

1. Installa `HotLoopTransmitter-1.3.0.library` da Tools, Library Repository, Install, oppure installa `HotLoopTransmitter-1.3.0.package` con CODESYS Installer. Poi aggiungila al Library Manager del progetto. La [pagina di installazione](/it/transmitter/install/) ha i download e i dettagli.
2. Dichiari un publisher, aggiunga una volta all'avvio le variabili da pubblicare e lo chiami a ogni ciclo:

```iecst
PROGRAM PLC_PRG
VAR
    pub : HLTX.FB_HLTX_Publisher;
    bInit : BOOL;
END_VAR

IF NOT bInit THEN
    bInit := TRUE;
    pub.sDestination := '239.0.0.22';        // a unicast host or a multicast group
    pub.uiPort := 4840;
    pub.uiPublisherId := 1;
    pub.uiWriterGroupId := 1;
    pub.uiDataSetWriterId := 1;
    pub.tPublishingInterval := T#100MS;
    pub.AddReal(ADR(GVL.rTemperature));
    pub.AddBool(ADR(GVL.bRunning));
    pub.AddArray(ADR(GVL.aValues), HLTX.E_HLTX_Type.REAL_T, 250);
END_IF
pub.bEnable := TRUE;
pub();
```

La [pagina dell'API](/it/transmitter/api/) elenca ogni ingresso, uscita e metodo. La [pagina del formato dei pacchetti](/it/transmitter/wire-format/) mostra il pacchetto byte per byte, con le sezioni della specifica che definiscono ogni byte.

## La tua scansione conserva il suo tempo

* Non blocca mai. Il socket è non bloccante e il messaggio viene costruito in un buffer fisso.
* Una chiamata costa la costruzione di un messaggio, pagata solo nei cicli che inviano. Su un task da 20 ms con due publisher e timestamp attivi, aggiunge in media circa 9,6 us per ciclo. I cicli che inviano aggiungono da 10 a 100 us, e il ciclo più lungo della prova è stato di 81 us. Un host molto carico ha allungato un singolo invio fino a millisecondi. La [pagina dei tempi](/it/transmitter/timing/) ha i numeri misurati e i loro limiti.
* Un errore di socket, un indirizzo sbagliato o una lista di campi troppo grande non mandano mai in errore l'applicazione. Il blocco riporta un `eState` e un `eError`, conta il guasto e il programma continua a scansionare.
* Ogni messaggio sta in un pacchetto, al massimo 1472 byte, quindi nulla viene frammentato. Una lista di campi che non ci sta mette il blocco in `ConfigError` e non invia nulla.

## Prova: ha girato su CODESYS Control per Linux e su hardware reale

Ha girato su CODESYS Control for Linux SL 4.22.0.0 e su hardware reale (2026-11-17). La [pagina dei tempi](/it/transmitter/timing/) e la [pagina delle prove](/it/transmitter/proof/) mostrano cosa è stato eseguito e cosa è stato riletto.

La usate in uno stabilimento? [Usare HotLoop in azienda](/it/business/) spiega le licenze e come contattarci.

## Licenza

L'HotLoop Source License Agreement 1.0, come ogni prodotto HotLoop. Sotto l'HotLoop Source License Agreement 1.0, è gratuito da usare e con sorgenti disponibili. Ogni versione passa ad AGPL-3.0 o successiva quattro anni dopo il rilascio. La sua sezione 5 permette di integrare la libreria nei propri progetti PLC e di consegnare o vendere il risultato compilato, mai la libreria stessa. La [pagina della licenza](https://hotloop.io/license/) ha il testo.

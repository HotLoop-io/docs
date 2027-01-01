---
title: "Prove: quattro lettori concordano"
description: "Come la libreria è stata compilata, eseguita e riletta da quattro lettori indipendenti, e l'unico punto in cui due di loro differiscono."
---

Questa pagina copre la prova della 1.0.0. La prova della 1.1.0, con i timestamp e il `.package`, è nelle [note di rilascio 1.1.0](/it/releases/transmitter-1-1-0/). Da allora la libreria ha girato su hardware reale (2026-11-17).

## Compila pulito: 0 errori, 0 avvisi

* Libreria: compila con 0 errori e 0 avvisi nel ScriptEngine di CODESYS 3.5.22.30 (SP22 Patch 3).
* L'applicazione di esempio compila sulla libreria installata con 0 errori e 0 avvisi, pronta da scaricare. Ha come destinazione il dispositivo CODESYS Control for Linux SL (4102, 0000 0005, 4.20.0.0).

## Si carica e gira su CODESYS Control for Linux SL 4.22.0.0

CODESYS Control for Linux SL 4.22.0.0 carica l'applicazione come progetto di avvio. Riporta `Application started` e `CODESYS Control ready`. Gira in modalità demo, perché non c'è una licenza del runtime.

## Quattro lettori indipendenti leggono ogni valore direttamente dal cavo

L'applicazione di esempio ha due publisher. Il writer group 1 e il dataset writer 1 usano la codifica Variant (1142 byte). Il writer group 2 e il dataset writer 2 usano la codifica RawData (1144 byte). Diciassette campi ciascuno: uno per ogni tipo supportato dalla libreria, un array REAL da 250 elementi, un array INT da 4 elementi e due contatori.

Lo hanno letto quattro lettori indipendenti.

| Lettore | Cos'è | Variant | RawData |
|---|---|---|---|
| Un decoder scritto dalla specifica | scritto solo da OPC 10000-14 e 10000-6, che legge anche le stesse variabili dal server OPC UA del runtime e le confronta | ogni campo uguale a quello del PLC, nessun buco nelle sequenze di NetworkMessage e DataSetMessage durante la cattura | lo stesso |
| Uno stack OPC UA PubSub indipendente | un subscriber con metadati DataSet dei 17 campi | tutti i 15 valori controllati sono uguali, compresi la stringa, entrambi gli array e il TIME | gli 11 scalari numerici sono uguali. Quello stack non legge stringhe RawData di alcuna lunghezza né array RawData |
| Il subscriber UADP di HotLoop core | il driver di HotLoop core 4.19.4 e di tutte le release successive, eseguito su un runtime attivo con il layout RawData indicato nei suoi tipi DataSet | 21 valori controllati uguali, compresi la stringa, il TIME e gli elementi 0, 1, 124 e 249 dell'array REAL da 250 e tutti e quattro dell'array INT, e i due contatori che avanzano tra due letture a 3 secondi di distanza | gli stessi 21 valori e gli stessi due contatori. 62 key frame ricevuti, nessuno rifiutato |
| Un secondo decoder | il decoder UADP del nostro codice ricevente, eseguito su 222 datagrammi catturati con il layout dei 17 campi | tutti i 111 messaggi decodificati, ogni valore controllato corretto | tutti i 111 messaggi decodificati, ogni valore controllato corretto, gli array con la loro lunghezza Int32 e il padding |

## Gli array e le stringhe RawData seguono il testo della specifica

Questa libreria scrive un conteggio di elementi Int32 prima di ogni array RawData. Scrive una stringa come lunghezza Int32, i suoi byte e poi un riempimento di zeri fino a MaxStringLength. È ciò che fa lo stack di riferimento della OPC Foundation. Segue il testo della specifica: OPC 10000-14 7.2.4.5.11 («trattato come un tipo di dato Structure», con riempimento «fino alla dimensione massima indicata da ArrayDimensions o MaxStringLength») con OPC 10000-6 5.2.5 («gli array monodimensionali sono codificati come una sequenza di elementi preceduta dal numero di elementi codificato come valore Int32»).

Il subscriber del core di HotLoop e il secondo decoder leggono gli array RawData in questo modo, con la lunghezza e il riempimento. Entrambi decodificano il RawData di questa libreria.

Una differenza rispetto allo stack di riferimento: quello genera un'eccezione quando una stringa supera MaxStringLength. Questa libreria taglia la stringa su un confine di carattere, perché un task del PLC non ha dove lanciare l'eccezione.

## Cosa verificare sul tuo controllore

* La prova è stata eseguita su CODESYS Control for Linux SL 4.22.0.0 su x86-64. La libreria è Structured Text, e la gestione dell'ordine dei byte per un target big endian è scritta. Verificala sul tuo controllore.
* Multicast: il blocco imposta TTL, loopback e interfaccia di invio per un gruppo multicast. Controlli il gruppo sulla sua rete.
* Il blocco conta i fallimenti di invio e rallenta i tentativi quando la rete scompare o manca un indirizzo. Il programma continua a scansionare.
* In modalità demo il runtime si ferma alla fine della sua finestra di due ore, come dice CODESYS.

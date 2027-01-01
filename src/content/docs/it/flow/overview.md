---
title: "Flow: collega e rivedi come codice"
description: "Un motore di flussi visuale per l'impianto in un binario Go, con un tetto per coda, rilasci rivedibili e i flussi Node-RED caricati senza modifiche."
---

**Cablare l'impianto. Rivederlo come codice.**

Il tuo motore di flussi non dovrebbe mai essere il motivo per cui una linea resta muta. HotLoop Flow è un motore di flussi visuale scritto in Go. Colleghi sensori, broker, PLC e database su una tela, e Flow esegue quei collegamenti in un unico binario statico. Il binario sta su una macchina a basso costo. Il suo scheduler continua ad avanzare quando un sensore parla più in fretta di ciò che lo legge.

## Alternative a Node-RED e alternative a LabVIEW

### Un'alternativa a Node-RED che puoi mettere in produzione

La proliferazione di Node-RED ti costa. HotLoop porta le stesse connessioni in un sistema che è tuo, con 19 driver nativi e HotLoop Glass per le schermate. [Prova HotLoop gratis](https://hotloop.io/docs/flow/install/).

### HMI Node-RED che puoi mettere in produzione

Hai costruito i flussi. Ora ti serve un HMI Node-RED che regga in produzione. HotLoop Glass è quell'HMI. [Prova HotLoop gratis](https://hotloop.io/docs/flow/install/).

### Lo stesso lavoro, in un impianto che è tuo

Vuoi il lavoro di LabVIEW in reparto. HotLoop è compatibile con LabVIEW e fa lo stesso lavoro: collega la macchina, conserva lo storico e mette una schermata nel browser. [Prova HotLoop gratis](https://hotloop.io/docs/flow/install/).

Le [alternative a Node-RED](https://hotloop.io/node-red-alternative/) mantengono il tuo `flows.json`, e le [alternative a LabVIEW](https://hotloop.io/labview-alternative/) partono dai tuoi VI in FlowLab. Entrambe leggono l'impianto che già gestisci.

Ecco che cosa ottieni in una brutta notte:

- **Ogni coda ha un tetto, e Flow conta ogni messaggio che non ci sta.** Un sensore veloce davanti a uno storico lento si accumula, blocca o scarta secondo la politica che hai scelto. Lunghezza della coda, picco e scarti di ogni nodo compaiono su un grafico, così lo vedi arrivare.
- **Quando lo storico si ferma per un'ora, le tue letture aspettano su disco.** Segna un collegamento come durevole e, quando il nodo dietro di esso smette di accettare messaggi, questi vanno su disco in ordine. Sono ancora lì dopo un `kill -9`. Finché il nodo è sano, non viene scritto nulla. [Store and forward](/it/flow/store-and-forward/) è stato provato contro un vero InfluxDB fermo per dieci minuti.
- **Ogni nodo gira per conto suo.** Una goroutine per nodo, quindi un nodo Function che mastica un grosso payload ti costa un core. L'editor e tutti gli altri flussi della macchina continuano ad avanzare.
- **Il file del flusso si legge come codice che puoi rivedere.** Si carica e si salva byte per byte, quindi modificare una proprietà dà un diff di una riga. Ogni salvataggio è atomico, con tre backup dietro. Ogni deploy è [un record](/it/flow/deploys/): chi, quando, perché e i byte esatti. Due qualsiasi si [confrontano nodo per nodo](/it/flow/deploys/#il-diff-si-legge-come-una-revisione), nell'API, da riga di comando e dentro `git diff`. Ognuno si può [ripristinare](/it/flow/deploys/#rimetterlo-a-posto), credenziali comprese.
- **Parte bloccato.** Flow parte solo con l'autenticazione configurata, quindi un editor aperto non è mai l'impostazione predefinita. Il nodo `exec` arriva disattivato, mentre i nodi file sono confinati nella directory dei dati. Le credenziali sono in AES-256-GCM con una chiave Argon2id.

I tuoi flussi Node-RED esistenti si caricano senza modifiche, quindi [l'importazione in Flow](/it/flow/migrating-from-node-red/) dà loro gli stessi tetti, gli stessi deploy rivedibili e la stessa partenza bloccata. Collega l'impianto, rivedilo come codice e tienilo in marcia anche con uno storico fermo o una marea di sensori.

La versione attuale è `2.23.2`. L'immagine è `ghcr.io/hotloop-io/hotloop-flow:2.23.2` per amd64 e arm64, il repository Helm è `https://hotloop.io/hotloop-flow/`, e [Distribuire Flow](/it/flow/deploying/) copre Kubernetes, Podman e Quadlet. Ha 117 tipi di nodo per i messaggi e 39 per i diagrammi FlowLab. L'uso domestico è gratuito, come quello di scuole, organizzazioni senza scopo di lucro e pubbliche amministrazioni. L'uso tramite EmberNET, la piattaforma di distribuzione premier di HotLoop, è senza restrizioni, uso aziendale compreso, secondo l'HotLoop Source License Agreement.

## I numeri

Solo numeri assoluti, così da poterli verificare sul proprio hardware. Tre esecuzioni ciascuno, e viene riportato l'intervallo.

| Misura | Risultato |
|---|---|
| Binario, linux/amd64, statico | **41.7 MB** |
| Immagine, amd64 | **45.64 MB** |
| Dall'avvio alla prima richiesta servita | **0.05 s** |
| RSS, a riposo | **16.4 a 16.7 MiB** |
| RSS, picco sotto il carico HTTP qui sotto | **26.4 a 28.5 MiB** |
| HTTP, flusso di cinque nodi, 8 connessioni | **13.0k a 15.3k req/s** |
| Latenza HTTP p50 / p99 | **0.39 a 0.41 ms / 1.78 a 4.03 ms** |
| Motore, catena di cinque nodi, senza I/O | **2.20 a 3.11 µs a messaggio**, 3.9 KB allocati |

Conviene chiarire che cosa questi numeri non sono. Il numero HTTP attraversa apposta tutto lo stack HTTP, perché è ciò che vede un client del flusso. E sotto saturazione ogni runtime accoda e l'accodamento domina la coda della distribuzione, ed è per questo che p99 oscilla più di p50 da una esecuzione all'altra.

### Risultati su una scheda ARM64 a basso costo

Lo stesso flusso e gli stessi comandi, il 2026-10-22, su una scheda ARM economica (8 GB, quattro core Cortex-A76) con il clock limitato a 2.0 GHz, con l'immagine arm64 pubblicata `2.2.0` come pod e nient'altro sul nodo oltre ai DaemonSet del cluster. Tre esecuzioni, viene riportato l'intervallo.

| Misura | Risultato |
|---|---|
| Dall'avvio alla prima richiesta servita | **0.10 a 0.46 s** |
| RSS, a riposo | **88.0 a 88.3 MiB** |
| RSS, picco sotto il carico HTTP | **40.3 a 40.5 MiB** |
| HTTP, flusso di cinque nodi, 8 connessioni, 30 s | **13.2k a 13.4k req/s** |
| Latenza HTTP p50 / p99 | **0.48 ms / 2.72 a 2.78 ms** |
| Motore, catena di cinque nodi, senza I/O | **7.74 a 8.15 µs a messaggio**, 4.0 KB allocati |
| HTTP, lo stesso comando mantenuto per 600 s | **11.4k req/s**, p50 0.58 ms, p99 3.00 ms |

L'ultima riga è quella onesta per una macchina che resta sotto carico. La scheda ha raggiunto il limite di temperatura morbido in meno di un minuto, ha iniziato a ridurre la frequenza dopo circa due minuti ed è rimasta a 83 a 86 C con il clock a 1.5 a 1.7 GHz per il resto del tempo. La [pagina dei benchmark](/it/flow/benchmarks/#risultati-su-una-scheda-arm64-a-basso-costo) riporta la prova completa sulla scheda.

La [pagina dei benchmark](/it/flow/benchmarks/) ha il metodo e i limiti misurati.

Lo si usa in uno stabilimento? [Usare HotLoop in azienda](/it/business/) spiega la licenza e come contattarci.

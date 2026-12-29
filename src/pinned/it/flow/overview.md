---
title: "HotLoop Flow, il motore di flussi visuale"
description: "Un motore di flussi visuale per l'impianto in un binario Go, con un tetto per coda, rilasci rivedibili e i flussi Node-RED caricati senza modifiche."
---

:::note[Include ciò che sta per arrivare]
Questa pagina descrive anche alcune novità più recenti di HotLoop Flow {{flow}}, l'ultima versione. Una parte potrebbe non essere in ciò che hai installato. Le [note di rilascio](/it/releases/) dicono cosa è cambiato.
:::

**Cablare l'impianto. Rivederlo come codice.**

HotLoop Flow è un motore di flussi visuale per l'impianto, scritto in Go. Si collegano sensori, broker, PLC e database su una tela, e li esegue in un unico binario statico abbastanza piccolo per una scheda, con uno scheduler che non cede quando un sensore comincia a parlare più in fretta di ciò che lo legge.

## Alternative a Node-RED e alternative a LabVIEW

### Un'alternativa a Node-RED che puoi mettere in produzione

La proliferazione di Node-RED ti costa. HotLoop porta le stesse connessioni in un sistema che è tuo, con 19 driver nativi e HotLoop Glass per le schermate. [Prova HotLoop gratis](https://hotloop.io/docs/flow/install/).

### HMI Node-RED che puoi mettere in produzione

Hai costruito i flussi. Ora ti serve un HMI Node-RED che regga in produzione. HotLoop Glass è quell'HMI. [Prova HotLoop gratis](https://hotloop.io/docs/flow/install/).

### Lo stesso lavoro, in un impianto che è tuo

Vuoi il lavoro di LabVIEW in reparto. HotLoop è compatibile con LabVIEW e fa lo stesso lavoro: collega la macchina, conserva lo storico e mette una schermata nel browser. [Prova HotLoop gratis](https://hotloop.io/docs/flow/install/).

Le [alternative a Node-RED](https://hotloop.io/node-red-alternative/) mantengono il tuo `flows.json`, e le [alternative a LabVIEW](https://hotloop.io/labview-alternative/) partono dai tuoi VI in FlowLab. Entrambe leggono l'impianto che già gestisci.

Che cosa significa in una brutta notte:

- **Ogni coda ha un tetto, e ogni messaggio che non ci sta viene contato.** Un sensore veloce davanti a un historian lento si accumula, blocca o scarta secondo la politica scelta, e lo si vede su un grafico prima di vederlo come un OOM kill senza nulla nel log.
- **Un historian fermo per un'ora non costa un'ora.** Si segna un collegamento come durevole e, quando il nodo a valle smette di accettare messaggi, questi vanno su disco in ordine e sono ancora lì dopo un `kill -9`. Finché tutto è sano, non si scrive nulla. [Store and forward](/it/flow/store-and-forward/) è stato provato contro un vero InfluxDB rimasto fermo per dieci minuti.
- **Ogni nodo gira per conto suo.** Una goroutine per nodo, quindi un nodo Function che macina un payload grosso costa un core, non l'editor e tutti gli altri flussi della macchina.
- **Il file del flusso si può rivedere.** Si carica e si salva byte per byte, la modifica di una proprietà è un diff di una riga, e ogni salvataggio è atomico con tre backup dietro. Ogni rilascio è [un record](/it/flow/deploys/): chi, quando, perché e i byte esatti, e due qualsiasi si [confrontano nodo per nodo](/it/flow/deploys/#il-diff-si-legge-come-una-revisione), nell'API, da riga di comando e dentro `git diff`. Ognuno può essere [ripristinato](/it/flow/deploys/#rimetterlo-a-posto), credenziali comprese.
- **Non parte senza protezione.** L'assenza di autenticazione è un errore di avvio, non un valore predefinito. Il nodo `exec` esce disattivato, i nodi file sono confinati nella directory dei dati, e le credenziali sono cifrate con AES-256-GCM sotto una chiave Argon2id.

Esegue anche i flussi esistenti senza modifiche. Se ne parla [più sotto](/it/flow/migrating-from-node-red/), perché è una funzione, non il punto.

La versione attuale è `{{flow}}`. L'immagine è `ghcr.io/hotloop-io/hotloop-flow:{{flow}}` per amd64 e arm64, il repository Helm è `https://hotloop.io/hotloop-flow/`, e [Distribuire Flow](/it/flow/deploying/) copre Kubernetes, Podman e Quadlet. Ha 117 tipi di nodo per i messaggi e 39 per i diagrammi FlowLab. L'uso domestico è gratuito, così come quello di scuole, organizzazioni non profit e pubblica amministrazione, e l'uso tramite EmberNet, una piattaforma partner, uso aziendale incluso, è illimitato, secondo l'HotLoop Source License Agreement.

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

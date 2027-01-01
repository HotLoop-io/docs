---
title: "Tetti alle code contro gli OOM kill"
description: "Metti un tetto a ogni coda, scegli cosa succede al tetto e vedi su un grafico ogni messaggio che non ci stava prima che diventi un OOM kill."
---

Il guasto tipico di un motore di flussi su una macchina edge è un pod che si gonfia finché Kubernetes non lo uccide. Il log che lascia non spiega nulla a chi ha il cercapersone in mano. Per questo Flow mette un tetto in ogni punto in cui un messaggio o un byte può accumularsi. Lunghezza della coda, picco, invii bloccati e scarti di ogni nodo sono metriche che puoi rappresentare in un grafico e su cui puoi allertare. Flow imposta inoltre il limite di memoria di Go all'85 per cento del limite del container, così il garbage collector lavora di più quando l'heap si avvicina. Ogni tetto è una decisione scritta e documentata in [compatibilità con Node-RED](/it/flow/compatibility/), quindi nessun limite è mai una sorpresa.

| Cosa può accumularsi | Cosa lo ferma |
|---|---|
| La casella in ingresso di un nodo | Un tetto (1024 per impostazione predefinita) e una di quattro politiche di overflow |
| Code di ritardo e di limitazione della frequenza | Un tetto; oltre quello il messaggio è rifiutato verso un nodo Catch |
| Timer di Trigger | Un tetto |
| Output di `exec` | Limitato per stream; il troncamento solleva un errore |
| Processi `exec` | Un limite di concorrenza; oltre quello vengono rifiutati |
| Letture di file | Limitate, con modalità per riga e a blocchi |
| Corpi delle richieste HTTP | Limitati |
| Attesa di una risposta HTTP | Un 504 dopo un timeout |
| Connessioni e frame TCP | Delimitati |
| Code di invio WebSocket | Delimitate; un client lento viene disconnesso |

Imposti la politica di overflow a livello globale e la sostituisci per nodo:

| Politica | Cosa succede |
|---|---|
| `block` | Il mittente attende che ci sia spazio, fino a `blockTimeout`. La back-pressure risale a monte, che è quasi sempre la risposta giusta. |
| `drop-newest` | Il messaggio in arrivo viene scartato. Contato e annunciato. |
| `drop-oldest` | La testa della coda esce per fare spazio. Contato e annunciato. Per "conta solo l'ultima lettura". |
| `error` | L'invio è rifiutato e sollevato a un nodo Catch, così decide il flusso. |

Ogni scarto viene contato, inviato all'editor come evento ed esportato come metrica su cui puoi allertare. Quando un limite scatta, lo scopri da un grafico, non da un operatore.

## Un nodo occupato non rallenta mai il resto del flusso

Ogni istanza di nodo ha la sua goroutine e la sua casella di ingresso. I messaggi restano in ordine dentro un nodo e girano in parallelo tra i nodi. Un nodo Function che fa un lavoro vero occupa un core, quindi editor, API, websocket e tutti gli altri flussi continuano ad avanzare.

## Due rami non possono mai corrompersi il messaggio a vicenda

Quando un collegamento si dirama, ogni nodo all'altro capo riceve la propria copia del messaggio. Due rami che credono di possederlo non possono corromperlo a vicenda. L'ordine in cui hai collegato i rami non cambia mai il comportamento di un ramo fratello, quindi qui non possono nascere bug dipendenti dall'ordine.

Copiare un piccolo messaggio (una lettura e un topic) richiede da 411 a 453 ns e 680 byte. Una catena di cinque nodi sposta un messaggio ogni 1.14-1.40 µs, copie comprese. La copia conta per un grosso payload binario. Un buffer da 1 MiB costa da 128 a 156 µs e un altro megabyte sull'heap per ogni destinatario. Per questo i grossi payload binari viaggiano come `ImmutableBytes`, che condivide il buffer invece di copiarlo. Lo stesso messaggio da 1 MiB costa **da 250 a 279 ns e 360 byte.** I nodi file e HTTP consegnano già così i payload binari, quindi lo ottieni senza chiederlo.

## I contatori restano corretti sotto carico e sopravvivono a un riavvio

Il contesto di flusso e quello globale hanno `get` e `set`, e anche `CompareAndSwap`, `Increment` e `Update`. Due rami che fanno leggi-modifica-scrivi su un solo contatore si contendono il valore e perdono aggiornamenti. Con `Increment` non c'è nulla da contendere.

Il contesto sopravvive anche a un riavvio. Il contesto di flusso, globale e di nodo vive in un file SQLite sul volume. Ogni ambito si carica al primo uso e scrive in differita. Un contatore o un latch in un flusso è dove l'hai lasciato quando il pod torna. Le operazioni atomiche sono lo stesso codice di prima. Le modifiche sono raggruppate in una scrittura ogni trenta secondi. Un valore impostato a ciò che era già non scrive nulla, quindi una scheda SD vede solo le modifiche reali. Uno stop pulito scrive tutto. Un `kill -9` conserva tutto fino all'ultimo lotto, e `store.context.flushInterval` imposta quell'intervallo. I dettagli, e cosa costa a una scheda, sono in [docs/durable](/it/flow/durable-state/).

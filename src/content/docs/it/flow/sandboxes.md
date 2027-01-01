---
title: "Due sandbox in HotLoop Flow"
description: "Come sono recintati il nodo Function e la sandbox WebAssembly, che cosa può toccare ciascuno e come gira un plugin nella seconda."
---

Il nodo Function gira sull'interprete JavaScript (vedi [Postura di sicurezza](/it/flow/security/)). Una chiamata costa da 11.6 a 13.7 µs, ma non è un confine rispetto alla memoria. Una funzione che alloca in un ciclo fa crescere l'heap di Go finché il pod muore, e tutto ciò che l'interprete JavaScript può fare è un timeout a orologio.

La sua memoria lineare ha un tetto rigido, e un guest che alloca oltre riceve una trap mentre l'host prosegue indisturbato. Costa da 184 a 196 µs a chiamata, da quindici a sedici volte una chiamata dell'interprete JavaScript. Vale la pena proprio quando esegui codice di cui non ti fidi del tutto, e non altrimenti.

Un flusso esegue un guest WASM tramite un plugin. Un plugin è un modulo firmato con un descrittore da cui l'editor disegna la sua finestra, e ottiene accesso all'host solo quando lo chiede e tu dici sì. La memoria è limitata per nodo e un messaggio ha un timeout. Un guest che supera l'uno o l'altro va in trap e arriva a un nodo Catch con il motivo, senza abbattere nient'altro. Tutto è in [Plugin senza npm](/it/flow/plugins/), compreso come fidarsi della chiave di un publisher e cosa dicono i rifiuti. Node-RED per questo lavoro ha bisogno di npm e di un'intera installazione di Node.js. Flow lo esegue come un file in sandbox che puoi verificare prima che venga caricato.

Un plugin può essere scritto in Rust, TinyGo, Zig o AssemblyScript invece che in JavaScript. L'elaborazione del segnale che un flusso OT vuole davvero gira allora compilata, con un tetto di memoria che non ammette repliche.

L'ABI del guest è fatta di tre export, due dei quali sono hook dell'allocatore, ed è piccola. Ogni export è superficie d'attacco, e una cosa in più che ogni autore di guest deve fare bene.

| Export | Firma | Obbligatorio |
|---|---|---|
| `hotloop_flow_process` | `(ptr i32, len i32) -> i64` | sì |
| `hotloop_flow_alloc` | `(size i32) -> i32` | sì |
| `hotloop_flow_free` | `(ptr i32, size i32)` | no |

Il risultato `i64` impacchetta un offset nei 32 bit alti e una lunghezza nei 32 bit bassi. Punta a una risposta JSON nella memoria del guest stesso. Tutto attraversa come JSON, quindi un guest in qualsiasi linguaggio può produrla senza un compilatore di schemi condiviso.

I limiti sono piccoli. Tutto questo gira su hardware edge accanto ai flussi che contano davvero, quindi un nodo che ha bisogno di più deve dirlo:

| Limite | l'interprete JavaScript | WASM |
|---|---|---|
| Timeout per chiamata | 5 s | 5 s |
| Tetto di memoria | nessuno applicabile | 16 MiB a nodo salvo diversa indicazione del plugin, 64 MiB al massimo salvo che si alzi `plugins.maxMemoryMiB`, rigido |
| Output massimo | 16 MiB | 8 MiB |

Entrambi i runtime sono Go puro, senza cgo. Introduci una sola dipendenza cgo e il binario statico e l'immagine distroless se ne vanno con essa.

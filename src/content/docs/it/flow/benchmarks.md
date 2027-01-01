---
title: "Benchmark delle prestazioni"
description: "Tempo di avvio, memoria, throughput e latenza misurati di Flow su un desktop e su un box economico, cosa questi numeri non sono e come ripetere il test."
---

Ogni numero qui è assoluto, perché una tabella affiancata cambia ogni volta che cambia il dispositivo.

Flow risponde a circa 15,000 richieste al secondo su un desktop e a circa 13,000 al secondo su una scheda ARM economica. Lo fa con meno di 30 MiB di memoria sul desktop e 42 MiB sulla scheda, che è il senso di un motore di flussi abbastanza piccolo per il dispositivo in reparto.

## Il flusso

Cinque nodi: un endpoint HTTP, tre modifiche di proprietà, una risposta. È la forma di un piccolo flusso reale, che è ciò di cui deve trattare un benchmark di un motore di flussi. Il generatore di carico è a ciclo chiuso. Ogni client invia la richiesta successiva quando è tornata la precedente, quindi misura ciò che l'altra estremità può assorbire e non produce mai la latenza fuorviante che un generatore a ciclo aperto riporta quando il bersaglio resta indietro.

## Provalo tu stesso

`hotloop-flow bench` è incluso nel binario. `-launch` avvia il binario e misura quanto tempo passa finché il flusso risponde (avvio a freddo). Legge la memoria residente del processo due secondi dopo (a riposo), poi la campiona durante il carico e tiene il picco. `-target` senza `-launch` pilota un'istanza già in esecuzione, un container o un pod, via HTTP. Misura throughput e latenza.

```bash
hotloop-flow bench -mode http -launch ./hotloop-flow -target http://127.0.0.1:18897 -path /bench -duration 30s -warmup 5s -connections 8
hotloop-flow bench -mode engine -chain 5 -messages 200000
```

## Risultati

Misurato su un desktop x86 (24 CPU), con il binario statico nativo, tre esecuzioni ciascuno.

| <span class="sr-only">Dettagli</span> | Esecuzione 1 | Esecuzione 2 | Esecuzione 3 |
|---|---|---|---|
| Avvio a freddo | 0.05 s | 0.05 s | 0.05 s |
| RSS, a riposo | 16.7 MiB | 16.7 MiB | 16.4 MiB |
| RSS, picco sotto carico | 26.4 MiB | 26.4 MiB | 28.5 MiB |
| Throughput HTTP | 15.0k req/s | 15.3k req/s | 13.0k req/s |
| Latenza HTTP p50 / p95 / p99 | 0.39 / 1.22 / 1.82 ms | 0.39 / 1.20 / 1.78 ms | 0.41 / 1.49 / 4.03 ms |
| Motore, per messaggio | 2.61 µs | 3.11 µs | 2.20 µs |
| Motore, memoria allocata per messaggio | 3,868 bytes | 3,869 bytes | 3,868 bytes |

## Risultati su una scheda ARM64 a basso costo

Misurato su una scheda ARM economica da 8 GB, con il clock limitato a 2.0 GHz, come pod su k3s, da sola sul nodo. Lo stesso flusso, tre esecuzioni, ciascuna in un pod nuovo.

| <span class="sr-only">Dettagli</span> | Esecuzione 1 | Esecuzione 2 | Esecuzione 3 |
|---|---|---|---|
| Avvio a freddo | 0.46 s | 0.15 s | 0.10 s |
| RSS, picco sotto carico | 40.3 MiB | 40.5 MiB | 40.3 MiB |
| Throughput HTTP | 13.2k req/s | 13.4k req/s | 13.3k req/s |
| Latenza HTTP p50 / p95 / p99 | 0.48 / 1.45 / 2.78 ms | 0.48 / 1.42 / 2.72 ms | 0.48 / 1.44 / 2.74 ms |
| Motore, per messaggio | 8.15 µs | 7.74 µs | 7.89 µs |

Tenuta a pieno carico per 600 secondi, lo stesso comando sulla stessa scheda si assesta a 11.4k req/s con p50 a 0.58 ms e p99 a 3.00 ms. La scheda funziona con un semplice dissipatore senza raffreddamento attivo e riduce la frequenza sotto un carico simile, quindi è la cifra su cui pianificare per un dispositivo che resta carico.

### Cosa misurano questi numeri

**Il throughput HTTP include lo stack HTTP.** È ciò che vive un client del tuo flusso, e le righe del motore misurano lo scheduler senza alcun I/O nel percorso.

**Una forma di flusso, una dimensione di payload, una concorrenza.** Un flusso con I/O reale, una pubblicazione MQTT o una scrittura su database, è dominato dall'I/O. Questi numeri sono l'overhead proprio del runtime su un carico di lavoro.

**La coda si muove più della mediana.** Sotto saturazione tutto si accoda e l'accodamento governa il p99. La mediana è dove compare il costo di gestire una richiesta.

**Questo è il flusso del benchmark.** Lo store dietro un filo durevole e le scritture su scheda SD sono misurati nella pagina dello stato durevole.

## Memoria

RSS è la memoria residente del processo stesso, letta da `/proc`. `podman stats` riporta ciò che il kernel addebita al container, che può risultare molto più basso di ciò che il processo trattiene davvero.
---
title: "Store and forward: conserva ogni lettura"
description: "Segna un collegamento come durevole: i messaggi vanno su disco, in ordine, quando il nodo dietro non risponde. Sopravvivono a un kill -9 e arrivano al ritorno."
---

Uno storico lento o fermo non deve mai costarti una lettura. Segna un collegamento come durevole. Finché il nodo all'altra estremità tiene il passo, è un collegamento ordinario e non scrive nulla su disco. Nel momento in cui quel nodo smette di accettare messaggi, il collegamento si riversa nello stesso file SQLite prima che il mittente vada avanti. Poi una pompa li consegna dal più vecchio al più nuovo finché il destinatario accetta ciascuno. Un destinatario che scrive su un database in un colpo solo (InfluxDB lo fa) riceve lotti fino a 256. Gli altri ricevono un messaggio alla volta. Così, quando lo storico si ferma, le letture si accumulano su disco invece di bloccare il flusso o essere scartate. Entrano, in ordine, quando torna. Un collegamento durevole sano non scrive nulla, quindi un `kill -9` perde ciò che era in memoria, circa una lettura di polling. È il compromesso per un collegamento che lascia in pace il tuo disco finché il destinatario è attivo.

```json
{ "id": "count", "type": "function", "ew_durable": ["influx"], "wires": [["influx", "reply"]] }
```

Non serve scrivere la chiave a mano: fai doppio clic sul collegamento nell'editor e spunta *Durable*.

Un collegamento durevole sopravvive a un riavvio, mantiene l'ordine, rispetta una quota su disco e mostra la sua profondità come `hotloop_flow_durable_wire_depth`. La quota è di 256 MiB per impostazione predefinita. La politica di overflow del nodo all'altra estremità decide che cosa cede quando il disco è pieno. La consegna è at-least-once. La garanzia esatta, e come `influxdb out` resti comunque corretto, sono in [docs/durable](/it/flow/durable-state/).

La prova è `docs/durable/store-and-forward.sh`. Esegue un vero InfluxDB 2.9.1 in Podman a venti letture al secondo. Ferma InfluxDB per dieci minuti e lo riporta su. Flow stesso è stato terminato con `kill -9` una volta a metà dell'interruzione e una a metà dello svuotamento. Il risultato è 15,982 letture accettate e 15,982 righe salvate, nessuna mancante, nessuna doppia. Un collegamento durevole sano non scrive nulla di suo. Con il contesto scaricato ogni trenta secondi, l'intero processo ha scritto 1.7 MiB all'ora a venti messaggi al secondo. Sono 0.04 GB al giorno. Le tabelle e i comandi sono in [docs/durable](/it/flow/durable-state/).

## Vai avanti quando il destinatario rifiuta un messaggio per sempre

Per impostazione predefinita un collegamento continua a riprovare un messaggio fallito, e la pausa cresce fino a cinque secondi. Nulla dietro quel messaggio si muove, ed è proprio ciò che serve per uno storico fermo. Una lettura malformata che lo storico non accetterà mai richiede una via d'uscita, e Flow ne ha una. Parte quando dai al collegamento un numero fisso di tentativi.

```json
{ "id": "count", "type": "function", "ew_durable": ["influx"], "ew_durable_attempts": { "influx": 20 }, "wires": [["influx", "reply"]] }
```

Dai al collegamento un numero fisso di tentativi, nella finestra del collegamento dell'editor o come sopra. Dopo che il destinatario rifiuta un messaggio quel numero di volte, il collegamento solleva un errore da quel nodo nel flusso. Il messaggio è allegato come in ogni errore di nodo, e il collegamento passa al successivo. Un nodo Catch su quel flusso riceve l'errore. Può parcheggiare il messaggio, avvisare o scriverlo altrove, quindi collegane uno. Senza un Catch, l'errore compare nella barra laterale di debug e il messaggio è perso. Un Catch vede lo stesso messaggio due volte: al primo rifiuto, in memoria, e di nuovo quando il collegamento rinuncia. Il conteggio è per messaggio e tenuto in memoria, quindi un riavvio lo azzera. `hotloop_flow_durable_wire_given_up_total` conta i messaggi abbandonati, accanto alla profondità. Un limite che non sia un numero intero pari o superiore a 1 viene segnalato, e il collegamento continua a riprovare.

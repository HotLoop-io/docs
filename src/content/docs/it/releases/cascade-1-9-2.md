---
title: "Note di rilascio: HotLoop Cascade 1.9.2"
description: "Cosa include HotLoop Cascade 1.9.2, cosa cambia con l'aggiornamento e cosa leggere prima di toccare un impianto in funzione."
sidebar:
  label: "1.9.2"
---

## Di cosa si tratta

La 1.9.2 completa l'IA privata per l'impianto. L'istanza Cascade di un cliente cerca nei propri documenti, ricorda una conversazione e legge un disegno. Risponde mentre il modello sta ancora scrivendo e dimostra che un cambio funziona prima che vada in produzione. Tutto gira su un modello che il cliente possiede, e ogni chiamata è contata, a budget e registrata.

## Rispondi mentre il modello sta ancora scrivendo

Una bolla di chat o una risposta vocale che aspetta l'ultima parola perde chi aspetta. Attiva **Stream** su un agente e invia ogni pezzo di testo mentre viene scritto. Ogni strumento che parte o finisce, e ogni approvazione di cui ha bisogno, esce anch'esso. Un webhook che risponde con `stream` tiene aperta la richiesta e li passa come eventi inviati dal server, così le prime parole arrivano nel primo secondo.

In un'installazione divisa, i pod webhook tengono i chiamanti mentre i worker eseguono i turni, così una chat live non aspetta mai dietro un'esecuzione massiva in coda. L'esecuzione continua a salvarsi dopo ogni turno concluso. Un riavvio riprende dall'ultimo, e chi riaggancia lascia un'esecuzione conclusa con una registrazione completa.

## Sappi che un cambio funziona prima che vada in produzione

Un nuovo prompt, modello o strumento cambia ciò che risponde un workflow, e un eval ti dice di quanto. Tieni un dataset accanto al workflow con una riga per ogni caso: l'input e ciò che contiene una buona risposta. **Evals: test a workflow** esegue il workflow una volta per ogni caso e valuta ogni risposta. I controlli coprono corrispondenza esatta, contiene, un'espressione regolare e un JSON Schema. Coprono anche le chiamate agli strumenti fatte da un agente, in ordine, e il voto di un modello rispetto alla tua rubrica.

Ogni versione mostra il suo punteggio. Puoi valutare un cambio prima di salvarlo, e i dataset viaggiano in Git accanto ai loro workflow. Su un'istanza protetta, un Git pull trattiene un workflow modificato finché il suo eval non raggiunge il punteggio del tuo progetto.

## Cerca nei tuoi documenti con il filtro dei permessi attivo

Trasforma manuali, procedure e ticket in passaggi con **Cut text into passages**. Aggiungi vettori con **AI: turn text into vectors** e tienili nel tuo PostgreSQL con **AI: store passages and vectors**. Poi chiedi con **AI: find passages for a question**. Ogni ricerca porta i gruppi di accesso di chi chiede, così una persona vede solo i passaggi che può aprire. Un reranker mette per primo il passaggio migliore. Scansioni e file Office si convertono in Markdown tramite un server docling che gestisci tu.

## Ricorda, guarda e resta nel budget

Una chat o un agente con una chiave di conversazione riprende da dove si è fermato l'ultimo messaggio. Oltre i turni che scegli, i più vecchi si riassumono. Allega un disegno, la foto di un'etichetta o un PDF e un modello di visione lo legge.

Ogni chiamata è una riga con i suoi token e il suo prezzo. Il budget giornaliero o mensile di un progetto genera un avviso alla soglia morbida. Alla soglia rigida ferma l'esecuzione, oppure la mette in attesa finché il periodo non si azzera. Quando il server del modello è giù o si sta avviando, risponde al suo posto una credenziale di riserva. **GPU: start, stop or wait for a deployment** avvia una GPU a noleggio per un'esecuzione e la spegne quando nessuno ne ha bisogno.

Una chat o un agente che deve attendere attende nel database e non occupa alcun worker. Questo vale per una conversazione che un'altra esecuzione tiene e per un budget che deve azzerarsi. Un agente può anche chiedere a una persona di approvare una chiamata prima che uno dei tuoi workflow invii, paghi o scriva.

## Le persone restano connesse durante un singhiozzo del database

Quando il database singhiozza, un accesso risponde "riprova tra un momento" con un 503 e un Retry-After, la stessa risposta che ottiene già ogni richiesta con accesso effettuato. Un browser o un bilanciatore aspetta e riprova, chi è connesso resta connesso, e una password errata resta un 401. L'editor lo dice nella tua lingua.

## Un profilo per ogni cliente

Ogni istanza cliente ha il suo namespace, il suo database, la sua chiave e il suo accesso tramite Vord. Una policy di rete le lascia raggiungere solo il modello e i sistemi di quel cliente. `docs/CUSTOMER-INSTANCE.md` ha il file dei valori.

## Aggiornare, e tornare indietro

La 1.9.2 aggiunge tabelle per conversazioni, uso del modello e budget, lease di GPU, dataset di eval, esecuzioni e porte, e gli eventi di un'esecuzione in streaming. Esegui `helm upgrade` alla 1.9.2, oppure lascia che `:stable` aggiorni le unit Quadlet, e le migrazioni girano una volta all'avvio. Le migrazioni vanno solo avanti, quindi tornare alla 1.8.2 richiede il backup del database fatto prima di aggiornare.

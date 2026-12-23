---
title: "Note di rilascio: HotLoop core 4.28.0"
description: "Cosa porta HotLoop core 4.28.0, cosa cambia all'aggiornamento e cosa leggere prima di toccare un impianto in funzione."
sidebar:
  label: "4.28.0"
---

Il namespace unificato. Il designer di namespace di EmberCORE salva un modello dell'impianto (azienda, sito, area, linea e cella) e lo invia a ogni HotLoop del tenant. Un nodo edge che ha il modello dà a ogni tag che colloca il nome del suo indirizzo nell'albero e porta l'unità e la qualità del tag, così il broker, lo storico e Glass chiamano un punto con lo stesso nome. Lo storico InfluxDB scrive quell'indirizzo come tag `uns` accanto a `device_id` e `tag_name`.

- **Niente da attivare.** Un nodo a cui non viene inviato alcun modello pubblica esattamente come prima. Un modello che non si legge viene ignorato e registrato, e un messaggio retained vuoto toglie il modello.
- **Da dove viene il modello.** EmberCORE lo pubblica retained su `<tenant>/_uns/model`; il nodo si sottoscrive quando si connette, così uno che si riavvia riceve subito l'ultimo modello. I tag sono collocati dai binding che il designer salva, scritti come filtri `device/tag`.
- **Il server OPC UA si riavvia in modo pulito.** Libera la sua porta prima che Stop ritorni, quindi un riavvio sulla stessa porta non fallisce più con address already in use.
- **Aggiornare dalla 4.27.1.** Un semplice `helm upgrade`. Nessuna migrazione, nessun nuovo segreto, nessuna modifica all'API. Vedi [Edge publish](/it/edge/edge-publish/).

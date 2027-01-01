---
title: "Sottoflussi: crea un nodo una volta e riusalo"
description: "Racchiudi un insieme di nodi in un unico nodo riutilizzabile con proprietà proprie e scopri cosa condivide un sottoflusso con il flusso che lo circonda."
---

Racchiudi un insieme di nodi una volta e riusalo ovunque, con ogni istanza configurata per conto suo. Ogni istanza riceve una propria copia dei nodi del modello, un proprio contesto di flusso e proprie proprietà risolte. Lo stesso modello mostra `4.2 bar` in un'istanza e `4.2 kPa` in quella successiva. Lo verifichiamo da un capo all'altro con un vero deploy, non lo affermiamo in un test unitario.

L'espansione produce un **grafo separato** invece di riscrivere i flussi analizzati. Questa sola scelta di progetto lascia intatto il file del flusso, quindi il giro completo identico byte per byte continua a valere. Il grafo espanso è un grafo ordinario. Scheduler, instradamento di Catch, metriche ed eventi di stato funzionano dentro un sottoflusso senza casi speciali.

L'annidamento funziona. Un errore che nessuno cattura dentro un sottoflusso risale fino al nodo Catch della scheda chiamante. Nessun errore sparisce. Un nodo di configurazione dichiarato in un modello è **condiviso** da tutte le istanze invece di essere copiato. Un broker MQTT dentro un sottoflusso significa che l'autore vuole una sola connessione. Copiarlo aprirebbe una connessione per istanza verso qualcosa che quasi certamente le conta.

---
title: "Roadmap di Flow"
description: "Ciò che Flow offre oggi, dalla cronologia e dal ripristino alla standby a caldo e a FlowLab, e ciò che farà dopo."
---

Flow cabla l'impianto e vi lascia rivederlo come codice. Ogni deploy è confrontato, testato e a un clic dal ripristino. Quando alle 3 di notte qualcosa va storto, vedete esattamente quale percorso ha fatto un messaggio e che aspetto aveva a ogni salto. Gira in un unico binario statico abbastanza piccolo per una scheda e legge il vostro `flows.json` esistente senza modificarlo.

Tutto ciò che è sotto Già disponibile è in Flow oggi. Prossimamente indica che cosa farà ogni voce quando arriverà.

## Già disponibile

- **Cronologia, confronto e ripristino.** Ogni deploy è una registrazione che potete confrontare e rimettere, con MFA e registro di audit fin dalla prima versione.
- **Test dei flussi accanto ai flussi.** Un flusso viaggia con i test che lo dimostrano e ogni deploy li esegue.
- **Traccia dei messaggi e replay.** Fate clic su un messaggio di debug, vedete dove è andato e che aspetto aveva a ogni salto, e riproducetelo in una bozza.
- **Stato durevole.** Fili durevoli che sopravvivono a un kill, un archivio di contesto in SQLite senza cgo e numeri misurati su una vera scheda ARM economica: memoria, tempo di avvio e throughput sostenuto.
- **Il reparto produttivo.** Sessioni di strumenti su socket grezzi e seriale, nodi di analisi, sotto-diagrammi, replay di un'esecuzione conclusa, un `postgres out` durevole e l'invio alle stazioni, che porta un file di flusso a ogni installazione di Flow che un tenant gestisce in EmberNet.
- **Plugin senza npm.** I plugin firmati si caricano solo se firmati.
- **Fili tipizzati e accesso per gli agenti.** Flussi come strumenti per gli agenti, con MCP in entrambe le direzioni.
- **L'editor, riscritto.** Un nuovo editor in Astro e FlowLab per diagrammi, banchi di prova e registratori di dati.
- **Standby a caldo.** Attivo e in attesa su un lease con un numero di fencing, così chi è in attesa trattiene le scritture finché non subentra e l'apparecchiatura non sente mai due scrittori.
- **Flussi esistenti, invariati.** Un `flows.json` si carica e si salva byte per byte.

## Prossimamente

- **Numeri per schede ARM economiche più piccole.** Memoria, tempo di avvio, throughput e scritture all'ora sulla scheda SD, pubblicati accanto ai risultati della prima scheda.
- **Acquisizione dati NI.** Il client di acquisizione dati eseguito contro il server di NI e un dispositivo.
- **Un giorno su una scheda ARM economica.** Un'esecuzione di un giorno su una scheda ARM economica, pubblicata con i suoi numeri.

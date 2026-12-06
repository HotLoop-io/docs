---
title: "Allarmi di un PLC CODESYS"
description: "Vedi gli allarmi propri di un PLC CODESYS nella lista allarmi di HotLoop. Riconoscine uno in HotLoop e il gestore allarmi del PLC lo riceve."
---

Un progetto CODESYS può avere una configurazione degli allarmi: gruppi e classi di allarme, e allarmi che controllano una variabile. Il gestore allarmi del PLC tiene gli allarmi attivi. Tiene quelli in attesa di essere riconosciuti. Tiene quelli riconosciuti mentre la condizione persiste. HotLoop li mostra nella sua lista allarmi. Un riconoscimento fatto in HotLoop torna al gestore allarmi del PLC. Non c'è nulla da attivare. Un dispositivo CODESYS legge gli allarmi del suo PLC dal momento in cui è connesso. Un PLC che non ne ha da dare viene lasciato in pace.

## Che cosa serve al PLC

Il progetto richiede la libreria HotLoop Alarms (`hotloop-transmitter/alarms`, installata nel repository delle librerie CODESYS). Richiede anche un blocco di essa:

```iecst
// a global variable list, with the symbol attributes already in the library's block
VAR_GLOBAL
    {attribute 'symbol' := 'readwrite'}
    Alarms : HLAL.FB_HLAL_Alarms;
END_VAR

// PLC_PRG, once per cycle
GVL_HLAL.Alarms(bEnable := TRUE);
```

Aggiungi la lista di variabili globali alla configurazione dei simboli, come ogni variabile che HotLoop legge. Il blocco è un client del gestore allarmi. Legge le interfacce proprie del gestore, quindi non c'è codice generato. Non serve una libreria di connettore allarmi OPC UA. Copia gli allarmi attivi del gestore in una tabella di variabili semplici (`aAlarms`, 64 righe). Il server OPC UA del runtime esporta quella tabella come ogni altra.

HotLoop trova il blocco da ciò che contiene: una variabile `aAlarms` e una variabile `udiAckRequest` nello stesso oggetto. Cerca sotto le liste di variabili globali e i programmi dell'applicazione. Un'opzione del dispositivo lo indica quando un progetto è così grande che la ricerca non dovrebbe partire:

```json
{ "alarmSymbol": "GVL_HLAL.Alarms" }
```

## Che cosa ne fa HotLoop

Una volta al secondo la sincronizzazione degli allarmi chiede a ogni dispositivo CODESYS la sua tabella. Il driver legge la tabella solo quando il PLC dice che è cambiata (`udiChanges`). Così un PLC tranquillo costa due variabili. Per ogni allarme HotLoop crea un allarme proprio la prima volta che lo vede. Ha la condizione `plc`, è elencato con gli altri e si può mettere in pausa e notificare come ogni altro. Prende il nome dal messaggio del gestore allarmi. Se il progetto non ne dà, prende il nome dal gruppo e dal numero dell'allarme.

| Il gestore allarmi del PLC dice | HotLoop mostra |
|---|---|
| Attivo (2) | attivo, non riconosciuto |
| Attivo e riconosciuto (4) | attivo, riconosciuto |
| In attesa di conferma (3), oppure inattivo e non riconosciuto (5) | tornato normale, in attesa di essere riconosciuto, che sia stato riconosciuto o no mentre era attivo |
| non è nella tabella | normale |

Un riconoscimento fatto in HotLoop viene scritto nelle variabili di comando del blocco. Questo include la lista allarmi, un pulsante di notifica e lo strumento MCP. Il blocco lo esegue tramite il gestore allarmi: `SetAcknowledge` sull'allarme, trovato dal suo numero interno. Un riconoscimento o una conferma fatti nel PLC (una tabella allarmi WebVisu) arrivano nel verso opposto. Arrivano come lo stato qui sopra, e HotLoop lo registra come riconosciuto da `plc`.

Il riconoscimento è dell'operatore, quindi non passa da Safe writes. Richiede il diritto di riconoscere gli allarmi. Richiede anche le variabili di comando del blocco esportate in lettura e scrittura nella configurazione dei simboli. Altrimenti il runtime rifiuta la scrittura e HotLoop registra il perché.

La classe di allarme decide quali stati esistono. Una classe che non riconosce nulla riporta un allarme a normale nel momento in cui la sua condizione cessa. È il valore predefinito di una classe creata a mano. Non c'è nulla da riconoscere nel PLC. Una classe con un metodo di riconoscimento (`ACK_REP_ACK` nelle prove) dà gli stati qui sopra.

## Orari

Il gestore allarmi marca l'ora con un TIMESTAMP CODESYS. La sua guida dice che è lo stesso tipo di numero dell'ora di sistema, e non indica un'unità. Un runtime 4.22 marca passi di 100 nanosecondi dal 1601, come un'ora di file di Windows. HotLoop legge l'unità dalla dimensione del numero. Così si leggono anche secondi, millisecondi, microsecondi e nanosecondi dal 1970.

## Contro che cosa è stato eseguito

Un vero runtime CODESYS Control for Linux SL 4.22.0.0 con una configurazione allarmi di due allarmi digitali. Ha una classe di allarme con il metodo `ACK_REP_ACK`. La libreria HotLoop Alarms è installata come ce l'ha un cliente. Il primo allarme ha percorso tutta la strada. HotLoop lo ha sollevato quando la sua variabile è scattata. Un riconoscimento in HotLoop è stato riletto come attivo e riconosciuto nella tabella del PLC. Dopo il ripristino, HotLoop lo ha mostrato in attesa della sua conferma. Una conferma in HotLoop ha svuotato la tabella del PLC, e HotLoop ha mostrato normale. Il secondo allarme ha percorso l'altro ordine.

---
title: "Allarmi di un PLC CODESYS"
description: "Vedi gli allarmi propri di un PLC CODESYS nella lista allarmi di HotLoop. Riconoscine uno in HotLoop e il gestore allarmi del PLC lo riceve."
---

:::note[Comprende anche ciò che sta arrivando]
Una parte di questa pagina è più recente di HotLoop core 4.33.1, quindi le [note di rilascio](/it/releases/) dicono cosa contiene la tua installazione.
:::

Il tuo PLC CODESYS sa già quali allarmi sono attivi e quali aspettano un riconoscimento. HotLoop li mette nel suo elenco allarmi accanto a tutti gli altri, così gli operatori lavorano da un'unica lista. Un riconoscimento fatto in HotLoop torna al gestore allarmi del PLC. Un dispositivo CODESYS legge gli allarmi del suo PLC dal momento in cui è connesso, quindi non c'è nulla da attivare. Un PLC che non ne ha da dare viene lasciato in pace.

Un progetto CODESYS può contenere una Alarm Configuration: gruppi e classi di allarmi, e allarmi che osservano una variabile. Il gestore allarmi del PLC tiene gli allarmi attivi, quelli in attesa di riconoscimento e quelli riconosciuti mentre la condizione persiste. HotLoop li mostra nel suo elenco allarmi. Un riconoscimento fatto in HotLoop torna al gestore allarmi del PLC. Non c'è nulla da attivare: un dispositivo CODESYS legge gli allarmi del suo PLC dal momento in cui è connesso. Un PLC che non ne ha da dare viene lasciato in pace.

## Aggiungi un blocco al progetto e gli allarmi del PLC arrivano in HotLoop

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

Aggiungi l'elenco delle variabili globali alla Symbol Configuration, come qualsiasi variabile che HotLoop legge. Il blocco è un client del gestore allarmi. Legge le sue interfacce proprie, quindi non c'è codice generato. Non serve alcuna libreria di connettore allarmi OPC UA. Copia gli allarmi attivi del gestore allarmi in una tabella di variabili semplici (`aAlarms`, 64 righe) che il server OPC UA del runtime esporta come ogni altra.

HotLoop trova il blocco da ciò che contiene: una variabile `aAlarms` e una variabile `udiAckRequest` nello stesso oggetto. Cerca sotto gli elenchi di variabili globali e i programmi dell'applicazione. Un'opzione del dispositivo lo nomina quando un progetto è abbastanza grande da non dover eseguire la ricerca:

```json
{ "alarmSymbol": "GVL_HLAL.Alarms" }
```

## HotLoop crea un allarme per ciascuno e rimanda il tuo riconoscimento

Una volta al secondo la sincronizzazione degli allarmi chiede la tabella a ogni dispositivo CODESYS. Il driver legge la tabella solo quando il PLC dice che è cambiata (`udiChanges`): un PLC tranquillo costa quindi due variabili. Per ogni allarme, HotLoop crea un allarme proprio la prima volta che lo vede. Ha la condizione `plc`, compare nell'elenco con gli altri, e si mette in pausa e notifica come ogni altro. Prende il nome dal messaggio del gestore allarmi; quando il progetto non ne dà, prende quello del gruppo e del numero dell'allarme.

| Il gestore allarmi del PLC dice | HotLoop mostra |
|---|---|
| Attivo (2) | attivo, non riconosciuto |
| Attivo e riconosciuto (4) | attivo, riconosciuto |
| In attesa di conferma (3), oppure inattivo e non riconosciuto (5) | tornato normale, in attesa di essere riconosciuto, che sia stato riconosciuto o no mentre era attivo |
| non è nella tabella | normale |

Un riconoscimento fatto in HotLoop viene scritto nelle variabili di comando del blocco. Può venire dall'elenco allarmi, da un pulsante di notifica o dallo strumento MCP. Il blocco lo esegue tramite il gestore allarmi: chiama `SetAcknowledge` sull'allarme, trovato dal suo numero interno. Una conferma o un riconoscimento fatto nel PLC arriva come lo stato sopra: una tabella allarmi WebVisu è un posto dove accade. HotLoop lo registra come riconosciuto da `plc`.

Il riconoscimento è dell'operatore, quindi non passa da Safe writes. Richiede il diritto di riconoscere gli allarmi. Richiede anche le variabili di comando del blocco esportate in lettura e scrittura nella Symbol Configuration. Altrimenti il runtime rifiuta la scrittura, e HotLoop registra il perché.

La classe dell'allarme decide quali stati esistono. Una classe che non riconosce nulla riporta un allarme alla normalità nel momento in cui la sua condizione cessa. È il valore predefinito di una classe creata a mano: il PLC non ha nulla da riconoscere. Una classe con un metodo di riconoscimento (`ACK_REP_ACK` nei test) dà gli stati sopra.

## I timestamp di qualsiasi unità arrivano all'ora giusta

Il gestore allarmi appone un TIMESTAMP CODESYS. La sua guida dice che è lo stesso tipo di numero dell'ora di sistema, e non dà alcuna unità. Un runtime 4.22 marca a passi di 100 nanosecondi dal 1601, come un'ora di file Windows. HotLoop legge l'unità dalla dimensione del numero: si leggono quindi anche secondi, millisecondi, microsecondi e nanosecondi dal 1970.

## Contro che cosa è stato eseguito

Un vero runtime CODESYS Control for Linux SL 4.22.0.0 ha eseguito due allarmi digitali, in una classe con il metodo `ACK_REP_ACK`. La libreria HotLoop Alarms era installata come ce l'ha un cliente. Il primo allarme ha percorso l'intero cammino: HotLoop l'ha sollevato quando la sua variabile è scattata. Un riconoscimento in HotLoop si è riletto come attivo e riconosciuto nella tabella del PLC. Dopo il reset, HotLoop lo ha mostrato in attesa della sua conferma. Una conferma in HotLoop ha svuotato la tabella del PLC mentre HotLoop mostrava normale. Il secondo allarme ha seguito l'altro ordine.

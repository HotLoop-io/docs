---
title: "HotLoop for CODESYS: schermate accanto al PLC"
description: "Dai al tuo PLC CODESYS schermate, allarmi e storico accanto al runtime, letti dal suo server OPC UA, senza installare nulla in CODESYS."
sidebar:
  label: "Panoramica"
---

I tuoi operatori hanno bisogno di una schermata, e il PLC non ha bisogno di alcun download per dargliela. HotLoop for CODESYS è HotLoop in esecuzione sullo stesso nodo di un runtime CODESYS. Legge le variabili del PLC tramite il server OPC UA del runtime stesso. Le mette su schermate per un PC a pannello, un telefono o una parete. Genera allarmi su di esse e conserva lo storico. Non si installa nulla in CODESYS e nulla scrive nel PLC. È la schermata che altrimenti costruiresti in CODESYS WebVisu, disegnata fuori dal runtime. Gli operatori ottengono una schermata senza download sul PLC, e il PLC guadagna un secondo paio d'occhi che non dipende da nient'altro sul nodo.

È uno degli otto prodotti HotLoop, con la sua linea di rilascio. Il chart più recente è {{codesys}}, pubblicato il 2026-12-20. Sotto c'è HotLoop Edge, quindi tutto ciò che dicono le [pagine di Edge](/it/edge/overview/) vale anche qui.

![La schermata Glass Line 2: quattro schede di valore, un indicatore, un andamento di quindici minuti e un elenco di allarmi](/codesys/screen.png)
![La stessa, in scuro](/codesys/screen-dark.png)

Queste schermate vengono da un'esecuzione reale: l'interfaccia predefinita di HotLoop che legge un runtime CODESYS Control for Linux SL 4.22.0.0. Il programma del PLC è la demo di HotLoop, quindi i numeri sono quelli della demo. Il [profilo](/it/codesys/profile/) fornisce le etichette (Line 2, Mixer temperature, Riverside Bottling).

## Tre parti ti danno una schermata funzionante

| Parte | Cos'è | Dove si trova |
|---|---|---|
| Il chart, `hotloop-codesys` | Un involucro attorno a `hotloop-edge` con valori predefiniti per un runtime su un nodo: SQLite, una replica, e ogni funzione di HotLoop Edge attiva. Ogni correzione dei chart HotLoop lo raggiunge. | `{{codesysChartRepo}}` |
| Il provisioner | Un solo binario Go statico che applica un profilo a HotLoop e lo mantiene corretto. Non conserva alcun profilo. | `ghcr.io/hotloop-io/hotloop-provision` |
| Un profilo | Un file JSON: il dispositivo, le variabili da conservare, gli allarmi e una schermata. L'unico input che date voi. | Un Secret nel namespace dell'installazione, [descritto qui](/it/codesys/profile/) |

## Leggi ogni variabile con il nome dato dal tuo programmatore

CODESYS documenta un solo modo per una terza parte di leggere le variabili di un controllore, ed è il server OPC UA del runtime stesso. Il PLC pubblica ciò che vuoi vedere con una Symbol Configuration nell'IDE. HotLoop legge quelle variabili con i nomi dati dal programmatore, come `Application.GVL_Line.rTemp`, e non con un id di nodo. La Symbol Configuration è l'unica modifica al progetto del PLC. Il protocollo di canale del CODESYS Gateway non è documentato per terzi, quindi HotLoop usa OPC UA.

Il connettore CODESYS del core di HotLoop fa la lettura. È il driver OPC UA più ciò che serve in più a un PLC CODESYS. Scopre ciò che l'applicazione esporta e i tipi che ha, e percorre array e strutture fino a un punto per campo. Si riconnette da solo dopo un riavvio o un download, e riporta ogni richiesta nei limiti che il runtime pubblica. La [pagina dei protocolli](/it/iot/protocols/) riporta il riferimento del connettore da HotLoop 4.19.4 in poi, e dice contro cosa il connettore è stato verificato e contro cosa no.

## Il provisioner mantiene giuste le tue schermate da solo

Quando HotLoop e il runtime del nodo rispondono entrambi, il provisioner crea il dispositivo, le variabili, gli allarmi e la schermata del profilo, poi ricontrolla ogni cinque minuti. Una variabile che il PLC ha acquisito da allora viene aggiunta, e una che il PLC non ha più si legge come cattiva con il motivo del server. La schermata e gli allarmi vengono creati se mancano. Sono sostituiti solo quando la `revision` del profilo è più alta di quella che li ha creati, quindi una modifica fatta da una persona sopravvive finché non esce un profilo più nuovo.

## Sola lettura per progetto, senza aggiungere nulla al runtime

- **Il tuo PLC resta in sola lettura.** Ogni tag che il provisioner crea è in sola lettura, e il profilo non ne segna nessuno come scrivibile. Quando qualcuno arma un tag più avanti, il [write gate](/it/gateway/write-gate/) e i diritti di simbolo del PLC hanno entrambi voce in capitolo.
- **Il runtime resta intatto.** HotLoop non aggiunge alcuna libreria, task o agente.
- **Il tuo nodo resta leggero.** HotLoop usa SQLite sullo storage del nodo con una sola replica, quindi nessun pod di database.
- **Le tue schermate sopravvivono a un collegamento perso.** Entrambi i pod tollerano un nodo irraggiungibile o non pronto senza limite di tempo, e le tolleranze sono nel chart. [A che punto siamo](/it/codesys/where-it-stands/) dice cosa è stato eseguito su un nodo reale.

## Metti oggi schermate accanto al tuo PLC

HotLoop sta accanto al runtime e lo legge tramite il suo server OPC UA. Il tuo progetto PLC cambia solo per la Symbol Configuration. [Installa HotLoop for CODESYS](/it/codesys/install/), leggi cosa contiene un [profilo](/it/codesys/profile/), oppure vedi [a che punto siamo](/it/codesys/where-it-stands/) e la [roadmap](/it/codesys/roadmap/). Lo usi in un impianto? [Usare HotLoop in un'azienda](/it/business/) spiega la licenza e come contattarci.

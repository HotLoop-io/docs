---
title: "Note di rilascio: HotLoop core 4.32.14"
description: "Cosa porta HotLoop core 4.32.14, cosa cambia all'aggiornamento e cosa leggere prima di toccare un impianto in funzione."
sidebar:
  label: "4.32.14"
---

Questa è la prima versione con le modifiche dalla 4.32.11 alla 4.32.13: quei numeri di versione non sono mai stati pubblicati. Un Edge continua a far girare la sua macchina quando il collegamento va in crisi. Con il broker spento, irraggiungibile, che rifiuta la porta o che inghiotte la connessione, Edge parte in pochi secondi invece di mezzo minuto, serve le sue schermate, i suoi allarmi e il suo server OPC UA, e conserva ogni lettura finché il collegamento non le accetta. Quando un broker risponde e respinge l'Edge, Settings mostra «uplink refused» con il motivo, e l'Edge continua a funzionare.

Gli aggiornamenti arrivano in fondo. Un aggiornamento del Gateway dalla 4.18.10, dalla 4.18.11 o dalla 4.22.1 non aspetta più un volume di snapshot che quelle versioni non hanno mai avuto. Ogni scrittura OPC UA finisce nell'audit delle scritture, comprese quelle che un visualizzatore o un tag di sola lettura rifiuta. La schermata Sites risponde in sei secondi anche quando il collegamento di un impianto è giù, e un relè irraggiungibile compare come reachable false nell'elenco della flotta.

Un pannello kiosk che disconnette una persona non cancella più il PIN della successiva. L'abbinamento Matter riprova quando il controller segnala un tentativo fallito.

Aggiorna con un semplice `helm upgrade`. Nessuna migrazione e nessun nuovo segreto.

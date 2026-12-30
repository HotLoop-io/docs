---
title: "Note di rilascio: HotLoop core 4.34.0"
description: "Cosa porta HotLoop core 4.34.0, cosa cambia all'aggiornamento e cosa leggere prima di toccare un impianto in funzione."
sidebar:
  label: "4.34.0"
---

Glass disegna con un tocco la propria tastiera su schermo, il tastierino numerico e il tastierino PIN in tutte le 14 lingue, così un pannello che esegue Firefox in modalità kiosk non ha bisogno di una tastiera propria. Le impostazioni hanno una scheda Tastiera con Automatica, Sempre o Spenta per la schermata che ha davanti, e l'indirizzo di un pannello come `/?screen=press&keys=off` la imposta solo per quel pannello. Il tastierino resta aperto durante una pressione lenta, così il clic cade dove ha puntato. Il driver S7 serve nuovi tag su una connessione attiva, scritture a blocchi, scritture di un singolo bit che cambiano solo quel bit e byte grezzi, mentre ogni lettura e scrittura del Gateway esegue lo stesso codice di prima. Flow invia le sue scritture attraverso lo stesso gate di scrittura e lo stesso registro di audit del Gateway, perché quel gate ora vive in driverkit. Un'app per telefono pari all'app web. Ora ha la schermata Vision, il riquadro macchina, le griglie di bit, le TV a parete, i broker MQTT, le destinazioni dello storico, i certificati OPC UA, l'escalation degli allarmi, i blueprint, i protocolli, i siti, gli eventi e gli utenti. Un allarme generato sui tag di una telecamera porta ora l'istantanea di quella telecamera.

Eseguite un semplice `helm upgrade`, e ogni impostazione e ogni lettura vengono conservate. Non ci sono nuove migrazioni.

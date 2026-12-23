---
title: "Note di rilascio: HotLoop core 4.32.8"
description: "Cosa porta HotLoop core 4.32.8, cosa cambia all'aggiornamento e cosa leggere prima di toccare un impianto in funzione."
sidebar:
  label: "4.32.8"
---

Un allarme arriva su un telefono senza alcuna app. Settings ha una nuova destinazione per i messaggi di testo: inserisci l'endpoint del tuo sistema telefonico EmberNet, il token che ha dato a questo deployment e i numeri da raggiungere, e ogni allarme alla priorità del canale arriva come un breve SMS con priorità, nome, messaggio e origine.

Una raffica di allarmi diventa un solo SMS che nomina i primi tre e conta gli altri, così un telefono vibra una volta e non quaranta. Un numero che fallisce non trattiene mai gli altri. Il chart prende le stesse impostazioni sotto `notify.sms`, e il testo è disponibile in ogni lingua che HotLoop parla.

Aggiorna con un semplice `helm upgrade`. Nessuna migrazione e nessun nuovo segreto.

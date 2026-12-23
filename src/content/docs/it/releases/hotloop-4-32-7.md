---
title: "Note di rilascio: HotLoop core 4.32.7"
description: "Cosa porta HotLoop core 4.32.7, cosa cambia all'aggiornamento e cosa leggere prima di toccare un impianto in funzione."
sidebar:
  label: "4.32.7"
---

Un sito che perde il collegamento conserva ogni lettura, e ora anche lo storico del Gateway le conserva. Quando un Edge si riconnette e invia ciò che ha memorizzato, il Gateway archivia ogni lettura nel momento in cui è stata presa, così un trend attraverso un'interruzione è una sola linea senza tagli. Il valore live resta ciò che il sito legge adesso.

Una stazione remota esegue HotLoop Edge da systemd sulla scheda stessa, quindi continua a leggere e a registrare senza alcun collegamento. La nuova unit di stazione apre le porte seriali e USB della scheda e attiva le scritture, e il suo installer prepara i segreti dall'immagine già sul disco. File di tag pronti portano un caricatore solare Victron e uno shunt di batteria via VE.Direct, già scalati in volt e ampere. Anche sedici allarmi e quattro report programmati si caricano da file, così sposti solo i limiti degli allarmi sulla schermata Alarms per adattarli al tuo banco di batterie.

Aggiorna con un semplice `helm upgrade`. Nessuna migrazione e nessun nuovo segreto.

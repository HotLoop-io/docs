---
title: "Note di rilascio: HotLoop core 4.25.6"
description: "Cosa porta HotLoop core 4.25.6, cosa cambia all'aggiornamento e cosa leggere prima di toccare un impianto in funzione."
sidebar:
  label: "4.25.6"
---

Un panel PC apre la sua schermata Glass in pochi secondi in un impianto con novanta schermate, una schermata sta nel suo display con la barra in basso intera, e un riavvio non aspetta più un client MQTT smarrito.

## Cosa è cambiato

- **Un panel PC apre la sua schermata in fretta.** Un impianto con novanta schermate produceva un elenco da 17 MB che ogni pagina leggeva per disegnare il selettore di schermate e poi teneva per una connessione persa. L'elenco del selettore ora non porta le schede di nessuna schermata, quindi un pannello legge la schermata che nomina e pochi kilobyte, e un panel PC non conserva nulla per una connessione persa, perché non ne ha nessuna da perdere.
- **Una schermata sta nel suo display.** Su un panel PC la pagina viene scalata per stare dentro il display, centrata, così una barra di pulsanti in basso non viene mai tagliata, a 1920 per 1080 o a qualsiasi altra dimensione.
- **Il broker integrato si ferma in modo pulito.** Un client che si è connesso mentre il broker si fermava ora viene disconnesso anch'esso, quindi un riavvio o un aggiornamento non lo aspetta.

## Aggiornare dalla 4.25.3

Un semplice `helm upgrade`. Nessuna migrazione, nessun nuovo secret, nessuna impostazione predefinita cambiata.

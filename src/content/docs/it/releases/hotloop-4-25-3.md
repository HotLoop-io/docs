---
title: "Note di rilascio: HotLoop core 4.25.3"
description: "Cosa porta HotLoop core 4.25.3, cosa cambia all'aggiornamento e cosa leggere prima di toccare un impianto in funzione."
sidebar:
  label: "4.25.3"
---

La schermata Entities si apre in fretta in un impianto da undicimila punti, e questa versione porta tutto ciò che la 4.25.2 ha cambiato: un impianto con novanta schermate Glass ne trova una qualsiasi in due mosse, i pulsanti di ogni barra restano interi in tutte le lingue, un allarme si legge su un telefono, l'intestazione saluta la persona che ha effettuato l'accesso, e una porta di switch che HotLoop spegne resta spenta.

## Cosa è cambiato

- **La schermata Entities si apre in fretta in un impianto grande.** Prima ogni riquadro passava in rassegna tutte le entità dell'impianto per trovare gli allarmi che la tengono d'occhio. Ora gli allarmi vengono trovati una volta sola, quindi la schermata si apre in circa due terzi del tempo in un impianto da undicimila punti.
- **La barra delle schermate Glass contiene un numero qualsiasi di schermate.** Le schermate stanno su una sola riga che scorre, la schermata aperta resta in vista, e **All screens** apre una ricerca che trova una schermata mentre si digita. Import e New Glass screen restano su una sola riga a ogni larghezza e in tutte e quattordici le lingue, e su un telefono la riga lascia il posto alla ricerca. La barra di The Board funziona allo stesso modo.
- **La barra superiore non copre mai ciò che sta sotto.** Ovunque la barra superiore vada su più righe per far stare le parole lunghe, la pagina sotto segue la sua altezza reale, così ogni pulsante sotto resta raggiungibile sia su un tablet sia su un desktop.
- **Gli allarmi si leggono su un telefono.** Su uno schermo stretto il banner di allarmi mette l'allarme su una riga propria, con i conteggi e Acknowledge sotto, così il testo dell'allarme è sempre visibile.
- **Le schermate importate sanno chi ha effettuato l'accesso.** Una schermata Perspective che mostra la persona con accesso effettuato, o ne controlla i ruoli, legge la persona che ha effettuato l'accesso a HotLoop.
- **Il worker offline resta leggero.** Conserva una risposta interrogata una volta ogni trenta secondi invece che a ogni interrogazione, così una schermata Glass aperta tutto il giorno costa una frazione di core sul dispositivo che la mostra.
- **La scrittura su una porta UniFi è confermata.** Quando HotLoop spegne o accende la porta di uno switch, rilegge ciò su cui la console si è assestata e rinvia la modifica finché non regge, oppure segnala che non ha retto.

## Aggiornare dalla 4.25.1

Un semplice `helm upgrade`. Nessuna migrazione, nessun nuovo secret, nessuna impostazione predefinita cambiata.

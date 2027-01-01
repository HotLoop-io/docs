---
title: "Note di rilascio: HotLoop core 4.34.5"
description: "Cosa porta HotLoop core 4.34.5, cosa cambia all'aggiornamento e cosa leggere prima di toccare un impianto in funzione."
sidebar:
  label: "4.34.5"
---

Dopo un'interruzione di corrente, la schermata di impianto mostra «HotLoop si sta avviando» e dice che cosa sta aspettando. Prima un errore del browser restava lì per minuti. La pagina diventa la schermata vera nel momento in cui HotLoop risponde e, dopo due minuti, indica il passaggio lento. Parla tutte le 14 lingue dell'interfaccia.

Il registro delle attività resta leggero anche su una macchina grande. Il feed in tempo reale legge solo le righe scritte dall'ultima lettura. Ogni mese del registro ha un indice sull'orario. Il feed aspetta quando una lettura dura troppo. Su un mese da 39 milioni di righe, la lettura è scesa da 4 secondi a 12 millisecondi. Un dispositivo che cade ogni pochi secondi non scrive più una riga per ogni passaggio tra sconosciuto e non disponibile, così il registro conserva ciò che è successo nell'impianto.

Tre file di schermata arrivano pronti da importare: una linea operatore, una macchina di manutenzione e l'uso per container. Un impianto parte da un layout funzionante e lo adatta.

Un database dello storico che accetta la connessione e poi smette di rispondere ora risulta Down dopo il timeout di scrittura. La destinazione dice perché e riprova su una connessione nuova, mentre prima restava su Starting senza dire nulla. Le letture attendono nella coda e partono appena il database risponde.

Eseguite un semplice `helm upgrade`, e ogni impostazione e ogni lettura vengono conservate. Non ci sono nuove migrazioni.

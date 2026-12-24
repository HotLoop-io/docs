---
title: "Note di rilascio: HotLoop Cascade 1.9.5"
description: "Cosa include HotLoop Cascade 1.9.5, cosa cambia con l'aggiornamento e cosa leggere prima di toccare un impianto in funzione."
sidebar:
  label: "1.9.5"
---

## Di cosa si tratta

La 1.9.5 fa funzionare senza sforzo un volume montato su /data. L'immagine tiene i suoi dati in /data, così il database, la chiave e i file finiscono sul volume che le hai dato, senza nessuna impostazione da ricordare.

## Cosa è cambiato

- **Dati in /data per impostazione predefinita.** L'immagine possiede /data per l'utente senza privilegi, così un volume con nome o una cartella montata lì contiene tutto senza HOTLOOP_CASCADE_DATA_DIR.
- **Le installazioni esistenti tengono i loro dati.** Un'installazione con il database o la chiave nella vecchia cartella sotto la home continua a leggerli, e HOTLOOP_CASCADE_DATA_DIR vince ancora quando lo imposti.
- **La pagina dell'identità.** Il documento di rilevamento SCIM indica la pagina dell'identità su hotloop.io/docs, che risponde 200.

## Aggiornare, e tornare indietro

Nessuna migrazione. `helm upgrade` alla 1.9.5, oppure lascia che `:stable` aggiorni le unit Quadlet. Tornare alla 1.9.4 è sicuro, perché nel database non è cambiato nulla.

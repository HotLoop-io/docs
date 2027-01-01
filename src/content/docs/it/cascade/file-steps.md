---
title: "Leggi, scrivi e sposta file in una cartella"
description: "Leggi, scrivi, elenca e sposta file, crea CSV o Excel e leggi un PDF, tutto in una sola directory che scegli tu e attivo di default."
---

Lascia che un workflow gestisca i file in una sola directory che scegli tu. I passi sui file lavorano in `HOTLOOP_CASCADE_FILES_DIR` e non ne escono, quindi nulla fuori da quella directory viene toccato. Leggono, scrivono, elencano, spostano ed eliminano file, creano file CSV o Excel e leggono Excel o il testo di un PDF. Un trigger scatta quando arriva un file. I passi sono attivi: se non indichi nulla, lavorano in `files/` dentro la directory dei dati. Il chart dà loro un volume proprio montato su `/files`. Imposta la variabile su `off` per disattivarli.

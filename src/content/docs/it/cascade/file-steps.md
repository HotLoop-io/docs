---
title: "I passaggi sui file"
description: "Passaggi che leggono, scrivono, elencano e spostano file, creano CSV o Excel e leggono un PDF, limitati a una cartella, disattivati finché non è impostata."
---

:::note[Include ciò che sta per arrivare]
Questa pagina descrive anche alcune novità più recenti di HotLoop Cascade 1.6.3, l'ultima versione. Una parte potrebbe non essere in ciò che hai installato. Le [note di rilascio](/it/releases/) dicono cosa è cambiato.
:::

I passi di file (leggere, scrivere, elencare, spostare, eliminare, creare un file CSV o Excel, leggere un Excel o il testo di un PDF, e il trigger per un file che compare) lavorano in una sola directory, `HOTLOOP_CASCADE_FILES_DIR`, e non possono raggiungere nulla fuori di essa. Sono attivi: se non ne viene indicata nessuna, lavorano in `files/` dentro la directory dei dati, e il chart dà loro un volume proprio montato su `/files`. Imposta la variabile su `off` per disattivarli.

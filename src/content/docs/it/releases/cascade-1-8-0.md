---
title: "Note di rilascio: HotLoop Cascade 1.8.0"
description: "Cosa include HotLoop Cascade 1.8.0, cosa cambia con l'aggiornamento e cosa leggere prima di toccare un impianto in funzione."
sidebar:
  label: "1.8.0"
---

## Di cosa si tratta

La 1.8.0 dà all'editor una vera tastiera. Premi Ctrl+K (Cmd+K su Mac) da qualsiasi schermata e una tavolozza ti porta a Workflows, Executions, Insights, Variables, Credentials, Projects o a qualsiasi pagina di impostazioni scrivendo poche lettere. Premi / per saltare al campo di ricerca della schermata in cui sei. Premi ? e ogni tasto che la schermata capisce viene elencato nella tua lingua.

## Lavorare un workflow con i tasti

Fai clic su un passo e copialo, taglialo o incollalo con Ctrl+C, Ctrl+X e Ctrl+V. La copia va negli appunti veri, quindi si incolla in un altro workflow. Ctrl+D duplica il passo accanto all'originale. Ctrl+Z annulla, Ctrl+Shift+Z e Ctrl+Y ripetono, e una raffica di digitazione è un passo indietro, non una lettera. I tasti freccia spostano di poco il passo selezionato, con Shift per uno spostamento maggiore. Canc lo rimuove, Ctrl+S salva ed Esc lascia andare la selezione.

## Esc chiude ciò che è in primo piano

Il menu Settings e la tavolozza si chiudono con Esc e rimettono il focus sul pulsante da cui li hai aperti. Niente di tutto questo scatta mentre scrivi in un campo, e nessuna scorciatoia del browser viene presa.

## Aggiornare, e tornare indietro

Nessuna migrazione. `helm upgrade` alla 1.8.0, oppure lascia che `:stable` aggiorni le unit Quadlet. Tornare alla 1.7.3 è sicuro, perché nel database non è cambiato nulla. Il testo della licenza nell'immagine ora porta la sezione sui materiali protetti, con la stessa formulazione del resto di HotLoop.

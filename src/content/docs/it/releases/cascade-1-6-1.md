---
title: "Note di rilascio: HotLoop Cascade 1.6.1"
description: "Cosa include HotLoop Cascade 1.6.1, cosa cambia con l'aggiornamento e cosa leggere prima di toccare un impianto in funzione."
sidebar:
  label: "1.6.1"
---

## Di cosa si tratta

1.6.1 è la 1.6.0 anche su arm64. Una scheda economica e ogni altra macchina arm ricevono ora la versione che le macchine amd64 avevano già. Il codice è quello della 1.6.0, il chart cambia solo la sua versione, e ogni impostazione, route, schermata e strumento è quello che ha la 1.6.0, comprese le approvazioni, i passi di IA, Git, le istanze protette e i connettori.

## Aggiornare, e tornare indietro

Nessuna migrazione. Esegui `helm upgrade` alla 1.6.1, oppure lascia che `:stable` aggiorni le unità Quadlet. Rimettere la 1.6.0 è sicuro, perché nulla è cambiato nel database.

---
title: "Note di rilascio: HotLoop Cascade 1.6.3"
description: "Cosa include HotLoop Cascade 1.6.3, cosa cambia con l'aggiornamento e cosa leggere prima di toccare un impianto in funzione."
sidebar:
  label: "1.6.3"
---

## Di cosa si tratta

1.6.3 è la 1.6.2 anche su arm64. Una scheda economica e ogni altra macchina arm ora ottiene la versione che le macchine amd64 hanno già, con il Credential vault e Safe writes nominati su ogni schermata e in ogni lingua. Il codice è quello della 1.6.2, il chart cambia solo la sua versione, e ogni impostazione, route, schermata e strumento è ciò che ha la 1.6.2.

## Aggiornare, e tornare indietro

Nessuna migrazione. Esegui `helm upgrade` alla 1.6.3, oppure lascia che `:stable` aggiorni le unità Quadlet. Rimettere la 1.6.2 è sicuro, perché nulla è cambiato nel database.

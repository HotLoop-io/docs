---
title: "Note di rilascio: HotLoop Cascade 1.9.7"
description: "Cosa include HotLoop Cascade 1.9.7, cosa cambia con l'aggiornamento e cosa leggere prima di toccare un impianto in funzione."
sidebar:
  label: "1.9.7"
---

## Di cosa si tratta

1.9.7 è 1.9.6 anche su arm64. Ogni macchina arm riceve ora ciò che le macchine amd64 hanno già. Cascade si apre nella dashboard EmberNet con la tua sessione già attiva, e nessuno digita una password due volte.

## Aggiornare, e tornare indietro

Nessuna migrazione. `helm upgrade` alla 1.9.7, oppure lascia che `:stable` aggiorni le unit Quadlet. Tornare alla 1.9.6 è sicuro, perché nel database non è cambiato nulla.

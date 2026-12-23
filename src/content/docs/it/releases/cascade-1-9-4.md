---
title: "Note di rilascio: HotLoop Cascade 1.9.4"
description: "Cosa include HotLoop Cascade 1.9.4, cosa cambia con l'aggiornamento e cosa leggere prima di toccare un impianto in funzione."
sidebar:
  label: "1.9.4"
---

## Di cosa si tratta

La 1.9.4 è la 1.9.2 anche su arm64. Ogni macchina arm riceve ora ciò che le macchine amd64 hanno già: risposte che arrivano mentre il modello scrive, eval che valutano un workflow prima che un cambio vada in produzione, ricerca nei tuoi documenti con un filtro dei permessi e un accesso che regge un singhiozzo del database.

## Aggiornare, e tornare indietro

Nessuna migrazione. `helm upgrade` alla 1.9.4, oppure lascia che `:stable` aggiorni le unit Quadlet. Tornare alla 1.9.2 è sicuro, perché nel database non è cambiato nulla.

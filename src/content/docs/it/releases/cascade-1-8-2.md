---
title: "Note di rilascio: HotLoop Cascade 1.8.2"
description: "Cosa include HotLoop Cascade 1.8.2, cosa cambia con l'aggiornamento e cosa leggere prima di toccare un impianto in funzione."
sidebar:
  label: "1.8.2"
---

## Di cosa si tratta

La 1.8.2 è la 1.8.1 anche su arm64. Una scheda economica e ogni altra macchina arm ricevono ora la versione che le macchine amd64 hanno già: il client MCP che propone ML-KEM-1024 con P-384 come suo unico scambio post-quantistico.

## Aggiornare, e tornare indietro

Nessuna migrazione. `helm upgrade` alla 1.8.2, oppure lascia che `:stable` aggiorni le unit Quadlet. Tornare alla 1.8.1 è sicuro, perché nel database non è cambiato nulla.

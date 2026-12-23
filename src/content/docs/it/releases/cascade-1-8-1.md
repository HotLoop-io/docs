---
title: "Note di rilascio: HotLoop Cascade 1.8.1"
description: "Cosa include HotLoop Cascade 1.8.1, cosa cambia con l'aggiornamento e cosa leggere prima di toccare un impianto in funzione."
sidebar:
  label: "1.8.1"
---

## Di cosa si tratta

La 1.8.1 rende le connessioni del client MCP forti quanto possono essere. Quando un workflow chiama un altro server MCP su TLS, Cascade ora propone ML-KEM-1024 con P-384 come scambio di chiavi post-quantistico e scarta gli ibridi più piccoli, così un server soddisfa lo scambio più forte o la connessione usa le curve classiche. La pagina MCP dice lo stesso.

## Aggiornare, e tornare indietro

Nessuna migrazione. `helm upgrade` alla 1.8.1, oppure lascia che `:stable` aggiorni le unit Quadlet. Tornare alla 1.8.0 è sicuro, perché nel database non è cambiato nulla.

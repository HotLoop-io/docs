---
title: "Note di rilascio: HotLoop Cascade 1.7.3"
description: "Cosa include HotLoop Cascade 1.7.3, cosa cambia con l'aggiornamento e cosa leggere prima di toccare un impianto in funzione."
sidebar:
  label: "1.7.3"
---

## Di cosa si tratta

La 1.7.3 è la 1.7.1 anche su arm64. Una scheda economica e ogni altra macchina arm ricevono ora la versione che le macchine amd64 hanno già, con Cascade come client MCP: passi di agente che usano gli strumenti dei server MCP che aggiungi, l'approvazione di una persona davanti agli strumenti che scegli e il passo MCP: call a tool. Il codice è quello della 1.7.1, il chart cambia solo la sua versione, e ogni impostazione, route, schermata e strumento è quello della 1.7.1.

## Aggiornare, e tornare indietro

Nessuna migrazione. `helm upgrade` alla 1.7.3, oppure lascia che `:stable` aggiorni le unit Quadlet. Tornare alla 1.7.1 è sicuro, perché nel database non è cambiato nulla.

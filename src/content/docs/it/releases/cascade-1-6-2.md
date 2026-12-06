---
title: "Note di rilascio: HotLoop Cascade 1.6.2"
description: "Cosa include HotLoop Cascade 1.6.2, cosa cambia con l'aggiornamento e cosa leggere prima di toccare un impianto in funzione."
sidebar:
  label: "1.6.2"
---

## Di cosa si tratta

1.6.2 dà a due cose di Cascade i nomi che HotLoop usa ovunque. Il posto dove vivono i vostri accessi, chiavi e token salvati è il Credential vault, nel menu e nella sua pagina. Il controllo che ogni scrittura verso l'impianto attraversa è Safe writes, nella guida del passo di scrittura HotLoop e in ciò che il server MCP dice a un agente. Tutte e quattordici le lingue lo dicono, e il motore, l'API, il formato dei file e ogni impostazione sono quelli della 1.6.1.

## Aggiornare, e tornare indietro

Nessuna migrazione. Esegui `helm upgrade` alla 1.6.2, oppure lascia che `:stable` aggiorni le unità Quadlet. Rimettere la 1.6.1 è sicuro, perché nulla è cambiato nel database.

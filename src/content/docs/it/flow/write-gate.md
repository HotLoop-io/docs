---
title: "Ogni scrittura Modbus lascia una traccia"
description: "Ogni scrittura Modbus di un flusso passa dal write gate: interruttore generale, flag, intervallo e una riga di audit prima dell'invio del valore."
---

Ogni scrittura Modbus che fa un flusso passa dal write gate che usa HotLoop Gateway. Nessun valore raggiunge le tue apparecchiature senza una registrazione. Il gate controlla l'interruttore generale, poi il flag di scrittura e l'intervallo del target. Scrive una riga di audit prima dell'invio del valore, la completa dopo e registra un rifiuto come rifiuto. Una richiesta di scrittura è una riga di audit, qualunque sia il numero di registri che porta. La riga riporta il dispositivo e l'unità, il target (come `holding:100:float32`) e il valore o l'elenco. Riporta anche il flusso e il nodo che l'hanno richiesta.

Un target viene armato la prima volta che un flusso ci scrive, quindi ogni flusso che scriveva prima continua a scrivere. Il database di stato contiene due tabelle: `write_tag`, che conserva l'interruttore e i limiti di ogni target, e `write_audit`. In `write_tag`, imposta `writable` a 0 per spegnere un target. Imposta `has_range`, `min_value` e `max_value` per rifiutare un numero fuori dai suoi limiti. L'interruttore generale è `writes.enabled`, attivo per impostazione predefinita. Write through HotLoop su un nodo di scrittura invia comunque il valore dal gate di HotLoop.

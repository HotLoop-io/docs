---
title: "Ogni scrittura Modbus lascia una traccia"
description: "Ogni scrittura Modbus di un flusso passa dal write gate: interruttore generale, flag, intervallo e una riga di audit prima dell'invio del valore."
---

:::note[Cosa sta arrivando]
Questa pagina copre anche alcune cose più recenti di HotLoop Flow 2.23.2, l'ultima versione. Parti di essa potrebbero non essere in ciò che hai installato. Le [note di rilascio](/it/releases/) dicono cosa è cambiato.
:::

Ogni scrittura Modbus e Siemens S7 che un flusso effettua passa per la write gate che usa HotLoop Gateway. Nessun valore raggiunge i tuoi impianti senza un record. La gate controlla l'interruttore generale, poi il flag di scrittura e l'intervallo del bersaglio. Scrive una riga di audit prima che il valore venga inviato, la completa dopo e registra un rifiuto come rifiuto. Una richiesta di scrittura è una riga di audit, qualunque sia il numero di registri che porta. La riga nomina il dispositivo: l'unità per Modbus, il rack e lo slot per S7. Nomina il bersaglio, come `holding:100:float32` o `DB2.DBW50`, e il valore o l'elenco. Nomina anche il flusso e il nodo che l'hanno richiesta.

Un target viene armato la prima volta che un flusso ci scrive, quindi ogni flusso che scriveva prima continua a scrivere. Il database di stato contiene due tabelle: `write_tag`, che conserva l'interruttore e i limiti di ogni target, e `write_audit`. In `write_tag`, imposta `writable` a 0 per spegnere un target. Imposta `has_range`, `min_value` e `max_value` per rifiutare un numero fuori dai suoi limiti. L'interruttore generale è `writes.enabled`, attivo per impostazione predefinita. Write through HotLoop su un nodo di scrittura invia comunque il valore dal gate di HotLoop.

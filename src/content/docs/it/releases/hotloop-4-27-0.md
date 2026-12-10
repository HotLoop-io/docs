---
title: "Note di rilascio: HotLoop core 4.27.0"
description: "Cosa porta HotLoop core 4.27.0, cosa cambia all'aggiornamento e cosa leggere prima di toccare un impianto in funzione."
sidebar:
  label: "4.27.0"
---

Una casa ha delle persone dentro. La 4.27.0 aggiunge i ruoli domestici (adult, kid e guest). Aggiunge le chiamate che l'assistente vocale fa come la persona che ha parlato. Aggiunge la presenza, così un telefono dice dove si trova la sua persona. Le schede Glass scelgono il loro tag da un albero di tag. Lo storico InfluxDB si imposta dal chart. Il chart accetta i sidecar.

## Cosa è cambiato

- **Ruoli domestici.** Un kid comanda luci, ventilatori e interruttori e legge le stanze. Un guest comanda le luci. Un adult fa ciò che fa un operator e vede dove si trova la casa.
- **Chiamate come la persona che ha parlato.** L'assistente vocale agisce per una persona con i permessi di quella persona, e il suo nome è nell'audit.
- **Presenza.** Le entità `person` e `zone` seguono ogni telefono, per regole come «quando Kim torna a casa».
- **Un albero di tag sulle schede Glass.** Le schede valore, indicatore, setpoint e andamento si legano a un tag scegliendolo.
- **InfluxDB dal chart, e il percorso dell'albero come tag `uns`.**
- **Sidecar nel chart.** `extraContainers`, `extraVolumes` e `shareProcessNamespace`.

## Modifiche all'API

Nuove rotte: `GET /api/presence`, `PUT /api/presence/zones`, `PUT /api/presence/persons` e `POST /api/presence/report`. Nuovi permessi: `presence.read`, `presence.report`, `presence.write`, `users.actas` e `values.write.<domain>`. Vedi [l'API HTTP](/it/iot/api/).

## Aggiornare dalla 4.26.5

Un semplice `helm upgrade`. Nessuna migrazione, nessun nuovo segreto, nessun cambio di default per un account esistente.

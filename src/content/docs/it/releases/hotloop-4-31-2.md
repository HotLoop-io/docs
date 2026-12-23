---
title: "Note di rilascio: HotLoop core 4.31.2"
description: "Cosa porta HotLoop core 4.31.2, cosa cambia all'aggiornamento e cosa leggere prima di toccare un impianto in funzione."
sidebar:
  label: "4.31.2"
---

Un aggiornamento non resta più appeso al proprio hook di snapshot.

- **Gli aggiornamenti finiscono.** Il Job di snapshot pre-aggiornamento non riusciva a raggiungere il database attraverso la policy di rete del chart, quindi aspettava e teneva fermo l'aggiornamento. I chart del Gateway, di Edge e di IoT ora lo lasciano passare.
- **Aggiornare dalla 4.31.1.** Un semplice `helm upgrade` sul chart che hai installato. Nessuna migrazione e nessun nuovo segreto.

Le note complete sono nel README.

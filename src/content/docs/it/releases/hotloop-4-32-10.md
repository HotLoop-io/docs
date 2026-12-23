---
title: "Note di rilascio: HotLoop core 4.32.10"
description: "Cosa porta HotLoop core 4.32.10, cosa cambia all'aggiornamento e cosa leggere prima di toccare un impianto in funzione."
sidebar:
  label: "4.32.10"
---

Un allarme su un cluster tenant arriva su un telefono. Quando EmberNet ha creato l'identità Flux della release, HotLoop esegue il tunnel Flux di EmberNet accanto all'app, e il canale di messaggi di testo chiama il tuo sistema telefonico attraverso di esso, con l'indirizzo già compilato. Niente da cablare a mano.

Un'installazione senza identità Flux parte e gira esattamente come prima, senza tunnel e senza SMS. Il tunnel compare solo quando l'identità c'è.

Aggiorna con un semplice `helm upgrade`. Nessuna migrazione e nessun nuovo segreto.

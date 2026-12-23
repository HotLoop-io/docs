---
title: "Note di rilascio: HotLoop core 4.32.3"
description: "Cosa porta HotLoop core 4.32.3, cosa cambia all'aggiornamento e cosa leggere prima di toccare un impianto in funzione."
sidebar:
  label: "4.32.3"
---

I chart del Gateway e di Edge montano l'host con propagazione HostToContainer. Quando un nodo lascia andare un volume che usava un'altra app, come un volume Longhorn il cui pod si è spostato, lo lascia andare anche HotLoop, così il volume si stacca e l'app parte sul suo nuovo nodo. Aggiorna con un semplice `helm upgrade`. Nessuna migrazione e nessun nuovo segreto.

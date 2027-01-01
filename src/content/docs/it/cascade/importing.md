---
title: "Importa un workflow e vedi cosa rivedere"
description: "Importa un workflow esistente in Cascade e leggi il report di ciò che passa e di ciò che arriva disattivato."
---

Porta in Cascade i workflow che hai già costruito, con un report di ciò che è arrivato e di ciò che richiede la tua attenzione.

Esegui questo per convertire un workflow esportato come JSON da un altro strumento:

```sh
hotloop-cascade workflows convert export.json -o workflow.yaml --report report.json
```

Porta ciò di cui è sicuro: i passi che conosce e le letture dei campi nelle loro impostazioni. Tutto il resto arriva disattivato, e le sue impostazioni originali restano nelle note. Il report elenca ogni caso e il motivo. Non trasforma mai un'espressione JavaScript in un'ipotesi su cosa intendesse. Non porta mai le credenziali, perché un'esportazione non ne contiene, quindi il report dice quale slot ne richiede quale. Poi `workflows import workflow.yaml` lo inserisce.

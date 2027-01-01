---
title: "HotLoop for CODESYS: provato dal vero"
description: "Scopri contro cosa è stato eseguito HotLoop for CODESYS, da un runtime CODESYS dal vivo su un nodo k3s fino al bare metal, e cosa è pubblicato."
sidebar:
  label: "Stato"
---

Prima di mettere HotLoop accanto a un PLC, vuoi sapere contro cosa è stato eseguito davvero. Questa pagina elenca ciò che è pubblicato e ciò che è stato provato.

## Scarica il chart pubblicato e l'immagine del provisioner

- **Il chart.** `hotloop-codesys` {{codesys}} è nell'indice di `{{codesysChartRepo}}`, pubblicato il 2026-12-20, con ogni versione precedente accanto. Avvolge HotLoop {{codesysNeeds}}. [Le note di rilascio](/it/releases/codesys-0-3-5/) dicono cosa ha cambiato ogni chart, così sai cosa si è mosso prima di installare {{codesys}}.
- **L'immagine del provisioner.** `ghcr.io/hotloop-io/hotloop-provision` alla 0.3.3 si scarica senza login per amd64 e arm64, e il chart la esegue.
- **La scheda dell'App Store.** L'App Store di EmberCORE la elenca, e EmberNET la installa sul tuo tenant.

## Contro cosa è stato eseguito: un runtime reale su un nodo k3s

Il chart è stato eseguito su un nodo k3s con valori in forma Store. Lo stesso nodo eseguiva un vero runtime CODESYS Control for Linux SL 4.22.0.0 con un programma demo, e un'immagine HotLoop Edge. Ha consegnato tutto questo:

- Il dispositivo, i suoi tag (nessuno scrivibile), il suo allarme e la sua schermata sono comparsi senza alcun passo manuale.
- Ogni valore si è letto bene e si è mosso.
- I pod sono tornati dopo l'eliminazione di un pod.
- Durante un riavvio del runtime l'installazione si è letta come cattiva con il motivo "il runtime del PLC non risponde". È tornata da sola circa 88 secondi dopo.
- Un accesso firmato dalla dashboard ha fatto entrare una persona come operatore o amministratore. Un'app sbagliata, un tenant sbagliato, uno scaduto, un emittente sbagliato e uno manomesso sono stati rifiutati ciascuno.
- Il chart pubblicato si genera dall'indice in linea con Helm.

Il driver CODESYS del core di HotLoop è il connettore sottostante. È verificato dal vivo contro un runtime CODESYS Control for Linux SL 4.22.0.0 per letture e scritture. Tutto questo è stato eseguito anche su bare metal (2026-11-17).

## Un profilo crea una schermata e uno o più dispositivi

Un profilo crea una schermata, e crea un dispositivo da `device` o più di qualsiasi protocollo da `devices`. [La roadmap](/it/codesys/roadmap/) dice cosa viene dopo.

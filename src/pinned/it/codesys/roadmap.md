---
title: "Roadmap di HotLoop for CODESYS"
description: "Scopri cosa consegna oggi HotLoop for CODESYS, dal chart e dal provisioner alle esecuzioni su bare metal, e cosa viene dopo."
sidebar:
  label: "Roadmap"
---

Ecco cosa consegna oggi HotLoop for CODESYS e cosa viene dopo, così puoi pianificare la tua installazione. [A che punto siamo](/it/codesys/where-it-stands/) ha le prove.

## Consegnato oggi: cosa puoi installare adesso

- Un chart attorno a HotLoop Edge con valori predefiniti per un runtime su un nodo: SQLite, una replica, tolleranze che mantengono entrambi i pod in caso di perdita del control plane.
- Un provisioner che applica un profilo e lo mantiene corretto, con una revisione che protegge ciò che una persona ha modificato.
- Un profilo che porta una lista di dispositivi di qualsiasi protocollo parlato da HotLoop, così un listener torna configurato senza bisogno di un PLC.
- Dispositivo, tag, allarme e schermata creati senza passaggi manuali, contro un runtime CODESYS Control for Linux SL 4.22.0.0 in un container.
- Ripristino dopo un riavvio del runtime senza intervento, in circa 88 secondi.
- Un accesso firmato dal dashboard EmberCORE, con i rifiuti.
- HotLoop {{codesysNeeds}}, la release che il chart racchiude.
- Il chart pubblicato su `{{codesysChartRepo}}`, con {{codesys}} il più recente.
- L'immagine del provisioner pubblica, quindi scaricabile senza login, 0.3.3.
- Un'immagine multi-architettura del provisioner, amd64 e arm64, da 0.3.3 e dal chart 0.3.8.
- Due listener OPC UA PubSub su una stessa porta UDP, con HotLoop 4.22.0 e il chart 0.3.7.
- [Note di rilascio](/it/releases/codesys-0-3-10/) per ogni chart, da 0.3.0 a 0.3.10.
- Eseguito su hardware senza sistema operativo (2026-11-17), compresa un'installazione dalla vera pagina dell'App Store come la fa il personale, k3s v1.35.7, un nodo che perde davvero il collegamento con il control plane mantenendo i pod, un download dall'IDE CODESYS mentre il runtime resta attivo, un runtime sulla rete propria dell'host accanto al pod HotLoop su un nodo, e un runtime con la gestione utenti attiva e un endpoint OPC UA protetto da certificato.

## Prossimo: più di una schermata per profilo

- **Più schermate in un profilo.** Un profilo porterà più schermate, ciascuna creata senza alcun passo manuale.

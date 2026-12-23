---
title: "Note di rilascio: HotLoop for CODESYS 0.3.13"
description: "Il chart avvolge HotLoop 4.27.1. Il volume delle registrazioni delle telecamere si lega allo storage proprio del nodo."
sidebar:
  label: "0.3.13"
---

## Cosa è cambiato

- Il chart avvolge HotLoop 4.27.1, tre versioni minori dopo 0.3.12.

- Cinque volumi si legano a local-path senza nulla da impostare: il database, il certificato OPC UA, la coda di inoltro, i backup e le registrazioni delle telecamere.

- L'immagine di HotLoop include amd64, arm64 e arm/v7.

HotLoop 4.27.1 arriva sul vostro nodo CODESYS con le sue registrazioni delle telecamere. Si legano allo storage proprio del nodo come gli altri quattro volumi, quindi nulla attende una classe di storage che nessuno ha creato.

0.3.13 è stato installato su un cluster reale accanto a un runtime CODESYS reale sulla rete del nodo. Il provisioner ha creato il dispositivo, il suo allarme e la sua schermata senza alcun passaggio manuale. Le variabili del PLC si leggevano bene, e i due pod e il runtime sono tornati da soli dopo la cancellazione.

Installatelo da hotloop.io/hotloop-codesys/ o dall'EmberCORE App Store.

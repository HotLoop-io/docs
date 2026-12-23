---
title: "Note di rilascio: HotLoop for CODESYS 0.3.12"
description: "Il chart avvolge HotLoop 4.24.7. HotLoop gira sulla rete propria del nodo. OPC UA è sulla 4840 senza nulla da impostare."
sidebar:
  label: "0.3.12"
---

## Cosa è cambiato

- Il chart avvolge HotLoop 4.24.7. Ogni funzione ha un solo nome. Il Service OPC UA è sulla 4840.

- HotLoop gira di default sulla rete propria del nodo. Sente il multicast di un publisher OPC UA PubSub sulle schede del nodo.

- Il server OPC UA ascolta sulla 4850 e il Service pubblica la 4840. Il runtime tiene la sua 4840 sul nodo.

- I canali Gotify e Discord sono attivi, e il pod non aspetta più un secret che nessuno ha creato.

Il tuo runtime tiene la sua 4840 sul nodo. I tuoi client leggono le variabili del PLC tramite il Service di HotLoop sulla 4840. HotLoop sente il multicast del tuo publisher sulle schede proprie del nodo.

La 0.3.12 è stata installata su un vero cluster accanto a un vero runtime CODESYS sulla rete del nodo. Il provisioner ha creato il dispositivo, il suo allarme e la sua schermata senza alcun passo manuale. Un client ha letto le variabili del PLC tramite il Service sulla 4840. Il broker, il backup e lo store and forward sono girati senza riavvii. Il server OPC UA proprio del runtime ha risposto sulla 4840 del nodo per tutto il tempo.

Installalo da hotloop.io/hotloop-codesys/ o dall'EmberCORE App Store. Hai già un broker sulla 1883? Imposta anche `hotloop-edge.broker.port` su una porta libera.

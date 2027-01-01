---
title: "Il profilo: un file configura le schermate"
description: "Dai a HotLoop for CODESYS un file JSON con revisione, dispositivo e variabili, allarmi e una schermata, e costruisce e mantiene la tua configurazione."
sidebar:
  label: "Il profilo"
---

Descrivi il tuo PLC una volta, in un profilo, e HotLoop costruisce il resto. Un profilo è un file JSON in un Secret nel namespace dell'installazione, sotto la chiave `profile.json`. Vive fuori dal chart e dall'immagine del provisioner, quindi entrambi restano generici e pubblici e nessuno nomina le variabili di nessuno. Lo fornisce chi installa l'app. Su EmberNET lo scrive lo Store come `<release>-profile`.

Il provisioner lo rilegge a ogni passaggio, quindi un profilo più recente raggiunge un'installazione in esecuzione senza riavvio.

## Quattro chiavi descrivono l'intera configurazione

| Chiave | Che cosa contiene |
|---|---|
| `revision` | Un numero intero da 1. La schermata e gli allarmi vengono sostituiti solo quando è maggiore della revisione che li ha creati. |
| `device` | `id`, `name`, `options` (le opzioni del connettore, come `browseRoot`, `arrayElements` e `browseMaxNodes`) e `points`, i nomi delle variabili che HotLoop mantiene dal PLC. |
| `alarms` | Definizioni di allarme di HotLoop, ciascuna con un `id`. |
| `dashboard` | Una schermata di HotLoop, con un `id`. Una [schermata Glass](/it/iot/dashboards/) è un elenco di schede. |

Un profilo crea una schermata. Crea un dispositivo da `device`, o più dispositivi da `devices`, descritto di seguito.

## Aggiungi un elenco di dispositivi per listener e più protocolli

Un profilo può contenere `devices` accanto a `device` o al suo posto. Ogni voce è il corpo del `POST /api/devices` di HotLoop (`id`, `name`, `protocol`, `address`, `enabled`, `pollIntervalMs`, `timeoutMs` e `config`, il blocco proprio del protocollo) con i suoi `tags`, i descrittori che HotLoop importa per il dispositivo: `name`, `address`, `dataType` e, facoltativamente, `unit`, `description` e `deviceClass`. Ciò copre un listener OPC UA PubSub (UADP) con i suoi `dataSets` RawData, un client OPC UA e più dispositivi in un solo profilo. A ogni passaggio:

- un dispositivo che HotLoop non ha viene creato, e uno che ha viene lasciato com'è, così la modifica di una persona resta finché la `revision` del profilo non è maggiore di quella che ha creato il dispositivo;
- ogni tag del profilo che manca al dispositivo viene importato, in sola lettura;
- niente di tutto ciò attende il server OPC UA del nodo, quindi un listener si limita ad ascoltare, e un runtime fermo o in riavvio non trattiene nient'altro (il `device` singolo legge ancora il runtime, e un passaggio con esso fermo lo dice e riprova);
- senza `devices` il profilo funziona esattamente come prima, e con entrambi presenti si applicano entrambi.

Per te significa che un listener PubSub, come uno alimentato da [HotLoop Transmitter](/it/transmitter/overview/), torna configurato da solo senza alcun PLC da leggere.

## Un esempio funzionante da copiare

Questo è il profilo dietro le schermate della [panoramica](/it/codesys/overview/), con il programma dimostrativo di HotLoop. `GVL_Demo` è l'elenco delle variabili del programma dimostrativo, e le etichette sono inventate.

```json
{
  "revision": 2,
  "device": {
    "id": "line-2",
    "name": "Line 2 PLC",
    "options": {"browseRoot": "Application.GVL_Demo", "arrayElements": 4, "browseMaxNodes": 500},
    "points": ["GVL_Demo.bRun", "GVL_Demo.rTemp", "GVL_Demo.udiCycles", "GVL_Demo.nEcho", "GVL_Demo.rEcho", "GVL_Demo.rReadOnly"]
  },
  "alarms": [
    {"id": "line-2-mixer-hot", "name": "Mixer temperature high", "tagName": "GVL_Demo.rTemp", "condition": "hi", "limit": 20, "deadband": 0.5, "priority": 2, "message": "{device}/{tag} at {value}, limit {limit}"}
  ],
  "dashboard": {
    "id": "line-2-screen", "name": "Line 2", "description": "The Line 2 screen.", "kind": "cards", "roles": [], "homeFor": [], "screens": [],
    "cards": [
      {"id": "t", "type": "value", "title": "Mixer temperature", "w": 3, "h": 2, "config": {"tag": "line-2/GVL_Demo.rTemp", "decimals": 1}},
      {"id": "tr", "type": "trend", "title": "Mixer temperature, last 15 minutes", "w": 6, "h": 3, "config": {"tags": ["line-2/GVL_Demo.rTemp"], "minutes": 15}},
      {"id": "al", "type": "alarms", "title": "Line 2 alarms", "w": 6, "h": 3, "config": {"outstanding": true, "limit": 8}}
    ]
  }
}
```

Il `tag` di una scheda è l'id del dispositivo, una barra e il nome del punto. I tipi di scheda, le condizioni di allarme e il resto delle chiavi di una schermata sono gli stessi delle [schermate Glass](/it/iot/dashboards/) di HotLoop e dell'[API HTTP](/it/iot/api/).

## Cosa fa il provisioner per te

- **Crea il dispositivo** se non ce n'è uno, e aggiunge ogni variabile di `points` che il PLC ha e il dispositivo no.
- **Mantiene il tuo PLC in sola lettura.** Ogni tag che crea è in sola lettura, e un profilo non ha modo di marcarne uno come scrivibile.
- **Crea gli allarmi e la schermata** quando mancano, e li sostituisce solo quando `revision` è maggiore di quella che li ha creati. Una modifica fatta da una persona alla schermata in HotLoop sopravvive quindi finché non esce un profilo più recente.
- **Continua a controllare.** Controlla ogni cinque minuti, e prima dopo un passaggio che non è finito perché il runtime o HotLoop non rispondevano ancora.

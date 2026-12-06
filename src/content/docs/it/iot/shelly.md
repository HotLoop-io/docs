---
title: "Dispositivi Shelly"
description: "Aggiungi uno Shelly di qualsiasi generazione dal suo indirizzo. Ogni interruttore, luce, tapparella, ingresso, contatore e sensore diventa un tag, senza cloud."
---

Collega uno Shelly e dai a HotLoop il suo indirizzo. Ogni interruttore, luce, tapparella, ingresso, contatore di energia e sensore che ha compare come tag. Non ci sono broker né cloud di mezzo. Azioni un relè a muro e HotLoop lo sa nello stesso istante.

Funzionano tutte le generazioni. I dispositivi Gen2, Gen3 e Gen4 parlano la connessione nativa di HotLoop (una chiamata HTTP e un websocket in tempo reale). I Gen1 originali si leggono dalla loro interfaccia HTTP. Questo include lo Shelly 1, 1PM, 2.5, Plug S, Dimmer e il resto della prima gamma.

## Aggiungerne uno

1. Aggiungi un dispositivo con il protocollo `shelly` e il nome host o l'indirizzo IP dello Shelly.
2. Se hai impostato un accesso, inserisci `{"password":"..."}` nelle opzioni del dispositivo. L'utente è `admin`. Un dispositivo Gen2 o successivo risponde con il proprio accesso digest e un Gen1 con Basic.
3. I tag si aggiungono da soli alla prossima interrogazione. Niente è abilitato alla scrittura finché una persona non lo abilita.

## Che cosa ottenete

| Componente | Tag |
|---|---|
| Interruttore (Gen2+) | `switch:0.output`, `.apower`, `.voltage`, `.current`, `.freq`, `.pf`, `.aenergy.total`, `.temperature.tC` |
| Relè (Gen1) | `relay:0.output`, `.overpower` |
| Contatore di energia | `meter:0.power`, `.total` (Gen1), `pm1:0.apower` ed `em:0.total_act_power` (Gen2+), `emeter:0.power` per un EM o 3EM Gen1 |
| Luce e dimmer | `light:0.output`, `.brightness` |
| Tapparella o copertura | `cover:0.current_pos` (Gen2+), `roller:0.current_pos` (Gen1) |
| Ingresso | `input:0.state`, e `event_cnt` su Gen1 |
| Sensori | `temperature`, `humidity`, `illuminance`, `smoke`, `flood`, livello della batteria |
| Il dispositivo | `sys.uptime`, `wifi.rssi` |

Un campo che il dispositivo non invia non diventa un tag. Così uno Shelly senza contatore di energia non ha tag di potenza.

I contatori di energia di un dispositivo Gen1 (che contano in watt-minuto) sono dati in Wh come tutti gli altri.

## Controllo

Abilita un tag alla scrittura e HotLoop invia il comando tramite Safe writes come ogni altra scrittura. Questo include l'`output` di un interruttore o relè e l'`output` e il `brightness` di una luce. Include anche il `current_pos` di una tapparella e il setpoint di un termostato. Un valore che il dispositivo rifiuterebbe (una luminosità di 140) viene rifiutato prima di partire.

## Nell'istante in cui accade

Uno Shelly Gen2 o successivo tiene aperto un websocket verso HotLoop. Un cambiamento in qualsiasi componente arriva subito al tag. La pressione di un pulsante ("input:0 double push") finisce nel registro delle attività sotto il dispositivo. Finché il websocket è attivo, l'interrogazione regolare non costa nulla allo Shelly. Se il websocket cade, HotLoop legge il dispositivo via HTTP finché non torna. Così un tag non resta mai obsoleto per un motivo che nessuno ha visto.

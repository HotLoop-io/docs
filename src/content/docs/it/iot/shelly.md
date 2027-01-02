---
title: "Dispositivi Shelly"
description: "Aggiungi uno Shelly di qualsiasi generazione dal suo indirizzo. Ogni interruttore, luce, tapparella, ingresso, contatore e sensore diventa un tag, senza cloud."
---

Collega uno Shelly e dai a HotLoop il suo indirizzo. Ogni interruttore, luce, tapparella, ingresso, misuratore di potenza e sensore che ha compare come tag. Non ci sono né broker né cloud in mezzo: aziona un relè alla parete e HotLoop lo vede nello stesso istante.

Funzionano tutte le generazioni. I dispositivi Gen2, Gen3 e Gen4 parlano la connessione nativa di HotLoop, una chiamata HTTP e un websocket dal vivo. I dispositivi Gen1 originali si leggono tramite la loro interfaccia HTTP: comprende gli Shelly 1, 1PM, 2.5, Plug S, Dimmer e il resto della prima gamma.

## Aggiungi uno Shelly in tre passi

1. Aggiungi un dispositivo con il protocollo `shelly` e il nome host o l'indirizzo IP dello Shelly.
2. Se vi hai impostato un login, metti `{"password":"..."}` nelle opzioni del dispositivo. L'utente è `admin`. Un dispositivo Gen2 o successivo risponde con il proprio login digest, e un dispositivo Gen1 con Basic.
3. I tag si aggiungono da soli alla lettura successiva. Nulla è armato per la scrittura finché una persona non lo arma.

## Ogni componente diventa i tag che ti aspetti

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

I contatori di energia di un dispositivo Gen1, che contano in Watt-minuti, sono dati in Wh come tutti gli altri.

## Arma un tag e HotLoop invia il comando tramite Safe writes

Arma un tag per la scrittura e HotLoop invia il comando tramite Safe writes come ogni altra scrittura. Comprende l'`output` di un interruttore o di un relè, e l'`output` e la `brightness` di una luce, oltre al `current_pos` di una tapparella e al target di un termostato. Scrivere un valore che il dispositivo rifiuterebbe, come una luminosità di 140, viene rifiutato prima di partire.

## Un cambiamento raggiunge il tag nel momento in cui avviene

Uno Shelly Gen2 o successivo tiene aperto un websocket verso HotLoop. Un cambiamento in qualsiasi componente arriva subito al tag. La pressione di un pulsante ("input:0 double push") finisce nel registro delle attività sotto il dispositivo. Finché il websocket è attivo, l'interrogazione regolare non costa nulla allo Shelly. Se il websocket cade, HotLoop legge il dispositivo via HTTP finché non torna. Così un tag non resta mai obsoleto per un motivo che nessuno ha visto.

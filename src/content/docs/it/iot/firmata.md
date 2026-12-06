---
title: "I/O Arduino"
description: "Collega un Arduino e i suoi pin diventano tag. Leggi un interruttore, comanda un relè, regola un LED, muovi un servo o leggi l'I2C, via USB o TCP."
---

Un Arduino su un cavo USB entra a far parte dell'impianto. Carica lo sketch StandardFirmata incluso nell'IDE di Arduino. Aggiungi la scheda a HotLoop e i suoi pin sono tag. Leggi un interruttore, comanda un relè, regola un LED, muovi un servo o leggi un sensore sul bus I2C. Sull'host non gira altro che HotLoop.

Funziona con l'Arduino Uno e con ogni altra scheda che esegue un firmware Firmata. Collegati via seriale USB, o tramite un socket TCP per le schede in rete.

## Aggiungere una scheda

1. Carica StandardFirmata sulla scheda (File, Esempi, Firmata, StandardFirmata).
2. Aggiungi un dispositivo con il protocollo `firmata`. L'indirizzo è la porta seriale, come `/dev/ttyACM0` o `serial:/dev/ttyUSB0`. Per una scheda in rete usa `host:port`.
3. Le opzioni, tutte facoltative: `{"baudRate":57600,"samplingMs":19,"bootWaitMs":5000}`. 57600 è la velocità di StandardFirmata. Gli sketch più recenti usano 115200. `bootWaitMs` è il tempo di attesa per una scheda che si riavvia all'apertura della porta.

HotLoop chiede alla scheda che cosa ha. Crea un tag di sola lettura per ogni pin digitale (`D2`, `D3`, ... come li numera la scheda). Ne crea uno anche per ogni ingresso analogico (da `A0` a `A5` su un Uno). I pin 0 e 1 sono la linea seriale e vengono lasciati stare.

## Pin

| Indirizzo | Che cos'è |
|---|---|
| `D13` | un pin digitale: un ingresso finché una persona non lo abilita alla scrittura e scrive, poi un'uscita |
| `D2:in`, `D2:pullup` | un ingresso, con il pull-up attivo quando richiesto |
| `D13:out` | un'uscita fin dall'inizio, che mantiene il valore dopo una riconnessione |
| `D9:pwm` | un'uscita PWM, da 0 al valore massimo del pin (255 su un Uno) |
| `D10:servo` | un servo, da 0 a 180 gradi |
| `A0` | un ingresso analogico, la lettura grezza (da 0 a 1023 su un Uno); la scala del tag la trasforma in volt o gradi |
| `I2C:0x48:0x00:2` | 2 byte dal registro 0 del dispositivo I2C a 0x48, come un unico numero |

Le scritture I2C inviano il registro e il valore con quel numero di byte. Abilita `I2C:0x40:0x01:1` alla scrittura e scrivi 126 per portare il registro 1 a 0x7E. Ometti il registro (`I2C:0x48::2`) per un dispositivo che non ne ha. Un dispositivo che non risponde dà qualità scadente con l'indirizzo nel motivo, mai un numero vecchio.

## Sempre sinceri

Un ingresso digitale riferisce solo quando cambia, quindi un pin tranquillo e una scheda morta si assomigliano. HotLoop chiede alla scheda la versione del protocollo a ogni interrogazione. La scheda risponde sempre, così una scheda sparita risulta assente entro una sola interrogazione. Una scheda che si riavvia da sola viene notata (comunica il firmware senza che glielo si chieda) e HotLoop configura di nuovo tutti i pin.

Ogni scrittura passa da Safe writes come le altre, e un pin che non hai abilitato non viene mai comandato.

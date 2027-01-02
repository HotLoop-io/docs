---
title: "I/O Arduino"
description: "Collega un Arduino e i suoi pin diventano tag. Leggi un interruttore, comanda un relè, regola un LED, muovi un servo o leggi l'I2C, via USB o TCP."
---

Un Arduino su un cavo USB diventa parte dell'impianto. Carica lo sketch StandardFirmata che arriva con l'IDE Arduino e aggiungi la scheda a HotLoop: i suoi pin sono allora tag. Leggi un interruttore, comanda un relè, regola un LED, ruota un servo o leggi un sensore sul bus I2C. Sull'host non gira nulla tranne HotLoop.

Funziona con l'Arduino Uno e con ogni altra scheda che esegue un firmware Firmata. Collegati via seriale USB, o tramite un socket TCP per le schede in rete.

## Aggiungi una scheda in tre passi

1. Carica StandardFirmata sulla scheda (File, Esempi, Firmata, StandardFirmata).
2. Aggiungi un dispositivo con il protocollo `firmata`. L'indirizzo è uno di questi:

* Una porta seriale, come `/dev/ttyACM0` o `serial:/dev/ttyUSB0`.
* `host:port`, per una scheda sulla rete.

3. Tutte le opzioni sono facoltative. Un insieme completo assomiglia a `{"baudRate":57600,"samplingMs":19,"bootWaitMs":5000}`.

`bootWaitMs` è il tempo di attesa per una scheda che si riavvia quando la sua porta viene aperta. StandardFirmata gira a 57600, mentre gli sketch più recenti usano 115200.

HotLoop chiede alla scheda cosa ha e crea un tag di sola lettura per:

* Ogni pin digitale (`D2`, `D3`, ... come li numera la scheda).
* Ogni ingresso analogico (da `A0` ad `A5` su un Uno).

I pin 0 e 1 sono la linea seriale e vengono lasciati stare.

## Gli indirizzi dei pin dicono cosa fa ciascuno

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

## Una scheda morta risulta sparita entro una lettura

Un ingresso digitale riporta solo quando cambia, quindi un pin tranquillo e una scheda morta si assomigliano. HotLoop chiede alla scheda la versione del protocollo a ogni lettura. La scheda risponde sempre, quindi una scheda scomparsa risulta sparita entro una lettura. HotLoop si accorge di una scheda che si riavvia da sola, perché annuncia il suo firmware senza che glielo si chieda. Configura allora di nuovo ogni pin.

Ogni scrittura passa da Safe writes come ogni altra, e un pin che non hai armato non viene mai pilotato.

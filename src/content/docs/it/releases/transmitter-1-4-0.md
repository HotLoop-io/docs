---
title: "Note di rilascio: HotLoop Transmitter 1.4.0"
description: "Vedi quanto impiega ogni task di ogni runtime CODESYS, da un blocco nel programma. Attuale, medio, massimo e jitter, a schermo in EmberCORE."
---

## Novità

- FB_HLTX_TaskInfo legge le statistiche proprie di un task in variabili semplici, i numeri che mostra il monitor dei task di CODESYS.

- Chiama l'istanza `HLTX_Task<name>` e HotLoop for CODESYS la conserva senza cambiare il suo profilo.

- EmberCORE elenca ogni task nei tempi di scansione del suo runtime: ciclo attuale, medio e più lungo, e jitter.

- Un progetto su 1.3.0 si comporta come prima. Il blocco c'è solo quando lo dichiari.

Ora vedi quanto impiega ogni task di ogni runtime CODESYS, senza una sessione di trace. Un blocco mette le statistiche dei task del runtime in variabili semplici, e HotLoop ed EmberCORE le leggono. Un progetto su 1.3.0 invia gli stessi byte di prima.

Installa la nuova `.library`, oppure apri il `.package` con il CODESYS Installer. Cambia la versione della libreria nel Library Manager del tuo progetto in 1.4.0.0 e compila. HotLoop Alarms 1.0.0.0 arriva con essa, invariata.

Scarica la `.library`, la `.compiled-library` o il `.package` di Transmitter. Aggiungi la `.library` o la `.compiled-library` di HotLoop Alarms. Sono entrambi su [hotloop.io/hotloop-transmitter/1.4.0/](https://hotloop.io/hotloop-transmitter/1.4.0/HotLoopTransmitter-1.4.0.library). Controlla i file con `SHA256SUMS` nella stessa cartella. La [pagina di installazione](https://hotloop.io/docs/transmitter/install/) spiega il resto.

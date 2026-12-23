---
title: "Note di rilascio: HotLoop for CODESYS 0.3.15"
description: "I tempi di scansione del tuo runtime CODESYS arrivano in EmberCORE senza cambiare il profilo."
sidebar:
  label: "0.3.15"
---

## Cosa è cambiato

- Il provisioner 0.5.0 conserva ogni variabile HLTX_Task che il PLC ha, accanto a quelle del profilo.

- EmberCORE elenca i task come tempi di scansione di quel runtime: ciclo attuale, medio e più lungo, e jitter.

- Il chart avvolge ancora HotLoop 4.28.0.

Vedi quanto impiega ogni task del tuo runtime CODESYS. Un programma che chiama il blocco FB_HLTX_TaskInfo di HotLoop Transmitter ora mostra i suoi tempi di scansione senza modificare il profilo.

Niente da aggiungere a mano. Il provisioner trova le variabili HLTX_Task che il PLC esporta e le tiene sul dispositivo, ed EmberCORE le mostra. Ha girato contro un vero runtime CODESYS accanto a HotLoop 4.28.0.

Installalo da hotloop.io/hotloop-codesys/ o dall'App Store di EmberCORE.

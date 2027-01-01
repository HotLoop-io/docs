---
title: "Cosa aggiunge Transmitter al task del PLC"
description: "Il costo misurato del publisher su un task ciclico da 20 ms e cosa significa per dimensionarlo sul tuo controllore."
---

Questo è il costo misurato del publisher nella 1.1.0, con i timestamp attivi. Il runtime è CODESYS Control for Linux SL 4.22.0.0 in modalità demo, con un task ciclico da 20 ms vincolato a quattro core. La prova ha due publisher, uno Variant e uno RawData. Ciascuno invia circa 1,1 KB ogni 100 ms, quindi un messaggio parte ogni cinque cicli. Le statistiche sono state azzerate 45 s dopo l'avvio del runtime e lette 240 s più tardi.

| Misura | riferimento (senza publisher) | due publisher, timestamp attivi |
|---|---|---|
| Tempo medio in `PLC_PRG` per ciclo | 103 ns | 9 584 ns |
| Tempo massimo in `PLC_PRG` nella finestra | 1 us | 81 us |
| Cicli sotto i 10 us | 11 997 su 11 997 | 9 580 su 11 976 |
| Cicli da 10 a 50 us | 0 | 2 299 |
| Cicli da 50 a 100 us | 0 | 97 |
| Cicli da 100 us o più | 0 | 0 |
| Messaggi inviati / rifiutati / slot saltati | 0 / 0 / 0 | 2 849 / 0 / 3 |

Cosa dicono i numeri:

* **Un ciclo che invia costa da 10 a 100 us.** Circa 2 400 cicli della finestra hanno inviato (uno su cinque), quindi i cicli di invio sono tutto il costo. Di questi, il 96 percento ha impiegato da 10 a 50 us e il 4 percento da 50 a 100 us, per due messaggi da circa 1,16 KB. I cicli intermedi costano quanto la linea di base.
* **Il costo medio aggiunto è di circa 9,5 us per ciclo da 20 ms**, lo 0,05 percento del task. Il timestamp è una lettura dell'orologio e 17 byte in più per messaggio, e questa prova non mostra alcun costo per esso.
* **Nessun invio è stato rifiutato.** Tre slot di pubblicazione sono stati saltati, quindi il task è andato in ritardo tre volte. Il blocco non aspetta mai la rete, anche se un invio può essere lento quando il kernel è occupato. Leggi il valore più lungo come il limite della misura e, se il task principale è tirato, metti il publisher in un task a bassa priorità tutto suo.

Il tuo controllore stabilisce il proprio costo. Questi numeri vengono da un container su un host generico. Una piccola CPU ARM può essere da dieci a cento volte più lenta, e il costo cresce con la dimensione della lista di campi. Misuralo sul target con `udiLastCallUs`, `udiMaxCallUs`, `udiMaxEncodeUs` e `udiMaxSendUs` del blocco, che sono lì apposta.

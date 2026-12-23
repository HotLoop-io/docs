---
title: "Note di rilascio: HotLoop for CODESYS 0.3.11"
description: "Il server OPC UA, lo store and forward, il broker MQTT e il backup sono attivi."
sidebar:
  label: "0.3.11"
---

## Cosa è cambiato

- Il server OPC UA è attivo. Un SCADA, un HMI o uno storico legge i tag di HotLoop, e la dashboard EmberNet legge la salute della box. L'accesso è obbligatorio, senza sessione anonima.

- Lo store and forward è attivo. Dagli un host Sparkplug e ogni lettura viene tenuta su disco mentre l'host è assente. Viene inviata in ordine quando l'host torna.

- Il broker MQTT è attivo, pronto per gli accessi che crei in HotLoop.

- Il backup è attivo: uno snapshot ogni 24 ore sul volume proprio del chart, con gli ultimi 7 conservati.

- Installalo da hotloop.io/hotloop-codesys/ o dall'EmberCORE App Store. Un aggiornamento dalla 0.3.10 mantiene il tuo database.

Condividi ciò che legge HotLoop con il tuo SCADA, il tuo host Sparkplug e un backup giornaliero. Non c'è nulla da impostare. La 0.3.11 attiva le quattro parti che un impianto usa. Ognuna funziona appena installi il chart.

È stata installata su un vero cluster accanto a un vero runtime CODESYS. Ogni pod è salito pronto. Un client ha effettuato l'accesso al server OPC UA e ha letto i tag. Il broker ha rifiutato un client senza accesso e ha lasciato pubblicare e ricevere uno con accesso. È stato scritto un backup, e lo store and forward ha tenuto la sua coda su disco mentre il suo host era assente. Un aggiornamento dalla 0.3.10 ha mantenuto il database e ha avviato tutte e quattro.

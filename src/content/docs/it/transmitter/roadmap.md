---
title: "Roadmap di Transmitter"
description: "Cosa offre oggi HotLoop Transmitter, rilascio dopo rilascio, dal primo blocco publisher ai frame delta, e cosa arriva dopo."
---

Ogni rilascio di HotLoop Transmitter amplia ciò che il tuo PLC può pubblicare. Ecco cosa offre oggi, dal più recente, e cosa arriva dopo.

## 1.3.0: timestamp al millisecondo, WSTRING, stato per campo e frame delta

* Marche temporali al millisecondo, dall'ora ad alta risoluzione dell'orologio. `bHighResTimestamp` torna ai secondi interi.
* Campi WSTRING, inviati come UTF-8 in Variant e RawData (`AddWString`).
* Uno stato per campo, così un valore Bad viene inviato come Bad (`SetStatus`).
* Più DataSetMessage in un NetworkMessage, con l’array Sizes, così un datagramma può portare più di un writer (`AddDataSet`).
* Data Delta Frame e messaggi KeepAlive, per ridurre i byte di un dataset quasi stabile. Si attiva con l’impostazione `bDeltaFrames`.

## 1.2.0: HotLoop Alarms legge gli allarmi propri del tuo PLC

* HotLoop Alarms (`alarms/`), una libreria che legge gli allarmi attivi, in attesa e riconosciuti del gestore allarmi di CODESYS in variabili semplici ed esegue il riconoscimento che HotLoop scrive di ritorno. È stata eseguita sul vero runtime 4.22.0.0 e l'elenco allarmi di HotLoop l'ha letta.

## 1.1.0: timestamp dall'orologio del PLC e pacchetto per CODESYS Installer

* Timestamp di DataSetMessage e NetworkMessage dall'orologio real-time del PLC, attivi per impostazione predefinita. `bTimestamp` li disattiva.
* La libreria come `.package` CODESYS, installata con il CODESYS Installer.

## 1.0.0: un blocco publisher, UADP su UDP, Variant e RawData

* Un blocco publisher, `FB_HLTX_Publisher`: un NetworkMessage per intervallo di pubblicazione, un DataSetMessage, un Data Key Frame, UADP su UDP, da Structured Text su SysSocket.
* Codifiche dei campi Variant e RawData.
* Campi BOOL, SINT, USINT, INT, UINT, DINT, UDINT, LINT, ULINT, REAL, LREAL, STRING e TIME, e array di tutti tranne STRING, in entrambe le codifiche.
* Destinazioni unicast e multicast, publisher id, writer group id, dataset writer id, intervallo di pubblicazione, versione del gruppo e versione della configurazione, tutti impostati come ingressi del blocco.
* Un invio non bloccante, un costo limitato per chiamata, contatori di inviati, rifiutati e saltati, e uno stato di errore che non manda mai in errore l'applicazione.

## Prossimamente: arm64, più runtime, CPU big endian e multicast in tutto lo stabilimento

- **Il runtime CODESYS ARM64.** Transmitter girerà come app su un runtime CODESYS Control for Linux ARM64, scaricata dall'IDE su un dispositivo arm64.
- **Più runtime e CPU CODESYS.** Il publisher girerà su più runtime e famiglie di processori CODESYS, accanto al runtime Control for Linux SL 4.22.0.0 su cui gira oggi.
- **CPU big-endian.** Transmitter pubblicherà valori corretti da processori big-endian.
- **Multicast su una rete d'impianto.** Il publisher invierà a un gruppo multicast letto da ricevitori su altri host e altri segmenti.
- **Il nodo di un cliente.** Transmitter girerà sul nodo PLC di un cliente, pubblicando i valori di quell'impianto verso HotLoop.

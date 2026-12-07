---
title: "Roadmap di HotLoop"
description: "Ciò che HotLoop core offre oggi e ciò che farà dopo: driver, schermate Glass, Edge, gestione della flotta e OPC UA PubSub."
---

HotLoop core è IoT, Edge, Gateway ed Edge Relay: un solo codice, una sola versione, un solo rilascio per tutti e quattro. Tutto ciò che è sotto Già disponibile è nella confezione oggi. Prossimamente indica che cosa farà ogni voce quando arriverà.

Le altre linee hanno le proprie roadmap: <a href="/it/flow/roadmap/">Flow</a>, <a href="/it/cascade/roadmap/">Cascade</a>, <a href="/it/codesys/roadmap/">HotLoop for CODESYS</a> e <a href="/it/transmitter/roadmap/">Transmitter</a>. La <a href="/it/products/">gamma</a> li mette tutti e otto uno accanto all'altro.

## Già disponibile

- **Diciannove driver nativi in un solo programma.** OPC UA, Modbus TCP/RTU, MQTT e Sparkplug B, EtherNet/IP, S7comm, MTConnect, HTTP e REST, UniFi Network, SNMP, BACnet/IP, CODESYS, OPC UA PubSub, Shelly, Firmata, ONVIF, UniFi Protect, UniFi Access, i protocolli di testo e seriali e Box health. Nessun plugin da installare e nessun pacchetto di driver da comprare.
- **Un albero dell'impianto con un'entità per ogni tag.** Un unico albero ISA-95, id che non cambiano mai, e motori, valvole e anelli PID costruiti dai tag che sono davvero, così regole, schermate e agenti si leggono come l'impianto.
- **Helper, script, ricette di setpoint, blueprint di regole e registro delle attività.** Regole compilate al salvataggio, sequenze con nome, un cambio di prodotto applicato come un unico passo controllato e riletto, una cronologia di tutto ciò che è successo e il sole calcolato sulla scatola.
- **Schermate Glass per pannello, parete e telefono.** Schermate per ruolo, simboli di processo uniti da tubazioni, la vista ad alte prestazioni, accesso con PIN o badge sui pannelli condivisi, schermate CODESYS importate come schermate Glass e file di schermata che passano da un'installazione all'altra.
- **Integrazioni guidate e discovery.** Dispositivi ESPHome, Zigbee2MQTT, Tasmota e Shelly su MQTT, e dispositivi che si annunciano via mDNS, SSDP e DHCP. Tutto arriva in sola lettura finché non lo armate.
- **Energia, meteo e avvisi di allarme.** Contatori letti come energia con tariffe e costi di picco, una stazione sul tetto come un'unica entità e allarmi ISA-18.2 che avvisano un telefono.
- **UniFi, lettura e comandi.** Network, Protect, Access e alimentazione. Client identificati dal MAC, una sorveglianza OT che allarma su ogni novità, cicli di alimentazione delle porte con tempo di pausa e uplink protetti, e un blueprint di autoriparazione che riavvia una volta la porta di un dispositivo muto e poi allarma.
- **Destinazioni dello storico.** Lo storico scritto nel vostro database o inviato come flusso di eventi Kafka.
- **OPC UA PubSub.** Sottoscrivere e pubblicare in UADP, con messaggi firmati e cifrati, anche attraverso un router multicast.
- **Interoperabilità con Ignition.** OPC UA letto in entrambe le direzioni con Ignition 8.3.9 su un canale protetto.
- **Edge.** Un server OPC UA per lo SCADA che avete già e la pubblicazione Sparkplug con store-and-forward che tiene in marcia l'impianto a collegamento caduto.
- **Edge Relay e gestione della flotta.** Un piccolo inoltratore senza database né schermo, e un Gateway che tiene traccia e comanda ogni relay registrato.
- **Accesso per gli agenti.** Più di 170 strumenti perché un agente legga l'impianto e tocchi solo ciò che avete armato, tramite Safe writes.
- **Safe updates e Safe writes.** Le scatole seguono `:stable` e tornano indietro da sole quando un aggiornamento non parte, e ogni scrittura passa da un solo punto con una traccia di audit.

## Prossimamente

- **Chiavi a rotazione per OPC UA PubSub.** Un Security Key Service, perché le chiavi PubSub firmate e cifrate ruotino invece di restare statiche.
- **PubSub con Siemens e Beckhoff.** Campi array e struttura in ciò che HotLoop pubblica, richieste di discovery inviate e ricevute, e prove con publisher Siemens e Beckhoff.
- **Interruttori nella schermata delle impostazioni.** Accendete o spegnete il server OPC UA, lo store-and-forward, il broker MQTT e i backup da Impostazioni, vedete se ciascuno è in funzione e conservate la scelta a ogni riavvio e aggiornamento, in tutte e 14 le lingue.
- **OPC UA con più server.** KEPServerEX, WinCC, Siemens e Beckhoff, con ogni prova pubblicata.
- **Report dove li leggete.** Consegna tramite provider di posta reali, in Excel e Google Sheets, e nel browser di un telefono.

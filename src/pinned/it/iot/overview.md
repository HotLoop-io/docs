---
title: "HotLoop IoT: automazione su un solo box"
description: "Fai girare entità, automazioni, schermate Glass, allarmi, scoperta MQTT e driver nativi su un solo box, con SQLite o Postgres."
sidebar:
  label: "Panoramica"
---

:::note[IoT è disponibile, dalla versione 4.18.10]
L'immagine è `ghcr.io/hotloop-io/hotloop-iot:{{hotloop}}`. È costruita per amd64, arm64 e arm/v7, circa 63 MB su amd64 e 58 MB su un box economico. Il chart è `hotloop-iot`, a `https://hotloop.io/hotloop`. Entrambi si scaricano senza login. Le unità Quadlet sono nella directory `iot/` di [Podman Quadlet](/it/install/quadlet/). [Installalo](/it/iot/install/). Le pagine di questa sezione dicono contro cosa è stata eseguita ogni funzione. Quando una pagina segue `main` e non il rilascio, lo dice.
:::

Vuoi che ogni lettura sia conservata, ogni allarme sollevato e nulla mosso per sbaglio, su un piccolo box. IoT è la base su cui sono costruiti Edge e il Gateway. Porta le entità, le regole, gli allarmi e l'unico gate di scrittura che nulla aggira. È l'immagine più piccola dei tre prodotti completi. Scegli IoT per una scheda ARM economica, un NUC in uno sgabuzzino, prese e sensori smart, o un solo PLC.

[Edge](/it/edge/overview/) è IoT più lo strato macchina, e il [Gateway](/it/gateway/overview/) è Edge più lo strato sito. Un prodotto più grande non toglie mai nulla a IoT, quindi tutto ciò che è in queste pagine è in entrambi.

## Tutto ciò che ottieni in IoT

- **Entità e albero dell'impianto.** Ogni tag ottiene un'entità con un id che non cambia mai, appesa a un unico albero ISA-95. [Entità](/it/iot/entities/), [l'albero dell'impianto](/it/iot/equipment/).
- **Automazioni, blueprint di regole, script e ricette di setpoint.** Regole compilate al salvataggio, sequenze con nome e insiemi di setpoint che passano dalla porta di scrittura. [Automazioni](/it/iot/automations/), [blueprint di regole](/it/iot/blueprints/), [script](/it/iot/scripts/), [ricette di setpoint](/it/iot/recipes/).
- **Helper, registro e sole.** I valori che appartengono alle vostre persone, un'unica cronologia di tutto ciò che è successo e l'alba calcolata sulla scatola. [Helper](/it/iot/helpers/), [registro](/it/iot/logbook/), [il sole](/it/iot/sun/).
- **Glass, notifiche e accesso degli agenti.** Le schermate Glass si costruiscono per ruolo e gli allarmi chiamano un telefono. Un agente legge l'impianto e tocca solo ciò che hai armato. [HotLoop Glass](/it/iot/dashboards/), [notifiche](/it/iot/notifications/), [accesso degli agenti](/it/iot/mcp/).
- **Ogni driver nativo (compreso un runtime CODESYS per nome di simbolo e OPC UA PubSub su UADP), MQTT con discovery e un broker incorporato.** [Driver nativi](/it/iot/protocols/), [il broker](/it/iot/broker/), [discovery MQTT](/it/iot/mqtt-discovery/), [discovery di rete](/it/iot/network-discovery/).
- **Dispositivi che si collegano direttamente, e importazioni da ciò che usi oggi.** Dispositivi seriali e di testo, schede Arduino, telecamere ONVIF e dispositivi Shelly diventano tag senza cloud in mezzo. Un backup di Home Assistant e un progetto Ignition Perspective arrivano come regole, script e schermate Glass. Gli allarmi propri di un PLC CODESYS finiscono nell'elenco allarmi. [Dispositivi seriali e di testo](/it/iot/serial-protocols/), [Arduino](/it/iot/firmata/), [telecamere ONVIF](/it/iot/onvif/), [Shelly](/it/iot/shelly/), [il pacchetto casa](/it/iot/home-pack/), [importazione Home Assistant](/it/iot/home-assistant-import/), [importazione Perspective](/it/iot/perspective-import/), [allarmi CODESYS](/it/iot/codesys-alarms/).
- **UniFi, in sola lettura finché non armi un comando,** e **uno storico scritto nel tuo database o su un broker Kafka.** UniFi legge la rete. I pochi punti che sono comandi (un LED di localizzazione, un riavvio, un ciclo di alimentazione PoE, una rete wireless accesa o spenta, il blocco di un client) non fanno nulla finché qualcuno non rende scrivibile quel tag. [UniFi](/it/iot/unifi/), [destinazioni dello storico](/it/iot/historian-targets/).
- **Meteo, energia, schermate che viaggiano e tredici lingue in più.** Una stazione sul tetto è una sola entità. Un contatore è un tag letto come energia consumata, conservata in intervalli da 15 minuti con una tariffa e una quota di potenza. Una schermata Glass si esporta in un file e si importa in un'altra installazione. Una visualizzazione CODESYS si importa come schermata. L'interfaccia web parla inglese e altre tredici lingue. [Energia](/it/iot/energy/), [meteo](/it/iot/weather/), [file di schermata](/it/iot/screen-file/), [importazione schermate CODESYS](/it/iot/codesys-screen-import/), [lingue](/it/iot/languages/).
- **Utenti, backup e migrazioni che aggiungono soltanto.** [Autenticazione](/it/iot/authentication/), [backup](/it/iot/backup/), [migrazioni](/it/iot/migrations/) e [l'API HTTP](/it/iot/api/).

[La porta di scrittura](/it/gateway/write-gate/) è la pagina da leggere prima che un impianto vero veda qualsiasi cosa di tutto questo. Vale per ogni prodotto.

## IoT resta piccolo: gli strati macchina e sito vivono in Edge e nel Gateway

Edge e il Gateway portano il server OPC UA e la pubblicazione Sparkplug con store-and-forward. Portano anche la flotta, il multi-sito e i report pianificati. Nulla di tutto questo è disattivato in IoT, perché nulla è nel binario: nessuna variabile d'ambiente e nessuna giornata storta possono attivarlo. L'API mantiene comunque ogni route, e una route per qualcosa che IoT non ha risponde `404` e nomina il prodotto che ce l'ha.

## Scegli SQLite o PostgreSQL per il tuo box

IoT gira su SQLite o PostgreSQL. Il chart e le unità Quadlet usano PostgreSQL 17 per impostazione predefinita, con 30 giorni di storico conservati. `HOTLOOP_DB_TYPE=sqlite` mette tutto su un file, senza alcun container di database. Nel chart è `database.type`, e chiedere `timescaledb` al chart IoT fa fallire l'installazione. Passare a un altro database è un backup e un ripristino. [La gamma](/it/products/) ha la tabella, e [Backup](/it/iot/backup/) il ripristino.

## Installalo con Helm o Podman Quadlet

I due modi sono gli stessi del resto della gamma. [La pagina di installazione di IoT](/it/iot/install/) ha i comandi per entrambi. I box seguono `:stable` e si aggiornano da soli, e [quella pagina](/it/install/auto-update/) dice cosa succede quando un aggiornamento non parte.

[Richiedi una demo gratuita](https://hotloop.io/free-demo/) e leggi il tuo primo dispositivo nella stessa ora.

Lo usate in uno stabilimento? [Usare HotLoop in un'azienda](/it/business/) spiega la licenza e come contattarci.

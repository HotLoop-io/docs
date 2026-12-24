---
title: "Gateway PLC, historian PLC e historian MQTT"
description: "Historian PLC e historian MQTT in un solo box, con gestione allarmi ISA-18.2 e un gateway PLC. Diciannove driver nativi. Uso gratuito."
sidebar:
  label: "Panoramica"
---

:::note[{{hotloop}} è disponibile]
Quattro prodotti da un solo tag: [IoT](/it/iot/overview/), [Edge](/it/edge/overview/), il Gateway e l'[Relay](/it/relay/overview/), ciascuno con la propria immagine e il proprio chart. Tutti e quattro sono compilati per amd64 e arm64 in {{hotloop}}, e i tre piccoli anche per arm/v7. Il Gateway mantiene `ghcr.io/hotloop-io/hotloop:{{hotloop}}` e il chart `hotloop` da `https://hotloop.io/hotloop`, e si scaricano entrambi senza accedere. [Installalo](/it/gateway/install/). Sei alla 4.18.11? È un `helm upgrade`, e dopo gli agenti possono scrivere, quindi leggi i due cambiamenti. Sei alla 4.17.0? È un normale `helm upgrade`, ma non con `--reuse-values`, e un paio di valori predefiniti sono cambiati. Sei alla 4.16.0 o alla 4.3.1? Passa prima dalla 4.17.0. In ogni caso, [leggi prima la guida all'aggiornamento](/it/gateway/upgrading/). Meglio scoprirlo qui che da un rollout bloccato.
:::

HotLoop Gateway legge il tuo stabilimento. Interroga PLC e server nel loro protocollo, conserva ogni lettura e la sua qualità in uno storico, genera allarmi ISA-18.2 che possono avvisare un telefono, esegue automazioni su tutto e consegna l'intero stabilimento agli agenti tramite MCP. Un sito esegue un solo chart, il Gateway con il suo database, invece di uno storico, un server di allarmi, un motore di regole e un mucchio di colla, ognuno che si guasta con i suoi tempi.

Può anche comandare quelle apparecchiature, quindi ogni valore diretto a un dispositivo passa da [un solo punto di scrittura](/it/gateway/write-gate/). Le scritture sono disattivate alla consegna, ogni tag è di sola lettura finché qualcuno non lo arma, un valore fuori intervallo viene rifiutato invece di essere limitato, e ogni tentativo viene registrato prima di toccare il cavo, rifiuti compresi.

È scritto in Go, da zero: un solo binario statico su una base distroless, senza sidecar né interprete, eseguito da un utente non root con tutte le capability rimosse su un filesystem root di sola lettura.

## Historian PLC e software historian industriale, accanto alla macchina

Lo storico va accanto al PLC. Il software historian industriale dentro Gateway memorizza ogni lettura. Nessuna chiave di licenza, nessun server a parte. È software historian PLC che mantiene la qualità di ogni valore. [Provi HotLoop gratis](/it/iot/install/).

## Historian MQTT e gestione allarmi ISA-18.2 nello stesso box

L'historian MQTT memorizza ogni topic. La gestione allarmi ISA-18.2 tiene ogni evento nel registro, così la gestione degli allarmi smette di vivere in un foglio di calcolo. Il software di gestione allarmi industriali che conserva il registro fa parte dello stesso box. [Scarichi HotLoop](/it/iot/install/) e inizi a registrare.

## Da dove iniziare

Le basi, in {{hotloop}} e in ogni versione fino alla 4.16.0:

- [Installazione](/it/gateway/install/) è Helm dal chart pubblicato o Podman Quadlet su un box, la chiave da salvare e i pochi valori da impostare prima che uno stabilimento vero lo veda.
- [Aggiornamento](/it/gateway/upgrading/) è la procedura che conserva i dati, dalla 4.17.0, dalla 4.16.0 o dalla 4.3.1, e ogni modifica all'API su cui inciampa uno script.
- [Il punto di scrittura](/it/gateway/write-gate/) elenca tutti i controlli tra una richiesta e una macchina, nell'ordine in cui il codice li esegue, e che cosa risponde ogni rifiuto.
- [Driver nativi](/it/iot/protocols/) elenca tutti e diciannove, e gli altri otto protocolli che arrivano tramite la modalità gateway.
- [Automazioni](/it/iot/automations/) tratta trigger, condizioni e azioni, e perché una regola viene compilata al salvataggio e non quando scatta alle 3 di notte.
- [Accesso per gli agenti](/it/iot/mcp/) è il Gateway come server e client MCP, e come un solo Gateway legge tutti i siti.

Novità della 4.19.4 rispetto alla 4.18.11: gli agenti scrivono attraverso lo stesso punto di scrittura della schermata (MCP è attivo in ogni prodotto e l'endpoint ha sempre un token), un valore scritto in un tag scalato arriva nel registro come volevi, un runtime CODESYS si legge con i nomi della sua Symbol Configuration, un flusso di eventi Kafka entra tra le destinazioni dello storico, OPC UA PubSub su UADP si sottoscrive e pubblica, e `hostNetwork` è un'impostazione del chart. La 4.19.5 è la sua build multi-architettura, e la 4.19.8 aggiunge una correzione al Registro e selettori di tag che cercano in tutto lo stabilimento. [Le note di rilascio](/it/releases/hotloop-4-19-4/) dicono che cosa ottieni da ciascuna e che cosa costa.

Novità della 4.18.11 rispetto alla 4.18.10: il database è PostgreSQL 17 con un aggiornamento che si esegue da solo, SNMP e BACnet/IP tramite un unico flusso di integrazioni, accesso kiosk con blocco, escalation degli allarmi e un'interfaccia che si installa sul telefono. [Le note di rilascio](/it/releases/hotloop-4-18-11/) dicono che cosa ottieni da ciascuna e che cosa costa.

Novità della 4.18.10 rispetto alla 4.17.0: la gamma di quattro prodotti, la scelta del database, MQTT e il rilevamento di rete, le destinazioni dello storico e box che si aggiornano da soli. [Le note di rilascio](/it/releases/hotloop-4-18-10/) dicono che cosa ottieni da ciascuna.

Novità della 4.17.0 rispetto alla 4.16.0:

- [Ricette](/it/iot/recipes/), [Script](/it/iot/scripts/), [Blueprint](/it/iot/blueprints/), [Helper](/it/iot/helpers/), [Registro delle attività](/it/iot/logbook/) e [UniFi Network](/it/iot/unifi/). [Le note di rilascio](/it/releases/hotloop-4-17-0/) dicono che cosa ottieni da ciascuno.

## Che cosa fa con i dati

**Storico.** TimescaleDB per impostazione predefinita (su PostgreSQL 17 dalla 4.18.11), e funzionano anche PostgreSQL semplice o un file SQLite, perché [il database è un'impostazione](/it/releases/hotloop-4-18-10/). La tabella dello storico è una hypertable quando l'estensione c'è e partizionata nativamente per intervalli quando manca, quindi un PostgreSQL semplice funziona invece di fallire. Imposta una banda morta per tag. Senza, un sensore che oscilla sull'ultimo bit scrive una riga a ogni scansione per sempre, e mille tag letti ogni secondo fanno circa 86 milioni di righe al giorno.

**Allarmi.** ISA-18.2, compreso lo stato che la maggior parte dei sistemi fatti in casa trascura: `rtn-unack`, un allarme rientrato da solo prima che qualcuno lo vedesse. Riconosciuto e rientrato sono assi separati, quindi lo scatto momentaneo delle 03:00 è ancora in elenco quando entra il turno del mattino, invece di sparire senza che nessuno se ne accorga. Bande morte asimmetriche e ritardi di attivazione e disattivazione impediscono a un valore al limite di far sfarfallare l'elenco fino a renderlo rumore che nessuno legge. La sospensione arriva al massimo a 24 ore, perché una sospensione senza fine è una soppressione che nessuno ha messo per iscritto.

**Qualità.** Ogni lettura porta buona, incerta o cattiva, e cattiva significa che il valore non è noto. Non significa mai zero. Gli allarmi mantengono il loro stato su una lettura cattiva invece di valutarla, così uno strumento morto si vede come uno strumento morto e non come un'anomalia di processo. Trend e report aggregano solo letture buone, contano ciò che hanno escluso e non danno alcun valore a un periodo senza letture buone. Zero è una lettura (una valvola chiusa, una portata nulla), e qui nessuno l'ha tolta.

**Entità.** La pompa di alimentazione, non il registro 40001. Ogni tag riceve gratis un'entità, un motore, una valvola o un anello PID è una sola entità costruita con i tag che davvero la compongono, e tutto è appeso a un unico albero dell'impianto ISA-95. Regole, schermate e agenti si leggono come lo stabilimento e non come una mappa di registri. Un motore è in marcia quando lo dice il suo contatto di marcia, mai perché gli abbiamo detto di partire.

**Notifiche.** ntfy, Gotify, Discord, webhook ed e-mail. Premi Riconosci sul telefono e l'allarme è riconosciuto nel Gateway, con un link firmato, che scade e funziona una sola volta. Il bot Discord è stato provato contro un sostituto che applica il protocollo documentato di Discord.

## Le schermate

**Bacheca** è quella che si lascia su una parete. I tag fissati sono indicatori con i limiti di allarme disegnati dove cadono davvero sull'arco, e l'ultimo minuto di storico sotto. La disposizione è salvata con lo stabilimento, non in un browser, quindi il PC a pannello in reparto e il portatile in ufficio mostrano la stessa bacheca.

**Entità** è lo stabilimento come ne parlano le persone, ogni cosa sotto il suo posto nell'albero. La qualità viene disegnata prima del valore: una lettura cattiva mostra l'ultimo valore buono in grigio e tratteggiato, e nulla di cui non ci si possa fidare sembra mai affidabile. Un operatore che si fida di un numero vecchio è così che un serbatoio trabocca. **Stabilimento** è l'editor dell'albero.

**Panoramica, Dispositivi, Tag, Trend, Allarmi, Automazioni e Protocolli** sono le schermate di lavoro. La 4.17.0 ne aggiunge quattro: **Registro** è la linea del tempo, **Script** esegue sequenze con nome con un modulo per i loro campi, **Ricette di setpoint** applica un insieme di setpoint e mostra esattamente che cosa è partito (un valore che non è stato riletto appare in ambra, mai in verde), e **Blueprint di regole** trasforma una regola con spazi vuoti in una regola vera, con **Controlla prima** che mostra che cosa farebbe prima che esista. Dalla 4.18.10, **Dispositivi** elenca anche ciò che ha trovato il rilevamento, in sola lettura finché un amministratore non lo accetta. **Siti** legge su più stabilimenti, e un sito che non risponde è mostrato come irraggiungibile, con il motivo, e lasciato fuori dal riepilogo. Contare come zero allarmi uno stabilimento irraggiungibile è come una sede centrale decide che va tutto bene nella peggiore notte dell'anno.

**Impostazioni** è ciò con cui il Gateway gira davvero: ogni impostazione, il suo valore effettivo e se viene dal database, da una variabile d'ambiente o dal valore predefinito. Quando fa qualcosa di inatteso, è qui che scopri perché. Gli interruttori di sicurezza lì sono di sola lettura perché il controllo principale su cui questo processo può comandare le apparecchiature non deve stare dietro alla stessa sessione del browser che emette le scritture.

## Dove si colloca nella gamma

HotLoop è un'unica base di codice distribuita come quattro prodotti, tutti rilasciati insieme da un solo tag: IoT, Edge, il Gateway e il Relay. Il Gateway è il vertice: tutto ciò che c'è in IoT ed Edge, più gestione della flotta, riepiloghi multisito e report pianificati. Le funzioni dividono i prodotti. I protocolli mai: ogni prodotto parla tutti i protocolli che abbiamo, così nessuno deve salire di livello per leggere il PLC del proprio banco. [La gamma](/it/products/) spiega che cosa porta ciascuno.

Tutti e quattro sono installabili oggi, tutti in {{hotloop}}. Il relay ha la sua immagine e il suo chart, circa 20 MB contro i 69 del Gateway, senza database né interfaccia. La gestione della flotta del Gateway tiene traccia e comanda ogni relay registrato tramite API e MCP (`/api/fleet`). Non c'è una schermata Flotta nell'interfaccia del Gateway.

La usate in uno stabilimento? [Usare HotLoop in azienda](/it/business/) spiega le licenze e come contattarci.

## Che cosa è cambiato, versione per versione

Ogni versione ha le sue note, e nelle note sta il dettaglio, così è in un posto solo e non in due.

- [4.25.0](/it/releases/hotloop-4-25-0/): un progetto Ignition Perspective arriva come Glass che governa la linea, i livelli di sicurezza decidono chi può fare quale scrittura su un'apparecchiatura, il server OPC UA accetta scritture tramite Safe writes, un backup si ripristina su un Gateway in funzione e le chiavi OPC UA PubSub ruotano da sole. Questa versione è solo per amd64, e 4.25.1 è il piccolo passo che compila le immagini arm.
- [4.24.6](/it/releases/hotloop-4-24-6/): ogni funzione ha un solo nome nel menu, nelle schermate e nel testo di aiuto, nelle quattordici lingue. Questa versione è solo per amd64, e 4.24.7 è il piccolo passo che compila le immagini arm.
- [4.24.0](/it/releases/hotloop-4-24-0/): le schermate sono P&ID, con serbatoi, pompe e valvole unite da tubazioni che tracciano da sole il percorso ad angoli retti, trasportano un fluido e si ritracciano quando un simbolo si sposta; gli allarmi propri di un PLC CODESYS compaiono nell'elenco allarmi e un riconoscimento torna al PLC; l'esecuzione di uno script termina sempre, e il volume dati di una macchina si legge sempre. Questa build è solo amd64, e la versione successiva è il piccolo ritocco che costruisce le immagini arm.
- [4.23.6](/it/releases/hotloop-4-23-6/): UniFi Protect, Access e le prese delle PDU, un dispositivo Shelly, la sicurezza e i metadati di OPC UA PubSub, un dispositivo Modbus silenzioso che legge male ogni punto, e le funzioni finite attive dal primo avvio, con i canali di allarme e il publisher edge in attesa di una destinazione in Impostazioni. Porta anche le modifiche di 4.23.4 e 4.23.5, perché nessuna delle due è stata pubblicata. Questa build è solo amd64, e la versione successiva è il piccolo ritocco che costruisce le immagini arm.
- [4.23.3](/it/releases/hotloop-4-23-3/): qualsiasi simbolo di qualsiasi schermata può essere mostrato e colorato da una regola su un tag, e una schermata WebVisu mantiene i suoi nascondimenti e i suoi colori di allarme quando arriva. Questa build è solo amd64.
- [4.23.2](/it/releases/hotloop-4-23-2/): una visualizzazione CODESYS si importa come schermata, la macchina riferisce la propria salute alla dashboard EmberNet dietro un accesso che può leggere e nient'altro, e un contatore di energia può avere una tariffa sulla potenza impegnata. Questa build è solo amd64, e la versione successiva è il piccolo ritocco che costruisce le immagini arm.
- [4.23.1](/it/releases/hotloop-4-23-1/): stazioni meteo e contatori di energia, l'interfaccia web in altre tredici lingue, dashboard che si esportano in un file e si importano in un'altra installazione, e i primi comandi verso una console UniFi. La 4.23.0 è stata taggata e mai pubblicata, quindi questa versione porta ciò che elencano le sue note. Questa build è solo amd64.
- [4.22.1](/it/releases/hotloop-4-22-1/): la build multi-architettura della 4.22.0, senza modifiche al prodotto.
- [4.22.0](/it/releases/hotloop-4-22-0/): una pagina pannello riempie lo schermo da bordo a bordo a qualsiasi dimensione, la schermata Allarmi importa un file Export Alarms di CODESYS, e i dispositivi OPC UA PubSub sullo stesso indirizzo e porta condividono un socket. Questa build è solo amd64, e la 4.22.1 è il piccolo incremento che costruisce le immagini arm.
- [4.21.1](/it/releases/hotloop-4-21-1/): la build multi-architettura della 4.21.0, senza modifiche al prodotto.
- [4.21.0](/it/releases/hotloop-4-21-0/): un client può accedere al server OPC UA con un certificato X.509 che un amministratore ha associato a un utente (disattivato finché non imposti `HOTLOOP_OPCUA_SERVER_ALLOW_X509=true`), entrano le password OPC UA di 65-72 byte, e le policy di sicurezza obsolete `Basic128Rsa15` e `Basic256` sono disattivate per impostazione predefinita, anche negli aggiornamenti (`HOTLOOP_OPCUA_SERVER_ALLOW_DEPRECATED_POLICIES=true` le riporta per un client datato). L'importazione degli allarmi CODESYS legge un allarme Outside range come un lo e un hi. Una migrazione, 0027, che aggiunge soltanto una tabella.
- [4.20.2](/it/releases/hotloop-4-20-2/): un dispositivo EtherNet/IP con due o più tag in un batch non manda più in panico il suo polling, e `version` stampa la versione senza configurazione. La prima versione del core sotto la EmberNet Source License 1.0.
- [4.20.1](/it/releases/hotloop-4-20-1/): la build multi-architettura della 4.20.0, senza modifiche al prodotto.
- [4.20.0](/it/releases/hotloop-4-20-0/): la nuova interfaccia web è la pagina su `/` e la vecchia sparisce, con le stesse schermate e gli stessi controlli, i colori di HotLoop, le schermate raggruppate in Operare, Stabilimento, Costruire e Sistema, e una barra di cinque sul telefono. MCP può cambiare tutto ciò che può leggere: 128 strumenti, sessantaquattro che cambiano la configurazione e trentasette per le funzioni dell'amministratore, ciascuno è una rotta dell'API eseguita dal proprio handler con il permesso di quella rotta, un motivo obbligatorio e l'agente nella riga di audit, dietro `allowMcpWrites`. Questa build è solo amd64, e la prossima versione costruisce le immagini arm.
- [4.19.11](/it/releases/hotloop-4-19-11/): le card di dashboard per setpoint e pagina di simboli, una scrittura su un tag CODESYS o OPC UA riletta dal PLC, un dispositivo CODESYS letto una volta al secondo, allarmi importati da un progetto CODESYS, le schermate UniFi che disegnano una traccia prima del numero accanto, e una destinazione Kafka o Redpanda che dice perché un broker rifiuta le scritture. Questa build è solo amd64, e la prossima versione è il piccolo incremento che costruisce le immagini arm.
- [4.19.10](/it/releases/hotloop-4-19-10/): la build multi-architettura della 4.19.8, senza modifiche al prodotto. Non esiste la 4.19.9.
- [4.19.8](/it/releases/hotloop-4-19-8/): il pulsante Voci meno recenti del Registro mantiene la sua pagina, e ogni selettore di tag cerca in tutto lo stabilimento. Porta anche le modifiche della 4.19.6 e della 4.19.7, perché nessuna delle due è stata pubblicata.
- [4.19.5](/it/releases/hotloop-4-19-5/): la build multi-architettura della 4.19.4, senza nient'altro.
- [4.19.4](/it/releases/hotloop-4-19-4/): scritture degli agenti e un token su ogni endpoint MCP, scritture scalate che arrivano giuste, CODESYS per nome di simbolo, un flusso di eventi Kafka, OPC UA PubSub su UADP e `hostNetwork`. Non esistono dalla 4.19.0 alla 4.19.3, e le note spiegano perché.
- [4.18.11](/it/releases/hotloop-4-18-11/): PostgreSQL 17 con un aggiornamento che si esegue da solo (leggi questa prima di aggiornare uno stabilimento in funzione), SNMP e BACnet/IP tramite un unico flusso di integrazioni, accesso kiosk con blocco, escalation degli allarmi e un'interfaccia che si installa sul telefono.
- [4.18.10](/it/releases/hotloop-4-18-10/): la gamma di quattro prodotti, la scelta del database, MQTT e il rilevamento di rete, le destinazioni dello storico e box che si aggiornano da soli. Non esistono dalla 4.18.0 alla 4.18.9, e le note spiegano perché.
- [4.17.0](/it/releases/hotloop-4-17-0/): ricette, script, blueprint, helper, il registro e UniFi Network, in sola lettura.

## Licenza

HotLoop Gateway è sotto la HotLoop Source License Agreement 1.0, come ogni prodotto HotLoop. Sotto l'HotLoop Source License Agreement 1.0, è gratuito da usare e con sorgenti disponibili. Ogni versione passa ad AGPL-3.0 o successiva quattro anni dopo il rilascio. L'uso domestico è gratuito, così come quello di scuole, organizzazioni non profit ed enti pubblici per le proprie attività. Non ci sono chiavi di licenza e nulla si sblocca a runtime. [La pagina Licenza](/it/license/) ha il testo, e [Usare HotLoop in azienda](/it/business/) spiega i due modi di eseguirlo al lavoro.

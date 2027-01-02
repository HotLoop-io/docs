---
title: "Gateway PLC, historian PLC e historian MQTT"
description: "Conserva ogni lettura con uno storico PLC e MQTT in un solo dispositivo, più la gestione allarmi ISA-18.2 e un gateway PLC con ventuno driver nativi."
sidebar:
  label: "Panoramica"
---

:::note[{{hotloop}} è disponibile]
Quattro prodotti escono da un unico tag: [IoT](/it/iot/overview/), [Edge](/it/edge/overview/), il Gateway e il [Relay](/it/relay/overview/), ciascuno con la propria immagine e il proprio chart. Tutti e quattro sono costruiti per amd64 e arm64 in {{hotloop}}. I tre piccoli sono costruiti anche per arm/v7. Il Gateway mantiene `ghcr.io/hotloop-io/hotloop:{{hotloop}}` e il chart `hotloop` da `https://hotloop.io/hotloop`, ed entrambi si scaricano senza login. [Installa il Gateway](/it/gateway/install/).

L'aggiornamento conserva i tuoi dati, e la strada dipende da dove parti. Dalla 4.18.11 è un `helm upgrade`, e dopo gli agenti possono scrivere, quindi leggi i due cambiamenti. Dalla 4.17.0 è un semplice `helm upgrade`. Evita `--reuse-values`, perché un paio di valori predefiniti si sono spostati. Dalla 4.16.0 o dalla 4.3.1 passi prima dalla 4.17.0. [Leggi prima la pagina di aggiornamento](/it/gateway/upgrading/) e scoprirai qui ciò che altrimenti ti direbbe un rollout bloccato.
:::

Uno storico, un server di allarmi, un motore di regole e un mucchio di codice di collegamento sono quattro sistemi con quattro ritmi diversi, e passi le notti a scoprire quale si è fermato. HotLoop Gateway li sostituisce con un solo chart. Interroga PLC e server nei loro protocolli e conserva ogni lettura con la sua qualità in uno storico. Genera allarmi ISA-18.2 che avvisano un telefono, esegue automazioni su tutto e consegna l'intero impianto agli agenti via MCP. Un sito esegue il Gateway e il suo database, e nient'altro.

Il Gateway può anche comandare le apparecchiature, quindi ogni valore diretto a un dispositivo passa da [un solo write gate](/it/gateway/write-gate/). Ogni tag è in sola lettura finché qualcuno non lo arma. Un valore fuori dal suo intervallo viene rifiutato invece di essere troncato. Ogni tentativo è registrato nell'audit prima di toccare il cavo, rifiuti compresi.

È scritto in Go da zero, come un unico binario statico su base distroless, senza sidecar e senza interprete. Gira come utente non root con ogni capability rimossa, su un filesystem root in sola lettura.

## Tieni lo storico del PLC accanto alla macchina con un software di storico industriale

Lo storico appartiene accanto al PLC, quindi il software di storico industriale dentro il Gateway conserva ogni lettura con la sua qualità. Non servono chiavi di licenza né un server separato, e il flag di qualità ti dice di quali valori fidarti. [Installa HotLoop gratis e inizia a registrare](/it/iot/install/).

## Registra ogni topic MQTT e ogni evento di allarme nello stesso dispositivo

Lo storico MQTT conserva ogni topic. La gestione allarmi ISA-18.2 tiene ogni evento nel registro, così la gestione degli allarmi smette di vivere in un foglio di calcolo. Il software industriale di gestione allarmi che tiene quel registro fa parte dello stesso dispositivo. [Scarica HotLoop](/it/iot/install/) e inizia a registrare.

## Parti dalla pagina che corrisponde al tuo lavoro

Queste pagine valgono per {{hotloop}} e per ogni versione fino alla 4.16.0:

- [Installazione](/it/gateway/install/) copre Helm dal chart pubblicato o Podman Quadlet su un dispositivo. Copre anche la chiave di cui fare il backup e i pochi valori da impostare prima che lo veda un impianto reale.
- [Aggiornamento](/it/gateway/upgrading/) è la procedura che conserva i tuoi dati dalla 4.17.0, dalla 4.16.0 o dalla 4.3.1. Elenca ogni modifica di API su cui uno script inciamperà.
- [Il write gate](/it/gateway/write-gate/) elenca ogni controllo tra una richiesta e una macchina, nell'ordine in cui il codice li esegue, e cosa risponde ogni rifiuto.
- [Driver nativi](/it/iot/protocols/) elenca tutti e ventuno, e gli altri otto protocolli che arrivano in modalità gateway.
- [Automazioni](/it/iot/automations/) copre trigger, condizioni e azioni. Spiega anche perché una regola viene compilata al salvataggio e non quando scatta alle 3 di notte.
- [Accesso per gli agenti](/it/iot/mcp/) è il Gateway come server e client MCP, e come un solo Gateway legge tutti i siti.

Novità della 4.19.4, assenti nella 4.18.11:

- Gli agenti scrivono dallo stesso gate della schermata (MCP è attivo in ogni prodotto, e l'endpoint ha sempre un token).
- Un valore scritto su un tag scalato arriva nel registro come intendevi.
- Un runtime CODESYS si legge con i nomi della sua Symbol Configuration.
- Un flusso di eventi Kafka si aggiunge alle destinazioni dello storico.
- OPC UA PubSub su UADP sottoscrive e pubblica, e `hostNetwork` è un'impostazione del chart.

La 4.19.5 è la sua build multi-architettura. La 4.19.8 aggiunge una correzione del Logbook e selettori di tag che cercano in tutto l'impianto. [Le note di rilascio](/it/releases/hotloop-4-19-4/) dicono cosa ti dà ciascuna e cosa costa.

Novità della 4.18.11, assenti nella 4.18.10: il database è PostgreSQL 17 con un aggiornamento che si esegue da solo. SNMP e BACnet/IP arrivano da un unico flusso di integrazioni. Hai anche l'accesso kiosk con blocco, l'escalation degli allarmi e un'interfaccia che si installa su un telefono. [Le note di rilascio](/it/releases/hotloop-4-18-11/) dicono cosa ti dà ciascuna e cosa costa.

Novità della 4.18.10, assenti nella 4.17.0: la gamma a quattro prodotti e la scelta del database. Hai anche MQTT, la scoperta di rete, le destinazioni dello storico e dispositivi che si aggiornano da soli. [Le note di rilascio](/it/releases/hotloop-4-18-10/) dicono cosa ti dà ciascuna.

Novità della 4.17.0 rispetto alla 4.16.0:

- [Ricette](/it/iot/recipes/), [Script](/it/iot/scripts/), [Blueprint](/it/iot/blueprints/), [Helper](/it/iot/helpers/), [Registro delle attività](/it/iot/logbook/) e [UniFi Network](/it/iot/unifi/). [Le note di rilascio](/it/releases/hotloop-4-17-0/) dicono che cosa ottieni da ciascuno.

## Ogni lettura, allarme ed entità mantiene il suo significato

**Storico.** Il Gateway usa TimescaleDB per impostazione predefinita (su PostgreSQL 17 dalla 4.18.11), e vanno bene anche PostgreSQL semplice o un file SQLite, perché [il database è un'impostazione](/it/releases/hotloop-4-18-10/). La tabella dello storico è una hypertable quando c'è l'estensione ed è partizionata nativamente per intervalli quando non c'è, quindi PostgreSQL semplice funziona invece di fallire. Imposta una banda morta per ogni tag. Un sensore che balla sull'ultimo bit scriverebbe altrimenti una riga a ogni scansione, e mille tag letti ogni secondo sono circa 86 milioni di righe al giorno.

**Allarmi.** Il Gateway segue ISA-18.2, compreso lo stato che la maggior parte dei sistemi fatti in casa dimentica: `rtn-unack`, un allarme che è rientrato da solo prima che qualcuno lo vedesse. Riconosciuto e rientrato alla normalità sono assi separati. Lo scatto transitorio delle 03:00 è ancora in elenco quando entra il turno del mattino, invece di sparire senza essere visto. Bande morte asimmetriche e ritardi di attivazione e disattivazione evitano che un valore al limite faccia sfarfallare l'elenco fino a renderlo rumore che nessuno legge. La sospensione arriva al massimo a 24 ore, perché una sospensione senza fine è una soppressione che nessuno ha messo per iscritto.

**Qualità.** Ogni lettura porta buona, incerta o cattiva, e cattiva significa che il valore non è noto, mai zero. Gli allarmi mantengono il loro stato su una lettura cattiva invece di valutarla, così uno strumento morto si vede come uno strumento morto e non come un disturbo di processo. Trend e report aggregano solo letture buone e contano quelle escluse. Un periodo senza alcuna lettura buona non riceve alcun valore. Zero è una lettura (una valvola chiusa, una portata nulla), e nessuno ha preso questa.

**Entità.** Lavori con la pompa di alimentazione, non con il registro 40001. Ogni tag riceve un'entità senza sforzo. Un motore, una valvola o un anello PID è un'entità costruita con i tag che davvero lo compongono, e tutto è appeso a un unico albero d'impianto ISA-95. Regole, schermate e agenti si leggono come l'impianto e non come una mappa di registri. Un motore è in marcia quando lo dice il suo contatto di marcia, mai perché gli abbiamo detto noi di partire.

**Avvisi.** Il Gateway avvisa tramite ntfy, Gotify, Discord, webhook ed e-mail. Premi Riconosci sul telefono e l'allarme viene riconosciuto nel Gateway, tramite un link firmato, che scade e funziona una volta sola. Il bot Discord è stato provato contro un sostituto che applica il protocollo documentato di Discord.

## Gestisci l'impianto con schermate che dicono la verità

**Board** è la schermata che resta accesa su una parete. I tag fissati sono indicatori con i limiti di allarme disegnati dove cadono davvero sull'arco, e l'ultimo minuto di storico sotto. La disposizione è salvata con l'impianto e non in un browser, quindi il PC a pannello in reparto e il portatile in ufficio mostrano la stessa bacheca.

**Entità** è l'impianto come lo racconta la gente, ogni cosa sotto il suo posto nell'albero. La qualità viene disegnata prima del valore. Una lettura cattiva mostra il suo ultimo valore buono in grigio e tratteggiato, così nulla di cui non puoi fidarti sembra qualcosa di cui puoi. Un operatore che si fida di un numero vecchio è il modo in cui un serbatoio trabocca. **Impianto** è l'editor dell'albero.

**Panoramica, Dispositivi, Tag, Trend, Allarmi, Automazioni e Protocolli** sono le schermate di lavoro. La 4.17.0 ne aggiunge quattro: **Registro** è la linea del tempo, **Script** esegue sequenze con nome con un modulo per i loro campi, **Ricette di setpoint** applica un insieme di setpoint e mostra esattamente che cosa è partito (un valore che non è stato riletto appare in ambra, mai in verde), e **Blueprint di regole** trasforma una regola con spazi vuoti in una regola vera, con **Controlla prima** che mostra che cosa farebbe prima che esista. Dalla 4.18.10, **Dispositivi** elenca anche ciò che ha trovato il rilevamento, in sola lettura finché un amministratore non lo accetta. **Siti** legge su più stabilimenti, e un sito che non risponde è mostrato come irraggiungibile, con il motivo, e lasciato fuori dal riepilogo. Contare come zero allarmi uno stabilimento irraggiungibile è come una sede centrale decide che va tutto bene nella peggiore notte dell'anno.

**Impostazioni** mostra con cosa sta girando davvero il Gateway: ogni impostazione, il suo valore effettivo e se viene dal database, da una variabile d'ambiente o dal predefinito. Quando fa qualcosa di inatteso, è qui che scopri perché. Gli interruttori di sicurezza lì sono in sola lettura, perché il controllo principale su se questo processo può comandare le apparecchiature sta fuori dalla sessione del browser che emette le scritture.

## Parti piccolo e arriva al Gateway senza rifare nulla

HotLoop è un'unica base di codice distribuita come quattro prodotti, tutti rilasciati insieme da un unico tag: IoT, Edge, il Gateway e il Relay. Il Gateway è il vertice della gamma. Ha tutto ciò che hanno IoT ed Edge, più gestione della flotta, consolidamento multi-sito e report pianificati. Le funzioni dividono i prodotti, ma i protocolli mai. Ogni prodotto parla ogni protocollo che abbiamo, quindi nessuno compra un livello superiore per leggere il PLC del proprio banco. Installa il Gateway e un solo chart sostituisce lo storico, il server di allarmi, il motore di regole e il codice di collegamento. [La gamma](/it/products/) dice cosa porta ciascuno.

Tutti e quattro sono installabili oggi, tutti in {{hotloop}}. Il Relay ha una propria immagine e un proprio chart, circa 20 MB contro i 70 del Gateway, senza database né interfaccia. La Gestione della flotta del Gateway segue e comanda ogni Relay registrato tramite l'API e MCP (`/api/fleet`).

La usate in uno stabilimento? [Usare HotLoop in azienda](/it/business/) spiega le licenze e come contattarci.

## Scopri cosa ha portato ogni versione

Ogni versione ha le sue note, e le note raccolgono il dettaglio in un unico posto.

- [4.25.0](/it/releases/hotloop-4-25-0/): un progetto Ignition Perspective arriva come Glass che gestisce la linea, i livelli di sicurezza decidono chi può far scrivere quale apparecchiatura, il server OPC UA accetta scritture tramite Safe writes, un backup si ripristina su un Gateway in funzione e le chiavi di OPC UA PubSub ruotano da sole. Questa build è solo amd64, e la 4.25.1 è il piccolo passo che costruisce le immagini arm.
- [4.24.6](/it/releases/hotloop-4-24-6/): ogni funzione ha un solo nome nel menu, nelle schermate e nel testo di aiuto, nelle quattordici lingue. Questa versione è solo per amd64, e 4.24.7 è il piccolo passo che compila le immagini arm.
- [4.24.0](/it/releases/hotloop-4-24-0/): le schermate sono P&ID, con serbatoi, pompe e valvole unite da tubazioni che tracciano da sole il percorso ad angoli retti, trasportano un fluido e si ritracciano quando un simbolo si sposta; gli allarmi propri di un PLC CODESYS compaiono nell'elenco allarmi e un riconoscimento torna al PLC; l'esecuzione di uno script termina sempre, e il volume dati di una macchina si legge sempre. Questa build è solo amd64, e la versione successiva è il piccolo ritocco che costruisce le immagini arm.
- [4.23.6](/it/releases/hotloop-4-23-6/): UniFi Protect, Access e le prese delle PDU, un dispositivo Shelly, la sicurezza e i metadati di OPC UA PubSub, un dispositivo Modbus silenzioso che legge male ogni punto, e le funzioni finite attive dal primo avvio, con i canali di allarme e il publisher edge in attesa di una destinazione in Impostazioni. Porta anche le modifiche di 4.23.4 e 4.23.5, perché nessuna delle due è stata pubblicata. Questa build è solo amd64, e la versione successiva è il piccolo ritocco che costruisce le immagini arm.
- [4.23.3](/it/releases/hotloop-4-23-3/): qualsiasi simbolo di qualsiasi schermata può essere mostrato e colorato da una regola su un tag, e una schermata WebVisu mantiene i suoi nascondimenti e i suoi colori di allarme quando arriva. Questa build è solo amd64.
- [4.23.2](/it/releases/hotloop-4-23-2/): una visualizzazione CODESYS si importa come schermata, la macchina riferisce la propria salute alla dashboard EmberNET dietro un accesso che può leggere e nient'altro, e un contatore di energia può avere una tariffa sulla potenza impegnata. Questa build è solo amd64, e la versione successiva è il piccolo ritocco che costruisce le immagini arm.
- [4.23.1](/it/releases/hotloop-4-23-1/): stazioni meteo e contatori di energia, l'interfaccia web in altre tredici lingue, dashboard che si esportano in un file e si importano in un'altra installazione, e i primi comandi verso una console UniFi. La 4.23.0 è stata taggata e mai pubblicata, quindi questa versione porta ciò che elencano le sue note. Questa build è solo amd64.
- [4.22.1](/it/releases/hotloop-4-22-1/): la build multi-architettura della 4.22.0, senza modifiche al prodotto.
- [4.22.0](/it/releases/hotloop-4-22-0/): una pagina pannello riempie lo schermo da bordo a bordo a qualsiasi dimensione, la schermata Allarmi importa un file Export Alarms di CODESYS, e i dispositivi OPC UA PubSub sullo stesso indirizzo e porta condividono un socket. Questa build è solo amd64, e la 4.22.1 è il piccolo incremento che costruisce le immagini arm.
- [4.21.1](/it/releases/hotloop-4-21-1/): la build multi-architettura della 4.21.0, senza modifiche al prodotto.
- [4.21.0](/it/releases/hotloop-4-21-0/): un client può accedere al server OPC UA con un certificato X.509 che un amministratore ha associato a un utente (disattivato finché non imposti `HOTLOOP_OPCUA_SERVER_ALLOW_X509=true`), entrano le password OPC UA di 65-72 byte, e le policy di sicurezza obsolete `Basic128Rsa15` e `Basic256` sono disattivate per impostazione predefinita, anche negli aggiornamenti (`HOTLOOP_OPCUA_SERVER_ALLOW_DEPRECATED_POLICIES=true` le riporta per un client datato). L'importazione degli allarmi CODESYS legge un allarme Outside range come un lo e un hi. Una migrazione, 0027, che aggiunge soltanto una tabella.
- [4.20.2](/it/releases/hotloop-4-20-2/): un dispositivo EtherNet/IP con due o più tag in un batch non manda più in panico il suo polling, e `version` stampa la versione senza configurazione. La prima versione del core sotto la EmberNET Source License 1.0.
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

## Usa il Gateway gratis con la HotLoop Source License

HotLoop Gateway è sotto la HotLoop Source License Agreement 1.0, come ogni prodotto HotLoop. Sotto l'HotLoop Source License Agreement 1.0, è gratuito da usare e con sorgenti disponibili. Ogni versione passa ad AGPL-3.0 o successiva quattro anni dopo il rilascio. L'uso domestico è gratuito, così come quello di scuole, organizzazioni non profit ed enti pubblici per le proprie attività. Non ci sono chiavi di licenza e nulla si sblocca a runtime. [La pagina Licenza](/it/license/) ha il testo, e [Usare HotLoop in azienda](/it/business/) spiega i due modi di eseguirlo al lavoro.

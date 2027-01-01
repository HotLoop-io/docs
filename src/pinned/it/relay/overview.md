---
title: "HotLoop Relay: recupera i buchi di rete"
description: "Interroga le tue macchine da un piccolo dispositivo, inoltra ogni lettura via Sparkplug B e accoda su disco se il collegamento cade, senza database da gestire."
sidebar:
  label: "Panoramica"
---

Un collegamento che cade alle 3 di notte non dovrebbe mai lasciare un buco nel tuo storico. HotLoop Relay è il nodo senza interfaccia che lo recupera. Sta su un dispositivo a basso costo o su un piccolo PC industriale accanto alle macchine. Le interroga con gli stessi driver del Gateway, poi inoltra ogni lettura via Sparkplug B a un Gateway che ha un vero database. Quando il collegamento muore, il Relay accoda su disco e riproduce al ritorno del collegamento. Lo storico a monte riceve l'interruzione recuperata, purché stia nella coda. La coda ha un limite di 64 MiB per impostazione predefinita. Un Relay non collega database, server web, motore di automazione né registro di entità, e un test controlla le dipendenze del binario.

La versione attuale è {{hotloop}}. L'immagine è `ghcr.io/hotloop-io/hotloop-relay:{{hotloop}}`, costruita per amd64, arm64 e arm/v7, di circa 20 MB e scaricabile senza login. Un dispositivo ARM a 32 bit a basso costo o un'installazione Debian a 32 bit è proprio il dispositivo dove finisce un Relay. Il chart è `hotloop-relay` da `https://hotloop.io/hotloop`. La 4.16.0 è stata la prima versione a pubblicarlo, e arm/v7 è arrivato con la 4.18.10.

Il Relay condivide il numero di versione con il Gateway. Una versione rifiuta di uscire se entrambi i chart non portano la versione del tag. Anche l'unità Quadlet deve seguire `:stable`. Quindi il Relay riceve una nuova versione a ogni rilascio, che il suo codice sia cambiato o no. Chiedi di un solo numero di versione, e un chart del Relay non può mai puntare a un'immagine che nessuno ha pubblicato. [Installa HotLoop Relay](/it/relay/install/).

Stai aggiornando un Relay? [Aggiornamento dalla 4.18.10](/it/gateway/upgrading/#quadlet-e-il-relay) ha la parte del Relay.

## Un Relay collega solo ciò che gli serve per interrogare e inoltrare

Il Relay è un binario a sé, e non è un Gateway più piccolo con le opzioni spente. Non collega mai il database, l'interfaccia web e la sua autenticazione, il motore di automazione, il registro di entità né MCP. Il test `TestEdgeRelayDoesNotImportGatewayOnlyPackages` chiede a `go list -deps` cosa collega il binario, e fallisce se uno di essi arriva tramite un pacchetto condiviso. Nessuna modalità Relay si nasconde nel Gateway. Una modalità è un interruttore, e una variabile d'ambiente sbagliata su un dispositivo senza sorveglianza può farlo scattare. Un pacchetto che non è mai stato collegato non può essere attivato.

Scritture, schermate e risposte degli agenti richiedono una persona autenticata a cui attribuire l'azione. Un Relay non ha utenti, quindi legge e inoltra, e questo è tutto il suo lavoro.

La configurazione viene da un solo file JSON sul dispositivo, che contiene i dispositivi e i tag. Il Gateway può anche spingere un file di dispositivi attraverso la connessione al broker che il Relay già apre verso l'esterno. Quell'invio si applica dal vivo. Il Relay non ascolta mai una nuova configurazione dalla rete.

## Interroga, inoltra e sopravvivi da un piccolo dispositivo

- **Interroga** con il motore del Gateway stesso. Cioè gli stessi worker, la stessa riconnessione con attesa progressiva e tutti e venti i driver del Gateway, da OPC UA e Modbus a BACnet/IP, CODESYS, SNMP e la famiglia UniFi. Dalla 4.18.10 ascolta anche i broker MQTT che indichi nel file dei dispositivi e legge ciò che vi si annuncia (ESPHome, Zigbee2MQTT, Tasmota, Shelly). Nulla di ciò che scopre può essere armato, perché un Relay non ha alcun percorso di scrittura. Dalla 4.17.0 interroga anche una console UniFi, in sola lettura. Legge i tag dichiarati dal suo file dei dispositivi e solo i conteggi dei client per rete, senza sorveglianza OT. Un bug di driver corretto nel Gateway è corretto anche qui.
- **Inoltra** come nodo edge Sparkplug B, con birth, numeri di sequenza e death come vuole la specifica, così una riconnessione annuncia il nodo esattamente una volta.
- **Sopravvive alla caduta del collegamento.** Le letture si accodano in un solo file su disco. Quando il broker torna, la coda si svuota prima che esca qualsiasi lettura dal vivo, dalla più vecchia alla più recente. Ogni lettura riprodotta porta `is_historical`, così l'host a monte non scambia mai una riproduzione per il valore attuale del tag. La consegna è almeno una volta, quindi chi la consuma tollera un duplicato dopo un crash a metà riproduzione.
- **Dimensiona la coda sulla tua interruzione.** Il limite predefinito è 64 MiB, circa 248.000 letture, cioè circa due minuti a 2.000 letture al secondo. Dimensionala sul tuo ritmo. Una lettura occupa circa 240 byte con nomi di tag brevi, misurato sulla stessa coda in Edge 4.21.1. Oltre il limite le letture più vecchie vengono scartate e contate. Impostalo a `0` per nessun limite, e un'interruzione abbastanza lunga riempie il volume. [Installazione](/it/relay/install/) spiega come impostarlo.
- **Risponde su due endpoint in sola lettura** sulla porta 8081, così il monitoraggio vede il dispositivo senza login: `/healthz` (il processo è attivo) e `/status` (conteggio dei dispositivi per stato di connessione, numero di tag, profondità della coda, protocolli compilati, connessione al broker, versione, digest dell'immagine, modalità di aggiornamento, e quale file di dispositivi è in uso e quale è stato rifiutato). Non restituiscono valori dei tag, indirizzi né configurazione. Entrambi sono senza autenticazione. Non c'è un database di utenti a cui agganciare un login, e un token condiviso non aggiunge protezione reale. Tienili dietro lo stesso perimetro del dispositivo.
- **Prende ordini da un Gateway.** Registra un Relay nella Gestione della flotta del Gateway, tramite l'API o MCP. Il Gateway lo segue dai suoi birth e death. Può inviare un rebirth, un riavvio, un nuovo file di dispositivi o l'approvazione di un aggiornamento che sta trattenendo. Un file di dispositivi inviato si applica dal vivo senza riavvio. Un riavvio è un comando a parte. Interrompe la sessione del Relay con il broker e ogni sessione di dispositivo che mantiene, e un dispositivo che gira per mesi non dovrebbe subirlo per accettare una modifica di configurazione.

## Chi può comandarlo

Il Gateway controlla i permessi alla sua API. `fleet.rebirth` copre un rebirth, e `fleet.restart`, `fleet.update` e `fleet.config` coprono un riavvio, un'approvazione di aggiornamento e un invio, tutti solo per amministratori. I comandi viaggiano poi sul broker. Chiunque possa pubblicare sul topic NCMD Sparkplug del Relay o su `hotloop/edge-relay-config/#` può fare esattamente ciò che fa il Gateway.

Quindi chiudi il broker. La sua ACL lascia pubblicare NCMD e il topic di configurazione solo alle credenziali del Gateway. Metti TLS sul broker prima di inviare un file di dispositivi con password dentro. Un invio viene pubblicato come retained, quindi chiunque possa iscriversi a quel topic può leggere ogni credenziale del file.

## Provato con broker reali e dispositivi reali

Il Relay è stato eseguito da un capo all'altro contro un vero broker Mosquitto. Una lettura ha attraversato tutto il binario ed è arrivata a un semplice sottoscrittore MQTT come un NDATA Sparkplug B con il valore corretto. I comandi di flotta e l'invio di configurazione sono stati eseguiti contro un vero broker, compreso un invio retained prima ancora che il Relay partisse.

L'applicazione dal vivo è stata eseguita contro veri dispositivi Modbus TCP e OPC UA. Un solo invio aggiunge un dispositivo, ne toglie uno, ne cambia un altro e ne lascia stare un quarto. Il dispositivo che non è cambiato non vede alcun NDEATH né sessione persa. Una modifica applicata mentre il broker è isolato svuota poi tutta la coda, anche con le letture che si accumulano.

Sono stati eseguiti anche gli aggiornamenti. Questo include il rollback dell'unità Quadlet e il blocco opzionale, con un vero aggiornamento trattenuto mentre il Relay girava intatto e poi accettato con l'approvazione. Su Podman 4.9 l'unità imposta da sé `--sdnotify=healthy`, così un aggiornamento morto non viene mai segnalato come riuscito.

Questo binario è stato eseguito su bare metal (2026-11-17). I suoi driver OPC UA, Modbus, EtherNet/IP e S7comm sono lo stesso codice che esegue il Gateway.

Installa HotLoop Relay e la tua prossima interruzione di collegamento lascerà uno storico recuperato, non un buco: [installalo su un dispositivo accanto alle tue macchine](/it/relay/install/). Lo usi in un impianto? [Usare HotLoop in un'azienda](/it/business/) spiega la licenza e come contattarci.

## Usa il Relay gratis con la HotLoop Source License

Il Relay è sotto l'HotLoop Source License Agreement 1.0, come ogni prodotto HotLoop. Sotto l'HotLoop Source License Agreement 1.0, è gratuito da usare e con sorgenti disponibili. Ogni versione passa ad AGPL-3.0 o successiva quattro anni dopo il rilascio. L'uso domestico è gratuito, così come quello di scuole, organizzazioni non profit ed enti pubblici per le proprie attività. [La pagina della licenza](/it/license/) ha il testo.

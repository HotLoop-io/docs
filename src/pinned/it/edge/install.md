---
title: "Installa HotLoop Edge {{hotloop}} su k3s o PC"
description: "Installa HotLoop Edge su k3s con Helm o su un PC industriale con Podman Quadlet, con il server OPC UA e la pubblicazione Sparkplug attivi dal primo avvio."
sidebar:
  label: "Installazione"
---

Puoi avere Edge che legge la tua macchina nella stessa ora, e due strade di installazione lo tengono in funzione anche quando la shell che lo ha avviato non c'è più. HotLoop Edge è uscito per la prima volta con la 4.18.10. L'immagine è `ghcr.io/hotloop-io/hotloop-edge:{{hotloop}}`, costruita per amd64, arm64 e arm/v7, e il chart è `hotloop-edge`, nello stesso repository Helm del resto della gamma. Entrambi si scaricano senza login. Un semplice `podman run` va bene per provare, e le due strade qui sotto sono le installazioni che restano attive.

Un cluster usa Helm, mentre un PC industriale o un dispositivo a basso costo senza cluster usa Podman Quadlet. Il database si sceglie una volta sola: TimescaleDB (il predefinito), PostgreSQL semplice o un file SQLite senza alcun container di database.

## Installa su un cluster con Helm

```bash
helm repo add hotloop https://hotloop.io/hotloop
helm repo update
helm install hotloop hotloop/hotloop-edge --version {{hotloop}} \
  --namespace hotloop --create-namespace
```

Chiama la release `hotloop` qualunque sia il prodotto. Il volume del database, i Secret e il Service prendono il nome dalla release, quindi mantenere il nome è ciò che permette a un sito di passare più avanti a un prodotto superiore.

Questo distribuisce Edge più TimescaleDB 2.30.1 su PostgreSQL 17 accanto, su un volume da 20 Gi, con 90 giorni di storico. Il chart genera la password del database, il token MCP e una password di amministratore nel Secret della release, e li riusa a ogni aggiornamento. Genera anche `<release>-secret-key`, la chiave che cifra ogni password di dispositivo che HotLoop conserva. Quella chiave fa parte dei vostri dati, e [la pagina di installazione del Gateway](/it/gateway/install/#fate-il-backup-della-chiave-prima-di-averne-bisogno) spiega perché e come salvarla. È la stessa chiave.

Per PostgreSQL semplice o un file SQLite, impostate `database.type` su `postgresql` o `sqlite` all'installazione. Un file SQLite è un solo scrittore su un solo disco locale, quindi una sola replica e mai NFS. Cambiare database più avanti significa backup e ripristino, perché il nuovo database parte vuoto. [Backup](/it/iot/backup/) ha il ripristino.

### Accedi e apri la prima schermata

L'utente è `admin`. Le note di installazione stampano il comando che rilegge la password:

```bash
kubectl -n hotloop get secret hotloop \
  -o jsonpath='{.data.admin-password}' | base64 -d
kubectl -n hotloop port-forward svc/hotloop 8080:8080
```

Apri `http://localhost:8080`. Ogni tag parte in sola lettura finché qualcuno non lo arma, e `safety.allowWrites` resta `false` finché non decidi che questo dispositivo può muovere macchinari. [Il write gate](/it/gateway/write-gate/) riporta tutti i controlli, in ordine.

### Punta il server OPC UA e la pubblicazione Sparkplug al tuo impianto

Entrambi sono attivi fin dalla prima installazione. Ciascuno resta inattivo finché non ha ciò che gli serve, quindi nessuno dei due blocca l'installazione o l'avvio. Imposta uno dei due su `false` e non crea alcun listener, Service, volume o Ingress.

**Il server OPC UA** è attivo (`opcuaServer.enabled`), sulla porta 4840, con l'autenticazione attiva e un accesso `opcua-reader` generato che un amministratore vede in Impostazioni. Imposta `opcuaServer.endpointHost` sul nome con cui un client raggiunge la macchina, così che il certificato corrisponda. [Il server OPC UA](/it/edge/opc-ua-server/) spiega il modello di sicurezza, e un client scrive un tag armato tramite Safe writes.

**Stato della scatola e montaggio dell'host.** Il server OPC UA del chart serve anche lo stato di salute di questa scatola (CPU, memoria, disco e jitter in tempo reale quando un agente scrive il file) per il dashboard EmberNET, e crea per il dashboard un accesso che può leggere tag e valori e nient'altro. È attivo per impostazione predefinita: il chart monta la radice dell'host su `/host` e il suo `/proc` su `/host/proc`, entrambi in sola lettura, e non aggiunge privilegi. Un cluster che impone il profilo Pod Security restricted rifiuta un hostPath, e lì si imposta `opcuaServer.dashboard.boxHealth.enabled: false` per non avere né dispositivo né montaggi, oppure `opcuaServer.dashboard.boxHealth.hostMount: false` per tenere il dispositivo con la lettura di disco e CPU segnata come non valida e con l'indicazione di che cosa montare. [Il server OPC UA](/it/edge/opc-ua-server/#stato-di-salute-della-macchina-per-la-dashboard-embernet) ha il resto.

**La pubblicazione Sparkplug** è attiva (`edgePublish.enabled`) e aspetta una destinazione. Imposta `edgePublish.broker` e `edgePublish.group`, oppure fai inserire i valori a un amministratore in Impostazioni, "Dove vanno gli allarmi e le letture" (ciò che è salvato lì prevale sui valori, e il publisher edge lo prende al riavvio successivo). Imposta anche `edgePublish.node`, altrimenti l'id del nodo è il nome della release. La coda di inoltro vive su un volume da 1 Gi, `edgePublish.queueMaxBytes` vale per impostazione predefinita 64 MiB (circa 248.000 letture: circa due minuti a 2.000 letture al secondo, a circa 240 byte per lettura), e oltre quel limite le letture più vecchie vengono scartate e contate. `0` significa senza limite, e un'interruzione abbastanza lunga riempie allora il volume. La pubblicazione edge richiede `replicaCount` 1, e il chart si rifiuta di generarsi altrimenti. [Pubblicazione edge e store-and-forward](/it/edge/edge-publish/) spiega cosa fa quando il collegamento in uscita cade.

### Imposta questi valori prima che un impianto reale dipenda da Edge

| Valore | Predefinito | Perché modificarlo |
|---|---|---|
| `plant.name`, `plant.siteId` | `HotLoop`, vuoto | Come si chiama l'impianto sulle schermate, nelle pagine e per gli altri siti. |
| `global.timezone` | `America/New_York` | Pianificazioni e cambi turno ci si basano. Deve essere un nome di fuso reale. |
| `publicUrl` | vuoto | L'indirizzo con cui un telefono sul Wi-Fi dell'impianto raggiunge HotLoop. Senza, le notifiche non hanno un link di ritorno. |
| `safety.allowWrites` | `false` | L'interruttore generale. Spento, niente scrive su una macchina, da nessuna parte. |
| `historian.retentionDays` | `90` | Giorni di storico conservati. |
| `database.postgresql.persistence.size` | `20Gi` | Qui vive il vostro storico. Dimensionatelo sul numero di tag e sulla conservazione indicata sopra. |
| `opcuaClient.persistence.enabled` | `false` | Attivatelo prima di aggiungere un dispositivo OPC UA protetto, così i certificati del client sopravvivono a un riavvio. |
| `secretKey.existingSecret` | vuoto | Un Secret gestito da voi con la chiave delle password dei dispositivi. Impostatelo se generate il chart con `helm template`. |

## Installa su un PC con Podman Quadlet

Quadlet trasforma i container in veri servizi systemd. Partono all'avvio senza nessuno connesso, si riavviano se si fermano e scrivono nel journal. Richiede **Podman 5.0 o successivo**. Debian Bookworm include Podman 4.3, che non ha Quadlet, quindi un dispositivo a basso costo deve passare a Trixie o successivo. Metti il volume del database su un SSD USB e non sulla scheda SD.

Le unità sono nella directory `edge/` del repository HotLoop, sotto `deploy/quadlet/`, e hanno gli stessi nomi di quelle di IoT e del Gateway. [Podman Quadlet](/it/install/quadlet/) spiega ogni file.

```bash
sudo cp hotloop.network hotloop.container hotloop-db.container \
  hotloop-db.volume hotloop-data.volume /etc/containers/systemd/

openssl rand -hex 24 | sudo podman secret create hotloop-db-password -
sudo podman run --rm ghcr.io/hotloop-io/hotloop-edge:stable gen-secret-key \
  | sudo podman secret create hotloop-secret-key -
printf '%s' 'a long admin password' \
  | sudo podman run --rm -i ghcr.io/hotloop-io/hotloop-edge:stable hash-password \
  | sudo podman secret create hotloop-admin-password-hash -

sudo systemctl daemon-reload
sudo systemctl start hotloop.service
sudo systemctl status hotloop.service hotloop-db.service
curl -s localhost:8080/api/status
```

Poi apri `http://<this box>:8080` e accedi come `admin`. Conserva una copia della chiave fuori da questo dispositivo: con la chiave non devi mai digitare di nuovo la password di un dispositivo.

L'unità pubblica la porta 8080. Il server OPC UA (4840) e il broker MQTT integrato (1883) sono attivi dentro il container, e una riga `PublishPort=` in `hotloop.container` raggiunge l'uno o l'altro dall'esterno del dispositivo. L'unità Quadlet conserva 90 giorni di storico per impostazione predefinita, come il chart.

Per PostgreSQL semplice, prendi l'unità TimescaleDB e aggiungi `Environment=HOTLOOP_HISTORIAN_TIMESCALE=false` a `hotloop.container`. Per un file SQLite, usa i file in `edge/sqlite/` e nulla dalla directory sopra, perché condividono i nomi delle unità: `hotloop.container`, `hotloop-data.volume` e due secret, `hotloop-secret-key` e `hotloop-admin-password-hash`.

L'unità segue `:stable`, e Podman la aggiorna quando il timer è attivo:

```bash
sudo systemctl enable --now podman-auto-update.timer
```

Una nuova immagine migra il database all'avvio, e se non riesce a partire Podman rimette quella precedente. Il container del database non segue `:stable`, quindi decidi tu quando avviene un aggiornamento del database. [Aggiornamenti sicuri](/it/install/auto-update/) spiega cosa fa un aggiornamento, cosa un rollback non può annullare e come sospendere gli aggiornamenti finché non lo dici tu. Fai un backup prima di attivare gli aggiornamenti.

## Passa a un prodotto superiore senza perdere lo storico

Passare da IoT a Edge e al Gateway conserva ogni dispositivo, tag, entità, automazione, allarme, utente e ora di storico. Su Quadlet basta copiare `hotloop.container` e `hotloop-db.container` del prodotto maggiore sopra i tuoi, e [la gamma](/it/products/) ha la forma Helm. Il passaggio è stato eseguito su Quadlet, da IoT a Edge e al Gateway su un unico volume di database, e come `helm upgrade` su un cluster reale. Fai prima un backup e lascia il dispositivo sul suo prodotto una volta passato a quello superiore.

## Provato con systemd e su hardware reale

Le unità Quadlet di Edge sono state eseguite con systemd, senza privilegi, incluso un aggiornamento che migra, non riesce a partire e torna indietro. Un vero dispositivo a basso costo con systemd come root e le immagini arm a 32 bit sono stati eseguiti su hardware reale, su bare metal (2026-11-17).

## Usa Edge gratis con la HotLoop Source License

HotLoop Edge è sotto l'HotLoop Source License Agreement 1.0. Sotto l'HotLoop Source License Agreement 1.0, è gratuito da usare e con sorgenti disponibili. Ogni versione passa ad AGPL-3.0 o successiva quattro anni dopo il rilascio. L'uso domestico è gratuito, così come quello di scuole, organizzazioni non profit ed enti pubblici per le proprie attività. Vedete [la pagina della licenza](/it/license/) e [Usare HotLoop in un'azienda](/it/business/).

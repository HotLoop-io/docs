---
title: "Installare HotLoop Edge {{hotloop}}"
description: "Installa HotLoop Edge su k3s con Helm o su un PC industriale con Podman Quadlet. Il server OPC UA e la pubblicazione Sparkplug sono attivi dal primo avvio."
sidebar:
  label: "Installazione"
---

HotLoop Edge è uscito per la prima volta nella 4.18.10. L'immagine è `ghcr.io/hotloop-io/hotloop-edge:{{hotloop}}`, compilata per amd64, arm64 e arm/v7, e il chart è `hotloop-edge` nello stesso repository Helm del resto della gamma. Entrambi si scaricano senza accesso. Non c'è un percorso con Docker o Compose, e un semplice `podman run` lanciato da una shell che muore con la sessione non è un'installazione.

Un cluster usa Helm. Un PC industriale o una scheda ARM economica senza cluster usa Podman Quadlet. Il database si sceglie una volta sola: TimescaleDB (predefinito), PostgreSQL semplice o un file SQLite senza alcun contenitore di database.

## Helm

```bash
helm repo add hotloop https://hotloop.io/hotloop
helm repo update
helm install hotloop hotloop/hotloop-edge --version {{hotloop}} \
  --namespace hotloop --create-namespace
```

Chiamate la release `hotloop` qualunque sia il prodotto. Il nome della release è quello che portano il volume del database, i Secret e il Service, e mantenerlo è ciò che permette a un sito di passare più avanti a un prodotto superiore.

Questo distribuisce Edge più TimescaleDB 2.30.1 su PostgreSQL 17 accanto, su un volume da 20 Gi, con 90 giorni di storico. Il chart genera la password del database, il token MCP e una password di amministratore nel Secret della release, e li riusa a ogni aggiornamento. Genera anche `<release>-secret-key`, la chiave che cifra ogni password di dispositivo che HotLoop conserva. Quella chiave fa parte dei vostri dati, e [la pagina di installazione del Gateway](/it/gateway/install/#fate-il-backup-della-chiave-prima-di-averne-bisogno) spiega perché e come salvarla. È la stessa chiave.

Per PostgreSQL semplice o un file SQLite, impostate `database.type` su `postgresql` o `sqlite` all'installazione. Un file SQLite è un solo scrittore su un solo disco locale, quindi una sola replica e mai NFS. Cambiare database più avanti significa backup e ripristino, perché il nuovo database parte vuoto. [Backup](/it/iot/backup/) ha il ripristino.

### Accedere

L'utente è `admin`. Le note di installazione stampano il comando che rilegge la password:

```bash
kubectl -n hotloop get secret hotloop \
  -o jsonpath='{.data.admin-password}' | base64 -d
kubectl -n hotloop port-forward svc/hotloop 8080:8080
```

Aprite `http://localhost:8080`. Le scritture partono disattivate: ogni tag è di sola lettura finché qualcuno non lo arma, e `safety.allowWrites` resta `false` finché non decidete che questa scatola può muovere macchinari. [La porta di scrittura](/it/gateway/write-gate/) ha ogni controllo, in ordine.

### Cosa aggiunge Edge e dove puntarlo

Entrambi sono attivi dalla prima installazione, e ciascuno resta inattivo finché non ha ciò che gli serve, quindi nessuno dei due impedisce l'installazione o l'avvio. Imposta l'uno o l'altro a `false` e non genera alcun listener, Service, volume o Ingress.

**Il server OPC UA** è attivo (`opcuaServer.enabled`), sulla porta 4840, con l'autenticazione attiva e un accesso `opcua-reader` generato che un amministratore vede in Impostazioni. Imposta `opcuaServer.endpointHost` sul nome con cui un client raggiunge la macchina, così che il certificato corrisponda. [Il server OPC UA](/it/edge/opc-ua-server/) spiega il modello di sicurezza, e un client scrive un tag armato tramite Safe writes.

**Stato della scatola e montaggio dell'host.** Il server OPC UA del chart serve anche lo stato di salute di questa scatola (CPU, memoria, disco e jitter in tempo reale quando un agente scrive il file) per il dashboard EmberNet, e crea per il dashboard un accesso che può leggere tag e valori e nient'altro. È attivo per impostazione predefinita: il chart monta la radice dell'host su `/host` e il suo `/proc` su `/host/proc`, entrambi in sola lettura, e non aggiunge privilegi. Un cluster che impone il profilo Pod Security restricted rifiuta un hostPath, e lì si imposta `opcuaServer.dashboard.boxHealth.enabled: false` per non avere né dispositivo né montaggi, oppure `opcuaServer.dashboard.boxHealth.hostMount: false` per tenere il dispositivo con la lettura di disco e CPU segnata come non valida e con l'indicazione di che cosa montare. [Il server OPC UA](/it/edge/opc-ua-server/#stato-di-salute-della-macchina-per-la-dashboard-embernet) ha il resto.

**La pubblicazione Sparkplug** è attiva (`edgePublish.enabled`) e aspetta una destinazione. Imposta `edgePublish.broker` e `edgePublish.group`, oppure fai inserire i valori a un amministratore in Impostazioni, "Dove vanno gli allarmi e le letture" (ciò che è salvato lì prevale sui valori, e il publisher edge lo prende al riavvio successivo). Imposta anche `edgePublish.node`, altrimenti l'id del nodo è il nome della release. La coda di inoltro vive su un volume da 1 Gi, `edgePublish.queueMaxBytes` vale per impostazione predefinita 64 MiB (circa 248.000 letture: circa due minuti a 2.000 letture al secondo, a circa 240 byte per lettura), e oltre quel limite le letture più vecchie vengono scartate e contate. `0` significa senza limite, e un'interruzione abbastanza lunga riempie allora il volume. La pubblicazione edge richiede `replicaCount` 1, e il chart si rifiuta di generarsi altrimenti. [Pubblicazione edge e store-and-forward](/it/edge/edge-publish/) spiega cosa fa quando il collegamento in uscita cade.

### Che cosa impostare prima che lo veda un impianto vero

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

## Podman Quadlet

Quadlet trasforma i contenitori in veri servizi systemd: partono all'avvio senza nessuno connesso, ripartono quando muoiono e scrivono nel journal. Richiede **Podman 5.0 o successivo**. Debian Bookworm include la 4.3, che non ha affatto Quadlet, quindi una scheda ARM richiede Debian Trixie o successivo. Metti il volume del database su un SSD USB e non sulla scheda SD.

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

Poi aprite `http://<this box>:8080` e accedete come `admin`. Conservate una copia della chiave in un posto che non sia questa scatola, perché perderla significa ridigitare ogni password di dispositivo.

L'unità pubblica solo la porta 8080. Il server OPC UA (4840) e il broker MQTT incorporato (1883) sono attivi dentro il container. Per raggiungere l'uno o l'altro da fuori della macchina, aggiungi una riga `PublishPort=` per esso in `hotloop.container`. L'unità Quadlet conserva 90 giorni di storico per impostazione predefinita, come il chart.

Volete PostgreSQL semplice su Edge? È l'unità TimescaleDB con `Environment=HOTLOOP_HISTORIAN_TIMESCALE=false` aggiunto a `hotloop.container`. Volete un file SQLite? Usate i file in `edge/sqlite/` e nulla dalla directory sopra, perché condividono i nomi delle unità: sono `hotloop.container` e `hotloop-data.volume`, e due secret, `hotloop-secret-key` e `hotloop-admin-password-hash`.

L'unità segue `:stable`, e Podman la aggiorna quando il timer è attivo:

```bash
sudo systemctl enable --now podman-auto-update.timer
```

Una nuova immagine migra il database all'avvio, e se non riesce a partire, Podman rimette quella precedente. Il contenitore del database non segue `:stable`, così un aggiornamento del database è sempre un passo che fate voi. [Aggiornamenti sicuri](/it/install/auto-update/) spiega che cosa fa un aggiornamento, che cosa un ritorno indietro non può annullare e come sospendere gli aggiornamenti finché non lo dite voi. Fate un backup prima di attivare gli aggiornamenti.

## Passare a un prodotto superiore

Da IoT a Edge al Gateway si conserva ogni dispositivo, tag, entità, automazione, allarme, utente e ora di storico. Su Quadlet significa copiare `hotloop.container` e `hotloop-db.container` del prodotto più grande sopra i vostri, e [la gamma](/it/products/) ha la forma con Helm. Il passaggio è stato eseguito su Quadlet, IoT poi Edge poi Gateway su un solo volume di database, e come `helm upgrade` su un cluster reale. Tornare a un prodotto inferiore non è un passaggio da fare su una scatola a cui tenete, quindi fate prima un backup.

## Fin dove è stato provato

Le unità Quadlet di Edge sono state eseguite sotto systemd, senza root, compreso un aggiornamento che migra, non riesce a partire e viene riportato indietro. Una vera scheda ARM sotto systemd come root e le immagini arm a 32 bit sono state eseguite su hardware reale, su bare metal (2026-11-17).

## Licenza

HotLoop Edge è sotto l'HotLoop Source License Agreement 1.0. Sotto l'HotLoop Source License Agreement 1.0, è gratuito da usare e con sorgenti disponibili. Ogni versione passa ad AGPL-3.0 o successiva quattro anni dopo il rilascio. L'uso domestico è gratuito, così come quello di scuole, organizzazioni non profit ed enti pubblici per le proprie attività. Vedete [la pagina della licenza](/it/license/) e [Usare HotLoop in un'azienda](/it/business/).

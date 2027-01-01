---
title: "Installa HotLoop Relay con Helm o Quadlet"
description: "Esegui HotLoop Relay su un cluster con Helm, o su un dispositivo a basso costo o un PC industriale con Podman Quadlet, file di unità inclusi."
sidebar:
  label: "Installazione"
---

Due strade di installazione mantengono inoltrate le letture della tua macchina quando il collegamento cade. HotLoop Relay gira dal chart Helm su un cluster o da un'unità Podman Quadlet su un dispositivo che non ne fa parte. Entrambi partono all'avvio e si riavviano se si fermano. Un semplice `podman run` da una sessione SSH è un modo rapido per provare il Relay. Il container se ne va con la sessione quando qualcuno si disconnette, e lo storico si ritrova con un buco che nessuno nota, quindi usa Helm o Quadlet per un Relay che conta.

Qualunque strada scegli, il Relay ha bisogno di due cose: un broker su cui pubblicare e un id di gruppo Sparkplug. L'immagine si scarica senza login.

## Aggiorna sul posto un Edge Relay esistente

Edge Relay ora è HotLoop Relay. Un'installazione già in funzione continua a funzionare. L'immagine `ghcr.io/hotloop-io/hotloop-edge-relay` è la stessa immagine, `:stable` compreso. Aggiorna una release Helm esistente con il chart `hotloop-edge-relay`, così il selettore del pod resta lo stesso. Una nuova installazione usa `hotloop-relay`. Il binario `/edge-relay` è lo stesso file di `/relay`. `HOTLOOP_EDGE_RELAY_*` viene letto quando `HOTLOOP_RELAY_*` non è impostato. Il file Quadlet `edge-relay.container` installa ancora `edge-relay.service`. Installa uno solo dei due file, `edge-relay.container` o `relay.container`. Il topic di configurazione `hotloop/edge-relay-config/<group>/<node>` non cambia.

:::note[Se arriva dalla 4.17.0 o dalla 4.16.0]
Aggiorna il chart con `--reset-then-reuse-values`, e chi usa Quadlet prende il nuovo `relay.container`, che segue `:stable` invece di fissare una versione. [Aggiornamento dalla 4.18.10](/it/gateway/upgrading/#quadlet-e-il-relay) ha la parte del Relay.
:::

## Descrivi i tuoi dispositivi e tag in un unico file di dispositivi

Entrambi i modi leggono lo stesso documento: i dispositivi da interrogare e i tag da leggere su di essi.

```json
{
  "devices": [
    {
      "id": "press-01",
      "name": "Press 1",
      "protocol": "opcua",
      "address": "opc.tcp://press-01.local:4840",
      "enabled": true,
      "pollIntervalMs": 1000
    }
  ],
  "tags": [
    {
      "deviceId": "press-01",
      "name": "Zone1_Temp",
      "address": "ns=2;s=Zone1.Temp",
      "dataType": "float",
      "enabled": true
    }
  ]
}
```

Sono le stesse forme di dispositivo e tag che accetta l'API del Gateway, controllate con le stesse regole: un dispositivo ha bisogno di un protocollo che HotLoop conosca, e un tag ha bisogno di un dispositivo che esista. In più il Relay intercetta i due errori che fa un file modificato a mano e che un database avrebbe intercettato. Rifiuta un id di dispositivo dichiarato due volte e un tag che punta a un dispositivo mai dichiarato.

Il Relay legge il file locale all'avvio e di nuovo quando un invio viene cancellato, quindi riavvia il Relay dopo averlo modificato. Un file di dispositivi inviato da un Gateway è quello che si applica dal vivo, e prevale sul file locale finché esiste.

Il file può anche contenere un elenco `discovery` di broker MQTT che il Relay ascolta per trovare dispositivi che si annunciano da soli, in sola lettura. [Il riferimento](/it/relay/reference/) ha il formato.

Il blocco `config` di un dispositivo può contenere credenziali, come `username` e `password` OPC UA. Stanno in quel file in chiaro, e il Relay non ha alcuna API dietro cui nasconderle, quindi conta dove vive il file. Entrambe le strade qui sotto se ne occupano.

## Installa su un cluster con Helm

```bash
helm repo add hotloop https://hotloop.io/hotloop
helm repo update
helm install press-line-3 hotloop/hotloop-relay \
  --version {{hotloop}} --namespace hotloop --create-namespace \
  --set edgePublish.broker=tcp://gateway.plant.local:1883 \
  --set edgePublish.group=Plant1 \
  --set edgePublish.node=press-line-3 \
  -f devices.yaml
```

Imposta `edgePublish.broker` e `edgePublish.group`, perché il chart rifiuta di generarsi senza. Imposta anche `edgePublish.node`. Se lasciato vuoto, è l'hostname del pod, e il pod di un Deployment riceve un nuovo nome a ogni sostituzione. Dopo il prossimo drain del nodo, la flotta del Gateway e ogni host Sparkplug a monte vedrebbero un nodo edge del tutto nuovo, e quello che hai registrato risulterebbe offline.

Password del broker: la metta in `edgePublish.password`, oppure indichi un Secret con una chiave `password` in `edgePublish.existingSecret`. Attivi `edgePublish.tls` se il broker parla TLS.

`devices.yaml` contiene le stesse due liste del file dei dispositivi, sotto `devices:` e `tags:`:

```yaml
devices:
  - id: press-01
    name: Press 1
    protocol: opcua
    address: "opc.tcp://press-01.local:4840"
    enabled: true
    pollIntervalMs: 1000
tags:
  - deviceId: press-01
    name: Zone1_Temp
    address: "ns=2;s=Zone1.Temp"
    dataType: float
    enabled: true
```

Questi finiscono in un ConfigMap e nel record della release Helm. Chiunque possa leggere i ConfigMap nel namespace può leggerli. Se un dispositivo ha una password, metti l'intero file di dispositivi in un Secret sotto la chiave `devices.json` e nominalo. Il Secret viene montato al posto del ConfigMap, e `devices` e `tags` vengono ignorati:

```bash
kubectl -n hotloop create secret generic press-devices --from-file=devices.json
helm upgrade press-line-3 hotloop/hotloop-relay --version {{hotloop}} \
  --reset-then-reuse-values --set devicesSecret=press-devices
```

Usa `--reset-then-reuse-values` ed evita `--reuse-values`. Quello semplice ripropone i valori che la release ha già e salta ogni valore predefinito aggiunto da un chart più recente. Su un Relay installato alla 4.16.0 scarta `pushedDevicesFile`, quindi un invio torna a morire sul mount di sola lettura, e nulla fallisce per dirtelo.

Le note di installazione avvertono poi che non ci sono dispositivi configurati, perché contano l'elenco `devices` del chart, che hai lasciato vuoto. Controlla invece `/status`:

```bash
kubectl -n hotloop logs deploy/press-line-3
kubectl -n hotloop port-forward svc/press-line-3 8081:8081
curl localhost:8081/status
```

### La coda di inoltro e il suo volume

La coda di inoltro vive su un PVC proprio, da 256Mi per impostazione predefinita (`persistence.size`), quindi le letture in buffer sopravvivono allo spostamento del pod. Lo stesso volume contiene il certificato client OPC UA e il suo trust store in `/data/opcua-client-pki`. Un server protetto si fida allora del Relay una volta sola e non dopo ogni riavvio.

`edgePublish.queueMaxBytes` è 64 MiB per impostazione predefinita (`67108864`), dove prima era `0`, senza limite. Oltre il limite le letture più vecchie vengono scartate e contate. Sono circa 248.000 letture, circa due minuti a 2.000 letture al secondo, quindi dimensionalo sul tuo ritmo, circa 240 byte a lettura con nomi di tag brevi (misurato sulla stessa coda in Edge 4.21.1), e tienilo ben sotto `persistence.size`. Impostalo a `0` ed è di nuovo senza limite: un'interruzione del broker abbastanza lunga riempie allora il volume invece di scartare le letture vecchie, un volume pieno è una seconda interruzione sopra la prima, e le note di installazione lo dicono. Un Relay aggiornato con `--reuse-values` mantiene ciò che aveva.

Puoi eseguire con `persistence.enabled=false` dalla 4.17.0 (sulla 4.16.0 uccideva il Relay all'avvio). Il Relay usa allora un emptyDir in `/data` limitato a `persistence.size`. Ogni sostituzione del pod perde la coda di inoltro e ogni lettura che conteneva. Un drain del nodo, uno sfratto, un `kubectl delete pod` e un `helm upgrade` che rinnova il pod lo sostituiscono tutti. La sostituzione perde anche ogni file di dispositivi inviato, quindi il Relay torna ai `devices` del chart, e perde il certificato client OPC UA, quindi ogni server protetto si fida di nuovo del Relay da zero. Le note di installazione stampano questo avviso. Va bene per una prova, e un Relay le cui letture contano mantiene il PVC.

Un file di dispositivi inviato vive su quello stesso volume, in `/data/pushed-devices.json` (`pushedDevicesFile` nei valori del chart). Prevale sui `devices` del chart finché esiste, attraverso riavvii, ripianificazioni e un `helm upgrade` che cambia `devices`. Il Relay registra da quale file è partito. Per tornare all'elenco del chart, cancella l'invio con `DELETE /api/fleet/{id}/config` sul Gateway mentre il Relay è connesso, e passa subito all'elenco del chart. Un invio si applica anche dal vivo, senza riavvio.

## Installa su un dispositivo con Podman Quadlet

Usa Quadlet su un dispositivo a basso costo o un PC industriale fuori da qualsiasi cluster. Trasforma il container in un vero servizio systemd. Il servizio parte all'avvio senza nessuno connesso, si riavvia se si ferma e scrive nel journal. Questa unità è stata eseguita su Podman 4.9.3, e le sue chiavi sono state controllate con il binario `quadlet` di Podman 5.8.6. Debian Bookworm include Podman 4.3, che non ha Quadlet, quindi usa Trixie o successivo.

L'unità e il suo volume dati sono in `deploy/quadlet/` nel repository di HotLoop, accanto a `devices.example.json`. Crei prima le directory:

```bash
sudo mkdir -p /etc/containers/systemd /etc/relay
```

Salvi questo come `/etc/containers/systemd/relay.container`, e cambi broker, gruppo e nodo per questa macchina:

```ini
[Unit]
Description=HotLoop Relay
Documentation=https://hotloop.io/docs/relay/reference/
After=network-online.target
Wants=network-online.target

[Container]
# Every box tracks :stable, so this line never needs editing.
Image=ghcr.io/hotloop-io/hotloop-relay:stable
AutoUpdate=registry
ContainerName=relay

# The image has no shell or curl, so the binary asks itself. A JSON array,
# not a string, because a string runs through /bin/sh -c and there isn't one.
HealthCmd=["/relay", "--healthcheck"]
HealthInterval=10s
HealthRetries=3
HealthStartPeriod=20s
Notify=healthy
# Podman 4.9 reads Notify=healthy as plain true. Without this line a broken
# release is not rolled back there.
PodmanArgs=--sdnotify=healthy

# The image digest, written by the ExecStartPre below, for the Gateway's fleet list.
EnvironmentFile=/run/relay/relay.env

Environment=HOTLOOP_EDGE_PUBLISH_BROKER=tcp://gateway.example.local:1883
Environment=HOTLOOP_EDGE_PUBLISH_GROUP=Plant1
Environment=HOTLOOP_EDGE_PUBLISH_NODE=press-line-3
# The outage queue's limit, 64 MiB.
Environment=HOTLOOP_EDGE_PUBLISH_QUEUE_MAX_BYTES=67108864
Environment=HOTLOOP_RELAY_DEVICES_FILE=/etc/relay/devices.json
# Where a pushed device file lands, instead of failing on the read-only
# mount below. It wins over the file above for as long as it exists.
Environment=HOTLOOP_RELAY_PUSHED_FILE=/data/pushed-devices.json
Environment=HOTLOOP_LOG_LEVEL=info

# Delete this line if the broker takes anonymous connections.
Secret=relay-broker-password,type=env,target=HOTLOOP_EDGE_PUBLISH_PASSWORD

Volume=/etc/relay/devices.json:/etc/relay/devices.json:ro,Z
Volume=relay-data.volume:/data

# Only reachable from this host, so /status needs no auth.
PublishPort=127.0.0.1:8081:8081

User=65532:65532
ReadOnly=true
Tmpfs=/tmp
NoNewPrivileges=true
DropCapability=all

[Service]
Restart=always
RestartSec=5
# Exit status 75 is a relay stopping because an operator approved an update.
SuccessExitStatus=75

RuntimeDirectory=relay
ExecStartPre=/bin/sh -c '/usr/bin/podman image exists ghcr.io/hotloop-io/hotloop-relay:stable || /usr/bin/podman pull ghcr.io/hotloop-io/hotloop-relay:stable'
ExecStartPre=/bin/sh -c 'echo HOTLOOP_IMAGE_DIGEST=$$(/usr/bin/podman image inspect --format "{{.Digest}}" ghcr.io/hotloop-io/hotloop-relay:stable) > /run/relay/relay.env'

# A bad image fails three healthchecks in about a minute, and then it is rolled back.
TimeoutStartSec=120

[Install]
WantedBy=multi-user.target
```

E questo come `/etc/containers/systemd/relay-data.volume`. Contiene la coda di inoltro e qualsiasi file di dispositivi inviato. È un volume con nome così sopravvive a un `podman system prune`, e così il suo proprietario corrisponde all'utente non root del container senza un chown:

```ini
[Volume]
```

Metta il file dei dispositivi in `/etc/relay/devices.json`, poi:

```bash
printf '%s' 'your-broker-password' | \
  sudo podman secret create relay-broker-password -
sudo systemctl daemon-reload
sudo systemctl start relay.service
sudo systemctl status relay.service
curl localhost:8081/status
```

Se il tuo broker accetta connessioni anonime, salta il secret ed elimina la riga `Secret=`, cosa che va bene per una rete OT isolata. Il `:Z` sul mount del file di dispositivi serve per SELinux, ed è innocuo su una distribuzione che non lo ha.

Per cambiare i dispositivi dal dispositivo stesso, modifica il file ed esegui `sudo systemctl restart relay.service`. Un file di dispositivi inviato dal Gateway non ha bisogno di nulla di tutto questo, perché si applica dal vivo. Finché un invio è presente, è ciò che il Relay esegue e da cui parte, quindi le tue modifiche al file locale hanno effetto quando cancelli l'invio con `DELETE /api/fleet/{id}/config` sul Gateway. Quando qualcosa sembra sbagliato, fai `sudo journalctl -u relay.service` prima di tutto. Il Relay dice su quale file si trova, e perché ha rifiutato un file di dispositivi o un invio, e leggerlo richiede meno tempo che dubitare del tuo JSON.

### Lascia che Podman aggiorni il Relay e torni indietro da un'immagine cattiva

L'unità segue `:stable`, e Podman la aggiorna quando il suo timer è attivo:

```bash
sudo systemctl enable --now podman-auto-update.timer
```

Quando scatta il timer, Podman scarica `:stable`, e se il digest è cambiato riavvia l'unità sulla nuova immagine. L'unità non è attiva finché non passa l'healthcheck del Relay, quindi se la nuova immagine non lo passa mai, Podman rimette la precedente e la avvia. Una versione che non riesce a partire costa qualche minuto su un dispositivo, e il Relay non resta fermo. La coda di inoltro e un file di dispositivi inviato vivono sul volume dati, che una nuova immagine non tocca. L'elenco della flotta del Gateway mostra versione e digest dell'immagine di ogni Relay e registra una riga quando uno cambia.

Podman aggiorna ogni container etichettato sulla macchina quando gira, non solo questo. Un sito che vuole che una persona dica quando ha due opt-in, entrambi in `deploy/quadlet/`. `relay-hold.conf` trattiene gli aggiornamenti finché un amministratore sul Gateway non li approva con `POST /api/fleet/{id}/update`, e richiede il timer spento per l'intera macchina. `update-window.conf` lascia scattare il timer solo in una finestra, come la domenica alle 03:00. Il Gateway elenca cosa esegue ora ogni Relay. Il blocco è stato eseguito con un vero aggiornamento trattenuto per 30 secondi e poi accettato con l'approvazione, e la pagina di riferimento, [Aggiornare un Relay](/it/relay/reference/#aggiornare-un-relay), ha tutto ciò che fa e non può fare.

## Gestisci ogni Relay da un solo Gateway

La gestione della flotta è attiva per impostazione predefinita nel Gateway. Senza `HOTLOOP_FLEET_BROKER`, ascolta sul broker integrato del Gateway stesso, quindi un Relay puntato al Gateway compare senza configurare nulla. Per usare un altro broker, punta `HOTLOOP_FLEET_BROKER` al broker su cui pubblicano i Relay, con `HOTLOOP_FLEET_USER`, `HOTLOOP_FLEET_PASSWORD` e `HOTLOOP_FLEET_TLS` se servono. Il chart del Gateway non ha valori di flotta propri, quindi vanno nel suo `extraEnv`:

```yaml
extraEnv:
  - name: HOTLOOP_FLEET_ENABLED
    value: "true"
  - name: HOTLOOP_FLEET_BROKER
    value: tcp://gateway.plant.local:1883
```

Poi registra ogni Relay per gruppo e nodo. Un Relay che compare sul broker diventa membro della flotta quando lo registri. Fai `POST` di questo a `/api/fleet` come utente con `fleet.write`:

```json
{
  "id": "press-line-3",
  "name": "Press line 3",
  "group": "Plant1",
  "nodeId": "press-line-3",
  "statusUrl": "http://press-line-3.hotloop.svc:8081"
}
```

`statusUrl` è facoltativo. Senza, il Gateway sa se è online o offline dai birth e death. Con, il Gateway interroga anche il `/status` del Relay per profondità della coda e numero di dispositivi. Un Relay che non raggiunge risulta irraggiungibile, mai come uno zero sano. L'unità Quadlet qui sopra pubblica la 8081 su `127.0.0.1`. Cambia `PublishPort=` perché un Gateway su un altro dispositivo raggiunga `/status`, e allora lo raggiunge anche chiunque sia su quella rete.

Da quel momento il Gateway segue il Relay. Può inviare `POST /api/fleet/{id}/rebirth`, `POST /api/fleet/{id}/restart`, `POST /api/fleet/{id}/update` o `POST /api/fleet/{id}/config`. Quest'ultimo è l'invio, disponibile dalla 4.17.0 e applicato dal vivo dalla 4.18.10. `DELETE /api/fleet/{id}/config` cancella un invio, e il Relay torna subito al suo file locale. Guidi tutto questo tramite l'API e MCP. Prima di fare affidamento su qualcosa di tutto ciò, chiudi la ACL del broker in modo che solo il Gateway possa pubblicare comandi e file di dispositivi. [La panoramica](/it/relay/overview/#chi-può-comandarlo) spiega perché.

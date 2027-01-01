---
title: "Installare HotLoop Flow con Podman o Helm"
description: "Eseguire HotLoop Flow con Podman o Quadlet, su Kubernetes con Helm o dal sorgente. Parte bloccato: si imposta prima una password di amministratore."
sidebar:
  label: "Installazione"
---

Metti HotLoop Flow in funzione su un dispositivo o su un intero cluster, con l'account amministratore e il segreto delle credenziali già impostati. HotLoop Flow {{flow}} è la versione attuale. Viene distribuito come `ghcr.io/hotloop-io/hotloop-flow:{{flow}}`, un'immagine per amd64 e arm64 (quella amd64 pesava 45.64 MB secondo Podman alla 2.8.0), più un chart Helm e il sorgente per compilarlo da solo.

L'immagine è distroless, gira come utente non root e non contiene alcuna shell, quindi chi non dovrebbe esserci non ha nulla a cui accedere. Scegli il tuo percorso: Podman per un dispositivo, Quadlet per farne un servizio, Helm per un cluster.

Flow parte bloccato. Ha bisogno di un account amministratore, perché un flusso può eseguire comandi. Ha bisogno anche di un segreto delle credenziali, che cifra ogni password di broker e database salvata con i tuoi flussi. Ogni percorso qui sotto imposta entrambi.

Il contesto e i fili durevoli stanno in un file SQLite, `state.db`, sul volume dati, quindi un riavvio li conserva. Tieni quel volume. Con `persistence.enabled` a false nel chart, sopravvive al riavvio di un container ma non alla sostituzione di un pod.

## Podman

Prima genera un hash della password. L'immagine non ha shell, quindi l'hash è un sottocomando del binario stesso. Rifiuta qualsiasi password sotto gli otto caratteri.

```bash
podman run --rm ghcr.io/hotloop-io/hotloop-flow:{{flow}} hash-password -password 'something-long'
```

Poi si crea il segreto per le credenziali e lo si salva in un posto dove lo si ritroverà fra un anno:

```bash
openssl rand -hex 32
```

Poi avvialo. Metti entrambi i valori tra apici singoli. Un hash bcrypt è pieno di simboli del dollaro, e altrimenti la tua shell li interpreterebbe.

```bash
podman run -d --name hotloop-flow -p 1880:1880 -v hotloop-flow-data:/data \
  -e HOTLOOP_FLOW_ADMIN_USER=admin \
  -e HOTLOOP_FLOW_ADMIN_PASSWORD_HASH='<the hash>' \
  -e HOTLOOP_FLOW_CREDENTIAL_SECRET='<the secret>' \
  ghcr.io/hotloop-io/hotloop-flow:{{flow}}
```

Aprire `http://localhost:1880/` e accedere come `admin`. `/health` risponde con la versione appena il processo è attivo, e `/ready` dice se il runtime è partito davvero.

Conserva quel segreto. Tutto ciò che Flow cifra sul volume si legge solo con quello. Ricrea il container con uno diverso e ogni password di broker salvata è persa. Sembra un avvio pulito finché MQTT non smette di autenticarsi.

## Quadlet

Per un servizio che parte all'avvio e si riavvia da solo. Richiede Podman 4.4 o successivo. Mettere i segreti in un file leggibile solo da chi lo ha creato:

```bash
mkdir -p ~/.config/hotloop-flow ~/.config/containers/systemd
umask 077
cat > ~/.config/hotloop-flow/hotloop-flow.env <<'EOF'
HOTLOOP_FLOW_ADMIN_USER=admin
HOTLOOP_FLOW_ADMIN_PASSWORD_HASH=<the hash>
HOTLOOP_FLOW_CREDENTIAL_SECRET=<the secret>
EOF
```

Poi si descrive il container a systemd. Salvare questo come `~/.config/containers/systemd/hotloop-flow.container`:

```ini
[Unit]
Description=HotLoop Flow
After=network-online.target
Wants=network-online.target

[Container]
Image=ghcr.io/hotloop-io/hotloop-flow:{{flow}}
ContainerName=hotloop-flow
PublishPort=1880:1880
Volume=hotloop-flow-data:/data
EnvironmentFile=%h/.config/hotloop-flow/hotloop-flow.env

[Service]
Restart=always

[Install]
WantedBy=default.target
```

```bash
systemctl --user daemon-reload
systemctl --user start hotloop-flow
```

Un servizio utente parte all'avvio e sopravvive alla tua sessione quando il lingering è attivo per il tuo account: `loginctl enable-linger`. Con il lingering attivo, continua a funzionare dopo il logout e dopo un riavvio.

## Helm

Il chart funziona su qualsiasi Kubernetes, k3s compreso.

```bash
helm repo add hotloop-flow https://hotloop.io/hotloop-flow/
helm install line3-flows hotloop-flow/hotloop-flow
```

Il chart genera la password amministratore e il segreto delle credenziali alla prima installazione. A ogni aggiornamento li rilegge dal Secret esistente, così le credenziali salvate restano leggibili. Le note di installazione indicano come leggere la password. Per la versione qui sopra:

```bash
kubectl get secret line3-flows-auth -o jsonpath='{.data.admin-password}' | base64 -d
kubectl port-forward svc/line3-flows 1880:8080
```

L'utente è `admin`.

Una release è un'istanza, e il chart fissa `replicaCount: 1`, che mantiene una sola fonte di verità per l'istanza. Ogni istanza custodisce lo stato dei flussi e le connessioni attive verso broker e PLC. Due pod dietro lo stesso Service si iscriverebbero entrambi e scriverebbero entrambi, e InfluxDB salverebbe ogni lettura due volte. Per eseguirne di più, installa un'altra release con i suoi flussi. Due release possono anche condividere un lavoro, con un lease che permette a una sola alla volta di scrivere sugli impianti, come in [una standby a caldo con lease](/it/flow/failover/).

È anche piccolo. Il `resources.preset` predefinito è `small`, che richiede 10m di CPU e 64Mi di memoria. Il processo di Flow ha misurato 16.6 MiB residenti a riposo, quindi si schedula su un nodo edge con 64Mi di margine. La richiesta predefinita di 512Mi del chart node-red lì resterebbe in Pending.

Il pod gira come uid 65532 su un filesystem root in sola lettura, senza escalation di privilegi, con seccomp `RuntimeDefault` e ogni capability Linux rimossa, discovery compresa.

Il chart ha tre modalità di rete:

| Modalità | Che cosa ottiene | Istanze per nodo |
|---|---|---|
| `cluster` | Un ClusterIP, e ciò che il cluster instrada. Il predefinito, e la risposta giusta a meno che non serva il livello 2. | Illimitate |
| `host` | Le interfacce, la tabella ARP e il dominio di broadcast dell'host. | Una, perché la porta è del nodo |
| `macvlan` | Un proprio MAC e IP sulla VLAN di destinazione, sul segmento dei PLC. Richiede Multus. | Illimitate |

`macvlan` è il motivo per cui esistono le modalità, perché un pod che vede solo ciò che il cluster gli instrada non può scansionare una rete di PLC. Ogni istanza ha un proprio indirizzo, quindi le istanze condividono un segmento senza conflitti di porte. Il [README di Flow](https://github.com/HotLoop-io/hotloop-flow#deploying-on-kubernetes) descrive per intero le modalità e i profili di risorse.

:::note[Dove è stato eseguito il chart]
Il chart è stato installato e provato su un cluster k3s a quattro nodi, nella modalità di rete `cluster` predefinita. La prova ha coperto l'accesso, un flusso distribuito tramite l'API, quel flusso che sopravvive al riavvio di un pod, gli aggiornamenti e un deploy dall'App Store EmberNET tramite Fleet. Le modalità `host` e `macvlan` si generano, superano il lint, vengono rifiutate se configurate male e sono state eseguite su hardware reale (2026-11-17).
:::

## Una VLAN per scheda

Una scheda, un sottoflusso o un singolo nodo può legare le proprie connessioni a un'interfaccia di rete. Un solo Flow può quindi tenere una scheda per ogni macchina su un dispositivo la cui unica porta trasporta una VLAN per ciascuna, anche quando ogni VLAN ha la stessa subnet e gli stessi indirizzi di dispositivo. Su una scheda, imposta la variabile d'ambiente `FLOW_NETWORK_INTERFACE` e ogni nodo client al suo interno la eredita. Il nodo `modbus-server` ha lo stesso campo, così due server possono restare in ascolto sullo stesso indirizzo e sulla stessa porta, uno per VLAN.

Il pod deve vedere l'interfaccia VLAN, quindi eseguilo con la rete dell'host: `network.mode: host` nel chart, o `Network=host` in un'unità Quadlet. Legare un socket a un'interfaccia non richiede alcuna capability su Linux 5.7 e successivi. Su un kernel più vecchio serve `CAP_NET_RAW`, e il valore di chart `bindToInterface.netRaw` (predefinito `false`) aggiunge quella sola capability e nient'altro. La prova di laboratorio ha usato due network namespace che condividono `192.168.1.0/24`.

## Dall'App Store EmberNET

Eseguire Flow non richiede alcun passaggio su EmberNET. Il chart porta le etichette che cerca l'App Store EmberNET, quindi se usi già EmberCORE, Flow è nel suo catalogo e compare come riquadro.

Per un tenant sul proprio cluster, EmberCORE lo distribuisce tramite Fleet, che richiede EmberCORE 4.9.37 o successivo. Il chart applica le etichette tenant di EmberCORE a tutto ciò che crea.

Il riquadro distribuito mostra il nome e l'icona giusti. Il pod e il Service portano l'annotazione `embernet.ai/app-icon`, che per impostazione predefinita punta all'icona del chart, così EmberCORE non deve mai indovinare un'icona dal nome della release. Imposta `embernet.appIcon` per usare la tua e servila con `Access-Control-Allow-Origin`, altrimenti il riquadro resta vuoto. L'etichetta `embernet.ai/app-name` è il nome del chart. L'istanza sta in `app.kubernetes.io/instance` e nel nome del Service, e nessun selettore è cambiato, quindi aggiornare sul posto non dà problemi.

Le [note di rilascio](https://hotloop.io/releases/flow/) hanno ogni versione fino alla 0.1.0.

## Dal sorgente

Servono Go e Node. L'editor viene compilato per primo e incorporato nel binario con `go:embed`, quindi ogni binario prodotto da una build Go contiene l'editor.

```bash
git clone https://github.com/HotLoop-io/hotloop-flow.git
cd hotloop-flow
(cd web && npm ci && npm run build)
go build -o hotloop-flow ./cmd/hotloop-flow
```

La directory dati predefinita è `/data`, adatta a un container. Sul tuo portatile, puntala altrove:

```bash
export HOTLOOP_FLOW_DATA_DIR=./data
export HOTLOOP_FLOW_ADMIN_USER=admin
export HOTLOOP_FLOW_ADMIN_PASSWORD_HASH="$(./hotloop-flow hash-password -password 'something-long')"
export HOTLOOP_FLOW_CREDENTIAL_SECRET='<the secret>'
./hotloop-flow
```

## Se si arriva da Emberwire 0.1.0

La 2.x è una rottura netta rispetto alla 0.1.0. Le variabili `EMBERWIRE_*` ora sono `HOTLOOP_FLOW_*`. I due tipi di nodo di configurazione database sono `hotloop-flow-influxdb` e `hotloop-flow-postgres`, i moduli WASM esportano `hotloop_flow_*`, le metriche sono `hotloop_flow_*` e l'header di deploy è `HotLoop-Flow-Deployment-Rev`.

Flow non può leggere un file di credenziali della 0.1.0. All'avvio nomina il file, dice che l'ha scritto Emberwire e ti indica di spostarlo e di inserire di nuovo le credenziali. L'immagine 0.1.0 è ancora a `ghcr.io/embernet-ai/emberwire:0.1.0`, e le [note di rilascio](https://hotloop.io/releases/flow/) elencano ogni modifica incompatibile.

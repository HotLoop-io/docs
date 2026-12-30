---
title: "Installare HotLoop Flow con Podman o Helm"
description: "Eseguire HotLoop Flow con Podman o Quadlet, su Kubernetes con Helm o dal sorgente. Parte bloccato: si imposta prima una password di amministratore."
sidebar:
  label: "Installazione"
---

HotLoop Flow {{flow}} è la versione attuale. Viene distribuito come `ghcr.io/hotloop-io/hotloop-flow:{{flow}}`, un'immagine per amd64 e arm64 (quella amd64 misurava 45.64 MB secondo Podman nella 2.8.0), più un chart Helm e il sorgente da compilare in proprio. 2.9.0, 2.9.1, 2.10.0, 2.11.0, 2.12.0, 2.13.0, 2.14.0, 2.15.0, 2.16.0, 2.16.2, 2.16.3, 2.16.4, 2.16.5, 2.16.6, 2.18.7, 2.19.0, 2.20.0 e 2.22.0 sono solo amd64, mentre 2.10.2, 2.11.1, 2.12.1, 2.13.1, 2.14.1, 2.15.1, 2.16.1, 2.18.8, 2.19.1, 2.20.1 e 2.23.1 sono compilate per amd64 e arm64 (la 2.10.1 ha un chart ma nessuna immagine, quindi non va mai fissata), perciò una scheda o una macchina arm64 rimasti alla 2.13.1 possono passare alla 2.23.1. L'immagine è distroless, gira come utente non root e non ha una shell, quindi non c'è nulla in cui entrare, né per chi la usa né per chi non dovrebbe essere lì. In questa pagina non c'è un percorso Docker o Compose: Podman per una macchina, Quadlet per farne un servizio, Helm per un cluster.

Flow parte bloccato. Rifiuta di girare senza un account amministratore, perché un flusso può eseguire comandi. E rifiuta di girare senza un segreto per le credenziali, che cifra ogni password di broker e database salvata con i flussi. Tutti i percorsi qui sotto impostano entrambi.

Dalla 2.2.0 il contesto e i collegamenti durevoli stanno in un file SQLite, `state.db`, sul volume dei dati, quindi un riavvio non li cancella più. Conservare quel volume. Con `persistence.enabled` impostato a false nel chart, sopravvive al riavvio di un container ma non alla sostituzione di un pod.

## Podman

Per prima cosa si crea un hash della password. L'immagine non ha una shell, quindi l'hash è un sottocomando del binario stesso, e rifiuta qualsiasi cosa sotto gli otto caratteri.

```bash
podman run --rm ghcr.io/hotloop-io/hotloop-flow:{{flow}} hash-password -password 'something-long'
```

Poi si crea il segreto per le credenziali e lo si salva in un posto dove lo si ritroverà fra un anno:

```bash
openssl rand -hex 32
```

Poi lo si esegue. Entrambi i valori vanno fra apici singoli, perché un hash bcrypt è pieno di simboli del dollaro che altrimenti la shell si mangia.

```bash
podman run -d --name hotloop-flow -p 1880:1880 -v hotloop-flow-data:/data \
  -e HOTLOOP_FLOW_ADMIN_USER=admin \
  -e HOTLOOP_FLOW_ADMIN_PASSWORD_HASH='<the hash>' \
  -e HOTLOOP_FLOW_CREDENTIAL_SECRET='<the secret>' \
  ghcr.io/hotloop-io/hotloop-flow:{{flow}}
```

Aprire `http://localhost:1880/` e accedere come `admin`. `/health` risponde con la versione appena il processo è attivo, e `/ready` dice se il runtime è partito davvero.

Conservare quel segreto. Tutto ciò che Flow cifra sul volume si legge solo con esso. Ricreando il container con un altro segreto, ogni password di broker salvata va persa, e sembra un avvio pulito fino al momento in cui MQTT smette di autenticarsi.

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

Un servizio utente parte all'avvio, e sopravvive alla fine della sessione, solo se il lingering è attivo per l'account: `loginctl enable-linger`. Saltando questo passaggio funziona benissimo fino alla disconnessione o al riavvio della macchina.

## Helm

Il chart funziona su qualsiasi Kubernetes, k3s compreso.

```bash
helm repo add hotloop-flow https://hotloop.io/hotloop-flow/
helm install line3-flows hotloop-flow/hotloop-flow
```

Il chart genera la password di amministratore e il segreto delle credenziali alla prima installazione, e legge entrambi dal Secret esistente a ogni aggiornamento, così un aggiornamento non ruota mai il segreto sotto le credenziali salvate. Le note di installazione stampano come leggere la password. Per la versione qui sopra:

```bash
kubectl get secret line3-flows-auth -o jsonpath='{.data.admin-password}' | base64 -d
kubectl port-forward svc/line3-flows 1880:8080
```

L'utente è `admin`. Prima della 2.0.2 quella password generata non funzionava mai, perché l'hash controllato dall'applicazione era stato ricavato da una password casuale diversa da quella salvata dal chart. Aggiornare una versione installata in quel modo lo corregge sul posto, e né la password né il segreto delle credenziali cambiano.

Una versione è un'istanza, e il chart fissa `replicaCount: 1`, il che mantiene un'unica fonte di verità per l'istanza. Ogni istanza tiene lo stato dei flussi e connessioni vive con broker e PLC. Due pod dietro un solo Service si sottoscriverebbero e scriverebbero entrambi, e InfluxDB salverebbe in silenzio ogni lettura due volte. Per farne girare di più si installa un'altra versione con i propri flussi. Due versioni possono anche condividere un compito, con un lease che lascia scrivere sull'apparecchiatura una sola alla volta: [uno standby caldo con lease](/it/flow/failover/).

È piccolo anche questo. Il `resources.preset` predefinito è `small`, che richiede 10m di CPU e 64Mi di memoria. Il processo di Flow ha misurato 16.6 MiB residenti a riposo, quindi viene pianificato su un nodo edge con 64Mi liberi, dove la richiesta predefinita di 512Mi del chart node-red resterebbe in Pending.

Il pod gira con uid 65532 su un filesystem root in sola lettura, senza escalation dei privilegi, con seccomp `RuntimeDefault` e ogni capability di Linux rimossa, discovery compresa. Fino alla 2.0.4 il chart aggiungeva `NET_RAW` e `NET_ADMIN` ogni volta che la discovery era attiva, per scansioni ARP che nessuno ha mai scritto. La 2.0.5 ha smesso, e non serve cambiare nulla di ciò che si è impostato.

Il chart ha tre modalità di rete:

| Modalità | Che cosa ottiene | Istanze per nodo |
|---|---|---|
| `cluster` | Un ClusterIP, e ciò che il cluster instrada. Il predefinito, e la risposta giusta a meno che non serva il livello 2. | Illimitate |
| `host` | Le interfacce, la tabella ARP e il dominio di broadcast dell'host. | Una, perché la porta è del nodo |
| `macvlan` | Un proprio MAC e IP sulla VLAN di destinazione, sul segmento dei PLC. Richiede Multus. | Illimitate |

`macvlan` è il motivo per cui le modalità esistono, perché scansionare una rete di PLC non ha senso da un pod che vede solo ciò che il cluster gli instrada. È sicuro con più istanze e sta proprio su quel segmento, senza collisioni di porte perché ogni istanza ha il proprio indirizzo. Il [README di Flow](https://github.com/HotLoop-io/hotloop-flow#deploying-on-kubernetes) copre per intero le modalità e i preset di risorse.

:::note[Dove è stato eseguito il chart]
Il chart è stato installato e messo alla prova su un cluster k3s a quattro nodi, nella modalità di rete `cluster` predefinita: accesso, un flusso rilasciato tramite l'API, quel flusso che sopravvive al riavvio di un pod, aggiornamenti e un rilascio dall'App Store EmberNet tramite Fleet. Le modalità `host` e `macvlan` vengono renderizzate, passano il lint e vengono rifiutate se configurate male, e sono state eseguite su hardware reale (2026-11-17).
:::

## Una VLAN per scheda

La 2.9.0 permette a una scheda, a un sottoflusso o a un singolo nodo di legare le proprie connessioni a un'interfaccia di rete, così un solo Flow può tenere una scheda per ogni macchina su un apparato la cui unica porta porta una VLAN per ciascuna, anche quando ogni VLAN ha la stessa sottorete e gli stessi indirizzi dei dispositivi. Il modo per scheda è la variabile d'ambiente `FLOW_NETWORK_INTERFACE` sulla scheda, e ogni nodo client al suo interno la eredita. La 2.9.1 aggiunge lo stesso campo al nodo `modbus-server`, così due server possono ascoltare sullo stesso indirizzo e sulla stessa porta, uno per VLAN.

Il pod deve vedere l'interfaccia della VLAN, quindi va eseguito con la rete dell'host: `network.mode: host` nel chart, o `Network=host` in un'unità Quadlet. Legare un socket a un'interfaccia non richiede alcuna capability su Linux 5.7 e successivi. Su un kernel più vecchio richiede `CAP_NET_RAW`, e il valore del chart `bindToInterface.netRaw` (predefinito `false`) aggiunge quell'unica capability e nient'altro. È stato provato in un laboratorio di due namespace di rete che condividono `192.168.1.0/24`, e nulla è girato sulla rete di un impianto.

## Dall'App Store EmberNet

Non serve, e per far girare Flow non c'è alcun passaggio EmberNet da nessuna parte. Ma il chart porta le etichette che l'App Store EmberNet cerca, quindi chi usa già EmberCORE trova Flow nel suo catalogo come tessera.

Per un tenant sul proprio cluster, EmberCORE lo rilascia tramite Fleet, che richiede EmberCORE 4.9.37 o successivo. Le versioni precedenti creavano un bundle Fleet che non installava nulla. Dalla Flow 2.0.3 il chart mette le etichette di tenant di EmberCORE su tutto ciò che crea.

Dalla 2.0.4 la tessera distribuita mostra correttamente nome e icona. Il pod e il Service portano l'annotazione `embernet.ai/app-icon`, che per impostazione predefinita è l'icona del chart stesso, così EmberCORE smette di indovinare un'icona dal nome della versione, che non corrispondeva mai. Impostare `embernet.appIcon` per usare la propria, e servirla con `Access-Control-Allow-Origin`, altrimenti la tessera resta vuota. L'etichetta `embernet.ai/app-name` è ora il nome del chart, non il nome della versione. L'istanza resta in `app.kubernetes.io/instance` e nel nome del Service, e nessun selettore è cambiato, quindi aggiornare sul posto va bene.

Le [note di rilascio](https://hotloop.io/releases/flow/) hanno ogni versione fino alla 0.1.0.

## Dal sorgente

Servono Go e Node. L'editor viene compilato per primo e incorporato nel binario con `go:embed`, quindi una build Go senza di esso fallisce per un pattern mancante invece di consegnare un binario senza editor.

```bash
git clone https://github.com/HotLoop-io/hotloop-flow.git
cd hotloop-flow
(cd web && npm ci && npm run build)
go build -o hotloop-flow ./cmd/hotloop-flow
```

La directory dei dati predefinita è `/data`, che va bene in un container e probabilmente non è ciò che si vuole su un portatile, quindi puntarla altrove:

```bash
export HOTLOOP_FLOW_DATA_DIR=./data
export HOTLOOP_FLOW_ADMIN_USER=admin
export HOTLOOP_FLOW_ADMIN_PASSWORD_HASH="$(./hotloop-flow hash-password -password 'something-long')"
export HOTLOOP_FLOW_CREDENTIAL_SECRET='<the secret>'
./hotloop-flow
```

## Se si arriva da Emberwire 0.1.0

La 2.x è una rottura netta: la 0.1.0 non aveva utenti da rompere, e uno strato di compatibilità senza utenti è solo un posto dove vivono i bug. Le variabili `EMBERWIRE_*` ora sono `HOTLOOP_FLOW_*`, i due tipi di nodo di configurazione del database sono `hotloop-flow-influxdb` e `hotloop-flow-postgres`, i moduli WASM esportano `hotloop_flow_*`, le metriche sono `hotloop_flow_*` e l'intestazione di rilascio è `HotLoop-Flow-Deployment-Rev`.

Un file di credenziali della 0.1.0 non può essere letto. Dalla 2.0.1 Flow lo dice all'avvio: nomina il file, dice che l'ha scritto Emberwire e indica di metterlo da parte e inserire di nuovo le credenziali. L'immagine 0.1.0 è ancora a `ghcr.io/embernet-ai/emberwire:0.1.0`, e le [note di rilascio](https://hotloop.io/releases/flow/) elencano ogni rottura.

---
title: "Distribuzione di Flow"
description: "Flow su Kubernetes con Helm, su una macchina con Podman e Quadlet, o con un semplice podman run, più i backup e l'unico segreto da non perdere mai."
---

Tre modi per entrare, tutti con la stessa immagine, `ghcr.io/hotloop-io/hotloop-flow`, compilata per amd64 e arm64:

| Avete | Usate |
|---|---|
| Un cluster Kubernetes, compreso k3s su una scheda ARM | [Helm](#kubernetes) |
| Una macchina Linux con systemd | [Podman con Quadlet](#podman-con-quadlet) |
| Dieci minuti e curiosità | [`podman run`](#podman-run) |

Nessun file Docker Compose, e non ce ne sarà uno. Quadlet affida il container a systemd. Systemd sa già riavviare le cose, ordinarle dopo la rete e tenerne i log. Un secondo supervisore sopra è solo un'altra cosa che può essere ferma quando ti serve.

## Cosa serve a ogni installazione

Qualunque strada scegliate, Flow non si avvia senza tre cose:

- **Un account amministratore.** Un nome utente e un **hash bcrypt** della sua password, mai la password stessa, e `hotloop-flow hash-password -password '...'` ne produce uno. L'immagine può eseguirlo per te. Tutto ciò che non è un hash bcrypt è un errore all'avvio, quindi una password in chiaro non finisce mai per caso in un file di configurazione.
- **Un segreto delle credenziali.** Cifra ogni password di broker e ogni accesso a database che i vostri flussi contengono. **Se lo perdete, quelle credenziali sono perse**, e sembra un avvio perfettamente pulito finché MQTT non smette di autenticarsi. Generatelo una volta, conservatelo in un posto che sopravviva alla macchina e non lasciate che nulla lo rigeneri.
- **Un posto dove viva `/data`.** Lì vanno flussi, credenziali e tre generazioni di backup. Un container senza volume funziona fino al riavvio.

Il contesto (di flusso, globale e di nodo) è conservato in un file SQLite, `state.db`, su quello stesso volume. Sopravvive a un riavvio in qualunque modo tu faccia il deploy. Così anche le code dei fili durevoli. Un container senza volume conserva il contesto solo finché il container non viene sostituito. Cosa viene scritto, quanto spesso e quanto costa a una scheda flash è in [Stato durevole, misurato](/it/flow/durable-state/).

---

## Kubernetes

```bash
helm repo add hotloop-flow https://hotloop.io/hotloop-flow/
helm install line3-flows hotloop-flow/hotloop-flow
```

Questa è l'intera installazione, su qualsiasi cluster. Il chart genera la password amministratore e il segreto delle credenziali alla prima installazione. Salva entrambi in un Secret che porta il nome della release. Rileggi la password con:

```bash
kubectl get secret line3-flows-auth -o jsonpath='{.data.admin-password}' | base64 -d
```

**Negli aggiornamenti legge entrambi da quel Secret invece di crearne di nuovi.** Così ogni credenziale sul PVC resta leggibile dopo un aggiornamento.

Per sceglierle voi:

```bash
helm install line3-flows hotloop-flow/hotloop-flow \
  --set auth.passwordHash="$(podman run --rm ghcr.io/hotloop-io/hotloop-flow:2.23.2 hash-password -password 'something-long')" \
  --set hotloopFlow.credentialSecret="$(openssl rand -hex 32)"
```

`auth.password` accetta una password in chiaro e ne calcola l'hash all'installazione, se preferite. `auth.passwordHash` prevale quando sono impostate entrambe.

### Un'istanza, un pod

Multi-istanza significa più **release**, non più repliche, e il chart fissa `replicaCount: 1`, che mantiene una sola fonte di verità per l'istanza. Flow tiene lo stato dei flussi e le connessioni aperte verso broker e PLC. Due pod dietro lo stesso Service si iscriverebbero entrambi e scriverebbero entrambi, e il tuo storico riceverebbe tutto due volte. Ti serve di più? Installa una seconda release con i suoi flussi.

### Risorse

Preset, non numeri grezzi. `resources.preset` è `small` (il valore predefinito), `medium`, `large` o `custom`:

| Preset | Richieste | Limiti |
|---|---|---|
| `small` | 10m CPU, 64Mi | 500m CPU, 256Mi |
| `medium` | 50m CPU, 128Mi | 1 CPU, 512Mi |
| `large` | 200m CPU, 512Mi | 2 CPU, 2Gi |

A riposo, il processo occupa circa 16.6 MiB residenti (metodo e comando in [docs/bench/](/it/flow/benchmarks/#memoria)). Quindi `small` si schedula su un nodo edge con 64Mi di margine.

Flow legge il limite di memoria del container all'avvio e chiede al runtime Go di tenere l'heap sotto l'85% di quel limite. Il garbage collector lavora di più man mano che l'heap si avvicina al limite, invece di lasciare che l'heap raddoppi e venga terminato. Il log lo segnala all'avvio (`memory limit for the collector`). Se imposti tu `GOMEMLIMIT`, vince quello. Il limite deve lasciare spazio a ciò che è vivo. Un file di flussi di circa 13,000 nodi occupa circa 800 MiB, quindi dimensiona un impianto di quella taglia a 3Gi o più con `custom`.

### Modalità di rete

Ecco perché Flow si guadagna un posto in un impianto industriale. Un motore di flussi che vede solo ciò che il cluster gli instrada non può fare l'inventario di un segmento OT.

| `network.mode` | Cosa ottiene | Istanze per nodo |
|---|---|---|
| `cluster` | ClusterIP. Ciò che il cluster instrada. Il valore predefinito, e la risposta giusta a meno che non serva L2. | illimitate |
| `host` | Le interfacce, la tabella ARP e il dominio di broadcast del nodo. | una, la porta è quella del nodo |
| `macvlan` | Il suo **MAC e IP propri** sulla VLAN di destinazione, direttamente sul segmento con i PLC. Richiede Multus. | illimitate |

`macvlan` è la scelta per più istanze su un nodo **e** sul segmento OT. Non ci sono conflitti di porte, perché ogni istanza ha il suo indirizzo. Imposta `network.macvlan.master` sull'interfaccia del nodo su quella VLAN e compila `network.macvlan.ipam`.

### Cosa può fare il pod

Distroless non root come uid 65532, filesystem root in sola lettura, nessuna escalation di privilegi, seccomp `RuntimeDefault`, ogni capability rimossa. La discovery è inclusa. `scan` apre solo connessioni TCP, che non richiedono alcuna capability, e completa l'handshake invece di lasciare connessioni semiaperte su un PLC.

Un solo valore aggiunge una capability, e solo quando lo imposti: `bindToInterface.netRaw`. Un nodo può legare le sue connessioni a un'interfaccia di rete (`SO_BINDTODEVICE`), per un dispositivo la cui porta trasporta una VLAN per macchina, con la stessa subnet su tutte. Su Linux 5.7 e successivi non serve alcuna capability e il valore resta `false`. Su un kernel più vecchio serve `CAP_NET_RAW`. Impostalo a `true` e il pod aggiunge quella sola capability, con tutte le altre ancora rimosse. Il pod deve anche vedere le interfacce dell'host, cioè `network.mode: host`. Come una scheda sceglie la sua interfaccia è in node-red-types.md.

### Impianti con una VLAN per macchina

Un dispositivo, una porta, una VLAN per ogni essiccatore, ogni VLAN con la stessa `192.168.1.0/24` e gli stessi indirizzi di dispositivo. Esegui un solo Flow con `network.mode: host` e dai alla scheda di ogni essiccatore la variabile d'ambiente `FLOW_NETWORK_INTERFACE` (`enp2s0.14`, `enp2s0.15` e le altre). Ogni client su quella scheda raggiunge allora solo la propria VLAN. Con Podman e Quadlet, `Network=host`, e `AddCapability=NET_RAW` solo su un kernel precedente alla 5.7. I dettagli, l'ordine in cui un nodo sceglie la sua interfaccia e ciò che è stato provato sono in node-red-types.md.

### Accesso dalla dashboard EmberCORE

Quando la dashboard distribuisce Flow dall'App Store, passa al chart la sua chiave pubblica (`embernetSignin.publicKey`). Da lì in poi la dashboard è la via d'accesso. Mette un token firmato da lei in `X-Embernet-Assertion` su ogni richiesta che inoltra, websocket dell'editor compreso. Flow verifica quattro cose con quella chiave: la firma (ES256), l'emittente (`embernet-dashboard`), che sia stato creato per questa app in questo tenant e la scadenza. L'audience è `<tenant>/<release>`, quindi un token per un'altra app qui non apre nulla. La scadenza è di circa un minuto, quindi non c'è nulla da revocare e un ruolo cambiato nella dashboard vale dalla richiesta successiva.

Il permesso arriva dalla mappa dei ruoli del tenant nella dashboard. `*` è accesso completo. `read` è sola lettura: copre i flussi, la palette, le impostazioni e lo stato, senza poter cambiare nulla, senza log dei deploy e senza inject. Un ruolo che non sia né l'uno né l'altro, o nessuno, non ha accesso. Chi entra così compare nel log dei deploy e nel registro di audit come `dashboard:<email>`.

Disattivato finché non imposti la chiave. Senza chiave, Flow ignora l'header e si comporta come sempre. Con una chiave, un token sbagliato viene rifiutato del tutto e nient'altro nella richiesta lo salva. Il login amministratore e i token bearer continuano a funzionare accanto, come accesso di emergenza per il personale e l'automazione. L'editor mostra «Aprilo dalla dashboard EmberCORE» al posto del proprio modulo di accesso (`embernetSignin.hideLoginForm`).

Su un pod che gestisci tu, monta il PEM e imposta `HOTLOOP_FLOW_ASSERTION_PUBLIC_KEY_FILE` e `HOTLOOP_FLOW_ASSERTION_AUDIENCE`. Flow rifiuta di partire con una chiave che non riesce a leggere o senza audience.

### I valori che toccherete davvero

| Valore | Predefinito | A cosa serve |
|---|---|---|
| `image.tag` | la versione dell'app del chart | Fissatela. Il tag esplicito è il meccanismo di aggiornamento. |
| `persistence.size`, `persistence.storageClass` | `2Gi`, predefinito del cluster | Dove vive `/data`. |
| `store.context.persist`, `store.context.flushInterval` | attivo, `30s` | Il contesto tra i riavvii, e quanto aspetta un valore modificato prima di essere scritto. Un kill -9 perde quel tanto. |
| `store.durable.maxBytes`, `store.durable.ackFlush` | 256 MiB, `100ms` | La quota su disco dei fili durevoli, e quanto aspetta un messaggio consegnato prima di essere segnato come completato. |
| `store.synchronous` | `normal` | `full` esegue fsync a ogni commit. Più sicuro contro un'interruzione di corrente, più duro per la scheda. |
| `trace.enabled`, `trace.perSecond` | attivo, `1000` | Il tracciamento dei messaggi, ciò che sta dietro il clic su un messaggio di debug per vedere dove è andato. `perSecond` limita i nuovi tracciamenti al secondo così una linea veloce non ne paga il prezzo; `0` traccia ogni messaggio. |
| `trace.traces`, `trace.maxHops`, `trace.maxMessageBytes`, `trace.maxBytes` | `256`, `512`, `16384`, `16777216` | Quanto tracciamento viene conservato, in memoria, e mai di più. Un riavvio ricomincia l'elenco. |
| `trace.otlp.endpoint` | vuoto | L'indirizzo OTLP/HTTP di un collector OpenTelemetry, come `http://collector:4318`. Vuoto significa nessuna esportazione. `trace.otlp.serviceName` e `trace.otlp.interval` lo accompagnano. |
| `trace.otlp.headersSecret.name`, `.key` | vuoto, `headers` | Un Secret con le intestazioni del collector come coppie `Name=value` separate da virgole, per la chiave API di un collector ospitato. Arriva al pod come variabile d'ambiente e non tocca mai il ConfigMap. |
| `history.retain` | `100` | Quanti record di deploy vengono conservati in `/data/deployments`. `0` li conserva tutti, il che è una decisione sul disco, perché ogni record è una copia del file di flussi. |
| `history.git.url` | vuoto | Replica ogni deploy in un repository git come commit di chi ha distribuito. Vuoto significa disattivato. `history.git.branch`, `.path`, `.emailDomain` e `.username` lo accompagnano e, se lasciati vuoti, prendono i valori predefiniti del binario. |
| `history.git.passwordSecret.name`, `.key` | vuoto, `password` | Un Secret con il token di accesso a quel repository. Arriva al pod come `HOTLOOP_FLOW_GIT_PASSWORD` e non tocca mai il ConfigMap. |
| `stations.dashboardUrl`, `stations.tenant`, `stations.dashboardTokenSecret.name`, `.key`, `stations.deployTokenSecret.name`, `.key` | vuoto, vuoto, vuoto, `token`, vuoto, `token` | Invia un file di flussi a ogni installazione Flow che il tenant esegue in EmberNET, con una verifica dopo ciascuna ([Invio alle stazioni di un tenant](/it/flow/stations/)). Tutti e quattro i valori della dashboard, del tenant e dei due nomi di Secret sono impostati o nessuno; un render con solo alcuni viene rifiutato. Ogni Secret contiene un token ed è montato come file, mai messo nel ConfigMap. Il token di deploy è quello che le stazioni accettano e richiede `flows.read`, `flows.write` e `status.read`. |
| `failover.urlSecret.name`, `.key`, `failover.name`, `failover.ttl`, `failover.renewEvery`, `failover.writeMargin` | vuoto, `url`, `flow`, `15s`, un terzo del ttl, `5s` | Una coppia di failover: due installazioni condividono un lease in un PostgreSQL, una scrive sulle apparecchiature e l'altra trattiene le proprie scritture finché non subentra ([Standby caldo con un lease](/it/flow/failover/)). Disattivato finché il Secret non è nominato. La chiave del Secret contiene l'URL PostgreSQL ed è montata come file, mai messa nel ConfigMap. |
| `audit.maxBytes`, `audit.keep` | 16 MiB, `4` | Quando `/data/audit.log` ruota, e quanti file ruotati restano accanto. |
| `tests.gate`, `tests.timeout` | attivo, `2m` | `true` rifiuta un rilascio i cui flussi falliscono `/data/flows.test.yaml`. Senza suite non c'è nulla che fallisca e il rilascio procede. `false` rilascia senza verificare. |
| `discovery.enabled`, `discovery.allowedCIDRs` | attivo, gli intervalli privati | I nodi di scansione, limitati dalla lista. Indica le tue reti per sostituirla. Attivo con una lista vuota si rifiuta di avviarsi. |
| `exec.enabled`, `exec.allowedCommands` | disattivato, un breve elenco di strumenti da campo nel chart | Il nodo exec viene fornito disattivato. Attivalo e indica i comandi che un flusso può eseguire. Attivo con un elenco vuoto, rifiuta di avviarsi. |
| `files.allowedPaths` | vuoto | Alberi aggiuntivi che i nodi file possono raggiungere oltre `/data`. |
| `secrets.mounts` | vuoto | Secret da montare in sola lettura, ciascuno `{secretName, mountPath}`, per i file di un tls-config e `ew_credentialFiles`. Ogni percorso entra nell'ambito dei segreti e mai in quello dei nodi file. |
| `plugins.enabled` | attivo | [Plugin](/it/flow/plugins/). Attivo, con `plugins.trustedKeys` vuoto, ogni plugin viene rifiutato. |
| `plugins.trustedKeys`, `plugins.grants` | vuoto | Le chiavi dei publisher a cui credere, e ciò che ogni plugin può usare per nome (`clock`, `random`, `context.flow`, `context.global`). Un flusso che usa un plugin che chiede di più fa fallire il deploy. |
| `plugins.maxMemoryMiB`, `plugins.maxTimeout` | `64`, `5s` | La massima memoria e il massimo tempo che si possono dare a un singolo nodo plugin. |
| `plugins.volume`, `plugins.mountPath`, `plugins.dir` | vuoto, `/etc/hotloop-flow/plugins`, vuoto | Come arrivano i file dei plugin. Nessun volume: copiateli in `plugins/` sul volume dei dati. Un volume è qualsiasi origine di volume Kubernetes (un claim esistente, un ConfigMap, un Secret), montata in sola lettura in `mountPath`, e `dir` la segue. |
| `metrics.serviceMonitor.enabled` | disattivato | Scraping con Prometheus Operator. |
| `ingress.enabled` | disattivato | Se lo volete raggiungibile dall'esterno del cluster. |

Ogni valore `trace.*`, `store.*`, `history.*`, `audit.*` e `tests.*` deve finire nel campo con lo stesso nome in `config.yaml`. Anche un render predefinito deve coincidere con i valori predefiniti del binario, quindi un'impostazione in `values.yaml` fa sempre nel processo ciò che dice.

Il Service ascolta sulla 8080 e inoltra alla 1880 del binario. Tutto il resto è documentato accanto al valore in `charts/hotloop-flow/values.yaml`.

---

## Podman con Quadlet

Per un solo dispositivo che non esegue Kubernetes: un PC industriale, un gateway, una VM accanto allo storico. Quadlet trasforma un breve file di unità in un servizio systemd che esegue il container. Flow parte quindi all'avvio, si riavvia se muore e scrive nel journal come tutto il resto sul dispositivo.

Ti serve un Podman che includa Quadlet (`/usr/libexec/podman/quadlet` esiste). I passaggi qui sotto sono stati eseguiti esattamente come scritti, come root, su Podman 4.9.3 con l'immagine 2.0.5. Flow è partito, ha accettato un login, ha accettato un deploy ed è tornato dopo `systemctl restart` con i flussi e le credenziali cifrate intatti.

**1. Tenete i due segreti fuori dal file di unità.** I segreti Podman vivono fuori da esso, così l'unità può essere copiata, committata e revisionata senza portare con sé nulla di importante.

```bash
printf '%s' "$(podman run --rm ghcr.io/hotloop-io/hotloop-flow:2.23.2 \
  hash-password -password 'something-long')" | podman secret create hotloop-flow-admin-hash -
printf '%s' "$(openssl rand -hex 32)" | podman secret create hotloop-flow-credential-secret -
```

`printf '%s' "$(...)"` elimina il newline finale. Senza, il newline diventa parte del segreto, e un hash con un newline in fondo non corrisponde a nulla.

**2. L'unità.** `/etc/containers/systemd/hotloop-flow.container`:

```ini
[Unit]
Description=HotLoop Flow
Wants=network-online.target
After=network-online.target

[Container]
ContainerName=hotloop-flow
Image=ghcr.io/hotloop-io/hotloop-flow:2.23.2
PublishPort=1880:1880
Volume=hotloop-flow-data:/data
Environment=HOTLOOP_FLOW_ADMIN_USER=admin
Environment=HOTLOOP_FLOW_LOG_FORMAT=json
Secret=hotloop-flow-admin-hash,type=env,target=HOTLOOP_FLOW_ADMIN_PASSWORD_HASH
Secret=hotloop-flow-credential-secret,type=env,target=HOTLOOP_FLOW_CREDENTIAL_SECRET
ReadOnly=true
NoNewPrivileges=true
DropCapability=ALL

[Service]
Restart=always
TimeoutStopSec=30

[Install]
WantedBy=multi-user.target
```

**3. Avviatela.**

```bash
systemctl daemon-reload
systemctl start hotloop-flow.service
journalctl -u hotloop-flow -f
```

Quadlet genera il servizio con `daemon-reload`, e la sezione `[Install]` lo avvia all'avvio. Non serve alcun passaggio `systemctl enable`. La documentazione di Podman dice che un'unità generata non può essere abilitata, e il generatore applica da sé `[Install]`.

Rootless funziona allo stesso modo con il file in `~/.config/containers/systemd/`, `systemctl --user` al posto di `systemctl` e `WantedBy=default.target`. Eseguite anche `loginctl enable-linger <user>`, altrimenti systemd ferma i servizi di quell'utente quando si disconnette, e Flow con loro. È il comportamento documentato di [Podman](https://docs.podman.io/en/latest/markdown/podman-systemd.unit.5.html) e di systemd. L'unità rootful qui sopra è quella che abbiamo eseguito.

**Inviare alle altre stazioni del tenant** da questa unità richiede quattro impostazioni e due segreti Podman montati come file (vedi [Inviare alle stazioni di un tenant](/it/flow/stations/)). Crea i segreti con `podman secret create`, poi aggiungi a `[Container]`:

```ini
Environment=HOTLOOP_FLOW_STATIONS_DASHBOARD_URL=https://dashboard.example
Environment=HOTLOOP_FLOW_STATIONS_TENANT=acme
Environment=HOTLOOP_FLOW_STATIONS_DASHBOARD_TOKEN_FILE=/run/secrets/stations-dashboard-token
Environment=HOTLOOP_FLOW_STATIONS_DEPLOY_TOKEN_FILE=/run/secrets/stations-deploy-token
Secret=hotloop-flow-dashboard-token,type=mount,target=stations-dashboard-token
Secret=hotloop-flow-station-token,type=mount,target=stations-deploy-token
```

Tutte e quattro le impostazioni o nessuna: Flow rifiuta di partire con solo alcune. Crea il token di deploy con `hotloop-flow token` e daglielo a ogni stazione come token API con `flows.read`, `flows.write` e `status.read`.

**Una coppia di failover** sono due unità come questa, ognuna con il proprio volume e le stesse tre righe in ogni sezione `[Container]` (vedi [Una standby a caldo con lease](/it/flow/failover/)). Il nome host della seconda unità è suo, quindi le due non condividono mai un nome di titolare:

```ini
Environment=HOTLOOP_FLOW_FAILOVER_URL_FILE=/run/secrets/flow-lease-url
Environment=HOTLOOP_FLOW_FAILOVER_NAME=line3
Secret=hotloop-flow-lease-url,type=mount,target=flow-lease-url
```

**Aggiornare** significa cambiare il tag in `Image=`, poi `daemon-reload` e `restart`. Flussi, credenziali e segreto restano dove erano. Fissate il tag. `:latest` in un impianto industriale significa scoprire cosa è cambiato quando si rompe.

**Attivare le funzioni** richiede altre righe `Environment=`. Sono `HOTLOOP_FLOW_EXEC_ENABLED` e `HOTLOOP_FLOW_EXEC_ALLOWED_COMMANDS`, `HOTLOOP_FLOW_DISCOVERY_ENABLED` e `HOTLOOP_FLOW_DISCOVERY_CIDRS`, e il resto della tabella nel [README](/it/flow/configuration/#variabili-dambiente). Per le impostazioni solo da file (TTL di sessione, generazioni di backup, timeout), monta un file YAML e punta `HOTLOOP_FLOW_CONFIG` a esso.

Per la discovery su un segmento OT, `Network=host` dà al container le interfacce della macchina. Stesso compromesso della modalità `host` su Kubernetes: un'istanza per porta.

---

## `podman run`

Per provare, non per far girare una linea:

```bash
podman run --rm -p 1880:1880 -v hotloop-flow-data:/data \
  -e HOTLOOP_FLOW_ADMIN_USER=admin \
  -e HOTLOOP_FLOW_ADMIN_PASSWORD_HASH="$(podman run --rm ghcr.io/hotloop-io/hotloop-flow:2.23.2 hash-password -password 'something-long')" \
  -e HOTLOOP_FLOW_CREDENTIAL_SECRET="$(openssl rand -hex 32)" \
  ghcr.io/hotloop-io/hotloop-flow:2.23.2
```

Poi apri <http://localhost:1880>. Quel segreto delle credenziali è nuovo a ogni esecuzione del comando, quindi una credenziale salvata in un'esecuzione non è leggibile nella successiva. Va bene per dare un'occhiata. È esattamente per questo che l'installazione Quadlet lo tiene in un segreto Podman.

L'immagine è distroless non root senza shell, quindi non c'è nulla in cui fare `exec` e nulla da cui fare pivot.

---

## Backup

Tutto ciò che vale la pena conservare sta in `/data`. Sono `flows.json`, `credentials.json`, `flows.json.bak.1` fino a `.bak.3`, il log dei deploy in `deployments/` (un file per deploy), il registro di audit in `audit.log`, le iscrizioni all'autenticazione a due fattori in `mfa.json` e le sessioni di accesso in `sessions.json`. I record del log e le iscrizioni sono cifrati con lo stesso segreto delle credenziali, e le sessioni sono hash. `git-mirror/` è solo un clone, ricostruito dal repository se va perso. Fai il backup della directory e del segreto delle credenziali, **separatamente**. Il file delle credenziali è inutile senza il segreto, ed è questo il punto. Un backup che tiene entrambi nello stesso posto li consegna a chi lo ruba.

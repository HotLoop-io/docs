---
title: "Rulle ut Flow"
description: "Flow på Kubernetes med Helm, på en maskin med Podman og Quadlet, eller med podman run, pluss sikkerhetskopier og hemmeligheten du aldri må miste."
---

Tre veier inn, alle med samme image, `ghcr.io/hotloop-io/hotloop-flow`, bygget for amd64 og arm64:

| Du har | Bruk |
|---|---|
| En Kubernetes-klynge, k3s på en ARM-boks inkludert | [Helm](#kubernetes) |
| Én Linux-maskin med systemd | [Podman med Quadlet](#podman-med-quadlet) |
| Ti minutter og nysgjerrighet | [`podman run`](#podman-run) |

Ingen Docker Compose-fil, og det kommer ingen. Quadlet gir containeren til systemd. Systemd vet allerede hvordan man starter ting på nytt, rekkefølgesetter dem etter nettverket og tar vare på loggene deres. En ekstra overvåker oppå det er bare én ting til som kan være nede når du trenger den.

## Hva enhver installasjon trenger

Uansett hvilken vei du velger, starter ikke Flow uten tre ting:

- **En administratorkonto.** Et brukernavn og en **bcrypt-hash** av passordet, aldri selve passordet, og `hotloop-flow hash-password -password '...'` lager en. Bildet kan kjøre det for deg. Alt som ikke er en bcrypt-hash er en oppstartsfeil, så et klartekstpassord havner aldri ved et uhell i en konfigurasjonsfil.
- **En legitimasjonshemmelighet.** Den krypterer hvert meglerpassord og hver databasepålogging flytene dine inneholder. **Mister du den, er den legitimasjonen borte**, og det ser ut som en helt ren oppstart helt til MQTT slutter å autentisere. Generer den én gang, lagre den et sted som overlever maskinen, og la aldri noe generere den på nytt.
- **Et sted der `/data` kan ligge.** Flyter, legitimasjon og tre generasjoner sikkerhetskopier havner der. En container uten volum fungerer helt til den starter på nytt.

Kontekst (flyt, global og node) lagres i en SQLite-fil, `state.db`, på det samme volumet. Den overlever en omstart uansett hvordan du ruller ut. Det gjør køene bak varige ledninger også. En container uten volum beholder konteksten bare til containeren byttes ut. Hva som skrives, hvor ofte og hva det koster et flashkort står i [Varig tilstand, målt](/nb/flow/durable-state/).

---

## Kubernetes

```bash
helm repo add hotloop-flow https://hotloop.io/hotloop-flow/
helm install line3-flows hotloop-flow/hotloop-flow
```

Det er hele installasjonen, på ethvert kluster. Chartet genererer administratorpassordet og legitimasjonshemmeligheten ved første installasjon. Det lagrer begge i en Secret oppkalt etter utgivelsen. Les passordet tilbake med:

```bash
kubectl get secret line3-flows-auth -o jsonpath='{.data.admin-password}' | base64 -d
```

**Ved oppgradering leser det begge tilbake fra den Secret-en i stedet for å lage nye.** Det holder all legitimasjon på PVC-en lesbar gjennom en oppgradering.

For å velge dine egne i stedet:

```bash
helm install line3-flows hotloop-flow/hotloop-flow \
  --set auth.passwordHash="$(podman run --rm ghcr.io/hotloop-io/hotloop-flow:2.23.2 hash-password -password 'something-long')" \
  --set hotloopFlow.credentialSecret="$(openssl rand -hex 32)"
```

`auth.password` tar et klartekstpassord og hasher det ved installasjon, hvis du foretrekker det. `auth.passwordHash` vinner når begge er satt.

### Én instans, én pod

Flere instanser betyr flere **utgivelser**, ikke flere replikaer, og chartet fastsetter `replicaCount: 1`, som gir én enkelt sannhetskilde for instansen. Flow holder flyttilstand og åpne tilkoblinger til meglere og PLS-er. To podder bak én Service ville begge abonnert og begge skrevet, og historikeren din ville fått alt to ganger. Trenger du flere? Installer en ny utgivelse med egne flyter.

### Ressurser

Forhåndsinnstillinger, ikke rå tall. `resources.preset` er `small` (standard), `medium`, `large` eller `custom`:

| Forhåndsinnstilling | Requests | Limits |
|---|---|---|
| `small` | 10m CPU, 64Mi | 500m CPU, 256Mi |
| `medium` | 50m CPU, 128Mi | 1 CPU, 512Mi |
| `large` | 200m CPU, 512Mi | 2 CPU, 2Gi |

I hvile bruker prosessen omtrent 16.6 MiB resident (metode og kommando i [docs/bench/](/nb/flow/benchmarks/#minne)). `small` lar seg derfor planlegge på en edge-node med 64Mi å gå på.

Flow leser containerens minnegrense ved oppstart og ber Go-kjøretiden holde heapen under 85 % av den. Samleren jobber da hardere jo nærmere grensen heapen kommer, i stedet for å la heapen dobles og bli drept. Loggen sier fra ved oppstart (`memory limit for the collector`). Setter du `GOMEMLIMIT` selv, gjelder den. Grensen må ha plass til det som er i live. En flytfil med rundt 13,000 noder bruker omtrent 800 MiB, så dimensjoner et anlegg så stort til 3Gi eller mer med `custom`.

### Nettverksmodi

Dette er hvorfor Flow i det hele tatt fortjener en plass på et anleggsgulv. En flytmotor som bare ser det klyngen ruter til den, kan ikke inventere et OT-segment.

| `network.mode` | Hva den får | Instanser per node |
|---|---|---|
| `cluster` | ClusterIP. Det klyngen ruter. Standarden, og riktig svar med mindre du trenger L2. | ubegrenset |
| `host` | Nodens grensesnitt, ARP-tabell og kringkastingsdomene. | én, porten er nodens |
| `macvlan` | Sin **egen MAC og IP** på mål-VLAN-et, rett på segmentet med PLS-ene. Krever Multus. | ubegrenset |

`macvlan` er valget for flere instanser på én node **og** på OT-segmentet. Det blir ingen portkollisjoner, fordi hver instans har sin egen adresse. Sett `network.macvlan.master` til nodens grensesnitt på det VLAN-et og fyll ut `network.macvlan.ipam`.

### Hva poden har lov til

Distroless ikke-root som uid 65532, skrivebeskyttet rotfilsystem, ingen rettighetsheving, seccomp `RuntimeDefault`, alle capabilities fjernet. Discovery er inkludert. `scan` gjør bare TCP-tilkoblinger, som ikke trenger noen capability, og fullfører håndtrykket i stedet for å etterlate halvåpne tilkoblinger på en PLS.

Én verdi legger til en capability, og bare når du setter den: `bindToInterface.netRaw`. En node kan binde tilkoblingene sine til ett nettverksgrensesnitt (`SO_BINDTODEVICE`), for en boks der porten bærer et VLAN for hver maskin, med samme subnett på alle. På Linux 5.7 og nyere trengs ingen capability, og verdien blir `false`. På en eldre kjerne trengs `CAP_NET_RAW`. Sett den til `true`, så legger poden til akkurat den ene capabilityen, mens alle andre fortsatt er fjernet. Poden må også se vertens grensesnitt, som er `network.mode: host`. Hvordan en fane velger grensesnitt, står i node-red-types.md.

### Anlegg med et VLAN for hver maskin

Én boks, én port, ett VLAN per tørker, hvert VLAN med samme `192.168.1.0/24` og samme enhetsadresser. Kjør én Flow med `network.mode: host` og gi hver tørkers fane miljøvariabelen `FLOW_NETWORK_INTERFACE` (`enp2s0.14`, `enp2s0.15` og resten). Hver klient på den fanen når da bare sitt eget VLAN. Med Podman og Quadlet, `Network=host`, og `AddCapability=NET_RAW` bare på en kjerne eldre enn 5.7. Detaljene, rekkefølgen en node velger grensesnitt i, og hva som er bevist, står i node-red-types.md.

### Pålogging fra EmberCORE-dashbordet

Når dashbordet ruller ut Flow fra App Store, gir det chartet sin offentlige nøkkel (`embernetSignin.publicKey`). Fra da av er dashbordet veien inn. Det legger et token det har signert i `X-Embernet-Assertion` på hver forespørsel det videresender, også editorens websocket. Flow sjekker fire ting med den nøkkelen: signaturen (ES256), utstederen (`embernet-dashboard`), at den er laget for denne appen i denne tenanten, og utløpet. Publikummet er `<tenant>/<release>`, så et token for en annen app åpner ingenting her. Utløpet er omtrent ett minutt, så det er ingenting å tilbakekalle, og en rolle endret i dashbordet gjelder fra neste forespørsel.

Tillatelsen kommer fra tenantens rollekart i dashbordet. `*` er full tilgang. `read` er skrivebeskyttet: det dekker flytene, paletten, innstillingene og statusen, uten å kunne endre noen av dem, uten utrullingslogg og uten inject. En rolle som ikke er noen av delene, eller ingen rolle, får ingen tilgang. Den som logger inn på denne måten vises i utrullingsloggen og revisjonssporet som `dashboard:<email>`.

Av med mindre nøkkelen er satt. Uten nøkkel ignorerer Flow headeren og oppfører seg som alltid. Med nøkkel avvises et dårlig token blankt, og ingenting annet i forespørselen redder det. Administratorinnloggingen og bearer-tokens fortsetter å fungere ved siden av, som nødtilgang for ansatte og automatisering. Editoren viser «Åpne dette fra EmberCORE-dashbordet» i stedet for sitt eget påloggingsskjema (`embernetSignin.hideLoginForm`).

På en pod du kjører selv, monter PEM-filen og sett `HOTLOOP_FLOW_ASSERTION_PUBLIC_KEY_FILE` og `HOTLOOP_FLOW_ASSERTION_AUDIENCE`. Flow nekter å starte med en nøkkel det ikke kan lese eller uten audience.

### Verdiene du faktisk kommer til å røre

| Verdi | Standard | Hva den er til for |
|---|---|---|
| `image.tag` | chartets appversjon | Fest den. Den eksplisitte taggen er oppdateringsmekanismen. |
| `persistence.size`, `persistence.storageClass` | `2Gi`, klyngestandard | Hvor `/data` ligger. |
| `store.context.persist`, `store.context.flushInterval` | på, `30s` | Kontekst på tvers av omstarter, og hvor lenge en endret verdi venter før den skrives. Et kill -9 mister så mye. |
| `store.durable.maxBytes`, `store.durable.ackFlush` | 256 MiB, `100ms` | Diskkvoten for varige ledninger, og hvor lenge en levert melding venter på å bli markert som ferdig. |
| `store.synchronous` | `normal` | `full` gjør fsync på hver commit. Sterkere mot strømbrudd, hardere for kortet. |
| `trace.enabled`, `trace.perSecond` | på, `1000` | Meldingssporing, det som ligger bak å klikke på en feilsøkingsmelding for å se hvor den gikk. `perSecond` begrenser nye spor per sekund slik at en rask linje ikke betaler for det; `0` sporer hver melding. |
| `trace.traces`, `trace.maxHops`, `trace.maxMessageBytes`, `trace.maxBytes` | `256`, `512`, `16384`, `16777216` | Hvor mye sporing som beholdes, i minnet, og aldri mer. En omstart starter listen på nytt. |
| `trace.otlp.endpoint` | tom | OTLP/HTTP-adressen til en OpenTelemetry-samler, som `http://collector:4318`. Tom betyr ingen eksport. `trace.otlp.serviceName` og `trace.otlp.interval` hører med. |
| `trace.otlp.headersSecret.name`, `.key` | tom, `headers` | En Secret med samlerens headere som `Name=value`-par atskilt med komma, for API-nøkkelen til en vertsbasert samler. Den når poden som en miljøvariabel og berører aldri ConfigMap. |
| `history.retain` | `100` | Hvor mange utrullingsposter som beholdes under `/data/deployments`. `0` beholder alle, som er en beslutning om disk, siden hver post er en kopi av flytfilen. |
| `history.git.url` | tom | Speiler hver utrulling til et git-repository som en commit fra den som rullet ut. Tom er av. `history.git.branch`, `.path`, `.emailDomain` og `.username` hører med, og når de står tomme, får de binærfilens egne standarder. |
| `history.git.passwordSecret.name`, `.key` | tom, `password` | En Secret med tilgangstokenet til det repositoryet. Det når poden som `HOTLOOP_FLOW_GIT_PASSWORD` og berører aldri ConfigMap. |
| `stations.dashboardUrl`, `stations.tenant`, `stations.dashboardTokenSecret.name`, `.key`, `stations.deployTokenSecret.name`, `.key` | tom, tom, tom, `token`, tom, `token` | Sender én flytfil til hver Flow-installasjon tenanten kjører i EmberNET, med en sjekk etter hver ([Sending til en tenants stasjoner](/nb/flow/stations/)). Alle fire verdiene, dashbordet, tenanten og de to Secret-navnene, er satt eller ingen; en rendering med noen av dem avvises. Hver Secret inneholder ett token og monteres som en fil, aldri lagt i ConfigMap. Utrullingstokenet er det stasjonene godtar, og trenger `flows.read`, `flows.write` og `status.read`. |
| `failover.urlSecret.name`, `.key`, `failover.name`, `failover.ttl`, `failover.renewEvery`, `failover.writeMargin` | tom, `url`, `flow`, `15s`, en tredjedel av ttl, `5s` | Et failover-par: to installasjoner deler et lease i en PostgreSQL, én skriver til utstyr og den andre holder tilbake skrivingene sine til den overtar ([Varm standby med lease](/nb/flow/failover/)). Av til Secret-en er navngitt. Secret-ens nøkkel inneholder PostgreSQL-URL-en og monteres som en fil, aldri lagt i ConfigMap. |
| `audit.maxBytes`, `audit.keep` | 16 MiB, `4` | Når `/data/audit.log` roterer, og hvor mange roterte filer som blir liggende ved siden av. |
| `tests.gate`, `tests.timeout` | på, `2m` | `true` avviser en utrulling hvis flyter feiler `/data/flows.test.yaml`. Uten suite er det ingenting som feiler, og utrullingen går gjennom. `false` ruller ut uten kontroll. |
| `discovery.enabled`, `discovery.allowedCIDRs` | på, de private områdene | Skannenodene, avgrenset av listen. Navngi dine egne nettverk for å erstatte den. Aktivert med tom liste nekter å starte. |
| `exec.enabled`, `exec.allowedCommands` | av, en kort liste med feltverktøy i chartet | Exec-noden leveres avslått. Slå den på og oppgi kommandoene en flyt kan kjøre. Påslått med tom liste nekter den å starte. |
| `files.allowedPaths` | tom | Ekstra trær filnodene kan nå utover `/data`. |
| `secrets.mounts` | tom | Secrets som skal monteres skrivebeskyttet, hver `{secretName, mountPath}`, for filene til en tls-config og `ew_credentialFiles`. Hver sti blir med i hemmelighetsomfanget og aldri filnodenes. |
| `plugins.enabled` | på | [Plugins](/nb/flow/plugins/). På, med `plugins.trustedKeys` tom, avvises hver plugin. |
| `plugins.trustedKeys`, `plugins.grants` | tom | Utgivernøklene som skal stoles på, og hva hver plugin kan bruke etter navn (`clock`, `random`, `context.flow`, `context.global`). En flyt som bruker en plugin som ber om mer, får utrullingen til å feile. |
| `plugins.maxMemoryMiB`, `plugins.maxTimeout` | `64`, `5s` | Mest minne og lengst tid en enkelt plugin-node kan få. |
| `plugins.volume`, `plugins.mountPath`, `plugins.dir` | tom, `/etc/hotloop-flow/plugins`, tom | Hvordan plugin-filene kommer frem. Ingen volum: kopier dem til `plugins/` på datavolumet. Et volum er enhver Kubernetes-volumkilde (en eksisterende claim, en ConfigMap, en Secret), montert skrivebeskyttet ved `mountPath`, og `dir` følger den. |
| `metrics.serviceMonitor.enabled` | av | Skraping med Prometheus Operator. |
| `ingress.enabled` | av | Hvis du vil at den skal være nåbar utenfra klyngen. |

Hver `trace.*`-, `store.*`-, `history.*`-, `audit.*`- og `tests.*`-verdi må ende i feltet med samme navn i `config.yaml`. En standard rendring må også være lik binærfilens egne standarder, så en innstilling i `values.yaml` gjør alltid det den sier i prosessen.

Servicen lytter på 8080 og videresender til binærfilens 1880. Alt annet er dokumentert ved siden av verdien i `charts/hotloop-flow/values.yaml`.

---

## Podman med Quadlet

For én enkelt boks som ikke kjører Kubernetes: en industri-PC, en gateway, en VM ved siden av historikeren. Quadlet gjør en kort enhetsfil til en systemd-tjeneste som kjører containeren. Flow starter da ved oppstart, starter på nytt når den dør og logger til journalen som alt annet på boksen.

Du trenger en Podman som leveres med Quadlet (`/usr/libexec/podman/quadlet` finnes). Trinnene nedenfor ble kjørt nøyaktig som skrevet, som root, på Podman 4.9.3 med bildet 2.0.5. Flow startet, tok imot en pålogging, tok imot en utrulling og kom tilbake etter `systemctl restart` med flytene og den krypterte legitimasjonen intakt.

**1. Hold de to hemmelighetene utenfor enhetsfilen.** Podman-hemmeligheter ligger utenfor den, så enheten kan kopieres rundt, sjekkes inn og gjennomgås uten å bære noe som betyr noe.

```bash
printf '%s' "$(podman run --rm ghcr.io/hotloop-io/hotloop-flow:2.23.2 \
  hash-password -password 'something-long')" | podman secret create hotloop-flow-admin-hash -
printf '%s' "$(openssl rand -hex 32)" | podman secret create hotloop-flow-credential-secret -
```

`printf '%s' "$(...)"` fjerner det avsluttende linjeskiftet. Uten det blir linjeskiftet en del av hemmeligheten, og en hash med linjeskift til slutt stemmer med ingenting.

**2. Enheten.** `/etc/containers/systemd/hotloop-flow.container`:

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

**3. Start den.**

```bash
systemctl daemon-reload
systemctl start hotloop-flow.service
journalctl -u hotloop-flow -f
```

Quadlet genererer tjenesten ved `daemon-reload`, og `[Install]`-seksjonen er det som starter den ved oppstart. Ingen `systemctl enable` er nødvendig. Podmans egen dokumentasjon sier at en generert enhet ikke kan aktiveres, og generatoren bruker `[Install]` selv.

Rootless fungerer på samme måte med filen i `~/.config/containers/systemd/`, `systemctl --user` i stedet for `systemctl` og `WantedBy=default.target`. Kjør også `loginctl enable-linger <user>`, ellers stopper systemd den brukerens tjenester når de logger ut, og Flow går med dem. Det er [Podmans](https://docs.podman.io/en/latest/markdown/podman-systemd.unit.5.html) og systemds dokumenterte oppførsel. Rootful-enheten ovenfor er den vi kjørte.

**Å sende til tenantens andre stasjoner** fra denne enheten tar fire innstillinger og to Podman-hemmeligheter montert som filer (se [Å sende til en tenants stasjoner](/nb/flow/stations/)). Lag hemmelighetene med `podman secret create`, og legg til i `[Container]`:

```ini
Environment=HOTLOOP_FLOW_STATIONS_DASHBOARD_URL=https://dashboard.example
Environment=HOTLOOP_FLOW_STATIONS_TENANT=acme
Environment=HOTLOOP_FLOW_STATIONS_DASHBOARD_TOKEN_FILE=/run/secrets/stations-dashboard-token
Environment=HOTLOOP_FLOW_STATIONS_DEPLOY_TOKEN_FILE=/run/secrets/stations-deploy-token
Secret=hotloop-flow-dashboard-token,type=mount,target=stations-dashboard-token
Secret=hotloop-flow-station-token,type=mount,target=stations-deploy-token
```

Alle fire innstillingene eller ingen: Flow nekter å starte med bare noen av dem. Lag utrullingstokenet med `hotloop-flow token` og gi det til hver stasjon som et API-token med `flows.read`, `flows.write` og `status.read`.

**Et failover-par** er to enheter som denne, hver med sitt eget volum og de samme tre linjene i hver `[Container]`-seksjon (se [En varm standby med leie](/nb/flow/failover/)). Den andre enhetens vertsnavn er sitt eget, så de to deler aldri et innehavernavn:

```ini
Environment=HOTLOOP_FLOW_FAILOVER_URL_FILE=/run/secrets/flow-lease-url
Environment=HOTLOOP_FLOW_FAILOVER_NAME=line3
Secret=hotloop-flow-lease-url,type=mount,target=flow-lease-url
```

**Oppgradering** er å endre taggen i `Image=`, så `daemon-reload` og `restart`. Flyter, legitimasjon og hemmeligheten blir der de var. Fest taggen. `:latest` på et anleggsgulv betyr at du finner ut hva som endret seg når det går i stykker.

**Å slå på funksjoner** krever flere `Environment=`-linjer. De er `HOTLOOP_FLOW_EXEC_ENABLED` og `HOTLOOP_FLOW_EXEC_ALLOWED_COMMANDS`, `HOTLOOP_FLOW_DISCOVERY_ENABLED` og `HOTLOOP_FLOW_DISCOVERY_CIDRS`, og resten av tabellen i [README](/nb/flow/configuration/#overstyring-med-miljøvariabler). For innstillingene som bare finnes i filen (sesjons-TTL, sikkerhetskopigenerasjoner, tidsavbrudd) monterer du en YAML-fil og peker `HOTLOOP_FLOW_CONFIG` på den.

For discovery på et OT-segment gir `Network=host` containeren maskinens egne grensesnitt. Samme avveining som `host`-modus på Kubernetes: én instans per port.

---

## `podman run`

For å prøve, ikke for å drive en linje på:

```bash
podman run --rm -p 1880:1880 -v hotloop-flow-data:/data \
  -e HOTLOOP_FLOW_ADMIN_USER=admin \
  -e HOTLOOP_FLOW_ADMIN_PASSWORD_HASH="$(podman run --rm ghcr.io/hotloop-io/hotloop-flow:2.23.2 hash-password -password 'something-long')" \
  -e HOTLOOP_FLOW_CREDENTIAL_SECRET="$(openssl rand -hex 32)" \
  ghcr.io/hotloop-io/hotloop-flow:2.23.2
```

Åpne så <http://localhost:1880>. Den legitimasjonshemmeligheten er ny hver gang du kjører kommandoen, så en legitimasjon lagret i én kjøring kan ikke leses i den neste. Greit for å ta en titt. Det er nettopp derfor Quadlet-installasjonen holder den i en Podman-hemmelighet.

Bildet er distroless ikke-root uten skall, så det finnes ingenting å `exec` inn i og ingenting å gå videre fra.

---

## Sikkerhetskopier

Alt som er verdt å beholde ligger i `/data`. Det er `flows.json`, `credentials.json`, `flows.json.bak.1` til `.bak.3`, utrullingsloggen i `deployments/` (én fil per utrulling), revisjonssporet i `audit.log`, to-faktor-registreringer i `mfa.json` og påloggingssesjoner i `sessions.json`. Loggens poster og registreringene er kryptert med samme hemmelighet som legitimasjonen, og sesjonene er hasher. `git-mirror/` er bare en klon som gjenoppbygges fra repoet hvis den går tapt. Ta sikkerhetskopi av mappen og legitimasjonshemmeligheten, **hver for seg**. Legitimasjonsfilen er ubrukelig uten hemmeligheten, og det er poenget. En sikkerhetskopi som holder begge på ett sted gir begge til den som stjeler den.

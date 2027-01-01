---
title: "Installer HotLoop Flow med Podman eller Helm"
description: "Kjør HotLoop Flow med Podman eller Quadlet, på Kubernetes med Helm eller fra kildekoden. Den starter låst, så sett et administratorpassord først."
sidebar:
  label: "Installasjon"
---

Få HotLoop Flow i gang på én boks eller et helt kluster, med administratorkontoen og legitimasjonshemmeligheten allerede satt. HotLoop Flow {{flow}} er gjeldende versjon. Den leveres som `ghcr.io/hotloop-io/hotloop-flow:{{flow}}`, et bilde for amd64 og arm64 (amd64-bildet målte 45.64 MB slik Podman rapporterer det på 2.8.0), pluss et Helm-chart og kildekode du kan bygge selv.

Bildet er distroless, kjører som en ikke-rootbruker og har ikke noe skall, så ingen som ikke hører hjemme der har noe å ta tak i. Velg din vei: Podman for én boks, Quadlet for å gjøre det til en tjeneste, Helm for et kluster.

Flow starter låst. Det trenger en administratorkonto, fordi en flyt kan kjøre kommandoer. Det trenger også en legitimasjonshemmelighet, som krypterer hvert megler- og databasepassord som lagres sammen med flytene dine. Hver vei nedenfor setter begge.

Kontekst og varige ledninger ligger i en SQLite-fil, `state.db`, på datavolumet, så en omstart beholder dem. Behold det volumet. Med `persistence.enabled` satt til false i chartet overlever den omstart av en container, men ikke at en pod byttes ut.

## Podman

Lag en passordhash først. Bildet har ikke skall, så hashing er en underkommando i selve binærfilen. Den avviser alt under åtte tegn.

```bash
podman run --rm ghcr.io/hotloop-io/hotloop-flow:{{flow}} hash-password -password 'something-long'
```

Lag så legitimasjonshemmeligheten, og lagre den et sted du fortsatt finner den om et år:

```bash
openssl rand -hex 32
```

Kjør det så. Sett begge verdiene i enkle anførselstegn. En bcrypt-hash er full av dollartegn, og skallet ditt ville ellers spist dem.

```bash
podman run -d --name hotloop-flow -p 1880:1880 -v hotloop-flow-data:/data \
  -e HOTLOOP_FLOW_ADMIN_USER=admin \
  -e HOTLOOP_FLOW_ADMIN_PASSWORD_HASH='<the hash>' \
  -e HOTLOOP_FLOW_CREDENTIAL_SECRET='<the secret>' \
  ghcr.io/hotloop-io/hotloop-flow:{{flow}}
```

Åpne `http://localhost:1880/` og logg inn som `admin`. `/health` svarer med versjonen så snart prosessen er oppe, og `/ready` sier om kjøretiden faktisk startet.

Ta vare på den hemmeligheten. Alt Flow krypterer på volumet kan bare leses med den. Lag containeren på nytt med en annen, og hvert lagret megler-passord er borte. Det ser ut som en ren oppstart helt til MQTT slutter å autentisere.

## Quadlet

For en tjeneste som starter ved oppstart og restarter seg selv. Den trenger Podman 4.4 eller nyere. Legg hemmelighetene i en fil som bare du kan lese:

```bash
mkdir -p ~/.config/hotloop-flow ~/.config/containers/systemd
umask 077
cat > ~/.config/hotloop-flow/hotloop-flow.env <<'EOF'
HOTLOOP_FLOW_ADMIN_USER=admin
HOTLOOP_FLOW_ADMIN_PASSWORD_HASH=<the hash>
HOTLOOP_FLOW_CREDENTIAL_SECRET=<the secret>
EOF
```

Beskriv så containeren for systemd. Lagre dette som `~/.config/containers/systemd/hotloop-flow.container`:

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

En brukertjeneste starter ved oppstart og overlever påloggingen din når lingering er slått på for kontoen din: `loginctl enable-linger`. Med lingering på fortsetter den å kjøre etter at du logger ut og etter en omstart.

## Helm

Charten fungerer på alle Kubernetes, k3s inkludert.

```bash
helm repo add hotloop-flow https://hotloop.io/hotloop-flow/
helm install line3-flows hotloop-flow/hotloop-flow
```

Chartet genererer administratorpassordet og legitimasjonshemmeligheten ved første installasjon. Ved hver oppgradering leser det begge tilbake fra den eksisterende Secret, så den lagrede legitimasjonen din forblir lesbar. Installasjonsmerknadene viser hvordan du leser passordet. For utgivelsen ovenfor:

```bash
kubectl get secret line3-flows-auth -o jsonpath='{.data.admin-password}' | base64 -d
kubectl port-forward svc/line3-flows 1880:8080
```

Brukeren er `admin`.

Én utgivelse er én instans, og chartet fastsetter `replicaCount: 1`, som gir én enkelt sannhetskilde for instansen. Hver instans holder flyttilstand og levende tilkoblinger til meglere og PLS-er. To podder bak én Service ville begge abonnert og begge skrevet, og InfluxDB ville lagret hver måling to ganger. For å kjøre flere installerer du en ny utgivelse med egne flyter. To utgivelser kan også dele én jobb, med en leie som bare lar én av dem skrive til utstyret om gangen, som i [en varm standby med leie](/nb/flow/failover/).

Det er også lite. Standard `resources.preset` er `small`, som ber om 10m CPU og 64Mi minne. Flow-prosessen målte 16.6 MiB resident i hvile, så den lar seg planlegge på en edge-node med 64Mi å gå på. Standardforespørselen på 512Mi i node-red-chartet ville bli stående i Pending der.

Poden kjører som uid 65532 på et skrivebeskyttet rotfilsystem, uten rettighetsheving, med seccomp `RuntimeDefault` og alle Linux-capabilities fjernet, inkludert discovery.

Charten har tre nettverksmodi:

| Modus | Hva den får | Instanser per node |
|---|---|---|
| `cluster` | En ClusterIP, og det klyngen ruter. Standarden, og det riktige svaret med mindre du trenger lag 2. | Ubegrenset |
| `host` | Vertens grensesnitt, ARP-tabell og kringkastingsdomene. | Én, siden porten er nodens |
| `macvlan` | Egen MAC og IP på mål-VLAN-et, rett på segmentet med PLS-ene. Trenger Multus. | Ubegrenset |

`macvlan` er grunnen til at modusene finnes, for en pod som bare ser det klusteret ruter til den, kan ikke skanne et PLS-nett. Hver instans har sin egen adresse, så instansene deler et segment uten portkollisjoner. [Flow README](https://github.com/HotLoop-io/hotloop-flow#deploying-on-kubernetes) dekker modusene og ressursprofilene i sin helhet.

:::note[Hvor charten er kjørt]
Chartet er installert og utprøvd på et k3s-kluster med fire noder, i standard nettverksmodus `cluster`. Kjøringen dekket pålogging, en flyt utrullet via API-et, den flyten som overlevde omstart av en pod, oppgraderinger og en utrulling fra EmberNET App Store gjennom Fleet. Modusene `host` og `macvlan` rendres, passerer lint, avvises når de er feilkonfigurert og er kjørt på ekte maskinvare (2026-11-17).
:::

## Ett VLAN per fane

En fane, en underflyt eller en enkelt node kan binde tilkoblingene sine til et nettverksgrensesnitt. Én Flow kan dermed ha en fane per maskin på en boks der den ene porten bærer et VLAN for hver, selv når alle VLAN har samme subnett og samme enhetsadresser. På en fane setter du miljøvariabelen `FLOW_NETWORK_INTERFACE`, og hver klientnode på den arver den. Noden `modbus-server` har samme felt, så to servere kan lytte på samme adresse og port, én per VLAN.

Poden må se VLAN-grensesnittet, så kjør den med vertens nettverk: `network.mode: host` i chartet, eller `Network=host` i en Quadlet-enhet. Å binde en socket til et grensesnitt krever ingen capability på Linux 5.7 og nyere. På en eldre kjerne trengs `CAP_NET_RAW`, og chartverdien `bindToInterface.netRaw` (standard `false`) legger til akkurat den ene capabilityen og ingenting annet. Laboratoriebeviset brukte to nettverksnavnerom som deler `192.168.1.0/24`.

## Fra EmberNET App Store

Å kjøre Flow krever ikke noe EmberNET-steg. Chartet har etikettene EmberNET App Store leter etter, så hvis du allerede kjører EmberCORE, står Flow i katalogen og vises som en flis.

For en tenant på eget kluster ruller EmberCORE det ut gjennom Fleet, som krever EmberCORE 4.9.37 eller nyere. Chartet setter EmberCOREs tenant-etiketter på alt det oppretter.

Den utrullede flisen får riktig navn og ikon. Poden og Service-en har annotasjonen `embernet.ai/app-icon`, som som standard peker på chartets eget ikon, så EmberCORE slipper å gjette et ikon ut fra utgivelsesnavnet. Sett `embernet.appIcon` for å bruke ditt eget, og server det med `Access-Control-Allow-Origin`, ellers blir flisen blank. Etiketten `embernet.ai/app-name` er chartnavnet. Instansen står i `app.kubernetes.io/instance` og i Service-navnet, og ingen selektor er endret, så oppgradering på stedet er trygt.

[Utgivelsesnotatene](https://hotloop.io/releases/flow/) har hver versjon tilbake til 0.1.0.

## Fra kildekoden

Du trenger Go og Node. Editoren bygges først og bygges inn i binærfilen med `go:embed`, så hver binærfil et Go-bygg produserer har editoren inni seg.

```bash
git clone https://github.com/HotLoop-io/hotloop-flow.git
cd hotloop-flow
(cd web && npm ci && npm run build)
go build -o hotloop-flow ./cmd/hotloop-flow
```

Standard datamappe er `/data`, som passer for en container. På den bærbare maskinen din peker du den et annet sted:

```bash
export HOTLOOP_FLOW_DATA_DIR=./data
export HOTLOOP_FLOW_ADMIN_USER=admin
export HOTLOOP_FLOW_ADMIN_PASSWORD_HASH="$(./hotloop-flow hash-password -password 'something-long')"
export HOTLOOP_FLOW_CREDENTIAL_SECRET='<the secret>'
./hotloop-flow
```

## Hvis du kommer fra Emberwire 0.1.0

2.x er et rent brudd fra 0.1.0. Variablene `EMBERWIRE_*` heter nå `HOTLOOP_FLOW_*`. De to databasekonfigurasjonsnodetypene er `hotloop-flow-influxdb` og `hotloop-flow-postgres`, WASM-moduler eksporterer `hotloop_flow_*`, målingene er `hotloop_flow_*`, og utrullingsheaderen er `HotLoop-Flow-Deployment-Rev`.

Flow kan ikke lese en legitimasjonsfil fra 0.1.0. Ved oppstart navngir det filen, sier at Emberwire skrev den, og ber deg legge den til side og skrive inn legitimasjonen på nytt. 0.1.0-bildet ligger fortsatt på `ghcr.io/embernet-ai/emberwire:0.1.0`, og [utgivelsesnotatene](https://hotloop.io/releases/flow/) lister hvert brudd.

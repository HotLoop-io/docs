---
title: "Installer HotLoop Flow med Podman eller Helm"
description: "Kjør HotLoop Flow med Podman eller Quadlet, på Kubernetes med Helm eller fra kildekoden. Den starter låst, så sett et administratorpassord først."
sidebar:
  label: "Installasjon"
---

HotLoop Flow {{flow}} er gjeldende versjon. Den leveres som `ghcr.io/hotloop-io/hotloop-flow:{{flow}}`, et image for amd64 og arm64 (amd64-imaget målte 45.64 MB slik Podman rapporterer det i 2.8.0), pluss en Helm-chart og kildekode du kan bygge selv. 2.9.0, 2.9.1, 2.10.0, 2.11.0, 2.12.0, 2.13.0, 2.14.0, 2.15.0, 2.16.0, 2.16.2, 2.16.3, 2.16.4, 2.16.5, 2.16.6, 2.18.7, 2.19.0, 2.20.0 og 2.22.0 er bare amd64, og 2.10.2, 2.11.1, 2.12.1, 2.13.1, 2.14.1, 2.15.1, 2.16.1, 2.18.8, 2.19.1, 2.20.1 og 2.23.2 er bygget for amd64 og arm64 (2.10.1 har en chart, men ikke noe image, så ikke fest deg til den), så en ARM-boks eller en arm64-maskin som ble stående på 2.13.1 kan gå til 2.23.2. Imaget er distroless, kjører som en bruker uten root og har ingen shell, så det er ingenting å gå inn i, verken for deg eller for noen som ikke skal være der. Det finnes ingen Docker- eller Compose-vei på denne siden: Podman for én maskin, Quadlet for å gjøre det til en tjeneste, Helm for en klynge.

Flow starter låst. Den nekter å kjøre uten en administratorkonto, fordi en flyt kan kjøre kommandoer. Og den nekter å kjøre uten en legitimasjonshemmelighet, som krypterer hvert broker- og databasepassord som lagres sammen med flytene dine. Hver vei nedenfor setter begge.

Fra 2.2.0 ligger kontekst og varige koblinger i en SQLite-fil, `state.db`, på datavolumet, så en omstart sletter dem ikke lenger. Behold det volumet. Med `persistence.enabled` satt til false i charten overlever den en omstart av containeren, men ikke utskifting av en pod.

## Podman

Lag en passord-hash først. Imaget har ingen shell, så hashingen er en underkommando i selve binæren, og den nekter alt under åtte tegn.

```bash
podman run --rm ghcr.io/hotloop-io/hotloop-flow:{{flow}} hash-password -password 'something-long'
```

Lag så legitimasjonshemmeligheten, og lagre den et sted du fortsatt finner den om et år:

```bash
openssl rand -hex 32
```

Kjør den så. Begge verdiene settes i enkle anførselstegn, fordi en bcrypt-hash er full av dollartegn og shellet ditt ellers spiser dem.

```bash
podman run -d --name hotloop-flow -p 1880:1880 -v hotloop-flow-data:/data \
  -e HOTLOOP_FLOW_ADMIN_USER=admin \
  -e HOTLOOP_FLOW_ADMIN_PASSWORD_HASH='<the hash>' \
  -e HOTLOOP_FLOW_CREDENTIAL_SECRET='<the secret>' \
  ghcr.io/hotloop-io/hotloop-flow:{{flow}}
```

Åpne `http://localhost:1880/` og logg inn som `admin`. `/health` svarer med versjonen så snart prosessen er oppe, og `/ready` sier om kjøretiden faktisk startet.

Behold den hemmeligheten. Alt Flow krypterer på volumet kan bare leses med den. Gjenskap containeren med en annen, og hvert lagrede brokerpassord er borte, og det ser nøyaktig ut som en ren start helt til MQTT slutter å autentisere.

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

En brukertjeneste starter bare ved oppstart, og overlever bare påloggingen din, hvis lingering er slått på for kontoen din: `loginctl enable-linger`. Hopp over det, og den kjører fint helt til du logger ut eller maskinen starter på nytt.

## Helm

Charten fungerer på alle Kubernetes, k3s inkludert.

```bash
helm repo add hotloop-flow https://hotloop.io/hotloop-flow/
helm install line3-flows hotloop-flow/hotloop-flow
```

Charten genererer administratorpassordet og legitimasjonshemmeligheten ved første installasjon, og leser begge tilbake fra den eksisterende Secret ved hver oppgradering, så en oppgradering roterer aldri hemmeligheten bort under den lagrede legitimasjonen din. Installasjonsnotatene skriver ut hvordan du leser passordet. For utgivelsen over:

```bash
kubectl get secret line3-flows-auth -o jsonpath='{.data.admin-password}' | base64 -d
kubectl port-forward svc/line3-flows 1880:8080
```

Brukeren er `admin`. Før 2.0.2 fungerte aldri det genererte passordet, fordi hashen appen sjekket ble laget av et annet tilfeldig passord enn det charten lagret. Å oppgradere en utgivelse som er installert slik, fikser det på stedet, og verken passordet eller legitimasjonshemmeligheten endres.

En utgivelse er én instans, og charten fester `replicaCount: 1`, som gir én enkelt sannhetskilde for instansen. Hver instans holder flyttilstand og levende forbindelser til brokere og PLS-er. To pods bak én Service ville begge abonnere og begge skrive, og InfluxDB ville i det stille lagret hver måling to ganger. For å kjøre flere installerer du en annen utgivelse med egne flyter. To utgivelser kan også dele én jobb, med en lease som bare lar én av dem skrive til utstyr om gangen: [en varm standby med lease](/nb/flow/failover/).

Den er liten også. Standard `resources.preset` er `small`, som ber om 10m CPU og 64Mi minne. Flow-prosessen målte 16.6 MiB resident i ro, så den blir planlagt på en kantnode med 64Mi til overs, der node-red-chartens standardforespørsel på 512Mi ville stått i Pending.

Poden kjører som uid 65532 på et skrivebeskyttet rotfilsystem, uten rettighetseskalering, med `RuntimeDefault`-seccomp og alle Linux-capabilities fjernet, oppdagelse inkludert. Til og med 2.0.4 la charten til `NET_RAW` og `NET_ADMIN` når oppdagelse var på, for ARP-sveip ingen noen gang skrev. 2.0.5 sluttet med det, og du trenger ikke endre noe du har satt.

Charten har tre nettverksmodi:

| Modus | Hva den får | Instanser per node |
|---|---|---|
| `cluster` | En ClusterIP, og det klyngen ruter. Standarden, og det riktige svaret med mindre du trenger lag 2. | Ubegrenset |
| `host` | Vertens grensesnitt, ARP-tabell og kringkastingsdomene. | Én, siden porten er nodens |
| `macvlan` | Egen MAC og IP på mål-VLAN-et, rett på segmentet med PLS-ene. Trenger Multus. | Ubegrenset |

`macvlan` er grunnen til at modusene finnes, fordi det er meningsløst å skanne et PLS-nettverk fra en pod som bare ser det klyngen ruter til den. Den er trygg med flere instanser og sitter rett på det segmentet, uten portkollisjoner fordi hver instans har sin egen adresse. [Flow-README-en](https://github.com/HotLoop-io/hotloop-flow#deploying-on-kubernetes) dekker modusene og ressursforhåndsvalgene i sin helhet.

:::note[Hvor charten er kjørt]
Charten er installert og utprøvd på en k3s-klynge med fire noder, i standard nettverksmodus `cluster`: pålogging, en flyt rullet ut gjennom API-et, den flyten som overlever en pod-omstart, oppgraderinger og en utrulling fra EmberNET App Store gjennom Fleet. Modusene `host` og `macvlan` rendres, består lint og avvises når de er feilkonfigurert, og er kjørt på ekte maskinvare (2026-11-17).
:::

## Ett VLAN per fane

2.9.0 lar en fane, en underflyt eller en enkelt node binde forbindelsene sine til et nettverksgrensesnitt, slik at én Flow kan ha en fane for hver maskin på en boks der den ene porten bærer et VLAN for hver, selv når alle VLAN-ene har samme subnett og samme enhetsadresser. Fane-måten er miljøvariabelen `FLOW_NETWORK_INTERFACE` på fanen, og hver klientnode på den arver den. 2.9.1 legger til det samme feltet på noden `modbus-server`, så to servere kan lytte på samme adresse og port, én per VLAN.

Poden må se VLAN-grensesnittet, så kjør den med vertens nettverk: `network.mode: host` i charten, eller `Network=host` i en Quadlet-enhet. Å binde en socket til et grensesnitt trenger ingen capability på Linux 5.7 og nyere. På en eldre kjerne trenger det `CAP_NET_RAW`, og chartverdien `bindToInterface.netRaw` (standard `false`) legger til den ene capabilityen og ingenting annet. Det ble bevist i et laboratorium med to nettverksnavnerom som deler `192.168.1.0/24`, og ingenting kjørte på et anleggs eget nettverk.

## Fra EmberNET App Store

Du trenger ikke dette, og det finnes ikke noe EmberNET-trinn noe sted for å kjøre Flow. Men charten bærer etikettene EmberNET App Store ser etter, så hvis du allerede kjører EmberCORE, ligger Flow i katalogen og dukker opp som en flis.

For en tenant på sin egen klynge ruller EmberCORE den ut gjennom Fleet, som trenger EmberCORE 4.9.37 eller nyere. Tidligere versjoner lagde en Fleet-bundle som ikke installerte noe. Fra Flow 2.0.3 setter charten EmberCOREs tenant-etiketter på alt den oppretter.

Fra 2.0.4 får den utrullede flisen navn og ikon riktig. Poden og Servicen bærer annotasjonen `embernet.ai/app-icon`, som som standard er chartens eget ikon, så EmberCORE slutter å gjette et ikon ut fra utgivelsesnavnet, noe som aldri stemte. Sett `embernet.appIcon` for å bruke ditt eget, og server det med `Access-Control-Allow-Origin`, ellers blir flisen tom. Etiketten `embernet.ai/app-name` er nå chartnavnet, ikke utgivelsesnavnet. Instansen står fortsatt i `app.kubernetes.io/instance` og Service-navnet, og ingen selektor endret seg, så det er trygt å oppgradere på stedet.

[Utgivelsesnotatene](https://hotloop.io/releases/flow/) har hver versjon tilbake til 0.1.0.

## Fra kildekoden

Du trenger Go og Node. Editoren bygges først og bygges inn i binæren med `go:embed`, så et Go-bygg uten den feiler på et manglende mønster i stedet for å gi deg en binær uten editor.

```bash
git clone https://github.com/HotLoop-io/hotloop-flow.git
cd hotloop-flow
(cd web && npm ci && npm run build)
go build -o hotloop-flow ./cmd/hotloop-flow
```

Standard datamappe er `/data`, som er riktig i en container og sannsynligvis ikke det du vil ha på den bærbare, så pek den et annet sted:

```bash
export HOTLOOP_FLOW_DATA_DIR=./data
export HOTLOOP_FLOW_ADMIN_USER=admin
export HOTLOOP_FLOW_ADMIN_PASSWORD_HASH="$(./hotloop-flow hash-password -password 'something-long')"
export HOTLOOP_FLOW_CREDENTIAL_SECRET='<the secret>'
./hotloop-flow
```

## Hvis du kommer fra Emberwire 0.1.0

2.x er et rent brudd: 0.1.0 hadde ingen brukere å ødelegge for, og et kompatibilitetslag uten brukere er bare et sted der feil kan bo. `EMBERWIRE_*`-variablene er nå `HOTLOOP_FLOW_*`, de to databasekonfigurasjonsnodetypene er `hotloop-flow-influxdb` og `hotloop-flow-postgres`, WASM-moduler eksporterer `hotloop_flow_*`, målingene heter `hotloop_flow_*`, og utrullingshodet er `HotLoop-Flow-Deployment-Rev`.

En legitimasjonsfil fra 0.1.0 kan ikke leses. Siden 2.0.1 sier Flow det ved oppstart: den nevner filen, sier at Emberwire skrev den, og ber deg legge den til side og skrive inn legitimasjonen på nytt. 0.1.0-imaget ligger fortsatt på `ghcr.io/embernet-ai/emberwire:0.1.0`, og [utgivelsesnotatene](https://hotloop.io/releases/flow/) lister hvert brudd.

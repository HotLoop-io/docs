---
title: "Installer HotLoop Edge {{hotloop}} på k3s/PC"
description: "Installer HotLoop Edge på k3s med Helm eller på en industri-PC med Podman Quadlet, med OPC UA-server og Sparkplug-publisering på fra første oppstart."
sidebar:
  label: "Installasjon"
---

Du kan ha Edge til å lese maskinen din samme time, og to installasjonsveier holder den i gang etter at skallet som startet den er borte. HotLoop Edge kom første gang i 4.18.10. Imaget er `ghcr.io/hotloop-io/hotloop-edge:{{hotloop}}`, bygget for amd64, arm64 og arm/v7, og chartet er `hotloop-edge` i samme Helm-repository som resten av produktfamilien. Begge hentes uten innlogging. En enkel `podman run` er en rask måte å prøve på, og de to veiene under er installasjonene som fortsetter å kjøre.

En klynge får Helm, og en industri-PC eller en rimelig boks uten klynge får Podman Quadlet. Du velger database én gang: TimescaleDB (standard), vanlig PostgreSQL eller en SQLite-fil uten noen databasecontainer i det hele tatt.

## Installer på en klynge med Helm

```bash
helm repo add hotloop https://hotloop.io/hotloop
helm repo update
helm install hotloop hotloop/hotloop-edge --version {{hotloop}} \
  --namespace hotloop --create-namespace
```

Kall releasen `hotloop` uansett hvilket produkt det er. Databasens volum, Secrets og Service er oppkalt etter releasen, så å beholde navnet er det som lar et anlegg gå opp til et større produkt senere.

Det deployer Edge pluss TimescaleDB 2.30.1 på PostgreSQL 17 ved siden av, på et volum på 20 Gi, med 90 dagers historikk. Chartet genererer databasepassordet, MCP-tokenet og et administratorpassord i release-Secret, og gjenbruker dem ved hver oppgradering. Det genererer også `<release>-secret-key`, nøkkelen som krypterer hvert enhetspassord HotLoop lagrer. Den nøkkelen er en del av dataene dine, og [installasjonssiden for Gateway](/nb/gateway/install/#ta-sikkerhetskopi-av-nøkkelen-før-du-trenger-den) forklarer hvorfor og hvordan du sikkerhetskopierer den. Det er den samme nøkkelen.

For vanlig PostgreSQL eller en SQLite-fil setter du `database.type` til `postgresql` eller `sqlite` når du installerer. En SQLite-fil er én skriver på én lokal disk, så den er én replika og aldri NFS. Å bytte database senere er en sikkerhetskopi og en gjenoppretting, fordi den nye databasen starter tom. [Sikkerhetskopier](/nb/iot/backup/) har gjenopprettingen.

### Logg inn og åpne den første skjermen

Brukeren er `admin`. Installasjonsnotatene skriver ut kommandoen som leser passordet tilbake:

```bash
kubectl -n hotloop get secret hotloop \
  -o jsonpath='{.data.admin-password}' | base64 -d
kubectl -n hotloop port-forward svc/hotloop 8080:8080
```

Åpne `http://localhost:8080`. Hver tag starter skrivebeskyttet til noen armerer den, og `safety.allowWrites` forblir `false` til du bestemmer at denne boksen kan flytte maskineri. [Skriveporten](/nb/gateway/write-gate/) har hver sjekk, i rekkefølge.

### Pek OPC UA-serveren og Sparkplug-publiseringen mot anlegget ditt

Begge er på fra første installasjon. Hver av dem hviler til den har det den trenger, så ingen av dem stopper installasjonen eller oppstarten. Sett en av dem til `false`, så lager den ingen listener, Service, volum eller Ingress.

**OPC UA-serveren** er på (`opcuaServer.enabled`), på port 4840, med autentisering på og en generert `opcua-reader`-pålogging som en administrator ser under Innstillinger. Sett `opcuaServer.endpointHost` til navnet en klient når maskinen på, slik at sertifikatet stemmer. [OPC UA-serveren](/nb/edge/opc-ua-server/) har sikkerhetsmodellen, og en klient skriver en armert tag gjennom Safe writes.

**Boksens helse og vertsmonteringen.** OPC UA-serveren i chartet leverer også helsen til denne boksen (CPU, minne, disk og sanntidsjitter når en agent skriver filen) til EmberNET-dashbordet, og lager en innlogging for dashbordet som kan lese tags og verdier og ingenting annet. Det er på som standard: chartet monterer vertens rot på `/host` og dens `/proc` på `/host/proc`, begge skrivebeskyttet, og legger ikke til noen rettigheter. Et cluster som håndhever den begrensede Pod Security-profilen avviser en hostPath, og der setter du `opcuaServer.dashboard.boxHealth.enabled: false` for ingen enhet og ingen monteringer, eller `opcuaServer.dashboard.boxHealth.hostMount: false` for å beholde enheten, med disk- og CPU-avlesningen merket som dårlig og med beskjed om hva som må monteres. [OPC UA-serveren](/nb/edge/opc-ua-server/#maskinhelse-for-embernet-dashbordet) har resten.

**Sparkplug-publisering** er på (`edgePublish.enabled`) og venter på et mål. Sett `edgePublish.broker` og `edgePublish.group`, eller la en administrator legge dem inn under Innstillinger, "Hvor alarmer og målinger går" (det som er lagret der gjelder foran verdiene, og edge-publisereren henter det ved neste omstart). Sett også `edgePublish.node`, ellers er node-id-en utgivelsesnavnet. Videresendingskøen ligger på et volum på 1 Gi, `edgePublish.queueMaxBytes` er som standard 64 MiB (omtrent 248 000 målinger: omtrent to minutter ved 2 000 målinger i sekundet, ved omtrent 240 byte per måling), og over det droppes de eldste målingene og telles. `0` er ubegrenset, og et langt nok avbrudd fyller da volumet. Edge-publisering krever `replicaCount` 1, og chartet nekter å rendre ellers. [Edge-publisering og store-and-forward](/nb/edge/edge-publish/) har det den gjør når opplenken dør.

### Sett disse verdiene før et ekte anlegg avhenger av Edge

| Verdi | Standard | Hvorfor du endrer den |
|---|---|---|
| `plant.name`, `plant.siteId` | `HotLoop`, tom | Hva anlegget heter på skjermer, i sider og for andre lokasjoner. |
| `global.timezone` | `America/New_York` | Tidsplaner og skiftbytter går etter den. Den må være et ekte sonenavn. |
| `publicUrl` | tom | Adressen en telefon på anleggets Wi-Fi når HotLoop på. Uten den har varsler ingen lenke tilbake. |
| `safety.allowWrites` | `false` | Hovedbryteren. Av, skriver ingenting til en maskin, fra noe sted. |
| `historian.retentionDays` | `90` | Antall dager med historikk som beholdes. |
| `database.postgresql.persistence.size` | `20Gi` | Her bor historikken din. Dimensjoner den etter antall tags og oppbevaringen over. |
| `opcuaClient.persistence.enabled` | `false` | Slå den på før du legger til en sikret OPC UA-enhet, slik at klientens sertifikater overlever en omstart. |
| `secretKey.existingSecret` | tom | En Secret du styrer selv, med nøkkelen til enhetspassordene. Sett den hvis du rendrer chartet med `helm template`. |

## Installer på en PC med Podman Quadlet

Quadlet gjør containerne til ekte systemd-tjenester. De starter ved oppstart uten at noen er innlogget, starter på nytt når de dør og logger til journalen. Det trenger **Podman 5.0 eller nyere**. Debian Bookworm leveres med Podman 4.3, som ikke har Quadlet, så en rimelig boks hører hjemme på Trixie eller nyere. Legg databasevolumet på en USB-SSD og ikke på SD-kortet.

Enhetene ligger i `edge/`-mappen i HotLoop-repositoryet, under `deploy/quadlet/`, og har de samme navnene som IoT og Gateway sine. [Podman Quadlet](/nb/install/quadlet/) forklarer hver fil.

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

Åpne deretter `http://<this box>:8080` og logg inn som `admin`. Ta vare på en kopi av nøkkelen et annet sted enn på denne boksen, for med nøkkelen slipper du å skrive inn et enhetspassord på nytt.

Enheten publiserer port 8080. OPC UA-serveren (4840) og den innebygde MQTT-megleren (1883) er på inne i containeren, og en `PublishPort=`-linje i `hotloop.container` når begge utenfra boksen. Quadlet-enheten beholder 90 dagers historikk som standard, akkurat som chartet.

For vanlig PostgreSQL tar du TimescaleDB-enheten og legger `Environment=HOTLOOP_HISTORIAN_TIMESCALE=false` til `hotloop.container`. For en SQLite-fil bruker du filene i `edge/sqlite/` og ingenting fra mappen over, fordi de deler enhetsnavn: `hotloop.container`, `hotloop-data.volume` og to hemmeligheter, `hotloop-secret-key` og `hotloop-admin-password-hash`.

Enheten følger `:stable`, og Podman flytter den når tidsuret er på:

```bash
sudo systemctl enable --now podman-auto-update.timer
```

Et nytt image migrerer databasen på vei opp, og hvis det ikke kan starte, setter Podman det forrige tilbake. Databasecontaineren følger ikke `:stable`, så du velger selv når en databaseoppgradering skjer. [Trygge oppdateringer](/nb/install/auto-update/) forklarer hva en oppdatering gjør, hva en tilbakerulling ikke kan angre og hvordan du holder oppdateringer tilbake til du sier fra. Ta en sikkerhetskopi før du slår på oppdateringer.

## Gå opp et produkt uten å miste historikken

Å gå fra IoT til Edge til Gateway beholder hver enhet, tag, entitet, automasjon, alarm, bruker og time med historikk. På Quadlet handler det om å kopiere det større produktets `hotloop.container` og `hotloop-db.container` over dine, og [produktoversikten](/nb/products/) har Helm-formen. Overgangen er kjørt på Quadlet, IoT så Edge så Gateway på ett databasevolum, og som en `helm upgrade` på en ekte klynge. Ta en sikkerhetskopi først, og la boksen bli på produktet sitt når den har gått opp.

## Utprøvd under systemd og på ekte maskinvare

Edges Quadlet-enheter er kjørt under systemd, rootless, også en oppdatering som migrerer, ikke kan starte og rulles tilbake. En ekte rimelig boks under systemd som root og 32-bits arm-imagene er kjørt på ekte maskinvare, på bare metal (2026-11-17).

## Bruk Edge gratis under HotLoop Source License

HotLoop Edge er under HotLoop Source License Agreement 1.0. Under HotLoop Source License Agreement 1.0 er det gratis å bruke og har tilgjengelig kildekode. Hver versjon går over til AGPL-3.0 eller nyere fire år etter utgivelsen. Bruk hjemme er gratis, og det samme gjelder skoler, ideelle organisasjoner og offentlige organer for deres egen drift. Se [lisenssiden](/nb/license/) og [Bruke HotLoop i en bedrift](/nb/business/).

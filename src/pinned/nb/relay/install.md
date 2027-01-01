---
title: "Installer HotLoop Relay: Helm eller Quadlet"
description: "Kjør HotLoop Relay på en klynge med Helm, eller på en rimelig boks eller industri-PC med Podman Quadlet, med enhetsfilene inkludert."
sidebar:
  label: "Installasjon"
---

To installasjonsveier holder målingene fra maskinen din videresendt når opplenken faller ut. HotLoop Relay kjører fra Helm-chartet på en klynge eller fra en Podman Quadlet-enhet på en boks som ikke står i en. Begge starter ved oppstart og starter på nytt når de dør. En bar `podman run` fra en SSH-økt er en rask måte å prøve Relay på. Containeren forsvinner med økten når noen logger ut, og historianen ender opp med et hull ingen merker, så bruk Helm eller Quadlet for en Relay som betyr noe.

Uansett hvilken vei du velger, trenger Relay to ting: en megler å publisere til og en Sparkplug-gruppe-id. Imaget hentes uten innlogging.

## Oppgrader en eksisterende Edge Relay på stedet

Edge Relay er nå HotLoop Relay. En installasjon som allerede kjører fortsetter å virke. Imaget `ghcr.io/hotloop-io/hotloop-edge-relay` er det samme imaget, `:stable` inkludert. Oppgrader en eksisterende Helm-release med chartet `hotloop-edge-relay`, så pod-selektoren forblir den samme. En ny installasjon bruker `hotloop-relay`. Binærfilen `/edge-relay` er den samme filen som `/relay`. `HOTLOOP_EDGE_RELAY_*` leses når `HOTLOOP_RELAY_*` ikke er satt. Quadlet-filen `edge-relay.container` installerer fortsatt `edge-relay.service`. Installer bare én av de to filene, `edge-relay.container` eller `relay.container`. Konfigurasjons-topicet `hotloop/edge-relay-config/<group>/<node>` er uendret.

:::note[Kommer du fra 4.17.0 eller 4.16.0]
Oppgrader chartet med `--reset-then-reuse-values`, og Quadlet-brukere tar den nye `relay.container`, som følger `:stable` i stedet for å feste en utgivelse. [Oppgradering fra 4.18.10](/nb/gateway/upgrading/#quadlet-og-relay) har Relays del.
:::

## Beskriv enhetene og taggene dine i én enhetsfil

Begge måtene leser det samme dokumentet: enhetene som skal avspørres og taggene som skal leses på dem.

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

Dette er de samme enhets- og tag-formene som Gateways API tar imot, sjekket med de samme reglene: en enhet trenger en protokoll HotLoop kjenner, og en tag trenger en enhet som finnes. I tillegg fanger Relay de to feilene en håndredigert fil gjør og som en database ville fanget. Den avviser en enhets-id deklarert to ganger og en tag som peker på en enhet som aldri ble deklarert.

Relay leser den lokale filen ved oppstart og igjen når en push fjernes, så start Relay på nytt etter at du endrer den. En enhetsfil pushet fra en Gateway er den som gjelder live, og den går foran den lokale filen så lenge den finnes.

Filen kan også bære en `discovery`-liste med MQTT-meglere Relay lytter til for enheter som melder seg selv, bare lesing. [Referansen](/nb/relay/reference/) har formatet.

En enhets `config`-blokk kan inneholde legitimasjon, som OPC UA `username` og `password`. De står i den filen i klartekst, og Relay har ingen API å skjule dem bak, så det betyr noe hvor filen ligger. Begge veiene under dekker det.

## Installer på en klynge med Helm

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

Sett `edgePublish.broker` og `edgePublish.group`, for chartet nekter å rendre uten dem. Sett også `edgePublish.node`. Står det tomt, er det poden sitt vertsnavn, og poden til en Deployment får nytt navn hver gang den erstattes. Etter neste node-drain ville Gateways flåte og hver Sparkplug-vert oppstrøms sett en helt ny edge-node, og den du registrerte ville vist seg frakoblet.

Brokerpassord: legg det i `edgePublish.password`, eller navngi en Secret med en `password`-nøkkel i `edgePublish.existingSecret`. Slå på `edgePublish.tls` hvis brokeren snakker TLS.

`devices.yaml` har de samme to listene som enhetsfilen, under `devices:` og `tags:`:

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

Disse havner i en ConfigMap og i Helm-releasens oppføring. Alle som kan lese ConfigMaps i namespacet kan lese dem. Hvis en enhet har et passord, legg hele enhetsfilen i en Secret under nøkkelen `devices.json` og navngi den. Secret monteres i stedet for ConfigMap, og `devices` og `tags` ignoreres:

```bash
kubectl -n hotloop create secret generic press-devices --from-file=devices.json
helm upgrade press-line-3 hotloop/hotloop-relay --version {{hotloop}} \
  --reset-then-reuse-values --set devicesSecret=press-devices
```

Bruk `--reset-then-reuse-values` og hopp over `--reuse-values`. Den vanlige spiller av igjen verdiene releasen allerede har og hopper over enhver standard et nyere chart la til. På en Relay installert på 4.16.0 dropper den `pushedDevicesFile`, så en push går rett tilbake til å dø på den skrivebeskyttede monteringen, og ingenting feiler for å si fra.

Installasjonsnotatene advarer deretter om at ingen enheter er konfigurert, fordi de teller chartets `devices`-liste, som du lot stå tom. Sjekk `/status` i stedet:

```bash
kubectl -n hotloop logs deploy/press-line-3
kubectl -n hotloop port-forward svc/press-line-3 8081:8081
curl localhost:8081/status
```

### Videresendingskøen og volumet dens

Videresendingskøen ligger på sin egen PVC, 256Mi som standard (`persistence.size`), så bufrede målinger overlever at poden flytter seg. Samme volum holder OPC UA-klientsertifikatet og tillitslageret i `/data/opcua-client-pki`. En sikret server stoler da på Relay én gang og ikke etter hver omstart.

`edgePublish.queueMaxBytes` er 64 MiB som standard (`67108864`), der det før var `0`, ubegrenset. Forbi grensen droppes og telles de eldste målingene. Det er rundt 248 000 målinger, rundt to minutter ved 2 000 målinger i sekundet, så dimensjoner den ut fra din egen rate, rundt 240 byte per måling med korte tag-navn (målt på samme kø i Edge 4.21.1), og hold den godt under `persistence.size`. Sett den til `0`, og den er ubegrenset igjen: et langt nok meglerbrudd fyller da volumet i stedet for å droppe gamle målinger, et fullt volum er et nytt brudd oppå det første, og installasjonsnotatene sier det. En Relay oppgradert med `--reuse-values` beholder det den hadde.

Du kan kjøre med `persistence.enabled=false` siden 4.17.0 (på 4.16.0 drepte det Relay ved oppstart). Relay bruker da en emptyDir på `/data` begrenset til `persistence.size`. Hver erstatning av poden mister videresendingskøen og hver måling bufret i den. En node-drain, en eviction, en `kubectl delete pod` og en `helm upgrade` som ruller poden erstatter den alle. Erstatningen mister også enhver pushet enhetsfil, så Relay går tilbake til chartets `devices`, og den mister OPC UA-klientsertifikatet, så hver sikret server stoler på Relay fra scratch igjen. Installasjonsnotatene skriver ut den advarselen. Det passer for en prøve, og en Relay hvis målinger betyr noe beholder PVC-en.

En pushet enhetsfil ligger på det samme volumet, på `/data/pushed-devices.json` (`pushedDevicesFile` i chartets verdier). Den går foran chartets `devices` så lenge den finnes, gjennom omstarter, ny planlegging og en `helm upgrade` som endrer `devices`. Relay logger hvilken fil den startet fra. For å gå tilbake til chartets liste, fjern pushen med `DELETE /api/fleet/{id}/config` på Gateway mens Relay er tilkoblet, og den bytter til chartets liste med en gang. En push gjelder også live, uten omstart.

## Installer på en boks med Podman Quadlet

Bruk Quadlet på en rimelig boks eller en industri-PC utenfor enhver klynge. Det gjør containeren til en ekte systemd-tjeneste. Tjenesten starter ved oppstart uten at noen er innlogget, starter på nytt når den dør og logger til journalen. Denne enheten ble kjørt på Podman 4.9.3, og nøklene ble sjekket mot `quadlet`-binærfilen fra Podman 5.8.6. Debian Bookworm leveres med Podman 4.3, som ikke har Quadlet, så bruk Trixie eller nyere.

Unit-en og datavolumet ligger i `deploy/quadlet/` i HotLoop-repoet, ved siden av `devices.example.json`. Lag katalogene først:

```bash
sudo mkdir -p /etc/containers/systemd /etc/relay
```

Lagre dette som `/etc/containers/systemd/relay.container`, og endre broker, gruppe og node for denne maskinen:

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

Og dette som `/etc/containers/systemd/relay-data.volume`. Det inneholder videresendingskøen og enhver pushet enhetsfil. Det er et navngitt volum slik at det overlever en `podman system prune`, og slik at eierskapet samsvarer med containerens ikke-root-bruker uten en chown:

```ini
[Volume]
```

Legg enhetsfilen i `/etc/relay/devices.json`, deretter:

```bash
printf '%s' 'your-broker-password' | \
  sudo podman secret create relay-broker-password -
sudo systemctl daemon-reload
sudo systemctl start relay.service
sudo systemctl status relay.service
curl localhost:8081/status
```

Hvis megleren din tar imot anonyme tilkoblinger, hopp over hemmeligheten og slett `Secret=`-linjen, noe som passer for et isolert OT-nett. `:Z` på monteringen av enhetsfilen er for SELinux, og harmløs på en distribusjon uten.

For å endre enheter fra boksen redigerer du filen og kjører `sudo systemctl restart relay.service`. En enhetsfil pushet fra Gateway trenger ikke noe av det, fordi den gjelder live. Mens en push er på plass, er den det Relay kjører og starter fra, så endringene dine i den lokale filen trer i kraft når du fjerner pushen med `DELETE /api/fleet/{id}/config` på Gateway. Når noe ser galt ut, kjør `sudo journalctl -u relay.service` før noe annet. Relay sier hvilken fil den er på, og hvorfor den avviste en enhetsfil eller en push, og å lese det tar mindre tid enn å tvile på JSON-en din.

### La Podman oppdatere Relay og rulle tilbake et dårlig image

Unit-en følger `:stable`, og Podman flytter den når tidtakeren er på:

```bash
sudo systemctl enable --now podman-auto-update.timer
```

Når timeren utløses, henter Podman `:stable`, og hvis digesten endret seg, starter den enheten på nytt på det nye imaget. Enheten er ikke oppe før Relays egen healthcheck består, så hvis det nye imaget aldri gjør det, setter Podman det forrige tilbake og starter det. En utgivelse som ikke kan starte koster noen minutter på én boks, og Relay blir ikke stående nede. Videresendingskøen og en pushet enhetsfil ligger på datavolumet, som et nytt image ikke rører. Gateways flåteliste viser hver Relays versjon og image-digest og logger en linje når en endres.

Podman oppdaterer alle merkede containere på maskinen når den kjører, ikke bare denne. Et anlegg som vil at en person skal si når, har to opt-ins, begge i `deploy/quadlet/`. `relay-hold.conf` holder oppdateringer tilbake til en administrator på Gateway godkjenner dem med `POST /api/fleet/{id}/update`, og den trenger timeren av for hele maskinen. `update-window.conf` lar timeren utløses bare i et vindu, som søndag klokken 03:00. Gateway lister hva hver Relay kjører nå. Tilbakeholdelsen ble kjørt med en ekte oppdatering holdt i 30 sekunder og så tatt imot ved godkjenning, og referansesiden, [Oppdatere en Relay](/nb/relay/reference/#oppdatere-en-relay), har alt den gjør og ikke kan.

## Styr hver Relay fra én Gateway

Flåtestyring er på som standard i Gateway. Uten `HOTLOOP_FLEET_BROKER` lytter den på Gateways egen innebygde megler, så en Relay pekt mot Gateway dukker opp uten noe oppsett. For å bruke en annen megler, pek `HOTLOOP_FLEET_BROKER` mot megleren Relay-ene publiserer til, med `HOTLOOP_FLEET_USER`, `HOTLOOP_FLEET_PASSWORD` og `HOTLOOP_FLEET_TLS` hvis den trenger dem. Gateway-chartet har ingen egne flåteverdier, så de går i dets `extraEnv`:

```yaml
extraEnv:
  - name: HOTLOOP_FLEET_ENABLED
    value: "true"
  - name: HOTLOOP_FLEET_BROKER
    value: tcp://gateway.plant.local:1883
```

Registrer deretter hver Relay med gruppe og node. En Relay som dukker opp på megleren blir et flåtemedlem når du registrerer den. `POST` dette til `/api/fleet` som en bruker med `fleet.write`:

```json
{
  "id": "press-line-3",
  "name": "Press line 3",
  "group": "Plant1",
  "nodeId": "press-line-3",
  "statusUrl": "http://press-line-3.hotloop.svc:8081"
}
```

`statusUrl` er valgfri. Uten den vet Gateway pålogget og frakoblet fra births og deaths. Med den spør Gateway også Relays `/status` om kødybde og enhetstall. En Relay den ikke når vises som utilgjengelig, aldri som en frisk null. Quadlet-enheten over publiserer 8081 på `127.0.0.1`. Endre `PublishPort=` slik at en Gateway på en annen boks når `/status`, og da når alle på det nettverket den også.

Derfra følger Gateway Relay. Den kan sende `POST /api/fleet/{id}/rebirth`, `POST /api/fleet/{id}/restart`, `POST /api/fleet/{id}/update` eller `POST /api/fleet/{id}/config`. Den siste er pushen, tilgjengelig fra 4.17.0 og gjeldende live fra 4.18.10. `DELETE /api/fleet/{id}/config` fjerner en push, og Relay går med en gang tilbake til sin lokale fil. Du styrer alt dette gjennom API-et og MCP. Før du stoler på noe av det, lås meglerens ACL slik at bare Gateway kan publisere kommandoer og enhetsfiler. [Oversikten](/nb/relay/overview/#hvem-som-kan-kommandere-det) sier hvorfor.

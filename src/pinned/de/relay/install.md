---
title: "HotLoop Relay mit Helm oder Quadlet"
description: "Betreiben Sie HotLoop Relay auf einem Cluster mit Helm oder auf einer kostengünstigen Box oder einem Industrie-PC mit Podman Quadlet, Unit-Dateien inklusive."
sidebar:
  label: "Installation"
---

Zwei Installationswege halten die Messwerte Ihrer Maschine weitergeleitet, wenn der Uplink ausfällt. HotLoop Relay läuft aus dem Helm-Chart auf einem Cluster. Auf einer Box außerhalb eines Clusters läuft es aus einer Podman-Quadlet-Unit. Beide starten beim Booten und starten neu, wenn sie sterben. Ein einfaches `podman run` aus einer SSH-Sitzung ist ein schneller Weg, das Relay auszuprobieren. Der Container geht mit der Sitzung, wenn sich jemand abmeldet. Der Historian bekommt dann ein Loch, das niemand bemerkt, nutzen Sie also Helm oder Quadlet für ein Relay, auf das es ankommt.

Welchen Weg Sie auch wählen, das Relay braucht zwei Dinge: einen Broker zum Veröffentlichen und eine Sparkplug-Gruppen-ID. Das Image lässt sich ohne Login laden.

## Aktualisieren Sie ein vorhandenes Edge Relay an Ort und Stelle

Edge Relay ist jetzt HotLoop Relay. Eine laufende Installation funktioniert weiter. Das Image `ghcr.io/hotloop-io/hotloop-edge-relay` ist dasselbe Image, einschließlich `:stable`. Aktualisieren Sie ein vorhandenes Helm-Release mit dem Chart `hotloop-edge-relay`, damit der Pod-Selektor gleich bleibt. Eine Neuinstallation nutzt `hotloop-relay`. Die Binärdatei `/edge-relay` ist dieselbe Datei wie `/relay`. `HOTLOOP_EDGE_RELAY_*` wird gelesen, wenn `HOTLOOP_RELAY_*` nicht gesetzt ist. Die Quadlet-Datei `edge-relay.container` installiert weiter `edge-relay.service`. Installieren Sie nur eine der beiden Dateien, `edge-relay.container` oder `relay.container`. Das Konfigurations-Topic `hotloop/edge-relay-config/<group>/<node>` bleibt unverändert.

:::note[Von 4.17.0 oder 4.16.0 kommend]
Aktualisieren Sie das Chart mit `--reset-then-reuse-values`. Quadlet-Nutzer nehmen die neue `relay.container`, die `:stable` folgt, statt ein Release festzulegen. [Upgrade ab 4.18.10](/de/gateway/upgrading/#quadlet-und-das-relay) hat den Teil des Relays.
:::

## Beschreiben Sie Ihre Geräte und Tags in einer Gerätedatei

Beide Wege lesen dasselbe Dokument: die abzufragenden Geräte und die darauf zu lesenden Tags.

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

Das sind dieselben Geräte- und Tag-Formen, die die API des Gateways nimmt, mit denselben Regeln geprüft. Ein Gerät braucht ein Protokoll, das HotLoop kennt, und ein Tag braucht ein Gerät, das existiert. Darüber hinaus fängt das Relay die zwei Fehler ab, die eine von Hand bearbeitete Datei macht und die eine Datenbank gefangen hätte. Es lehnt eine doppelt deklarierte Geräte-ID ab und ein Tag, das auf ein nie deklariertes Gerät zeigt.

Das Relay liest die lokale Datei beim Start und erneut, wenn ein Push gelöscht wird. Starten Sie das Relay nach einer Änderung neu. Eine vom Gateway gepushte Gerätedatei gilt live. Sie gewinnt gegen die lokale Datei, solange sie existiert.

Die Datei kann auch eine Liste `discovery` von MQTT-Brokern tragen. Das Relay hört sie nur lesend nach Geräten ab, die sich selbst melden. [Die Referenz](/de/relay/reference/) hat das Format.

Der Block `config` eines Geräts kann Zugangsdaten halten, etwa `username` und `password` eines OPC UA. Sie stehen in dieser Datei im Klartext. Das Relay hat keine API, hinter der man sie verbergen könnte, also kommt es darauf an, wo die Datei liegt. Beide Wege unten decken das ab.

## Installieren Sie auf einem Cluster mit Helm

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

Setzen Sie `edgePublish.broker` und `edgePublish.group`, denn das Chart lässt sich ohne sie nicht rendern. Setzen Sie auch `edgePublish.node`. Leer gelassen ist es der Hostname des Pods, der sich jedes Mal ändert, wenn ein Deployment den Pod ersetzt. Nach dem nächsten Node-Drain würden die Flotte des Gateways und jeder Sparkplug-Host weiter oben einen neuen Edge-Knoten sehen. Der, den Sie registriert haben, erschiene offline.

Broker-Passwort: Tragen Sie es in `edgePublish.password` ein, oder nennen Sie ein Secret mit einem `password`-Schlüssel in `edgePublish.existingSecret`. Schalten Sie `edgePublish.tls` ein, wenn der Broker TLS spricht.

`devices.yaml` enthält dieselben zwei Listen wie die Gerätedatei, unter `devices:` und `tags:`:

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

Diese landen in einer ConfigMap und im Helm-Release-Eintrag. Jeder, der ConfigMaps im Namespace lesen kann, kann sie lesen. Trägt ein Gerät ein Passwort, legen Sie die ganze Gerätedatei in ein Secret unter dem Schlüssel `devices.json`. Nennen Sie stattdessen dieses Secret. Das Secret wird anstelle der ConfigMap eingehängt, und `devices` und `tags` werden ignoriert:

```bash
kubectl -n hotloop create secret generic press-devices --from-file=devices.json
helm upgrade press-line-3 hotloop/hotloop-relay --version {{hotloop}} \
  --reset-then-reuse-values --set devicesSecret=press-devices
```

Nutzen Sie `--reset-then-reuse-values` und lassen Sie `--reuse-values` weg. Das einfache spielt die Werte wieder ein, die das Release schon hat, und überspringt jeden Standard, den ein neueres Chart hinzugefügt hat. Bei einem mit 4.16.0 installierten Relay verliert es `pushedDevicesFile`. Ein Push stirbt dann wieder am schreibgeschützten Mount, und nichts schlägt fehl, um es Ihnen zu sagen.

Die Installationshinweise warnen dann, dass keine Geräte konfiguriert sind. Sie zählen die Liste `devices` des Charts, die Sie leer gelassen haben. Prüfen Sie stattdessen `/status`:

```bash
kubectl -n hotloop logs deploy/press-line-3
kubectl -n hotloop port-forward svc/press-line-3 8081:8081
curl localhost:8081/status
```

### Die Weiterleitungswarteschlange und ihr Volume

Die Weiterleitungs-Warteschlange liegt auf einem eigenen PVC, standardmäßig 256Mi (`persistence.size`), sodass gepufferte Messwerte überleben, wenn der Pod umzieht. Dasselbe Volume hält das OPC-UA-Client-Zertifikat und seinen Trust Store unter `/data/opcua-client-pki`. Ein gesicherter Server vertraut dem Relay dann einmal und nicht nach jedem Neustart.

`edgePublish.queueMaxBytes` ist standardmäßig 64 MiB (`67108864`), wo es früher `0` war, unbegrenzt. Über der Grenze werden die ältesten Messwerte verworfen und gezählt. Das sind etwa 248.000 Messwerte, oder etwa zwei Minuten bei 2.000 Messwerten pro Sekunde. Bemessen Sie es nach Ihrer eigenen Rate. Ein Messwert braucht etwa 240 Bytes bei kurzen Tag-Namen, gemessen an derselben Warteschlange in Edge 4.21.1. Halten Sie es bequem unter `persistence.size`. Setzen Sie es auf `0`, und es ist wieder unbegrenzt. Ein ausreichend langer Broker-Ausfall füllt dann das Volume, statt alte Messwerte zu verwerfen. Ein volles Volume ist ein zweiter Ausfall auf dem ersten, und die Installationshinweise sagen das. Ein mit `--reuse-values` aktualisiertes Relay behält, was es hatte.

Sie können seit 4.17.0 mit `persistence.enabled=false` laufen (unter 4.16.0 tötete es das Relay beim Booten). Das Relay nutzt dann ein emptyDir unter `/data`, begrenzt auf `persistence.size`. Jeder Pod-Austausch verliert die Weiterleitungswarteschlange und jeden darin gepufferten Messwert. Ein Node-Drain, eine Eviction, ein `kubectl delete pod` und ein `helm upgrade`, der den Pod ausrollt, ersetzen ihn alle. Der Ersatz verliert auch jede gepushte Gerätedatei, sodass das Relay zu den `devices` des Charts zurückgeht. Er verliert auch das OPC-UA-Client-Zertifikat, sodass jeder gesicherte Server dem Relay wieder von vorn vertraut. Die Installationshinweise geben diese Warnung aus. Das passt zu einem Test, und ein Relay, auf dessen Messwerte es ankommt, behält das PVC.

Eine gepushte Gerätedatei liegt auf demselben Volume, unter `/data/pushed-devices.json` (`pushedDevicesFile` in den Werten des Charts). Sie gewinnt gegen die `devices` des Charts, solange sie existiert. Das gilt über Neustarts, Neuplanungen und einen `helm upgrade`, der `devices` ändert, hinweg. Das Relay protokolliert, von welcher Datei es gebootet hat. Um zur Liste des Charts zurückzukehren, löschen Sie den Push, während das Relay verbunden ist. Senden Sie `DELETE /api/fleet/{id}/config` an das Gateway. Es schaltet sofort auf die Liste des Charts um. Ein Push gilt ebenfalls live, ohne Neustart.

## Installieren Sie auf einer Box mit Podman Quadlet

Nutzen Sie Quadlet auf einer kostengünstigen Box oder einem Industrie-PC außerhalb jedes Clusters. Es macht aus dem Container einen echten systemd-Dienst. Der Dienst startet beim Booten ohne angemeldeten Benutzer, startet nach einem Absturz neu und schreibt ins Journal. Diese Unit lief auf Podman 4.9.3, und ihre Schlüssel wurden mit dem `quadlet`-Binary von Podman 5.8.6 geprüft. Debian Bookworm liefert Podman 4.3 ohne Quadlet, also nutzen Sie Trixie oder neuer.

Die Unit und ihr Datenvolume liegen in `deploy/quadlet/` im HotLoop-Repository, neben `devices.example.json`. Legen Sie zuerst die Verzeichnisse an:

```bash
sudo mkdir -p /etc/containers/systemd /etc/relay
```

Speichern Sie dies als `/etc/containers/systemd/relay.container` und ändern Sie Broker, Gruppe und Knoten für diesen Rechner:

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

Und dies als `/etc/containers/systemd/relay-data.volume`. Es hält die Weiterleitungswarteschlange und jede gepushte Gerätedatei. Da es ein benanntes Volume ist, übersteht es ein `podman system prune`. Sein Besitzer stimmt ohne chown mit dem Nicht-Root-Benutzer des Containers überein:

```ini
[Volume]
```

Legen Sie die Gerätedatei unter `/etc/relay/devices.json` ab, dann:

```bash
printf '%s' 'your-broker-password' | \
  sudo podman secret create relay-broker-password -
sudo systemctl daemon-reload
sudo systemctl start relay.service
sudo systemctl status relay.service
curl localhost:8081/status
```

Wenn Ihr Broker anonyme Verbindungen annimmt, lassen Sie das Secret weg und löschen Sie die Zeile `Secret=`, was für ein isoliertes OT-Netz passt. Das `:Z` am Mount der Gerätedatei ist für SELinux und harmlos auf einer Distribution ohne.

Um Geräte von der Box aus zu ändern, bearbeiten Sie die Datei und führen Sie `sudo systemctl restart relay.service` aus. Eine vom Gateway gepushte Gerätedatei braucht nichts davon, denn sie gilt live. Solange ein Push besteht, ist er das, was das Relay ausführt und von dem es bootet. Ihre Änderungen an der lokalen Datei wirken, sobald Sie den Push mit `DELETE /api/fleet/{id}/config` am Gateway löschen. Wenn etwas falsch aussieht, nutzen Sie vor allem anderen `sudo journalctl -u relay.service`. Das Relay sagt, auf welcher Datei es ist und warum es eine Gerätedatei oder einen Push abgelehnt hat. Das zu lesen dauert weniger, als Ihrem JSON zu misstrauen.

### Lassen Sie Podman das Relay aktualisieren und ein schlechtes Image zurückrollen

Die Unit folgt `:stable`, und Podman aktualisiert sie, sobald sein Timer läuft:

```bash
sudo systemctl enable --now podman-auto-update.timer
```

Wenn der Timer feuert, zieht Podman `:stable`, und hat sich der Digest geändert, startet es die Unit auf dem neuen Image neu. Die Unit ist erst oben, wenn der eigene Healthcheck des Relays besteht. Tut er das auf dem neuen Image nie, setzt Podman das vorherige zurück und startet dieses. Ein Release, das nicht starten kann, kostet auf einer Box ein paar Minuten, und das Relay bleibt nicht aus. Die Weiterleitungswarteschlange und eine gepushte Gerätedatei liegen auf dem Daten-Volume, das ein neues Image nicht berührt. Die Flottenliste des Gateways zeigt Version und Image-Digest jedes Relays und protokolliert eine Zeile, wenn sich eines ändert.

Podman aktualisiert jeden beschrifteten Container auf der Maschine, wenn es läuft, nicht nur diesen. Ein Werk, das will, dass eine Person sagt, wann, hat zwei Opt-ins, beide in `deploy/quadlet/`. `relay-hold.conf` hält Updates zurück, bis ein Administrator am Gateway sie mit `POST /api/fleet/{id}/update` freigibt. Es braucht den Timer für die ganze Maschine aus. `update-window.conf` lässt den Timer nur in einem Fenster feuern, etwa sonntags um 03:00. Das Gateway listet, was jedes Relay jetzt ausführt. Das Halten wurde mit einem echten Update durchgespielt, das 30 Sekunden zurückgehalten und dann auf Freigabe übernommen wurde. Die Referenzseite [Ein Relay aktualisieren](/de/relay/reference/#ein-relay-aktualisieren) hat alles, was es tut und nicht kann.

## Verwalten Sie jedes Relay von einem Gateway aus

Die Flottenverwaltung ist im Gateway standardmäßig an. Ohne `HOTLOOP_FLEET_BROKER` lauscht es auf dem eigenen eingebetteten Broker des Gateways. Ein auf das Gateway gerichtetes Relay erscheint dann ohne jede Konfiguration. Um einen anderen Broker zu nutzen, richten Sie `HOTLOOP_FLEET_BROKER` auf den Broker, auf dem die Relays veröffentlichen. Fügen Sie `HOTLOOP_FLEET_USER`, `HOTLOOP_FLEET_PASSWORD` und `HOTLOOP_FLEET_TLS` hinzu, wenn er sie braucht. Das Gateway-Chart hat keine eigenen Flottenwerte, sie kommen also in sein `extraEnv`:

```yaml
extraEnv:
  - name: HOTLOOP_FLEET_ENABLED
    value: "true"
  - name: HOTLOOP_FLEET_BROKER
    value: tcp://gateway.plant.local:1883
```

Registrieren Sie dann jedes Relay mit Gruppe und Knoten. Ein Relay, das auf dem Broker erscheint, wird zum Flottenmitglied, wenn Sie es registrieren. Senden Sie per `POST` Folgendes an `/api/fleet` als Benutzer mit `fleet.write`:

```json
{
  "id": "press-line-3",
  "name": "Press line 3",
  "group": "Plant1",
  "nodeId": "press-line-3",
  "statusUrl": "http://press-line-3.hotloop.svc:8081"
}
```

`statusUrl` ist optional. Ohne ihn kennt das Gateway online und offline aus Births und Deaths. Mit ihm fragt das Gateway außerdem den `/status` des Relays nach Warteschlangentiefe und Gerätezahlen ab. Ein Relay, das es nicht erreicht, erscheint als nicht erreichbar, nie als gesunde Null. Die Quadlet-Unit oben veröffentlicht 8081 auf `127.0.0.1`. Ändern Sie `PublishPort=`, damit ein Gateway auf einer anderen Box `/status` erreicht, und dann erreicht es auch jeder in diesem Netz.

Ab dann verfolgt das Gateway das Relay. Es kann `POST /api/fleet/{id}/rebirth`, `POST /api/fleet/{id}/restart`, `POST /api/fleet/{id}/update` oder `POST /api/fleet/{id}/config` senden. Das Letzte ist der Push, verfügbar ab 4.17.0 und live wirkend ab 4.18.10. `DELETE /api/fleet/{id}/config` löscht einen Push, und das Relay geht sofort zu seiner lokalen Datei zurück. Sie steuern all das über die API und MCP. Bevor Sie sich auf etwas davon verlassen, sperren Sie die ACL des Brokers ab. Nur das Gateway sollte Befehle und Gerätedateien veröffentlichen. [Die Übersicht](/de/relay/overview/#wer-es-steuern-darf) sagt warum.

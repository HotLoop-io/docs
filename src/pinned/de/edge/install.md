---
title: "HotLoop Edge {{hotloop}} auf k3s oder PC"
description: "Installieren Sie HotLoop Edge auf k3s mit Helm oder auf einem Industrie-PC mit Podman Quadlet, mit OPC-UA-Server und Sparkplug-Veröffentlichung ab dem Start."
sidebar:
  label: "Installation"
---

Sie können Edge noch in derselben Stunde Ihre Maschine lesen lassen, und zwei Installationswege halten es am Laufen, auch wenn die Shell, die es gestartet hat, längst beendet ist. HotLoop Edge erschien zum ersten Mal in 4.18.10. Das Image ist `ghcr.io/hotloop-io/hotloop-edge:{{hotloop}}`, gebaut für amd64, arm64 und arm/v7, und das Chart heißt `hotloop-edge` und liegt im selben Helm-Repository wie der Rest der Produktfamilie. Beides lässt sich ohne Login laden. Ein einfaches `podman run` eignet sich zum Ausprobieren, und die beiden Wege unten sind die Installationen, die dauerhaft laufen.

Ein Cluster bekommt Helm, ein Industrie-PC oder eine kostengünstige Box ohne Cluster bekommt Podman Quadlet. Die Datenbank wählen Sie einmal: TimescaleDB (Standard), reines PostgreSQL oder eine SQLite-Datei ganz ohne Datenbank-Container.

## Installieren Sie auf einem Cluster mit Helm

```bash
helm repo add hotloop https://hotloop.io/hotloop
helm repo update
helm install hotloop hotloop/hotloop-edge --version {{hotloop}} \
  --namespace hotloop --create-namespace
```

Nennen Sie das Release `hotloop`, egal welches Produkt. Das Datenbank-Volume, die Secrets und der Service tragen den Namen des Releases, und wer den Namen behält, kann eine Anlage später auf ein größeres Produkt anheben.

Das deployt Edge samt TimescaleDB 2.30.1 auf PostgreSQL 17 daneben, auf einem Volume von 20 Gi, mit 90 Tagen Verlauf. Das Chart erzeugt das Datenbankpasswort, das MCP-Token und ein Administratorpasswort im Release-Secret und verwendet sie bei jedem Upgrade wieder. Es erzeugt auch `<release>-secret-key`, den Schlüssel, der jedes Gerätepasswort verschlüsselt, das HotLoop speichert. Dieser Schlüssel gehört zu Ihren Daten, und [die Installationsseite des Gateways](/de/gateway/install/#sichern-sie-den-schlüssel-bevor-sie-ihn-brauchen) sagt, warum und wie Sie ihn sichern. Es ist derselbe Schlüssel.

Für reines PostgreSQL oder eine SQLite-Datei setzen Sie bei der Installation `database.type` auf `postgresql` oder `sqlite`. Eine SQLite-Datei hat einen Schreiber auf einer lokalen Platte, also ein Replikat und niemals NFS. Ein späterer Wechsel der Datenbank ist eine Sicherung und eine Wiederherstellung, weil die neue Datenbank leer startet. [Sicherungen](/de/iot/backup/) hat die Wiederherstellung.

### Melden Sie sich an und öffnen Sie die erste Ansicht

Der Benutzer ist `admin`. Die Installationshinweise geben den Befehl aus, der das Passwort wieder ausliest:

```bash
kubectl -n hotloop get secret hotloop \
  -o jsonpath='{.data.admin-password}' | base64 -d
kubectl -n hotloop port-forward svc/hotloop 8080:8080
```

Öffnen Sie `http://localhost:8080`. Jeder Tag startet schreibgeschützt, bis jemand ihn scharfstellt, und `safety.allowWrites` bleibt `false`, bis Sie entscheiden, dass diese Box Maschinen bewegen darf. [Das Write Gate](/de/gateway/write-gate/) nennt jede Prüfung, der Reihe nach.

### Richten Sie OPC-UA-Server und Sparkplug-Veröffentlichung auf Ihre Anlage aus

Beides ist ab der ersten Installation aktiv. Jedes ruht, bis es hat, was es braucht, und hält deshalb weder Installation noch Start auf. Setzen Sie eines auf `false`, und es erzeugt keinen Listener, keinen Service, kein Volume und keinen Ingress.

**Der OPC-UA-Server** ist an (`opcuaServer.enabled`), auf Port 4840, mit eingeschalteter Authentifizierung und einem erzeugten Login `opcua-reader`, den ein Administrator unter Einstellungen sieht. Setzen Sie `opcuaServer.endpointHost` auf den Namen, unter dem ein Client die Maschine erreicht, damit das Zertifikat dazu passt. [Der OPC-UA-Server](/de/edge/opc-ua-server/) beschreibt das Sicherheitsmodell, und ein Client schreibt einen scharfgeschalteten Tag über Safe writes.

**Box-Gesundheit und der Host-Mount.** Der OPC-UA-Server des Charts liefert auch die Gesundheit dieser Box (CPU, Speicher, Platte und Echtzeit-Jitter, wenn ein Agent die Datei schreibt) für das EmberNET-Dashboard und legt für das Dashboard einen Login an, der Tags und Werte lesen kann und sonst nichts. Das ist standardmäßig an: Das Chart mountet das Root des Hosts unter `/host` und dessen `/proc` unter `/host/proc`, beides schreibgeschützt, und fügt keine Rechte hinzu. Ein Cluster, der das restriktive Pod-Security-Profil durchsetzt, lehnt einen hostPath ab, und dort setzen Sie `opcuaServer.dashboard.boxHealth.enabled: false` für kein Gerät und keine Mounts oder `opcuaServer.dashboard.boxHealth.hostMount: false`, um das Gerät zu behalten, wobei die Platten- und CPU-Werte als schlecht markiert werden und sagen, was zu mounten ist. [Der OPC-UA-Server](/de/edge/opc-ua-server/#gerätezustand-für-das-embernet-dashboard) hat den Rest.

**Sparkplug-Veröffentlichung** ist an (`edgePublish.enabled`) und wartet auf ein Ziel. Setzen Sie `edgePublish.broker` und `edgePublish.group`, oder lassen Sie einen Administrator sie unter Einstellungen, "Wohin Alarme und Messwerte gehen" eintragen (was dort gespeichert ist, gilt vor den Werten, und der Edge-Publisher übernimmt es beim nächsten Neustart). Setzen Sie auch `edgePublish.node`, sonst ist die Knoten-ID der Release-Name. Die Weiterleitungswarteschlange liegt auf einem 1-Gi-Volume, `edgePublish.queueMaxBytes` ist standardmäßig 64 MiB (etwa 248.000 Messwerte: etwa zwei Minuten bei 2.000 Messwerten pro Sekunde, bei etwa 240 Byte pro Messwert), und darüber hinaus werden die ältesten Messwerte verworfen und gezählt. `0` heißt unbegrenzt, und ein lang genug Ausfall füllt dann das Volume. Edge Publish braucht `replicaCount` 1, und das Chart lehnt das Rendern sonst ab. [Edge Publish und Store-and-Forward](/de/edge/edge-publish/) beschreibt, was es tut, wenn die Uplink-Verbindung ausfällt.

### Setzen Sie diese Werte, bevor sich eine echte Anlage auf Edge verlässt

| Wert | Standard | Warum Sie ihn ändern |
|---|---|---|
| `plant.name`, `plant.siteId` | `HotLoop`, leer | Wie das Werk auf Bildschirmen, in Seiten und für andere Standorte heißt. |
| `global.timezone` | `America/New_York` | Zeitpläne und Schichtwechsel laufen danach. Es muss ein echter Zonenname sein. |
| `publicUrl` | leer | Die Adresse, unter der ein Telefon im Werks-WLAN HotLoop erreicht. Ohne sie haben Benachrichtigungen keinen Link zurück. |
| `safety.allowWrites` | `false` | Der Hauptschalter. Aus, schreibt nichts auf eine Maschine, von nirgendwo. |
| `historian.retentionDays` | `90` | Tage an gespeichertem Verlauf. |
| `database.postgresql.persistence.size` | `20Gi` | Hier lebt Ihr Verlauf. Dimensionieren Sie es nach Ihrer Tag-Anzahl und der Aufbewahrung oben. |
| `opcuaClient.persistence.enabled` | `false` | Schalten Sie es ein, bevor Sie ein gesichertes OPC-UA-Gerät hinzufügen, damit die Zertifikate des Clients einen Neustart überstehen. |
| `secretKey.existingSecret` | leer | Ein Secret, das Sie selbst verwalten und das den Schlüssel für die Gerätepasswörter enthält. Setzen Sie es, wenn Sie das Chart mit `helm template` rendern. |

## Installieren Sie auf einem PC mit Podman Quadlet

Quadlet macht aus den Containern echte systemd-Dienste. Sie starten beim Booten ohne angemeldeten Benutzer, starten nach einem Absturz neu und schreiben ins Journal. Es braucht **Podman 5.0 oder neuer**. Debian Bookworm liefert Podman 4.3 ohne Quadlet, also gehört eine kostengünstige Box auf Trixie oder neuer. Legen Sie das Datenbank-Volume auf eine USB-SSD und nicht auf die SD-Karte.

Die Units liegen im Verzeichnis `edge/` des HotLoop-Repositorys, unter `deploy/quadlet/`, und heißen genauso wie die von IoT und vom Gateway. [Podman Quadlet](/de/install/quadlet/) erklärt jede Datei.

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

Öffnen Sie dann `http://<this box>:8080` und melden Sie sich als `admin` an. Bewahren Sie eine Kopie des Schlüssels außerhalb dieser Box auf, denn mit dem Schlüssel müssen Sie nie wieder ein Gerätepasswort eintippen.

Die Unit veröffentlicht Port 8080. Der OPC-UA-Server (4840) und der eingebettete MQTT-Broker (1883) laufen im Container, und eine `PublishPort=`-Zeile in `hotloop.container` macht jeden von außerhalb der Box erreichbar. Die Quadlet-Unit behält standardmäßig 90 Tage Verlauf, genau wie das Chart.

Für reines PostgreSQL nehmen Sie die TimescaleDB-Unit und ergänzen `Environment=HOTLOOP_HISTORIAN_TIMESCALE=false` in `hotloop.container`. Für eine SQLite-Datei nutzen Sie die Dateien in `edge/sqlite/` und nichts aus dem Verzeichnis darüber, weil sie dieselben Unit-Namen teilen: `hotloop.container`, `hotloop-data.volume` und zwei Secrets, `hotloop-secret-key` und `hotloop-admin-password-hash`.

Die Unit folgt `:stable`, und Podman zieht sie nach, sobald der Timer an ist:

```bash
sudo systemctl enable --now podman-auto-update.timer
```

Ein neues Image migriert die Datenbank beim Hochfahren, und wenn es nicht startet, setzt Podman das vorherige zurück. Der Datenbank-Container folgt nicht `:stable`, Sie bestimmen also selbst, wann ein Datenbank-Upgrade stattfindet. [Sichere Updates](/de/install/auto-update/) erklärt, was ein Update tut, was ein Rollback nicht rückgängig machen kann und wie Sie Updates anhalten, bis Sie es sagen. Legen Sie ein Backup an, bevor Sie Updates einschalten.

## Steigen Sie auf ein größeres Produkt um, ohne den Verlauf zu verlieren

Der Umstieg von IoT auf Edge und auf das Gateway behält jedes Gerät, jeden Tag, jede Entität, Automatisierung, jeden Alarm, Benutzer und jede Stunde Verlauf. Unter Quadlet kopieren Sie dafür `hotloop.container` und `hotloop-db.container` des größeren Produkts über Ihre, und [die Produktübersicht](/de/products/) zeigt die Helm-Variante. Der Umstieg wurde unter Quadlet ausgeführt, IoT dann Edge dann Gateway auf einem Datenbank-Volume, und als `helm upgrade` auf einem echten Cluster. Legen Sie vorher ein Backup an und lassen Sie die Box nach dem Umstieg bei ihrem Produkt.

## Erprobt unter systemd und auf echter Hardware

Die Quadlet-Units von Edge liefen unter systemd, rootless, auch bei einem Update, das migriert, nicht startet und zurückgerollt wird. Eine echte kostengünstige Box unter systemd als root und die 32-Bit-arm-Images liefen auf echter Hardware, auf Bare Metal (2026-11-17).

## Nutzen Sie Edge kostenlos unter der HotLoop Source License

HotLoop Edge steht unter dem HotLoop Source License Agreement 1.0. Unter dem HotLoop Source License Agreement 1.0 ist es kostenlos nutzbar und der Quellcode ist verfügbar. Jede Version wird vier Jahre nach ihrer Veröffentlichung zu AGPL-3.0 oder später. Die Nutzung zu Hause ist kostenlos, ebenso die Nutzung durch Schulen, gemeinnützige Organisationen und Behörden für ihren eigenen Betrieb. Siehe [die Lizenzseite](/de/license/) und [HotLoop im Unternehmen nutzen](/de/business/).

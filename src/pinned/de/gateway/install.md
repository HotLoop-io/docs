---
title: "HotLoop Gateway {{hotloop}} mit Helm installieren"
description: "Installieren Sie HotLoop Gateway per Helm-Chart auf k3s oder Kubernetes, melden Sie sich an und setzen Sie die wichtigen Werte, bevor eine Anlage darauf baut."
sidebar:
  label: "Installation"
---

Sie können den Gateway-Historian noch heute auf Ihrem Cluster laufen lassen. HotLoop Gateway {{hotloop}} erscheint als Container-Image für amd64 und arm64, etwa 70 MB auf amd64 und 65 MB auf arm64, und als Helm-Chart. Beides lässt sich ohne Login laden. Es behält die Namen, unter denen es bis 4.17.0 erschien, Image `ghcr.io/hotloop-io/hotloop` und Chart `hotloop`, sodass niemand, der es betreibt, etwas ändern muss. Läuft bereits ein älterer Stand? Folgen Sie dann [Upgrade](/de/gateway/upgrading/), statt darüber zu installieren. Ab 4.17.0 ist es ein einfaches `helm upgrade`, von 4.16.0 und 4.3.1 aus geht es in Etappen.

Zwei Installationswege halten das Gateway am Laufen, auch wenn die Shell, die es gestartet hat, längst beendet ist: das Helm-Chart auf jedem Kubernetes, k3s eingeschlossen, und unten Podman Quadlet auf einer Box, die nicht in einem Cluster läuft. Ein einfaches `podman run` eignet sich zum Ausprobieren, und diese beiden sind die Installationen.

## Installieren Sie auf einem Cluster mit Helm

```bash
helm repo add hotloop https://hotloop.io/hotloop
helm repo update
helm install hotloop hotloop/hotloop --version {{hotloop}} \
  --namespace hotloop --create-namespace
```

Das stellt das Gateway bereit, daneben TimescaleDB 2.30.1 auf einem 20-Gi-Volume, das 90 Tage Verlauf hält. Die Datenbank ist eine Einstellung, `database.type`: `timescaledb` ist der Standard, `postgresql` startet reines PostgreSQL 17, und `sqlite` betreibt das Gateway auf einer Datei ganz ohne Datenbank-Pod, mit einem Replikat und lokalem Speicher, nie NFS. Ein späterer Wechsel dazwischen ist ein Backup und eine Wiederherstellung, weil die neue Datenbank leer startet. Eine Box, die schon PostgreSQL-16-Daten hält, wechselt beim nächsten Upgrade ohne Ihr Zutun auf 17, also [lesen Sie, wie das abläuft](/de/gateway/upgrading/#aktualisieren-ab-41810), bevor Sie eine laufende Anlage anfassen. Das Chart erzeugt das Datenbankpasswort, das MCP-Token und ein Admin-Passwort im Secret des Releases und verwendet sie bei jedem Upgrade weiter, sodass ein `helm upgrade` jedes Passwort behält und Sie an Ihrer eigenen Anlage angemeldet bleiben.

## Sichern Sie den Schlüssel, bevor Sie ihn brauchen

Das Chart erzeugt außerdem ein zweites Secret, `<release>-secret-key` (`hotloop-secret-key` mit dem Befehl oben). Es enthält den Schlüssel, der jedes Passwort verschlüsselt, das HotLoop für ein Gerät speichert: ein `password` für OPC UA, MQTT, HTTP, MTConnect oder UniFi, HTTP- und MTConnect-Header-Werte wie API-Schlüssel, das Passwort jedes weiteren MQTT-Brokers, auf den die Erkennung hört, und das Passwort jedes Historian-Ziels. Der Schlüssel liegt außerhalb der Datenbank und außerhalb jedes Backups, sodass ein Dump, der auf einem Laptop zur Tür hinausgeht, Chiffretext enthält und nicht die Schlüssel zur Anlage.

Das Chart behält dieses Secret über Upgrades hinweg und auch nach einem `helm uninstall`, weil eine Datenbank auf ihrem Volume ohne das Secret für ihre Zugangsdaten nutzlos ist. Das heißt auch: **Der Schlüssel gehört zu Ihren Daten.** Starten Sie das Gateway ohne ihn, bleibt jedes Gerät mit versiegeltem Passwort unten, versucht es erneut und meldet einen Fehler, der den benötigten Schlüssel nennt. Ein Backup wird dort wiederhergestellt, wo dieser Schlüssel eingehängt ist, und `--restore-from` lehnt es überall sonst namentlich ab.

Sichern Sie das Secret also so, wie Sie die übrigen Secrets des Clusters sichern, und halten Sie es getrennt von Ihren Backups. Ein Schlüssel neben den Backups, die er schützt, schützt nichts.

**Das Chart nur rendern statt installieren? Bringen Sie einen eigenen Schlüssel mit.** Der Schlüssel entsteht durch ein `lookup`, das nur ein echtes `helm install` oder `helm upgrade` ausführen kann. Alles, was `helm template` ausführt und das Ergebnis anwendet, bekommt bei jedem Rendern einen neuen Schlüssel, und die nächste Synchronisierung sperrt jedes versiegelte Passwort aus. Erzeugen Sie einen Schlüssel mit `hotloop gen-secret-key`, legen Sie ihn in ein von Ihnen verwaltetes Secret unter dem Schlüsselnamen `secret.key` und nennen Sie dieses Secret in `secretKey.existingSecret`. Helm, Fleet und der EmberNET App Store installieren alle wirklich und brauchen das nicht.

Damit eine Zugangsdatei verschlüsselt wird, tragen Sie sie in `password` ein, denn Zugangsdaten in einer URL (`mqtt://user:pass@host`) oder in Freitext bleiben im Klartext. [Geräte-Zugangsdaten](/de/iot/protocols/#zugangsdaten-von-geräten) listet vollständig auf, was verschlüsselt wird.

## Melden Sie sich an und öffnen Sie die erste Ansicht

Der Benutzer ist `admin`. Die Installationshinweise geben den Befehl aus, der das Passwort wieder ausliest:

```bash
kubectl -n hotloop get secret hotloop \
  -o jsonpath='{.data.admin-password}' | base64 -d
kubectl -n hotloop port-forward svc/hotloop 8080:8080
```

Öffnen Sie `http://localhost:8080`. Das Admin-Konto ist ein Bootstrap und kein Reset-Schalter. Sobald es existiert, ändert eine Änderung von `auth.admin.password` samt Upgrade nichts, sodass ein in der Oberfläche gesetztes Passwort das nächste Deployment übersteht.

Fügen Sie jetzt ein Gerät hinzu, lassen Sie seine Tags erkennen und versuchen Sie, auf eines zu schreiben. Jeder Tag startet schreibgeschützt und wird einzeln scharfgestellt, und `safety.allowWrites` bleibt aus, bis Sie entscheiden, dass dieser Pod Maschinen bewegen darf. Ihr erster Tag mit HotLoop endet damit, dass jede Maschine nur tut, was Sie verlangt haben.

## Boxzustand und Host-Mount

Der OPC-UA-Server des Charts liefert auch den Zustand dieser Box (CPU, Speicher, Datenträger und Echtzeit-Jitter, wenn ein Agent die Datei schreibt) für das EmberNET-Dashboard und legt dafür einen Zugang an, der Tags und Werte lesen kann und sonst nichts, dessen Passwort über Upgrades hinweg im Secret `<release>-opcua-dashboard` bleibt. Die Mounts sind standardmäßig an: Das Chart bindet das Root des Hosts unter `/host` und dessen `/proc` unter `/host/proc` ein, beides nur lesend, und fügt keine Berechtigung hinzu. Ein Cluster, der das restriktive Pod-Security-Profil erzwingt, lehnt ein hostPath ab. Dort setzen Sie `opcuaServer.dashboard.boxHealth.enabled: false`, dann gibt es weder Gerät noch Mounts, oder `opcuaServer.dashboard.boxHealth.hostMount: false`, dann bleibt das Gerät erhalten, zeigt Datenträger und CPU als ungültig und sagt, was einzubinden ist. Das Quadlet-Drop-in ist `deploy/quadlet/opcua-dashboard.conf`.

## Setzen Sie diese Werte, bevor sich eine echte Anlage auf das Gateway verlässt

Legen Sie sie in eine Values-Datei und installieren Sie mit `-f`. Alles, was Sie mit `--set` übergeben, ist beim nächsten Upgrade weg, also gehört eine Einstellung, die Sie wieder brauchen, in eine Values-Datei.

| Wert | Standard | Warum Sie ihn ändern |
|---|---|---|
| `plant.name`, `plant.siteId` | `HotLoop`, leer | Wie das Werk auf Bildschirmen, in Seiten und für andere Standorte heißt. |
| `global.timezone` | `America/New_York` | Zeitpläne, Berichte und Schichtwechsel laufen danach. Es muss ein echter Zonenname sein (`America/Chicago`, nicht `CST`), denn eine Zeitzone, die sich nicht laden lässt, stoppt den Start, statt still auf UTC zu laufen. |
| `publicUrl` | leer | Die Adresse, unter der ein Telefon im Werks-WLAN HotLoop erreicht. Ohne sie haben Benachrichtigungen keinen Link zurück, und ntfy bekommt keinen Quittieren-Knopf. |
| `safety.allowWrites` | `false` | Der Hauptschalter. Aus, schreibt nichts auf eine Maschine, von nirgends. Schalten Sie ihn ein, wenn die Installation geprüft wurde. |
| `safety.allowMcpWrites` | `true` | Lässt Agenten durch dasselbe Gate schreiben, an seit 4.19.4. Er folgt dem Hauptschalter: Ist `safety.allowWrites` aus, schreibt nichts, auch kein Agent. Setzen Sie ihn auf `false`, und Agenten können weiter das ganze Werk lesen und schreiben nie. Die Charts setzen immer ein MCP-Token, `/mcp` ist also nie offen. |
| `database.postgresql.persistence.size` | `20Gi` | Hier liegt Ihr Verlauf. Dimensionieren Sie es nach Ihrer Tag-Zahl und `historian.retentionDays` (90). |
| `logbook.retentionDays` | `90` | Tage an Zustandsänderungen von Entitäten, die das [Logbuch](/de/iot/logbook/) aufbewahrt. `0` behält alles, bis das Volume voll ist, und das Gateway warnt beim Start davor. |
| `secretKey.existingSecret` | leer | Ein von Ihnen verwaltetes Secret mit dem Schlüssel für die Gerätepasswörter. Leer gelassen, erzeugt das Chart eines. Setzen Sie es, wenn Sie das Chart mit `helm template` rendern. |
| `database.type` | `timescaledb` | Auf welcher Datenbank die Anwendung läuft: `timescaledb`, `postgresql` oder `sqlite`. Eine Einstellung, kein anderes Image. |
| `plant.latitude`, `plant.longitude` | leer | Wo das Werk liegt, in Dezimalgrad, damit [die Sonne](/de/iot/sun/) auf der Box berechnet wird. Beide oder keines. |
| `edgePublish.queueMaxBytes` | `67108864` | Das Limit der Ausfallwarteschlange, wenn Sie per Sparkplug nach oben veröffentlichen, 64 MiB. Darüber werden die ältesten Messwerte verworfen und gezählt. `0` ist unbegrenzt, und ein langer Ausfall füllt dann das Volume. |
| `database.postgresql.enabled` | `true` | Auf `false` setzen und `database.external` ausfüllen, um Ihr eigenes PostgreSQL zu verwenden. Mit der TimescaleDB-Erweiterung gibt es eine Hypertable, ohne sie native Partitionierung. |
| `opcuaClient.persistence.enabled` | `false` | Schalten Sie es ein, bevor Sie ein gesichertes OPC-UA-Gerät hinzufügen. Ohne es haben die Zertifikate des Clients keinen Ort, einen Neustart zu überleben, und das Gerät verweigert die Verbindung, statt Sie nach jedem Redeploy das Vertrauen auf beiden Seiten neu bestätigen zu lassen. |
| `ingress` | an, beliebiger Host | Der Ingress antwortet auf jeden Host, den Ihre Ingress-Klasse bedient. Setzen Sie `ingress.hosts[0].host`, um ihn auf einen Namen festzulegen, oder `ingress.enabled: false`, um keinen zu haben. |

Jeder Tag startet schreibgeschützt, und das schützt Ihre Maschinen. Auch bei aktivem `safety.allowWrites` bleibt ein Tag schreibgeschützt, bis Sie ihn einzeln scharfstellen, und jeder Wert wird gegen den Bereich des Tags geprüft und abgelehnt, nie gekappt. [Das Write Gate](/de/gateway/write-gate/) nennt jede Prüfung, der Reihe nach.

## Installieren Sie auf einer Box mit Podman Quadlet

Nutzen Sie Quadlet für eine Box, die nicht in einem Cluster läuft. Es macht aus den Containern echte systemd-Dienste, die beim Booten ohne angemeldeten Benutzer starten, nach einem Absturz neu starten und ins Journal schreiben. Es braucht **Podman 5.0 oder neuer**. Debian Bookworm liefert Podman 4.3 ohne Quadlet, also gehört eine kostengünstige Box auf Trixie oder neuer. Legen Sie das Datenbank-Volume auf eine USB-SSD und nicht auf die SD-Karte.

Die Units liegen im Verzeichnis `gateway/` des HotLoop-Repositorys, unter `deploy/quadlet/`. [Podman Quadlet](/de/install/quadlet/) erklärt jede Datei.

```bash
sudo cp hotloop.network hotloop.container hotloop-db.container \
  hotloop-db.volume hotloop-data.volume /etc/containers/systemd/

openssl rand -hex 24 | sudo podman secret create hotloop-db-password -
sudo podman run --rm ghcr.io/hotloop-io/hotloop:stable gen-secret-key \
  | sudo podman secret create hotloop-secret-key -
printf '%s' 'a long admin password' \
  | sudo podman run --rm -i ghcr.io/hotloop-io/hotloop:stable hash-password \
  | sudo podman secret create hotloop-admin-password-hash -

sudo systemctl daemon-reload
sudo systemctl start hotloop.service
sudo systemctl status hotloop.service hotloop-db.service
curl -s localhost:8080/api/status
```

Öffnen Sie dann `http://<this box>:8080` und melden Sie sich als `admin` an. Die drei Secrets sind das Datenbankpasswort, der Schlüssel für die Gerätepasswörter (sichern Sie ihn außerhalb dieser Box, aus demselben Grund wie oben) und der bcrypt-Hash des Admin-Passworts, der für das Passwort selbst steht. Die Unit hält 90 Tage Verlauf und folgt `:stable`.

Für reines PostgreSQL statt TimescaleDB ergänzen Sie `Environment=HOTLOOP_HISTORIAN_TIMESCALE=false` in `hotloop.container`. Für eine SQLite-Datei nutzen Sie die Dateien in `gateway/sqlite/` und nichts aus dem Verzeichnis darüber, weil sie dieselben Unit-Namen teilen: `hotloop.container` und `hotloop-data.volume` sowie zwei Secrets, `hotloop-secret-key` und `hotloop-admin-password-hash`.

Schalten Sie den Timer von Podman einmal pro Box ein, und das Gateway aktualisiert sich selbst:

```bash
sudo systemctl enable --now podman-auto-update.timer
```

Der Datenbank-Container folgt nicht `:stable`, Sie bestimmen also selbst, wann ein Datenbank-Upgrade stattfindet, und ein Update, das nicht startet, wird zurückgerollt. [Sichere Updates](/de/install/auto-update/) erklärt, was ein Update tut, was ein Rollback nicht rückgängig machen kann und wie Sie Updates anhalten, bis Sie es sagen. Das sind die Units, die tatsächlich gelaufen sind: rootless unter systemd, auch bei einem Update, das migriert, nicht startet und zurückgerollt wird. Seitdem lief es auf Bare Metal (2026-11-17).

## Fügen Sie Ihr erstes Gerät hinzu und sehen Sie die Tags eintreffen

Fügen Sie ein Gerät hinzu, lassen Sie seine Tags erkennen und sehen Sie zu, wie sie hereinkommen. [Protokolle](/de/iot/protocols/) sagt, wie weit jeder Treiber erprobt ist, einschließlich der beiden, die am 2026-11-17 auf Bare Metal liefen, S7comm und EtherNet/IP. Läuft es unter EmberCORE, findet EmberCORE es von selbst und leitet es über die Adresse im Cluster weiter, ganz ohne Ingress.

## Nutzen Sie das Gateway kostenlos unter der HotLoop Source License

HotLoop Gateway steht unter dem HotLoop Source License Agreement 1.0. Unter dem HotLoop Source License Agreement 1.0 ist es kostenlos nutzbar und der Quellcode ist verfügbar. Jede Version wird vier Jahre nach ihrer Veröffentlichung zu AGPL-3.0 oder später. Die Nutzung zu Hause ist kostenlos, ebenso die Nutzung durch Schulen, gemeinnützige Organisationen und Behörden für ihren eigenen Betrieb. Siehe [die Lizenzseite](/de/license/) und [HotLoop im Unternehmen nutzen](/de/business/).

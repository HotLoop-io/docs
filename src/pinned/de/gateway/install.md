---
title: "HotLoop Gateway {{hotloop}} mit Helm installieren"
description: "HotLoop Gateway aus dem veröffentlichten Helm-Chart auf k3s oder Kubernetes installieren, anmelden und einstellen, was zählt, bevor ein Werk es sieht."
sidebar:
  label: "Installation"
---

HotLoop Gateway {{hotloop}} wird als Container-Image für amd64 und arm64 ausgeliefert, etwa 69 MB auf amd64 und 65 MB auf arm64, dazu ein Helm-Chart. Beides lässt sich ohne Anmeldung laden. Es behält die Namen, unter denen es bis 4.17.0 erschien, Image `ghcr.io/hotloop-io/hotloop` und Chart `hotloop`, damit niemand, der es betreibt, etwas ändern muss. Läuft schon ein älteres Release? Nicht darüber installieren. [Upgrade](/de/gateway/upgrading/) beschreibt den Weg ab 4.17.0, ein schlichtes `helm upgrade`, und die Wege ab 4.16.0 und 4.3.1, die in Etappen gehen.

Zwei Wege, es wirklich zu betreiben: das Helm-Chart auf jedem Kubernetes, k3s eingeschlossen, und Podman Quadlet auf einer Box ohne Cluster, weiter unten. Einen Docker- oder Compose-Weg gibt es nicht, und ein bloßes `podman run` aus einer Shell, die mit der Sitzung stirbt, ist keine Installation.

## Helm

```bash
helm repo add hotloop https://hotloop.io/hotloop
helm repo update
helm install hotloop hotloop/hotloop --version {{hotloop}} \
  --namespace hotloop --create-namespace
```

Das deployt das Gateway samt TimescaleDB 2.30.1 daneben, auf einem Volume von 20 Gi, mit 90 Tagen Verlauf. Die Datenbank ist eine Einstellung, `database.type`: `timescaledb` ist der Standard, `postgresql` startet reines PostgreSQL 17, und `sqlite` betreibt das Gateway auf einer Datei ganz ohne Datenbank-Pod, mit einem Replikat und lokalem Speicher, niemals NFS. Ein späterer Wechsel ist eine Sicherung und eine Wiederherstellung, weil die neue Datenbank leer startet. Eine Box mit PostgreSQL-16-Daten wechselt beim nächsten Upgrade von selbst auf 17, ohne dass Sie etwas tun, also [lesen Sie, wie das abläuft](/de/gateway/upgrading/#aktualisieren-ab-41810), bevor Sie ein laufendes Werk anfassen. Das Chart erzeugt das Datenbankpasswort, das MCP-Token und ein Administratorpasswort im Release-Secret und verwendet sie bei jedem Upgrade wieder, sodass ein `helm upgrade` nie ein Passwort unter Ihnen austauscht oder Sie aus Ihrem eigenen Werk abmeldet.

## Sichern Sie den Schlüssel, bevor Sie ihn brauchen

Das Chart erzeugt außerdem ein zweites Secret, `<release>-secret-key` (`hotloop-secret-key` mit dem Befehl oben). Es enthält den Schlüssel, der jedes Passwort verschlüsselt, das HotLoop für ein Gerät speichert: das `password` eines OPC-UA-, MQTT-, HTTP-, MTConnect- oder UniFi-Geräts, HTTP- und MTConnect-Header-Werte wie API-Schlüssel, das Passwort jedes weiteren MQTT-Brokers, den die Erkennung abhört, und das Passwort jedes Historian-Ziels. Der Schlüssel liegt nie in der Datenbank und nie in einer Sicherung, also enthält ein Dump, der auf einem Laptop das Haus verlässt, Chiffretext und nicht die Schlüssel zum Werk.

Das Chart behält dieses Secret über Upgrades hinweg und auch über ein `helm uninstall`, denn eine auf ihrem Volume verbliebene Datenbank ist ohne den Schlüssel für ihre Zugangsdaten nutzlos. Das heißt auch: **Der Schlüssel gehört zu Ihren Daten.** Startet das Gateway ohne ihn, bleibt jedes Gerät mit einem versiegelten Passwort unten und versucht es immer wieder, mit einem Fehler, der den benötigten Schlüssel nennt. Eine Sicherung lässt sich nur dort wiederherstellen, wo dieser Schlüssel eingebunden ist, und `--restore-from` lehnt sie überall sonst mit Namen ab.

Sichern Sie das Secret also so, wie Sie die übrigen Secrets des Clusters sichern, und bewahren Sie es woanders auf als neben Ihren Sicherungen. Ein Schlüssel neben den Sicherungen, die er schützt, schützt nichts.

**Das Chart nur rendern statt installieren? Bringen Sie einen eigenen Schlüssel mit.** Der Schlüssel entsteht durch ein `lookup`, das nur ein echtes `helm install` oder `helm upgrade` ausführen kann. Alles, was `helm template` ausführt und das Ergebnis anwendet, bekommt bei jedem Rendern einen neuen Schlüssel, und die nächste Synchronisierung sperrt jedes versiegelte Passwort aus. Erzeugen Sie einen Schlüssel mit `hotloop gen-secret-key`, legen Sie ihn in ein von Ihnen verwaltetes Secret unter dem Schlüsselnamen `secret.key` und nennen Sie dieses Secret in `secretKey.existingSecret`. Helm, Fleet und der EmberNet App Store installieren alle wirklich und brauchen das nicht.

Ein Zugangsdatum in einer URL (`mqtt://user:pass@host`) oder in Freitext bleibt im Klartext. Tragen Sie es in `password` ein. [Gerätezugangsdaten](/de/iot/protocols/#zugangsdaten-von-geräten) hat die vollständige Liste dessen, was verschlüsselt wird.

## Anmelden

Der Benutzer ist `admin`. Die Installationshinweise geben den Befehl aus, der das Passwort wieder ausliest:

```bash
kubectl -n hotloop get secret hotloop \
  -o jsonpath='{.data.admin-password}' | base64 -d
kubectl -n hotloop port-forward svc/hotloop 8080:8080
```

Öffnen Sie `http://localhost:8080`. Dieses Admin-Konto ist ein Startkonto, kein Zurücksetzen-Schalter. Sobald es existiert, bewirkt eine Änderung von `auth.admin.password` plus Upgrade nichts, sodass ein in der Oberfläche gesetztes Passwort nie vom nächsten Deploy überschrieben wird.

Fügen Sie jetzt ein Gerät hinzu, lassen Sie seine Tags erkennen und versuchen Sie, auf eines zu schreiben. Das geht nicht. Jeder Tag beginnt schreibgeschützt und wird einzeln scharf geschaltet, und `safety.allowWrites` bleibt aus, bis Sie entscheiden, dass dieser Pod Maschinen bewegen darf. Niemandes erster Tag mit HotLoop sollte damit enden, dass eine Presse etwas tut, worum niemand gebeten hat.

## Boxzustand und Host-Mount

Der OPC-UA-Server des Charts liefert auch den Zustand dieser Box (CPU, Speicher, Datenträger und Echtzeit-Jitter, wenn ein Agent die Datei schreibt) für das EmberNet-Dashboard und legt dafür einen Zugang an, der Tags und Werte lesen kann und sonst nichts, dessen Passwort über Upgrades hinweg im Secret `<release>-opcua-dashboard` bleibt. Die Mounts sind standardmäßig an: Das Chart bindet das Root des Hosts unter `/host` und dessen `/proc` unter `/host/proc` ein, beides nur lesend, und fügt keine Berechtigung hinzu. Ein Cluster, der das restriktive Pod-Security-Profil erzwingt, lehnt ein hostPath ab. Dort setzen Sie `opcuaServer.dashboard.boxHealth.enabled: false`, dann gibt es weder Gerät noch Mounts, oder `opcuaServer.dashboard.boxHealth.hostMount: false`, dann bleibt das Gerät erhalten, zeigt Datenträger und CPU als ungültig und sagt, was einzubinden ist. Das Quadlet-Drop-in ist `deploy/quadlet/opcua-dashboard.conf`.

## Was Sie einstellen, bevor ein echtes Werk es sieht

Tragen Sie das in eine Values-Datei ein und installieren Sie mit `-f`. Verlassen Sie sich bei nichts, was Sie beim nächsten Upgrade wieder brauchen, auf `--set`, denn Sie erinnern sich nicht daran, und das Upgrade tut es auch nicht.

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

Schreibzugriffe sind ab Werk aus, und das ist der Sinn. Selbst mit `safety.allowWrites` an ist ein Tag schreibgeschützt, bis Sie ihn einzeln scharf schalten, und jeder Wert wird gegen den Bereich des Tags geprüft, abgelehnt und nie begrenzt. [Das Schreib-Gate](/de/gateway/write-gate/) hat jede Prüfung, der Reihe nach.

## Podman Quadlet

Für eine Box ohne Cluster. Quadlet macht aus den Containern echte systemd-Dienste: Sie starten beim Booten, ohne dass jemand angemeldet ist, starten neu, wenn sie sterben, und schreiben ins Journal. Es braucht **Podman 5.0 oder neuer**. Debian Bookworm liefert 4.3 mit, das gar kein Quadlet hat, ein Board braucht also Debian Trixie oder neuer. Legen Sie das Datenbank-Volume auf eine USB-SSD und nicht auf die SD-Karte.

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

Öffnen Sie dann `http://<this box>:8080` und melden Sie sich als `admin` an. Die drei Secrets sind das Datenbankpasswort, der Schlüssel für die Gerätepasswörter (sichern Sie ihn irgendwo, was nicht diese Box ist, aus demselben Grund wie oben) und der bcrypt-Hash des Admin-Passworts, nie das Passwort selbst. Die Unit behält 90 Tage Verlauf und folgt `:stable`.

Reines PostgreSQL statt TimescaleDB ist dieselbe Unit mit einem zusätzlichen `Environment=HOTLOOP_HISTORIAN_TIMESCALE=false` in `hotloop.container`. Eine SQLite-Datei sind die Dateien in `gateway/sqlite/` und nichts aus dem Verzeichnis darüber, weil sie sich Unit-Namen teilen: `hotloop.container` und `hotloop-data.volume`, dazu zwei Secrets, `hotloop-secret-key` und `hotloop-admin-password-hash`.

Schalten Sie den Timer von Podman einmal pro Box ein, und das Gateway aktualisiert sich selbst:

```bash
sudo systemctl enable --now podman-auto-update.timer
```

Der Datenbank-Container folgt, damit ein Datenbank-Upgrade immer ein Schritt ist, den Sie selbst gehen nicht `:stable`, und ein Update, das nicht startet, wird zurückgerollt. [Sichere Updates](/de/install/auto-update/) sagt, was ein Update tut, was ein Rollback nicht rückgängig machen kann und wie Sie Updates anhalten, bis Sie es sagen. Das sind die Units, die wirklich gelaufen sind: rootless unter systemd, auch ein Update, das migriert, dann nicht starten kann und zurückgerollt wird. Seitdem lief es auch auf Bare Metal (2026-11-17).

## Danach

Fügen Sie ein Gerät hinzu, lassen Sie seine Tags erkennen und sehen Sie zu, wie sie hereinkommen. [Protokolle](/de/iot/protocols/) sagt, wie weit jeder Treiber erprobt ist, einschließlich der beiden, die am 2026-11-17 auf Bare Metal liefen, S7comm und EtherNet/IP. Läuft es unter EmberCORE, findet EmberCORE es von selbst und leitet es über die Adresse im Cluster weiter, ganz ohne Ingress.

## Lizenz

HotLoop Gateway steht unter dem HotLoop Source License Agreement 1.0. Unter dem HotLoop Source License Agreement 1.0 ist es kostenlos nutzbar und der Quellcode ist verfügbar. Jede Version wird vier Jahre nach ihrer Veröffentlichung zu AGPL-3.0 oder später. Die Nutzung zu Hause ist kostenlos, ebenso die Nutzung durch Schulen, gemeinnützige Organisationen und Behörden für ihren eigenen Betrieb. Siehe [die Lizenzseite](/de/license/) und [HotLoop im Unternehmen nutzen](/de/business/).

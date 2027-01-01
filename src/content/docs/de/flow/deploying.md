---
title: "Flow bereitstellen"
description: "Flow auf Kubernetes mit Helm, auf einer Maschine mit Podman und Quadlet oder podman run, dazu Backups und das Geheimnis, das nie verloren gehen darf."
---

Drei Wege hinein, alle mit demselben Image, `ghcr.io/hotloop-io/hotloop-flow`, gebaut für amd64 und arm64:

| Sie haben | Nutzen Sie |
|---|---|
| Einen Kubernetes-Cluster, auch k3s auf einem Board | [Helm](#kubernetes) |
| Eine Linux-Maschine mit systemd | [Podman mit Quadlet](#podman-mit-quadlet) |
| Zehn Minuten und Neugier | [`podman run`](#podman-run) |

Es gibt keine Docker-Compose-Datei, und es wird keine geben. Quadlet übergibt den Container an systemd. Systemd weiß bereits, wie man Dinge neu startet, hinter das Netzwerk einordnet und ihre Logs aufbewahrt. Ein zweiter Supervisor obendrauf ist nur eine weitere Sache, die ausfallen kann, wenn Sie sie brauchen.

## Was jede Installation braucht

Welchen Weg Sie auch wählen: Flow startet nicht ohne drei Dinge:

- **Ein Admin-Konto.** Ein Benutzername und ein **bcrypt-Hash** seines Passworts, nie das Passwort selbst, und `hotloop-flow hash-password -password '...'` erzeugt einen. Das Image kann es für Sie ausführen. Alles, was kein bcrypt-Hash ist, ist ein Startfehler, sodass ein Klartextpasswort nie versehentlich in einer Konfigurationsdatei landet.
- **Ein Zugangsdaten-Geheimnis.** Es verschlüsselt jedes Broker-Passwort und jeden Datenbank-Login, die Ihre Flows enthalten. **Gehen Sie es verloren, sind diese Zugangsdaten weg**, und es sieht nach einem völlig sauberen Start aus, bis MQTT aufhört, sich zu authentifizieren. Erzeugen Sie es einmal, bewahren Sie es an einem Ort auf, der die Maschine überlebt, und lassen Sie nie etwas es neu erzeugen.
- **Ein Ort, an dem `/data` liegt.** Flows, Zugangsdaten und drei Generationen von Backups kommen dorthin. Ein Container ohne Volume funktioniert genau bis zum Neustart.

Der Kontext (Flow, global und Knoten) liegt in einer SQLite-Datei, `state.db`, auf demselben Volumen. Er übersteht einen Neustart, egal wie Sie bereitstellen. Die Warteschlangen hinter dauerhaften Verbindungen ebenso. Ein Container ohne Volumen behält den Kontext nur, bis der Container ersetzt wird. Was geschrieben wird, wie oft und was es eine Flash-Karte kostet, steht unter [Dauerhafter Zustand, gemessen](/de/flow/durable-state/).

---

## Kubernetes

```bash
helm repo add hotloop-flow https://hotloop.io/hotloop-flow/
helm install line3-flows hotloop-flow/hotloop-flow
```

Das ist die ganze Installation, auf jedem Cluster. Das Chart erzeugt das Admin-Passwort und das Credential-Secret bei der ersten Installation. Es speichert beides in einem Secret, das nach dem Release benannt ist. Lesen Sie das Passwort so zurück:

```bash
kubectl get secret line3-flows-auth -o jsonpath='{.data.admin-password}' | base64 -d
```

**Beim Upgrade liest es beides aus diesem Secret zurück, statt neue zu erzeugen.** So bleibt jede Zugangsdatei auf dem PVC nach einem Upgrade lesbar.

Um stattdessen eigene zu wählen:

```bash
helm install line3-flows hotloop-flow/hotloop-flow \
  --set auth.passwordHash="$(podman run --rm ghcr.io/hotloop-io/hotloop-flow:2.23.2 hash-password -password 'something-long')" \
  --set hotloopFlow.credentialSecret="$(openssl rand -hex 32)"
```

`auth.password` nimmt ein Klartextpasswort und hasht es bei der Installation, falls Sie das vorziehen. `auth.passwordHash` hat Vorrang, wenn beide gesetzt sind.

### Eine Instanz, ein Pod

Mehrere Instanzen heißt mehrere **Releases**, nicht mehrere Replikate, und das Chart setzt `replicaCount: 1` fest, was eine einzige Quelle der Wahrheit für die Instanz erhält. Flow hält den Flow-Zustand und offene Verbindungen zu Brokern und SPS. Zwei Pods hinter einem Service würden beide abonnieren und beide schreiben, und Ihr Historian bekäme alles doppelt. Brauchen Sie mehr? Installieren Sie ein zweites Release mit eigenen Flows.

### Ressourcen

Voreinstellungen, keine rohen Zahlen. `resources.preset` ist `small` (der Standard), `medium`, `large` oder `custom`:

| Voreinstellung | Requests | Limits |
|---|---|---|
| `small` | 10m CPU, 64Mi | 500m CPU, 256Mi |
| `medium` | 50m CPU, 128Mi | 1 CPU, 512Mi |
| `large` | 200m CPU, 512Mi | 2 CPU, 2Gi |

Im Leerlauf belegt der Prozess etwa 16.6 MiB resident (Methode und Befehl in [docs/bench/](/de/flow/benchmarks/#speicher)). `small` wird deshalb auf einem Edge-Knoten mit 64Mi Reserve eingeplant.

Flow liest beim Start das Speicherlimit des Containers und bittet die Go-Laufzeit, den Heap unter 85 % davon zu halten. Der Collector arbeitet dann härter, je näher der Heap dem Limit kommt, statt den Heap sich verdoppeln zu lassen und beendet zu werden. Das Log meldet es beim Start (`memory limit for the collector`). Setzen Sie `GOMEMLIMIT` selbst, gilt Ihr Wert. Das Limit muss Platz für das lassen, was lebt. Eine Flow-Datei mit etwa 13,000 Knoten belegt grob 800 MiB, also dimensionieren Sie eine so große Anlage mit `custom` auf 3Gi oder mehr.

### Netzwerkmodi

Deshalb verdient Flow überhaupt einen Platz in der Fertigung. Eine Flow-Engine, die nur sieht, was der Cluster ihr zuleitet, kann ein OT-Segment nicht inventarisieren.

| `network.mode` | Was es bekommt | Instanzen pro Knoten |
|---|---|---|
| `cluster` | ClusterIP. Was der Cluster routet. Der Standard, und die richtige Antwort, außer Sie brauchen L2. | unbegrenzt |
| `host` | Die Schnittstellen, ARP-Tabelle und Broadcast-Domäne des Knotens. | eine, der Port gehört dem Knoten |
| `macvlan` | Seine **eigene MAC und IP** im Ziel-VLAN, direkt im Segment mit den SPSen. Braucht Multus. | unbegrenzt |

`macvlan` ist die Wahl für mehrere Instanzen auf einem Knoten **und** im OT-Segment. Es gibt keine Portkollisionen, weil jede Instanz ihre eigene Adresse hat. Setzen Sie `network.macvlan.master` auf die Schnittstelle des Knotens in diesem VLAN und füllen Sie `network.macvlan.ipam` aus.

### Was der Pod darf

Distroless als Nicht-Root mit uid 65532, schreibgeschütztes Root-Dateisystem, keine Rechteausweitung, seccomp `RuntimeDefault`, jede Capability entfernt. Discovery ist eingeschlossen. `scan` macht nur TCP-Verbindungen, die keine Capability brauchen, und schließt den Handshake ab, statt halboffene Verbindungen auf einer SPS zu hinterlassen.

Ein Wert fügt eine Capability hinzu, und nur wenn Sie ihn setzen: `bindToInterface.netRaw`. Ein Knoten kann seine Verbindungen an eine Netzwerkschnittstelle binden (`SO_BINDTODEVICE`), für eine Box, deren Port für jede Maschine ein VLAN trägt, mit demselben Subnetz auf allen. Ab Linux 5.7 braucht das keine Capability, und der Wert bleibt `false`. Auf einem älteren Kernel braucht es `CAP_NET_RAW`. Setzen Sie ihn auf `true`, und der Pod fügt genau diese eine Capability hinzu, alle anderen bleiben entfernt. Der Pod muss außerdem die Schnittstellen des Hosts sehen, das ist `network.mode: host`. Wie ein Tab seine Schnittstelle wählt, steht in node-red-types.md.

### Werke mit einem VLAN je Maschine

Eine Box, ein Port, ein VLAN pro Trockner, jedes VLAN mit demselben `192.168.1.0/24` und denselben Geräteadressen. Betreiben Sie einen Flow mit `network.mode: host` und geben Sie dem Tab jedes Trockners die Umgebungsvariable `FLOW_NETWORK_INTERFACE` (`enp2s0.14`, `enp2s0.15` und die übrigen). Jeder Client auf diesem Tab erreicht dann nur sein eigenes VLAN. Mit Podman und Quadlet `Network=host`, und `AddCapability=NET_RAW` nur auf einem Kernel älter als 5.7. Die Einzelheiten, die Reihenfolge, in der ein Knoten seine Schnittstelle wählt, und was bewiesen wurde, stehen in node-red-types.md.

### Anmeldung über das EmberCORE-Dashboard

Wenn das Dashboard Flow aus dem App Store bereitstellt, übergibt es dem Chart seinen öffentlichen Schlüssel (`embernetSignin.publicKey`). Von da an ist das Dashboard der Zugang. Es setzt ein von ihm signiertes Token in `X-Embernet-Assertion` auf jede Anfrage, die es weiterleitet, auch auf den Websocket des Editors. Flow prüft mit diesem Schlüssel vier Dinge: die Signatur (ES256), den Aussteller (`embernet-dashboard`), dass es für diese App in diesem Tenant ausgestellt wurde, und den Ablauf. Die Audience ist `<tenant>/<release>`, ein Token für eine andere App öffnet hier also nichts. Der Ablauf liegt bei etwa einer Minute, es gibt also nichts zu widerrufen, und eine im Dashboard geänderte Rolle gilt ab der nächsten Anfrage.

Die Berechtigung kommt aus der Rollenzuordnung des Tenants im Dashboard. `*` ist voller Zugriff. `read` ist schreibgeschützt: Es deckt Flows, Palette, Einstellungen und Status ab, ohne etwas ändern zu können, ohne Deploy-Log und ohne Inject. Eine Rolle, die keins von beiden ist, oder keine Rolle, bekommt keinen Zugriff. Wer sich so anmeldet, erscheint im Deploy-Log und im Audit-Protokoll als `dashboard:<email>`.

Aus, solange der Schlüssel nicht gesetzt ist. Ohne Schlüssel ignoriert Flow den Header und verhält sich wie immer. Mit Schlüssel wird ein fehlerhaftes Token glatt abgelehnt, und nichts sonst in der Anfrage rettet es. Die Admin-Anmeldung und Bearer-Tokens funktionieren daneben weiter, als Notzugang für Mitarbeiter und Automatisierung. Der Editor zeigt statt seines eigenen Anmeldeformulars „Öffnen Sie dies über das EmberCORE-Dashboard“ (`embernetSignin.hideLoginForm`).

Auf einem Pod, den Sie selbst betreiben, binden Sie das PEM ein und setzen `HOTLOOP_FLOW_ASSERTION_PUBLIC_KEY_FILE` und `HOTLOOP_FLOW_ASSERTION_AUDIENCE`. Flow startet nicht, wenn es den Schlüssel nicht lesen kann oder keine Audience gesetzt ist.

### Die Werte, die Sie wirklich anfassen

| Wert | Standard | Wofür er da ist |
|---|---|---|
| `image.tag` | die App-Version des Charts | Pinnen Sie sie. Das explizite Tag ist der Update-Mechanismus. |
| `persistence.size`, `persistence.storageClass` | `2Gi`, Cluster-Standard | Wo `/data` liegt. |
| `store.context.persist`, `store.context.flushInterval` | an, `30s` | Kontext über Neustarts hinweg, und wie lange ein geänderter Wert wartet, bevor er geschrieben wird. Ein kill -9 verliert so viel. |
| `store.durable.maxBytes`, `store.durable.ackFlush` | 256 MiB, `100ms` | Das Plattenkontingent für dauerhafte Leitungen, und wie lange eine zugestellte Nachricht darauf wartet, als erledigt markiert zu werden. |
| `store.synchronous` | `normal` | `full` macht bei jedem Commit fsync. Stärker gegen einen Stromausfall, härter für die Karte. |
| `trace.enabled`, `trace.perSecond` | an, `1000` | Nachrichtenverfolgung, das, was dahintersteckt, wenn man auf eine Debug-Nachricht klickt, um zu sehen, wohin sie ging. `perSecond` begrenzt neue Verfolgungen pro Sekunde, damit eine schnelle Linie dafür nicht zahlt; `0` verfolgt jede Nachricht. |
| `trace.traces`, `trace.maxHops`, `trace.maxMessageBytes`, `trace.maxBytes` | `256`, `512`, `16384`, `16777216` | Wie viel Verfolgung im Speicher behalten wird, und nie mehr. Ein Neustart beginnt die Liste neu. |
| `trace.otlp.endpoint` | leer | Die OTLP/HTTP-Adresse eines OpenTelemetry-Collectors, etwa `http://collector:4318`. Leer bedeutet kein Export. `trace.otlp.serviceName` und `trace.otlp.interval` gehören dazu. |
| `trace.otlp.headersSecret.name`, `.key` | leer, `headers` | Ein Secret mit den Headern des Collectors als `Name=value`-Paare, durch Kommas getrennt, für den API-Schlüssel eines gehosteten Collectors. Es erreicht den Pod als Umgebungsvariable und berührt nie die ConfigMap. |
| `history.retain` | `100` | Wie viele Deployment-Einträge unter `/data/deployments` aufbewahrt werden. `0` behält jeden, was eine Entscheidung über den Datenträger ist, da jeder Eintrag eine Kopie der Flow-Datei ist. |
| `history.git.url` | leer | Spiegelt jedes Deployment in ein Git-Repository als Commit desjenigen, der deployt hat. Leer ist aus. `history.git.branch`, `.path`, `.emailDomain` und `.username` gehören dazu, und leer gelassen bekommen sie die Standardwerte des Binaries. |
| `history.git.passwordSecret.name`, `.key` | leer, `password` | Ein Secret mit dem Zugriffstoken für dieses Repository. Es erreicht den Pod als `HOTLOOP_FLOW_GIT_PASSWORD` und berührt nie die ConfigMap. |
| `stations.dashboardUrl`, `stations.tenant`, `stations.dashboardTokenSecret.name`, `.key`, `stations.deployTokenSecret.name`, `.key` | leer, leer, leer, `token`, leer, `token` | Sendet eine Flow-Datei an jede Flow-Installation, die der Tenant in EmberNET betreibt, mit einer Prüfung nach jeder ([Senden an die Stationen eines Tenants](/de/flow/stations/)). Alle vier Werte, Dashboard, Tenant und die beiden Secret-Namen, sind gesetzt oder keiner; ein Rendering mit einigen davon wird abgelehnt. Jedes Secret enthält ein Token und wird als Datei eingehängt, nie in die ConfigMap gelegt. Das Deploy-Token ist das, das die Stationen akzeptieren, und braucht `flows.read`, `flows.write` und `status.read`. |
| `failover.urlSecret.name`, `.key`, `failover.name`, `failover.ttl`, `failover.renewEvery`, `failover.writeMargin` | leer, `url`, `flow`, `15s`, ein Drittel der ttl, `5s` | Ein Failover-Paar: Zwei Installationen teilen ein Lease in einem PostgreSQL, eine schreibt auf Anlagen, die andere hält ihre Schreibvorgänge zurück, bis sie übernimmt ([Warmer Standby mit Lease](/de/flow/failover/)). Aus, bis das Secret benannt ist. Der Schlüssel des Secrets enthält die PostgreSQL-URL und wird als Datei eingehängt, nie in die ConfigMap gelegt. |
| `audit.maxBytes`, `audit.keep` | 16 MiB, `4` | Wann `/data/audit.log` rotiert, und wie viele rotierte Dateien daneben bleiben. |
| `tests.gate`, `tests.timeout` | an, `2m` | `true` lehnt ein Deployment ab, dessen Flows `/data/flows.test.yaml` nicht bestehen. Ohne Suite gibt es nichts, was fehlschlägt, und das Deployment läuft durch. `false` deployt ohne Prüfung. |
| `discovery.enabled`, `discovery.allowedCIDRs` | an, die privaten Bereiche | Die Scan-Knoten, durch die Liste begrenzt. Nennen Sie Ihre eigenen Netze, um sie zu ersetzen. Aktiviert mit leerer Liste verweigert den Start. |
| `exec.enabled`, `exec.allowedCommands` | aus, eine kurze Liste von Feldwerkzeugen im Chart | Der Exec-Knoten wird ausgeschaltet geliefert. Schalten Sie ihn ein und nennen Sie die Befehle, die ein Flow ausführen darf. Eingeschaltet mit leerer Liste startet er nicht. |
| `files.allowedPaths` | leer | Zusätzliche Verzeichnisbäume, die die Datei-Knoten über `/data` hinaus erreichen dürfen. |
| `secrets.mounts` | leer | Secrets, die schreibgeschützt eingehängt werden, jeweils `{secretName, mountPath}`, für die Dateien einer tls-config und `ew_credentialFiles`. Jeder Pfad tritt dem Geheimnis-Geltungsbereich bei und nie dem der Datei-Knoten. |
| `plugins.enabled` | an | [Plugins](/de/flow/plugins/). Aktiviert, mit leerem `plugins.trustedKeys`, wird jedes Plugin abgelehnt. |
| `plugins.trustedKeys`, `plugins.grants` | leer | Die Herausgeberschlüssel, denen geglaubt wird, und was jedes Plugin namentlich nutzen darf (`clock`, `random`, `context.flow`, `context.global`). Ein Flow mit einem Plugin, das mehr verlangt, lässt das Deployment scheitern. |
| `plugins.maxMemoryMiB`, `plugins.maxTimeout` | `64`, `5s` | Der meiste Speicher und die längste Zeit, die ein einzelner Plugin-Knoten bekommen kann. |
| `plugins.volume`, `plugins.mountPath`, `plugins.dir` | leer, `/etc/hotloop-flow/plugins`, leer | Wie die Plugin-Dateien ankommen. Kein Volume: Kopieren Sie sie nach `plugins/` auf dem Datenvolume. Ein Volume ist jede Kubernetes-Volume-Quelle (ein bestehender Claim, eine ConfigMap, ein Secret), schreibgeschützt bei `mountPath` eingehängt, und `dir` folgt ihr. |
| `metrics.serviceMonitor.enabled` | aus | Scraping über den Prometheus Operator. |
| `ingress.enabled` | aus | Wenn Sie es von außerhalb des Clusters erreichbar haben wollen. |

Jeder Wert unter `trace.*`, `store.*`, `history.*`, `audit.*` und `tests.*` muss im gleichnamigen Feld in `config.yaml` ankommen. Auch ein Standard-Render muss den Standardwerten des Binarys entsprechen, sodass eine Einstellung in `values.yaml` im Prozess immer das bewirkt, was dort steht.

Der Service lauscht auf 8080 und leitet an 1880 des Binaries weiter. Alles andere ist neben dem Wert in `charts/hotloop-flow/values.yaml` dokumentiert.

---

## Podman mit Quadlet

Für eine einzelne Box ohne Kubernetes: ein Industrie-PC, ein Gateway, eine VM neben dem Historian. Quadlet macht aus einer kurzen Unit-Datei einen systemd-Dienst, der den Container ausführt. Flow startet dann beim Booten, startet neu, wenn es stirbt, und loggt wie alles andere auf der Box ins Journal.

Sie brauchen ein Podman mit Quadlet (`/usr/libexec/podman/quadlet` existiert). Die folgenden Schritte wurden genau wie geschrieben als root auf Podman 4.9.3 mit dem Image 2.0.5 ausgeführt. Flow startete, nahm eine Anmeldung an, nahm ein Deployment an und kam nach `systemctl restart` mit Flows und verschlüsselten Zugangsdaten unversehrt zurück.

**1. Halten Sie die beiden Geheimnisse aus der Unit-Datei heraus.** Podman-Secrets liegen außerhalb, sodass die Unit herumkopiert, eingecheckt und geprüft werden kann, ohne etwas Wichtiges mitzuführen.

```bash
printf '%s' "$(podman run --rm ghcr.io/hotloop-io/hotloop-flow:2.23.2 \
  hash-password -password 'something-long')" | podman secret create hotloop-flow-admin-hash -
printf '%s' "$(openssl rand -hex 32)" | podman secret create hotloop-flow-credential-secret -
```

`printf '%s' "$(...)"` entfernt den abschließenden Zeilenumbruch. Ohne ihn wird der Zeilenumbruch Teil des Secrets, und ein Hash mit Zeilenumbruch am Ende passt zu nichts.

**2. Die Unit.** `/etc/containers/systemd/hotloop-flow.container`:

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

**3. Starten Sie sie.**

```bash
systemctl daemon-reload
systemctl start hotloop-flow.service
journalctl -u hotloop-flow -f
```

Quadlet erzeugt den Dienst bei `daemon-reload`, und der Abschnitt `[Install]` startet ihn beim Booten. Ein Schritt `systemctl enable` ist nicht nötig. Die Podman-Dokumentation sagt, dass sich eine generierte Unit nicht aktivieren lässt, und der Generator wendet `[Install]` selbst an.

Rootless funktioniert genauso mit der Datei in `~/.config/containers/systemd/`, `systemctl --user` statt `systemctl` und `WantedBy=default.target`. Führen Sie auch `loginctl enable-linger <user>` aus, sonst beendet systemd die Dienste dieses Benutzers bei der Abmeldung, und Flow mit ihnen. Das ist das dokumentierte Verhalten von [Podman](https://docs.podman.io/en/latest/markdown/podman-systemd.unit.5.html) und systemd. Die Rootful-Unit oben ist die, die wir ausgeführt haben.

**Das Übertragen an die anderen Stationen des Tenants** aus dieser Unit braucht vier Einstellungen und zwei Podman-Secrets, die als Dateien eingebunden werden (siehe [An die Stationen eines Tenants übertragen](/de/flow/stations/)). Erzeugen Sie die Secrets mit `podman secret create` und ergänzen Sie unter `[Container]`:

```ini
Environment=HOTLOOP_FLOW_STATIONS_DASHBOARD_URL=https://dashboard.example
Environment=HOTLOOP_FLOW_STATIONS_TENANT=acme
Environment=HOTLOOP_FLOW_STATIONS_DASHBOARD_TOKEN_FILE=/run/secrets/stations-dashboard-token
Environment=HOTLOOP_FLOW_STATIONS_DEPLOY_TOKEN_FILE=/run/secrets/stations-deploy-token
Secret=hotloop-flow-dashboard-token,type=mount,target=stations-dashboard-token
Secret=hotloop-flow-station-token,type=mount,target=stations-deploy-token
```

Alle vier Einstellungen oder keine: Flow startet nicht, wenn nur einige gesetzt sind. Erzeugen Sie das Deploy-Token mit `hotloop-flow token` und geben Sie es jeder Station als API-Token mit `flows.read`, `flows.write` und `status.read`.

**Ein Failover-Paar** besteht aus zwei Units wie dieser, jede mit eigenem Volumen und denselben drei Zeilen in jedem Abschnitt `[Container]` (siehe [Ein Warm-Standby mit Lease](/de/flow/failover/)). Der Hostname der zweiten Unit ist ihr eigener, sodass die beiden nie einen Halternamen teilen:

```ini
Environment=HOTLOOP_FLOW_FAILOVER_URL_FILE=/run/secrets/flow-lease-url
Environment=HOTLOOP_FLOW_FAILOVER_NAME=line3
Secret=hotloop-flow-lease-url,type=mount,target=flow-lease-url
```

**Ein Upgrade** ist das Ändern des Tags in `Image=`, dann `daemon-reload` und `restart`. Flows, Zugangsdaten und das Geheimnis bleiben, wo sie waren. Pinnen Sie das Tag. `:latest` in der Fertigung heißt, dass Sie erfahren, was sich geändert hat, wenn es kaputtgeht.

**Funktionen einschalten** braucht weitere `Environment=`-Zeilen. Das sind `HOTLOOP_FLOW_EXEC_ENABLED` und `HOTLOOP_FLOW_EXEC_ALLOWED_COMMANDS`, `HOTLOOP_FLOW_DISCOVERY_ENABLED` und `HOTLOOP_FLOW_DISCOVERY_CIDRS` sowie der Rest der Tabelle in der [README](/de/flow/configuration/#überschreibung-per-umgebungsvariablen). Für die nur in der Datei möglichen Einstellungen (Sitzungs-TTL, Backup-Generationen, Timeouts) binden Sie eine YAML-Datei ein und lassen `HOTLOOP_FLOW_CONFIG` darauf zeigen.

Für Discovery in einem OT-Segment gibt `Network=host` dem Container die eigenen Schnittstellen der Maschine. Derselbe Kompromiss wie der `host`-Modus auf Kubernetes: eine Instanz pro Port.

---

## `podman run`

Zum Ausprobieren, nicht um eine Linie darauf zu betreiben:

```bash
podman run --rm -p 1880:1880 -v hotloop-flow-data:/data \
  -e HOTLOOP_FLOW_ADMIN_USER=admin \
  -e HOTLOOP_FLOW_ADMIN_PASSWORD_HASH="$(podman run --rm ghcr.io/hotloop-io/hotloop-flow:2.23.2 hash-password -password 'something-long')" \
  -e HOTLOOP_FLOW_CREDENTIAL_SECRET="$(openssl rand -hex 32)" \
  ghcr.io/hotloop-io/hotloop-flow:2.23.2
```

Öffnen Sie dann <http://localhost:1880>. Dieses Credential-Secret ist bei jedem Aufruf des Befehls neu, sodass eine in einem Lauf gespeicherte Zugangsdatei im nächsten nicht lesbar ist. Zum Reinschauen reicht das. Genau deshalb hält die Quadlet-Installation es in einem Podman-Secret.

Das Image ist distroless als Nicht-Root und hat keine Shell, also gibt es nichts, in das man per `exec` hineinkommt, und nichts, wovon man weiterziehen könnte.

---

## Backups

Alles Aufbewahrenswerte liegt in `/data`. Das sind `flows.json`, `credentials.json`, `flows.json.bak.1` bis `.bak.3`, das Deploy-Log in `deployments/` (eine Datei pro Deployment), das Audit-Protokoll in `audit.log`, Zwei-Faktor-Registrierungen in `mfa.json` und Anmeldesitzungen in `sessions.json`. Die Einträge des Logs und die Registrierungen sind mit demselben Secret wie die Zugangsdaten verschlüsselt, und die Sitzungen sind Hashes. `git-mirror/` ist nur ein Klon und wird bei Verlust aus dem Repository neu aufgebaut. Sichern Sie das Verzeichnis und das Credential-Secret **getrennt**. Die Zugangsdatei ist ohne das Secret nutzlos, und das ist der Sinn. Ein Backup, das beides an einem Ort hält, übergibt beides an den, der es stiehlt.

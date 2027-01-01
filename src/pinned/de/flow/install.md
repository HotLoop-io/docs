---
title: "HotLoop Flow mit Podman oder Helm einrichten"
description: "HotLoop Flow mit Podman oder Quadlet, auf Kubernetes mit Helm oder aus dem Quellcode. Es startet gesperrt, setzen Sie zuerst ein Admin-Passwort."
sidebar:
  label: "Installation"
---

Bringen Sie HotLoop Flow auf einer Box oder einem ganzen Cluster zum Laufen, mit dem Admin-Konto und dem Credential-Secret bereits gesetzt. HotLoop Flow {{flow}} ist aktuell. Es erscheint als `ghcr.io/hotloop-io/hotloop-flow:{{flow}}`, ein Image für amd64 und arm64 (das amd64-Image maß laut Podman bei 2.8.0 45.64 MB), dazu ein Helm-Chart und der Quellcode zum Selberbauen.

Das Image ist distroless, läuft als Nicht-Root-Benutzer und enthält keine Shell, sodass niemand, der dort nichts zu suchen hat, etwas zum Einstieg findet. Wählen Sie Ihren Weg: Podman für eine Box, Quadlet für einen Dienst, Helm für einen Cluster.

Flow startet gesperrt. Es braucht ein Admin-Konto, weil ein Flow Befehle ausführen kann. Außerdem braucht es ein Credential-Secret, das jedes mit Ihren Flows gespeicherte Broker- und Datenbankpasswort verschlüsselt. Jeder Weg unten setzt beides.

Kontext und dauerhafte Verbindungen liegen in einer SQLite-Datei, `state.db`, auf dem Datenvolumen, sodass ein Neustart sie erhält. Behalten Sie dieses Volumen. Mit `persistence.enabled` auf false im Chart übersteht sie den Neustart eines Containers, aber nicht den Austausch eines Pods.

## Podman

Erzeugen Sie zuerst einen Passwort-Hash. Das Image hat keine Shell, deshalb ist das Hashing ein Unterbefehl des Binarys selbst. Er lehnt alles unter acht Zeichen ab.

```bash
podman run --rm ghcr.io/hotloop-io/hotloop-flow:{{flow}} hash-password -password 'something-long'
```

Erzeugen Sie dann das Zugangsdaten-Geheimnis und speichern Sie es dort, wo Sie es in einem Jahr noch finden:

```bash
openssl rand -hex 32
```

Starten Sie es dann. Setzen Sie beide Werte in einfache Anführungszeichen. Ein bcrypt-Hash steckt voller Dollarzeichen, die Ihre Shell sonst verschlucken würde.

```bash
podman run -d --name hotloop-flow -p 1880:1880 -v hotloop-flow-data:/data \
  -e HOTLOOP_FLOW_ADMIN_USER=admin \
  -e HOTLOOP_FLOW_ADMIN_PASSWORD_HASH='<the hash>' \
  -e HOTLOOP_FLOW_CREDENTIAL_SECRET='<the secret>' \
  ghcr.io/hotloop-io/hotloop-flow:{{flow}}
```

Öffnen Sie `http://localhost:1880/` und melden Sie sich als `admin` an. `/health` antwortet mit der Version, sobald der Prozess läuft, und `/ready` sagt, ob die Runtime wirklich gestartet ist.

Bewahren Sie dieses Secret auf. Alles, was Flow auf dem Volumen verschlüsselt, ist nur damit lesbar. Erstellen Sie den Container mit einem anderen neu, ist jedes gespeicherte Broker-Passwort weg. Es sieht nach einem sauberen Start aus, bis MQTT sich nicht mehr authentifiziert.

## Quadlet

Für einen Dienst, der beim Booten startet und sich selbst neu startet. Er braucht Podman 4.4 oder neuer. Legen Sie die Geheimnisse in eine Datei, die nur Sie lesen können:

```bash
mkdir -p ~/.config/hotloop-flow ~/.config/containers/systemd
umask 077
cat > ~/.config/hotloop-flow/hotloop-flow.env <<'EOF'
HOTLOOP_FLOW_ADMIN_USER=admin
HOTLOOP_FLOW_ADMIN_PASSWORD_HASH=<the hash>
HOTLOOP_FLOW_CREDENTIAL_SECRET=<the secret>
EOF
```

Beschreiben Sie dann den Container für systemd. Speichern Sie dies als `~/.config/containers/systemd/hotloop-flow.container`:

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

Ein Benutzerdienst startet beim Booten und überlebt Ihre Anmeldung, wenn Lingering für Ihr Konto aktiv ist: `loginctl enable-linger`. Mit aktivem Lingering läuft er nach dem Abmelden und nach einem Neustart weiter.

## Helm

Das Chart funktioniert auf jedem Kubernetes, k3s eingeschlossen.

```bash
helm repo add hotloop-flow https://hotloop.io/hotloop-flow/
helm install line3-flows hotloop-flow/hotloop-flow
```

Das Chart erzeugt das Admin-Passwort und das Credential-Secret bei der ersten Installation. Bei jedem Upgrade liest es beide aus dem vorhandenen Secret zurück, sodass Ihre gespeicherten Zugangsdaten lesbar bleiben. Die Installationshinweise zeigen, wie Sie das Passwort auslesen. Für das oben genannte Release:

```bash
kubectl get secret line3-flows-auth -o jsonpath='{.data.admin-password}' | base64 -d
kubectl port-forward svc/line3-flows 1880:8080
```

Der Benutzer ist `admin`.

Ein Release ist eine Instanz, und das Chart setzt `replicaCount: 1` fest, was eine einzige Quelle der Wahrheit für die Instanz erhält. Jede Instanz hält den Flow-Zustand und aktive Verbindungen zu Brokern und SPS. Zwei Pods hinter einem Service würden beide abonnieren und beide schreiben, und InfluxDB würde jeden Messwert doppelt speichern. Um mehr zu betreiben, installieren Sie ein weiteres Release mit eigenen Flows. Zwei Releases können sich auch eine Aufgabe teilen, mit einem Lease, das nur einer von ihnen gleichzeitig das Schreiben auf Anlagen erlaubt, wie in [einem Warm-Standby mit Lease](/de/flow/failover/).

Es ist auch klein. Das Standard-`resources.preset` ist `small` und fordert 10m CPU und 64Mi Speicher an. Der Flow-Prozess maß im Leerlauf 16.6 MiB resident, sodass er auf einem Edge-Knoten mit 64Mi Reserve eingeplant wird. Die Standardanforderung von 512Mi beim node-red-Chart bliebe dort in Pending hängen.

Der Pod läuft als uid 65532 auf einem schreibgeschützten Root-Dateisystem, ohne Rechteausweitung, mit seccomp `RuntimeDefault` und ohne jede Linux-Capability, Discovery eingeschlossen.

Das Chart hat drei Netzwerkmodi:

| Modus | Was er bekommt | Instanzen pro Knoten |
|---|---|---|
| `cluster` | Eine ClusterIP und alles, was der Cluster routet. Der Standard und die richtige Antwort, solange Sie Layer 2 nicht brauchen. | Unbegrenzt |
| `host` | Die Schnittstellen, die ARP-Tabelle und die Broadcast-Domäne des Hosts. | Eine, da der Port dem Knoten gehört |
| `macvlan` | Eine eigene MAC und IP im Ziel-VLAN, direkt im Segment mit den SPS. Braucht Multus. | Unbegrenzt |

`macvlan` ist der Grund, warum es die Modi gibt, denn ein Pod, der nur sieht, was der Cluster ihm zuroutet, kann kein SPS-Netz scannen. Jede Instanz trägt ihre eigene Adresse, sodass Instanzen ein Segment ohne Portkollisionen teilen. Die [Flow-README](https://github.com/HotLoop-io/hotloop-flow#deploying-on-kubernetes) beschreibt die Modi und die Ressourcenprofile vollständig.

:::note[Wo das Chart gelaufen ist]
Das Chart wurde auf einem k3s-Cluster mit vier Knoten im Standard-Netzmodus `cluster` installiert und erprobt. Der Lauf umfasste die Anmeldung, einen per API bereitgestellten Flow, diesen Flow nach einem Pod-Neustart, Upgrades und eine Bereitstellung aus dem EmberNET App Store über Fleet. Die Modi `host` und `macvlan` lassen sich rendern, bestehen den Lint, werden bei Fehlkonfiguration abgelehnt und liefen auf echter Hardware (2026-11-17).
:::

## Ein VLAN pro Tab

Ein Tab, ein Subflow oder ein einzelner Knoten kann seine Verbindungen an eine Netzwerkschnittstelle binden. So kann ein einziger Flow für jede Maschine einen Tab führen, auf einer Box, deren einziger Port für jede ein VLAN trägt, selbst wenn jedes VLAN dasselbe Subnetz und dieselben Geräteadressen hat. Setzen Sie auf einem Tab die Umgebungsvariable `FLOW_NETWORK_INTERFACE`, und jeder Client-Knoten darauf erbt sie. Der Knoten `modbus-server` hat dasselbe Feld, sodass zwei Server auf derselben Adresse und demselben Port lauschen können, einer je VLAN.

Der Pod muss die VLAN-Schnittstelle sehen, also starten Sie ihn mit dem Netzwerk des Hosts: `network.mode: host` im Chart oder `Network=host` in einer Quadlet-Unit. Einen Socket an eine Schnittstelle zu binden, braucht ab Linux 5.7 keine Capability. Auf einem älteren Kernel braucht es `CAP_NET_RAW`, und der Chart-Wert `bindToInterface.netRaw` (Standard `false`) fügt genau diese eine Capability hinzu und sonst nichts. Der Laborbeweis nutzte zwei Netzwerk-Namespaces, die sich `192.168.1.0/24` teilen.

## Aus dem EmberNET App Store

Für den Betrieb von Flow ist kein EmberNET-Schritt nötig. Das Chart trägt die Labels, nach denen der EmberNET App Store sucht. Wenn Sie bereits EmberCORE betreiben, steht Flow in dessen Katalog und erscheint als Kachel.

Für einen Tenant auf einem eigenen Cluster stellt EmberCORE es über Fleet bereit, was EmberCORE 4.9.37 oder neuer voraussetzt. Das Chart versieht alles, was es erzeugt, mit den Tenant-Labels von EmberCORE.

Die bereitgestellte Kachel zeigt Name und Symbol richtig an. Pod und Service tragen die Annotation `embernet.ai/app-icon`, die standardmäßig auf das Symbol des Charts zeigt, sodass EmberCORE nie ein Symbol aus dem Release-Namen erraten muss. Setzen Sie `embernet.appIcon`, um Ihr eigenes zu verwenden, und liefern Sie es mit `Access-Control-Allow-Origin` aus, sonst bleibt die Kachel leer. Das Label `embernet.ai/app-name` ist der Chart-Name. Die Instanz steht in `app.kubernetes.io/instance` und im Service-Namen, und kein Selektor hat sich geändert, sodass ein Upgrade an Ort und Stelle unproblematisch ist.

Die [Release Notes](https://hotloop.io/releases/flow/) haben jede Version bis zurück zu 0.1.0.

## Aus dem Quellcode

Sie brauchen Go und Node. Der Editor wird zuerst gebaut und mit `go:embed` in das Binary eingebettet, sodass jedes Binary, das ein Go-Build erzeugt, den Editor enthält.

```bash
git clone https://github.com/HotLoop-io/hotloop-flow.git
cd hotloop-flow
(cd web && npm ci && npm run build)
go build -o hotloop-flow ./cmd/hotloop-flow
```

Das Standard-Datenverzeichnis ist `/data`, passend für einen Container. Auf Ihrem Laptop legen Sie es woandershin:

```bash
export HOTLOOP_FLOW_DATA_DIR=./data
export HOTLOOP_FLOW_ADMIN_USER=admin
export HOTLOOP_FLOW_ADMIN_PASSWORD_HASH="$(./hotloop-flow hash-password -password 'something-long')"
export HOTLOOP_FLOW_CREDENTIAL_SECRET='<the secret>'
./hotloop-flow
```

## Wenn Sie von Emberwire 0.1.0 kommen

2.x ist ein sauberer Bruch mit 0.1.0. Die Variablen `EMBERWIRE_*` heißen jetzt `HOTLOOP_FLOW_*`. Die beiden Datenbank-Konfigurationsknotentypen heißen `hotloop-flow-influxdb` und `hotloop-flow-postgres`, WASM-Module exportieren `hotloop_flow_*`, Metriken heißen `hotloop_flow_*`, und der Deploy-Header ist `HotLoop-Flow-Deployment-Rev`.

Flow kann keine Zugangsdatei aus 0.1.0 lesen. Beim Start nennt es die Datei, sagt, dass Emberwire sie geschrieben hat, und fordert Sie auf, sie beiseitezulegen und die Zugangsdaten neu einzugeben. Das Image 0.1.0 liegt weiterhin unter `ghcr.io/embernet-ai/emberwire:0.1.0`, und die [Versionshinweise](https://hotloop.io/releases/flow/) listen jeden Bruch auf.

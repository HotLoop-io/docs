---
title: "Schnellstart: Flow auf Port 1880"
description: "Bauen oder starten Sie HotLoop Flow, setzen Sie das benötigte Admin-Konto und Credential-Secret und öffnen Sie den Editor auf Port 1880."
---

Lassen Sie Flow seinen Editor auf Port 1880 ausliefern, mit dem Admin-Konto und dem Credential-Secret, die es zum Starten braucht. Bauen Sie es aus dem Quellcode:

```bash
cd web && npm install && npm run build && cd ..
go build -o hotloop-flow ./cmd/hotloop-flow

export HOTLOOP_FLOW_DATA_DIR=./data
export HOTLOOP_FLOW_ADMIN_USER=admin
export HOTLOOP_FLOW_ADMIN_PASSWORD_HASH="$(./hotloop-flow hash-password -password 'something-long')"
export HOTLOOP_FLOW_CREDENTIAL_SECRET="$(openssl rand -hex 32)"

./hotloop-flow
```

Bauen Sie zuerst den Editor. Das Bundle wird mit `go:embed` eingebettet, daher gelingt ein Go-Build erst, wenn das Bundle existiert. Jedes Binary, das entsteht, trägt den Editor in sich.

Oder starten Sie das veröffentlichte Image und überspringen den Build:

```bash
podman run --rm -p 1880:1880 -v hotloop-flow-data:/data \
  -e HOTLOOP_FLOW_ADMIN_USER=admin \
  -e HOTLOOP_FLOW_ADMIN_PASSWORD_HASH='<bcrypt hash>' \
  -e HOTLOOP_FLOW_CREDENTIAL_SECRET="$(openssl rand -hex 32)" \
  ghcr.io/hotloop-io/hotloop-flow:2.23.2
```

Erzeugen Sie den Hash mit `podman run --rm ghcr.io/hotloop-io/hotloop-flow:2.23.2 hash-password -password 'something-long'`. Das Image ist distroless und läuft ohne Root, ohne Shell darin. Es gibt nichts, worauf man per `exec` zugreifen könnte, und nichts, von dem aus man sich weiterbewegen könnte.

Öffnen Sie <http://localhost:1880>, um den Flow im Editor zu bauen. Oder legen Sie eine `flows.json` ins Datenverzeichnis und starten Sie neu. Der Editor ist Astro mit Svelte-Islands über einer Zeichenfläche aus reinem TypeScript und nativem SVG. Er wird zu statischen Dateien im Binary gebaut und läuft daher auf einer Box ohne Internet. Aus `web/dist/_astro` nach `npm run build` gelesen, beträgt seine Größe:

- JS: 62.5 kB gzip-komprimiert, 190.7 kB minifiziert
- CSS: 6.8 kB gzip-komprimiert, 30.1 kB minifiziert

## Jeder Befehl, den das Binary ausführt

| Befehl | Was er tut |
|---|---|
| `hotloop-flow` | Stellt die Runtime, die Admin-API und den Editor bereit. Das ist der Standard. |
| `hotloop-flow -config <path>` | Dasselbe, aus einer YAML-Datei. Liest auch `HOTLOOP_FLOW_CONFIG`. |
| `hotloop-flow hash-password` | bcrypt-Hash für ein Passwort. Nimmt `-password` oder `HOTLOOP_FLOW_PASSWORD`. Lehnt alles unter 8 Zeichen ab. |
| `hotloop-flow import <flows.json>` | Meldet, was passieren würde, bevor Sie es bereitstellen. |
| `hotloop-flow diff <old> <new>` | Knoten-für-Knoten-Diff zweier Flow-Dateien. Auch der Diff-Treiber und das Difftool von git. |
| `hotloop-flow plugin keygen`, `sign`, `verify` | Erzeugt einen Herausgeberschlüssel, signiert ein [Plugin](/de/flow/plugins/) und führt jede Prüfung aus, die ein Server beim Laden macht, und nennt den Grund, falls er es ablehnen würde. |
| `hotloop-flow test <tests.yaml>` | Führt [Flow-Tests](/de/flow/tests/) im Prozess aus. `-junit` für CI/CD. |
| `hotloop-flow deploy -file <flows.json>` | Zeigt den Diff gegen eine laufende Instanz und stellt dann mit einer Notiz bereit. Für CI/CD. |
| `hotloop-flow export` | Die laufende Flow-Datei, Byte für Byte, oder `-deployment N` aus dem Verlauf. |
| `hotloop-flow token` | Ein neues API-Token und der Hash, der dafür zu konfigurieren ist. |
| `hotloop-flow bench` | Der Benchmark-Aufbau, der [die Zahlen](/de/flow/overview/#die-zahlen) erzeugt hat. |
| `hotloop-flow version` | Die Version. |

---
title: "Cascade mit Podman oder k3s betreiben"
description: "Cascade mit Podman Quadlet oder mit Helm auf k3s betreiben, auf SQLite oder Postgres, mit dem Health-Check, den Units und Chart-Probes nutzen."
---

Wählen Sie die Installation, die zu Ihrer Anlage passt: Podman Quadlet auf einer einzelnen Maschine oder das Helm-Chart auf k3s. Auf einem Podman-Host liefert `deploy/quadlet` die systemd-Units. Eine Datei und ein Volume sind Cascade auf SQLite. `deploy/quadlet/postgres` enthält den Server, einen Worker und PostgreSQL in einem eigenen Netzwerk. Beide starten beim Booten, starten bei einem Fehler neu und laufen schreibgeschützt, ohne Root und ohne jede Capability. Die zugehörige README führt Schritt für Schritt durch.

So holen Sie eine Version von Hand:

```sh
podman pull ghcr.io/hotloop-io/hotloop-cascade:1.9.5
```

Die Units folgen `:stable`, und der Auto-Update-Timer von Podman zieht sie nach.

Auf k3s ist `charts/hotloop-cascade` das Helm-Chart:

```sh
helm install cascade oci://ghcr.io/hotloop-io/charts/hotloop-cascade --version 1.9.5
```

Das Chart setzt die Labels, die das EmberNET-Dashboard liest, auf den Service und die Editor-Pods. Ein aus dem Store bereitgestelltes Cascade erscheint deshalb unter Running Apps mit einer Schaltfläche LAUNCH. Mit `gui.appName`, `gui.port` und `gui.displayName` ändern Sie, was angezeigt wird.

Das ist ein Pod auf SQLite mit einem Volume. Mit `--set split=true` und PostgreSQL teilen Sie ihn in API-, Webhook- und Worker-Pods auf, die Sie getrennt skalieren. Mit `--set postgresql.enabled=true` nutzen Sie eine Datenbank, die das Chart betreibt, oder mit `externalDatabase.existingSecret` Ihre eigene. Der Schlüssel, der gespeicherte Zugangsdaten versiegelt, entsteht bei der ersten Installation. Er überlebt das Release, denn ein verlorener Schlüssel ließe alle Zugangsdaten einer behaltenen Datenbank unbrauchbar zurück. Sichern Sie ihn.

`hotloop-cascade healthcheck` fragt den Health-Endpunkt des laufenden Servers selbst ab und endet mit 0 oder 1. Die Quadlet-Units und die Probes des Charts nutzen beide die Endpunkte dahinter.

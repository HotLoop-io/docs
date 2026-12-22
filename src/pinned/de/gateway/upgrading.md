---
title: "HotLoop Gateway auf {{hotloop}} aktualisieren"
description: "HotLoop Gateway von jeder Version aus aktualisieren. Acht Wege: ein schlichtes helm upgrade, neue Migrationen und der Wechsel auf PostgreSQL 17."
sidebar:
  label: "Aktualisieren"
---

Acht Wege auf {{hotloop}}, und sie haben nichts miteinander zu tun. Ab 4.25.7 ist es ein einfaches `helm upgrade`. Es fügt vier Migrationen und ein Aufzeichnungs-Volume hinzu. Das Volume tut nichts, bis eine Kamera zur Aufzeichnung eingestellt ist. Ab 4.24.7 ist es ein einfaches `helm upgrade`, das zwei Migrationen hinzufügt und die X.509-Anmeldung am OPC-UA-Server einschaltet. Ab 4.22.1 ist es ein einfaches `helm upgrade`, das fünf Tabellen und Spalten hinzufügt und den Host schreibgeschützt für den Zustand des Geräts einbindet, prüfen Sie also Ihr Pod-Security-Profil. Ab 4.18.11 ist es ein einfaches `helm upgrade`, aber zwei Dinge ändern, was eine laufende Anlage tut, lesen Sie sie also zuerst. Ab 4.18.10 ändert sich die Datenbank-Engine unter Ihnen, und das sollten Sie wissen, bevor es passiert. Ab 4.17.0 ist es ein einfaches `helm upgrade`, mit ein paar Standardwerten, die sich verschoben haben. Ab 4.16.0 gehen Sie zuerst über 4.17.0, und danach gehört ein neues Secret genauso zu den Daten Ihrer Anlage wie die Datenbank. Ab 4.3.1 ist es ein umbenanntes Chart, das ein einfaches `helm upgrade` nicht anfassen kann, und Sie gehen unterwegs über 4.16.0 und 4.17.0. Die Versionshinweise decken einen Schritt auf einmal ab, und keiner deckt das Überspringen einer Version ab, deshalb verspricht diese Seite nicht, dass das funktioniert. Suchen Sie den Weg, der Ihrer ist, und lesen Sie ihn ganz, bevor Sie eine laufende Anlage anfassen.

:::caution[Von 4.20.2 oder früher: Ein OPC-UA-Client mit Basic256 verbindet sich nicht mehr]
4.21.0 hat `Basic128Rsa15` und `Basic256` standardmäßig abgeschaltet, bei Aktualisierungen wie bei Neuinstallationen. Der Server listet sie nicht mehr auf und weist einen Client ab, der eine davon namentlich verlangt. Prüfen Sie, ob einer Ihrer OPC-UA-Clients (die Verbindung in Ignition zeigt es) nichts Neueres als `Basic256` spricht, und stellen Sie ihn auf `Basic256Sha256` um. Wenn er nicht umstellen kann, holt `HOTLOOP_OPCUA_SERVER_ALLOW_DEPRECATED_POLICIES=true` (Chart `opcuaServer.allowDeprecatedPolicies: true`) die beiden zurück, und der Server sagt es beim Start. 4.21.0 fügt außerdem die Migration 0027 hinzu, eine neue Tabelle, die Aktualisierung ist sonst also ein einfaches `helm upgrade`. Die Release-Prüfung hat 4.20.2 auf dem migrierten Schema gestartet und es lief, die Tabelle ist also kein Grund, warum ein Rollback unsicher wäre.
:::

:::note[Ältere Charts werden per URL geholt]
Der Index des Chart-Repositorys führt die Charts des Gateways bis 4.18.10 zurück, `hotloop/hotloop --version 4.18.10` wird also aufgelöst. IoT und Edge beginnen bei 4.18.10.
:::

## Upgrade von 4.25.7

Ein einfaches `helm upgrade`, und nichts, was schon auf dem Gerät ist, ändert sich. Vier Migrationen laufen beim ersten Start, und jede fügt nur hinzu. Es sind `0033_protocol_definitions` und `0034_energy_role`. Es sind auch `0035_camera_recording` und `0036_net_finds_adapters`. Kein neues Secret und kein geänderter Standardwert.

- **Die Charts fügen ein Aufzeichnungs-Volume hinzu.** `recordings.persistence` ist standardmäßig 50Gi. Es tut nichts, bis eine Kamera zur Aufzeichnung eingestellt ist.

## Aktualisieren von 4.24.7

Ein einfaches `helm upgrade`, und nichts, was schon auf dem Gerät liegt, ändert sich. Beim ersten Start laufen zwei Migrationen, und jede fügt nur hinzu: `0031_unifi_known_home` und `0032_security_levels`. Ein Zurückgehen auf 4.24.7 läuft auf dem neuen Schema, und so wurde es getestet.

- **Die X.509-Anmeldung am OPC-UA-Server ist eingeschaltet.** `opcuaServer.allowX509` ist in den Charts `true`, und ein Zertifikat meldet sich nur als der Benutzer an, dem ein Administrator es zugeordnet hat.
- **Der Broker-Service veröffentlicht 1883 und 8883 über den Namen.** Auf welchem Port der Pod auch lauscht, jeder Client im Cluster ruft weiter `<release>-broker:1883` auf, sodass ein Pod im Netz des Knotens neben dem eigenen Broker des Knotens ohne Änderung auf Ihrer Seite funktioniert.

## Aktualisieren ab 4.22.1

Ein einfaches `helm upgrade`, und nichts, was schon auf dem Gerät liegt, ändert sich. Beim ersten Start laufen fünf Migrationen, und jede fügt nur hinzu: `0028_unifi_port_cycles`, `0029_energy`, `0030_energy_demand`, `0031_unifi_known_home` und `0032_security_levels`. Die beiden Standardwerte aus [Aktualisieren von 4.24.7](#aktualisieren-von-4247) gelten auch hier. Eine Sicherung von 4.22.1 lässt sich hier wiederherstellen, eine hier erstellte lässt sich nicht auf einer älteren Version wiederherstellen, machen Sie also zuerst eine Sicherung, falls Sie zurückgehen könnten.

- **Das Chart bindet den Host jetzt schreibgeschützt für den Gerätezustand ein.** Die Charts von Gateway und Edge binden das Root des Hosts und `/proc` ein, damit das EmberNet-Dashboard Datenträger, CPU und Speicher des Geräts lesen kann. Es wird kein Privileg hinzugefügt. Ein Cluster mit dem Pod-Security-Profil restricted lehnt einen hostPath ab, setzen Sie dort also vor der Aktualisierung `opcuaServer.dashboard.boxHealth.enabled: false`. [Das Gateway installieren](/de/gateway/install/#boxzustand-und-host-mount) nennt die Werte.
- **Fertige Funktionen sind jetzt standardmäßig an.** Überall, wo ein Chart die Funktion hat, sind `broker.enabled`, `opcuaServer.enabled`, `reports.enabled`, `backup.enabled` (täglich, `backup.interval: 24h`), `notify.enabled` mit jedem Alarmkanal, `edgePublish.enabled`, `monitoring.serviceMonitor.enabled` (nur gerendert, wo die CRDs des Prometheus-Operators installiert sind) und `ingress.enabled` true. Der Ingress hat keinen Hostnamen und antwortet daher auf jeden Host, den Ihre Ingress-Klasse bedient: Setzen Sie `ingress.hosts[0].host`, um ihn auf einen Namen festzulegen. Ein Alarmkanal oder der Edge-Publisher ohne Ziel wartet und sagt es, und ein Administrator gibt ihm unter Einstellungen, "Wohin Alarme und Messwerte gehen", ein Ziel. Ein Wert, den Ihre eigene Datei setzt, gilt weiterhin, und jeder auf `false` gesetzte rendert keinen Listener, kein Service, kein Volume und keinen Ingress.
- **Ein neuer Zugang, der lesen kann und sonst nichts.** Das Chart erstellt `embernet-dashboard-read` und sein Secret `<release>-opcua-dashboard` bei der ersten Installation dieser Version und rotiert es nie.
- **UniFi-Befehle gibt es und sie sind aus.** Fünf Arten von Punkten können eine Konsole steuern, und jede bleibt schreibgeschützt, bis eine Person diesen Tag scharf schaltet. Das Konto der Konsole muss lokaler Administrator sein, damit sie funktionieren.
- **Die Quadlet-Aktualisierungseinheit überspringt sich selbst.** `hotloop-db-upgrade` läuft nur, wenn das Volume noch PostgreSQL-16-Daten enthält, auf einem Gerät, das schon auf 17 ist, steht sie also auf inaktiv, nicht auf fehlgeschlagen. Nehmen Sie die neuen Unit-Dateien aus `deploy/quadlet/`.
- **Die Charts behalten das Zugangsdaten-Secret beim Deinstallieren,** wie das Volume der Datenbank. Um sauber neu zu beginnen, löschen Sie das Secret von Hand zusammen mit dem Volume.

## Aktualisieren ab 4.18.11

Warum sich das lohnt: Agenten über MCP können jetzt schreiben, ein Wert, den Sie in einen skalierten Tag schreiben, landet im Register so, wie Sie es meinten, eine CODESYS-Runtime wird über die Namen gelesen, die ihr Programmierer den Variablen gegeben hat, HotLoop kann Messwerte und das Systemprotokoll an einen Kafka-Broker senden, OPC UA PubSub über UADP funktioniert in beide Richtungen, und eine Installation aus dem Store meldet Sie als Sie selbst an. [Die Versionshinweise zu 4.19.4](/de/releases/hotloop-4-19-4/) haben die ganze Liste, [4.19.5](/de/releases/hotloop-4-19-5/) ist der Multi-Architektur-Build davon, und [4.19.8](/de/releases/hotloop-4-19-8/) bringt eine Korrektur im Logbuch und Tag-Auswahlen, die die ganze Anlage durchsuchen. 4.19.0 bis 4.19.3, 4.19.6 und 4.19.7 wurden getaggt und nie veröffentlicht, keine davon existiert also als Ausgangspunkt.

```bash
helm repo update
helm upgrade hotloop hotloop/hotloop --version {{hotloop}} \
  --namespace hotloop --reset-then-reuse-values
```

Dasselbe gilt für `hotloop-edge`, `hotloop-iot` und `hotloop-relay`. Die Datenbank ist seit 4.18.11 schon PostgreSQL 17, und nichts hier ändert sie, ein `helm rollback` auf 4.18.11 ist also in Ordnung.

- **Agenten können schreiben.** `allowMcpWrites` ist im Code und in allen drei Charts standardmäßig an. Ein Deployment, das `allowWrites` an hat und `allowMcpWrites` nie gesetzt hat, bekommt bei dieser Aktualisierung Agenten-Schreibzugriffe, durch dasselbe Gate wie der Bildschirm. Ein Deployment, das `allowMcpWrites: false` gespeichert hat, bleibt aus. Wenn Sie Agenten nur lesen lassen wollen, setzen Sie es vor der Aktualisierung auf `false`.
- **Der MCP-Endpunkt hat immer ein Token.** Eine einzelne Binärdatei oder eine Quadlet-Unit, die nie eines gesetzt hat, erzeugt beim ersten Start ein eigenes und behält es in ihrer Datenbank. `hotloop mcp-token` gibt es aus, und ein Agent, der ohne Token auf `/mcp` zeigt, funktioniert nicht mehr, bis Sie ihm dieses geben.
- **Skalierte Tags.** Schreiben Sie 55.5 in einen Tag mit Skalierung 0.1, landet 555 im Register, wo früher 55 landete. Wenn jemand Rohwerte eingetippt hat, um das zu umgehen, sendet das jetzt das Zehnfache. Gehen Sie jeden Tag mit Skalierung oder Offset durch, den jemand von Hand beschreibt, aus einer Automatisierung oder einem Rezept, und ändern Sie diese Zahlen im selben Schritt wie die Aktualisierung auf technische Werte.
- **Zeiten sind `Z`.** Jede Zeit, die die API schreibt, ist UTC. Ein Skript, das Ihren lokalen Offset gelesen hat, bekommt jetzt `Z`.
- **Eine Migration,** `0026`, fügt den Historian-Zielen eine Spalte `options` hinzu, leer für jedes vorhandene Ziel.

## Aktualisieren ab 4.18.10

Warum sich das lohnt: Die Datenbank ist jetzt PostgreSQL 17, und das Gerät zieht selbst um. Dazu bekommen Sie [Integrationen](/de/iot/integrations/) mit SNMP und BACnet/IP, Kiosk-Anmeldung, Alarm-Eskalation und eine Oberfläche, die sich auf dem Handy installieren lässt. [Die Versionshinweise zu 4.18.11](/de/releases/hotloop-4-18-11/) haben die Liste. Was folgt, ist der Teil, der beißt.

PostgreSQL öffnet das Datenverzeichnis einer anderen Hauptversion nicht, ein bloßer Image-Wechsel hätte also jedes vorhandene Gerät mit einer Datenbank zurückgelassen, die nicht starten kann. HotLoop verlangt von Ihnen kein Dump und Neuladen. Der erste Start nach der Aktualisierung führt vor der Datenbank ein Skript aus, und das Skript macht den Umzug.

```bash
helm repo update hotloop
helm upgrade <release> hotloop/hotloop --version {{hotloop}} --reset-then-reuse-values
```

Dasselbe gilt für `hotloop-edge` und `hotloop-iot`. Machen Sie zuerst auf 4.18.10 eine Sicherung und kopieren Sie sie vom Gerät. Die Sicherung von HotLoop macht die laufende App über die laufende Datenbank, sie lässt sich also nicht in dem Schritt erstellen, der vor dem Start der Datenbank läuft.

### Was beim ersten Start ab 4.18.10 passiert

- **Der Datenbank-Pod bleibt in `Init`, und die App wartet darauf.** Im Chart sind das zwei Init-Container im Datenbank-Pod: Das alte Image übergibt seine PostgreSQL-16-Installation, und das neue Image führt `pg_upgrade` im Kopiermodus in ein neues Verzeichnis neben dem alten aus. Es startet den neuen Server einmal, um zu beweisen, dass er sich öffnet, und tauscht erst dann die Namen. Wie lange das dauert, hängt von Ihren Daten ab, beobachten Sie bei einer großen Datenbank beim ersten Mal also das Protokoll: `kubectl logs <release>-postgresql-0 -c pg-upgrade`. Unter Quadlet ist es `hotloop-db-upgrade.container`, eine Oneshot-Unit, die die Datenbank-Unit voraussetzt: `journalctl -u hotloop-db-upgrade`.
- **Es braucht ungefähr so viel freien Platz, wie Ihre Daten belegen, und prüft das vor dem Start.** Ist nicht genug da, hält es an, mit den 16er-Daten genau so, wie sie waren, und der Datenbank nicht gestartet. Schaffen Sie Platz auf dem Datenträger und starten Sie es erneut.
- **`pgdata.pg16` bleibt auf dem Volume, und Sie entscheiden, wann es gelöscht wird.** Das alte Verzeichnis wird umbenannt und dort gelassen. Es ist die ganze PostgreSQL-16-Datenbank, wie sie bei der Aktualisierung war, also Ihre Sicherung und Ihr Weg zurück, und es ist so groß wie die Datenbank. Wenn das Gerät so lange auf 17 gelaufen ist, wie Sie möchten:

  ```bash
  # chart
  kubectl -n hotloop exec hotloop-postgresql-0 -c postgresql -- rm -rf /var/lib/postgresql/data/pgdata.pg16
  # Quadlet
  sudo rm -rf "$(sudo podman volume inspect hotloop-db --format '{{.Mountpoint}}')/pgdata.pg16"
  ```

- **Ein Fehler lässt Sie dort, wo Sie waren.** Schlägt vor dem Tausch etwas fehl, sind die 16er-Daten unberührt, und die Datenbank startet nicht auf einem halb gebauten Verzeichnis. Im Chart bleibt der Pod in `Init:Error`. Unter Quadlet schlägt die Aktualisierungs-Unit fehl, und die Datenbank-Unit dahinter startet nie. Beheben Sie, was das Protokoll sagt, und starten Sie erneut.
- **`helm rollback` auf 4.18.10 startet seine Datenbank nicht.** Das ist der Haken. Ein Rollback setzt das Datenbank-Image zurück auf PostgreSQL 16, und 16 öffnet kein 17er-Verzeichnis. Nichts geht verloren und nichts ist halb geändert, die Datenbank startet nur nicht. Sie zurückzubekommen heißt den Tausch unter [Zurückgehen](/de/install/helm/#zurückgehen) auf der Seite zu k3s und Helm: Datenbank anhalten, `pgdata` nach `pgdata.pg17` und `pgdata.pg16` nach `pgdata` verschieben. **Das verwirft jeden Schreibvorgang auf 17 seit der Aktualisierung,** denn `pgdata.pg16` ist die Datenbank, wie sie in diesem Moment war. Gehen Sie vorwärts, wenn Sie können. Der Tausch zurück funktioniert einmal, und die nächste Aktualisierung verweigert sich, solange ein `pgdata.pg16` im Weg ist. Es ist dokumentiert, nicht von einem Test ausgeführt.
- **Quadlet-Geräte trifft das nicht.** Das automatische Update von Podman rollt nur die App zurück, nie die Datenbank, und die App 4.18.10 liest eine PostgreSQL-17-Datenbank problemlos, weil Migrationen nur hinzufügen. Ein Quadlet-Gerät, das ein Update zurückrollt, läuft weiter.
- **Eine neue Migration, `0025_kiosk_pin`.** Sie fügt nur Spalten hinzu, jede mit einem Standardwert, 4.18.10 läuft also auf dem Schema, das sie hinterlässt.
- **Eine Sperre ist jetzt aktiv, bei jeder Installation.** Zehn falsche Passwörter oder PINs hintereinander sperren dieses eine Konto für 5 Minuten, und ein Administrator kann es entsperren. Ein Skript, das ein falsches Passwort öfter als zehnmal wiederholt, bekommt `429`. `HOTLOOP_AUTH_LOCKOUT_ATTEMPTS=0` schaltet sie ab.
- **Die Aktualisierung abschalten.** `database.postgresql.upgrade.enabled: false` entfernt die Init-Container, und ein Volume, das noch auf 16 ist, hindert die Datenbank dann am Start. Lassen Sie es an. Mit aktiver Option holt eine Neuinstallation das PostgreSQL-16-Image trotzdem einmal pro Node, weil das Image eines Init-Containers vor seiner Ausführung geholt wird.

### Quadlet und das Relay

Kopieren Sie die neuen `hotloop-db.container`, `hotloop-db-upgrade.container` und `hotloop-db-upgrade.sh` aus dem Verzeichnis Ihres Produkts in `deploy/quadlet/` in das Unit-Verzeichnis, führen Sie `systemctl daemon-reload` aus und starten Sie `hotloop-db.service` neu. Die Datenbank-Unit setzt die Aktualisierungs-Unit voraus, ein Gerät, das nur die neue Datenbank-Unit bekommen hat, startet also nicht auf 16er-Daten und sagt, warum. Das Relay hat keine Datenbank und nichts zu tun. Es erscheint als {{hotloop}}, weil jedes Produkt im Gleichschritt erscheint.

### API-Änderungen ab 4.18.10

- **Neue Routen:** `GET` und `PUT /api/notify/escalation`, `GET /manifest.webmanifest` und `GET /sw.js` (ohne Sitzung, weil ein Handy sie anfragt, bevor sich jemand angemeldet hat), `GET /api/integrations` mit `POST /api/integrations/{id}/probe` und `/setup`, `POST /api/auth/kiosk`, `POST /api/auth/activity`, `PUT` und `DELETE /api/users/{username}/pin` sowie `DELETE /api/users/{username}/lockout`.
- **Eine neue Berechtigung, `notify.escalation`,** nur für Administratoren. Die Rollen Betrachter und Bediener haben sie nicht bekommen.
- **Zwei neue Protokolle,** `snmp` und `bacnet`, in `GET /api/protocols`. Das Alarmprotokoll hat zwei neue Ereignistypen, `escalated` und `escalation-ended`, und ein Skript, das die alte Liste voraussetzt, wird ihnen begegnen.
- **Zeiten kommen in UTC zurück,** jede, die der Verlauf liefert. Ein Skript, das die Zeichenketten verglichen hat, sieht den Offset zu `Z` werden. Eines, das Zeitpunkte vergleicht, sieht nichts.

## Aktualisieren ab 4.17.0

Charts vor 4.18.10 werden nicht mehr veröffentlicht, der Aktualisierungspfad beginnt daher bei 4.18.10. Folgen Sie dem Abschnitt für 4.18.10.

## Aktualisieren ab 4.16.0

Charts vor 4.18.10 werden nicht mehr veröffentlicht, der Aktualisierungspfad beginnt daher bei 4.18.10. Folgen Sie dem Abschnitt für 4.18.10.

## Aktualisieren ab 4.3.1

Charts vor 4.18.10 werden nicht mehr veröffentlicht, der Aktualisierungspfad beginnt daher bei 4.18.10. Folgen Sie dem Abschnitt für 4.18.10.

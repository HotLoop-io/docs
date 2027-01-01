---
title: "Cascade mit Podman Quadlet"
description: "Cascade als systemd-Dienste mit Podman Quadlet betreiben, auf SQLite oder mit Postgres und eigenem Worker, mit Update-Fenster nach Ihrer Wahl."
---

Es gibt zwei Wege, Cascade zu betreiben. Beide brauchen Podman 5.0 oder neuer und eine Installation als root, damit sie beim Hochfahren starten, auch wenn niemand angemeldet ist. Beide folgen `ghcr.io/hotloop-io/hotloop-cascade:stable`, führen es schreibgeschützt und ohne Root-Rechte aus, mit allen Capabilities entzogen, und lassen systemd es neu starten. Updates und ihr Rollback stehen am Ende.

## Ein Rechner, SQLite

`hotloop-cascade.container` und `hotloop-cascade-data.volume`. Die Datenbank ist eine Datei im Volume, neben dem Schlüssel, der die gespeicherten Zugangsdaten verschlüsselt.

```sh
sudo cp hotloop-cascade.container hotloop-cascade-data.volume /etc/containers/systemd/
sudo install -D -m 600 /dev/null /etc/hotloop-cascade/cascade.env
sudo systemctl daemon-reload
sudo systemctl start hotloop-cascade
```

Öffnen Sie `http://this-box:8080`. Wer es als Erstes öffnet, legt das erste Konto an. Tun Sie das also, bevor Sie die Adresse weitergeben.

## PostgreSQL, ein Server und Worker

`postgres/`. Die Datenbank, der Server und, wenn Sie wollen, weitere Worker. Postgres ist die Warteschlange, also holen sich die Worker ihre Arbeit aus derselben Quelle. Die Datenbank liegt in einem eigenen Netzwerk und veröffentlicht keinen Port.

Zuerst drei Secrets, die nur einmal angelegt werden. Die Befehle stehen oben in `postgres/hotloop-cascade.container`. Der Schlüssel ist am wichtigsten, denn sein Verlust macht jede gespeicherte Zugangsdaten unlesbar. Bewahren Sie eine Kopie an einem Ort auf, der nicht dieser Rechner ist.

```sh
cd postgres
sudo cp hotloop-cascade.network hotloop-cascade-db.container hotloop-cascade-db.volume \
  hotloop-cascade-data.volume hotloop-cascade.container /etc/containers/systemd/
sudo install -D -m 600 /dev/null /etc/hotloop-cascade/cascade.env
sudo systemctl daemon-reload
sudo systemctl start hotloop-cascade
```

Weitere Worker: `hotloop-cascade-worker.container`. Worker teilen sich das Datenvolume, also müssen sie auf demselben Rechner laufen. Über einen Rechner hinaus nehmen Sie das Helm-Chart.

## Einstellungen

`/etc/hotloop-cascade/cascade.env`, ein `NAME=value` pro Zeile. Sie muss existieren, auch wenn sie leer ist, und die `install`-Zeile legt sie an. Die, die Sie wollen werden:

| Einstellung | Was sie bewirkt |
|---|---|
| `HOTLOOP_CASCADE_PUBLIC_URL` | Die Adresse, unter der Cascade erreichbar ist. Daraus werden die Links für Webhooks und OAuth-Callbacks gebaut. Solange Sie sie nicht setzen, ist sie `http://localhost:8080`, was nur vom Rechner selbst aus funktioniert. |
| `HOTLOOP_CASCADE_METRICS_TOKEN` | Verlangt `Authorization: Bearer` auf `/metrics`. |
| `HOTLOOP_CASCADE_FILES_DIR` | Schaltet die Dateischritte in diesem Verzeichnis ein. Binden Sie es auch in den Container ein. |

Die Units setzen nur das Datenverzeichnis, die Ports und den Schlüssel. Ein in einer Unit gesetzter Wert schlägt einen aus der env-Datei, lassen Sie diese also in Ruhe. Nach einer Änderung: `sudo systemctl restart hotloop-cascade`.

## Prüfen

```sh
sudo podman healthcheck run hotloop-cascade
curl -s http://127.0.0.1:8081/readyz
sudo podman exec hotloop-cascade /usr/local/bin/hotloop-cascade workflows import - < workflow.yaml
```

Health und Metriken liegen auf Port 8081, der nur auf dem Loopback veröffentlicht ist. Belegt schon etwas anderes 8080 oder 8081, ändern Sie die linke Seite der `PublishPort=`-Zeilen.

## Aktualisieren

Die App-Units folgen `:stable` und tragen `AutoUpdate=registry`. Schalten Sie den Timer von Podman einmal pro Rechner ein:

```sh
sudo systemctl enable --now podman-auto-update.timer
```

Wenn er auslöst, zieht Podman `:stable`, und wenn sich der Digest geändert hat, startet es die Unit mit dem neuen Image neu. Die Unit gilt erst als gestartet, wenn der Container seine Gesundheitsprüfung besteht (`Notify=healthy`). Die Prüfung ist die Binärdatei, die ihr eigenes `/readyz` abfragt, als JSON-Array, weil das Image keine Shell hat. Erreicht das neue Image das nie, stellt Podman das vorherige wieder unter `:stable` und startet es. Die Wartezeit beträgt bis zu 15 Minuten, weil ein neues Image auf dem Weg nach oben die Datenbank migriert.

Um Updates zurückzuhalten, bis Sie es sagen, lassen Sie den Timer aus und führen `sudo podman auto-update` aus, wenn Sie bereit sind. Damit sie nur in einem Zeitfenster stattfinden, installieren Sie `update-window.conf` (die Kopfzeilen erklären, wie).

Zwei Dinge, die ein Rollback nicht rückgängig machen kann. Migrationen laufen nur vorwärts, machen Sie also ein Backup, bevor Sie Updates einschalten. Ein Release, das eine Tabelle so ändert, dass das alte sie nicht lesen kann, sagt das in seinen Release Notes. Und die Datenbank: Ihr Image ist auf einen exakten Tag festgelegt und trägt kein Update-Label, ein Datenbank-Upgrade ist also immer ein Schritt, den Sie selbst tun. Ein neues Server-Image, das nicht starten kann, wird rückgängig gemacht, indem das alte Image zurückgesetzt wird. Ein neues Datenbank-Image kann starten, das Datenverzeichnis ändern und sich erst dann als Fehler herausstellen. Innerhalb von PostgreSQL 18 ist das eine Änderung am Tag, nach den Release Notes und einem Backup.

In der PostgreSQL-Variante sind der Server und jeder Worker getrennte Units. Ein Update, das nicht starten kann, setzt diese eine Unit zurück und nicht die daneben.

## Was getestet wurde

Die Units liefen wirklich, auf Podman 6.1.3, rootless unter systemd. Eine lokale Registry stand für ghcr.io, und die ausgelieferten Units waren unverändert bis auf die Host-Ports. Standalone und PostgreSQL liefen beide mit drei Prüfungen. Ein erster Start wartete auf einen gesunden Container. Ein Update auf einen neuen Digest kam gesund mit intakten Daten zurück und, in der PostgreSQL-Variante, mit unberührtem Datenbank-Container. Ein Update auf ein Image, das beim Start beendet, wurde von `podman auto-update` als `rolled back` gemeldet, wobei der vorherige Digest wieder gesund lief und der frühere Workflow weiterlief. Als Root-Installation auf Podman 4.9.3 starteten und restarteten die früheren Units unter systemd. Der Update-Pfad wurde dort nicht ausgeführt, und `Notify=healthy` wird von Quadlet 4.9 nicht beachtet, weshalb die Units auch `--sdnotify=healthy` tragen.

Danach liefen beide Varianten noch einmal als Root-Installation, so wie die Units es vorsehen, auf Podman 5.8.7 unter systemd in einem privilegierten Wegwerf-Container. Dieselbe lokale Registry diente als Spiegel von ghcr.io, und die Units wurden nicht bearbeitet. Eigenständig: Der Start wartete auf einen gesunden Container, und ein beendeter Container kam gesund zurück. Ein Update auf ein gutes Image kam gesund auf dem neuen Digest hoch, und ein Update auf ein Image, das beim Start beendet, wurde als `rolled back` gemeldet, mit dem guten wieder im Lauf. Nach jedem lief ein Workflow. PostgreSQL, mit dem Server und einem zusätzlichen Worker: `systemctl start` auf dem Server hielt, bis die Datenbank und dann der Server gesund waren, und ein beendeter Server kam zurück. Ein Update auf ein gutes Image bewegte den Server und den Worker und ließ den Datenbank-Container in Ruhe. Ein Update auf ein Image, das beim Start beendet, kam als `rolled back` zurück, beide wieder auf dem guten Image und die Datenbank weiter unberührt. Ein Workflow lief davor, dazwischen und danach. Beim Lesen dieser Ausgabe ist zu wissen, dass Server und Worker ein Image teilen. Als der erste zurückrollte, zeigte der andere stattdessen `true`, mit einem Neustart, und landete trotzdem auf dem guten Image. Welcher zuerst zurückrollt, änderte sich von Lauf zu Lauf.

Auf Bare Metal ausgeführt (2026-11-17), auf einem echten günstigen ARM-Board und mit einem Quadlet-Auto-Update gegen ghcr.io selbst.

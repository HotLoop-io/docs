---
title: "Flow: verdrahten, prüfen wie Code"
description: "Eine visuelle Flow-Engine für die Fertigung in einem Go-Binary, mit Obergrenze je Warteschlange, prüfbaren Deployments und Ihren Node-RED-Flows 1:1."
---

**Verdrahten Sie die Anlage. Prüfen Sie sie wie Code.**

Ihre Flow-Engine sollte nie der Grund sein, warum eine Linie verstummt. HotLoop Flow ist eine visuelle Flow-Engine, geschrieben in Go. Sie verdrahten Sensoren, Broker, SPS und Datenbanken auf einer Zeichenfläche, und Flow führt diese Verbindungen in einer einzigen statischen Binärdatei aus. Die Binärdatei passt auf eine günstige Box. Ihr Scheduler bleibt in Bewegung, wenn ein Sensor schneller spricht als das, was ihn liest.

## Node-RED-Alternativen und LabVIEW-Alternativen

### Eine Node-RED-Alternative, die Sie in Produktion bringen können

Der Wildwuchs bei Node-RED kostet Sie Geld. HotLoop holt dieselben Verbindungen in ein System, das Ihnen gehört, mit 19 nativen Treibern und HotLoop Glass für die Bildschirme. [HotLoop kostenlos testen](https://hotloop.io/docs/flow/install/).

### Node-RED-HMI, das Sie in Produktion bringen können

Sie haben die Flows gebaut. Jetzt brauchen Sie ein Node-RED-HMI, das in der Produktion hält. HotLoop Glass ist dieses HMI. [HotLoop kostenlos testen](https://hotloop.io/docs/flow/install/).

### Dieselbe Aufgabe, in einer Anlage, die Ihnen gehört

Sie wollen die Aufgabe von LabVIEW in der Fertigung. HotLoop ist mit LabVIEW kompatibel und erledigt dieselbe Aufgabe: die Maschine anbinden, den Verlauf speichern und einen Bildschirm in den Browser bringen. [HotLoop kostenlos testen](https://hotloop.io/docs/flow/install/).

Die [Node-RED-Alternativen](https://hotloop.io/node-red-alternative/) behalten Ihre `flows.json`, und die [LabVIEW-Alternativen](https://hotloop.io/labview-alternative/) starten mit Ihren VIs in FlowLab. Beide lesen die Anlage, die Sie schon betreiben.

Das bringt Ihnen in einer schlechten Nacht:

- **Jede Warteschlange hat eine Obergrenze, und Flow zählt jede Nachricht, die nicht hineinpasst.** Ein schneller Sensor vor einem langsamen Historian staut sich, blockiert oder verwirft nach der Richtlinie, die Sie gewählt haben. Warteschlangenlänge, Höchststand und Verwurfszahl jedes Nodes erscheinen in einem Diagramm, sodass Sie es kommen sehen.
- **Fällt der Historian eine Stunde aus, warten Ihre Messwerte auf der Platte.** Markieren Sie eine Verbindung als dauerhaft, und wenn der Node dahinter keine Nachrichten mehr annimmt, gehen sie der Reihe nach auf die Platte. Sie sind nach einem `kill -9` noch da. Solange der Node gesund ist, wird nichts geschrieben. [Store-and-Forward](/de/flow/store-and-forward/) wurde gegen ein echtes InfluxDB bewiesen, das zehn Minuten angehalten war.
- **Jeder Node läuft für sich.** Eine Goroutine pro Node, sodass ein Function-Node, der an einer großen Nutzlast kaut, Sie einen Kern kostet. Der Editor und jeder andere Flow auf der Box laufen weiter.
- **Die Flow-Datei liest sich wie Code, den Sie prüfen können.** Sie wird Byte für Byte geladen und gespeichert, sodass die Änderung einer Eigenschaft ein Diff von einer Zeile ist. Jedes Speichern ist atomar, mit drei Backups dahinter. Jedes Deployment ist [ein Eintrag](/de/flow/deploys/): wer, wann, warum und die genauen Bytes. Je zwei davon lassen sich [Node für Node vergleichen](/de/flow/deploys/#der-diff-liest-sich-wie-ein-review), in der API, auf der Kommandozeile und in `git diff`. Jedes lässt sich [zurückrollen](/de/flow/deploys/#zurücksetzen), Zugangsdaten eingeschlossen.
- **Er startet gesperrt.** Flow startet nur mit konfigurierter Authentifizierung, sodass ein offener Editor nie der Standard ist. Der `exec`-Node wird ausgeschaltet ausgeliefert, während die Datei-Nodes ins Datenverzeichnis eingesperrt sind. Zugangsdaten sind AES-256-GCM unter einem Argon2id-Schlüssel.

Ihre bestehenden Node-RED-Flows laden unverändert, sodass der [Flow-Import](/de/flow/migrating-from-node-red/) ihnen dieselben Obergrenzen, prüfbaren Deployments und den gesperrten Start gibt. Verdrahten Sie die Anlage, prüfen Sie sie wie Code und halten Sie sie am Laufen, auch bei einem Historian-Ausfall oder einer Sensorflut.

Die aktuelle Version ist `2.23.2`. Das Image ist `ghcr.io/hotloop-io/hotloop-flow:2.23.2` für amd64 und arm64, das Helm-Repository ist `https://hotloop.io/hotloop-flow/`, und [Flow bereitstellen](/de/flow/deploying/) behandelt Kubernetes, Podman und Quadlet. Es hat 117 Node-Typen für Nachrichten und 39 für FlowLab-Diagramme. Die private Nutzung ist kostenlos, ebenso die durch Schulen, gemeinnützige Organisationen und Behörden. Die Nutzung über EmberNET, die Premier-Bereitstellungsplattform von HotLoop, ist uneingeschränkt, einschließlich geschäftlicher Nutzung, unter dem HotLoop Source License Agreement.

## Die Zahlen

Jede Zahl unten ist eine absolute Messung, die Sie auf Ihrer eigenen Hardware wiederholen können. Jeweils drei Läufe, und gedruckt wird die Spanne.

| Messwert | Ergebnis |
|---|---|
| Binary, linux/amd64, statisch | **41.7 MB** |
| Image, amd64 | **45.64 MB** |
| Vom Start bis zur ersten beantworteten Anfrage | **0.05 s** |
| RSS, im Leerlauf | **16.4 bis 16.7 MiB** |
| RSS, Spitze unter der HTTP-Last unten | **26.4 bis 28.5 MiB** |
| HTTP, Flow mit fünf Knoten, 8 Verbindungen | **13.0k bis 15.3k req/s** |
| HTTP-Latenz p50 / p99 | **0.39 bis 0.41 ms / 1.78 bis 4.03 ms** |
| Engine, Kette aus fünf Knoten, ohne E/A | **2.20 bis 3.11 µs pro Nachricht**, 3.9 KB zugewiesen |

Die HTTP-Zeile läuft durch den gesamten HTTP-Stack, weil genau das ein Client Ihres Flows sieht. Unter Sättigung bildet jede Laufzeitumgebung eine Warteschlange, und die Warteschlange bestimmt das Ende der Verteilung, deshalb schwankt p99 zwischen den Läufen stärker als p50.

### Ergebnisse auf einem günstigen ARM64-Board

Derselbe Flow und dieselben Befehle liefen am 2026-10-22 auf einem günstigen ARM-Board (8 GB, vier Cortex-A76-Kerne) mit auf 2.0 GHz begrenztem Takt. Es führte das veröffentlichte arm64-Image `2.2.0` als Pod aus, allein auf dem Knoten, abgesehen von den Cluster-Diensten. Jedes Ergebnis besteht aus drei Läufen, mit gedruckter Spanne.

| Messwert | Ergebnis |
|---|---|
| Vom Start bis zur ersten beantworteten Anfrage | **0.10 bis 0.46 s** |
| RSS, im Leerlauf | **88.0 bis 88.3 MiB** |
| RSS, Spitze unter der HTTP-Last | **40.3 bis 40.5 MiB** |
| HTTP, Flow mit fünf Knoten, 8 Verbindungen, 30 s | **13.2k bis 13.4k req/s** |
| HTTP-Latenz p50 / p99 | **0.48 ms / 2.72 bis 2.78 ms** |
| Engine, Kette aus fünf Knoten, ohne E/A | **7.74 bis 8.15 µs pro Nachricht**, 4.0 KB zugewiesen |
| HTTP, derselbe Befehl 600 s lang gehalten | **11.4k req/s**, p50 0.58 ms, p99 3.00 ms |

Bei 600 Sekunden Volllast lieferte das Board weiterhin 11.4k Anfragen pro Sekunde. Es erreichte sein weiches Temperaturlimit in unter einer Minute und drosselte nach etwa zwei Minuten. Für den Rest der Zeit lief es bei 83 bis 86 C mit einem Takt von 1.5 bis 1.7 GHz. Die [Benchmark-Seite](/de/flow/benchmarks/#ergebnisse-auf-einem-günstigen-arm64-board) zeigt den Lauf auf dem Board vollständig.

Die [Benchmark-Seite](/de/flow/benchmarks/) hat die Methode und die gemessenen Grenzen.

Setzen Sie es in einem Werk ein? [HotLoop im Unternehmen nutzen](/de/business/) behandelt die Lizenz und wie Sie uns erreichen.

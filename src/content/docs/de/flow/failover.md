---
title: "Warmer Standby mit Lease"
description: "Zwei Flow-Installationen teilen sich eine Aufgabe: ein Lease in PostgreSQL und eine Sperre bei jedem Schreiben auf Anlagen, damit nur eine schreibt."
---

Zwei Flow-Installationen können sich die Arbeit von einer teilen. Eine davon ist der Schreiber: Nur sie sendet etwas an Anlagen. Die andere ist der Standby. Sie führt dieselben Flows aus, liest, abonniert und hält ihren Kontext warm, hält aber jedes Schreiben auf Anlagen zurück, bis sie den Platz des Schreibers einnimmt. Fällt der Schreiber aus, hängt er oder verliert er seine Verbindung, übernimmt der Standby in etwa einer Lease-Dauer. Wer vorher schrieb, schreibt erst wieder, wenn er das Lease zurückgewonnen hat.

Das ist für den Fall gedacht, dass ein Neustart nicht schnell genug ist und ein zweiter Schreiber schlimmer ist als eine kurze Wartezeit. Reicht ein Neustart aus, ist eine einzelne Installation mit einer Kubernetes-Neuplanung einfacher und genau das, was das Chart standardmäßig macht.

## So funktioniert es

Das Lease ist eine Zeile in einem PostgreSQL, das beide Installationen erreichen können. Der Schreiber erneuert es alle paar Sekunden. Der Standby versucht es im selben Takt zu bekommen und erhält es erst, nachdem es abgelaufen ist. Jedes Mal, wenn der Inhaber wechselt, steigt die Fencing-Nummer in der Zeile, und Flow meldet sie.

Jedes Schreiben auf Anlagen stellt kurz vor dem Senden dieselbe Frage: Halte ich das Lease, und ist davon mehr übrig, als ein Schreiben braucht? Wenn nicht, wird das Schreiben mit einem gezählten Fehler abgewiesen, der den Catch-Knoten des Flows erreicht. Es wird nichts gesendet, nicht einmal eine Verbindung aufgebaut. Diese Prüfung im Moment jedes Schreibens verhindert, dass zwei Installationen gleichzeitig schreiben:

- Der Inhaber zählt sein Lease ab dem Moment, in dem er es angefordert hat, nicht ab dem Moment, in dem die Antwort zurückkam, und hält sich so nie für länger berechtigt als die Datenbank.
- Der Inhaber hört auf zu schreiben, wenn sein Lease kürzer ist, als ein Schreiben braucht (`writeMargin`), und zwar bevor das Lease abläuft. Der Standby kann das Lease erst übernehmen, nachdem es abgelaufen ist. Dazwischen liegt also eine Lücke, keine Überschneidung.
- Ein Inhaber, der eingefroren und wieder aufgetaut oder getrennt und wieder verbunden wird, findet sein Lease verloren vor und weist seine Schreibvorgänge ab. Danach fordert er das Lease an wie jeder andere.
- Die Uhr der Datenbank entscheidet, wann das Lease endet, sodass zwei Rechner mit abweichenden Uhren sich trotzdem einig sind, wer es hält.

Die Schreibvorgänge, die diese Frage stellen, sind die, die Anlagen steuern können: `modbus write`, `s7 write`, `opcua write` und `ethernetip write`, direkt oder über HotLoops Safe writes, sowie die Knoten `hotloop script` und `hotloop recipe`. In einem FlowLab-Diagramm sind das der serielle Schreibvorgang, ein Instrumentenbefehl, der schreibt (zusätzlich zum eigenen Schreibschalter des Instruments), und das HotLoop-Schreiben. Eine Nachricht an einen MQTT-Broker, eine Datenbank oder eine Benachrichtigung unterliegt keinem Fencing. Sie ist kein Befehl an eine Anlage, und ihre Wiederholung ist harmlos, während ein wiederholter Sollwert eine Rolle spielen kann. Ein Flow-Test ersetzt die Außenwelt und wird nie zurückgehalten.

## Was es kostet und was es Ihnen nicht gibt

- **Die Übernahmezeit** entspricht etwa der Lease-Dauer. Mit den Standardwerten (15 Sekunden Lease, alle 5 Sekunden erneuert, 5 Sekunden Marge) übernahm ein Standby 14,7 Sekunden, nachdem der Schreiber beendet wurde. Bei 6 Sekunden Lease waren es 5,7 Sekunden. Ein Schreiber, der sauber stoppt, gibt das Lease ab, und der Standby übernahm in 0,35 Sekunden.
- **Ein Schreiben, das länger als `writeMargin` dauert,** kann das Lease überleben. Halten Sie die Protokoll-Timeouts der schreibenden Knoten darunter. Ein Schreiben, das schon unterwegs ist, wenn ein Prozess eingefroren wird, hat seine Prüfung schon bestanden und kann trotzdem noch ankommen.
- **Mindestens einmal.** Eine SPS, die ein Schreiben angenommen hat, dessen Quittung verloren ging, sieht, wie der neue Schreiber es erneut sendet. Für einen Sollwert ist das unbedenklich, für einen Impuls oder ein Inkrement nicht. Schreiben Sie also Sollwerte, keine Deltas.
- **Warteschlangen bleiben lokal.** Dauerhafte Leitungen und Kontext liegen auf dem eigenen Datenträger jeder Installation. Was bei einem ausgefallenen Schreiber in der Warteschlange stand, ist nicht beim Standby.
- **Die Datenbank ist eine Abhängigkeit.** Ein Schreiber, der sie nicht erreicht, kann nicht erneuern und hört deshalb auf zu schreiben, wenn sein Lease knapp wird. Legen Sie das Lease auf eine Datenbank, die mindestens so verfügbar ist wie die Anlage, die sie schützt.

## Einrichtung

Installieren Sie Flow zweimal, als zwei Helm-Releases oder zwei Quadlet-Units, jeweils mit eigenem Volume. Richten Sie beide auf dasselbe Lease aus. Geben Sie der zweiten dieselbe Flow-Datei wie der ersten und halten Sie sie dort per Push an die Stationen ([Senden an die Stationen eines Tenants](/de/flow/stations/)). Flow kopiert keine Flows zwischen den beiden.

| Einstellung | Umgebung | Was es ist |
|---|---|---|
| `failover.urlFile` | `HOTLOOP_FLOW_FAILOVER_URL_FILE` | Eine Datei mit der PostgreSQL-URL der Lease-Datenbank. Wird sie gesetzt, ist Failover eingeschaltet. |
| `failover.name` | `HOTLOOP_FLOW_FAILOVER_NAME` | Das Lease. Auf beiden dasselbe. Standard `flow`. |
| `failover.holder` | `HOTLOOP_FLOW_FAILOVER_HOLDER` | Der eigene Name dieser Installation. Er muss sich zwischen den beiden unterscheiden und ist standardmäßig der Hostname. |
| `failover.ttl` | `HOTLOOP_FLOW_FAILOVER_TTL` | Wie lange eine Vergabe gilt, und damit etwa die Übernahmezeit. Standard `15s`. |
| `failover.renewEvery` | `HOTLOOP_FLOW_FAILOVER_RENEW_EVERY` | Wie oft der Inhaber erneut fragt. Standard ein Drittel der ttl. |
| `failover.writeMargin` | `HOTLOOP_FLOW_FAILOVER_WRITE_MARGIN` | Wie viel Lease ein Schreiben noch übrig haben muss. Standard `5s`. |

Flow startet nicht, wenn die Einstellungen den Inhaber zwischen zwei Erneuerungen unter seine Marge fallen ließen, etwa bei einer Marge, die so lang ist wie die ttl.

Im Chart heißen sie `failover.urlSecret`, `failover.name`, `failover.ttl`, `failover.renewEvery` und `failover.writeMargin`. Die erste ist ein Secret, dessen Schlüssel die URL enthält, als Datei eingehängt und nie in die ConfigMap gelegt. Mit Quadlet sind es die Umgebungsvariablen oben, und die URL ist ein Podman-Secret, als Datei eingehängt:

```ini
Environment=HOTLOOP_FLOW_FAILOVER_URL_FILE=/run/secrets/flow-lease-url
Environment=HOTLOOP_FLOW_FAILOVER_NAME=line3
Secret=hotloop-flow-lease-url,type=mount,target=flow-lease-url
```

## Es sehen

- `GET /failover` (und das MCP-Tool `get_failover`) sagt, ob diese Installation `active`, `standby` oder `lost` ist. Es nennt auch, wer das Lease hält, die Fencing-Nummer, die er hält, und wie viele Schreibvorgänge zurückgehalten wurden, aufgeschlüsselt nach dem, was geschrieben hat. Es braucht `status.read` und ist nur da, wenn Failover eingerichtet ist.
- Der Editor zeigt ein Banner auf einem Standby und auf einem Inhaber, der sein Lease verloren hat.
- Der Metrik-Endpunkt hat `hotloop_flow_failover_active`, `hotloop_flow_failover_epoch`, `hotloop_flow_failover_takeovers_total` und `hotloop_flow_failover_refused_total{op}`.
- Beide Installationen protokollieren, wann sie das Lease übernehmen und wann es ihnen genommen wird.

## Wogegen es gelaufen ist

Der Nachweis lief auf zwei echten Flow-Prozessen gegen ein echtes PostgreSQL und einen Modbus-TCP-Server, der jedes Schreiben protokolliert, wobei jede Installation alle 200 ms einen Wert mit Tag schrieb. Als der Schreiber mitten im Strom beendet wurde, übernahm der Standby nach einem Lease, und kein Schreiben des Standbys kam vor dem letzten Schreiben des Schreibers oder nach ihm (0 und 0). Wurde der Schreiber länger als das Lease eingefroren und wieder aufgetaut, schrieb er nicht mehr. Wurde der Schreiber sauber gestoppt, übernahm der Standby in 0,35 Sekunden. Ein Test für jeden Schreibpfad oben zeigt, dass das Schreiben eines Standbys oder eines veralteten Inhabers abgewiesen wird, bevor etwas gesendet wird. Er zeigt auch, dass dasselbe Schreiben gesendet wird, wenn die Sperre offen ist.


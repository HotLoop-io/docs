---
title: "Leistungs-Benchmarks"
description: "Gemessene Startzeit, Speicher, Durchsatz und Latenz von Flow auf Desktop und günstiger Box, was die Zahlen nicht sind und wie Sie den Test wiederholen."
---

Jede Zahl hier ist absolut, denn eine Gegenüberstellung verschiebt sich jedes Mal, wenn sich die Box ändert.

Flow beantwortet etwa 15,000 Anfragen pro Sekunde auf einem Desktop und etwa 13,000 pro Sekunde auf einem günstigen ARM-Board. Das gelingt mit weniger als 30 MiB Speicher auf dem Desktop und 42 MiB auf dem Board, und genau das ist der Sinn einer Flow-Engine, die klein genug für die Box in der Anlage ist.

## Der Flow

Fünf Knoten: ein HTTP-Endpunkt, drei Eigenschaftsänderungen, eine Antwort. Das ist die Form eines kleinen echten Flows, und darum sollte es in einem Benchmark einer Flow-Engine gehen. Der Lastgenerator arbeitet im geschlossenen Regelkreis. Jeder Client sendet die nächste Anfrage, wenn die letzte zurück ist, und misst so, was die Gegenseite aufnehmen kann, ohne je die irreführende Latenz zu erzeugen, die ein offener Generator meldet, wenn das Ziel zurückfällt.

## Selbst ausführen

`hotloop-flow bench` steckt in der Binärdatei. `-launch` startet die Binärdatei und misst, wie lange es dauert, bis der Flow antwortet (Kaltstart). Es liest den residenten Speicher des Prozesses zwei Sekunden später (Leerlauf), tastet ihn dann unter Last ab und behält die Spitze. `-target` ohne `-launch` fährt eine bereits laufende Instanz an, einen Container oder einen Pod, über HTTP. Es misst Durchsatz und Latenz.

```bash
hotloop-flow bench -mode http -launch ./hotloop-flow -target http://127.0.0.1:18897 -path /bench -duration 30s -warmup 5s -connections 8
hotloop-flow bench -mode engine -chain 5 -messages 200000
```

## Ergebnisse

Gemessen auf einem x86-Desktop (24 CPUs) mit dem nativen statischen Binary, je drei Läufe.

| <span class="sr-only">Details</span> | Lauf 1 | Lauf 2 | Lauf 3 |
|---|---|---|---|
| Kaltstart | 0.05 s | 0.05 s | 0.05 s |
| RSS, Leerlauf | 16.7 MiB | 16.7 MiB | 16.4 MiB |
| RSS, Spitze unter Last | 26.4 MiB | 26.4 MiB | 28.5 MiB |
| HTTP-Durchsatz | 15.0k req/s | 15.3k req/s | 13.0k req/s |
| HTTP-Latenz p50 / p95 / p99 | 0.39 / 1.22 / 1.82 ms | 0.39 / 1.20 / 1.78 ms | 0.41 / 1.49 / 4.03 ms |
| Engine, pro Nachricht | 2.61 µs | 3.11 µs | 2.20 µs |
| Engine, zugewiesener Speicher pro Nachricht | 3,868 bytes | 3,869 bytes | 3,868 bytes |

## Ergebnisse auf einem günstigen ARM64-Board

Gemessen auf einem günstigen ARM-Board mit 8 GB und auf 2.0 GHz begrenztem Takt, als Pod auf k3s, allein auf dem Knoten. Derselbe Flow, drei Läufe, jeweils in einem frischen Pod.

| <span class="sr-only">Details</span> | Lauf 1 | Lauf 2 | Lauf 3 |
|---|---|---|---|
| Kaltstart | 0.46 s | 0.15 s | 0.10 s |
| RSS, Spitze unter Last | 40.3 MiB | 40.5 MiB | 40.3 MiB |
| HTTP-Durchsatz | 13.2k req/s | 13.4k req/s | 13.3k req/s |
| HTTP-Latenz p50 / p95 / p99 | 0.48 / 1.45 / 2.78 ms | 0.48 / 1.42 / 2.72 ms | 0.48 / 1.44 / 2.74 ms |
| Engine, pro Nachricht | 8.15 µs | 7.74 µs | 7.89 µs |

Bei 600 Sekunden Volllast pendelt sich derselbe Befehl auf demselben Board bei 11.4k req/s ein, mit p50 bei 0.58 ms und p99 bei 3.00 ms. Das Board läuft mit einem blanken Kühlkörper ohne aktive Kühlung und drosselt unter so viel Last, also ist das die Zahl, mit der man für eine dauerhaft ausgelastete Box plant.

### Was diese Zahlen messen

**Der HTTP-Durchsatz schließt den HTTP-Stack ein.** Das erlebt ein Client Ihres Flows, und die Engine-Zeilen messen den Scheduler ganz ohne I/O im Pfad.

**Eine Flow-Form, eine Payload-Größe, eine Parallelität.** Ein Flow mit echter I/O, einem MQTT-Publish oder einem Datenbankschreibvorgang, wird von der I/O dominiert. Diese Zahlen sind der eigene Overhead der Laufzeit bei einer Last.

**Der Schwanz bewegt sich mehr als der Median.** Unter Sättigung staut sich alles, und das Warten bestimmt p99. Der Median ist dort, wo sich die Kosten der Anfragebearbeitung zeigen.

**Das ist der Benchmark-Flow.** Der Speicher hinter einer dauerhaften Verbindung und SD-Karten-Schreibvorgänge werden auf der Seite zum dauerhaften Zustand gemessen.

## Speicher

RSS ist der resident gehaltene Speicher des Prozesses selbst, aus `/proc` gelesen. `podman stats` meldet, was der Kernel dem Container anrechnet, und das kann weit unter dem liegen, was der Prozess tatsächlich hält.
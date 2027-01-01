---
title: "Queue-Obergrenzen gegen OOM-Kills"
description: "Setzen Sie jeder Warteschlange eine Obergrenze, wählen Sie, was dort geschieht, und sehen Sie jede nicht passende Nachricht im Diagramm vor einem OOM-Kill."
---

Der typische Ausfall einer Flow-Engine auf einer Edge-Box ist ein Pod, der sich aufbläht, bis Kubernetes ihn beendet. Das Log, das er hinterlässt, erklärt demjenigen mit dem Bereitschaftstelefon in der Hand nichts. Deshalb setzt Flow an jeder Stelle, an der sich eine Nachricht oder ein Byte stauen kann, eine Obergrenze. Warteschlangenlänge, Höchststand, blockierte Sendungen und Verwürfe jedes Nodes sind Metriken, die Sie grafisch darstellen und auf die Sie alarmieren können. Flow setzt außerdem sein Go-Speicherlimit auf 85 Prozent des Container-Limits, sodass der Garbage Collector härter arbeitet, je näher der Heap kommt. Jede Obergrenze ist eine geschriebene, dokumentierte Entscheidung in [Node-RED-Kompatibilität](/de/flow/compatibility/), sodass keine Grenze je eine Überraschung ist.

| Was sich aufstauen kann | Was es stoppt |
|---|---|
| Der Eingang eines Knotens | Eine Obergrenze (standardmäßig 1024) und eine von vier Überlaufrichtlinien |
| Verzögerungs- und Ratenbegrenzungswarteschlangen | Eine Obergrenze; darüber wird an einen Catch-Knoten abgewiesen |
| Trigger-Timer | Eine Obergrenze |
| Ausgabe von `exec` | Pro Stream begrenzt; Abschneiden löst einen Fehler aus |
| `exec`-Prozesse | Ein Nebenläufigkeitslimit; darüber wird abgewiesen |
| Dateilesevorgänge | Begrenzt, mit zeilenweisem und blockweisem Modus |
| HTTP-Anfragekörper | Begrenzt |
| Warten auf eine HTTP-Antwort | Ein 504 nach einem Timeout |
| TCP-Verbindungen und Frames | Beschränkt |
| WebSocket-Sendewarteschlangen | Beschränkt; ein langsamer Client wird getrennt |

Sie legen die Überlaufrichtlinie global fest und überschreiben sie pro Node:

| Richtlinie | Was passiert |
|---|---|
| `block` | Der Sender wartet auf Platz, bis zu `blockTimeout`. Der Gegendruck wandert stromaufwärts, was fast immer die richtige Antwort ist. |
| `drop-newest` | Die eintreffende Nachricht wird verworfen. Gezählt und gemeldet. |
| `drop-oldest` | Der Kopf der Warteschlange fliegt raus, um Platz zu schaffen. Gezählt und gemeldet. Für "nur der letzte Messwert zählt". |
| `error` | Das Senden wird abgelehnt und an einen Catch-Knoten gemeldet, damit der Flow entscheidet. |

Jeder Verwurf wird gezählt, als Ereignis an den Editor gesendet und als Metrik exportiert, auf die Sie alarmieren können. Schlägt ein Limit zu, erfahren Sie es aus einem Diagramm und nicht von einem Bediener.

## Ein ausgelasteter Node bremst den Rest des Flows nie

Jede Node-Instanz hat ihre eigene Goroutine und ihren eigenen Eingangspuffer. Nachrichten bleiben innerhalb eines Nodes in Reihenfolge und laufen zwischen Nodes parallel. Ein Function-Node, der echte Arbeit leistet, belegt einen Kern, sodass Editor, API, Websocket und jeder andere Flow weiterlaufen.

## Zwei Zweige können nie die Nachricht des anderen beschädigen

Verzweigt sich eine Verbindung, erhält jeder Node am anderen Ende seine eigene Kopie der Nachricht. Zwei Zweige, die sich für die Besitzer halten, können sich nicht gegenseitig beschädigen. Die Reihenfolge, in der Sie die Zweige verdrahtet haben, ändert nie das Verhalten eines Geschwisterzweigs, sodass hier keine reihenfolgeabhängigen Fehler entstehen können.

Das Kopieren einer kleinen Nachricht (ein Messwert und ein Topic) dauert 411 bis 453 ns und braucht 680 Byte. Eine Kette aus fünf Nodes bewegt eine Nachricht alle 1.14 bis 1.40 µs, Kopien eingeschlossen. Kopieren fällt bei einer großen binären Nutzlast ins Gewicht. Ein 1-MiB-Puffer kostet 128 bis 156 µs und pro Empfänger ein weiteres Megabyte auf dem Heap. Große binäre Nutzlasten reisen deshalb als `ImmutableBytes`, die den Puffer teilen, statt ihn zu kopieren. Dieselbe 1-MiB-Nachricht kostet **250 bis 279 ns und 360 Byte.** Die Datei- und HTTP-Nodes liefern binäre Nutzlasten bereits so aus, sodass Sie es ohne Zutun erhalten.

## Zähler bleiben unter Last korrekt und überstehen einen Neustart

Flow- und Global-Kontext haben `get` und `set`, und außerdem `CompareAndSwap`, `Increment` und `Update`. Zwei Zweige, die auf einem Zähler lesen, ändern und schreiben, konkurrieren miteinander und verlieren Aktualisierungen. Mit `Increment` gibt es nichts, worum sie konkurrieren könnten.

Der Kontext übersteht auch einen Neustart. Flow-, Global- und Node-Kontext liegen in einer SQLite-Datei auf dem Volume. Jeder Bereich wird bei der ersten Nutzung geladen und schreibt verzögert. Ein Zähler oder ein Latch in einem Flow steht dort, wo Sie ihn verlassen haben, wenn der Pod zurückkommt. Die atomaren Operationen sind derselbe Code wie zuvor. Änderungen werden zu einem Schreibvorgang alle dreißig Sekunden gebündelt. Ein Wert, der auf das gesetzt wird, was er schon war, schreibt nichts, sodass eine SD-Karte nur echte Änderungen sieht. Ein sauberer Stopp schreibt alles. Ein `kill -9` behält alles bis zum letzten Stapel, und `store.context.flushInterval` legt dieses Intervall fest. Details, und was es eine Karte kostet, stehen in [docs/durable](/de/flow/durable-state/).

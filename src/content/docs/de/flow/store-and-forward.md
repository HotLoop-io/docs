---
title: "Store-and-Forward: keinen Messwert verlieren"
description: "Markieren Sie eine Verbindung als dauerhaft: Nachrichten gehen der Reihe nach auf die Platte, wenn der Node dahinter nicht antwortet. Sie überstehen kill -9."
---

Ein langsamer oder gestoppter Historian muss Sie nie einen Messwert kosten. Markieren Sie eine Verbindung als dauerhaft. Solange der Node am anderen Ende mithält, ist sie eine gewöhnliche Verbindung und schreibt nichts auf die Platte. In dem Moment, in dem dieser Node keine Nachrichten mehr annimmt, läuft die Verbindung in dieselbe SQLite-Datei über, bevor der Sender weitermacht. Eine Pumpe liefert sie dann, älteste zuerst, bis das Ziel jede annimmt. Ein Ziel, das in einem Rutsch in eine Datenbank schreibt (InfluxDB tut das), bekommt Stapel von bis zu 256. Alle anderen bekommen eine nach der anderen. Fällt der Historian aus, stauen sich die Messwerte also auf der Platte, statt den Flow zu blockieren oder verworfen zu werden. Sie gehen der Reihe nach hinein, wenn er zurückkehrt. Eine gesunde dauerhafte Verbindung schreibt nichts, sodass ein `kill -9` verliert, was im Speicher war, etwa einen Abfragewert. Das ist der Preis für eine Verbindung, die Ihre Platte in Ruhe lässt, solange das Ziel läuft.

```json
{ "id": "count", "type": "function", "ew_durable": ["influx"], "wires": [["influx", "reply"]] }
```

Sie müssen den Schlüssel nicht von Hand schreiben: Doppelklicken Sie im Editor auf die Verbindung und haken Sie *Durable* an.

Eine dauerhafte Verbindung übersteht einen Neustart, behält die Reihenfolge, hält ein Plattenkontingent ein und zeigt ihre Tiefe als `hotloop_flow_durable_wire_depth`. Das Kontingent beträgt standardmäßig 256 MiB. Die Überlaufrichtlinie des Nodes am anderen Ende entscheidet, was nachgibt, wenn die Platte voll ist. Die Zustellung ist at-least-once. Die genaue Garantie und wie `influxdb out` trotzdem korrekt bleibt, steht in [docs/durable](/de/flow/durable-state/).

Der Beweis ist `docs/durable/store-and-forward.sh`. Er startet ein echtes InfluxDB 2.9.1 in Podman mit zwanzig Messwerten pro Sekunde. Er hält InfluxDB zehn Minuten an und bringt es zurück. Flow selbst wurde einmal mitten im Ausfall und einmal mitten im Leeren mit `kill -9` beendet. Das Ergebnis sind 15,982 angenommene Messwerte und 15,982 gespeicherte Zeilen, keine fehlt, keine doppelt. Eine gesunde dauerhafte Verbindung schreibt nichts von sich aus. Mit einem Kontext-Flush alle dreißig Sekunden schrieb der ganze Prozess bei zwanzig Nachrichten pro Sekunde 1.7 MiB pro Stunde. Das sind 0.04 GB am Tag. Die Tabellen und die Befehle stehen in [docs/durable](/de/flow/durable-state/).

## Weitermachen, wenn das Ziel eine Nachricht endgültig ablehnt

Standardmäßig versucht eine Verbindung eine fehlgeschlagene Nachricht immer wieder, und die Pause wächst bis auf fünf Sekunden. Nichts hinter dieser Nachricht bewegt sich, was für einen ausgefallenen Historian genau richtig ist. Ein fehlerhafter Messwert, den der Historian nie annehmen wird, braucht einen Ausweg, und Flow hat einen. Er greift, wenn Sie der Verbindung eine feste Zahl von Versuchen geben.

```json
{ "id": "count", "type": "function", "ew_durable": ["influx"], "ew_durable_attempts": { "influx": 20 }, "wires": [["influx", "reply"]] }
```

Geben Sie der Verbindung eine feste Zahl von Versuchen, im Verbindungsdialog des Editors oder wie oben. Lehnt das Ziel eine Nachricht so oft ab, löst die Verbindung von diesem Node aus einen Fehler im Flow aus. Die Nachricht hängt daran, wie es bei jedem Node-Fehler üblich ist, und die Verbindung geht zur nächsten über. Ein Catch-Node auf diesem Flow erhält den Fehler. Er kann die Nachricht parken, darauf alarmieren oder sie woanders hinschreiben, also verdrahten Sie einen. Ohne Catch erscheint der Fehler in der Debug-Seitenleiste und die Nachricht ist weg. Ein Catch sieht dieselbe Nachricht zweimal: bei der ersten Ablehnung, im Speicher, und erneut, wenn die Verbindung aufgibt. Die Zählung gilt je Nachricht und liegt im Speicher, sodass ein Neustart sie von vorn beginnt. `hotloop_flow_durable_wire_given_up_total` zählt die aufgegebenen Nachrichten, neben der Tiefe. Ein Limit, das keine ganze Zahl ab 1 ist, wird gemeldet, und die Verbindung versucht weiter.

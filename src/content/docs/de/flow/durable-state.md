---
title: "Dauerhafter Zustand, gemessen"
description: "Kontext, der einen Neustart übersteht, und dauerhafte Verbindungen, die nur auf die Platte schreiben, wenn das Ziel nicht antwortet, mit den Messwerten."
---

Wenn der Historian eine Stunde ausfällt, sollte Sie das keine Stunde Messwerte kosten, solange der Ausfall in die Plattenquote passt (standardmäßig 256 MiB: etwa eine Stunde bei 100 Messwerten pro Sekunde und 120 Byte pro Messwert, gemessen auf 2.13.1). Ein Zähler in einem Flow sollte nicht bei null anfangen, nur weil der Pod umgezogen ist. Beides steckt in einer SQLite-Datei auf dem Volume. Diese Seite zeigt, was darin liegt, was sie garantiert, was nicht und was sie eine Flash-Karte kostet.

Eine einzige Datei, `state.db` im Datenverzeichnis. Persistenter Kontext und die Warteschlangen hinter den dauerhaften Leitungen teilen sie sich, denn zwei Speicher wären zwei Dinge, die Sie dimensionieren, sichern und synchron halten müssten.

## Kontext, der einen Neustart übersteht

Flow-, globaler und Node-Kontext werden bei der ersten Nutzung eines Geltungsbereichs aus der Datei geladen und leben danach im Arbeitsspeicher. Lesen berührt nie die Platte, und `CompareAndSwap`, `Increment` und `Update` sind derselbe Code wie zuvor, atomar unter derselben Sperre. Nach einem Neustart ist Ihr Zähler wieder da und läuft von dort weiter. Ein `CompareAndSwap` gegen einen Wert, der von der Platte zurückkam, funktioniert weiterhin, auch mit der Ganzzahl, die ein Function-Node abgelegt hat.

Was Sie dafür abgeben: Schreibvorgänge laufen verzögert. Ein geänderter Wert wartet `store.context.flushInterval` (30 Sekunden), dann geht alles, was sich in diesem Fenster geändert hat, in einer Transaktion in die Datei. Zehntausend Inkremente eines Zählers in einem Fenster ergeben eine einzige geschriebene Zeile. Ein Wert, der auf das gesetzt wird, was er schon war, löst gar keinen Schreibvorgang aus. Das schont die SD-Karte unter einem Flow, der jede Sekunde dieselbe Temperatur speichert. Ein sauberes Beenden schreibt zuerst alles. Ein `kill -9` oder ein Stromausfall verliert höchstens das Intervall. Setzen Sie es auf `0s`, wird jede Änderung geschrieben, bevor der Aufruf zurückkehrt, und die Karte zahlt dafür.

Nur was JSON übersteht, übersteht einen Neustart: Zahlen, Zeichenketten, Booleans, Zeitangaben, Byte-Puffer, Listen und Objekte. Legen Sie eine Funktion oder einen Socket in den Kontext, schlägt `set` fehl und nennt den Schlüssel, und es speichert nie die Hälfte davon. Der Kontext eines Nodes verschwindet mit dem Node, der eines Flows mit dem Tab. Beides geht beim Deploy weg, im selben Durchgang, den auch Node-RED macht.

## Dauerhafte Verbindungen

Markieren Sie eine Leitung an dem Node als dauerhaft, von dem sie ausgeht. Der Schlüssel ist `ew_durable`, eine Liste der Node-IDs, zu denen diese Leitung führt. Die Flow-Datei wird weiter Byte für Byte geladen und gespeichert, weil andere Werkzeuge den Schlüssel ignorieren:

```json
{
  "id": "count", "type": "function", "z": "line3", "x": 290, "y": 100,
  "ew_durable": ["influx"],
  "wires": [["influx", "reply"]]
}
```

Jede Verbindung von `count` zu `influx` ist jetzt dauerhaft. Die Verbindung zu `reply` bleibt eine gewöhnliche.

Was eine dauerhafte Verbindung tut:

- **Schreibt nichts, solange das Ziel mithält.** Nachrichten gehen aus dem Speicher direkt in den Eingang des Ziels, genau wie bei einer gewöhnlichen Leitung. Die Zustandsdatenbank bleibt unberührt. Ein Entwurf, der zuerst alles schrieb, kam auf einer Flash-Karte auf Hunderte Gigabyte pro Tag, für einen Fehler, der nur ein paar Stunden im Jahr auftritt. Darum ist das die Regel.
- **Läuft auf die Platte über, wenn es nicht mithält.** Die Leitung beginnt zu überlaufen, sobald der Handler des Ziels einen Fehler zurückgibt, sein Eingang voll ist oder es nicht läuft. Ab da wird jede Nachricht in die Datei übernommen, bevor das `Send` des sendenden Nodes zurückkehrt. Sobald der Sender weitergezogen ist, kann ein `kill -9` die Nachricht nicht mehr mitnehmen. Nachrichten, die schon zum Ziel unterwegs sind, werden der Reihe nach hinter die fehlgeschlagene auf die Platte umgeleitet. Im Beispiel oben steht `reply` an zweiter Stelle der Verdrahtung. Solange die Leitung überläuft, heißt ein HTTP 200, dass der Messwert auf der Platte liegt.
- **Leert sich der Reihe nach, in Stapeln, wo das Ziel sie annimmt.** Eine Pumpe übergibt dem Ziel die ältesten Nachrichten von der Platte und wartet, bis es sie angenommen hat. Keine Nachricht wird überholt. Ein Ziel, das in eine Datenbank schreibt, kann bis zu 256 Nachrichten als einen Schreibvorgang annehmen, und `influxdb out` tut das. Antwortete der Historian auf einen Schreibvorgang in 8 ms, leerte sich ein Rückstau einzeln mit etwa 110 Messwerten pro Sekunde, und ein Werk, das 100 pro Sekunde liefert, holte damit kaum etwas auf. Mit ein paar hundert Messwerten pro Schreibvorgang leert er sich so schnell, wie die Schreibvorgänge es erlauben. Jedes andere Ziel bekommt weiterhin eine Nachricht nach der anderen. Wird ein Stapel nicht angenommen, gelten die Nachrichten vor der ersten gescheiterten als erledigt. Diese wird allein mit dem weiter unten beschriebenen Wiederholen erneut versucht, der Rest geht noch einmal als Stapel raus. Ist die Warteschlange leer, kehrt die Leitung in den Speicher zurück und schreibt nicht mehr.
- **Wiederholt, was das Ziel nicht schafft.** Dieselbe Nachricht geht nach 250 ms noch einmal raus, dann nach 500 ms, immer verdoppelt bis 5 Sekunden, so lange es dauert. Die Catch-Nodes des Flows erfahren vom ersten Fehler, nicht von jedem Wiederholen. Auf ein Ziel, das gestoppt ist, durch ein Deploy ersetzt wurde oder nicht starten konnte, wird gewartet, es wird nicht übersprungen.
- **Übersteht einen Neustart.** Was noch auf der Platte liegt, wenn der Prozess zurückkommt, wird zuerst zugestellt.
- **Hält eine Plattenquote ein.** `store.durable.maxBytes` (256 MiB) gilt für alle dauerhaften Leitungen zusammen und zählt pro Nachricht den Rumpf plus 64 Byte. Ist sie voll, entscheidet der Node, zu dem die Leitung führt, nach der Überlaufrichtlinie, die er schon hat. `block` wartet bis zu `blockTimeout` auf Platz und meldet dann einen Fehler, und `drop-newest` weist die ankommende Nachricht ab. `drop-oldest` verdrängt die älteste Nachricht, die gerade nicht zugestellt wird, und `error` löst einen Fehler an einem Catch-Node aus. Jeder Fall wird gezählt und als Verwerfungsereignis gemeldet. Eine Ausnahme gilt: Eine Nachricht, die schon im Speicher angenommen wurde und die die Leitung dann auf die Platte verschieben muss, kommt über die Quote hinaus hinein, weil ihre Ablehnung eine ältere Nachricht verwerfen und neuere behalten würde. Die Überschreitung beträgt höchstens das, was das Ziel hält, nämlich seinen Eingang plus die eine Nachricht, die seine Goroutine genommen, aber noch nicht begonnen hat. Die Quote kann deshalb einen Moment lang ein paar Nachrichten zu viel anzeigen. Die Datei wird etwas größer als die Quote, durch den Seiten-Overhead von SQLite und das Write-Ahead-Log. Ein Test füllt sie, leert sie und füllt sie sechsmal wieder, um zu beweisen, dass sie nicht weiter wächst.
- **Zeigt ihre Tiefe.** `hotloop_flow_durable_wire_depth{wire="..."}` sind die wartenden Nachrichten, daneben `_bytes`, `_delivered_total`, `_retries_total` und `_dropped_total`, und `hotloop_flow_durable_bytes` gegen `hotloop_flow_durable_max_bytes` ist die Quote.
- **Startet den Knoten nicht neu.** Eine Verbindung in einem laufenden Flow als dauerhaft zu markieren ist eine Verdrahtungsänderung, wie das Verschieben einer Verbindung.

Eine Verbindung, die nicht mehr dauerhaft ist oder gelöscht wird, bekommt ihre Warteschlange geleert, als verworfen gezählt und gemeldet. Diese Nachrichten haben kein Ziel mehr, und sie zu behalten würde das Kontingent mit einer Warteschlange füllen, die niemand sieht.

### Was sie verspricht und was nicht

**Solange die Leitung gesund ist, gibt es ein Verlustfenster.** Im Speicher liegen der Eingang des Ziels und der Aufruf, den es gerade ausführt. Ein `kill -9` oder ein Stromausfall nimmt beides mit. Das ist der Preis dafür, nichts zu schreiben. Bei einem Eingang von 1024 und einem schnellen Ziel sind es die Nachrichten etwa eines Abfragezyklus. Sobald die Leitung überläuft, also wenn das Ziel ausgefallen ist und die Daten gefährdet sind, gibt es kein Verlustfenster mehr. Der kill-9-Test weiter unten läuft aus diesem Grund mitten im Ausfall, mit der Warteschlange auf der Platte. Die Tests beenden die Laufzeit nicht bei gesunder Leitung und zählen nach, weil die Antwort "ein paar sind weg" lautet und das der Entwurf ist.

**Die Zustellung erfolgt mindestens einmal.** Das Ziel hat eine Nachricht angenommen, wenn sein Handler ohne Fehler zurückkehrt. Danach markiert die Leitung sie auf der Platte als erledigt. Ein `kill -9` dazwischen bedeutet, dass die Nachricht nach dem Neustart noch einmal geht. Wie viele, hängt von `store.durable.ackFlush` ab. Die Markierungen werden gemeinsam geschrieben, beim Standardwert `100ms` sind es also die Nachrichten der letzten 100 ms. Mit `0s` wird jede Markierung geschrieben, bevor die nächste Nachricht gesendet wird, es ist also höchstens die eine in Bearbeitung oder bei einem Ziel, das Stapel annimmt, der Stapel in Bearbeitung mit bis zu 256 Nachrichten.

Das klingt nach einer Lücke, deshalb hier, was sie für das Ziel schließt, für das dies gebaut wurde. Eine Nachricht, die eine dauerhafte Leitung durchläuft, erhält `msg._queuedAt` als Stempel mit dem Zeitpunkt, an dem sie in die Leitung kam. `influxdb out` ohne konfigurierten Zeitstempel schreibt den Punkt zu dieser Zeit. Eine Wiederholung ist dieselbe Serie zur selben Zeit. InfluxDB behandelt das als Überschreiben, also ändert sich die Zeilenzahl nicht. Das behebt auch das andere Problem von Store-and-Forward. Ohne es wird jeder während eines Ausfalls gehaltene Messwert erst gestempelt, wenn InfluxDB zurückkommt, und eine Stunde Verlauf landet in einer Minute. Ein Ziel, das bei Ankunft stempelt, etwa mit `now()` in einem Postgres-Insert, würde eine Wiederholung doppelt speichern. Es würde auch die nachgespielte Stunde an die falsche Stelle setzen. Verwenden Sie `msg._queuedAt`.

**"Angenommen" ist nur so belastbar wie der Node.** `influxdb out` schreibt im Handler, angenommen heißt also geschrieben. Ein Node, der die Arbeit an eine andere Goroutine übergibt und zurückkehrt, hat weniger versprochen. Die Leitung kann nicht dauerhafter sein als das, woran sie hängt.

**Manche Eigenschaften machen die Reise nicht mit.** Ein lebendiges Handle kann keinen Neustart überstehen und nachträglich nicht beantwortet werden. Darum werden `msg.req` und `msg.res` (die des HTTP-In-Nodes) und alles andere, was sich nicht serialisieren lässt, aus Nachrichten auf einer dauerhaften Leitung weggelassen. Beim ersten Mal auf einer Leitung wird das mit dem Namen der Eigenschaft protokolliert. Der Payload bleibt immer erhalten. Lässt er sich nicht speichern, wird die Nachricht mit einem Fehler abgelehnt, der den Pfad nennt.

**Eine fehlerhafte Nachricht kann eine Leitung blockieren.** Ein Ziel, das dieselbe Nachricht immer wieder nicht schafft, bekommt sie immer wieder, mit der Pause von 5 Sekunden zwischen den Versuchen, und die Nachrichten dahinter warten. Der Wiederholungszähler und die Tiefe zeigen das. Für einen ausgefallenen Historian ist das richtig, für eine fehlerhafte Nachricht ist der Standard falsch, deshalb lässt sich einer Leitung ein Limit setzen. Setzen Sie `"ew_durable_attempts": {"influx": 20}` an dem Node, von dem sie ausgeht, oder nutzen Sie den Leitungsdialog im Editor. Hat das Ziel eine Nachricht so oft aus der Warteschlange abgelehnt, geht sie als Fehler des ablehnenden Nodes mit angehängter Nachricht in den Flow. Ein Catch-Node kann sie parken, und die Leitung läuft weiter. Ohne den Schlüssel ändert sich nichts. Eine Dead-Letter-Queue gibt es weiterhin nicht: Ein Catch-Node ist der Ort, an dem Sie sie bauen, und `hotloop_flow_durable_wire_given_up_total` zählt, was dorthin ging.

## Einstellungen

```yaml
store:
  path: ""              # empty is state.db in data.dir
  synchronous: normal   # normal | full
  context:
    persist: true
    flushInterval: 30s  # 0s writes every change at once
  durable:
    maxBytes: 268435456
    ackFlush: 100ms     # 0s marks each message before the next is sent
```

Umgebung: `HOTLOOP_FLOW_STORE_PATH`, `HOTLOOP_FLOW_STORE_SYNCHRONOUS`, `HOTLOOP_FLOW_CONTEXT_PERSIST`, `HOTLOOP_FLOW_CONTEXT_FLUSH_INTERVAL`, `HOTLOOP_FLOW_DURABLE_MAX_BYTES`, `HOTLOOP_FLOW_DURABLE_ACK_FLUSH`. Das Chart hat dieselben Namen unter `store:` in `values.yaml`.

`synchronous: normal` betreibt die Datei im Write-Ahead-Modus ohne fsync bei jedem Commit. Ein Commit übersteht das Beenden des Prozesses, das ist der `kill -9`-Test unten. Einen Stromausfall übersteht er nicht auf jedem Dateisystem. `full` tut es, und `full` ist das, was die Karte abnutzt.

## Der Nachweis

Gemessen mit einem echten InfluxDB 2.9.1 in Podman. Nichts ist simuliert.

Ein Produzent schickt zwanzigmal pro Sekunde einen nummerierten Messwert an den Flow in flow.json. Der Flow zählt ihn im Flow-Kontext und sendet ihn über eine dauerhafte Leitung an `influxdb out`. Der Messwert trägt keinen Zeitstempel, eine doppelt zugestellte Nachricht wären also zwei Zeilen. Ein kleiner Durchreicher zwischen Flow und InfluxDB protokolliert jeden Schreibvorgang, den InfluxDB akzeptiert hat. InfluxDB behandelt einen zur selben Zeit zweimal geschriebenen Punkt als einen Punkt, deshalb können die Zeilen allein keine Wiederholung zeigen.

| Zeit | Was passierte |
|---|---|
| 00:13:53 | Flow gestartet, 20 Messwerte pro Sekunde. |
| 00:14:53 | `podman kill` auf InfluxDB. Es bleibt zehn Minuten tot. Die Verbindung läuft auf die Platte über. |
| 00:19:54 | Fünf Minuten später, Warteschlangentiefe 5,989 auf der Platte. `kill -9` auf die Runtime. |
| 00:19:59 | Runtime wieder gestartet, InfluxDB noch unten. Sie findet 5,992 Nachrichten auf der Platte und nimmt weiter neue an. |
| 00:24:59 | InfluxDB gestartet. Warteschlangentiefe 11,989. |
| 00:25:25 | Leerlauf läuft, Warteschlangentiefe 5,987. Wieder `kill -9` auf die Runtime, mitten in der Warteschlange. |
| 00:25:30 | Runtime wieder gestartet mit 5,948 auf der Platte. |
| 00:25:53 | Rückstau geleert. Noch neunzig Sekunden stetiger Eingang, dann eine Zählung. |

```
deliveries      15987 writes InfluxDB answered 204 to
delivered twice 5 [7829, 7830, 7831, 7832, 7833]
sent            16185
accepted (200)  15982
failed          203
rows stored     15982
distinct seqs   15982
missing         0 []
doubled         0 []
unacked stored  0 []
```

Jeder Messwert, auf den der Flow mit 200 geantwortet hat, steht genau einmal in InfluxDB. **Keiner fehlt, keiner doppelt.** Die 203 fehlgeschlagenen waren Anfragen, die eintrafen, während die Laufzeit tot war, also der Produzent, dem abgesagt wurde. Keine davon wurde gespeichert.

Fünf Nachrichten wurden InfluxDB zweimal übergeben. Es sind die, die der zweite Abbruch zwischen der Annahme durch InfluxDB und dem Eintreffen der "erledigt"-Markierung auf der Platte erwischt hat, innerhalb des `ackFlush`-Fensters. Jede trug dasselbe `_queuedAt`, also überschrieb der zweite Schreibvorgang den ersten, und die Zeilenzahl bewegte sich nicht. So sieht [mindestens einmal](#was-sie-verspricht-und-was-nicht) aus, wenn es funktioniert. Es ist auch das, was ein Ziel, das bei Ankunft stempelt, doppelt gespeichert hätte.

Was das nicht abdeckt: ein `kill -9`, während die Verbindung gesund ist. Die Messwerte im Speicher in diesem Moment sind weg, so gewollt, und wir haben sie nicht gezählt.

## Was auf die Platte geschrieben wird

`write_bytes` aus `/proc/<pid>/io` ist das, was der Kernel für den Prozess an den Speicher schicken sollte, abzüglich abgebrochener Schreibvorgänge. Das ist die Zahl, die eine Flash-Karte interessiert. Jede Zeile sind 300 Sekunden eines Szenarios, nach 30 Sekunden Einschwingen, mit disk-writes.sh. Der Flow ist der Nachweis-Flow mit InfluxDB dahinter, die Last ist also echt.

```bash
BIN=./hotloop-flow SECS=300 bash docs/durable/disk-writes.sh
```

| Szenario | Rate | Kontext-Flush | Geschrieben pro Stunde | Pro Tag |
|---|---|---|---|---|
| Leerlauf, eine dauerhafte Verbindung im Flow | keine | 5 s | 0 Byte | 0 |
| Gesunde dauerhafte Verbindung, stetige Last | 20 msg/s | 30 s | 1.7 MiB | 0.04 GB |
| Gesunde dauerhafte Verbindung, stetige Last | 50 msg/s | 30 s | 1.2 MiB | 0.03 GB |
| Dasselbe, Kontext alle 5 s geflusht | 20 msg/s | 5 s | 5.1 MiB | 0.12 GB |
| Dasselbe, Kontext alle 5 s geflusht | 50 msg/s | 5 s | 4.2 MiB | 0.10 GB |
| Nur Kontext, gewöhnliche Verbindung | 20 msg/s | 30 s | 1.2 MiB | 0.03 GB |
| Verbindung läuft über, InfluxDB unten | 20 msg/s | 5 s | 728 MiB | 17 GB |
| Verbindung läuft über, `synchronous: full` | 20 msg/s | 5 s | 1,011 MiB | 24 GB |

Lesen Sie es in drei Teilen.

**Leerlauf schreibt nichts.** Null Byte in fünf Minuten.

**Eine gesunde Leitung schreibt von sich aus nichts.** Die gesunden Zeilen sind persistenter Kontext, ein bei jeder Nachricht erhöhter Zähler, und sonst nichts. Die Zeile nur mit Kontext und gewöhnlicher Leitung liegt im Rauschen neben ihnen. Das Flush-Intervall des Kontexts stand bis zu dieser Tabelle auf fünf Sekunden. Bei zwanzig Nachrichten pro Sekunde waren das 5,1 MiB pro Stunde, 0,12 GB pro Tag, und dreißig Sekunden senken es auf 1,7 MiB, deshalb ist der Standard dreißig. Ein kill -9 verliert dann bis zu dreißig Sekunden Kontext.

**Eine überlaufende Leitung ist teuer, aber nur solange sie überläuft.** Jede Nachricht ist ihr eigener Commit, etwa 10 KB Schreibvolumen je Nachricht, weil der Sender auf die Platte wartet. Zehn Minuten Ausfall bei zwanzig pro Sekunde sind etwa 120 MiB, ein ganztägiger Ausfall etwa 17 GB. Das ist der Preis für "auf der Platte, bevor der Sender weitermacht", und er fällt nur an, solange der Historian ausgefallen ist. Group Commit teilt eine Transaktion zwischen gleichzeitigen Sendern, aber ein Sender macht einen Commit.

Noch eine Zahl, weil sie mich überrascht hat. Bei 100 Nachrichten pro Sekunde hielt dieser Prüfstand die Leitung nicht gesund. Das Ziel kam nicht mehr mit, und die Leitung lief über und blieb den ganzen Lauf über im Überlauf, 3.548 MiB pro Stunde. Wir sind nicht der Frage nachgegangen, ob der Durchreicher oder InfluxDB der langsame Teil war. Das ist der Entwurf, der funktioniert wie geschrieben. "Aufgestaut" zählt als nicht mitkommen, also legt ein Ziel, das langsamer ist als sein Eingang, eine dauerhafte Leitung auf die Platte. Bei 50 Nachrichten pro Sekunde blieb sie gesund.

Der Entwurf davor schrieb jede Nachricht zuerst auf die Platte. Mit dem ersten Schema (4-KiB-Seiten, eine Tabelle und ein Index) ergab das 632 MiB pro Stunde bei 20 Nachrichten pro Sekunde, auch mit gesundem InfluxDB. Mit sofort geschriebener "erledigt"-Markierung je Nachricht waren es 1.163 MiB. Daher stammt "Platte nur während eines Ausfalls".

### Auf Bare Metal

Diese Zahlen wurden auf einer x86-Maschine unter WSL2 gemessen, und der dauerhafte Speicher lief seitdem auf Bare Metal (2026-11-17). Geschriebene Bytes sind eine Eigenschaft von Code und Seitengröße, die Zahlen oben gelten also weiter. Wie sich eine Karte damit verhält (Schreibverstärkung, Verschleiß), ist eine andere Frage. Ebenso Speicher, Startzeit und dauerhaft erreichte Nachrichten pro Sekunde, und diese Zahlen tragen weiter die Angabe, wo sie gemessen wurden.

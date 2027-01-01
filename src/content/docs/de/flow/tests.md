---
title: "Tests neben den Flows"
description: "Testdatei neben dem Flow, Lauf auf simulierter Uhr, Deploy nur bei Erfolg. Nichts verlässt den Test."
---

„Hat meine Änderung die Linie kaputt gemacht?“ wird vor dem Deploy beantwortet, von der Person, die die Änderung macht, und nicht um 3 Uhr nachts von der Person in Rufbereitschaft. Darum kann ein Flow Tests haben. Sie sind YAML, liegen neben der Flow-Datei und laufen durch dasselbe Review:

```yaml
# line3.test.yaml
flows: line3.json            # relative to this file; flows.json if you leave it out
tests:
  - name: a high reading raises the alarm and nothing else
    inject:
      - node: reading                  # by name or by id
        msg: {topic: line3/temp, payload: 92.5}
    expect:
      - node: over limit?              # the Switch
        port: 1
        msg: {payload: 92.5}
        within: 500ms
      - node: over limit?
        port: 2
        nothing: true
      - node: alarm out                # a Debug: checked on what it received
        msg: {payload: HIGH}

  - name: a negative reading is caught, not alarmed on
    inject:
      - node: reading
        msg: {payload: -4}
    expect:
      - node: errors                   # a Catch node
        error: "out of range"
```

```bash
hotloop-flow test -junit report.xml line3.test.yaml
```

```
--- PASS: a high reading raises the alarm and nothing else (0.00s)
--- PASS: a negative reading is caught, not alarmed on (0.00s)
ok	line3.test.yaml	2 passed, 0 failed, 0 errors (0.00s)
```

Das ist die echte Laufzeit und sind die echten Knoten, im Prozess, ohne Server und ohne Editor. Jeder Test bekommt eine eigene Laufzeit, sodass nichts, was ein Test in einem Delay oder einem Kontext hinterlässt, in den nächsten hineinwirkt.

- **`inject`** gibt Nachrichten der Reihe nach ein, jede wird behandelt, bevor die nächste hineingeht. Ein Knoten mit Eingang bekommt sie dort. Eine Quelle wie Inject oder MQTT In sendet sie an ihrem ersten Ausgang hinaus, als hätte sie sie selbst erzeugt. Ein Inject-Knoten ohne Nachricht bekommt seinen Button gedrückt.
- **`expect`** beobachtet den Ausgang eines Knotens, wobei die Ports wie im Editor ab 1 gezählt werden. Ein Knoten ohne Ausgänge, etwa ein Debug, wird an dem geprüft, was er empfangen hat. Eine Subflow-Instanz wird an ihren eigenen Ausgängen beobachtet, egal woher in ihrem Inneren sie kommen.
- **`msg`** ist das, was die Nachricht enthalten muss. Jede angegebene Eigenschaft muss mit diesem Wert vorhanden sein, bis ganz nach unten. Alles andere an der Nachricht wird ignoriert, sodass ein Test über die Payload weiter besteht, wenn jemand anfängt, `msg.topic` zu setzen. **`assert`** ist ein JSONata-Ausdruck, der wahr ergeben muss, für Prüfungen, die ein Literal nicht leisten kann. **`error`** ist Text, den der Fehler enthalten muss, den ein Catch-Knoten gefangen hat.
- **`within`** ist eine Frist. Eine Nachricht, die zu spät kommt, fällt durch, und der Fehler sagt, wie spät. **`nothing: true`** und **`count: N`** werden geprüft, sobald der Flow still geworden ist, denn nur dann bedeutet „nichts kam heraus“ etwas. Zwei Erwartungen an einem Port sind zwei Nachrichten, in dieser Reihenfolge.

Ein Test endet, sobald alles eingetreten ist, worauf er wartet, und der Flow nichts mehr zu tun hat. Das `timeout` beträgt 5 Sekunden, sofern Sie nichts anderes angeben, auf der eigenen Uhr des Tests, die im nächsten Abschnitt beschrieben ist.

Ein Fehlschlag sagt, was stattdessen herauskam und wo es abweicht:

```
--- FAIL: the alarm says LOW (0.00s)
    expect 1: debug "alarm out" (alarm-out): 1 message(s) received and none matched; the first one differs at msg.payload: wanted "LOW", got "HIGH"
      at 0s: {"payload":"HIGH","topic":"line3/temp"}
```

Ein Test, der nicht laufen kann, ist ein Fehler und kein Bestehen. Die Ursachen sind ein genannter Knoten, der nicht im Flow ist, ein Name, den zwei Knoten teilen, ein Port, den der Knoten nicht hat, oder ein Knoten im Flow, der nicht startet. Ebenso ein falsch geschriebener Schlüssel. `expcet:` wird beim Lesen der Datei abgewiesen. Ein Tippfehler, der stillschweigend übersprungen würde, ließe einen Test ohne etwas zu prüfen zurück, und ein Test ohne etwas zu prüfen besteht. Exit-Status 1 bei allem, was nicht vollständig besteht, und `-junit` schreibt den Bericht, den jedes CI-System liest.

## Auf der Uhr des Tests

Niemand führt eine Testsuite aus, die ein fünfminütiges Delay abwartet, also wartet ein Test nicht. Er führt seine eigene Uhr und stellt sie direkt auf das Nächste, worauf irgendetwas im Flow wartet. Das kann ein Delay sein, das loslässt, die zweite Nachricht eines Triggers, ein Inject im Intervall oder per Crontab, ein Join oder Batch, der das Timeout erreicht, oder ein Link Call, der aufgibt. Der Timer feuert, und der Flow behandelt, was er gesendet hat. Erst dann sucht die Uhr, was als Nächstes fällig ist, in derselben Reihenfolge, die die echten Minuten genommen hätten. Fünf Minuten Delay sind ein Schritt und etwa eine Millisekunde.

```yaml
  - name: a reading at 4m pushes the watchdog's off out to 9m
    clock: 2026-10-05T06:00:00Z     # when the test starts; the real time if you leave it out
    timeout: 20m
    inject:
      - {node: watchdog, msg: {payload: reading}}
      - {node: watchdog, msg: {payload: reading}, at: 4m}   # at: on the test's clock
    expect:
      - {node: watchdog, msg: {payload: "on"}}
      - {node: watchdog, msg: {payload: "off"}, within: 9m}

  - name: and not a moment before
    timeout: 8m59s
    inject:
      - {node: watchdog, msg: {payload: reading}}
      - {node: watchdog, msg: {payload: reading}, at: 4m}
    expect:
      - {node: watchdog, count: 1}  # the "on", and nothing else yet
```

**`at`** setzt eine Injektion auf einen Zeitpunkt der Uhr des Tests, und alles, was davor fällig ist, geschieht zuerst. **`within`** und **`timeout`** laufen ebenfalls auf dieser Uhr. `timeout: 1h` bei einem Flow mit einem Inject alle zehn Minuten sind sechs Ticks und ein paar Millisekunden. **`clock`** legt fest, wann der Test beginnt, für einen Flow, dem die Uhrzeit wichtig ist. Ein Crontab, der um halb sieben feuert, feuert, wenn die Uhr des Tests halb sieben zeigt. Das `Date` eines Function-Knotens, der Zeitstempel eines Inject, ein Change-Knoten, der ein Datum setzt, und das `Expires` eines Cookies lesen alle dieselbe Uhr. Ein Flow, der Zeiten stempelt und vergleicht, ist unter einem Test daher mit sich selbst einig.

Die Suite belegt jeden Zeitknoten der Palette damit, auf die Millisekunde. Das umfasst Delay im festen, zufälligen, Raten- und Zeitmodus, Trigger mit Verlängerung, Inject im Intervall, einmal beim Start und per Crontab, Join- und Batch-Timeouts und einen Link Call, der nie seine Antwort bekommt. All das, eine Stunde Anlagenzeit eingeschlossen, läuft in deutlich unter einer Sekunde. Die Uhr lässt die CPU in Ruhe, sodass ein Flow, der nach einer Minute echter Zeit noch beschäftigt ist, den Test scheitern lässt, statt die Suite zu blockieren. JSONata `$now()` und `$millis()` lesen weiterhin die Wanduhr.

## Tests aus dem Editor

Niemand schreibt einen Test für einen Flow, der funktioniert. Man schreibt ihn an dem Tag, an dem er aufhört zu funktionieren, und das ist einen Tag zu spät. Deshalb macht der Editor aus dem, was der Flow gerade getan hat, einen, in zwei Klicks.

Jede Nachricht in der Debug-Seitenleiste hat einen **Test**-Button. Klicken Sie darauf, und der Editor entwirft aus genau dieser Nachricht einen Test. Er gibt noch einmal ein, was an der Quelle hereinkam, und erwartet, was dieser Debug-Knoten gezeigt hat. Ändern Sie, was Sie wollen. Ein Messwert mit Zeitstempel wird besser mit einem `assert` geprüft, als auf die Millisekunde festgelegt. Klicken Sie **Add to tests**, und er landet am Ende der Suite neben der Flow-Datei. Was dort schon stand, bleibt genau so, wie es war, Kommentare eingeschlossen. Ein Name, den die Suite schon hat, bekommt hinten eine Zahl, statt etwas zu ersetzen.

Der Editor weiß, was hereinkam, weil die Laufzeit die letzten 64 Nachrichten behält, die an einer Quelle in den Flow kamen, und die letzten 64, die einen Debug-Knoten erreichten. Er legt sie unter der ID ab, die eine Nachricht von Knoten zu Knoten mitträgt. Das ist ein Ring mit Größenbegrenzung, und eine Nachricht über 64 KB wird nicht behalten, sodass er nie einen Pod aufbläht. Eine Nachricht, die hinausgeschoben wurde oder die ein Knoten unterwegs durch eine neue ersetzt hat, lässt sich nicht entwerfen. Der Editor sagt das, statt zu raten, was hineinging.

Das **Tests**-Panel führt die Suite gegen die Arbeitskopie aus, bereitgestellt oder nicht, sodass Sie es vor dem Deploy erfahren. Jeder Knoten, den ein bestandener Test durchlief, bekommt ein Häkchen. Jeder Knoten, um den es bei einem Fehlschlag geht, bekommt ein Kreuz mit dem Grund beim Überfahren, und ein Klick auf einen Fehlschlag führt Sie zu seinem Knoten. Bearbeiten Sie irgendetwas, und die Markierungen verschwinden, denn sie beschreiben einen Flow, den es nicht mehr gibt. **Edit** öffnet die ganze Suite als YAML. Ein Deploy, das das [Gate](#das-deploy-gate) abweist, landet im selben Panel, mit den Fehlschlägen an den Knoten.

All das läuft bei jedem Pull Request in einem echten Browser gegen die echte Binärdatei.

## Das Deploy-Gate

Tests auf dem Laptop von jemandem belegen den Flow, den er auf seinem Laptop hatte. Das Gate belegt den, der bereitgestellt wird. Halten Sie die Suite auf der Instanz, neben der Flow-Datei, die sie testet. Das heißt `data/flows.test.yaml` neben `data/flows.json`, über `PUT /tests` oder den Editor. Schalten Sie `tests.gate` ein, und jedes Deploy lässt die Suite gegen die Flows laufen, die es gleich einsetzen will. Eines, das nicht besteht, wird abgewiesen, mit einem 422 und dem ganzen Bericht:

```
$ hotloop-flow deploy -file flows.json -note "raise the alarm at 95"
1 changed

Tab "Line 3" (t1)
  ~ switch "over limit?" (chk)
      rules[0].v: "80" -> "95"
hotloop-flow: the deploy was refused: 1 of 2 flow tests didn't pass, and the flows already running are untouched; "a high reading raises the alarm and nothing else": expect 1: switch "over limit?" (chk): nothing sent from port 1

--- FAIL: a high reading raises the alarm and nothing else (0.00s)
    expect 1: switch "over limit?" (chk): nothing sent from port 1
    expect 2: switch "over limit?" (chk): expected nothing, and 1 message(s) sent from port 2
      at 0s: {"payload":92.5,"topic":"line3/temp"}
    expect 3: debug "alarm out" (alarm-out): nothing received
--- PASS: a negative reading is caught, not alarmed on (0.00s)
FAIL	flows.test.yaml	1 passed, 1 failed, 0 errors (0.00s)
```

Das ist ein echter Lauf, mit dem Binary, eingeschaltetem Gate, der Suite vom Anfang dieses Abschnitts neben ihrer Flow-Datei und einem Deploy-Token.

**Die laufenden Flows bemerken nichts.** Das Gate läuft, bevor ein Byte geschrieben wird, also gibt es keine Änderung der Flow-Datei, keine Änderung der Zugangsdaten, keinen Bereitstellungseintrag und keinen Neustart. Die Abweisung steht im Audit-Trail als `deploy.refused`, das sagt, dass die Tests fehlgeschlagen sind. Und die Tests laufen gar nicht im Serverprozess. Sie laufen in einem Kindprozess, demselben Binary als `hotloop-flow test -stdin`, dem die Kandidaten-Flows und die Suite über stdin übergeben werden. Ein Test startet jeden Knoten im Flow, und manche davon registrieren sich dort, wo der ganze Prozess sie teilt, etwa ein Link In mit seiner ID oder eine HTTP-Route mit ihrem Pfad. Hier drin ausgeführt, würde das Link In des Kandidaten für das des laufenden antworten, sobald es startet. In einem Kindprozess berührt der Test nie etwas, das die Linie nutzt. Ein Knoten, der in einer eigenen Goroutine in Panik gerät, reißt den Test mit und nicht die Anlage, und der Speicher geht zurück, wenn der Kindprozess endet. Der Test belegt es auf die harte Art. Der abgewiesene Kandidat hat dasselbe Link In, und nach der Abweisung kommt eine Nachricht durch den Link des laufenden Flows weiterhin an.

Drei Entscheidungen, die man kennen sollte. **Es ist standardmäßig an.** Ohne Suite neben der Flow-Datei gibt es nichts, was scheitern könnte, also geht das Deploy durch und sagt, dass nicht geprüft wurde. An dem Tag, an dem jemand eine Suite schreibt, lässt jedes Deploy sie laufen, und `tests.gate: false` stellt ohne Prüfung bereit. **Tests, die nicht laufen können, bestehen nicht.** Ein Kindprozess, der nicht startet, oder ein Lauf, der länger als `tests.timeout` dauert, weist das Deploy ab und sagt, welches von beiden. **Rollbacks überspringen das Gate.** Ein Rollback ist der Weg aus einem schlechten Zustand zurück zu einem, der schon lief, und ihn an den heutigen Tests aufzuhalten, würde einen Ausfall verlängern. Mit Gate an und ohne Suite gibt es nichts, was scheitern könnte. Das Deploy geht durch, und das Log sagt, warum nicht geprüft wurde.

## Kontext und Zugangsdaten

Jeder Test beginnt mit leerem Kontext, was auch immer der Test davor hinterlassen hat. Ein Zähler, den ein Test auf 42 gebracht hat, ist nicht der Ausgangspunkt des nächsten. Eine Suite, in der der zweite Test nur besteht, wenn der erste zuerst lief, würde an dem Tag in die Irre führen, an dem jemand einen Test allein ausführt. Ein Test, der einen Zähler bei 41 braucht, sagt es also und sagt, was der Kontext enthalten muss, wenn er fertig ist:

```yaml
  - name: picks up where the line left off
    context:                        # what the test starts with
      global: {limit: 90}
      flow: {Line 3: {count: 41}}   # flow context, by tab label or id
    credentials:                    # by node name or id; never the real ones
      historian: {token: test-token}
      plc api: {password: s3cret}
    inject: [{node: count, msg: {payload: 95}}]
    expect:
      - {node: out, msg: {count: 42}}
      - context:                    # what it holds at the end
          global: {alarm: true}
          flow: {Line 3: {count: 42}}
          node: {count: {last: 95}} # node context, by node name or id
```

`context` in einer Erwartung wird wie `msg` abgeglichen, und `null` heißt, dass der Schlüssel nicht gesetzt sein darf. Ein Fehlschlag sagt, was der Bereich tatsächlich enthält, denn die übliche Ursache ist ein Tippfehler: `flow context of "Line 3" (t1): cuont: not set; it holds count`.

Ein Test sieht nie die echten Zugangsdaten. Er läuft mit denen, die er nennt, und das macht einen Test sicher zum Einchecken. Sie erreichen einen Knoten genau so, wie es die echten täten. Das Passwort einer HTTP-Anfrage erscheint im `Authorization`-Header, den sie gesendet hätte, und eine InfluxDB-Konfiguration, die ohne Token nicht startet, startet mit dem des Tests. Ein Knoten, der ein Passwort über `ew_credentialFiles` aus einer eingehängten Datei liest, bekommt stattdessen die Zugangsdaten des Tests für dieses Feld, denn ein Test liest nichts von der Platte. Er bekommt eine leere, wenn der Test keine nennt.

Der Kontext liegt für einen Test im Speicher, nie in der Zustandsdatenbank. Ein Test liest daher nichts, was die laufenden Flows hinterlassen haben, und hinterlässt ihnen nichts. Ein Fixture ist YAML im Test, keine Datei, die eine Datenbank vortäuscht.

## Nichts verlässt den Test

Ein Test, der Ihr MQTT Out echt ausführte, würde an den Broker der Anlage veröffentlichen, und dann ist es ein Deploy und kein Test. Darum bekommt unter einem Test jeder Knoten, der mit der Welt außerhalb des Prozesses spricht, einen Stellvertreter. Das umfasst MQTT ein und aus, HTTP in, Antwort und Anfrage, PostgreSQL, InfluxDB, TCP und UDP ein, aus und Anfrage, WebSocket ein und aus samt dem Listener und Client dahinter, die Dateiknoten, `exec`, `scan` und `netinfo`.

Der Knoten erledigt weiterhin seine ganze Arbeit bis direkt an den Draht. Das MQTT Out ermittelt weiterhin Topic, QoS und Bytes. Die HTTP Request rendert weiterhin die URL, baut den Body und folgt Weiterleitungen, und der PostgreSQL-Knoten baut weiterhin das SQL und seine Parameter. Dann übergibt er das an den Stellvertreter, der es aufzeichnet und mit dem antwortet, was der Test vorgegeben hat. Ohne Vorgabe ist die Antwort nichts und Erfolg: keine Zeilen, ein leeres 200, ein Befehl, der mit 0 endete. Die Quellen (MQTT In, HTTP In, TCP und UDP In, WebSocket In, Watch) abonnieren, lauschen und pollen nicht, also kommt an, was der Test einspeist.

```yaml
  - name: the limit comes from the database and the alarm goes to the broker
    inject:
      - node: reading
        msg: {topic: "3", payload: 92.5}
    replies:
      - node: lookup limit                   # a PostgreSQL query
        reply: {rows: [{limit_c: 90}]}
      - node: maintenance api                # an HTTP Request
        reply: {statusCode: 503, payload: {error: down for maintenance}}
      - node: historian                      # InfluxDB, and it's down
        error: connection refused
    expect:
      - node: lookup limit
        sent: {query: "select limit_c from limits where line = $1", params: ["3"]}
      - node: to the plant                   # an MQTT Out
        sent: {topic: line3/alarm, payload: HIGH, qos: 1, retain: true}
      - node: errors
        error: connection refused
```

**`sent`** ist das, was der Knoten gesendet hätte, abgeglichen wie `msg`. **`replies`** legt fest, was zurückkommt. Die erste für einen Knoten aufgeführte Antwort beantwortet seinen ersten Aufruf und die nächste seinen zweiten, während die letzte weiter antwortet, sodass „es antwortete, dann hörte es auf“ zwei Zeilen sind. **`error`** lässt den Aufruf so scheitern wie das Echte, sodass der Weg, den Ihr Flow bei einem ausgefallenen Historian nimmt, getestet wird, bevor der Historian je ausfällt.

| Knoten | `sent` | `reply` |
|---|---|---|
| MQTT Out | `topic`, `payload`, `qos`, `retain` | |
| HTTP Request | `method`, `url`, `headers`, `payload` | `statusCode` (200), `headers`, `payload` |
| HTTP Response | `statusCode`, `headers`, `payload` | |
| PostgreSQL | `query`, `params` | `rows` bei einer Abfrage, `rowCount` bei einem Insert |
| InfluxDB | `line`, das Line Protocol | |
| TCP Out, UDP Out | `host`, `port`, `payload` (`session` beim Antworten) | |
| TCP Request | `host`, `port`, `payload` | `payload`, gelesen, wie der Knoten eine echte Antwort liest |
| WebSocket Out | `payload` (`session` beim Antworten) | |
| File | `filename`, `action`, `payload` | |
| File In | `filename` | `payload`, der Inhalt |
| exec | `command`, `args` | `stdout`, `stderr`, `code` (0) |
| scan | `range`, `ports` | `devices` |
| netinfo | | `interfaces` |

Einiges gehört zur Box und nicht zum Flow, daher überlässt ein Test es dem Deploy. Das sind die `exec`-Allowlist, die Pfad- und Discovery-Bereiche und die Zertifikate in einer `tls-config`. Unter einem Test läuft, öffnet, prüft oder wählt nichts, also gibt es nichts, was sie einhegen oder verschlüsseln müssten. Das Deploy beantwortet sich weiterhin vor allen auf der Box, auf der es landet.

Der Nachweis ist ein Test, der jeden dieser Knoten auf einen TCP-Port, einen UDP-Port und ein Verzeichnis richtet, die der Test hält. Er schickt einen Messwert durch alle und prüft, was jeder gesendet hätte, Byte für Byte. Dann zählt er: null Verbindungen, null Datagramme, keine geschriebenen Dateien, nichts ausgeführt. Ein Knoten, der nach außen greift und keinen Stellvertreter hat, wird mit Namen abgewiesen, bevor etwas läuft. Der Palette-Test schlägt fehl, wenn jemand einen hinzufügt.

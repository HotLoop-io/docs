---
title: "Nachrichten-Trace"
description: "Klicken Sie auf eine Debug-Meldung, sehen Sie ihren Weg, spielen Sie sie im Entwurf ab, machen Sie einen Test daraus, senden Sie Spans an OpenTelemetry."
---

Um 2 Uhr nachts geht ein Wert schief, und die Debug-Seitenleiste nennt Ihnen den Wert. Sie sagt nicht, welcher der neun Knoten auf dem Weg ihn verändert hat, wie lange der langsamste ihn festhielt oder wie er beim Eintritt aussah. Der alte Weg: Debug-Knoten im Flow verteilen, deployen, warten, bis es wieder passiert, und sie wieder entfernen.

Deshalb bekommt jede Nachricht, die in den Flow eintritt, einen Trace. Jede Debug-Nachricht in der Seitenleiste hat eine Schaltfläche **Trace**. Ein Klick beleuchtet auf der Arbeitsfläche den Weg, den diese Nachricht genommen hat: Die durchlaufenen Knoten und Leitungen leuchten, alles, was sie nie berührt hat, ist abgedunkelt. Jeder Knoten zeigt, wie lange er die Nachricht hatte (`8.3 µs`, oder `8.3 µs ×3`, wenn er drei Teile davon verarbeitet hat). Das Trace-Panel daneben listet jeden Hop der Reihe nach auf, mit der Nachricht so, wie der Knoten sie bekam. Klicken Sie auf eine Zeile, und Sie sind am Knoten. Ein fehlgeschlagener Hop ist rot, der Fehler steht darunter.

Er folgt der Nachricht, wohin sie tatsächlich geht:

- **Durch eine Aufteilung.** Aus einer Messung werden drei. Alle drei stehen im Trace, an jedem Knoten nach der Aufteilung jeweils als eigener Hop.
- **Durch eine Zusammenführung.** Der Hop nach einem Join hat alle Nachrichten als Eltern, die der Join aufgenommen hat, nicht nur die zuletzt eingetroffene. Die drei Zweige, die ihn gespeist haben, leuchten alle.
- **Durch einen Subflow.** Die Knoten darin laufen als Kopien mit eigenen IDs, deshalb werden die Hops unter diesen IDs festgehalten. Die Arbeitsfläche beleuchtet die Subflow-Instanz, weil das der Knoten auf dem Tab ist, den Sie ansehen.
- **In einen Catch.** Der fehlgeschlagene Knoten trägt den Fehler an seinem Hop. Der Catch, der ihn aufgefangen hat, ist der nächste Hop und als durch einen Fehler erreicht markiert.

Der Trace reist mit der Nachricht, steckt aber nicht in ihr. Kein Flow kann ihn lesen oder mit `msg = {...}` zerstören. Er taucht nie in einem Debug-Knoten, einem Test oder einem Payload auf der Leitung auf.

## Er kann nicht wachsen

Das läuft auf der Linie, die es überwacht, also ist jede Richtung begrenzt, und die Grenzen stehen unter `trace:` in der [Konfiguration](/de/flow/configuration/):

| Grenze | Standard |
|---|---|
| Gespeicherte Traces, die neuesten | 256 |
| Hops, die ein Trace behält, damit eine Schleife sich nicht endlos aufschreiben kann | 512 |
| Größte Nachricht, von der ein Hop eine Kopie behält | 16 KiB |
| Alles zusammen, grob gezählt, das Älteste wird zuerst vergessen | 16 MiB |
| Neue Traces pro Sekunde | 1,000 |

Eine Nachricht über 16 KiB behält ihre Zeiten und wird als zu groß für die Anzeige markiert; sie lässt sich weder wiederholen noch in einen Test verwandeln. Ab 1,000 neuen Traces pro Sekunde bleibt der Rest der Nachrichten dieser Sekunde ohne Trace. Sonst würde ein Sensor, der hunderttausendmal pro Sekunde sendet, für jede einzelne einen Trace bezahlen. Eine übersprungene Nachricht oder eine, deren Trace verdrängt wurde, solange sie noch unterwegs war, bleibt für den Rest ihrer Reise ohne Trace. Mittendrin einen neuen Trace zu beginnen, würde den Puffer nur mit Schwänzen von Reisen füllen, deren Köpfe fehlen. Alles wird auf `/metrics` gezählt, sodass Sie sehen, wann es passiert.

Der Dauertest: **eine Million Nachrichten durch fünf Knoten, 2026-10-18**, auf derselben Maschine wie [die Zahlen oben](/de/flow/overview/#die-zahlen). Heap nach erzwungener GC, gemessen alle hunderttausend Nachrichten:

| Tracing | Heap, an jedem Prüfpunkt | Nachrichten pro Sekunde |
|---|---|---|
| Tracing aus | **1.3 MiB** | 192,596 |
| Tracing jeder Nachricht (`perSecond: 0`) | **2.7 MiB** | 115,770 |
| Standardgrenzen | **4.0 MiB** | 195,199 |

Es ist an allen zehn Kontrollpunkten dieselbe Zahl. Der Tracer hielt vom ersten bis zum letzten Kontrollpunkt 808,448 Bytes in 256 Traces, vergaß unterwegs 999,744 der Million und kam nie in die Nähe seiner 16 MiB. Jede Nachricht zu tracen kostet aber etwas: Diese Kette fiel von 192k pro Sekunde auf 116k. Deshalb gibt es die Standardgrenze. Bei 1,000 Traces pro Sekunde ist der Aufwand nicht messbar, und darunter belegt ein Trace etwa 3 KB. Wenn Sie trotzdem jede Nachricht wollen, setzen Sie `perSecond: 0` und lesen Sie die erste Zeile dieser Tabelle, bevor Sie entscheiden. Reproduzieren Sie es mit:

Wenn der Heap nicht mehr flach bleibt, schlägt der Test fehl.

## In einen Entwurf abspielen

Sie haben den falschen Wert gefunden, glauben die Lösung zu kennen und einen Knoten auf der Arbeitsfläche geändert. Deployen Sie nicht, um es herauszufinden. **Replay into draft** nimmt die Nachricht, die den Trace gestartet hat, und spielt sie in den Flow ein, so wie er gerade auf Ihrer Arbeitsfläche steht, deployt oder nicht. Es zeigt Ihnen, wo die Nachricht landet, verglichen mit dem, wo sie beim ersten Mal gelandet ist.

„Landet" meint die Stellen, an denen die Nachricht angehalten hat: ein Debug-Knoten, ein MQTT Out, ein Switch, der nichts getroffen hat, oder ein Join, der noch wartet. Für jede Stelle sagt der Vergleich, dass sie gleich ist oder welche Eigenschaften sich geändert haben (`payload: "HIGH" -> "CRITICAL"`). Er sagt auch, wenn das Original dort geendet hat und die Wiederholung nicht, oder umgekehrt. Der Weg der Wiederholung leuchtet auf der Arbeitsfläche, sodass Sie sehen, wohin der Entwurf sie geschickt hat. **Back to the original trace** bringt den ersten zurück.

Er läuft wie ein [Flow-Test](/de/flow/tests/), in einem Kindprozess mit der echten Runtime und den echten Knoten. Der Grund ist auch derselbe: Ihr Entwurf startet jeden Knoten darin, und nichts darin kann die Anlage berühren. Ein Knoten, der einen Webdienst aufgerufen hätte, antwortet deshalb mit nichts, und ein Flow, dessen Ausgabe von einer Antwort abhängt, zeigt sich als Unterschied. Das ist das ehrliche Ergebnis: Er tut nie so, als hätte er mit einer SPS gesprochen, mit der er nie gesprochen hat.

## Ein Trace wird zum Test

**Make test** im Trace-Panel entwirft aus dem ganzen Trace einen [Flow-Test](/de/flow/tests/#tests-aus-dem-editor). Er gibt die auslösende Nachricht an der Quelle ein, über die sie hereinkam, und erwartet an jeder Stelle, an der sie endete und die ein Test beobachten kann, das, was dieser Knoten bekam. Es sind dieselben zwei Klicks wie bei einem Test aus einer Debug-Nachricht, und für knifflige Flows besser, weil ein Trace sich jedes Ende merkt, das eine Nachricht erreicht hat. Eine Aufteilung in drei Debug-Knoten sind drei Erwartungen, wo eine Debug-Nachricht eine war.

Wenn es nicht geht, sagt er warum. Ein Trace, der in einem Subflow, am zweiten Ausgang einer Quelle oder mit einer zu großen Nachricht begann, lässt sich nicht so wiederherstellen, wie ein Test es braucht. Eine Nachricht, die ein Switch verworfen hat, endet nirgends, wo ein Test zusehen kann, und wird deshalb abgelehnt. Ein leerer Test würde bestehen, ohne etwas zu prüfen.

## OpenTelemetry

Richten Sie ihn auf einen Collector, und jeder Hop geht als Span hinaus:

```yaml
trace:
  otlp:
    endpoint: http://collector:4318   # OTLP over HTTP; /v1/traces is added
    headers: {x-api-key: ...}         # if the collector wants one
    serviceName: hotloop-flow
```

Ein Trace ist ein OpenTelemetry-Trace und ein Hop ein Span. Der Hop, der die Nachricht gesendet hat, ist sein Parent. Der Span eines Joins hat den ersten als Parent und die übrigen als Links. Jeder Span trägt die Knoten-ID, den Knotentyp, die Nachrichten-ID, wie viele Nachrichten der Knoten weitergeschickt hat und den Ausgangsport, über den er erreicht wurde. Ein Fehler ist ein Span mit Fehlerstatus. **Die Nachrichten bleiben bei Ihnen.** Ein Payload sind die Daten einer Anlage und ein Collector der Server eines anderen, deshalb verlässt nur die Form der Reise und ihr Timing das Haus.

Er spricht OTLP/HTTP mit der JSON-Kodierung, die die Spezifikation definiert, von Hand in einer Datei geschrieben. So muss das OpenTelemetry-SDK mit Protobuf und gRPC nicht eingebunden werden, nur um denselben einen POST zu senden. Das Binary hat ein Größenbudget, und das geben wir dafür nicht aus. Ein handgeschriebener Client muss auf die einzige Art bewiesen werden, die zählt: Er liest zurück, was der Collector als empfangen meldet. Jede Span-ID, jeder Parent, Link, Name, jedes Attribut und jeder Fehlerstatus muss übereinstimmen. In diesem Test gibt es nirgends einen Mock. Ist der Collector down, verwirft der Export die Spans und zählt sie, und der Flow merkt nichts. Dass `hotloop_flow_otlp_spans_failed_total` über null steigt, ist Ihr Hinweis.

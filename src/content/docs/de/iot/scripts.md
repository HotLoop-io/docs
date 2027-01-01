---
title: "Skripte"
description: "Einen Ablauf einmal schreiben, benennen und aus Regel, Bildschirm oder MCP starten. Der Probelauf geht durchs echte Schreib-Gate, bevor sich etwas bewegt."
---

Jedes Werk hat eine Handvoll Abläufe, die es jedes Mal genau gleich ausführt. Der CIP-Zyklus, die Linienspülung und das Umrüsten auf Produkt B sind drei davon. An dem Tag, an dem eine vierte Automatisierung eine Kopie bekommt und nur drei die Korrektur, rächt sich das. Also schreiben Sie den Ablauf einmal, geben ihm einen Namen, und alles, was ihn braucht, ruft ihn unter diesem Namen auf:

* Ein Bediener, vom Bildschirm Skripte.
* Eine Regel, mit einem `call_script`-Schritt.
* Ein Agent, mit `run_script`.
* Alles Beliebige, über `POST /api/services/script/turn_on`.

Ein Skript spricht die Sprache der Automatisierungen und läuft auf demselben Ablaufwerk wie die Aktionen einer Regel. Jeder Schreibzugriff, den es ausführt, läuft über Safe writes. Es hat keine Hintertür und hatte nie eine.

## Ein Skript ist eine benannte Abfolge mit typisierten Eingaben

```json
{
  "id": "cip_cycle",
  "name": "CIP cycle",
  "description": "Caustic wash, rinse, done. Tank must be empty.",
  "fields": [
    {"name": "minutes", "label": "Wash time", "type": "number", "min": 5, "max": 60, "step": 5, "unit": "min", "required": true},
    {"name": "circuit", "type": "select", "options": ["tank_1", "tank_2"], "default": "tank_1"}
  ],
  "sequence": [
    {"type": "condition", "params": {"expression": "float(states['sensor.cip_tank_level']) < 5"}},
    {"type": "call_service", "params": {"entityId": "switch.cip_pump", "service": "switch.turn_on"}},
    {"type": "delay", "params": {"seconds": 5}},
    {"type": "wait", "params": {"expression": "float(states['sensor.cip_return_temp']) > 70", "timeoutSec": 900}},
    {"type": "log_event", "params": {"message": "CIP on {{ vars.circuit }} for {{ vars.minutes }} minutes"}},
    {"type": "call_service", "params": {"entityId": "switch.cip_pump", "service": "switch.turn_off"}}
  ],
  "mode": "skip",
  "maxRuntimeSec": 1800
}
```

* **`id`** besteht aus Kleinbuchstaben, Ziffern und Unterstrichen und beginnt mit einem Buchstaben. Sie ist auch die Objekt-ID seiner Entität, diese hier ist also `script.cip_cycle`, und sie ändert sich nie.
* **`fields`** sind das, was ein Lauf entgegennimmt. Es sind dieselben typisierten Eingaben wie überall in HotLoop:
  * `number` mit `min`, `max`, `step` und `unit`.
  * `text` mit `max_length` und `pattern`.
  * `boolean`.
  * `select` mit `options`.
  * `entity` mit den `domain`s, die sie annimmt.
  * `duration` (Sekunden oder `90s`, `1h30m`).
  * `alarm` und `tag`.

  Jedes Feld kann `required` sein oder einen `default` haben. Ein Standardwert, den sein eigenes Feld ablehnen würde, wird beim Speichern abgelehnt. Ein Schritt liest ein Feld als `vars.<name>`.
* **`sequence`** ist die ganze Sprache der Automatisierungen, und [Automatisierungen](/de/iot/automations/) hat jeden Schritt. Die Schrittarten sind:
  * `call_service`, `write_tag`, `condition`, `wait` und `stop`.
  * `call_script`, `set_variable`, `delay`, `log_event` und der Rest.
* **`mode`** und **`maxRuntimeSec`** stehen unten.

Ein Skript wird beim Speichern kompiliert, wie eine Regel. Beim Speichern abgelehnt wird all dies:

* Ein Schritt, der sich nicht dekodieren lässt.
* Ein Ausdruck, der sich nicht kompilieren lässt.
* Ein Warten, das länger ist, als ein Lauf dauern kann.
* Ein Feld, das keinen Sinn ergibt.

Sie erfahren es im Editor und nicht um 3 Uhr nachts, wenn die Pumpe mitten in einer Wäsche steht.

## Felder werden geprüft und nie korrigiert, der Wert ist also der, den jemand eingegeben hat

Bevor der erste Schritt läuft, prüft HotLoop, was dem Lauf übergeben wurde, gegen die Felder. Jeder Wert muss einer sein, den sein Feld annimmt, und jedes Pflichtfeld muss da sein. Ein Feld, das das Skript nicht hat, ist ein Fehler und nichts, was stillschweigend ignoriert wird.

**Ein Wert wird nie zurechtgerückt.** Das wird abgelehnt und nicht korrigiert:

* 70 Minuten bei einem Feld mit dem Maximum 60 werden abgelehnt und nicht auf 60 gekürzt.
* `"12"` für eine Zahl wird abgelehnt und nicht geparst.
* 12,5 bei einer Schrittweite von 5 wird abgelehnt und nicht gerundet.

Der Wert, der weiter zum Befehl an die Anlage geht, ist genau der, den jemand eingegeben hat, oder es läuft gar nichts. Ein abgelehnter Lauf hinterlässt keinen Lauf, denn nichts hat begonnen.

## Ein Skript vom Bildschirm, einer Kachel, der API, einer Regel oder einem Agenten ausführen

| Von | Wie | Benötigt |
|---|---|---|
| Der Bildschirm Skripte | **Ausführen** auf der Karte, das Formular ausfüllen | `scripts.run` |
| Seine Entität | **Ausführen** auf der Kachel oder `POST /api/services/script/turn_on` mit den Feldern als Daten | `scripts.run` |
| Die API | `POST /api/scripts/{id}/run` mit `{"fields": {...}, "reason": "..."}` | `scripts.run` |
| Eine Regel | ein `call_script`-Schritt | das Recht der Regel selbst |
| Ein Agent | `run_script` über MCP | MCP-Schreibzugriffe an |

Bediener führen Skripte aus, und Administratoren schreiben sie. Den CIP-Zyklus auszuführen ist der Zweck des Knopfes. Zu entscheiden, welche Ventile der CIP-Zyklus öffnet, ist die Entscheidung eines Ingenieurs und bleibt es.

Ein Lauf antwortet, sobald er gestartet ist, mit seiner ID. Bitten Sie ihn um `wait`, und er antwortet, wenn er endet. Die Antwort trägt sein Ergebnis und den Verlauf jedes Schritts. **Stop** bricht jeden Lauf des Skripts dort ab, wo er ist, in jedem Prozess, auch ein Warten oder eine Verzögerung. Nutzen Sie `POST /api/scripts/{id}/stop` oder `script.turn_off`. Was ein Schritt schon geschrieben hatte, bleibt geschrieben. Das Rückgängigmachen ist ebenfalls ein Schreibzugriff, ohne dass jemand darum gebeten hätte, auf eine Anlage, die sich schon bewegt hat. Das ist die Entscheidung des Bedieners, nicht unsere.

## Jeder Schreibzugriff geht durch das Gate

Ein Skript läuft als **`script:<id>`**. Jeder Schreibzugriff, jeder Dienstaufruf und jede Protokollzeile trägt das als Akteur. Jeder Schreibzugriff wird dagegen in `GET /api/writes` protokolliert, abgelehnt oder nicht. Die **Quelle** ist, wer den Lauf gestartet hat: `ui` vom Bildschirm, `automation` von einer Regel, `mcp` von einem Agenten.

Das ist wichtig, weil das Gate nach der Quelle entscheidet, ein von einem Agenten gestartetes Skript schreibt also als `mcp`. Bei ausgeschaltetem `HOTLOOP_ALLOW_WRITES` wird jeder seiner Schreibzugriffe abgelehnt. Das `write_tag` des Agenten selbst würde auch abgelehnt. `run_script` und das `script.turn_on` eines Agenten lehnen in diesem Fall von vornherein ab. Sie führen kein Skript aus, dessen Schreibzugriffe alle abprallen werden.

Der Lauf hält fest, wer ihn angefordert hat (`actor`), wie (`source`) und was ihn aufgerufen hat (`parent`: `automation_run:812`, `script_run:77`). Sie können von einem Schreibzugriff zurück zur Regel, zum Skript und zur Person oder zum Agenten dahinter gehen.

## Ein Skript gegen das laufende Werk prüfen, bevor Sie es ausführen

Nutzen Sie `POST /api/scripts/{id}/run?dry_run=true`, **Check first** in der Lauf-Schublade oder `run_script` mit `dryRun`. Die Felder werden genauso geprüft. Dann wird jeder Schritt gegen das Werk so durchlaufen, wie es gerade ist:

* Jedes `write_tag` und `call_service` wird den eigenen Prüfungen von Safe writes vorgelegt. Das ist derselbe Code, den der echte Schreibzugriff ausführt. Ein Probelauf kann also nichts bejahen, was der echte Schreibzugriff ablehnen würde. Nichts wird geschrieben und nichts protokolliert.
* Eine `condition` wird jetzt ausgewertet, und eine falsche beendet den Durchlauf dort, wo sie den Lauf beenden würde.
* Ein `set_variable` wird gebunden, damit die Schritte danach sehen, was sie sehen würden.
* Ein `call_script` durchläuft das aufgerufene Skript, mit seinen Schritten unter dem Aufruf nummeriert (`3.1`, `3.2`).
* Ein `wait`, ein `delay` und alles, was in keine Anlage schreibt, ist `not_checked`. Beispiele sind eine Nachricht, ein HTTP-Aufruf und ein ausgelöster Alarm. Ein Probelauf wartet keine fünfzehn Minuten, um Ihnen zu sagen, was der Tank dann anzeigt.

Der erste Schreibzugriff, der abgelehnt würde, beendet den Durchlauf, denn er würde den Lauf beenden. Die Antwort sagt es in den Worten des Gates: `step 2 (call_service): cip/pump: this tag is not marked writable`.

Ein sauberer Probelauf ist ein Hinweis und kein Versprechen. Ein Gerät kann ausfallen, und jemand kann ein Tag entschärfen. Ein Warten gibt dem Werk alle Zeit, die es braucht, um es sich zwischen Ihrer Prüfung und dem Schritt anders zu überlegen.

## Lauf-Modi entscheiden, was ein zweiter Lauf tut

Der Modus sagt, was ein Lauf anfordert, während ein anderer Lauf desselben Skripts läuft. Er verwendet dieselben Worte wie eine Regel, mit einem Unterschied.

| Modus | Ein zweiter Lauf |
|---|---|
| `skip` | abgelehnt, `409`, und ein Lauf `skipped` im Verlauf, der sagt, warum. **Der Standard**, und die richtige Antwort für alles, was Anlagen ansteuert |
| `queue` | wartet, bis er dran ist, und startet, wenn der vor ihm beendet ist. Nur eine Stelle tief: Ein dritter wird abgelehnt |
| `restart` | bricht den laufenden dort ab, wo er steht, und startet, sobald er gestoppt ist. Zwei Läufe überlappen sich nie |
| `parallel` | läuft nebenher |

Die Warteschlange einer Regel verwirft den älteren wartenden Lauf stillschweigend, und die Warteschlange eines Skripts lehnt den neueren laut ab. Eine Regel wird von einem Auslöser gefeuert, dem das egal ist. Jemand oder etwas fordert ein Skript an und kann auf die Antwort warten. „Ihr Lauf hat stillschweigend nie stattgefunden“ ist keine Antwort.

Ein `call_script`-Schritt, der auf ein beschäftigtes Skript wartet, schlägt fehl (`script busy`). Ein Schritt, der nicht wartet, vermerkt es im Verlauf und macht weiter. Alles, was er je tun sollte, war, das Skript zu starten.

`maxRuntimeSec` begrenzt einen Lauf und beträgt fünf Minuten, wenn es null ist. Ein Lauf, dem sie ausgehen, ist `timed_out`. Das gilt zwischen Schritten und mitten in einem Warten.

## Skripte, die Skripte aufrufen, enden vor einer Schleife

Ein `call_script`-Schritt führt ein Skript aus einer Regel oder einem anderen Skript aus. Mit `wait` übernimmt der Schritt das Ergebnis des Skripts als sein eigenes. Das Skript ist Teil des Laufs, der es aufgerufen hat. Brechen Sie den Aufrufer ab oder lassen Sie ihm die Zeit ausgehen, und das Skript, auf das er wartet, stoppt ebenfalls. Ohne `wait` wird das Skript gestartet und sich selbst überlassen.

Zwei Grenzen halten ein Skript aus einer Schleife:

* **Ein Skript, das sich selbst aufrufen würde, wird beim Speichern abgelehnt**, direkt oder über eine beliebige Kette anderer Skripte. Die Ablehnung lautet `script b would call itself: b calls a calls b`. Dasselbe gilt für eine Bearbeitung, die eine Schleife schließt.
* **Fünf tief, zur Laufzeit.** Ein sechstes Skript in einer Kette lässt den Schritt scheitern, der es aufgerufen hätte, und die Kette mit ihm. Eine Schleife kann am Speichern vorbeikommen, wenn zwei Prozesse zwei Hälften davon im selben Moment speichern. Der Lauf fängt sie ab. Ein Skript, das schon in seiner eigenen Kette läuft, wird abgelehnt und nicht ein zweites Mal ausgeführt.

## Jedes Skript ist eine Entität, die Sie sehen, ausführen und als Auslöser nutzen können

Jedes Skript ist eine Entität, `script.<id>`, Plattform `script`. Ihr Zustand ist `on`, solange ein Lauf davon läuft, in irgendeinem Prozess, und `off`, wenn keiner läuft. Ihre Attribute tragen ihren `mode`, ihre `fields` und wie viele Läufe gerade laufen (`current`). Sie sagen auch, wann es zuletzt gestartet wurde und wie das endete.

Die Entität steht auf dem Bildschirm Entitäten mit einem **Run**-Knopf, in `list_entities` über MCP und in `/api/states`. Eine Regel kann einen Zustandsauslöser darauf haben: „Wenn der CIP-Zyklus ausgeht, protokolliere die Charge.“ Ein Skript zu löschen macht seine Entität zur Waise, so wie das Löschen einer Alarmdefinition. Ein Administrator löscht die Waise, wenn sich nichts mehr darauf bezieht.

## Der Laufverlauf zeigt, wer was ausgeführt hat und wie es endete

Jeder Lauf ist eine Zeile in `script_runs`. Die Zeile hält fest, wer ihn ausgeführt hat und wie, und die Felder, die ihm nach der Prüfung übergeben wurden. Sie enthält den Verlauf jedes Schritts, mit aufgelösten Eingaben und nicht mit Vorlagen. Sie enthält auch, wie der Lauf endete und warum.

Sie lesen ihn über `GET /api/scripts/{id}/runs` und die Lauf-Schublade. Das [Logbuch](/de/iot/logbook/) zeigt Skriptläufe als Art `script`. Es findet sie über die Entität des Skripts oder über alles, worin ein Lauf geschrieben hat. Der Verlauf behält die neuesten 500 Läufe jedes Skripts, dieselbe Grenze, die Automatisierungsläufe haben.

Die Zeile eines Laufs wird vor seinem ersten Schritt geöffnet und nach seinem letzten abgeschlossen. Wenn der Prozess stoppt, bricht er jeden laufenden Lauf dort ab, wo er ist, und vermerkt `cancelled: interrupted by restart`. Ein Absturz kann einen Lauf abschneiden, ohne dass jemand übrig ist, der seine Zeile abschließt. Das Gateway markiert diesen Lauf beim nächsten Start genauso.

**Nichts setzt einen Lauf fort.** Einen CIP-Zyklus eine Stunde später, ungefragt, ab Schritt vier weiterzuführen ist schlimmer, als zu sagen, dass er gestoppt hat. Das Werk hat sich weiterentwickelt.

## Mehr als ein Prozess führt Skripte aus, und alle sind sich einig

Das Gateway und ein `--mcp-stdio`-Prozess daneben (oder zwei Pods mitten in einem Rollout) führen beide Skripte aus. Der Zustand eines Laufs liegt in der Datenbank, und jeder Prozess hört auf Änderungen an `hotloop_script`. Daher gilt:

* Ein in einem Prozess gestartetes Skript zeigt in der Entität jedes Prozesses `on`.
* Ein auf einem Pod gespeichertes Skript ist das Skript auf dem anderen. Seine Läufe dort werden abgebrochen, wenn sich seine Schritte geändert haben.
* **Stop** stoppt jeden Lauf davon, in jedem Prozess.

Ein Lauf-Modus wird je Prozess geführt. Zwei Prozesse können im selben Augenblick je einen Lauf eines `skip`-Skripts starten. Wenn der Helfer eines Agenten und der Bildschirm des Bedieners in derselben Sekunde einen Ablauf ausführen, entscheidet Ihr Team, was geschieht. Keine Sperre von uns regelt das.

## Skripte und ihre Läufe kommen mit jeder Sicherung zurück

`scripts` und `script_runs` sind in jeder Sicherung und kommen bei einer Wiederherstellung zurück, mit dem Verlauf. Ein Lauf, den die Sicherung mittendrin erwischt hat, kommt als `running` zurück. Er wird beim ersten Start wie jeder andere als `interrupted by restart` markiert. Siehe [Sicherung und Wiederherstellung](/de/iot/backup/).

## Berechtigungen für jede Skript-Route, nach Rolle

Jede Route, ihr Recht und ihre Antworten stehen in [der HTTP-API](/de/iot/api/#skripte).

| Recht | Betrachter | Bediener | Administrator |
|---|---|---|---|
| `scripts.read`: sie auflisten, ihre Läufe | ja | ja | ja |
| `scripts.run`: ausführen, Probelauf, stoppen, `script.turn_on`/`turn_off` | nein | ja | ja |
| `scripts.write`: erstellen, bearbeiten, löschen | nein | nein | ja |

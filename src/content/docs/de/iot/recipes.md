---
title: "Sollwert-Rezepte"
description: "Die Sollwerte einer Produktsorte auf einmal angewendet: als Ganzes geprüft, als Ganzes abgelehnt, der Reihe nach geschrieben und vom Gerät zurückgelesen."
---

Jedes Werk hat irgendwo ein laminiertes Blatt mit den Zahlen für Sorte A: Zonentemperaturen, Liniengeschwindigkeit und Düsenspalt. Ein Bediener tippt sie einzeln ein. Jedes Werk kennt die Geschichte von der Nacht, in der eine davon falsch eingegeben wurde. Dasselbe gilt für das Umrüsten auf die 500-ml-Flasche und die Nachtabsenkung.

Ein Rezept hält diese Zahlen in HotLoop und sendet sie zusammen hinaus. Sie werden zuerst als Ganzes geprüft und der Reihe nach gesendet. Jede wird danach vom Gerät zurückgelesen, und jede steht im Protokoll. Jedes Rezept ist außerdem eine Entität, `scene.<id>`. Es ist für Anlagen gebaut, die jemanden verletzen können. Deshalb handelt der größte Teil dieser Seite davon, was passiert, wenn etwas schiefgeht.

## Ein Rezept ist eine Menge von Werten, in Reihenfolge, mit einer Prüfung für jeden

```json
{
  "id": "grade_a",
  "name": "Grade A",
  "description": "The 2pm run. Die at 210, line at whatever the order says.",
  "equipment_id": 7,
  "apply_permission": "recipes.apply",
  "params": [
    {"name": "speed", "label": "Line speed", "type": "number", "min": 0, "max": 400, "step": 10, "unit": "rpm", "required": true}
  ],
  "precondition": "states['input_boolean.line_ready'] == 'on'",
  "targets": [
    {"entity_id": "loop.line_02_die_tic", "service": "set_mode", "data": {"mode": "auto"}},
    {"entity_id": "loop.line_02_die_tic", "service": "set_setpoint", "data": {"value": 210}},
    {"entity_id": "number.line_02_speed", "service": "set_value", "data_expressions": {"value": "vars.speed"}},
    {"entity_id": "switch.line_02_heater", "service": "turn_on"},
    {"entity_id": "input_select.product", "service": "select_option", "data": {"option": "Grade A"}}
  ],
  "verify_sec": 10
}
```

* **`id`** besteht aus Kleinbuchstaben, Ziffern und Unterstrichen und beginnt mit einem Buchstaben. Sie ist die Objekt-ID seiner Entität, `scene.grade_a`, und ändert sich nie.
* **`equipment_id`** ist der Knoten des Anlagenbaums, zu dem das Rezept gehört, damit man es findet. Der Bildschirm Rezepte gruppiert danach. Lassen Sie sie bei einem Rezept für das ganze Werk weg.
* **`params`** sind das, was eine Anwendung entgegennimmt. Es sind dieselben typisierten Felder, die ein Skript hat. Die Typen sind `number` mit `min`, `max`, `step` und `unit`, dann `text`, `boolean`, `select`, `entity`, `duration`, `alarm` und `tag`. Ein Ziel liest eines als `vars.<name>` in einem Eintrag von `data_expressions`.
* **`precondition`** ist ein Ausdruck in der Sprache der Automatisierungen, der wahr sein muss, damit das Rezept startet. Lassen Sie ihn weg, gibt es keine.
* **`targets`** sind die Werte, **in der Reihenfolge, in der sie hinausgehen**. Jedes ist eine Entität, der Dienst, der sie setzt, und die Daten dieses Dienstes. Die Daten sind ein Wert (`data`) oder aus den Parametern berechnet (`data_expressions`). Es sind bis zu 200 möglich.
* **`verify_sec`** ist die Zeit, die jeder geschriebene Wert bekommt, um in einem Messwert des Geräts zu erscheinen. Sie reicht von 1 bis 600, der Standard ist 10.

### Ein Ziel setzt einen Wert, nie eine Aktion

Ein Rezept **setzt Werte**. Es nimmt die Dienste, die eine Anlage mit einem Wert zurücklassen:

| Domain | Dienste |
|---|---|
| `switch`, `input_boolean` | `turn_on`, `turn_off` |
| `number`, `input_number`, `input_counter` | `set_value` |
| `text`, `input_text` | `set_value` |
| `select`, `input_select` | `select_option` |
| `valve` | `set_position` |
| `motor` | `set_speed` |
| `loop` | `set_setpoint`, `set_mode` |

Ein Tastendruck, ein Motorstart, ein Zählerreset und ein Ventilstopp werden beim Speichern abgelehnt. Das sind Aktionen, keine Werte, und sie gehören in ein [Skript](/de/iot/scripts/). „Sorte A anwenden“ würde bei jeder Anwendung eine Reset-Taste drücken. Das meint niemand mit einem Rezept, und der Tag, an dem es mitten in einem Lauf passiert, ist der Tag, an dem Sie es merken. Toggle wird ebenfalls abgelehnt, denn ein Rezept, das einen Schalter umlegt, tut jedes zweite Mal das Gegenteil.

HotLoop prüft beim Speichern noch drei weitere Dinge:

* Die Entität eines Ziels muss existieren.
* Seine Ausdrücke müssen sich kompilieren lassen.
* Dieselbe Entität darf nicht zweimal vom selben Dienst gesetzt werden. Zwei Werte für eine Einstellung würden den Gewinner einer Reihenfolge überlassen, die niemand liest.

Der Modus eines Regelkreises und sein Sollwert sind zwei Einstellungen, und beide lassen sich setzen. Setzen Sie zuerst den Modus, denn ein Sollwert für Automatik bedeutet einem Regelkreis, der in Hand geblieben ist, nichts.

## Ein Rezept vom Bildschirm, einer Kachel, einer Regel, einem Skript oder einem Agenten anwenden

Sie wenden eines von jedem dieser Orte an, und jeder von ihnen tut genau das, was jetzt folgt:

* Der Bildschirm Rezepte.
* Die Kachel des Rezepts auf dem Bildschirm Entitäten.
* Der `apply_recipe`-Schritt einer Regel oder eines Skripts.
* `apply_recipe` von MCP.
* `POST /api/services/scene/turn_on`.

### 1. Als Ganzes geprüft, als Ganzes abgelehnt

Bevor ein einziger Wert irgendwohin geht, prüft HotLoop all das:

* Die Parameter werden gegen ihre Felder geprüft. **Ein Wert wird nie zurechtgerückt.** Die Zahl, die zum Werk geht, ist genau die, die jemand eingegeben hat, oder es geht nichts:
  * 450 bei einem Feld mit dem Maximum 400 wird abgelehnt und nicht auf 400 begrenzt.
  * `"250"` für eine Zahl wird abgelehnt und nicht geparst.
  * 255 bei einer Schrittweite von 10 wird abgelehnt und nicht gerundet.
* Die eigene Berechtigung des Rezepts, wenn es eine nennt (unten), und die MCP-Schreibschalter für einen Agenten.
* Die Vorbedingung, ausgewertet gegen das Werk, wie es jetzt ist.
* Jeder Datenausdruck. Einer, der scheitert, lässt das Rezept ablehnen, denn ein Ziel wird nie ohne den Wert gesendet, den es haben sollte.
* Nichts anderes in diesem Prozess schreibt gerade in eine seiner Entitäten (siehe Überlappung unten).
* **Jedes Ziel, gegen dieselben Prüfungen von Safe writes, auf die sein Schreibzugriff treffen wird, ohne dass etwas geschrieben oder protokolliert wird.** Die Prüfungen sind:
  * Schreibzugriffe sind eingeschaltet.
  * Das Tag ist beschreibbar.
  * Der Wert liegt im Bereich des Tags.
      * Die Entität ist aktiviert und nimmt den Wert an. Das umfasst ihre Schrittweite, ihre Optionen und einen Regelkreis in Hand für seinen Ausgang.
  * Das Gerät ist verbunden.

**Schlägt irgendetwas fehl, wird das ganze Rezept abgelehnt, und nichts wird geschrieben.** Sie bekommen nie die ersten zehn Ziele und dann eine Ablehnung. Sie bekommen jeden Grund, nicht nur den ersten, damit ein Bediener ein Rezept mit vierzig Zielen in einem Zug behebt. Jedes Ziel sagt, was es war: `would_write`, `refused` mit den Worten des Gates oder `not_sent`.

### 2. In Reihenfolge geschrieben, unter einer Aufruf-ID, und nie zurückgerollt

Dann gehen die Ziele der Reihe nach hinaus, jedes über Safe writes, und es gibt keine Hintertür. Jeder Schreibzugriff trägt die **Aufruf-ID** der Anwendung. Sie finden die ganze Anwendung mit `GET /api/writes?call=<id>`, im Audit-Protokoll neben jedem anderen Schreibzugriff.

Eine Prüfung kann bestehen, und der Schreibzugriff scheitert trotzdem einen Moment später. Eine SPS kann einen Schreibzugriff mit einer Ausnahme beantworten. Ein Kabel kann herausgetreten werden, oder jemand kann ein Tag zwischen Prüfung und Schreibzugriff entschärfen. **Das erste Ziel, das nicht durchgeht, stoppt die Anwendung.** Die danach werden nicht gesendet und sagen `skipped`.

**Nichts, was schon geschrieben wurde, wird rückgängig gemacht.** Das ist Absicht und folgt der Regel, der jeder Schreibzugriff von HotLoop folgt, denn das Rückgängigmachen ist selbst ein Schreibzugriff:

* Er wird gemacht, ohne dass jemand darum bittet.
* Er trifft eine Anlage, die sich schon bewegt hat.
* Er trifft in dem Moment, in dem etwas gerade bewiesen hat, dass sich das Werk nicht wie erwartet verhält.

So wird aus einem halb angewendeten Rezept eine völlig verwirrte Linie. Zu entscheiden, was zu tun ist, ist Aufgabe des Bedieners. Der Bediener bekommt genau die Informationen, um es zu tun:

```text
PARTIAL v3: 2 of 5 written before one failed, nothing undone
  1. set_mode loop.line_02_die_tic: written, verified
  2. set_setpoint loop.line_02_die_tic: written, verified
  3. set_value number.line_02_speed: failed: the device answered the write with an exception
  4. turn_on switch.line_02_heater: skipped
  5. select_option input_select.product: skipped
```

Jedes Ziel endet in einem von vier Zuständen:

* `written`.
* `failed`: Es ging hinaus, und das Gerät sagte nein oder nichts, sodass nicht bekannt ist, ob es angekommen ist.
* `not_sent`: Das Gate hat es im letzten Moment abgewiesen.
* `skipped`.

Die Anwendung ist `applied`, wenn jedes Ziel geschrieben wurde. Sie ist `partial`, wenn einige es wurden, und `failed`, wenn das erste es nicht wurde.

Der Bildschirm Rezepte bietet dann **Apply the remaining targets** an. Das ist eine neue Anwendung der Ziele, die nicht geschrieben wurden, mit derselben Version und denselben Parametern. Sie wird zuerst wieder als Ganzes geprüft und unter einer eigenen Aufruf-ID protokolliert. Ihr Elternteil ist `application:<id>`, sodass die beiden zusammen gefunden werden. Sie geschieht nie automatisch. Jemand sieht sich an, was passiert ist, behebt, was es gestoppt hat, und drückt den Knopf.

### 3. Zurückgelesen, denn geschrieben ist nicht dasselbe wie angenommen

Eine SPS kann einen Schreibzugriff annehmen, und ihre eigene Logik kann ihn im nächsten Zyklus überschreiben. Ein skaliertes Register kann 12,34 annehmen und 12,3 halten. Darum liest HotLoop nach dem letzten Schreibzugriff jeden geschriebenen Wert zurück:

* Bei einem Ziel auf einem Gerät akzeptiert es nur einen Messwert, der **nach dem Schreibzugriff** genommen wurde. Der Cache, der sich merkt, was das Gerät vorher sagte, kann nichts bestätigen.
* Es liest aus dem Zustand der Entität. Bei einem Ventil, einem Motor und einem Regelkreis liest es das Attribut, das der Dienst setzt, also eines dieser:
  * `current_position`, `speed`, `setpoint` oder `mode`.
* Eine Zahl stimmt überein, wenn sie innerhalb eines Millionstels ihrer selbst liegt. Ein Float-Register gibt 0,1 als 0,10000000149 zurück, was derselbe Sollwert ist. Alles andere stimmt genau überein.

Jedes geschriebene Ziel ist **`verified`**, sobald es zurückgelesen wird. Es ist **`unconfirmed`**, wenn das innerhalb von `verify_sec` nicht geschah, und die Zeile sagt, was stattdessen gelesen wurde:

```text
  3. set_value number.line_02_speed: written, unconfirmed (not confirmed within 10s: read back 240, not 250)
```

Unconfirmed erscheint auf dem Bildschirm Rezepte **bernsteinfarben**, nie grün. Es ist eine Warnung im Logbuch und im Systemprotokoll. Es ist kein Fehler, denn der Wert ging hinaus, das Gerät hat ihn angenommen, und die Anwendung ist weiterhin `applied`. Es ist ein Hinweis, hinzuschauen, weil das Gerät den Wert noch nicht gezeigt hat. Ein Helfer hält seinen eigenen Wert, ein Helfer-Ziel wird also direkt daraus verifiziert.

Die Antwort kommt zurück, sobald das Zurücklesen fertig ist, eine Anwendung eines Rezepts dauert also bis zu `verify_sec`.

## Zwei Rezepte schreiben nie gleichzeitig in denselben Sollwert

Zwei Rezepte, die ihre Schreibzugriffe auf denselben Sollwert verschränken, lassen ihn bei dem, was zuletzt ankam, und das ist niemandes Rezept. Darum hält eine Anwendung, solange sie schreibt und zurückliest, jede Entität, auf die sie zielt. Eine andere Anwendung, die irgendeine davon anvisiert, wird mit `409` abgelehnt. Die Ablehnung sagt, welches Rezept im Weg ist, warten Sie also darauf und wenden Sie dann an.

Die Sperre lebt im Prozess. Eine Anwendung vom Gateway und eine von einem `--mcp-stdio`-Prozess daneben halten sich nicht gegenseitig fern. Lassen Sie einen Schreiber laufen, oder halten Sie die Rezepte des Agenten und die der Bediener auf verschiedenen Anlagen.

## Jede Änderung an dem, was ein Rezept schreibt, ist eine neue Version, und eine Version ändert sich nie

Name, Beschreibung, Anlagenknoten und Berechtigung eines Rezepts gehören dem Rezept und ändern sich an Ort und Stelle. **Was es schreibt, ist eine Version, und eine Version wird nie geändert.** Andere Ziele, Parameter, eine Vorbedingung oder `verify_sec` zu speichern, legt die nächste Version an und macht sie zur aktuellen. Version 3 ist für immer genau das, was sie an dem Tag war, an dem sie gespeichert wurde. Jede Anwendung hält die Version und die Parameter fest, mit denen sie lief. Was letzten Dienstag ans Werk ging, lässt sich immer beantworten.

* Nur den Namen oder nur die Notiz zu ändern, erzeugt keine Version.
* Ein Speichern auf eine Version, die jemand anderes inzwischen ersetzt hat, wird mit `409` abgelehnt. Deren Änderung wird nie stillschweigend weggeworfen. Der Editor sendet die Version, die er bearbeitet hat.
* Sie können eine ältere Version anwenden, indem Sie sie in der Anwendungs-Schublade wählen oder `"version": 2` senden. Die Anwendung sagt, dass es Version 2 war.
* Die Schublade Versionen zeigt jede Version mit dem, der sie gespeichert hat, und seiner Notiz. Sie zeigt auch, was sich gegenüber der vorigen geändert hat, Ziel für Ziel.

Ein Rezept zu löschen löscht seine Versionen. Seine Anwendungen bleiben erhalten, denn sie sind das, was ans Werk gesendet wurde, und dieser Verlauf überdauert das Rezept.

## Eine laufende Linie erfassen, statt vierzig Ziele zu tippen

Niemand schreibt ein Rezept mit vierzig Zielen von Hand, wenn die Linie schon Sorte A fährt. **Capture** nimmt die Entitäten, die Sie wählen, und entwirft ein Rezept. Der Entwurf setzt jede auf das zurück, was sie gerade hält, in der Reihenfolge, in der Sie sie gewählt haben:

* Den Wert einer Zahl.
* Ein oder Aus eines Schalters.
* Die Option einer Auswahl.
* Die Stellung eines Ventils.
* Die Drehzahl eines Motors.
* Den Modus eines Regelkreises und dann seinen Sollwert.

Sie benennen den Entwurf, kürzen ihn, machen die Zahlen, die sich je Auftrag ändern, zu Parametern und speichern.

Eine Entität, deren Wert nicht bekannt oder nicht vertrauenswürdig ist, wird **abgelehnt und nicht erfasst**. Das betrifft einen Messwert mit einer anderen Qualität als gut, `unknown`, `unavailable` und eine deaktivierte Entität. Ein Rezept aus einem schlechten Messwert schreibt den schlechten Messwert bei jeder Anwendung zurück ins Werk.

## Bediener wenden Rezepte an, Ingenieure schreiben sie

Bediener wenden Rezepte an (`recipes.apply`), Administratoren schreiben sie (`recipes.write`), und alle lesen sie (`recipes.read`). Sorte A zu laden ist das, wofür der Bediener da ist. Zu entscheiden, was Sorte A ist, ist die Entscheidung eines Ingenieurs.

Ein Rezept kann eine eigene, engere Berechtigung nennen, etwa `"apply_permission": "recipes.apply.night_setback"`. Es anzuwenden verlangt dann auch diese Berechtigung, und die Bedienerrolle hat sie nicht. Fügen Sie sie der Berechtigungsliste jeder Person hinzu, die dieses Rezept anwenden darf:

```json
["recipes.read", "recipes.apply", "recipes.apply.night_setback"]
```

`recipes.apply.*` gewährt die jedes Rezepts, und ein Administrator hat alles.

Ein Benutzer ohne die Berechtigung wird abgelehnt, und **die Ablehnung wird festgehalten**. Sie steht mit seinem Namen im Verlauf des Rezepts, wie jede andere Anwendung. Die Szenen-Entität funktioniert genauso.

Ein Agent hat keine Berechtigungen eines Benutzers, also **wendet ein Agent nie ein Rezept an, das eine eigene Berechtigung nennt**. Er kann das Rezept lesen und fragen, ob es sich anwenden ließe, und die Antwort sagt, warum nicht.

## Eine Vorbedingung hält die richtigen Zahlen im falschen Moment auf

```json
"precondition": "states['input_boolean.line_ready'] == 'on' and float(states['sensor.line_02_die_temp']) < 250"
```

Die Vorbedingung steht in der Sprache der Automatisierungen. Wenn jemand auf Apply drückt, wertet HotLoop sie aus:

* Gegen das Werk, wie es in dem Moment ist.
* Mit den Parametern als `vars`.

Falsch lehnt das Rezept ab und sagt es. Die Vorbedingung schützt davor, die richtigen Zahlen im falschen Moment anzuwenden, und ist keine Verriegelung. Eine Verriegelung lebt in der SPS, wo sie auch dann noch funktioniert, wenn das Netzwerk es nicht tut.

## Ein Rezept aus einer Regel, einem Skript oder einem Agenten anwenden

Eine Regel oder ein Skript wendet eines mit einem `apply_recipe`-Schritt an (siehe [Automatisierungen](/de/iot/automations/)):

```json
{"type": "apply_recipe", "params": {"recipeId": "grade_a", "params": {"speed": 250}}}
```

Es wendet das Rezept als die Regel, `automation:<id>`, oder das Skript, `script:<id>`, an, mit der Quelle dieses Laufs bei jedem Schreibzugriff. Der Elternteil der Anwendung ist der Lauf. Der Schritt scheitert, sofern nicht jedes Ziel geschrieben wurde. Ein unbestätigter Wert lässt ihn nicht scheitern, und der Verlauf sagt `NOT confirmed by read-back`. Der Probelauf eines Skripts prüft auch das Rezept.

Über MCP decken drei Werkzeuge es ab:

* `list_recipes` zeigt jedes Rezept mit seinen Zielen und Parametern.
* `validate_recipe` fragt, ob eines jetzt angewendet werden könnte.
* `apply_recipe` wendet es an, mit einer **erforderlichen** Begründung.

Die Schreibzugriffe eines Agenten tragen die Quelle `mcp`, das Gate gilt also für jeden davon. Bei ausgeschalteten Schreibzugriffen (`HOTLOOP_ALLOW_WRITES`) wird `apply_recipe` abgelehnt, bevor irgendetwas geprüft wird. Siehe [Agentenzugriff](/de/iot/mcp/#rezepte).

## Jedes Rezept ist eine Entität, die Sie sehen, anwenden und als Auslöser nutzen können

Jedes Rezept ist eine `scene`-Entität. Ihr Zustand ist der Zeitpunkt ihrer letzten Anwendung, die etwas geschrieben hat, oder `unknown` vor der ersten. Ihre Attribute sagen, wie die neueste Anwendung verlief:

* `last_result`, `last_version`, `last_applied_by` und `last_application`.
* `unconfirmed`, wenn so viele Werte einer angewendeten nicht zurückgelesen wurden.

Ihre Kachel hat einen Apply-Knopf, und `scene.turn_on` wendet sie an, mit `params` und `version` in den Daten. Eine Regel kann auf ihren Zustand auslösen, der sich pro Anwendung, die etwas geschrieben hat, einmal bewegt. Ein Rezept zu löschen macht seine Entität zur Waise, so wie das Löschen eines Skripts.

## Der Verlauf hält jede Anwendung fest, Ablehnungen eingeschlossen

Jede Anwendung, abgelehnte eingeschlossen, ist eine Zeile von `recipe_applications`. Die Zeile hält das Rezept, die Version und die Parameter. Sie hält, wer es angewendet hat, von wo und warum. Sie hält auch die Aufruf-ID, was aus jedem Ziel wurde und ob zurückgelesen wurde.

Die Zeile wird vor dem ersten Schreibzugriff geöffnet und nach dem Zurücklesen abgeschlossen. Eine Anwendung, in deren Mitte der Prozess stirbt, sagt also trotzdem, dass sie begonnen hat. Der nächste Start des Gateways markiert sie als `failed`, `interrupted by restart`, mit Verweis auf ihre Aufruf-ID im Schreib-Audit. Nichts setzt sie fort.

Jede Anwendung ist eine Zeile im Systemprotokoll unter der Szene. Sie ist auch ein Eintrag im [Logbuch](/de/iot/logbook/), Art `recipe`, neben den Schreibzugriffen, die sie gemacht hat. Der Verlauf eines Rezepts behält seine neuesten 5000 Anwendungen.

## Jeder Prozess sieht jede Änderung

Jede Änderung an einem Rezept und jede Anwendung wird jedem Prozess an der Datenbank bekannt gegeben. Ein auf einem Pod gespeichertes Rezept ist das, das der andere anwendet. Eine Anwendung, die ein `--mcp-stdio`-Prozess macht, bewegt die Szenen-Entität des Gateways.

## Rezepte, Versionen und Anwendungen kommen mit jeder Sicherung zurück

Rezepte, jede Version und jede Anwendung sind in Sicherungen und kommen genau so zurück, wie sie waren. Eine Anwendung, die die Sicherung mittendrin erwischt hat, kommt als `applying` zurück. Sie wird beim ersten Start wie bei einem Absturz als `failed` markiert. Siehe [Sicherung und Wiederherstellung](/de/iot/backup/).

## Jede Rezept-Route in einer Tabelle

[Die HTTP-API](/de/iot/api/#rezepte) hat jede Route. Kurz:

| <span class="sr-only">Details</span> | <span class="sr-only">Details</span> |
|---|---|
| `GET /api/recipes` | jedes Rezept, sein aktueller Inhalt und seine letzte Anwendung |
| `POST /api/recipes` | eines anlegen, als Version 1 |
| `POST /api/recipes/capture` | ein Entwurf aus dem, was Entitäten jetzt halten |
| `PUT /api/recipes/{id}` | speichern; neuer Inhalt ist eine neue Version |
| `GET /api/recipes/{id}/versions` | jede Version, wie gespeichert |
| `POST /api/recipes/{id}/validate` | würde es jetzt angewendet? nichts wird geschrieben |
| `POST /api/recipes/{id}/apply` | anwenden: `200` angewendet, `409` abgelehnt, `502` teilweise oder fehlgeschlagen |
| `GET /api/recipes/{id}/applications` | jede Anwendung, Ablehnungen eingeschlossen |

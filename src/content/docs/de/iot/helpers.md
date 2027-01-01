---
title: "Helfer"
description: "Werte, die den Leuten im Werk gehören, etwa das Chargenziel oder die laufende Schicht: Schalter, Zahlen, Auswahllisten, Texte, Zähler, Timer und Zeitpläne."
---

Manches, worauf ein Werk läuft, steht nie in einem Register:

* „Linie 2 ist im Umrüsten.“
* „Das Chargenziel für heute sind 1.250 kg.“
* „Schicht B läuft.“
* „Zwölf Teile Ausschuss seit dem letzten Zurücksetzen.“
* „Die Spülung hat noch neun Minuten.“

Diese Werte gehören den Leuten im Werk, und Regeln und Bildschirme brauchen sie trotzdem. Ein Helfer ist ein Wert, der den Leuten im Werk gehört, und HotLoop kennt sieben Arten davon.

Ein Helfer ist eine Entität wie jede andere, mit einer `entity_id`, einem Zustand, Attributen und Diensten. Er sitzt im Anlagenbaum und erscheint in:

* `/api/states`.
* Dem Bildschirm Entitäten.
* `list_entities` über MCP.
* Dem Zustandsauslöser einer Automatisierung.

Anders ist, wo sein Wert liegt. HotLoop hält ihn in der Datenbank, und **kein Dienst eines Helfers schreibt jemals ein Tag**.

## Sieben Arten von Helfern decken Schalter, Zahlen, Auswahl, Text, Zähler, Timer und Zeitpläne ab

| Domäne | Zustand | Optionen | Dienste |
|---|---|---|---|
| `input_boolean` | `on` / `off` | `initial` (true/false), `restore` | `turn_on`, `turn_off`, `toggle` |
| `input_number` | die Zahl, `"1250"` | `min`, `max` (beide Pflicht), `step` (Standard 1), `mode` (`slider` oder `box`), `initial`, `restore` und eine `unit_of_measurement` | `set_value {value}`, `increment`, `decrement` |
| `input_select` | die Auswahl | `choices` (Pflicht, bis zu 100), `initial`, `restore` | `select_option {option}`, `select_next {cycle}`, `select_previous {cycle}` |
| `input_text` | der Text | `max_length` (Standard und Obergrenze 255), `pattern`, `initial`, `restore` | `set_value {value}` |
| `input_counter` | eine ganze Zahl | `initial` (Standard 0), `step` (Standard 1), `min`, `max`, `restore` | `increment`, `decrement`, `reset`, `set_value {value}` |
| `timer` | `idle` / `active` / `paused` | `duration_sec` (Pflicht, 1 Sekunde bis 7 Tage), `restore` | `start {duration}`, `pause`, `cancel`, `finish` |
| `schedule` | `on` / `off` | `schedule` (Pflicht) | keine: Er folgt der Uhr |

Der Zähler heißt `input_counter`, nicht `counter`. `counter` ist schon das SPS-Verbundobjekt, dessen Zurücksetzen ein Tag schreibt, und es bleibt genau das, was es ist.

HotLoop prüft jede Option beim Speichern des Helfers, und `initial` gegen alle anderen. Ein `input_number` von 0 bis 100, der bei 150 beginnt, wird abgelehnt und nicht bei 100 gestartet. Eine Option, die eine Domäne nicht kennt, ist ein Fehler und keine stillschweigend ignorierte Einstellung. Die Helferoptionen (`initial`, `restore`, `choices`, `duration_sec`, `mode`, `schedule`) werden aus demselben Grund in jeder anderen Domäne abgelehnt.

## Ein Administrator legt einen Helfer in einem Schritt an

Ein Administrator legt Helfer an (`entities.write`). Nutzen Sie **New helper** auf dem Bildschirm Entitäten oder die API:

```
POST /api/helpers
{"name": "Batch target", "domain": "input_number", "unit_of_measurement": "kg",
 "options": {"min": 0, "max": 5000, "step": 50, "initial": 1000}}
```

Die `entity_id` wird aus dem Namen gebildet (`input_number.batch_target`), sofern Sie keine angeben. Zwei weitere Routen folgen:

* `PUT /api/helpers/{entity_id}` ändert Namen, Symbol, Einheit oder Optionen.
* `DELETE /api/helpers/{entity_id}` löscht den Helfer samt seinem Wert.

Die ganze API steht in [der HTTP-API](/de/iot/api/#helfer).

Eine Änderung der Optionen, die den aktuellen Wert des Helfers außerhalb von ihnen ließe, wird abgelehnt. Das gilt für das Einengen eines Bereichs unter den Wert und für das Entfernen der ausgewählten Auswahl. Setzen Sie zuerst den Wert oder wählen Sie Optionen, die ihn einschließen. Ein Wert wird nie verschoben, damit er passt.

## Bediener setzen Helfer, und ein Helfer schreibt kein Tag

Jeder mit `helpers.write` setzt Helfer. Bediener haben es, denn den Schichtwähler zu bedienen und den Ausschuss zu zählen ist Betrieb und nicht Konfiguration. Betrachter haben es nicht. Es ist nicht `values.write`, denn ein Helfer schreibt kein Tag.

Einen Helfer zu setzen ist ein Entitätsdienst-Aufruf, derselbe Aufruf, den jede andere Entität annimmt:

```
POST /api/services/input_counter/increment   {"entity_id": "input_counter.scrap", "reason": "short shot"}
POST /api/services/timer/start               {"entity_id": "timer.purge", "duration": "0:15:00"}
```

Die Antwort sagt, was der Helfer jetzt ist: `{"call_id": "...", "state": "13", "writes": []}`. `?dry_run=true` funktioniert auch. Es antwortet mit denselben Worten wie der echte Aufruf, ohne etwas zu ändern.

Auf dem Bildschirm Entitäten bekommt ein Helfer eine eigene Kachel. Jede Änderung wird zuerst bestätigt, mit einer Begründung, wie jeder andere Befehl. Die Kachel trägt die Bedienelemente für jeden, der `helpers.write` hat.

Über MCP gibt es kein neues Werkzeug:

* `list_entities` findet Helfer.
* `get_states` liest sie.
* `call_service` setzt sie.

Ein Agent ändert einen Helfer nur mit eingeschaltetem `HOTLOOP_ALLOW_WRITES`, demselben Schalter, den ein Schreibzugriff auf ein Tag braucht. Ein Helfer bewegt keine Anlage, aber Regeln reagieren darauf. Ein Agent, der den Umrüstschalter umlegt, startet, was immer die Umrüstregel tut.

## Ein Wert, den ein Helfer nicht annimmt, wird abgelehnt und nie begrenzt

Ein abgelehnter Wert ändert nichts. Abgelehnt werden:

* Eine Zahl außerhalb von `min`..`max` oder neben ihrem `step` (von `min` aus gezählt).
* Ein `increment`, das `max` überschreiten würde, oder ein `decrement`, das `min` unterschreiten würde. Sie werden abgelehnt und nicht an der Grenze angehalten, denn „an der Grenze angehalten“ ist ein Wert, den niemand verlangt hat.
* Eine Option, die nicht zu den möglichen Auswahlwerten gehört, und `select_next` hinter dem letzten Auswahlwert mit `cycle: false`.
* Ein Text, der länger als `max_length` ist oder nicht zu `pattern` passt. Der ganze Text muss passen.
* Ein Zählwert, der keine ganze Zahl ist oder `min` oder `max` des Zählers überschreitet.
* Ein Timer, der angehalten wird, wenn er nicht läuft, oder abgebrochen oder beendet wird, wenn er inaktiv ist.
* Ein Timer, der für weniger als eine Sekunde oder mehr als sieben Tage gestartet wird.
* Ein deaktivierter Helfer, ein Aufrufer ohne `helpers.write` und ein Agent mit ausgeschalteten MCP-Schreibzugriffen.

Jede Ablehnung ist eine Warnung im Systemprotokoll (`GET /api/events`) zum Helfer. Sie sagt, wer gefragt hat und warum abgelehnt wurde, genau wie die Ablehnung einer Alarmquittierung. Ein Fehler in der Anfrage selbst ist ein Fehler des Aufrufers, wird mit 400 beantwortet und protokolliert nichts. Beispiele sind ein Feld, das der Dienst nicht annimmt, und `"50"` dort, wo eine Zahl hingehört.

## Jede Änderung ist festgehalten, mit wer, was und warum

Jede Änderung ist eine Zeile im Systemprotokoll zum Helfer. Die Zeile sagt, wer die Änderung vorgenommen hat, von was zu was, und die Aufruf-ID. Sie sagt auch, woher die Änderung kam, und die Begründung, falls eine angegeben wurde.

```
otto   input_counter.increment: 12 -> 13; reason: short shot
system timer finished: active -> idle, due at 2026-09-27T21:10:00Z
```

Die Zeile wird in derselben Transaktion wie der Wert geschrieben. Es gibt nie eine Änderung ohne ihre Zeile oder eine Zeile ohne ihre Änderung.

Eine Zustandsänderung ist außerdem eine Zeile im [Logbuch](/de/iot/logbook/). Sie wird in derselben Transaktion geschrieben, mit demselben Wer, derselben Quelle und derselben Aufruf-ID. Der Prozess, der die Änderung vorgenommen hat, schreibt sie, egal welcher. Deshalb wird auch die Änderung eines Agenten über `--mcp-stdio` protokolliert, und zwar einmal. Helferzeilen werden nie in der Häufigkeit begrenzt, denn jede ist jemand, der etwas entscheidet. Ein Aufruf, der nichts ändert, steht im Systemprotokoll, aber nicht im Logbuch. Eine Zahl, die auf den Wert gesetzt wird, den sie schon hat, ist ein Beispiel.

## Ein Helfer behält seinen Wert über einen Neustart

Das Gateway kommt zurück, die Schicht ist immer noch B und der Zähler immer noch 13. Setzen Sie `restore: false` bei einem Helfer, der jedes Mal frisch beginnen soll, etwa bei einem Zähler „seit dem letzten Neustart“. Das Gateway setzt ihn beim Start auf seinen Anfangswert zurück und sagt das im Protokoll.

Das tut nur das Gateway selbst. Ein `--mcp-stdio`-Prozess, den ein Agent neben einem laufenden Gateway startet, hält dieselben Helfer und hört jede Änderung. Er setzt nie etwas zurück, denn die Werte des Werks zurückzusetzen, sobald sich ein Agent verbindet, wäre absurd.

## Ein Timer läuft nach der Wanduhr, ein Neustart dehnt ihn also nicht

Ein für zehn Minuten gestarteter Timer endet zehn Minuten später, was auch dazwischen passiert. Ein Neustart, der zwei Minuten gedauert hat, lässt ihm acht zu laufen. Ein angehaltener Timer bleibt angehalten, mit der Zeit, die ihm blieb, über beliebig viele Neustarts, und `start` setzt ihn fort.

Ein Timer, der abgelaufen ist, **während HotLoop nicht lief**, wird beim nächsten Start von HotLoop auf `idle` zurückgesetzt. `finished_late_at` wird auf den Zeitpunkt gesetzt, zu dem er fällig war, und eine Warnung landet im Protokoll. **Dafür wird nichts ausgelöst.** Eine Regel, die darauf wartet, dass dieser Timer inaktiv wird, läuft nicht. Der erste Blick der Engine darauf nach einem Start ist eine Basislinie und keine Änderung. Was er zeitgesteuert hat, eine Spülung oder eine Aushärtung, ist lange her oder nie passiert. Es jetzt zu tun, zu spät und ungefragt, ist schlimmer, als zu sagen, dass es verpasst wurde. Suchen Sie nach `finished_late_at` und entscheiden Sie.

Ein Timer ist keine Verriegelung. Er läuft nach der Uhr eines Prozesses, über eine Datenbank und ein Netzwerk, auf die Sekunde und meist auf die Millisekunde. Alles, was rechtzeitig stoppen muss, gehört in die SPS.

## Ein Zeitplan ist innerhalb seiner Blöcke an und außerhalb aus

```json
{"schedule": {
  "mon": [{"from": "06:00", "to": "14:00", "data": {"crew": "A"}},
          {"from": "14:00", "to": "22:00", "data": {"crew": "B"}}],
  "fri": [{"from": "22:00", "to": "06:00", "data": {"crew": "C"}}]
}}
```

* Die Tage sind `mon` bis `sun`. Eine Zeit ist `HH:MM` oder `HH:MM:SS`, und `24:00` ist das Ende eines Tages.
* Ein Block, dessen `to` vor seinem `from` liegt, läuft über Mitternacht. Freitag 22:00 bis 06:00 ist bis Samstag 06:00 an.
* Blöcke, die sich berühren, sind eine einzige Strecke „an“. Blöcke, die sich überlappen, werden abgelehnt, denn welche Daten gelten, wäre geraten.
* Solange ein Block an ist, stehen seine `data` in den Attributen der Entität (`crew: "B"`). `next_event` sagt immer, wann sich der Zeitplan das nächste Mal ändert.
* Ein Zeitplan wird nach der Wanduhr in der Zeitzone des Standorts gelesen (`HOTLOOP_SITE_TIMEZONE`). Eine Schicht, die um 06:00 beginnt, beginnt auch an dem Tag der Zeitumstellung um 06:00. In der Nacht, in der die Uhren vorgestellt werden, ist die Stunde, die nicht stattfindet, nicht an. In der Nacht, in der sie zurückgestellt werden, ist die Stunde, die zweimal stattfindet, beide Male an.

## Jeder Prozess, der Helfer hält, ist sich einig

HotLoop kündigt jede Änderung mit Postgres `NOTIFY` an, und jeder Prozess, der die Helfer hält, hört zu. Ein in einem Prozess gesetzter Helfer zeigt seinen neuen Wert in jedem anderen innerhalb eines Hin und Zurück. Ein in einem Prozess angelegter oder gelöschter Helfer erscheint oder verschwindet in den anderen. Eine Änderung über `PUT /api/helpers/{entity_id}` wird genauso übernommen. Eine über `PUT /api/entities/{entity_id}` erreicht die anderen bei deren nächstem Registerabgleich, wie bei jeder Entität.

Jeder Schreibvorgang ist an die Revision der Zeile geknüpft. Zwei Prozesse, die gleichzeitig denselben Zähler hochzählen, verlieren nie eine Zählung. Genau einer von ihnen beendet einen Timer, den beide halten.

## Helfer kommen mit jeder Sicherung zurück

Helfer sind in jeder Sicherung. Ihre Konfiguration liegt bei den Entitäten, und ihre Werte sind in `helper_state`, Revisionen eingeschlossen. Ein wiederhergestelltes Werk kommt mit der Schicht, den Zielen und den Zählungen zurück, die es hatte. Ein Timer, der lief, läuft nach der Wanduhr weiter. Ist er inzwischen abgelaufen, kommt er inaktiv und als verspätet markiert zurück, wie oben.

## Regeln reagieren auf Helfer und setzen sie

```json
{"triggers": [{"type": "state", "entityId": "input_boolean.changeover", "to": "on"}],
 "actions": [{"type": "call_service", "params": {"entityId": "number.line_2_speed_sp",
   "service": "number.set_value", "data": {"value": 0}}}]}
```

Der Schreibzugriff der Regel auf das Tag läuft wie jeder andere über Safe writes, mit der Regel als Akteur. `states['input_select.shift'] == 'B'` funktioniert in einer Bedingung. Eine Regel kann einen Helfer auch mit `call_service` setzen, genauso wie sie einen Schalter betätigt.

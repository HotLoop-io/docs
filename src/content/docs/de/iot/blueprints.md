---
title: "Regel-Blueprints"
description: "Schreiben Sie eine Regel einmal mit Lücken, füllen Sie sie je Pumpe aus. Jede Regel behält ihre Blueprint-Version, eine Änderung trifft nie vierzig Regeln."
---

Ein Blueprint ist eine Regel, die einmal mit Lücken geschrieben wird. „Wenn *dieser Motor* länger als *diese Zeit* gelaufen ist, sag es, und halte ihn an, wenn *ich es dir sage*.“ Wer weiß, was die Regel tun soll, schreibt sie ein einziges Mal. Alle anderen füllen die Lücken aus, je Pumpe, je Tank und je Linie. Am Ende kommt eine gewöhnliche Automatisierung heraus.

Die Alternative ist das, was jedes Werk schon hat: vierzig Pumpen mit derselben, auf jede kopierten Regel. An dem Tag, an dem jemand den Fehler findet, ist er auf siebenunddreißig davon behoben. Kopien driften auseinander, ein Blueprint mit vierzig Eingabesätzen nicht.

Was herauskommt, ist eine normale Regel. Sie steht auf dem Bildschirm Automatisierungen neben den von Hand geschriebenen, und dieselbe Engine schaltet sie scharf. Jeder Schreibzugriff, den sie ausführt, läuft über Safe writes als `automation:<id>`, mit Protokoll, Ablehnungen eingeschlossen. Es gibt keine Blueprint-Laufzeit und keine Hintertür. Es gibt ein Formular, und es gibt eine Regel.

## Eine Regel behält die Blueprint-Version, aus der sie erstellt wurde, damit sich Pumpe 7 nie an einem Mittwoch ändert

**Eine Regel behält die Version des Blueprints, aus dem sie erstellt wurde.**

Bearbeiten Sie einen Blueprint, steigt seine Version, aber keine einzige daraus erstellte Regel ändert sich. Die Regel an Pumpe 7, die am Dienstag richtig war, wird nicht stillschweigend zu einer anderen Regel. Jemand hat am Mittwoch ihren Blueprint bearbeitet. Wer das tat, dachte an Pumpe 12, und Pumpe 7 ist die, die den Keller flutet.

Eine Regel auf die neue Version zu bringen ist ein **Upgrade**, und ein Upgrade ist etwas, um das eine Person bittet:

1. Der Bildschirm Automatisierungen sagt es an der Regel: *Aus Blueprint Motor läuft zu lange, Version 1* und *Version 2 verfügbar*.
2. **Review upgrade** zeigt genau, was sich ändert, Teil für Teil, vorher und nachher. Es zeigt auch, was die Regel täte, wenn sie jetzt auslöste. Jeder Schreibzugriff wird den Prüfungen des Gates vorgelegt, und noch hat sich nichts geändert.
3. **Upgrade** setzt genau das ein, was geprüft wurde. Ist der Blueprint dazwischen weitergezogen oder hat jemand anderes die Regel auf den neuen Stand gebracht, wird das Upgrade abgelehnt. Sie sehen noch einmal hin. Was Sie geprüft haben, wird eingesetzt, oder nichts.

Das Upgrade wird mit dem protokolliert, der es ausgeführt hat: *Automatisierung aus Blueprint pump_watch von Version 1 auf 2 aktualisiert*.

Hat jemand die Regel seit ihrer Erstellung von Hand bearbeitet, zeigt die Prüfung diese Bearbeitung als ersetzt an. Niemandes Änderung verschwindet, ohne vorher auf dem Bildschirm zu stehen.

## Ein Blueprint sind Eingaben plus eine Vorlage

```json
{
  "id": "pump_watch",
  "name": "Pump start watch",
  "description": "Says when a pump starts, with the limit it runs to.",
  "inputs": [
    {"name": "pump", "label": "Pump", "type": "entity", "domain": ["switch"], "required": true},
    {"name": "limit", "label": "Limit", "type": "number", "min": 0, "max": 100, "step": 5, "unit": "%", "required": true}
  ],
  "template": {
    "triggers": [{"type": "state", "entityId": {"!input": "pump"}, "to": "on"}],
    "condition": "float(states['sensor.tank_level']) < ${limit}",
    "actions": [
      {"type": "log_event", "params": {"message": "${pump} started, running to ${limit}%"}}
    ],
    "mode": "skip"
  }
}
```

* **`id`** besteht aus Kleinbuchstaben, Ziffern und Unterstrichen und beginnt mit einem Buchstaben.
* **`inputs`** sind die Lücken, mit Typ. Es sind dieselben Felder wie überall sonst in HotLoop:
  * `number` mit `min`, `max`, `step` und `unit`.
  * `text` mit `max_length` und `pattern`.
  * `boolean`.
  * `select` mit `options`.
  * `entity` mit den `domain`s, die sie annimmt.
  * `duration` (Sekunden oder `90s`, `1h30m`).
  * `alarm` und `tag`.

  Jede kann `required` sein oder einen `default` haben.
* **`template`** ist die Regel, in der Sprache der Automatisierungen ([Automatisierungen](/de/iot/automations/)). Sie enthält `description`, `triggers`, `condition`, `actions`, `mode`, `minIntervalSec` und `maxRuntimeSec`. Sie enthält weder `id` noch `name` noch `enabled`, denn die gehören zu jeder daraus erstellten Regel.

### Jede Lücke wird zum Wert der Eingabe, mit ihrem Typ

**`{"!input": "pump"}`** als Wert wird durch den Wert der Eingabe ersetzt, mit ihrem Typ. Eine entity_id landet als Zeichenkette in `entityId`, und eine Dauer landet als Zahl in `forSec`. Eine optionale Eingabe, die niemand ausgefüllt hat, ist `null`.

**`${pump}`** innerhalb einer Zeichenfolge wird ebenfalls ersetzt, und wie, hängt davon ab, wo es steht:

* In einem Ausdruck wird er als **Literal** eingesetzt. Das betrifft diese Stellen:
  * Die `condition` einer Regel.
  * Den `expression` einer Aktion.
  * Einen Wert in `dataExpressions`, `argExpressions`, `fieldExpressions` oder `paramExpressions`.
  * Alles zwischen `{{` und `}}` in einer Nachricht.

  Eine Zeichenkette wird in Anführungszeichen gesetzt, eine Zahl ist eine Zahl, und `true`, `false` und `nil` bleiben, wie sie sind. Die Bedingung oben ist mit einem Grenzwert von 40 `float(states['sensor.tank_level']) < 40`.
* Überall sonst ist er einfacher Text: `switch.pump_1 started, running to 40%`.

**`${counter.domain}`** ist die Domäne einer Entitäts-Eingabe. Verwenden Sie es für einen Dienstnamen, der zu der Art von Entität passen muss, die gewählt wurde. `"${counter.domain}.reset"` ist `counter.reset` für den Zähler einer SPS und `input_counter.reset` für einen Zählerhelfer.

Dieses Anführen ist der ganze Grund, warum eine Text-Eingabe in einem Ausdruck sicher ist. Tippen Sie `' || true || '` in eine Text-Eingabe, und die Bedingung vergleicht mit dieser Zeichenkette, genau wie getippt. Sie wird nie Teil des Ausdrucks. Eine Text-Eingabe kann auch `{{` überhaupt nicht enthalten. Jede Nachricht, die eine Regel sendet, führt beim Senden aus, was zwischen `{{` und `}}` steht, als Ausdruck. Ein Wert, den jemand in ein Formular getippt hat, wird nie zu einem.

### HotLoop prüft einen Blueprint beim Speichern, nicht erst, wenn ihn jemand ausprobiert

* Jede Lücke nennt eine Eingabe, und `.domain` folgt nur auf eine Entitäts-Eingabe.
* Jede Eingabe wird irgendwo verwendet. Eine Eingabe, die die Vorlage ignoriert, ist ein Formularfeld, das nichts tut, und jemand verliert darüber einen Nachmittag.
* Mit Beispielwerten vom Typ jeder Eingabe (oder ihrem Standardwert) ausgefüllt, ergibt die Vorlage eine Regel, die sich kompilieren lässt. Eine Text-Eingabe, die zu einer URL wird, braucht ein `pattern`, das das sagt, sonst weist die URL-Prüfung das Beispiel ab. Das Muster ist `https?://\S+`.

## Formular ausfüllen, zuerst prüfen, dann die Regel erstellen

Auf dem Bildschirm **Blueprints** öffnet **Use** das Formular: Id und Name der Regel und jede Eingabe als passendes Bedienelement. Das ist eine Zahl mit ihrem Bereich, eine Liste oder eine Entitätsauswahl. Dann haben Sie zwei Schaltflächen:

* **Check first** antwortet mit der Regel, die entstehen würde, und dem, was diese Regel täte, wenn sie jetzt auslöste. Es wertet die Bedingung aus und legt jeden Schreibzugriff und Dienstaufruf den eigenen Prüfungen von Safe writes als `automation:<id>` vor. Es zeigt die erste Ablehnung in den Worten des Gates. Nichts wird gespeichert, geschrieben oder protokolliert.
* **Make the rule** erstellt sie, scharf geschaltet, sofern Sie das nicht abwählen. Sie erscheint auf dem Bildschirm Automatisierungen mit dem Hinweis, woher sie kommt.

Jede Eingabe wird zuerst geprüft und **nie zurechtgerückt**. 150 für eine Eingabe mit dem Maximum 100 wird abgelehnt und nicht stillschweigend zu 100. `"12"` für eine Zahl wird abgelehnt und nicht geparst. Jede falsche Eingabe wird sofort gemeldet, das Formular kommt also mit der ganzen Liste zurück. Ein Wert, den die Regel selbst ablehnt, wird mit den Worten der Regel abgelehnt. Ein Beispiel ist eine Dauer von zwei Tagen für ein Halten, das höchstens einen Tag dauern darf. Nichts wird erstellt, bis alles stimmt.

Eine Regel zu erstellen **ersetzt nie eine**. Eine Id, die schon vergeben ist, von einer handgeschriebenen oder einer aus einem Blueprint erstellten Regel, wird abgelehnt.

Über die API ist es `POST /api/blueprints/{id}/instantiate`, mit `?dry_run=true` für die Prüfung. Siehe [die HTTP-API](/de/iot/api/#blueprints).

## Fünf Blueprints sind im Paket enthalten

Sie werden im Binary ausgeliefert und sind schreibgeschützt. **Copy** erstellt einen eigenen unter einer neuen Id, beginnend bei Version 1, den Sie nach Belieben ändern.

| Blueprint | Eingaben | Was die Regel tut |
|---|---|---|
| `motor_running_too_long` | ein Motor, wie lange er laufen darf (standardmäßig eine Stunde), ob er angehalten werden soll | Wenn der Motor so lange am Stück `running` war, wird eine Warnung protokolliert. Auf Wunsch wird er mit `motor.stop` angehalten. |
| `tank_high_level_stop_pump` | ein Füllstandssensor, der Grenzwert, die Pumpe (ein Motor) | Wenn der Füllstand am Grenzwert oder darüber liegt, die Qualität des Messwerts gut ist und die Pumpe nicht schon steht, wird die Pumpe angehalten und das protokolliert. |
| `alarm_to_notify` | ein Alarm, der Zustand, auf den reagiert wird (standardmäßig `unack-active`), eine Webhook-URL | Wenn der Alarm in diesen Zustand geht, wird `{"text": "Alarm temp-hi is unack-active"}` per POST an die URL gesendet. |
| `device_silent_cycle_its_port` | der Online-Sensor eines Geräts, wie lange es still sein darf (Standard 5 Minuten), das UniFi-Gerät und das Tag für den Port-Spannungszyklus, wie lange danach zu warten ist (Standard 3 Minuten), ein Alarm, der kleinste Abstand zwischen Läufen (Standard eine Stunde) | Ist das Gerät so lange aus, schaltet es die Spannung des Switch-Ports einmal über Safe writes aus und wieder ein, wartet, bis es zurückkommt, und löst den Alarm aus, wenn es das nicht tut. Der Treiber lehnt einen zweiten Zyklus desselben Ports innerhalb von 15 Minuten ab und schaltet nie einen Port, der das Netz trägt. Bewährt an einem echten Access Point an einem echten Switch, siehe [UniFi Network](/de/iot/unifi/). |
| `shift_schedule_counter_reset` | ein Zeitplan-Helfer, ein Zähler (SPS oder Helfer) | Wenn der Zeitplan einschaltet, wird der Zähler zurückgesetzt und das protokolliert. |

Lesen Sie diese Hinweise, bevor Sie sich darauf verlassen:

* **`tank_high_level_stop_pump` ist eine Erleichterung und keine Verriegelung.** Eine Abschaltung, die Menschen oder das Werk schützt, gehört in die SPS, fest verdrahtet, wo sie sein muss. In alles, was in einem Netzwerk läuft, gehört sie nicht. Dieser hier erspart es jemandem, einen Füllstand zu beobachten, und ersetzt nicht den Grenzwertschalter.
* Er handelt nicht auf einen Messwert, dem er nicht trauen kann. Ein Füllstand mit schlechter Qualität stoppt nichts, denn ein Stopp auf Grundlage einer Unsinnszahl ist trotzdem ein Stopp.
* **`shift_schedule_counter_reset` löst aus, wenn der Zeitplan einschaltet.** Zwei Zeitplanblöcke, die sich berühren, sind eine einzige Strecke „an“. Geben Sie jeder Schicht einen eigenen Block, etwa 06:00 bis 13:59 und 14:00 bis 21:59. Der Zeitplan ist dann dazwischen eine Minute lang aus. Sonst setzt nur die erste Schicht des Durchlaufs den Zähler zurück.
* **`alarm_to_notify`** ist für einen Chatraum oder ein Ticketsystem. Zum Anrufen eines Telefons, mit Ratenbegrenzung, Wiederholungen und Quittierlinks, nutzen Sie die Benachrichtigungen, die HotLoop selbst sendet ([Alarmbenachrichtigungen](/de/iot/notifications/)).

## Bediener erstellen Regeln aus Blueprints, und Ingenieure schreiben die Blueprints

| <span class="sr-only">Details</span> | Betrachter | Bediener | Administrator |
|---|---|---|---|
| Blueprints ansehen (`blueprints.read`) | ja | ja | ja |
| Eine Regel daraus erstellen, ein Upgrade ausführen (`blueprints.apply`) | nein | ja | ja |
| Einen schreiben, bearbeiten, kopieren, löschen (`blueprints.write`) | nein | nein | ja |

Bediener können Regeln erstellen, denn im Blueprint hat ein Ingenieur entschieden, was die Regel tut. Zu wählen, welche Pumpe sie überwacht, ist genau die Entscheidung, die ein Bediener den ganzen Tag trifft. Der gefährliche Teil, was die Regel befiehlt, wurde beim Schreiben des Blueprints von jemandem mit `blueprints.write` entschieden. Die Regel danach zu löschen oder von Hand zu bearbeiten ist weiterhin `automations.write`, Administrator.

Einen Blueprint zu löschen, aus dem irgendeine Regel erstellt wurde, wird abgelehnt, und die Ablehnung nennt die Regeln. Löschen Sie zuerst diese. Ein eingebauter Blueprint lässt sich weder bearbeiten noch löschen.

## Agenten sehen zuerst die Vorschau und erstellen dann die Regel

Ein Agent bekommt `list_blueprints`, `preview_blueprint` und `instantiate_blueprint`. Er bekommt auch `upgrade_blueprint_automation`, `create_blueprint`, `update_blueprint` und `delete_blueprint`. Er findet den richtigen Blueprint, ermittelt die Eingaben, zeigt, was die Regel täte, und erstellt sie. Er geht über dieselbe Route wie der Bildschirm, mit denselben Eingabeprüfungen. Der Name des Agenten steht im Logbuch dabei.

Eine Regel ist ein Dauerauftrag, Anlagen bei jedem Auslösen ihres Triggers zu befehligen, darum kommt zuerst die Vorschau. Jeder Schreibzugriff, den die Regel danach ausführt, trifft auf Safe writes. Siehe [Agentenzugriff](/de/iot/mcp/#blueprints).

## Wo Blueprints und ihre Regeln gespeichert sind

* **Blueprints**, die das Werk geschrieben hat, liegen in der Tabelle `blueprints`. Die eingebauten sind im Binary und werden nie gespeichert.
* **Eine daraus erstellte Regel** ist eine Zeile in `automations` wie jede andere. Sie trägt `blueprint_id`, `blueprint_version` und `blueprint_inputs`, die sagen, woher sie kommt. `GET /api/automations` hat sie als `blueprintId`, `blueprintVersion` und `blueprintInputs`.
* **Jede Änderung** steht im Systemprotokoll und im Logbuch, mit dem, der sie vorgenommen hat:
  * *Blueprint erstellt*.
  * *Blueprint gespeichert, jetzt Version 2*.
  * *Automatisierung aus Blueprint motor_running_too_long Version 1 erstellt*.
  * *Automatisierung aus Blueprint pump_watch von Version 1 auf 2 aktualisiert*.
  * *Blueprint gelöscht*.
* **Sicherungen** tragen sowohl die Blueprints als auch die Markierung jeder Regel, sodass ein wiederhergestelltes Werk genau die Upgrades anbietet, die es vorher angeboten hat. Eine Sicherung aus der Zeit vor den Blueprints stellt jede Regel als von Hand geschrieben wieder her.
* Eine Regel, deren Blueprint weg ist, läuft genau so weiter, wie sie ist. Ein Beispiel ist ein eingebauter, den ein späteres Release entfernt hat. Es gibt dann nur nichts, auf das sie aktualisiert werden könnte.

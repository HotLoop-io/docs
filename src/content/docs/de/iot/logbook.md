---
title: "Logbuch"
description: "Zustandsänderungen, Schreibvorgänge, Alarme, Regelläufe und Konfigurationsänderungen auf einer Zeitleiste, für das Werk, einen Bereich oder eine Entität."
---

Wenn etwas schiefgeht, lautet die erste Frage: „Was ist kurz davor passiert?“ Die Antwort lag früher an fünf Stellen:

* Im Schreib-Audit.
* Im Alarmverlauf.
* In den Automatisierungsläufen.
* Im Systemprotokoll.
* In niemandes Erinnerung daran, was die Anlage getan hat.

Das Logbuch fasst diese fünf in einer Liste zusammen, sodass Sie eine einzige Zeitleiste des Werks lesen, neueste zuerst:

* Die Pumpe ist angegangen.
* Jemand hat 180 in den Sollwert von Zone 1 geschrieben.
* Der Alarm für hohe Temperatur wurde ausgelöst und quittiert.
* Die Abkühl-Automatisierung lief.
* Ein Gerät wurde neu konfiguriert.

Lesen Sie es für das ganze Werk, für eine Stelle im Anlagenbaum mit allem darunter oder für eine Entität. Sie bekommen es auf vier Wegen:

* Der Reiter Logbuch.
* Ein Abschnitt in der Schublade jeder Entität.
* `GET /api/logbook` (siehe [die HTTP-API](/de/iot/api/#logbuch)).
* Das MCP-Werkzeug `get_logbook` (siehe [Agentenzugriff](/de/iot/mcp/)).

## Eine Liste ersetzt die fünf Stellen, die Sie früher prüfen mussten

| Art | Herkunft | Was eine Zeile sagt |
|---|---|---|
| `state` | `entity_state_log` | der Zustand einer Entität hat sich geändert: `changed to on (was off)` |
| `write` | `write_audit` | ein Schreibvorgang auf ein Tag, erfolgt, abgelehnt oder fehlgeschlagen, von wem und durch welche Tür |
| `alarm` | `alarm_events` | ein Alarm ausgelöst, quittiert, zurückgesetzt, zurückgestellt, mit der angegebenen Notiz |
| `automation` | `automation_runs` | eine Regel lief, wie sie endete, was sie ausgelöst hat |
| `event` | `events` | Konfigurationsänderungen, Zusammenfassungen von Dienstaufrufen und die angegebenen Gründe für Schreibvorgänge sowie das, was eine UniFi-Konsole im Moment des Geschehens meldet, abgelegt unter dem Switch oder Access Point, um den es geht (ein Switch, der den Kontakt verliert, ist eine Warnung) |
| `script` | `script_runs` | ein [Skript](/de/iot/scripts/) lief, wie es endete, wer es gestartet hat und was es aufgerufen hat |
| `recipe` | `recipe_applications` | ein [Rezept](/de/iot/recipes/) wurde angewendet oder abgelehnt: welche Version, von wem, wie viele Ziele den Wert bekamen und zurückgelesen wurden |

Nur `state` ist neu. Die anderen Arten werden dort gelesen, wo sie schon sind, zum Abfragezeitpunkt, und zusammengeführt. Nichts wird doppelt geschrieben, also kann nichts dem Verlauf widersprechen, aus dem es stammt. Jeder Verlauf behält seine eigene Aufbewahrung (siehe unten).

Das Logbuch übernimmt zwei Dinge aus dem Systemprotokoll:

* Die Kategorie `config`.
* Die eigenen Zeilen der Kategorie `write`. Das sind die Zusammenfassung eines Dienstaufrufs, eines Alarm-Dienstaufrufs und die Begründung, die zu einem Schreibzugriff angegeben wurde.

Es lässt die Zeilen weg, die sagen, dass ein sicherer Schreibzugriff geschrieben oder abgelehnt wurde. Das Schreib-Audit hält sie schon, sonst würde jeder Schreibzugriff doppelt erscheinen.

### Was draußen bleibt, damit sich die gesuchten Zeilen leicht finden lassen

**Zahlenmesswerte.** Ein Sensor, eine Zahl, ein Regelkreis oder ein SPS-Zähler ändert sich bei jeder Abfrage, und der Historian hält jeden Messwert schon. Sie erneut zu protokollieren würde die Zeilen, die jemand will, unter einer Million am Tag begraben. Stellen Sie sie stattdessen als Trend dar.

**Schaltflächen.** Der Zustand einer Schaltfläche ist der Zeitpunkt ihres letzten Drucks, und jeder Druck ist im Audit schon ein Schreibzugriff. Eine Schaltfläche springt außerdem bei jedem Neustart auf unbekannt, was pro Schaltfläche und Neustart eine Zeile ergäbe, die nichts sagt.

**Zustände von Alarm-Entitäten.** Der eigene Verlauf des Alarms steht im Logbuch als `alarm`-Zeilen. Sie tragen mehr: den Wert, die Notiz und wer quittiert hat.

Alles andere wird aufgezeichnet: Binärsensoren, Schalter, Text, Auswahlen, Motoren, Ventile, Helfer und Skripte, wie sie eintreffen.

**Helfer werden von dem protokolliert, der sie geändert hat.** Die Änderung eines Helfers wird in derselben Transaktion wie sein Wert ins Logbuch geschrieben. Der Prozess, der die Änderung vorgenommen hat, schreibt sie, mit dem, der es getan hat, von wo und unter welcher Aufruf-ID. Sie wird nie in der Häufigkeit begrenzt. Der Recorder lässt Helfer aus zwei Gründen in Ruhe:

* Er läuft nur im Gateway, die Änderung eines Agenten über `--mcp-stdio` würde also verpasst.
* Jeder Prozess, der den Helfer hält, sieht die Änderung, und jeder würde sie protokollieren.

Der Zeitplan ist die Ausnahme, denn niemand setzt ihn, die Uhr bewegt ihn. Der Recorder protokolliert ihn wie jede andere Entität.

## Ein prellender Kontakt wird zu einer Zeile, nicht zu sechsunddreißigtausend pro Stunde

Ein mit 10 Hz prellender Kontakt ist eine einzige Tatsache: Er hat gespielt, so oft. Es sind nicht sechsunddreißigtausend Zeilen pro Stunde. Jede Entität bekommt zehn Änderungen direkt durch, dann eine alle zwei Sekunden. Eine Änderung darüber hinaus wird nicht protokolliert, sondern auf der nächsten Zeile der Entität mitgezählt:

```
changed to closed (was open); 14 changes before this not logged, it was changing faster than the logbook records
```

Die Zahl ist exakt, denn die Zeilen plus ihre Zählungen sind jede Änderung, die die Entität gemacht hat. Wenn das Prellen aufhört, wird der Endzustand der Entität immer innerhalb von zwei Sekunden protokolliert. Das Logbuch endet nie auf einem Zustand, den die Anlage schon verlassen hat. `/api/diagnostics` zeigt die Zahl der seit dem Start unterdrückten Änderungen als `suppressed` unter `logbook`.

## Ein Neustart behält `last_changed`, damit nichts aussieht, als hätte es sich gerade erst geändert

Der Zustand einer Entität wird aus den Live-Tags berechnet und nie gespeichert. Vor dem Logbuch ließ jeder Neustart jede Entität aussehen, als hätte sie sich gerade erst geändert. Das Logbuch behält jetzt den neuesten Zustand jeder verfolgten Entität und wann er sich zuletzt geändert hat (`entity_last_state`). Die Entitäts-Engine liest ihn beim Start. Eine Entität, deren Zustand gleich zurückkommt, behält ihr `last_changed`.

Von innen sieht ein Neustart so aus. Ein Gerät ist noch nicht verbunden, also werden seine Entitäten nicht verfügbar, dann unbekannt, dann zeigen sie ihren Messwert. Diese Schritte sind dieser Prozess, der aufholt, und nicht das Werk, das sich ändert, darum wartet das Logbuch sie ab. Ein Zustand, der sich wirklich geändert hat, während das Gateway aus war, bekommt ein frisches `last_changed`. Er bekommt auch eine Zeile, die sagt, was er vorher war.

Aus demselben Grund hält das Logbuch eine Änderung zu nicht verfügbar oder unbekannt zurück. Es hält sie in der ersten Minute nach einem Start zurück. Ein Gerät, das danach noch ausgefallen ist, wird dann protokolliert, zu dem Zeitpunkt, an dem es zuerst als ausgefallen gesehen wurde.

## Die Liste nach Ort, Entität, Person, Art oder Zeit eingrenzen

* **Wo:** ein Knoten des Anlagenbaums und alles darunter. HotLoop macht aus einem Ort jeden Namen, unter dem die Verläufe ihn kennen:
  * Die Entitäten dort, nach ihrem eigenen Platz, sonst dem ihres Geräts, dieselbe Regel wie auf dem Bildschirm Entitäten.
  * Die Geräte dort und jedes Tag darauf.
  * Die Alarme auf diesen Tags.
  * Die Automatisierungen mit einem Auslöser auf irgendetwas davon.
  * Der Knoten selbst, für seine Konfigurationsänderungen.
  * Ein Automatisierungslauf ist auch an einem Ort, wenn er dort geschrieben hat, während er lief, was immer ihn ausgelöst hat.
* **UniFi-Ereignisse:** Die Ereignisse einer UniFi-Konsole werden über das Netzwerk gefunden, nicht über etwas, das jemand im Baum platziert hat. Sie gehören zu dem Switch, an dem ein verknüpftes Gerät hängt, und zu jedem Switch zwischen ihm und dem Gateway. Ein ausfallender Switch erscheint daher unter jeder Linie, die er speist. Eine im Baum platzierte Konsole findet die Ereignisse zu allem, was sie übernommen hat. Siehe [UniFi Network](/de/iot/unifi/#ereignisse).
* **Entität:** dasselbe für eine einzelne Entität. Es findet:
  * Ihre Zustandsänderungen.
  * Schreibzugriffe darauf und auf ihre Tags.
  * Ihre Alarme.
  * Die Regeln, die sie auslöst oder die darauf geschrieben haben.
  * Konfigurationsänderungen daran oder an ihren Tags.
  * Eine Entität, die inzwischen gelöscht wurde, wird weiterhin unter dem Namen gefunden, den sie hatte.
* **Wer:** ein Teil des Akteurs, ohne Beachtung der Groß- und Kleinschreibung. Beispiele:
  * `alice`.
  * `automation:cooldown`, das sind die Läufe der Regel und jeder Schreibzugriff, den sie gemacht hat.
  * `mcp:`, das ist alles, was irgendein Agent getan hat.
  * Eine Zustandsänderung, die die Anlage von selbst gemacht hat, hat keinen Akteur.
* **Arten:** irgendeine der Arten aus der Tabelle oben.
* **Wann:** `from` und `to`.

Das Blättern nutzt einen Cursor: die Zeit, die Art und die ID der letzten Zeile. Eine Seite wird nie durch Zeilen verschoben, die seit der vorigen hinzugekommen sind.

Der Bildschirm aktualisiert sich live. Solange jemand zusieht, schaut der Live-Feed einmal pro Sekunde in die Verläufe. Er sendet ein `logbook`-Ereignis, das die Arten nennt, in denen es etwas Neues gibt. Der Bildschirm fragt dann seine Seite erneut ab. Der Feed beobachtet die Tabellen und nicht diesen Prozess. Ein Schreibzugriff, den ein Agent über `--mcp-stdio` macht, erscheint daher trotzdem, aus einem anderen Prozess.

## Festlegen, wie lange das Logbuch Zeilen behält: standardmäßig 90 Tage

`entity_state_log` ist in beiden Verlaufsmodi nach Monaten partitioniert. Es ist eine gewöhnliche partitionierte PostgreSQL-Tabelle, egal ob `tag_history` eine Hypertable ist. Ein Monat wird ganz entfernt, sobald jede Zeile darin älter als `HOTLOOP_LOGBOOK_RETENTION_DAYS` ist. Der Standard ist **90**. Einen Monat zu entfernen geht sofort, während das zeilenweise Löschen nicht sofort geht. Deshalb ist die Tabelle partitioniert. Eine Zeile wird also zwischen 90 Tagen und 90 Tagen plus einem Monat behalten. `0` behält alles, und das Gateway sagt das beim Start, denn die Tabelle wächst dann, bis das Volume voll ist.

Die eigene Wartung des Logbuchs erledigt das, einmal beim Start und danach täglich. Sie legt die Partition des letzten Monats und die der nächsten drei Monate im Voraus an. Eine Zeile hat so immer eine, in die sie fallen kann. Eine Zeile für einen Monat ohne Partition landet in der Standardpartition. Die Wartung verschiebt diese Zeilen in ihren Monat, wenn sie diese Partition anlegt. Das geschieht nach einer Wiederherstellung (siehe [Sicherung und Wiederherstellung](/de/iot/backup/)). Sie löscht sie, sobald sie über die Aufbewahrung hinaus sind.

Die anderen Spuren behalten, was sie immer behalten haben:

| Spur | Aufbewahrt |
|---|---|
| `write_audit` | alles, bis jemand es kürzt |
| `alarm_events` | alles, bis jemand es kürzt |
| `automation_runs` | die neuesten 500 Läufe jeder Automatisierung |
| `events` | die neuesten 100.000 Zeilen |

In einem ausgelasteten Werk reichen Schreibzugriffe und Alarme weiter zurück als Zustandsänderungen. Automatisierungsläufe und Konfigurationsänderungen reichen weniger weit zurück. Das Logbuch zeigt, was die Verläufe haben.

## Ein Prozess zeichnet auf, damit keine Änderung doppelt protokolliert wird

Das Gateway zeichnet auf. Der Helfer eines Agenten kann daneben als zweiter Prozess laufen, gestartet mit `--mcp-stdio`. Dieser Prozess liest das Logbuch und seine Basislinie, sodass das, was er über `last_changed` sagt, mit dem des Gateways übereinstimmt. Er schreibt nichts und wartet nichts, denn zwei Recorder würden jede Änderung doppelt protokollieren.

Der Recorder ist ein Haken an der Entitäts-Engine, der nur einreiht. Einmal pro Sekunde nimmt ein Worker, was eingereiht ist:

* Er macht aus der Warteschlange Zeilen und wendet die Ratenbegrenzung an.
* Er schreibt sie mit einem `COPY` und einem Upsert der neuesten Zustände in einer Transaktion.

Die Warteschlange fasst 50.000 Änderungen, darüber werden die ältesten verworfen und gezählt. Eine Datenbank, die ausgefallen ist, hält die Zeilen bis zur selben Grenze in der Warteschlange. Sie gehen hinein, wenn sie zurückkommt.

`/api/diagnostics` zeigt alles unter `logbook`:

```json
{"recording":true,"retentionDays":90,"queued":0,"dropped":0,"written":212,"suppressed":36,"writeErrors":0}
```

Lesen Sie die Zahlen so:

* `dropped` über null bedeutet, dass Änderungen im Logbuch fehlen.
* Ein `queued`, das weiter wächst, bedeutet, dass die Datenbank nicht mithält.
* `lastError` sagt, warum der letzte Schreibvorgang fehlschlug.

## Beide Logbuch-Tabellen kommen in jede Sicherung

`entity_last_state` kommt nach den Entitätstabellen, und `entity_state_log` kommt kurz vor `tag_history`. Siehe [Sicherung und Wiederherstellung](/de/iot/backup/).

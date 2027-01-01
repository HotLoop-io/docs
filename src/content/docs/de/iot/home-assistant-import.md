---
title: "Home-Assistant-Sicherung importieren"
description: "Sicherung hochladen, Plan lesen, bestätigen. Automatisierungen, Skripte und Szenen kommen als HotLoop-Regeln und -Skripte, jedes Gerät findet seine Entität."
---

Sie haben die Automatisierungen, Skripte und Szenen eines ganzen Zuhauses gebaut, und sie kommen ohne Neuaufbau herüber. Laden Sie die Sicherung hoch, die Home Assistant erstellt hat, lesen Sie, was HotLoop damit tun wird, und bestätigen Sie. Ihre Automatisierungen, Skripte und Szenen kommen als HotLoop-Regeln und -Skripte an. Jedes Gerät, das Home Assistant kannte, wird der Entität zugeordnet, die HotLoop dafür schon hat.

Der Import liest eine Datei, also läuft nichts aus der Sicherung. HotLoop behält nur die wenigen Konfigurationsdateien, die es braucht. Die Recorder-Datenbank und die Medien überspringt es, während die Datei vorbeiströmt.

## Eine Sicherung importieren und den Plan in fünf Schritten bestätigen

1. Erstellen Sie in Home Assistant eine Sicherung (Einstellungen, System, Sicherungen) und laden Sie die `.tar` herunter. Eine Sicherung mit Passwort ist in Ordnung, halten Sie das Passwort also bereit.
2. Zuerst ist nichts zu tun. Die Sicherung sagt, wie Home Assistant seine Geräte erreicht hat, und der Import stellt dieselben Verbindungen her (siehe "Die Geräte, mit denen Home Assistant verbunden war" unten). Geräte, die über eine Bridge hinzukommen oder die kein HotLoop-Treiber spricht, werden mit dem Weg aufgelistet, sie hereinzuholen ([MQTT-Erkennung](/de/iot/mqtt-discovery/), [Shelly-Geräte](/de/iot/shelly/), [ONVIF-Kameras](/de/iot/onvif/)).
3. Öffnen Sie in HotLoop Automatisierungsregeln oder Abläufe und wählen Sie Aus Home Assistant importieren. Wählen Sie die `.tar` und geben Sie ihr Passwort ein, falls sie eines hat. Über die API ist es `POST /api/import/home-assistant` mit der `.tar` als Anfragetext ([Die HTTP-API](/de/iot/api/)). Noch wird nichts erstellt. Sie bekommen einen Plan und ein Token.
4. Lesen Sie den Plan. Jede Regel, jedes Skript und jede Szene sagt, was damit geschieht. Jede, die angelegt werden kann, hat ein Kästchen, angekreuzt.
5. Entfernen Sie den Haken bei allem, was Sie lieber weglassen, und bestätigen Sie. Über die API ist es `POST /api/import/home-assistant/{token}`, mit `skip` dafür.

Nach dem ersten Import melden sich die Geräte hinter dem MQTT-Broker selbst. Importieren Sie dieselbe Sicherung ein zweites Mal, und jede Regel, die auf sie gewartet hat, kommt bereit heraus. Sie können erneut importieren, wann immer Sie ein Gerät hinzufügen. Ein zweiter Import ersetzt, was der erste erstellt hat, und lässt alles in Ruhe, was jemand von Hand geschrieben hat.

## Auch die Geräte, mit denen Home Assistant verbunden war, kommen herüber

Home Assistant hält jede eingerichtete Integration in der Sicherung (`.storage/core.config_entries`). Es hält die Adresse und den Login, die es benutzte. Für die, für die HotLoop einen Treiber hat, listet der Plan eine Verbindung auf, die angelegt werden soll, und das Bestätigen legt sie an:

| Home-Assistant-Integration | In HotLoop |
|---|---|
| MQTT | Der Broker, wie ihn HotLoop für die Erkennung abhört ([MQTT-Erkennung](/de/iot/mqtt-discovery/)), unter der ID `ha-<host>` (Punkte als Bindestriche), mit derselben Anmeldung und demselben Erkennungspräfix, TLS, wenn Home Assistant es verwendet hat, und jedes Gerät, das er ankündigt, wird von selbst angelegt |
| Shelly | Ein `shelly`-Gerät unter derselben Adresse, mit seinem Passwort, falls es eines hatte ([Shelly-Geräte](/de/iot/shelly/)) |
| ONVIF | Ein `onvif`-Gerät unter derselben Adresse, mit Benutzername und Passwort ([ONVIF-Kameras](/de/iot/onvif/)) |

Jeder Login wird mit dem geheimen Schlüssel von HotLoop versiegelt, bevor er gespeichert wird. Er erscheint in keinem Plan und in keiner API-Antwort und wird nie in ein Protokoll geschrieben. Ein HotLoop ohne geheimen Schlüssel legt keine Verbindung an, die einen Login trägt. Der Plan sagt das und sagt, was zu setzen ist (`HOTLOOP_SECRET_KEY_FILE`). Eine Verbindung, die HotLoop schon hat, zum selben Broker oder an derselben Adresse, bleibt, wie sie ist. Verbindungen werden zuerst angelegt, vor den Regeln.

Die Geräte hinter einem Broker kennt HotLoop erst, wenn sie sich melden. Das geschieht nach dem Anlegen der Verbindung, darum machen Sie mit einem zweiten Import die wartenden Regeln bereit. Jede Entität wird über die `unique_id` zugeordnet, die Home Assistant ihr gegeben hat und die das Gerät erneut meldet. Ein Shelly oder eine Kamera wird zu einem Gerät, und seine Tags erscheinen bei der ersten Abfrage. Eine Regel, die eine ihrer Entitäten beobachtet, wird der HotLoop-Entität mit derselben Entitäts-ID zugeordnet. Der Plan listet jede Entität auf, die er nicht zuordnen konnte, mit dem, was zu tun ist.

Integrationen, für die HotLoop keinen Treiber hat (das eigene Protokoll von ESPHome, Hue, Zigbee, Z-Wave und Matter ohne Bridge), werden wie bisher aufgelistet, mit dem Weg, sie hereinzuholen.

## Jedes Gerät wird zuerst über seine unique_id zugeordnet

Das Register von Home Assistant gibt jeder Entität eine `unique_id`. Ein Gerät, das sich beim Broker von HotLoop meldet, trägt dieselbe. HotLoop ordnet zuerst danach zu und in zweiter Linie über dieselbe `entity_id`. Eine Regel, die in Home Assistant `light.kitchen` beobachtete, beobachtet, wie HotLoop dieses Licht jetzt nennt.

Eine Entität ohne Treffer wird mit dem aufgelistet, was zu tun ist. Sie können:

* Das Gerät über MQTT hereinholen.
* Den Shelly oder die Kamera über die Adresse hinzufügen.
* Ein Zigbee-, Z-Wave-, Matter- oder Thread-Gerät über seine MQTT-Brücke anbinden. Die Brücken sind Zigbee2MQTT, Z-Wave JS UI und eine Matter-Brücke.

## Regeln, Skripte, Szenen und Bereiche kommen herüber, mit ihren Auslösern und Aktionen

| In der Sicherung | In HotLoop |
|---|---|
| `automations.yaml` | Eine Regel, Id `ha_<id>`, Beschreibung beginnt mit "Imported from Home Assistant" |
| `scripts.yaml` | Ein Skript mit derselben Id |
| `scenes.yaml` | Ein Skript, `scene_<name>`, das jede Entität auf das setzt, was die Szene aufgezeichnet hat. Eine Regel, die die Szene einschaltet, ruft es auf |
| Bereichsregister | Ein Bereich im Anlagenbaum, und die Geräte, die Home Assistant darin hatte, dort platziert |
| Entitäts- und Geräteregister | Die Zuordnung, und der Bereich, in den sich eine Aktion „Küchenlicht ausschalten“ auflöst |

Auslöser, die herüberkommen:

* Zustand, mit `from`, `to` und `for`.
* Ein Zustandsauslöser auf ein Attribut (`attribute`, mit `from` und `to`).
* Numerischer Zustand, mit einer Grenze, als Überschreitung.
* Uhrzeit und Zeitmuster (Stunden und Minuten).
* Sonne, mit einem Versatz.
* Eine Person, die eine Zone betritt oder verlässt.
* Der Start von Home Assistant, ein MQTT-Topic und ein Webhook.

Bedingungen, die herüberkommen, sind Zustand, numerischer Zustand, Tageszeit und Wochentag sowie Vorlage. Das `and`, `or` und `not` davon kommt ebenfalls herüber.

Aktionen, die herüberkommen:

* Ein Dienstaufruf auf Entitäten oder auf die Entitäten dieser Domäne in einem Bereich.
* Ein Aufruf über `homeassistant.turn_on`, `turn_off` und `toggle`.
* `script.turn_on` und das Aufrufen eines Skripts über seinen Namen.
* `scene.turn_on`.
* Verzögerung.
* Eine Bedingung mitten in einer Abfolge.
* `choose` und `if`.
* `repeat` mit einer Anzahl.
* `wait_template` mit seinem Timeout.
* `stop`.

Der Aufruf braucht einen Dienst, den die Entität von HotLoop in dieser Domäne hat.

## Namen und Daten sind die von HotLoop, darum wird jeder Aufruf exakt übersetzt

Home Assistant und HotLoop schreiben manche Dienste und ihre Daten unterschiedlich. Jeder Aufruf wird vor dem Ausführen exakt übersetzt:

* `cover.open_cover` ist `cover.open`.
* `cover.set_cover_position` ist `cover.set_position`.
* Die Ventildienste folgen demselben Muster.
* Die Helligkeit eines Lichts reicht bei HotLoop von 0 bis 100. Sie kommt aus `brightness_pct`, wie sie ist, und aus `brightness` (0 bis 255), skaliert und gerundet.

Daten, für die der Dienst von HotLoop kein Feld hat, lassen die Regel ablehnen, denn sie ändern, was das Licht tut. Beispiele sind eine Farbe, eine Farbtemperatur und ein Übergang. Eine Szene ist der einzige Ort, an dem es stattdessen weggelassen wird. Die Szene setzt weiterhin die Helligkeit und Ein oder Aus. Die `notes` des Plans sagen, welche Farben sie nicht setzt.

## Bereiche landen im Anlagenbaum

Jeder Bereich in der Sicherung wird zu einem Bereich im Anlagenbaum von HotLoop. Die Geräte, die Home Assistant darin hatte, werden dort platziert, sobald sie in HotLoop sind. Das Home-Paket ([Das Home-Paket](/de/iot/home-pack/)) baut für jeden ein Dashboard. Ein Bereich, den HotLoop unter diesem Namen schon hat, wird zusammengeführt und nicht dupliziert. Ein Gerät, das jemand schon platziert hat oder das einem platzierten Gerät folgt, bleibt, wo es ist. Ein Bereich, in dem noch nichts ist, wird trotzdem angelegt, und der Plan sagt es. Importieren Sie erneut, sobald die Geräte drin sind.

## Vorlagen kommen als Ausdrücke herüber

HotLoop wertet eine Bedingung oder einen Wert, geschrieben als ein `{{ expression }}`, aus, wenn die Regel läuft. Es nutzt seine eigene Ausdruckssprache. Der Importer liest:

* `states('light.kitchen')` und `is_state('light.kitchen', 'on')`, mit einer Liste von Zuständen.
* `has_value(...)`, `state_attr(...)`, `is_state_attr(...)` und `states.light.kitchen.state`.
* `now()` mit `.hour`, `.minute`, `.day`, `.month`, `.year`, `.weekday()` und `.isoweekday()`.
* `trigger.entity_id`, `trigger.to_state.state` und `trigger.from_state.state`.
* `and`, `or`, `not`, Vergleiche, `in`, `not in`, `is none`, Arithmetik, `~` und `x if y else z`.
* Die Filter `float` (mit einem Standardwert), `int`, `round`, `abs`, `lower`, `upper`, `string` und `length`.

Jede Entität in einer Vorlage wird im Klartext benannt. Der Plan kann dann sagen, zu welcher HotLoop-Entität jede geworden ist. Ein Wert in einem Dienstaufruf, der eine ganze Vorlage ist, wird ausgewertet, wenn der Schritt läuft. Ein Beispiel ist `brightness: "{{ states('sensor.lux') | int }}"`.

## Choose, if und repeat werden zu kleinen Skripten

Die Abfolge von HotLoop läuft von oben nach unten, also wird eine Verzweigung aus dem gebaut, was es hat. Die Bedingungen werden einmal ausgewertet, am Schritt, in der Reihenfolge, in der Home Assistant sie auswertet. Jeder Zweig wird zu einem eigenen kleinen Skript, `<rule>_b1`, `<rule>_b2`. Der Schritt ruft jedes auf und wartet darauf, wobei nur dem gewählten Zweig gesagt wird, loszulegen. Ein Zweig, der ändert, was eine spätere Bedingung liest, kann keinen zweiten Zweig wählen. Die Skripte werden mit der Regel erstellt und tragen die Markierung des Imports. Der nächste Import ersetzt sie mit allem anderen.

Ein `repeat` mit einer Anzahl wird so oft ausgeschrieben, bis zu 20 Mal.

## Eine Zone betreten und verlassen

Eine Zone zu betreten heißt, dass der Zustand der Person zur Zone wird. Sie zu verlassen heißt, dass er sich von ihr weg ändert ([Anwesenheit und der Haushalt](/de/iot/presence/)). Die Person in HotLoop ist in der kleinsten Zone, die das Telefon enthält. Eine Person, die in eine Zone innerhalb einer anderen tritt, hat die größere damit nach dieser Lesart verlassen. Der Plan sagt es. Eine Zone, die HotLoop noch nicht hat, lässt die Regel warten.

## Was nicht geraten wird

Eine Sache, die HotLoop nicht exakt sagen kann, lässt das ganze Element ablehnen, und der Plan benennt sie. Eine Regel, die Anlagen befehligt, würde laufen und das Falsche tun, wenn sie mit der Hälfte ihrer Schritte ankäme. Dasselbe gälte für einen Auslöser, der auf etwas anderes feuert als das, worauf er gefeuert hat. Das ist schlimmer, als nicht anzukommen.

Diese sind `unsupported`, mit dem Grund im Plan:

* Eine Vorlage, die nicht ein einziger Ausdruck ist.
* Eine Vorlage, die eine Funktion, einen Filter oder eine Variable außerhalb der Liste oben nutzt.
* Eine `condition` oder ein `stop` (außer einem, das den Lauf scheitern lässt) innerhalb eines `choose` oder `if`. Home Assistant beendet dort den ganzen Lauf, und ein Zweig ist ein Skript, das nur sich selbst beenden würde.
* `repeat` mit `while`, `until` oder `for_each`.
* `repeat` mit einem per Vorlage gebildeten `count`, einer Anzahl außerhalb von 1 bis 20 oder `repeat.index`.
* `choose` oder `if`, verschachtelt über die Tiefengrenze der Skripte hinaus.
* `parallel` und `wait_for_trigger`.
* Ein `wait_template` ohne Timeout.
* Ein Attributauslöser mit einer Haltezeit.
* Geräte-, Ereignis-, Kalender- und Vorlagenauslöser.
* Geräte- und Bezeichnungsziele.
* Jeder Schlüssel an einem Auslöser oder einer Bedingung, den der Importer nicht liest. Ein Schlüssel wie `weekday` ändert, was ein Auslöser bedeutet.

Drei weitere Status:

* **waiting**: Es lässt sich umwandeln, nennt aber eine Entität, die HotLoop noch nicht hat. Fügen Sie das Gerät hinzu und importieren Sie erneut.
* **exists**: HotLoop hat eine Regel oder ein Skript mit dieser ID, das kein Import erstellt hat. Es gehört Ihnen und bleibt, wie es ist.
* **ready**: exakt, jede Entität gefunden. Das Bestätigen erstellt es.

Eine Regel kommt scharf geschaltet an, es sei denn, Home Assistant hatte sie aus. Einige Dinge unterscheiden sich, ohne den Import zu stoppen, und der Plan sagt es in `notes`:

* Ein Zustandsauslöser ohne `attribute` folgt dem Zustand, nicht den Attributen.
* Ein Zeitplan läuft auf die Minute.
* Ein Webhook liegt unter `/api/webhook/<id>` von HotLoop.

## Geschützte Sicherungen öffnen sich mit dem Passwort, das Sie senden

Eine Sicherung mit Passwort ist verschlüsselt, und HotLoop liest sie mit diesem Passwort. Es liest SecureTar in den Versionen 1, 2 und 3, das ist jede Sicherung, die Home Assistant je geschrieben hat. Senden Sie das Passwort mit der Datei. Der Dialog hat ein Feld dafür, und über die API ist es der Header `X-Backup-Password`. Das Passwort öffnet die Datei und wird nirgends gespeichert. Ein falsches Passwort wird mit Namen abgelehnt, bevor irgendetwas gelesen wird.

## Berechtigungen: Der Import ist Sache eines Administrators

Eine Regel zu erstellen ist `automations.write` und ein Skript zu erstellen ist `scripts.write`. Der Import braucht beides, er ist also Sache eines Administrators. Jede Regel und jedes Skript geht durch dieselben Prüfungen wie eines, das eine Person speichert. Die Regel wird zuerst kompiliert, und was sie schreibt, geht wie bei jeder anderen Regel durch das Schreib-Gate.

Der Plan wird 30 Minuten lang für die Person gehalten, die ihn hochgeladen hat, und einmal verwendet.

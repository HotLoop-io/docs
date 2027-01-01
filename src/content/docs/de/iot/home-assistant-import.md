---
title: "Home-Assistant-Sicherung importieren"
description: "Sicherung hochladen, Plan lesen, bestätigen. Automatisierungen, Skripte und Szenen kommen als HotLoop-Regeln und -Skripte, jedes Gerät findet seine Entität."
---

Nehmen Sie das Zuhause mit, das Sie gebaut haben. Laden Sie die Sicherung hoch, die Home Assistant gemacht hat, lesen Sie, was HotLoop damit tut, und bestätigen Sie. Ihre Automatisierungen, Skripte und Szenen kommen als HotLoop-Regeln und -Skripte. Jedes Gerät, das Home Assistant kannte, wird der Entität zugeordnet, die HotLoop schon dafür hat.

Es ist das Lesen einer Datei. Nichts aus der Sicherung läuft. HotLoop behält nur die wenigen Konfigurationsdateien, die es braucht. Die Recorder-Datenbank und die Medien der Sicherung werden beim Durchlaufen der Datei übersprungen.

## So läuft es ab

1. Erstellen Sie in Home Assistant ein Backup (Einstellungen, System, Backups) und laden Sie die `.tar` herunter. Ein Backup mit Passwort ist in Ordnung: Halten Sie das Passwort bereit.
2. Zuerst ist nichts zu tun. Die Sicherung sagt, wie Home Assistant seine Geräte erreicht hat, und der Import stellt dieselben Verbindungen her (siehe "Die Geräte, mit denen Home Assistant verbunden war" unten). Geräte, die über eine Bridge hinzukommen oder die kein HotLoop-Treiber spricht, werden mit dem Weg aufgelistet, sie hereinzuholen ([MQTT-Erkennung](/de/iot/mqtt-discovery/), [Shelly-Geräte](/de/iot/shelly/), [ONVIF-Kameras](/de/iot/onvif/)).
3. Öffnen Sie in HotLoop Automation rules oder Procedures und wählen Sie Import from Home Assistant. Wählen Sie die `.tar` und geben Sie ihr Passwort ein, falls sie eines hat. Über die API ist es `POST /api/import/home-assistant` mit der `.tar` als Anfragekörper ([Die HTTP-API](/de/iot/api/)). Es wird nichts angelegt. Sie erhalten einen Plan und ein Token.
4. Lesen Sie den Plan. Jede Regel, jedes Skript und jede Szene sagt, was damit geschieht. Jede, die angelegt werden kann, hat ein Kästchen, angekreuzt.
5. Entfernen Sie das Häkchen bei allem, was Sie lieber weglassen, und bestätigen Sie. Über die API ist es `POST /api/import/home-assistant/{token}`, mit `skip` für dasselbe.

Nach dem ersten Import melden sich die Geräte hinter dem MQTT-Broker an, importieren Sie also dieselbe Sicherung ein zweites Mal: Jede Regel, die auf sie gewartet hat, kommt bereit heraus. Sie können erneut importieren, wann immer Sie ein Gerät hinzufügen. Ein zweiter Import ersetzt, was der erste erstellt hat, und lässt alles in Ruhe, was jemand von Hand geschrieben hat.

## Die Geräte, mit denen Home Assistant verbunden war

Home Assistant hält in der Sicherung jede Integration fest, die es eingerichtet hatte (`.storage/core.config_entries`), mit der Adresse und der Anmeldung, die es verwendet hat. Für die, für die HotLoop einen Treiber hat, listet der Plan eine herzustellende Verbindung auf, und das Bestätigen stellt sie her:

| Home-Assistant-Integration | In HotLoop |
|---|---|
| MQTT | Der Broker, wie ihn HotLoop für die Erkennung abhört ([MQTT-Erkennung](/de/iot/mqtt-discovery/)), unter der ID `ha-<host>` (Punkte als Bindestriche), mit derselben Anmeldung und demselben Erkennungspräfix, TLS, wenn Home Assistant es verwendet hat, und jedes Gerät, das er ankündigt, wird von selbst angelegt |
| Shelly | Ein `shelly`-Gerät unter derselben Adresse, mit seinem Passwort, falls es eines hatte ([Shelly-Geräte](/de/iot/shelly/)) |
| ONVIF | Ein `onvif`-Gerät unter derselben Adresse, mit Benutzername und Passwort ([ONVIF-Kameras](/de/iot/onvif/)) |

Jede Anmeldung wird vor dem Speichern mit dem geheimen Schlüssel von HotLoop versiegelt, erscheint in keinem Plan und in keiner API-Antwort und wird nie in ein Protokoll geschrieben. Ein HotLoop ohne geheimen Schlüssel legt keine Verbindung an, die eine Anmeldung trägt: Der Plan sagt das und was zu setzen ist (`HOTLOOP_SECRET_KEY_FILE`). Eine Verbindung, die HotLoop schon hat, zum selben Broker oder unter derselben Adresse, bleibt, wie sie ist. Verbindungen werden zuerst angelegt, vor den Regeln.

HotLoop kennt die Geräte hinter einem Broker erst, wenn sie sich melden, und das geschieht nach dem Herstellen der Verbindung. Darum macht ein zweiter Import die wartenden Regeln bereit: Er ordnet jede Entität über die `unique_id` zu, die Home Assistant ihr gegeben hat und die das Gerät erneut meldet. Ein Shelly oder eine Kamera wird zu einem Gerät, und seine Tags erscheinen bei der ersten Abfrage. Eine Regel, die eine ihrer Entitäten beobachtet, wird der HotLoop-Entität mit derselben Entitäts-ID zugeordnet, und der Plan listet jede Entität auf, die er nicht zuordnen konnte, mit dem, was zu tun ist.

Integrationen, für die HotLoop keinen Treiber hat (das eigene Protokoll von ESPHome, Hue, Zigbee, Z-Wave und Matter ohne Bridge), werden wie bisher aufgelistet, mit dem Weg, sie hereinzuholen.

## So wird ein Gerät zugeordnet

Die Registry von Home Assistant gibt jeder Entität eine `unique_id`. Ein Gerät, das sich beim Broker von HotLoop meldet, trägt dieselbe. Also ordnet HotLoop zuerst darüber zu und danach über dieselbe `entity_id`. Eine Regel, die `light.kitchen` in Home Assistant beobachtete, beobachtet das, was HotLoop jetzt dieses Licht nennt.

Eine Entität ohne Treffer wird mit dem aufgelistet, was zu tun ist. Binden Sie das Gerät über MQTT ein, oder fügen Sie den Shelly oder die Kamera per Adresse hinzu. Bei einem Zigbee-, Z-Wave-, Matter- oder Thread-Gerät nutzen Sie seine MQTT-Bridge. Das sind Zigbee2MQTT, Z-Wave JS UI oder eine Matter-Bridge.

## Was mitkommt

| In der Sicherung | In HotLoop |
|---|---|
| `automations.yaml` | Eine Regel, Id `ha_<id>`, Beschreibung beginnt mit "Imported from Home Assistant" |
| `scripts.yaml` | Ein Skript mit derselben Id |
| `scenes.yaml` | Ein Skript, `scene_<name>`, das jede Entität auf das setzt, was die Szene aufgezeichnet hat. Eine Regel, die die Szene einschaltet, ruft es auf |
| Bereichsregister | Ein Bereich im Anlagenbaum, und die Geräte, die Home Assistant darin hatte, dort platziert |
| Entitäts- und Geräteregister | Die Zuordnung, und der Bereich, in den sich eine Aktion „Küchenlicht ausschalten“ auflöst |

Auslöser: Zustand (mit `from`, `to` und `for`), numerischer Zustand (eine Grenze, als Durchgang), Uhrzeit. Außerdem Zeitmuster (Stunden und Minuten), Sonne mit Versatz, Start von Home Assistant, MQTT-Topic und Webhook.

Bedingungen: Zustand, numerischer Zustand, Tageszeit und Wochentag, Vorlage sowie `and`, `or` und `not` davon.

Aktionen: ein Dienstaufruf auf Entitäten oder auf die Entitäten eines Bereichs dieser Domain. Auch die Aufrufe `homeassistant.turn_on`, `turn_off` und `toggle` funktionieren. Auch das Aufrufen eines Skripts über seinen Namen funktioniert. Ebenso `script.turn_on` und `scene.turn_on`. Verzögerung und eine Bedingung mitten in einer Sequenz funktionieren ebenfalls. Der Aufruf braucht einen Dienst, den die HotLoop-Entität dieser Domain hat.

## Namen und Daten sind die von HotLoop

Home Assistant und HotLoop schreiben manche Dienste und deren Daten unterschiedlich. Jeder Aufruf wird vor dem Ausführen exakt übersetzt. `cover.open_cover` ist `cover.open`. `cover.set_cover_position` ist `cover.set_position`. Die Ventildienste entsprechend. Die Helligkeit eines Lichts ist die 0 bis 100 von HotLoop. Sie kommt aus `brightness_pct` unverändert und aus `brightness` (0 bis 255) skaliert und gerundet. Daten, für die der Dienst von HotLoop kein Feld hat (eine Farbe, eine Farbtemperatur, ein Übergang), lassen die Regel ablehnen. Sie ändern, was das Licht tut. Eine Szene ist der einzige Ort, an dem sie stattdessen weggelassen werden. Die Szene setzt weiterhin Helligkeit und An oder Aus. Die `notes` des Plans sagen, welche Farben sie nicht setzt.

## Bereiche

Jeder Bereich im Backup wird zu einem Bereich im Anlagenbaum von HotLoop. Die Geräte, die Home Assistant darin hatte, werden dort platziert, sobald sie in HotLoop sind. Das Home-Paket ([Das Home-Paket](/de/iot/home-pack/)) baut für jeden ein Dashboard. Ein Bereich, den HotLoop unter diesem Namen schon hat, wird verbunden, nicht dupliziert. Ein Gerät, das jemand schon platziert hat oder das einem von jemandem platzierten folgt, bleibt, wo es ist. Ein Bereich, in dem noch nichts ist, wird trotzdem angelegt, und der Plan sagt es. Importieren Sie erneut, sobald die Geräte da sind.

## Vorlagen

Eine Bedingung oder ein Wert, der als ein einziges `{{ expression }}` geschrieben ist, wird beim Ausführen der Regel ausgewertet. Sie nutzt die Ausdruckssprache von HotLoop. Was der Import liest:

- `states('light.kitchen')` und `is_state('light.kitchen', 'on')`, mit einer Liste von Zuständen. Außerdem `has_value(...)`, `state_attr(...)`, `is_state_attr(...)` und `states.light.kitchen.state`
- `now()` mit `.hour`, `.minute`, `.day`, `.month`, `.year`, `.weekday()` und `.isoweekday()`
- `trigger.entity_id`, `trigger.to_state.state` und `trigger.from_state.state`
- `and`, `or`, `not`, Vergleiche, `in`, `not in`, `is none`, Arithmetik, `~` und `x if y else z`
- die Filter `float` (mit einem Standardwert), `int`, `round`, `abs`, `lower`, `upper`, `string` und `length`

Jede Entität in einer Vorlage wird offen benannt. Der Plan kann sagen, welche HotLoop-Entität aus jeder geworden ist. Ein Wert in einem Dienstaufruf kann eine ganze Vorlage sein (`brightness: "{{ states('sensor.lux') | int }}"`). Er wird beim Ausführen des Schritts ausgewertet.

## Choose, if und repeat

Die Sequenz von HotLoop läuft von oben nach unten, also wird ein Zweig aus dem gebaut, was sie hat. Die Bedingungen werden einmal ausgewertet, am Schritt, in der Reihenfolge, in der Home Assistant sie auswertet. Jeder Zweig wird zu einem kleinen eigenen Skript, `<rule>_b1`, `<rule>_b2`. Der Schritt ruft jedes auf und wartet darauf. Nur dem gewählten Zweig wird gesagt, loszulaufen. Ein Zweig, der ändert, was eine spätere Bedingung liest, kann keinen zweiten Zweig wählen. Die Skripte werden mit der Regel angelegt und tragen die Markierung des Imports. Der nächste Import ersetzt sie mit allem anderen.

Ein `repeat` mit einer Anzahl wird so oft ausgeschrieben, bis zu 20 Mal.

## Zonen

In eine Zone zu kommen heißt, dass der Zustand der Person zur Zone wird. Sie zu verlassen heißt, dass er sich davon ändert ([Anwesenheit und Haushalt](/de/iot/presence/)). Die Person in HotLoop befindet sich in der kleinsten Zone, die das Telefon enthält. Eine Person, die eine Zone innerhalb einer anderen betritt, hat nach dieser Lesart die größere verlassen. Der Plan sagt es. Eine Zone, die HotLoop noch nicht hat, lässt die Regel warten.

## Was nicht geraten wird

Eine einzige Sache, die HotLoop nicht genau ausdrücken kann, lässt das ganze Element ablehnen, und der Plan nennt sie. Eine Regel, die Anlagen steuert, könnte mit halb so vielen Schritten ankommen. Sie könnte mit einem Auslöser ankommen, der auf etwas anderes anspricht als vorher. Sie würde laufen und das Falsche tun, und das ist schlimmer als nicht anzukommen.

Darum sind diese `unsupported`, mit dem Grund im Plan. Eine Jinja-Vorlage, die nicht ein einzelner Ausdruck ist, ist nicht unterstützt. `choose` und `if` kommen als Zweig-Hilfsskripte an. Ein `repeat` mit einem ganzzahligen `count` von 1 bis 20 wird so oft ausgeschrieben. Ein `repeat` mit `while`, `until` oder `for_each` ist nicht unterstützt. Eine Vorlagenzahl, eine Zahl außerhalb von 1 bis 20 und `repeat.index` sind ebenfalls nicht unterstützt. Ein `choose` oder `if`, das tiefer als die Skripttiefengrenze verschachtelt ist, wird abgelehnt. Eine einfache `condition` oder ein `stop`, das den Lauf nicht scheitern lässt, in einem Zweig wird abgelehnt. `parallel` und `wait_for_trigger` sind nicht unterstützt. Ein `wait_template` ohne Timeout ist nicht unterstützt. Attribut-Auslöser fallen weg, ebenso Geräte-, Zonen-, Ereignis-, Kalender- und Vorlagen-Auslöser. Auch Geräte- und Label-Ziele fallen weg. Jeder Schlüssel an einem Auslöser oder einer Bedingung, den der Import nicht liest, fällt weg. Ein Schlüssel wie `weekday` ändert, was ein Auslöser bedeutet.

Drei weitere Status:

- **waiting**: Es lässt sich umwandeln, nennt aber eine Entität, die HotLoop noch nicht hat. Fügen Sie das Gerät hinzu und importieren Sie erneut.
- **exists**: HotLoop hat eine Regel oder ein Skript mit dieser Id, das kein Import angelegt hat. Es gehört Ihnen und bleibt, wie es ist.
- **ready**: exakt, jede Entität gefunden. Bestätigen legt es an.

Eine Regel kommt scharf geschaltet an, es sei denn, Home Assistant hatte sie aus. Einige Dinge unterscheiden sich, ohne den Import zu stoppen, und der Plan sagt es in `notes`. Der Zustandsauslöser von HotLoop folgt dem Zustand, nicht seinen Attributen. Ein Zeitplan läuft auf die Minute. Ein Webhook liegt unter `/api/webhook/<id>` von HotLoop.

## Geschützte Sicherungen

Ein mit einem Passwort erstelltes Backup ist verschlüsselt. HotLoop liest es mit diesem Passwort. Es liest SecureTar in den Versionen 1, 2 und 3, also jedes Backup, das Home Assistant je geschrieben hat. Senden Sie das Passwort mit der Datei. Der Dialog hat ein Feld dafür. Über die API ist es der Header `X-Backup-Password`. Das Passwort öffnet die Datei und wird nirgends gespeichert. Ein falsches Passwort wird ausdrücklich abgelehnt, bevor irgendetwas gelesen wird.

## Rechte

Eine Regel anzulegen erfordert `automations.write`, ein Skript anzulegen `scripts.write`. Der Import braucht beides, ist also Sache eines Administrators. Jede Regel und jedes Skript geht durch dieselben Prüfungen wie eines, das eine Person speichert. Die Regel wird zuerst kompiliert. Was sie schreibt, läuft wie bei jeder anderen Regel durch das Write Gate.

Der Plan wird 30 Minuten gehalten, für die Person, die ihn hochgeladen hat, und einmal verwendet.

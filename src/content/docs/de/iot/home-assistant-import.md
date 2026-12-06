---
title: "Home-Assistant-Sicherung importieren"
description: "Sicherung hochladen, Plan lesen, bestätigen. Automatisierungen, Skripte und Szenen kommen als HotLoop-Regeln und -Skripte, jedes Gerät findet seine Entität."
sidebar:
  badge:
    text: Next release
    variant: caution
---

:::caution[Kommt mit der nächsten Version]
HotLoop core 4.25.7 ist die neueste Version und enthält noch nicht, was diese Seite beschreibt. Eine Installation von 4.25.7 stimmt nicht mit dieser Seite überein.
:::

Nehmen Sie das Zuhause mit, das Sie gebaut haben. Laden Sie die Sicherung hoch, die Home Assistant gemacht hat, lesen Sie, was HotLoop damit tut, und bestätigen Sie. Ihre Automatisierungen, Skripte und Szenen kommen als HotLoop-Regeln und -Skripte. Jedes Gerät, das Home Assistant kannte, wird der Entität zugeordnet, die HotLoop schon dafür hat.

Es ist das Lesen einer Datei. Nichts aus der Sicherung läuft. HotLoop behält nur die wenigen Konfigurationsdateien, die es braucht. Die Recorder-Datenbank und die Medien der Sicherung werden beim Durchlaufen der Datei übersprungen.

## So läuft es ab

1. Machen Sie in Home Assistant eine Sicherung ohne Passwort (Einstellungen, System, Sicherungen) und laden Sie die `.tar` herunter.
2. Richten Sie Ihre Geräte zuerst auf HotLoop aus, damit es etwas zuzuordnen gibt. Schicken Sie MQTT-Geräte an den Broker von HotLoop ([MQTT-Erkennung](/de/iot/mqtt-discovery/)). Fügen Sie Shellys und Kameras per Adresse hinzu ([Shelly-Geräte](/de/iot/shelly/), [ONVIF-Kameras](/de/iot/onvif/)).
3. `POST /api/import/home-assistant` mit der `.tar` als Anfragekörper ([Die HTTP-API](/de/iot/api/)). Es wird nichts angelegt. Sie erhalten einen Plan und ein Token.
4. Lesen Sie den Plan. Jede Regel, jedes Skript und jede Szene sagt, was mit ihr geschieht.
5. `POST /api/import/home-assistant/{token}`, um es anzulegen, mit `skip` für alles, was Sie lieber weglassen.

Sie können erneut importieren, sooft Sie ein Gerät hinzufügen. Ein zweiter Import ersetzt, was der erste angelegt hat, und lässt alles in Ruhe, was jemand von Hand geschrieben hat.

## So wird ein Gerät zugeordnet

Die Registry von Home Assistant gibt jeder Entität eine `unique_id`. Ein Gerät, das sich beim Broker von HotLoop meldet, trägt dieselbe. Also ordnet HotLoop zuerst darüber zu und danach über dieselbe `entity_id`. Eine Regel, die `light.kitchen` in Home Assistant beobachtete, beobachtet das, was HotLoop jetzt dieses Licht nennt.

Eine Entität ohne Treffer wird mit dem aufgelistet, was zu tun ist. Binden Sie das Gerät über MQTT ein, oder fügen Sie den Shelly oder die Kamera per Adresse hinzu. Bei einem Zigbee-, Z-Wave-, Matter- oder Thread-Gerät nutzen Sie seine MQTT-Bridge. Das sind Zigbee2MQTT, Z-Wave JS UI oder eine Matter-Bridge.

## Was mitkommt

| In der Sicherung | In HotLoop |
|---|---|
| `automations.yaml` | Eine Regel, Id `ha_<id>`, Beschreibung beginnt mit "Imported from Home Assistant" |
| `scripts.yaml` | Ein Skript mit derselben Id |
| `scenes.yaml` | Ein Skript, `scene_<name>`, das jede Entität auf das setzt, was die Szene aufgezeichnet hat. Eine Regel, die die Szene einschaltet, ruft es auf |
| Registries für Entitäten, Geräte und Bereiche | Die Zuordnung, und der Bereich, zu dem sich eine Aktion "Küchenlichter ausschalten" ausdehnt |

Auslöser: Zustand (mit `from`, `to` und `for`), numerischer Zustand (eine Grenze, als Durchgang), Uhrzeit. Außerdem Zeitmuster (Stunden und Minuten), Sonne mit Versatz, Start von Home Assistant, MQTT-Topic und Webhook.

Bedingungen: Zustand, numerischer Zustand, Tageszeit und Wochentag sowie `and`, `or` und `not` davon.

Aktionen: ein Dienstaufruf auf Entitäten oder auf die Entitäten eines Bereichs dieser Domain. Auch die Aufrufe `homeassistant.turn_on`, `turn_off` und `toggle` funktionieren. Auch das Aufrufen eines Skripts über seinen Namen funktioniert. Ebenso `script.turn_on` und `scene.turn_on`. Verzögerung und eine Bedingung mitten in einer Sequenz funktionieren ebenfalls. Der Aufruf braucht einen Dienst, den die HotLoop-Entität dieser Domain hat.

## Was nicht geraten wird

Eine einzige Sache, die HotLoop nicht genau ausdrücken kann, lässt das ganze Element ablehnen, und der Plan nennt sie. Eine Regel, die Anlagen steuert, könnte mit halb so vielen Schritten ankommen. Sie könnte mit einem Auslöser ankommen, der auf etwas anderes anspricht als vorher. Sie würde laufen und das Falsche tun, und das ist schlimmer als nicht anzukommen.

Darum sind diese `unsupported`, mit dem Grund im Plan. Jinja-Vorlagen an beliebiger Stelle (in einer Bedingung, einem Wert, einer Verzögerung) sind nicht unterstützt. Ebenso `choose`, `if`, `repeat`, `parallel`, `wait_template` und `wait_for_trigger`. Attribut-Auslöser fallen weg, ebenso Geräte-, Zonen-, Ereignis-, Kalender- und Vorlagen-Auslöser. Auch Geräte- und Label-Ziele fallen weg. Jeder Schlüssel an einem Auslöser oder einer Bedingung, den der Import nicht liest, fällt weg. Ein Schlüssel wie `weekday` ändert, was ein Auslöser bedeutet.

Drei weitere Status:

- **waiting**: Es lässt sich umwandeln, nennt aber eine Entität, die HotLoop noch nicht hat. Fügen Sie das Gerät hinzu und importieren Sie erneut.
- **exists**: HotLoop hat eine Regel oder ein Skript mit dieser Id, das kein Import angelegt hat. Es gehört Ihnen und bleibt, wie es ist.
- **ready**: exakt, jede Entität gefunden. Bestätigen legt es an.

Eine Regel kommt scharf geschaltet an, es sei denn, Home Assistant hatte sie aus. Einige Dinge unterscheiden sich, ohne den Import zu stoppen, und der Plan sagt es in `notes`. Der Zustandsauslöser von HotLoop folgt dem Zustand, nicht seinen Attributen. Ein Zeitplan läuft auf die Minute. Ein Webhook liegt unter `/api/webhook/<id>` von HotLoop.

## Geschützte Sicherungen

Eine mit Passwort erstellte Sicherung ist verschlüsselt. Machen Sie in Home Assistant eine ohne Passwort und importieren Sie diese.

## Rechte

Eine Regel anzulegen erfordert `automations.write`, ein Skript anzulegen `scripts.write`. Der Import braucht beides, ist also Sache eines Administrators. Jede Regel und jedes Skript geht durch dieselben Prüfungen wie eines, das eine Person speichert. Die Regel wird zuerst kompiliert. Was sie schreibt, läuft wie bei jeder anderen Regel durch das Write Gate.

Der Plan wird 30 Minuten gehalten, für die Person, die ihn hochgeladen hat, und einmal verwendet.

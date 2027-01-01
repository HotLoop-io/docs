---
title: "Anlagenbaum"
description: "Ein ISA-95-Baum vom Unternehmen bis zur Anlage, dazu Bezeichnungen, damit Regeln und Agenten von der Pumpe reden statt von Register 40001."
---

Ein Werk ordnet sich schon selbst, und jedes SCADA, MES und jeder Historian, den es besitzt, nutzt ISA-95. Die Ebenen sind Unternehmen, Standort, Bereich, Linie, Zelle, Einheit und Anlage. HotLoop verwendet genau diesen einen Baum und nicht eine Liste für Hallen, eine zweite für Bereiche und eine dritte für Geräte. Was daran hängt, steht unter [Entitäten](/de/iot/entities/).

## Sieben Ebenen decken ein Unternehmen bis hinunter zu einem Motor ab

| Ebene | Was es meist ist |
|---|---|
| `enterprise` | Das Unternehmen |
| `site` | Ein Werk |
| `area` | Eine Abteilung oder ein Gebäude: Verpackung, Betriebsmittel, Tanklager |
| `line` | Eine Produktionslinie |
| `cell` | Eine Arbeitszelle an einer Linie oder eine Prozesszelle in einer Chargenanlage |
| `unit` | Eine Produktionseinheit: ein Reaktor, ein Kühler, ein Ofen |
| `equipment` | Eine Maschine oder ein Teil davon: eine Pumpe, ein Skid, ein Motor |

Ein Kind steht immer auf einer niedrigeren Ebene als sein Elternknoten, ein Standort kommt also nie unter eine Linie. Es kann Ebenen überspringen. Eine Einheit direkt unter einem Bereich ist in Ordnung, ebenso eine Linie direkt unter einem Standort in einem Werk ohne Bereiche. Die einzige Ausnahme ist `equipment` in `equipment`, denn ein Skid enthält Pumpen und eine Pumpe enthält einen Motor. ISA-95 hört lange auf, Ebenen zu benennen, bevor ein Werk aufhört, Dinge zu verschachteln. Ein Knoten kann auf jeder Ebene an der Wurzel stehen, und die meisten Werke beginnen bei `site`.

Zwei Geschwister mit gleicher Ebene und gleichem Namen sind derselbe Ort, deshalb lehnt der Baum das zweite ab.

Ein Knoten kann nie sein eigener Vorfahr werden, also wird es abgelehnt, einen Knoten unter sich selbst oder unter irgendetwas unterhalb von ihm zu verschieben. Eine Schleife entsteht nur, wenn jemand die Tabelle `equipment` von Hand bearbeitet. Tut das jemand, bleibt nichts hängen, was den Baum durchläuft. Die Änderung eines Knotens in der Schleife wird abgelehnt. Die Meldung nennt die Knoten und sagt Ihnen, bei einem von ihnen `parent_id` auf NULL zu setzen.

## Der Text für Standort, Bereich und Linie funktioniert weiter und bleibt im Gleichschritt mit dem Baum

Jedes Gerät hat Freitextfelder `site`, `area` und `line`, seit es den Baum noch nicht gab. Sie verschwinden nicht. Der Geräteeditor der 4.15 schreibt sie. `list_devices` und `describe_device` lesen sie, und ebenso jeder Agent und jedes Skript, das jemand dagegen geschrieben hat. Deshalb hält HotLoop Text und Baum in beiden Richtungen im Gleichschritt, in derselben Transaktion wie die Änderung.

**Ein Gerät mit Text und ohne `equipmentId` zu speichern** findet den Standort, den Bereich und die Linie, die der Text nennt, oder legt sie an. Jeder kommt unter den vorigen, und das Gerät landet auf dem tiefsten. Zwei Geräte mit demselben Text landen auf demselben Knoten, und nichts wird je doppelt angelegt. Der Text, den Sie gesendet haben, wird genau so gespeichert. Ein Client, der nichts vom Baum weiß, bekommt zurück, was er immer bekommen hat, plus eine `equipmentId`, die er ignorieren kann.

**Ein Gerät mit einer `equipmentId` zu speichern, die es verschiebt**, übernimmt den Text aus dem Pfad des Knotens. Jeder mitgekommene Text wird ersetzt. Setzen Sie ein Gerät auf eine Zelle unter `Plant A / Packing / Line 2`, und sein Text wird zu `Plant A`, `Packing` und `Line 2`.

Zwei Einzelheiten machen das für Clients sicher, die den Baum nicht kennen:

* Ein Text, der noch sagt, was der aktuelle Knoten des Geräts sagt, lässt das Gerät, wo es ist. Der Text hat nur drei Spalten. Ein Gerät auf einer Zelle oder einer Maschine unterhalb seiner Linie kann also nur die Linie nennen. Es mit demselben Text zu speichern, schiebt es nicht auf die Linie hinauf.
* Ein Client kann ein Gerät lesen und es komplett zurückschicken, mit `equipmentId` und allem, aber mit geändertem Text. Er bekommt die Textänderung. Die `equipmentId`, die er zurückgeschickt hat, ist die, die das Gerät schon hatte, also ist es kein Verschieben. Der Text entscheidet.

Ein Standort wird überall gefunden, nicht nur an der Wurzel. Wenn Sie `Plant A` unter ein Unternehmen setzen, legt das nächste Gerät, das `Plant A` sagt, deshalb keinen zweiten an.

**Einen Knoten umzubenennen oder zu verschieben** schreibt den Text jedes Geräts an oder unter diesem Knoten um, in derselben Transaktion. Schlägt irgendetwas davon fehl, ist nichts davon geschehen. Beides im Gleichschritt zu halten sollte verhindern, dass ein Baum das eine sagt und ein Gerätetext etwas anderes. Die Antwort und das Systemprotokoll listen jedes Gerät auf, dessen Text sich geändert hat.

### Das Upgrade baut den Baum aus dem Text, den Sie schon haben

Das Upgrade baut den Baum aus dem Text, den jedes vorhandene Gerät schon trägt:

* Ein Standort pro verschiedenem Standortnamen.
* Ein Bereich pro verschiedenem Bereichsnamen unter seinem Standort.
* Eine Linie pro verschiedener Linie unter ihrem Bereich.
* Jedes Gerät auf dem tiefsten Knoten, den sein Text nennt.

Ein Gerät mit Bereich und ohne Standort bekommt einen Bereich an der Wurzel. Ein Gerät mit Linie und ohne Bereich bekommt eine Linie direkt unter seinem Standort. Ein Text, der nur aus Leerzeichen besteht, nennt nichts.

Das Upgrade verwendet den Text genau so, wie er gespeichert ist, mit Leerzeichen und Groß- und Kleinschreibung. Aus den Namen des Baums wird der Text später neu geschrieben. Kürzen beim Upgrade würde jedes Gerät mit einem überzähligen Leerzeichen still umbenennen. Beim Upgrade ändert sich kein Gerätetext. Jedes Gerät, das das Upgrade eingeordnet hat, bleibt beim erneuten, unberührten Speichern, wo es ist, und lässt den Baum um nichts wachsen.

## Ein Knoten, unter dem etwas hängt, lässt sich nicht löschen

**Ein Knoten, unter dem irgendetwas hängt, wird abgelehnt**, seien es Kindknoten oder darauf platzierte Geräte. Verschieben Sie sie zuerst. Die Ablehnung nennt, was im Weg ist.

Die Alternative war, die Kinder an den Elternknoten des gelöschten Knotens zu hängen. Das verschiebt jedes Gerät darunter und schreibt deren Text um, unter einem Knoten, den niemand angefasst hat. Es kann auch eine Linie direkt unter einen Standort setzen, ohne Bereich dazwischen, und diesen Baum hat niemand gezeichnet. Die Geräte stattdessen zu lösen, ließe ihren Text einen Ort nennen, den es nicht mehr gibt. Das nächste Speichern eines von ihnen würde den Knoten stillschweigend neu anlegen. Beides überrascht, eine Ablehnung, die sagt, was zu verschieben ist, nicht.

Entitäten, die auf einem gelöschten Knoten platziert waren, verlieren die Platzierung und folgen wieder ihrem Gerät.

## Auch Entitäten sitzen im Baum, ein Tag kann also im Ofen liegen, während seine SPS bei den Betriebsmitteln liegt

Jede Entitätsantwort trägt drei weitere Felder:

| Feld | Was |
|---|---|
| `equipment_id` | Wo die Entität selbst platziert ist, oder null, wenn sie einfach dahin geht, wohin ihr Gerät geht |
| `area_id` | Der nächste `area` am Knoten der Entität oder darüber, oder der Knoten ihres Geräts, wenn sie keinen hat. Alles, was nach Bereich gruppiert, liest dieses Feld. Null, wenn darüber kein Bereich liegt |
| `labels` | Die label_ids der Entität |

Der eigene Platz einer Entität geht vor dem ihres Geräts. Das ist wichtig bei einem Gerät, das eine ganze SPS ist. Ihr Temperatur-Tag gehört in den Ofen, und ihr Kühler-Tag gehört zu den Betriebsmitteln. Eine Entität platzieren Sie mit `PUT /api/entities/{entity_id}`:

```json
{ "equipment_id": 42, "labels": ["critical"] }
```

`"equipment_id": null` geht zurück zum Folgen des Geräts, und `labels` ersetzt die gesamte Menge. Beides braucht `entities.write`, wie jedes andere Registerfeld.

## Bezeichnungen versehen Geräte und Entitäten mit Namen, die Ihr Team schon benutzt

Eine Bezeichnung ist ein Etikett im alltäglichen Sinn, etwa `critical`, `line 1 utilities` oder `calibrate quarterly`. Geräte und Entitäten tragen beliebig viele davon.

Eine Bezeichnung hat eine `label_id` und einen `name`. HotLoop bildet die `label_id` beim ersten Mal aus dem Namen, mit Kleinbuchstaben, Ziffern und Unterstrichen. Bei einer Kollision folgen `_2`, dann `_3`. Sie ändert sich nie, denn darauf beziehen sich Automatisierungen und Bildschirme. Der Name kann sich jederzeit ändern. Beim Anlegen können Sie die `label_id` auch selbst wählen.

Das Löschen einer Bezeichnung nimmt sie von allem, was sie trägt.

Gerätebezeichnungen werden mit `PUT /api/devices/{id}/labels` gesetzt, nicht über `POST /api/devices`. Jeder Client, der heute ein Gerät speichert, sendet das ganze Gerät ohne Bezeichnungen. Er würde sie bei jedem Speichern löschen.

## Jede Anlagen- und Bezeichnungsroute, mit ihrer Berechtigung

Die Endpunkte für Anlagen und Bezeichnungen verwenden Feldnamen in snake_case, wie die Entitäts-Endpunkte. Der Baum ist das Bereichsregister des Entitätsmodells, geformt für dieselben Verbraucher. Das neue Feld des Geräts heißt `equipmentId`, in camelCase, wie der Rest der Geräte-API.

| Endpunkt | Berechtigung | Was |
|---|---|---|
| `GET /api/equipment` | `equipment.read` | Jeder Knoten, mit seinem `path` aus Namen von der Wurzel. Filter: `?level=` |
| `GET /api/equipment/{id}` | `equipment.read` | `{"equipment", "children", "devices", "entities"}`: der Knoten, die Knoten direkt darunter und das, was direkt darauf platziert ist |
| `POST /api/equipment` | `equipment.write` | `{"parent_id", "level", "name", "description"}` |
| `PUT /api/equipment/{id}` | `equipment.write` | Jedes von `name`, `description`, `level`, `parent_id` (null für die Wurzel). Antwortet `{"equipment", "devices_rewritten"}` |
| `DELETE /api/equipment/{id}` | `equipment.write` | Wird mit 409 abgelehnt, solange etwas darunter hängt |
| `GET /api/labels` | `equipment.read` | Jede Bezeichnung |
| `GET /api/labels/{label_id}` | `equipment.read` | `{"label", "devices", "entities"}`, die sie tragen |
| `POST /api/labels` | `equipment.write` | `{"label_id"?, "name", "color", "icon", "description"}` |
| `PUT /api/labels/{label_id}` | `equipment.write` | Name, Farbe, Symbol, Beschreibung. Nie die label_id |
| `DELETE /api/labels/{label_id}` | `equipment.write` | Entfernt sie von allem |
| `PUT /api/devices/{id}/labels` | `equipment.write` | `{"labels": [...]}`, die ganze Menge |
| `POST /api/devices` | `devices.write` | Bekommt die optionale `equipmentId`, wie oben |
| `GET /api/devices/{id}` | `devices.read` | Bekommt `labels` neben `device` und `tags` |

Zwei Berechtigungen regeln die Routen:

* Jede Rolle hat `equipment.read`, denn Standort und Bereich eines Geräts sagten einem Betrachter schon, wo etwas steht.
* Nur der Administrator hat `equipment.write`, denn das Umbenennen oder Verschieben eines Knotens ist Konfiguration. Es schreibt Standort, Bereich und Linie jedes Geräts darunter um.

Jede Änderung landet im Systemprotokoll, Kategorie `config`, Betreff `equipment:<id>` oder `label:<label_id>`.

## MCP-Agenten sehen denselben Text wie immer, plus den Baum

`list_devices` und `describe_device` antworten wie immer aus dem Text, und ihre Ausgabe ändert sich nicht. Sie können den Baum um ein Gerät herum umordnen, ohne etwas zu bewegen, was ein Agent sieht. Setzen Sie ein Unternehmen über seinen Standort, eine Zelle unter seine Linie oder fügen Sie eine Bezeichnung hinzu. Ändert der Baum den Text doch, etwa durch eine Umbenennung, sieht der Agent den neuen Text. Es ist dasselbe, als hätte ihn jemand in das Gerät getippt.

`list_entities` ist der Ort, an dem Agenten den Baum sehen. Es filtert nach einem Knoten und allem darunter und gibt den Platz jeder Entität an. Siehe [Agentenzugriff](/de/iot/mcp/#entitäten).

## Sicherungen tragen den Baum, und alte Sicherungen lassen sich weiter wiederherstellen

`equipment`, `labels`, `entity_labels` und `device_labels` sind in der Sicherung, ebenso die neuen Spalten `equipment_id`. `equipment` verweist auf sich selbst (`parent_id`), was eine Wiederherstellung nicht ordnen kann. Nach dem Verschieben eines Knotens kann ein Elternknoten leicht nach seinem Kind gespeichert sein. Die Bedingung ist `DEFERRABLE INITIALLY DEFERRED`, sie wird also geprüft, wenn die Wiederherstellung festschreibt, sobald alle Zeilen drin sind. Dasselbe gilt für alles andere, was den Baum in mehr als einer Anweisung umschreibt.

Eine Sicherung, die vor dieser Version erstellt wurde, lässt sich weiterhin wiederherstellen, obwohl ihre Dateien `devices` und `entities` eine Spalte weniger haben. Eine neue Spalte wird immer am Ende angefügt, also lädt die Wiederherstellung sie in die ersten Spalten der Tabelle. Die neue bekommt ihren Standardwert. Danach ordnet die Wiederherstellung jedes wiederhergestellte Gerät anhand seines Textes in den Baum ein, so wie es das Upgrade getan hätte.

## Den Baum auf dem Werk-Bildschirm aufbauen

Der Werk-Bildschirm zeigt den Baum seitlich, mit einer Karte für den gewählten Knoten. Die Karte enthält seinen Pfad, die Geräte darauf, die darauf platzierten Entitäten und was darunter liegt. Ein Administrator kann:

* Einen Knoten an der Wurzel oder unter dem gewählten hinzufügen.
* Einen Knoten umbenennen, seine Ebene ändern, ihn verschieben oder löschen.
* Ein Gerät auf einem Knoten platzieren oder eines davon wegnehmen.
* Die Bezeichnungen eines Geräts setzen.

Die Ebenenliste bietet nur die Ebenen an, die die Regeln erlauben, sowohl gegenüber dem Elternknoten als auch gegenüber den Kindern, die schon darunter liegen. Ein Verschieben bietet nur die Elternknoten an, unter die ein Knoten dieser Ebene passt. Es bietet nie den Knoten selbst oder etwas darunter an. Der Server prüft alles noch einmal. Eine Ablehnung, etwa beim Löschen, wenn noch etwas darunter liegt, wird genau so angezeigt, wie der Server sie geschrieben hat. Ein Gerät zu verschieben ist dasselbe Speichern wie im Geräteeditor, mit einer `equipmentId`. Der Text folgt dem Baum, wie oben beschrieben.

Bezeichnungen werden unten auf dem Bildschirm verwaltet. Jede hat einen Namen, eine Farbe und eine Beschreibung, und die `label_id` wird einmal gewählt und steht dann fest. Entitäten bekommen ihren Platz und ihre Bezeichnungen aus ihrer Schublade auf dem Bildschirm Entitäten.

Alle anderen sehen denselben Bildschirm, ohne etwas, das sie drücken könnten.

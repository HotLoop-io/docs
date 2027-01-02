---
title: "Hochleistungs-HMI und Web-HMI"
description: "Hochleistungs-HMI und Web-HMI-Software im Browser. HotLoop Glass läuft auf einem Panel, an der Wand und auf dem Telefon. Kostenlos, ohne Lizenzschlüssel."
sidebar:
  label: "Glass"
---

Ein Werk mit einem Bildschirm pro Station endet bei vierzig Bildschirmen, die niemand ohne Ingenieur ändern kann. HotLoop Glass ersetzt sie durch Seiten aus Karten, die jemand aus der Halle einmal baut. Anzeigen, Trends, Listen von Entitäten, ein Button, der die Pumpe startet, ein Grundriss mit den Temperaturen dort, wo die Zonen sind. Bauen Sie so viele, wie das Werk braucht. Geben Sie jeden den Rollen, die ihn brauchen, oder dem einen Bildschirm, auf dem er lebt. Das alte Board ist nur einer davon.

Glass gibt es in HotLoop IoT, Edge und Gateway, und das Relay hat keine Oberfläche und keine Glass-Bildschirme. Der Glass-Panel-Modus ist aus dieser Seite gebaut und aus nichts sonst, also liest sich der Rest der Seite so, wie er es tut.

## Hochleistungs-HMI, gebaut für ISA-101

Überladene Bildschirme bremsen die Bediener. HotLoop Glass liefert Hochleistungs-Bedienbilder nach ISA-101, die ruhig bleiben, wenn die Linie ausgelastet ist. [Sprechen Sie mit einem Ingenieur](https://hotloop.io/talk-to-an-engineer/).

## ISA-101-HMI, das Bediener auf einen Blick lesen

ISA-101-HMI hält das Bild sauber. HotLoop Glass folgt dieser Praxis, damit Ihr Team den Zustand der Linie sieht und keine Wand aus Farben. [HotLoop kostenlos testen](/de/iot/install/).

## Web-HMI und webbasierte HMI-Software im Browser

Bauen Sie nicht mehr für jede Station einen eigenen Client. HotLoop Glass ist Web-HMI und webbasierte HMI-Software, die Sie im Browser öffnen. [HotLoop kostenlos testen](/de/iot/install/).

## Mobile HMI und browserbasierte HMI auf dem Gerät, das Sie schon haben

Mobile HMI und browserbasierte HMI bedeuten dasselbe Bild auf dem Telefon, dem Tablet oder dem Panel. HotLoop Glass ist dieses Bild und responsive HMI-Software: ein Layout, das sich vom Panel-PC bis zum Telefon anpasst. [HotLoop herunterladen](/de/iot/install/) und Glass auf dem Telefon öffnen.

## Warum ein Glass-Bildschirm das Werk nie befehligt und nie ein Telefon-Layout braucht

**Eine Karte befehligt nichts.** Die erste Entwurfsfrage bei jeder Seite mit Buttons ist, ob die Seite ein zweiter Weg ist, das Werk zu fahren. Das ist sie nicht. Eine Karte nennt ein Tag, eine Entität, ein Skript oder ein Rezept, und der Browser tut damit, was jeder andere Bildschirm tut. Ein Schreib-Button sendet an `POST /api/write`. Die Bedienelemente einer Entität rufen `POST /api/services` auf. Ein Skript-Button öffnet die Startabfrage des Bildschirms Skripte, und eine Rezeptkarte öffnet die Anwendungs-Schublade des Bildschirms Rezepte. Jedes davon hat seine eigene Berechtigung und trifft auf Safe writes, also kann ein Glass-Bildschirm auch kein Umweg sein. `dashboards.write` schützt, wer entscheidet, was die Buttons sind. Das ist die Entscheidung eines Ingenieurs und nur Administratoren vorbehalten, aus demselben Grund wie das Schreiben eines Skripts.

Ein von einem Administrator gespeicherter Glass-Bildschirm tut also nichts, bis ein Bediener etwas drückt. Was das Drücken tut, ist genau das, was es auf jedem anderen Bildschirm tut, bis hin zur Audit-Zeile.

**Ein Layout ist ein Fluss und keine Koordinaten.** Karten stehen in Leserichtung. Jede sagt, wie breit sie von zwölf Spalten ist und wie hoch in Zeilen, und weiß nichts darüber, wo sie landet. Sie bekommen zwölf Spalten auf einem Panel-PC, sechs auf einem Laptop mit einem anderen Fenster daneben, zwei auf einem Tablet und eine auf einem Telefon. Ein Layout aus Pixelpositionen stimmt auf genau einem Bildschirm. Der Glass-Panel-Modus muss auf jedem Bildschirm stimmen, den die Maschine hat.

Also baut nie jemand die Telefonversion, denn es gibt keine.

**Speichern nennt die Version.** Zwei Personen, die einen Glass-Bildschirm bearbeiten, gibt es beim Schichtwechsel. Ein Speichern trägt die `version`, in der es geöffnet wurde. Ein veraltetes wird mit einem `409` abgelehnt, der sagt, wer zuerst da war. Ohne das löscht die zweite Person, die auf Speichern drückt, den Nachmittag der ersten, und keiner der beiden sieht es.

## Das Modell hinter jedem Glass-Bildschirm

```json
{
  "id": "line-2",
  "name": "Line 2",
  "description": "The extruder, for the floor.",
  "kind": "cards",
  "roles": ["operator", "admin"],
  "homeFor": ["operator"],
  "screens": ["line-2-panel"],
  "position": 1,
  "version": 3,
  "cards": [
    {"id": "temp", "type": "gauge", "title": "Zone 1", "w": 3, "h": 3,
     "config": {"tag": "press-01/Zone1_Temp"}},
    {"id": "go", "type": "button", "w": 3, "h": 1,
     "config": {"tag": "line-02/Speed", "value": 250, "label": "Run at 250", "confirm": true}}
  ]
}
```

- **`id`** besteht aus Kleinbuchstaben, Ziffern, Bindestrichen und Unterstrichen und beginnt mit einem Buchstaben. Sie steht in der Adresse und ändert sich nie, und `wall` gehört dem Wandboard.
- **`kind`** ist `cards` oder `wall` für das Wandboard.
- **`roles`** sind die Rollen, denen der Glass-Bildschirm angeboten wird. Leer heißt jede Rolle. Wer `dashboards.write` hält, sieht jeden Glass-Bildschirm, was immer dort steht, denn er muss den reparieren, den sonst niemand öffnen kann. Eine Rolle, der ein Bildschirm nicht angeboten wird, bekommt dafür ein `404` mit Namen. Ein Betrachter kann nicht durch Fragen erfahren, was es gibt.
- **`homeFor`** sind die Rollen, für die er sich öffnet, wenn sie ohne eine Adresse ankommen, die etwas verlangt. Eine Rolle hat höchstens einen, und der Glass-Bildschirm muss den Rollen angeboten werden, für die er die Startseite ist.
- **`screens`** sind die physischen Bildschirme, für die er ist. Ein Bildschirmname gehört zu einem Glass-Bildschirm.
- **`position`** ordnet die Umschaltung, und neue Bildschirme kommen zuletzt.
- **`cards`** stehen in Leserichtung, bis zu 60 pro Glass-Bildschirm und 2 MB für alle.
- **`version`** steigt bei jedem Speichern um eins.

Eine Karte hat eine `id`, eindeutig in ihrem Glass-Bildschirm und von der Seite erzeugt. Sie hat einen `type`, einen optionalen `title`, `w` (1 bis 12) und `h` (1 bis 8). Ihre `config` hängt vom Typ ab. Lassen Sie `w` und `h` weg, gilt der Standard des Typs. Eine Konfiguration wird streng geprüft. Ein Schlüssel, den der Typ nicht hat, ist ein Fehler, und was gespeichert wird, hat jeden Standardwert ausgefüllt. Eine Karte, die ein Tag, eine Entität, ein Skript oder ein Rezept nennt, das nicht existiert, wird beim Speichern des Glass-Bildschirms abgelehnt. Ebenso ein Button auf einem Tag, das nicht als beschreibbar markiert ist, oder einer, dessen Zahl außerhalb des Bereichs des Tags liegt. Das Gate würde jedes Drücken ablehnen, und die Person, die es baut, sollte das hören und nicht die, die drückt.

## Die Karten

| Typ | Was es ist | Config | Standardgröße |
|---|---|---|---|
| `status` | Geräte oben, Tags, die melden, Alarme, Historian, Laufzeit: der Streifen des Boards | keine | 12 x 1 |
| `gauge` | Ein Tag als das Zifferblatt des Boards, mit markiertem Bereich und markierten Alarmgrenzen | `tag` | 3 x 3 |
| `value` | Ein Tag als große Zahl, eingefärbt nach seinem Alarmzustand | `tag`, `decimals` | 3 x 2 |
| `trend` | Bis zu sechs Tags über 15 Minuten bis eine Woche | `tags`, `minutes`, `labels` | 6 x 3 |
| `entities` | Die Entitäten, die Sie auswählen, als eigene Kacheln mit eigenen Bedienelementen | `entities` (bis zu 30) | 6 x 3 |
| `alarms` | Die Alarmliste, mit Quittieren für den, der darf | `outstanding`, `limit`, `devices`, `equipment` | 6 x 3 |
| `button` | Schreibt einen Wert in ein Tag, nach Rückfrage | `tag`, `value`, `label`, `confirm` | 3 x 1 |
| `script` | Führt ein Skript über die Abfrage des Bildschirms Skripte aus | `script`, `label` | 3 x 1 |
| `recipe` | Wählt eines von bis zu acht Rezepten und öffnet seine Anwenden-Schublade | `recipes` | 4 x 2 |
| `markdown` | Text: Überschriften, Listen, fett, kursiv, Code, http(s)-Links | `text` | 4 x 2 |
| `camera` | Ein Standbild, das sich aktualisiert, oder ein Motion-JPEG-Strom | `url`, `stream`, `refreshSec` | 6 x 4 |
| `map` | Ein Hallenplan mit darauf platzierten Live-Tags | `image`, `markers` | 6 x 5 |
| `setpoint` | Eine für ein Tag eingegebene Zahl, mit Grenzen, einer Einheit und einer Bestätigung, und was das Gerät zurückmeldet | `tag`, `label`, `min`, `max`, `step`, `unit`, `decimals`, `confirm` | 3 x 3 |
| `machine` | Eine Maschine als eine Kachel: ihr Zustand, Schritt, Zeit im Zyklus, zwei bis vier Messwerte und ein kleiner Trend, und ein Tippen, das ihren Bildschirm öffnet | `running`, `fault`, `online`, `stage`, `clock`, `readings`, `trend`, `screen` | 3 x 3 |
| `bits` | Alarm- oder Statusbits als kompaktes Raster benannter Zellen | `bits`, `tone` | 4 x 2 |
| `symbols` | Ein Bild einer Maschine oder eines Prozesses: Symbole, pixelgenau auf einem Hintergrund platziert, durch Rohrleitungen verbunden, aus ihren Tags gezeichnet | `image`, `width`, `height`, `symbols`, `pipes`, `view` | 8 x 5 |

Das Folgende ist über die Karten wissenswert, das nicht offensichtlich ist:

- **`button`** sendet `value` als den Typ, als der es gespeichert wurde. Eine Zahl ist eine Zahl, `true` ist ein Boolean und eine Zeichenkette ist Text. `1` und `1.0` sind an einer SPS verschiedene Schreibzugriffe, und das Gate entscheidet nach dem JSON-Typ, also macht die Karte nie das eine zum anderen. `confirm` ist an, sofern es nicht ausgeschaltet wird, und dann fragt die Karte „das befehligt echte Anlagen“ mit dem aktuellen Wert und einer Begründung, die in das Audit-Protokoll kommt (`Glass screen <id> / <card>`, wenn sie leer bleibt). Es auszuschalten ist die Entscheidung eines Ingenieurs für ein Panel, bei dem das Halten des Buttons der Zweck ist. „Confirm before writing“ des Bildschirms Einstellungen schaltet es wieder an.
- **`alarms`** listet die Alarme des ganzen Werks, sofern Sie es nicht irgendwohin lenken. `devices` ist eine Liste von Geräte-IDs. `equipment` ist eine Liste von Anlagenknoten-IDs aus `GET /api/equipment`. Ein Knoten kann auf jeder Ebene sitzen: ein Standort, ein Bereich, eine Linie oder eine Zelle. Ein Knoten steht für jedes Gerät, das auf oder unter ihm platziert ist, also zeigt die Seite eines Bereichs die Alarme des Bereichs und sonst niemandes. Mit beiden wird ein Alarm aufgelistet, wenn er auf einem von beiden liegt. Lassen Sie sie weg oder leer, und die Karte ist das ganze Werk, was jede Karte war, die vor diesen Feldern gespeichert wurde. Das Limit zählt, was nach dem Filter übrig ist, und `outstanding` lässt weiterhin weg, was wieder normal und quittiert ist. Eine Karte, die auf einen Ort ohne Alarme beschränkt ist, sagt „hier“, damit niemand sie als ruhiges Werk liest. Eine Karte, deren Anlage inzwischen gelöscht wurde, sagt das, statt eine leere Liste zu zeigen. Die Anlage wird als ID des Knotens gespeichert, das Umbenennen oder Verschieben eines Knotens macht die Karte also nie kaputt. HotLoop lehnt den Glass-Bildschirm beim Speichern ab, wenn ein Gerät oder ein Knoten nicht da ist. Im Builder tippen Sie den Pfad (`Plant 2 / Scrubbers / Kettle 3`), und er behält die ID. Diese Karte liest den Baum, also braucht eine Rolle `equipment.read`, das Bediener und Betrachter haben.

```json
{
  "id": "kettle-alarms", "type": "alarms", "title": "Scrubber alarms", "w": 6, "h": 3,
  "config": { "outstanding": true, "limit": 10, "equipment": [14], "devices": ["oven-1"] }
}
```

- **`trend`** zeichnet das Fenster, das Sie verlangt haben, bis jetzt, und nicht nur die Spanne, die die Messwerte zufällig abdeckten. `minutes: 480` ist eine Achse der letzten acht Stunden, mit einer Markierung an jeder vollen Stunde in der Zeitzone dessen, der hinsieht. Ein Tag, das sich nicht bewegt hat, ist eine flache Linie auf seinem letzten guten Messwert. So sieht eine stehende Mühle oder ein geschlossenes Ventil aus. Der Historian behält einen Messwert nur, wenn ein Wert sein Totband überschreitet, ein Fenster kann also einen Messwert enthalten oder keinen. Nichts auf der Linie ist erfunden. Was das Tag hielt, als das Fenster begann, ist sein letzter guter Messwert davor (`GET /api/history` sagt das mit `carry=true`). Die Linie ist dieser Wert vom Beginn des Fensters bis zum ersten Messwert darin. Nach dem letzten Messwert wird sie bis zum letzten Mal gehalten, als vom Tag zu hören war, und nie über jetzt hinaus. Vor dem ersten Messwert, den es gibt, gibt es keine Linie. Ein Tag, dessen letzter Messwert vor dem Fenster schlecht war, hat gar keinen Übertrag, denn was es hielt, ist nicht bekannt. Eine Strecke schlechter Messwerte ist eine Lücke, wie immer. Ein einzelner Messwert ist eine Linie bis jetzt oder ein Punkt, wenn es nirgends etwas gibt, bis wohin man zeichnen könnte.

Die Legende benennt jede Linie mit dem eigenen Namen des Tags, demselben Namen, den die Zahlenkarte zeigt, ohne das Gerät davor. Zwei Linien mit demselben Namen von verschiedenen Geräten behalten ihre vollen IDs, sodass Sie sie unterscheiden können. `labels` ist ein optionales Objekt von einem Tag in `tags` auf den Text, den Sie stattdessen wollen, 1 bis 80 Zeichen. HotLoop lehnt ein Label für ein Tag ab, das nicht gezeichnet wird. Der Hover-Tooltip zeigt immer die volle ID neben dem Label.

```json
{
  "id": "mills", "type": "trend", "title": "Mill temperatures", "w": 6, "h": 3,
  "config": {
    "tags": ["plant-5-temperatures/Large Sand Mill Temperature", "plant-5-temperatures/Small Sand Mill Temperature"],
    "minutes": 480,
    "labels": { "plant-5-temperatures/Large Sand Mill Temperature": "Large mill" }
  }
}
```

- **`camera`** lädt die Adresse im Browser und nicht auf dem Server. Jede Rolle, die den Glass-Bildschirm öffnet, kann die Konfiguration einer Karte lesen. Darum lehnt HotLoop beim Speichern des Glass-Bildschirms eine Adresse mit einem Login oder Token darin ab. Nutzen Sie eine Adresse im Werksnetz, die keines braucht, oder einen Proxy, der das Login ergänzt. Ein Standbild wird alle `refreshSec` Sekunden mit einem Abfrageparameter `_hl` neu geholt, damit der Browser nie ewig das erste zeigt.
- **`map`** ist ein Bild mit Markierungen. Das Bild ist eine http(s)-Adresse oder eines, das in die Karte hochgeladen wurde (png, jpeg, webp oder gif, bis 500 KB, in der Karte gespeichert). Markierungen sind Tags, in Prozent der Breite und Höhe des Bildes platziert, sie bleiben also in jeder Größe dort, wo sie hingesetzt wurden. Es ist ein Grundriss und keine Straßenkarte. Eine Kachelkarte braucht einen Kachelserver im Internet, und der Panel-PC eines Werks kommt meist nicht an einen heran.
- **`setpoint`** ist für eine Zahl, die jemand tippt, etwa eine Temperatur, eine Drehzahl oder einen Füllstand. Das Feld kennt die Einheit des Tags (oder die `unit` der Karte) und seine Grenzen. Die Grenzen sind `min` und `max` zusammen oder der eigene Bereich des Tags, wenn die Karte keine gibt. Eine Karte kann den Bereich des Tags nur verengen und nie erweitern. Safe writes lehnt einen Wert außerhalb des Bereichs des Tags ab, was immer eine Karte sagt. HotLoop lehnt eine Karte ab, die mehr anbietet, wenn der Glass-Bildschirm gespeichert wird. Es lehnt auch eine Karte auf einem Tag ab, das Text oder einen Schalter hält, und dafür gibt es `button`. Außerhalb der Grenzen, abseits von `step` oder keine Zahl: Der Eintrag sagt das unter dem Feld, und **Set** bleibt aus. ****Set** fragt zuerst, mit dem aktuellen Wert und einer Begründung für das Audit-Protokoll. Es überspringt die Frage nur, wenn die Karte mit `confirm` aus gebaut wurde und Einstellungen es nicht überschreiben. Dann geht es über `POST /api/write`, mit demselben Hauptschalter für Schreibzugriffe, Schreibflag, derselben Rollenberechtigung und Audit-Zeile wie jeder andere Schreibzugriff. Die Karte wartet dann darauf, dass der Messwert des Geräts den Wert zeigt. Sie beobachtet zwei Sekunden länger und sagt, was das Gerät hält:
- „Read back 70 C from the device: it is the value sent“.
- „The device took 70 C and then changed it to 60 C“, wenn die SPS den Schreibzugriff annahm und auf ihre eigene Grenze zurückzog.
- „The device reports 60 C, not 70 C“, wenn der Messwert ihn nie zeigte.

Die Zeile „in the device now“ ist die ganze Zeit der Live-Messwert. Sie zeigt auch, wie ein SPS-Programm den Wert später überschreibt. Solange das Gerät keinen guten Messwert hat, weil eine SPS aus oder nicht erreichbar ist, sind das Feld und Set aus. Die Karte sagt, dass das Gerät nicht antwortet. Ein Schreibzugriff würde nur abgelehnt.

- **`symbols`** ist ein Bild einer Maschine. `width` und `height` sind die eigene Größe der Seite in Pixeln (800 mal 450, wenn weggelassen). `image` ist ein optionaler Hintergrund, eine http(s)-Adresse oder ein in die Karte hochgeladenes Bild, wie bei `map`. `symbols` ist eine Liste von Dingen, pixelgenau von der linken oberen Ecke aus platziert: `{"id": "p1", "type": "pump", "x": 120, "y": 300, "tag": "plc/bPumpRun"}`. Die Seite wird als ein skaliertes Bild gezeichnet, also behält jedes Symbol in jeder Kartengröße und auf einem Telefon seinen Platz. Die Typen sind:
- `pump`, `motor` und `fan`, die sich drehen, solange das Tag an ist.
- `valve`, offen oder zu.
- `tank`, gefüllt zwischen `min` und `max` oder dem Bereich des Tags oder 0 bis 100.
- `heater` und `lamp`, an, solange es an ist.
- `pipe`, in der sich bewegt, was darin ist, solange ihr optionales Tag an ist.
- `readout`, die Zahl, mit `unit` und `decimals`.
- `label`, fester Text.

`invert` liest ein Tag andersherum. Der `tone` einer Lampe (`ok`, `warn`, `bad` oder `info`) ist die Farbe, in der sie leuchtet. Eine Betriebslampe ist grün und eine Störlampe rot, und das Tag sagt nur, wann sie leuchtet.

Jedes Symbol kann zwei Regeln tragen, die ein Tag lesen. `show` lässt es nur erscheinen, solange die Regel gilt (`"show": {"tag": "plc/bDoorOpen", "op": "off"}`). Solange sie nicht gilt, wird das Symbol nicht gezeichnet. Der Builder zeigt es verblasst, damit es sich noch wählen lässt. `colors` sind bis zu vier Regeln, jede mit einem `tone` (`ok`, `warn`, `bad` oder `info`). Die erste, die gilt, färbt das Symbol in diesem Ton, was immer sein eigenes Tag sagt. Gilt keine, wird es gezeichnet wie zuvor. Eine Regel ist `tag`, ein `op` und, für die Vergleiche, die einen brauchen, ein `value`. Die Ops sind `on` (das Tag ist nicht 0, der Standard), `off`, `eq`, `ne`, `gt`, `ge`, `lt` und `le`. Eine Regel, deren Tag keinen guten Messwert hat, gilt nie und versteckt nichts, sodass eine verlorene Verbindung nie ein Symbol verschwinden lässt. Eine Regel kann auch Regeln kombinieren. `{"all": [...]}` gilt, solange jede davon gilt, und `{"any": [...]}` gilt, solange eine gilt, wie UND und ODER einer SPS. Sie verschachteln sich bis zu drei Ebenen tief und acht Teile und haben kein eigenes Tag. Ein verlorenes Tag lässt ein `all` nicht gelten, und ein `any` gilt durch die anderen. Eine Lampe kann anstelle ihres Tags eine `lit`-Regel tragen. Nutzen Sie sie für eine Lampe, die durch einen Vergleich oder eine Kombination leuchtet (`"lit": {"tag": "plc/Mode", "op": "eq", "value": 3}`), und sie braucht dann kein Tag. Die Tags der Regeln sind Tags, die der Bildschirm nennt, eine Bildschirmdatei listet sie also auf und verschiebt sie mit dem Rest.

Ein Symbol sagt seinen Zustand in Worten ebenso wie in Farbe, mit einer Beschriftung und einem Titel. Es wird rot oder warm gezeichnet, wenn sein Tag im Alarm ist oder von einem zurückgekehrt ist. Es wird mit „no reading“ verblasst, wenn das Tag keinen guten Messwert hat. Die Bewegung stoppt, wenn die Person ihr System um weniger davon gebeten hat. HotLoop zeichnet die Symbole für HotLoop, und keines ist geborgt. Ein Symbol mit einem Tag öffnet dieses Tag, wenn man darauf klickt, wie eine Stecknadel auf einem Grundriss. Es befehligt nichts, legen Sie dafür also eine `setpoint`- oder `button`-Karte daneben. Im Builder bewegen Sie ein Symbol mit dem Zeiger oder den Pfeiltasten (Umschalt bewegt zehn Pixel) oder geben seine Pixel als Zahl an.

**Prozesssymbole und Rohre.** Eine Symbolkarte ist auch ein R&I-Schema. Neben den Typen oben platziert sie `controlvalve`, `checkvalve`, `compressor`, `heatexchanger`, `filter`, `vessel`, `flowmeter`, `instrument`, `junction`, `source` und `sink`. Ein `instrument` ist eine ISA-Blase: Sein `label` sind die Buchstaben, und es zeigt die Zahl seines Tags. Ein Symbol hat `rot` (`90`, `180` oder `270`), um es in Vierteln um seinen Mittelpunkt zu drehen. Text dreht sich nicht. Die meisten Symbole haben Anschlusspunkte. Eine Pumpe hat `in` und `out`. Ein Tank hat `top`, `bottom`, `left-1` bis `left-3` und `right-1` bis `right-3`. Ein Ventil hat `w` und `e`. Ein Rohr verbindet zwei davon:

  ```json
  "pipes": [
    { "id": "tank-out", "from": { "symbol": "tank-1", "port": "bottom" },
      "to": { "symbol": "p1", "port": "in" }, "medium": "water", "tag": "plc/Flow" }
  ]
  ```

  Nur was verbunden ist, wird gespeichert. Die Seite berechnet die Route dort, wo sie das Rohr zeichnet. Sie nutzt rechte Winkel, hält Abstand um jedes Symbol und nimmt so wenige Ecken wie möglich. Ein Rohr verlässt ein Symbol in der Richtung, in die sein Anschlusspunkt zeigt. Bewegen Sie ein Symbol, und seine Rohre werden beim Bewegen neu geführt, im Builder und in einer gespeicherten Datei. Ein T ist ein `junction`-Symbol mit drei Rohren daran (seine Punkte `n`, `e`, `s` und `w` liegen alle in seiner Mitte). Im Builder teilt das Ablegen eines Rohrs auf einem anderen Rohr dieses Rohr mit einer Verbindung für Sie.

`medium` ist eines von `process` (der Standard), `water`, `wastewater`, `fuel`, `oil`, `air`, `steam`, `gas`, `chemical`, `coolant`, `hydraulic`, `vacuum`, `nitrogen`, `power` oder `signal`. Jedes hat seine Farbe. Signal und Power haben auch ein eigenes Linienmuster, sodass nie die Farbe allein zwei Rohre unterscheidet. `tag` (mit `invert`) sagt, wann sich das Medium im Rohr bewegt, von `from` nach `to`. `flow` sagt es mit einer Regel, denselben Regeln, die `show` und `colors` eines Symbols nutzen. Ein Rohr mit keinem von beiden wird voll und still gezeichnet. `label` sind bis zu 24 Zeichen am Rohr entlang. Ein Rohr hält ein Tag oder eine Regel, nicht beides, und eine Seite hält bis zu 120 Symbole und 240 Rohre.

**Die Werkzeugleiste.** Jede Symbolkarte hat oben rechts eine Werkzeugleiste, beim Ansehen und beim Bauen. Sie hat Vergrößern, Verkleinern, Seite einpassen, die Minikarte und die Hochleistungsansicht. Zoomen geht auch mit Strg und dem Rad oder `+`, `-` und `0` auf der Seite. Ein einfaches Rad scrollt weiter den Glass-Bildschirm. Ziehen Sie die Seite, um sie zu verschieben. Nach dem Hineinzoomen zeigt die Minikarte die ganze Seite mit einem Rahmen dort, wo Sie sind. Drücken oder ziehen Sie darauf, um dorthin zu gehen.

Die Hochleistungsansicht ist die graue ISA-101-Seite. Sie zeichnet graue Anlagen und graue Rohre. Laufend oder offen bekommt statt Grün eine dunklere Füllung. Das Medium des Rohrs erscheint als kurzer Code daneben (W für Wasser, S für Dampf, SIG für Signal). Farbe erscheint nur bei dem, was im Alarm ist oder von einer Regel bemalt wird. `view` auf `hp` gesetzt lässt eine Seite darin öffnen. Die Werkzeugleiste schaltet für den, der hinsieht, in beide Richtungen um, und dadurch wird nichts gespeichert. Der Fluss wird nur animiert, wenn die Person ihr System nicht um weniger Bewegung gebeten hat.

- **`machine`** ist eine Maschine auf einer Karte, vierzig Maschinen sind also vierzig Kacheln und nicht vierhundert Karten. Der Titel der Karte ist der Name der Maschine. Ihr Zustand ist der erste, der passt, in dieser Reihenfolge. Sie ist **fault**, wenn die Regel `fault` gilt, und **offline**, wenn eine angegebene Regel `online` nicht gilt. Sie ist **running**, wenn die Regel `running` gilt oder, ohne Regel `running`, wenn die Stufe über null liegt. Sonst ist sie **idle**. Eine Maschine, von der noch niemand gehört hat, ist idle, was ruhig gezeichnet wird und nicht als Fehler. Ein Tag ohne guten Messwert macht nie eine Maschine fault oder offline. Regeln sind die Symbolregeln: `tag`, `op`, `value` und `all` oder `any` davon. Dieselbe Regel, die eine Lampe leuchten lässt, sagt also, dass eine Maschine läuft.

`stage` ist ein Tag, und `names` ordnet die Stufennummer, als Text, ihrem Namen zu. Ein Beispiel ist `{"tag": "dryer-5/stage", "names": {"1": "Freeze"}}`. Eine Zahl ohne Namen liest sich in der Sprache der Person als „Stufe 3“, und null liest sich als keine Stufe. `clock` ist die Zeit im Zyklus, aus einem Tag `hours`, `minutes` und `seconds` (irgendeinem davon), und sie erscheint als `3:25`, solange ein Zyklus läuft. Die Register einer ruhenden Maschine halten ihren letzten Zyklus, also zeigt sie keine.

`readings` sind bis zu sechs Zahlen. Jede hat ein `tag`, ein `label` (nie den rohen Tag-Namen) und eine optionale `unit` und `decimals`. Sonst gilt die eigene Einheit des Tags. `invalid` listet die Werte auf, die ein Gerät für „kein Sensor“ sendet, etwa die 2519, die ein offen lesendes Thermoelement an manchen SPSen sendet. `min` und `max` geben den glaubwürdigen Bereich an, sodass ein Messwert außerhalb davon als Strich erscheint. Ebenso einer ohne guten Messwert, und ein Platzhalterwert wird nie als Temperatur gelesen.

`trend` ist eine kleine Linie eines Tags unter den Messwerten. Sie nimmt `tag` und `minutes` (5 bis 10080, 60, wenn weggelassen). `screen` ist die ID des Glass-Bildschirms, den ein Tippen öffnet. HotLoop sucht ihn beim Speichern des Bildschirms nicht nach, weil Bildschirme in beliebiger Reihenfolge gespeichert werden. Ein Bildschirm, der fehlt oder dieser Person nicht angeboten wird, lässt die Kachel ohne den Link. Auf einem Wandbildschirm (unten) ist eine Kachel kein Link.

Eine Kachel befehligt nichts, also nennt sie kein Schreib-Tag. Ihre Schrift wird nach der eigenen Breite der Kachel bemessen und auf einem Wandbildschirm auch nach ihrer Höhe. Eine Kachel liest sich also auf einem Telefon und auf einem Fernseher gleich. Hier ist eine ganze Maschinenkarte:

```json
{
  "id": "d5", "type": "machine", "title": "Dryer 5", "w": 3, "h": 3,
  "config": {
    "running": { "tag": "dryer-5/cycle_running" },
    "fault": { "tag": "dryer-5/fault" },
    "stage": { "tag": "dryer-5/stage", "names": { "1": "Freeze", "2": "Dry" } },
    "clock": { "hours": "dryer-5/cycle_02", "minutes": "dryer-5/cycle_01" },
    "readings": [
      { "tag": "dryer-5/ice_bank_01", "label": "Ice bank 1", "unit": "°F", "decimals": 0, "invalid": [2519] },
      { "tag": "dryer-5/chamber_vac", "label": "Vacuum", "decimals": 2 }
    ],
    "screen": "dryer-5"
  }
}
```

- **`bits`** ist ein Alarm- oder Statuswort als benannte Bits, bis zu 64. Jeder Eintrag hat ein `tag` und ein `label`. Das Label ist sein voller Name, der der Tooltip der Zelle ist und den ein Screenreader sagt. Ein optionales `short` von bis zu sechs Zeichen ist das, was die Zelle zeigt, oder ihre Nummer, wenn weggelassen. Eine Zelle leuchtet, solange ihr Tag an ist, im `tone` der Karte: `bad` (der Standard), `warn`, `ok` oder `info`. Die Zelle sagt „on“ oder „off“ in Worten ebenso wie in Farbe. `invert` liest ein Bit andersherum. Ein Bit ohne guten Messwert ist gedimmt mit gestricheltem Rand und weder leuchtend noch ein Fehler. Unter dem Raster sagt die Karte, wie viele an sind, und nennt die ersten drei.
- **Eine Zahl wird nie abgeschnitten.** Die Karte `value` bemisst ihre Zahl nach der Breite der Karte. `-1234.56` und `12345` lesen sich also in einer schmalen Karte ganz, und die Einheit zählt zur Breite.
- **`markdown`** wird in DOM-Knoten gebaut und nie in HTML, sodass nichts, was hineingetippt wird, zu Markup oder einem Skript werden kann. Ein Link ist `[text](https://...)` oder `[text](screen:dryer-5)`. Der zweite öffnet einen anderen Glass-Bildschirm innerhalb von HotLoop, und die ID nach `screen:` ist eine Bildschirm-ID. Es ist nur dort ein Link, wo dieser Person dieser Bildschirm angeboten wird, und nicht auf einem Wandbildschirm. Überall sonst liest es sich als seine Worte.
- **`gauge`, `value`, `map`, `setpoint`** zeigen „not on this gateway any more“, wenn ihr Tag gelöscht wird, nachdem der Glass-Bildschirm gespeichert wurde. Sie sehen nie ein Zifferblatt, das sich nie bewegt.

## Die Panel-Karte

Eine `panel`-Karte ist ein ganzer Bedienerbildschirm, so gezeichnet, wie ein Ingenieur ihn angelegt hat. Elemente sitzen in einer Box platziert (Text, Buttons, Schalter, Eingaben, Balken, Bilder, andere Boxen), jedes mit den Farben, dem Text und der Sichtbarkeit, die der Anlage folgen. Drücken, Loslassen und Eingaben tun etwas. Das ist es, als was ein Perspective-Projekt herüberkommt ([Perspective-Import](/de/iot/perspective-import/)), und es ist weiterhin eine Karte. Eine Bildschirmdatei trägt sie, die Rollen, die den Glass-Bildschirm öffnen können, sehen sie, und eine Karte befehligt von sich aus nichts. Jeder Schreibzugriff eines Buttons ist ein `POST /api/write` als die Person, die gedrückt hat, und trifft auf dasselbe Gate.

Die Konfiguration behält den Text, den die Leute geschrieben haben, sodass sich eine Seitendatei liest wie die Seite, von der sie kommt:

* `width`, `height`: die Box, in der die Elemente platziert sind, auf den Bildschirm skaliert.
* `root`: eine Box. Eine Box platziert ihre Kinder nach Bruchteil (`mode` percent, `pos` x, y, w, h von 0 bis 1) oder nach Pixel (`fixed`). Die Elementtypen sind `box`, `text`, `button`, `toggle`, `input`, `number`, `image`, `bar`, `alarms`, `alarmlog`, `view`, `spark`, `flow` und `alarmbanner`.
* `props`: was das Element zeigt (unter anderem `text`, `enabled` und `style`). Ein Stil ist eine Allowlist von CSS-Eigenschaften ohne Adresse darin.
* `bind`: eine Eigenschaft und der Ausdruck, der sie steuert, zum Beispiel `"style.backgroundColor": "if(tag(\"[edge]M1/Sts_Run\"), \"#D7E5DC\", \"#E1E5E7\")"`. Die Ausdruckssprache hat `tag`, `if`, `isGood`, `getBit`, `numberFormat`, `toStr`, `replace`, `now`, `dateExtract`, `dateFormat`, `upper`, `isAuthorized` und ein paar mehr. Sie hat die Operatoren `+ - * / % = != < <= > >= && || !`. Sie liest `{view.params.x}`, `{view.custom.x}`, `{page.props.path}` und `{session.props.auth.user.userName}`. Ein Tag ohne guten Messwert ist ein schlechter Wert, und `isGood` unterscheidet ihn.
* `on`: ein Ereignis (`action`, `press`, `release`, `cancel`, `leave`, `startup`, `shutdown`) und der Handler. Der Handler ist ein kleines Python mit Zuweisung, `if`, `for`, `def`, Aufrufen, Listen, Dicts, Slices und den arithmetischen und Bit-Operatoren. Er liest und schreibt Tags, öffnet und schließt Popups, navigiert, prüft die Sicherheitsstufen der Person und fragt Alarme ab. Ein Handler, der irgendetwas anderes aufruft, lässt sich nicht speichern.
* `params`, `custom`: die Parameter des Panels und seine eigenen Werte, jeder mit einem Ausdruck, der ihn aktuell hält. Eine Faceplate nimmt ihre Parameter von dem, was sie geöffnet hat.
* `path`, `route`, `hidden`, `popup`, `docks`: die Adresse, unter der das Panel eine Seite ist, ob die Umschaltung es listet, wie sich ein Popup öffnet, wie die anderen es öffnen und die Panels, die an seinem oberen und unteren Rand gezeichnet werden.
* `spark`: ein kleiner Trend eines Tags aus dem Verlauf, der bei dem Messwert endet, den die Seite jetzt hält. Er nimmt `props.tag` oder ein Binding auf `tag`, dazu `minutes`, `step`, `min`, `max`, `threshold`, `color`, `unit` und `format`.
* `flow`: eine Bahn, die sich bewegt, solange ihr Binding `active` wahr ist (`direction` 1 oder -1, `thickness`, `color`). Sie steht still, wenn das Binding falsch ist, und still für eine Person, die ihr Gerät um weniger Bewegung bittet.
* `alarmbanner`: der schlimmste anstehende Alarm, mit seiner Priorität nach Nummer und Form ebenso wie Farbe, der Anzahl je Priorität und Acknowledge für jeden, der `alarms.ack` hält. `readOnly: true` lässt den Button weg, für ein Wandboard.
* `themes`: die CSS Custom Properties, die die Stile eines Panels als `var(--name)` lesen, ein Satz für `light` und einer für `dark`, angewendet, wenn die Person das Thema wechselt. Ein Panel mit einem Satz zeichnet ihn in beiden.
* `phone`: der `path` des Panels, das ein Bildschirm unter 700 Pixel Breite an seiner Stelle zeichnet, für ein Telefon in seiner natürlichen Größe angelegt.
* `tags`: welches Gerät jeder Tag-Provider ist. `[edge]A/B` ist das Tag `A/B` am Gerät, das `tags.edge` nennt, das Verschieben eines Panels auf eine andere SPS ist also ein Eintrag (`remap.devices`).

Das Speichern parst alles und nennt jedes Problem nach Element. Eine Panel-Seite kann mit ihren Bildern darin 4 MiB groß sein.

## Das Wandboard behält jede Anzeige, die Sie schon angeheftet haben

Das Wandboard ist der Glass-Bildschirm `wall`, Art `wall`. Es ist immer da und lässt sich nicht löschen, und es hat keine Karten. Seine Anzeigen sind die Tags, die auf dem Bildschirm Board angeheftet sind, gehalten in der eigenen Einstellung des Boards, wo sie immer waren. `GET` und `PUT /api/board`, die Adresse `#board`, die Pin-Auswahl und das Ziehen zum Anordnen bleiben unberührt.

Ein Glass-Bildschirm zu sein gibt ihm die Umschaltung und die Zuweisungen. Es ist die erste Pille auf jedem Glass-Bildschirm, und auch das Board hat die Leiste. Es kann einigen Rollen angeboten werden, die Startseite einer Rolle sein und die eines physischen Bildschirms. Ein Fernseher an der Wand öffnet `/?screen=wall-tv` und bekommt das Board ohne Kopfzeile und Reiter.

## Rollen und Bildschirme

**Pro Rolle.** `roles` entscheidet, wem ein Glass-Bildschirm angeboten wird, und `homeFor` entscheidet, wo eine Rolle landet. Ein Bediener, dessen Startseite `line-2` ist, öffnet HotLoop auf Linie 2. Mit einem URL-Fragment in der Adresse (`#alarms`) öffnet sich die Seite dort, wo die Adresse es sagt.

**Pro Bildschirm.** Ein Bildschirm ist eine physische Anzeige. Öffnen Sie HotLoop unter `/?screen=<name>`, und es zeigt den Glass-Bildschirm, dessen `screens` diesen Namen hat. Er hat keine Kopfzeile, keine Reiter und größere Touch-Ziele. Wer an einem Panel-PC vorbeigeht, braucht keinen Weg aus der Seite. Ein Name, den kein Glass-Bildschirm hat, sagt das und zeigt nie etwas anderes.

**Ein Wanddisplay passt sich seinem Bildschirm an.** Auf einem so geöffneten Bildschirm teilen sich die Karten die ganze Höhe des Displays, sodass ein für einen 1920 x 1080-Fernseher gebautes Board auf einem 3840 x 2160-Gerät dasselbe Board ist, ohne Scrollen: Zeilen sind gleiche Scheiben des Bildschirms, das `h` einer Karte sagt, wie viele Scheiben sie belegt, und die Schrift in einer Maschinenkachel, einem Bit-Raster und einer Zahlenkarte wird aus der Karte bemessen, sodass eine Karte hinten im Raum genauso lesbar ist wie die daneben. Setzen Sie die Alarmkarte zuerst, und sie liegt oben. Hängen Sie `&theme=dark` an die Adresse an (`/?screen=wall-tv&theme=dark`) für ein dunkles Display mit hohem Kontrast; das Display merkt es sich, die Adresse braucht es also einmal, und `&theme=light` setzt es zurück. Auf einem Wanddisplay ist nichts ein Link oder eine Schaltfläche, daher öffnet eine Kachel dort keinen anderen Bildschirm.

**Ein Panel meldet Menschen an, nicht sich selbst.** Ist niemand angemeldet, zeigt es ein einziges Feld „PIN or badge“. Ein Bediener tippt seine PIN oder scannt seinen Badge, und das Panel öffnet den Glass-Bildschirm. Ein Tastatur-Wedge-Leser tippt den Badge in das Feld. Sein Name und ein Button **Sign out** sitzen in der Ecke, da die Kopfzeile, die sie zeigen würde, weg ist. Jeder Schreibzugriff eines Buttons auf diesem Glass-Bildschirm geht als diese Person durch Safe writes. Das Audit-Protokoll und das Logbuch nennen sie: „olga wrote 250 to line-02/Speed“, nicht „panel-3“. Nach fünfzehn Minuten, in denen niemand den Bildschirm berührt (eine Einstellung), meldet das Panel sie ab und geht zum Feld zurück. Ein danach gesendeter Schreibzugriff wird abgelehnt. Ein Administrator gibt jeder Person einen Code unter **Settings, Users**. Was ein Badge ist, wie der Code gespeichert wird und was er nicht tut, steht unter [Authentifizierung und Benutzer](/de/iot/authentication/#kiosk-bedienfelder-pin-oder-ausweis-und-automatische-abmeldung).

Auf Ihrem eigenen Computer gilt nichts davon. Sie melden sich mit Ihrem Passwort an, der Schreibzugriff eines Buttons geht direkt durch das Gate und protokolliert Sie, und es gibt keine Abmeldung bei Inaktivität. Ein Panel, das mit einem ständigen Bedienerkonto angemeldet ist, wie ein Panel vor den PINs betrieben werden musste, funktioniert weiter und schreibt weiter als dieses Konto. Geben Sie einem gemeinsamen Panel kein solches Login.

Das ist der Glass-Panel-Modus. Es ist ein Glass-Bildschirm mit gesetztem `screens`, auf einer Maschine, die diese Adresse öffnet, wobei sich die Menschen daran per PIN oder Badge anmelden.

**Ein Panel tippt ohne Tastatur.** Der Browser auf einem Panel-PC ist Firefox im Kiosk-Modus unter Linux und zeichnet keine eigene Tastatur. Ein Touchscreen ohne angeschlossenes Gerät kann keine PIN und keinen Sollwert aufnehmen. Wenn Sie also auf ein Feld tippen, zeichnet HotLoop eine Tastatur am unteren Rand des Bildschirms:

- ein **PIN-Pad** bei der Anmeldung, oben, sobald das Panel nach einer PIN fragt (ein falscher Code bringt es zurück). Die PIN erscheint als Punkte, und jede Ziffer, eine führende Null eingeschlossen, bleibt wie getippt
- ein **Zahlenblock** für einen Sollwert, ein Zahlenfeld und jedes Feld, das eine Zahl nimmt, mit einer Vorzeichentaste, wo eine negative Zahl erlaubt ist, und einem Dezimalpunkt, wo ein Bruch erlaubt ist. Er hält die Zahl in min und max des Feldes. Eine Ziffer, die sie über das Maximum brächte, wird abgelehnt, und das Pad sagt, was die Grenze ist. Enter auf einer Zahl außerhalb des Bereichs bleibt offen und sagt das. Die erste Taste, nachdem das Pad auf einer Zahl geöffnet hat, ersetzt diese Zahl, ein Sollwert ist also tippen, eingeben, Enter
- eine **Tastatur** für Text, mit den Buchstaben der Sprache der Seite. Deutsch, Französisch, Spanisch, Italienisch, Norwegisch, Vietnamesisch, Bulgarisch und Griechisch haben eigene. Sie fügt eine Seite für Zahlen und Symbole hinzu, für Tag-Namen und Adressen, Umschalt und eine gehaltene Rücktaste

Das Pad verdeckt nie das Feld, in das getippt wird. Ein Dialog oder die Anmeldung schrumpft in den Platz darüber. Eine Seite scrollt das Feld frei. Ein Panel, das nicht scrollt, wird gerade so weit angehoben, wie nötig. Enter tut, was Enter auf einer Tastatur tut (ein Dialog drückt seinen Hauptbutton, ein Formular sendet), und schließt dann das Pad. Ebenso Escape, die Ausblendtaste und ein Tippen daneben, und ein Tippen auf das Feld bringt es zurück. Eine physische Tastatur funktioniert wie immer mit geöffnetem Pad, und das Pad folgt dem, was sie tippt.

Das Pad erscheint auf jedem Panel und auf jedem Touchscreen ohne Maus. Auf einem Telefon oder Tablet ist es für Zahlen und PINs da, denn die eigene Tastatur des Telefons ist für Text besser. Auf einem Computer mit Maus bleibt es weg. Es ist an, sofern Sie es nicht ausschalten, **pro Bildschirm**. **Settings, On-screen keyboard** wählt Automatic, Always (auch eine Maus ruft es auf) oder Off für den Bildschirm vor Ihnen. Die Adresse eines Panels kann es ausdrücklich sagen, so unterscheidet man jedes Panel vom nächsten: `/?screen=press&keys=off` oder `keys=always`. Die Adresse gewinnt gegen die gespeicherte Wahl. Ein Feld, das nie das Pad haben soll, trägt `data-osk="off"`, und `data-osk="pin"` oder `data-osk="number"` wählt das Pad für ein Feld, das die Seite zeichnet.

Die Tastatur hat Buchstaben für das lateinische, kyrillische und griechische Alphabet. Auf einem Panel in Arabisch, Hindi, Japanisch, Koreanisch oder Chinesisch sind die Tasten weiterhin die lateinischen. Eine Person, die in dieser Schrift schreibt, nutzt eine physische Tastatur. Zahlen und PINs sind in jeder Sprache gleich.

## Einen Glass-Bildschirm im Browser bauen, ohne Datei zu bearbeiten

Wer `dashboards.write` hat (Administratoren), sieht **Bearbeiten** auf einer Glass-Bildschirmseite und **Neue Glass-Bildschirmseite** in der Leiste. Beim Bearbeiten:

- Karten sind träge, das Greifen eines Buttons zum Verschieben kann ihn also nicht drücken
- ziehen Sie eine Karte auf eine andere, um sie dorthin zu setzen, oder nutzen Sie die Pfeile in ihrer Werkzeugleiste, die ein Telefon braucht, weil ein Touchscreen kein Ziehen beginnt
- ziehen Sie an der Ecke, um die Größe zu ändern, und die Breite rastet auf eine Spalte von zwölf ein und die Höhe auf eine Zeile
- das Zahnrad bearbeitet die Karte, die Kopieren-Taste dupliziert sie und das Kreuz löscht sie
- **Settings** sind der Name, wem er angeboten wird, für wen er sich zuerst öffnet, seine physischen Bildschirme und sein Platz in der Umschaltung

Nichts wird gespeichert, bis **Save**, und **Discard** wirft die Änderungen weg. Ein `409` beim Speichern heißt, jemand hat zuerst gespeichert, und die Seite bietet an, dessen Version zu laden.

**Export** (neben Edit) speichert den Glass-Bildschirm auf dem Schirm als Datei. **Import** (in der Leiste neben New Glass screen, für jeden, der `dashboards.write` hält) lädt eine in diese Installation. Ein Bildschirm gehört dem Kunden, er zieht also zwischen Installationen um, ohne dass ihn jemand neu baut. Siehe [Bildschirmdateien](/de/iot/screen-file/).

## Layout: zwölf Spalten, die sich auf eine zusammenfalten

| Breite | Spalten | Eine Karte mit `w` nimmt |
|---|---|---|
| Über 1100 px | 12 | `w` |
| 700 bis 1100 px | 6 | die Hälfte von `w`, aufgerundet |
| 480 bis 700 px | 2 | eine, oder beide, wenn `w` über 4 liegt |
| Unter 480 px | 1 | alles |

Zeilen sind 76 px hoch mit einem Abstand von 16 px in den breiten Layouts. Auf einem Telefon ist eine Karte so hoch wie ihr Inhalt, mit einem Mindestmaß aus ihren Zeilen, sodass nichts abgeschnitten wird. Die Umschaltung scrollt seitwärts in sich selbst, und die Seite nie.

## Auf einem Telefon

Die Weboberfläche lässt sich auf einem Telefon installieren und öffnet sich ohne Verbindung. Es ist dieselbe Seite mit einem Manifest, Symbolen und einem Service Worker, ausgeliefert von HotLoop selbst. Es gibt nichts zu bauen und nichts auf dem Server zu installieren.

**Installieren.** Auf Android hat das Menü von Chrome **Install app**. Auf einem iPhone hat das Teilen-Blatt von Safari **Add to Home Screen**. Sie öffnet sich im Vollbild mit dem Namen des Werks, und auf Android bietet ein langer Druck auf ihr Symbol Alarme und Glass an. Ein Browser installiert eine Seite und führt einen Service Worker nur über **https** aus oder auf `localhost`. Unter der einfachen `http://`-Adresse eines Werks öffnet sich HotLoop in einem Tab, genau wie immer. Es lässt sich dort nicht installieren und funktioniert nicht offline. Stellen Sie für Telefone ein Zertifikat davor, im Ingress oder im Reverse Proxy, den Sie schon haben. Wenn ein Browser es nicht installieren will, sagt Ihnen der Browser warum, in den Entwicklerwerkzeugen von Chrome unter Application, Manifest.

**Was es behält.** Die Seite selbst und die letzte Antwort auf die Lesezugriffe, die eine Person ansieht: die Alarmliste, die Glass-Bildschirme, die Messwerte und Entitätszustände, die Geräte und Tags, den Status, den Anlagenbaum und das Board. Solange die Seite offen und verbunden ist, fragt sie einmal pro Minute danach, damit es etwas gibt, worauf sie sich öffnet. Sie hört auf, solange das Telefon in der Tasche ist. Öffnen Sie sie ohne Verbindung, und die Seite lädt. Die Alarmliste und die Glass-Bildschirme zeigen, was das Telefon zuletzt gesehen hat. Eine Leiste am unteren Rand sagt das, mit der Uhrzeit:

```
Offline. This is what this phone last saw as of 10/22/2026, 05:42:23. Nothing you
do here is sent until the connection is back.
```

Wenn die Verbindung wieder da ist, innerhalb weniger Sekunden, verschwindet die Leiste, der Bildschirm aktualisiert sich aus Live-Antworten und der Live-Strom verbindet sich neu.

**Offline und nie angemeldet.** Ein Telefon, das die App hat, aber nicht angemeldet ist, hat ohne Verbindung nichts zu zeigen. Es war nie angemeldet oder hat sich abgemeldet, was leert, was es behielt. Es zeigt also den Anmeldebildschirm und sagt warum: HotLoop antwortet von hier aus nicht, und es versucht es weiter. Sobald HotLoop antwortet, lädt die Seite von selbst in die echte Anmeldung neu. Sie zeigt nie eine App, in der nichts ist.

**Was es nie tut.** Eine Offline-Seite sendet nichts, was etwas ändert. HotLoop lehnt einen Schreibzugriff ab, bevor er die Seite verlässt, sei es ein Wert an ein Tag, ein Skript, ein Rezept oder eine Quittierung. Es sagt warum:

```
You are offline, so nothing was sent. Everything here is as of 10/22/2026, 05:42:23.
Try again when the connection is back.
```

Der Service Worker beantwortet keinen Schreibzugriff, behält keinen und stellt keinen in eine Warteschlange, und er hat keine Hintergrundsynchronisierung. Nur eine Person, die eine Live-Antwort ansieht, sendet je einen Befehl an eine Anlage. Ein Button, der ohne Verbindung gedrückt wird, wartet nirgends darauf, später hinauszugehen. Das Quittieren aus einer Benachrichtigung ist eine andere Sache und braucht genauso das Netzwerk, denn die ntfy-App drückt ihren eigenen Button.

**Was es nicht behält.** Den Live-Feed, Trends und Verlauf, das Logbuch, die Einstellungen, die Benutzer, die Eskalationsrichtlinie und alles über Benachrichtigungen. Manches ist zu groß und jedes Mal anders, um es aufzubewahren. Manches hält Dinge, etwa die ntfy-Topics und Konten von Menschen, die nicht in den Cache eines Telefons gehören. Diese Bildschirme brauchen die Antwort von HotLoop.

**Auf dem Telefon.** Was es behält, liegt im Cache-Speicher des Browsers auf diesem Telefon, höchstens 200 Antworten, die ältesten fallen zuerst weg. **Das Abmelden leert ihn**, und eine abgelaufene oder widerrufene Sitzung ebenfalls (das erste `401` leert ihn). Nur eine angemeldete Sitzung wird je behalten, ein Offline-Telefon öffnet sich also nie auf den Daten von jemand anderem. Eine neue HotLoop-Version bekommt einen eigenen Seitencache, und der alte wird gelöscht. Die Seite wird live geholt, sobald es eine Verbindung gibt, also erscheint eine neue Version oder ein umbenanntes Werk beim nächsten Öffnen.

**Wo es getestet wird.** Chrome selbst wird gefragt, ob das Manifest sich parsen lässt und die Seite installierbar ist. Die Prüfungen sind keine Manifestfehler, keine Installierbarkeitsfehler und Symbole, die echte PNGs in der Größe sind, die das Manifest nennt. Derselbe Test nimmt dann den Server weg, für die Seite und den Worker gleichermaßen, und lädt neu. Die Seite öffnet sich, und die Alarmliste und ein Glass-Bildschirm zeigen, was behalten wurde. Ein Schreibzugriff auf ein Tag und ein Acknowledge werden beide abgelehnt. Nachdem die Verbindung zurück ist, ist der Alarm weiterhin nicht quittiert, und das Schreib-Audit ist leer. Das Abmelden leert, was behalten wurde. Ein zweiter Test hält den Quelltext des Workers an die Regel oben. Auf Bare Metal ausgeführt (2026-11-17), einschließlich der Installation auf einem echten Telefon, Safari auf einem iPhone und dem Ausfall des WLANs eines echten Werks.

## Berechtigungen: Alle lesen, Administratoren bauen, die eigenen Rechte dessen, der drückt, entscheiden über einen Schreibzugriff

| Recht | Betrachter | Bediener | Administrator |
|---|---|---|---|
| `dashboards.read` | ja | ja | ja |
| `dashboards.write` | nein | nein | ja |

Lesen ist das jeder Rolle, gefiltert nach `roles`, und Schreiben ist das des Administrators. Was eine Karte beim Drücken tun kann, sind die eigenen Berechtigungen der Person, die drückt. Ein Betrachter sieht einen Schreib-Button deaktiviert, und der Server würde ihn ablehnen, wenn er daran vorbeikäme.

## Die API zum Lesen, Speichern und Löschen von Glass-Bildschirmen

| Methode | Route | Recht |
|---|---|---|
| `GET` | `/api/dashboards` | `dashboards.read` |
| `POST` | `/api/dashboards` | `dashboards.write` |
| `GET` | `/api/dashboards/{id}` | `dashboards.read` |
| `PUT` | `/api/dashboards/{id}` | `dashboards.write` |
| `DELETE` | `/api/dashboards/{id}` | `dashboards.write` |
| `GET` | `/api/dashboards/{id}/export` | `dashboards.read` |
| `POST` | `/api/dashboards/import` | `dashboards.write` |

Die Referenz mit Bodys und Fehlern steht in [der HTTP-API](/de/iot/api/#glass). Jedes Anlegen, Speichern und Löschen steht als `config`-Ereignis zum Subject `dashboard:<id>` im Protokoll. Das Logbuch sagt, wer geändert hat, was ein Panel zeigt.

Die Tabelle ist `dashboards`, in Migration 0023 für PostgreSQL, TimescaleDB und SQLite hinzugefügt. Sie fügt nur hinzu ([Migrationen fügen nur hinzu](/de/iot/migrations/)). Die Anwendung legt die Zeile des Wandboards an, wenn zum ersten Mal danach gefragt wird, und die Migration tut es nicht. Eine Datenbank, die aus einer Sicherung von vor den Glass-Bildschirmen wiederhergestellt wurde, hat sie also wieder.

## Was Glass anderen Werkzeugen überlässt

- **Pixelgenaue Layouts.** Mit Absicht, wie oben. Braucht das HMI einer Maschine ein Bedienelement an einer festen Stelle, ist das ein Bildschirm, der für diese Maschine gebaut wird.
- **Sichtbarkeit pro Karte.** Ein Glass-Bildschirm wird Rollen angeboten, eine Karte nicht. Zwei Zielgruppen mit verschiedenen Karten sind zwei Glass-Bildschirme.
- **Eine Kachelkarte.** Siehe die Karte `map`.
- **Glass-Bildschirme im Relay.** Es hat keine Oberfläche.

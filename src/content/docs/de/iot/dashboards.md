---
title: "Hochleistungs-HMI und Web-HMI"
description: "Hochleistungs-HMI und Web-HMI-Software im Browser. HotLoop Glass läuft auf einem Panel, an der Wand und auf dem Telefon. Kostenlos, ohne Lizenzschlüssel."
sidebar:
  label: "Glass"
---

HotLoop Glass ist der Ort, an dem die Bildschirme der Anlage leben, und eine Glass-Bildschirmseite ist eine Seite aus Karten, die jemand gebaut hat. Anzeigen, Trends, Listen von Entitäten, eine Taste, die die Pumpe startet, ein Hallenplan, auf dem die Temperaturen dort sitzen, wo die Zonen sind. Bauen Sie so viele, wie das Werk braucht, geben Sie jedes den Rollen, die es brauchen, oder dem einen Bildschirm, auf dem es lebt, und das alte Board ist nur eines davon.

Es ist in HotLoop IoT, Edge und Gateway. Das Relay hat keine Oberfläche und keine Glass-Seiten. Der Glass-Panel-Modus ist aus dieser Seite und sonst nichts gebaut, und das ist der Grund, warum der Rest so ist, wie er ist.

## Hochleistungs-HMI, gebaut für ISA-101

Überladene Bildschirme bremsen die Bediener. HotLoop Glass liefert Hochleistungs-Bedienbilder nach ISA-101, die ruhig bleiben, wenn die Linie ausgelastet ist. [Sprechen Sie mit einem Ingenieur](https://hotloop.io/talk-to-an-engineer/).

## ISA-101-HMI, das Bediener auf einen Blick lesen

ISA-101-HMI hält das Bild sauber. HotLoop Glass folgt dieser Praxis, damit Ihr Team den Zustand der Linie sieht und keine Wand aus Farben. [HotLoop kostenlos testen](/de/iot/install/).

## Web-HMI und webbasierte HMI-Software im Browser

Bauen Sie nicht mehr für jede Station einen eigenen Client. HotLoop Glass ist Web-HMI und webbasierte HMI-Software, die Sie im Browser öffnen. [HotLoop kostenlos testen](/de/iot/install/).

## Mobile HMI und browserbasierte HMI auf dem Gerät, das Sie schon haben

Mobile HMI und browserbasierte HMI bedeuten dasselbe Bild auf dem Telefon, dem Tablet oder dem Panel. HotLoop Glass ist dieses Bild und responsive HMI-Software: ein Layout, das sich vom Panel-PC bis zum Telefon anpasst. [HotLoop herunterladen](/de/iot/install/) und Glass auf dem Telefon öffnen.

## Warum es so gebaut ist

**Eine Karte steuert nichts.** Die erste Entwurfsfrage bei jeder Seite voller Knöpfe ist, ob die Seite ein zweiter Weg ist, die Anlage zu fahren. Das ist sie nicht. Eine Karte nennt ein Tag, eine Entität, ein Skript oder ein Rezept, und der Browser macht damit, was jede andere Seite damit macht. Ein Schreib-Knopf postet an `POST /api/write`. Die Bedienelemente einer Entität rufen `POST /api/services` auf. Ein Skript-Knopf öffnet die Ausführungsabfrage der Skriptseite, und eine Rezeptkarte öffnet die Anwenden-Schublade der Rezeptseite. Jedes davon hat seine eigene Berechtigung und trifft auf Safe writes, sodass eine Glass-Seite auch kein Umweg sein kann. Was `dashboards.write` schützt, ist, wer entscheidet, was die Knöpfe sind, und das ist eine Entscheidung eines Ingenieurs und nur für Administratoren, aus demselben Grund wie das Schreiben eines Skripts.

Die Folge: Eine von einem Administrator gespeicherte Glass-Bildschirmseite tut nichts, bis ein Bediener etwas drückt, und was das Drücken bewirkt, ist genau das, was das Drücken auf jedem anderen Bildschirm bewirkt, bis hinunter zur Protokollzeile.

**Ein Layout ist ein Fluss, keine Koordinaten.** Karten stehen in Leserichtung. Jede sagt, wie breit sie ist, von zwölf Spalten, und wie hoch in Zeilen, und weiß nichts davon, wo sie landet. Zwölf Spalten auf einem Panel-PC, sechs auf einem Laptop mit einem zweiten Fenster daneben, zwei auf einem Tablet, eine auf einem Telefon. Ein Layout aus Pixelpositionen stimmt genau auf dem Bildschirm, auf dem es gezeichnet wurde, und der Glass-Panel-Modus muss auf jedem Bildschirm stimmen, den die Maschine hat.

Die Folge: Niemand baut je die Telefonversion. Es gibt keine.

**Speichern nennt die Version.** Dass zwei Personen eine Glass-Bildschirmseite bearbeiten, passiert beim Schichtwechsel. Ein Speichern trägt die `version`, bei der es geöffnet wurde, und ein veraltetes wird mit einem `409` abgelehnt, das sagt, wer zuerst da war. Ohne das löscht die zweite Person, die Speichern drückt, den Nachmittag der ersten, ohne dass es einer von beiden sieht.

## Das Modell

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

- **`id`** besteht aus Kleinbuchstaben, Ziffern, Bindestrichen und Unterstrichen und beginnt mit einem Buchstaben. Sie steht in der Adresse und ändert sich nie. `wall` ist die der Wandtafel.
- **`kind`** ist `cards` oder `wall` für die Wandtafel.
- **`roles`** sind die Rollen, denen die Glass-Bildschirmseite angeboten wird. Leer heißt alle Rollen. Wer `dashboards.write` hat, sieht jede Glass-Bildschirmseite, was auch immer es sagt, weil er das reparieren können muss, das sonst niemand öffnen kann. Eine Rolle, der keines angeboten wird, bekommt dafür unter seinem Namen ein `404`, sodass die Liste dessen, was existiert, nichts ist, was ein Betrachter durch Fragen erfahren kann.
- **`homeFor`** sind die Rollen, für die es sich öffnet, wenn sie ohne eine Adresse kommen, die irgendetwas verlangt. Eine Rolle hat höchstens eines; die Glass-Bildschirmseite muss den Rollen angeboten werden, für die es die Startseite ist.
- **`screens`** sind die physischen Bildschirme, für die es gedacht ist. Ein Bildschirmname gehört zu einer Glass-Bildschirmseite.
- **`position`** ordnet die Umschaltleiste. Neue kommen ans Ende.
- **`cards`** stehen in Leserichtung, bis zu 60 pro Glass-Bildschirmseite, 2 MB für alle zusammen.
- **`version`** steigt bei jedem Speichern um eins.

Eine Karte ist `id` (eindeutig in ihrer Glass-Bildschirmseite, von der Seite erzeugt), `type`, ein optionaler `title`, `w` (1 bis 12) und `h` (1 bis 8) und eine `config`, die vom Typ abhängt. Lassen Sie `w` und `h` weg, wird der Standard des Typs verwendet. Eine Config wird streng geprüft: Ein Schlüssel, den der Typ nicht hat, ist ein Fehler, und was gespeichert wird, hat jeden Standardwert ausgefüllt. Eine Karte, die ein Tag, eine Entität, ein Skript oder ein Rezept nennt, das nicht existiert, wird beim Speichern der Glass-Bildschirmseite abgelehnt. Eine Taste auf einem Tag, das nicht als beschreibbar markiert ist, oder eine Taste, deren Zahl außerhalb des Bereichs des Tags liegt, wird ebenfalls abgelehnt: Das Gate würde jedes Drücken ablehnen, und die Person, die sie baut, soll das hören und nicht die Person, die drückt.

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

Was man über die nicht offensichtlichen wissen sollte:

- **`button`** sendet `value` als den Typ, als der es gespeichert wurde. Eine Zahl ist eine Zahl, `true` ist ein Boolean, eine Zeichenfolge ist Text. `1` und `1.0` sind auf einer SPS verschiedene Schreibzugriffe, und das Gate entscheidet nach dem JSON-Typ, deshalb macht die Karte nicht das eine zum anderen. `confirm` ist an, solange es nicht ausgeschaltet wird, und dann fragt es „das steuert echte Anlagen“ mit dem aktuellen Wert und einem Grund, der in den Prüfpfad geht (`Glass screen <id> / <card>`, wenn er leer bleibt). Es auszuschalten ist für ein Panel, bei dem das Halten der Taste der Zweck ist; es ist eine Entscheidung des Ingenieurs, und „Vor dem Schreiben bestätigen“ der Einstellungen schaltet es wieder ein.
- **`alarms`** listet die Alarme des ganzen Werks, es sei denn, Sie richten sie anderswohin. `devices` ist eine Liste von Geräte-IDs. `equipment` ist eine Liste von Anlagenknoten-IDs aus `GET /api/equipment`, jeder Ebene (ein Standort, ein Bereich, eine Linie, eine Zelle), und ein Knoten steht für jedes Gerät, das an oder unter ihm platziert ist, sodass die Seite eines Bereichs die Alarme des Bereichs zeigen kann und die von sonst niemandem. Mit beiden wird ein Alarm gelistet, wenn er auf einem von beiden liegt. Lassen Sie sie weg oder leer, und die Karte ist das ganze Werk, was jede vor diesen Feldern gespeicherte Karte tat. Das Limit zählt, was nach dem Filter übrig ist, und `outstanding` lässt weiterhin weg, was wieder normal und quittiert ist. Eine Karte, die auf einen Ort ohne Alarme beschränkt ist, sagt „hier“, damit niemand sie als ruhiges Werk liest, und eine Karte, deren Anlage inzwischen gelöscht wurde, sagt das, statt eine leere Liste zu zeigen. Die Anlage wird als ID des Knotens gespeichert, sodass das Umbenennen oder Verschieben eines Knotens die Karte nicht kaputt macht. Die Glass-Bildschirmseite wird beim Speichern abgelehnt, wenn ein Gerät oder ein Knoten nicht da ist. Im Editor tippen Sie den Pfad (`Plant 2 / Scrubbers / Kettle 3`), und er behält die ID. Diese Karte liest den Baum, deshalb braucht eine Rolle `equipment.read` (Bediener und Betrachter haben es).

  ```json
  {
    "id": "kettle-alarms", "type": "alarms", "title": "Scrubber alarms", "w": 6, "h": 3,
    "config": { "outstanding": true, "limit": 10, "equipment": [14], "devices": ["oven-1"] }
  }
  ```
- **`trend`** zeichnet das Fenster, das Sie verlangt haben, endend jetzt, und nicht nur die Spanne, die die Messwerte zufällig abgedeckt haben: `minutes: 480` ist eine Achse der letzten acht Stunden mit einem Strich bei jeder vollen Stunde, in der Zeitzone dessen, der schaut. Ein Tag, das sich nicht bewegt hat, ist eine flache Linie bei seinem letzten guten Messwert, weil so eine stehende Mühle oder ein geschlossenes Ventil aussieht, und der Historian hält einen Messwert nur, wenn ein Wert seine Totzone verlässt, sodass es im Fenster einen Messwert geben kann oder keinen. Nichts auf der Linie ist erfunden. Was das Tag hielt, als das Fenster begann, ist sein letzter guter Messwert davor (`GET /api/history` sagt es mit `carry=true`), und die Linie ist dieser Wert vom Fensteranfang bis zum ersten Messwert darin. Nach dem letzten Messwert wird sie bis zum letzten Mal gehalten, an dem vom Tag zu hören war, nie über jetzt hinaus. Vor dem ersten Messwert, den jemand hat, gibt es keine Linie, und ein Tag, dessen letzter Messwert vor dem Fenster schlecht war, hat gar keinen Übertrag, weil nicht bekannt ist, was es hielt. Eine Strecke schlechter Messwerte ist eine Lücke, wie sie es immer war. Ein einzelner Messwert ist eine Linie bis jetzt oder ein Punkt, wenn es keinen Platz gibt, sie dorthin zu zeichnen.

  Die Legende benennt jede Linie mit dem eigenen Namen des Tags, demselben Namen, den die Zahlenkarte zeigt, ohne das Gerät davor. Zwei Linien mit demselben Namen von verschiedenen Geräten behalten ihre vollständigen IDs, damit Sie sie unterscheiden können. `labels` ist ein optionales Objekt von einem Tag in `tags` zum Text, den Sie stattdessen wollen, 1 bis 80 Zeichen, und eine Beschriftung für ein Tag, das nicht gezeichnet wird, wird abgelehnt. Der Hover-Hinweis hat neben der Beschriftung immer die vollständige ID.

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
- **`camera`** lädt die Adresse im Browser, nicht auf dem Server. Die Config einer Karte ist für jede Rolle lesbar, die die Glass-Bildschirmseite öffnet, deshalb wird eine Adresse mit einem Login oder einem Token darin beim Speichern der Glass-Bildschirmseite abgelehnt. Verwenden Sie eine Adresse im Werksnetz, die keines braucht, oder einen Proxy, der das Login hinzufügt. Ein Standbild wird alle `refreshSec` Sekunden mit einem Abfrageparameter `_hl` neu geholt, damit der Browser nicht für immer das erste zeigt.
- **`map`** ist ein Bild und Markierungen. Das Bild ist eine http(s)-Adresse oder eines, das in die Karte hochgeladen wurde (png, jpeg, webp oder gif, bis 500 KB, in der Karte gespeichert). Markierungen sind Tags, platziert in Prozent von Breite und Höhe des Bildes, sodass sie in jeder Größe dort bleiben, wo sie hingesetzt wurden. Das ist ein Hallenplan, keine Straßenkarte: Eine Kachelkarte braucht einen Kachelserver im Internet, und den Panel-PC eines Werks erreicht normalerweise keiner.
- **`setpoint`** ist für eine Zahl, die jemand eintippt: eine Temperatur, eine Drehzahl, einen Füllstand. Das Feld kennt die Einheit des Tags (oder das `unit` der Karte) und seine Grenzen: `min` und `max` zusammen, oder den eigenen Bereich des Tags, wenn die Karte keinen angibt. Eine Karte kann den Bereich des Tags nur verengen, nie erweitern, weil Safe writes einen Wert außerhalb des Bereichs des Tags ablehnt, was auch immer eine Karte sagt; eine Karte, die mehr anbietet, wird beim Speichern der Glass-Seite abgelehnt, und ebenso eine Karte auf einem Tag, das Text oder einen Schalter hält (nehmen Sie dafür einen `button`). Außerhalb der Grenzen, neben dem `step` oder keine Zahl: Die Eingabe sagt es unter dem Feld, und **Set** bleibt aus. **Set** fragt zuerst nach, mit dem aktuellen Wert und einem Grund für die Audit-Spur, außer die Karte wurde mit ausgeschaltetem `confirm` gebaut und die Einstellungen heben es nicht auf, dann geht es über `POST /api/write`: Der Haupt-Schreibschalter, das Beschreibbar-Flag des Tags, die Berechtigung der Rolle und die Audit-Zeile sind dieselben wie bei jedem anderen Schreibzugriff. Die Karte wartet dann, bis die Messung des Geräts den Wert zeigt, beobachtet ihn zwei Sekunden länger und sagt, was das Gerät hält: "70 C vom Gerät zurückgelesen: Es ist der gesendete Wert"; oder, wenn die SPS den Schreibzugriff angenommen und auf ihr eigenes Limit zurückgesetzt hat, "Das Gerät hat 70 C übernommen und dann auf 60 C geändert"; oder, wenn die Messung ihn nie zeigte, "Das Gerät meldet 60 C, nicht 70 C". Die Zeile "jetzt im Gerät" ist die ganze Zeit der Live-Messwert, zeigt also auch ein SPS-Programm, das den Wert später überschreibt. Solange das Gerät keinen guten Messwert hat (eine SPS, die aus oder nicht erreichbar ist), sind das Feld und Set aus, und die Karte sagt, dass das Gerät nicht antwortet, weil ein Schreibzugriff nur abgelehnt werden könnte.
- **`symbols`** ist ein Bild einer Maschine. `width` und `height` sind die eigene Größe der Seite in Pixeln (800 mal 450, wenn weggelassen), `image` ist ein optionaler Hintergrund (eine http(s)-Adresse oder ein in die Karte hochgeladenes Bild, wie bei `map`), und `symbols` ist eine Liste von Dingen, pixelgenau von der linken oberen Ecke aus platziert: `{"id": "p1", "type": "pump", "x": 120, "y": 300, "tag": "plc/bPumpRun"}`. Die Seite wird als ein einziges skaliertes Bild gezeichnet, sodass jedes Symbol bei jeder Kartengröße und auf einem Telefon seinen Platz behält. Die Typen sind `pump`, `motor` und `fan` (sie drehen sich, solange das Tag an ist), `valve` (offen oder zu), `tank` (gefüllt zwischen `min` und `max`, oder dem Bereich des Tags, oder 0 bis 100), `heater` und `lamp` (leuchten, solange an), `pipe` (was darin ist, bewegt sich, solange sein optionales Tag an ist), `readout` (die Zahl, mit `unit` und `decimals`) und `label` (fester Text). `invert` liest ein Tag andersherum, und der `tone` einer Lampe (`ok`, `warn`, `bad` oder `info`) ist die Farbe, in der sie leuchtet: Eine Betriebslampe ist grün und eine Störungslampe rot, und das Tag sagt nur, wann sie leuchtet. Jedes Symbol kann zwei Regeln tragen, die ein Tag lesen. `show` lässt es nur erscheinen, solange die Regel gilt (`"show": {"tag": "plc/bDoorOpen", "op": "off"}`): Solange sie nicht gilt, wird das Symbol nicht gezeichnet, und der Editor zeigt es ausgegraut, damit es sich noch auswählen lässt. `colors` sind bis zu vier Regeln, jede mit einem `tone` (`ok`, `warn`, `bad` oder `info`): Die erste, die gilt, färbt das Symbol in diesem Ton, was auch immer sein eigenes Tag sagt, und wenn keine gilt, wird es gezeichnet wie zuvor. Eine Regel besteht aus `tag`, einem `op` und, für die Vergleiche, die einen brauchen, einem `value`: `on` (das Tag ist nicht 0, der Standard), `off`, `eq`, `ne`, `gt`, `ge`, `lt` und `le`. Eine Regel, deren Tag keinen guten Messwert hat, gilt nicht und blendet nichts aus, sodass eine verlorene Verbindung nie ein Symbol verschwinden lässt. Eine Regel kann stattdessen Regeln kombinieren: `{"all": [...]}` gilt, solange jede davon gilt, und `{"any": [...]}`, solange eine gilt (das AND und OR einer SPS), bis zu drei Ebenen tief und acht Teile, und hat kein eigenes Tag. Ein verlorenes Tag lässt ein `all` nicht gelten, und ein `any` gilt über die anderen hinweg. Eine Lampe kann auch eine `lit`-Regel anstelle ihres Tags tragen, für eine Lampe, die durch einen Vergleich oder eine Kombination leuchtet (`"lit": {"tag": "plc/Mode", "op": "eq", "value": 3}`); dann braucht sie kein Tag. Die Tags der Regeln sind Tags, die der Bildschirm nennt, sodass eine Bildschirmdatei sie auflistet und mit dem Rest bewegt. Ein Symbol sagt seinen Zustand in Worten und in Farbe (eine Beschriftung und ein Titel), wird rot oder warm gezeichnet, wenn sein Tag im Alarm ist oder aus einem zurückgekehrt ist, und wird ausgegraut mit "no reading" gezeichnet, wenn das Tag keinen guten Messwert hat. Bewegung hört auf, wenn die Person ihr System um weniger davon gebeten hat. Die Symbole werden von HotLoop für HotLoop gezeichnet; keines ist geliehen. Ein Symbol mit einem Tag öffnet dieses Tag, wenn man darauf klickt, wie eine Stecknadel auf einem Hallenplan. Es steuert nichts: Stellen Sie dafür eine `setpoint`- oder `button`-Karte daneben. Im Editor wird ein Symbol mit dem Zeiger aufgenommen und bewegt, oder mit den Pfeiltasten (Umschalt bewegt um zehn Pixel), oder bekommt seine Pixel als Zahl.

  **Prozesssymbole und Rohrleitungen.** Eine Symbols-Karte ist auch ein P&ID. Neben den oben genannten Typen platziert sie `controlvalve`, `checkvalve`, `compressor`, `heatexchanger`, `filter`, `vessel`, `flowmeter`, `instrument` (eine ISA-Blase: ihr `label` sind die Buchstaben, und sie zeigt die Zahl ihres Tags), `junction`, `source` und `sink`. Ein Symbol hat `rot` (`90`, `180` oder `270`), um es in Vierteldrehungen um seine Mitte zu drehen; Text dreht sich nicht. Die meisten Symbole haben Anschlusspunkte: bei einer Pumpe `in` und `out`, bei einem Tank `top`, `bottom`, `left-1` bis `left-3` und `right-1` bis `right-3`, bei einem Ventil `w` und `e`, und so weiter. Eine Rohrleitung verbindet zwei davon:

  ```json
  "pipes": [
    { "id": "tank-out", "from": { "symbol": "tank-1", "port": "bottom" },
      "to": { "symbol": "p1", "port": "in" }, "medium": "water", "tag": "plc/Flow" }
  ]
  ```

  Gespeichert wird nur, was verbunden ist. Die Seite berechnet den Verlauf überall dort, wo sie die Rohrleitung zeichnet: rechte Winkel, mit Abstand um jedes Symbol der Seite herum, mit so wenigen Ecken wie möglich, und eine Rohrleitung, die ein Symbol verlässt, verlässt es in die Richtung, in die sein Anschlusspunkt zeigt. Bewegen Sie ein Symbol, und seine Rohrleitungen legen sich neu, während es sich bewegt, im Editor und in einer gespeicherten Datei. Ein T ist ein `junction`-Symbol mit drei Rohrleitungen daran (seine Punkte `n`, `e`, `s` und `w` liegen alle in seiner Mitte), und im Editor teilt das Ablegen einer Rohrleitung auf einer anderen diese Rohrleitung für Sie mit einer Verzweigung. `medium` ist eines von `process` (der Standard), `water`, `wastewater`, `fuel`, `oil`, `air`, `steam`, `gas`, `chemical`, `coolant`, `hydraulic`, `vacuum`, `nitrogen`, `power` oder `signal`. Jedes hat seine Farbe, und signal und power haben zusätzlich ihr eigenes Linienmuster, sodass eine Rohrleitung nie allein an der Farbe unterschieden wird. `tag` (mit `invert`) sagt, wann sich das Medium in der Rohrleitung bewegt, von `from` nach `to`, und `flow` sagt es mit einer Regel, denselben Regeln, die `show` und `colors` eines Symbols verwenden. Eine Rohrleitung mit keinem von beiden wird voll und ruhend gezeichnet. `label` hat bis zu 24 Zeichen entlang der Rohrleitung. Eine Rohrleitung hält ein Tag oder eine Regel, nicht beides. Eine Seite fasst bis zu 120 Symbole und 240 Rohrleitungen.

  **Die Werkzeugleiste.** Jede Symbols-Karte hat, wenn sie angezeigt und wenn sie gebaut wird, oben rechts eine Werkzeugleiste: vergrößern, verkleinern, Seite einpassen, die Minikarte und die Hochleistungsansicht. Gezoomt wird auch mit Strg und dem Mausrad (das Rad allein scrollt weiter die Glass-Bildschirmseite), `+`, `-` und `0` auf der Seite; ziehen Sie die Seite, um sie zu verschieben. Sobald vergrößert, zeigt die Minikarte die ganze Seite mit einem Rahmen dort, wo Sie sind, und Drücken oder Ziehen darauf bringt Sie dorthin. Die Hochleistungsansicht ist die graue ISA-101-Seite: graue Anlagen und graue Rohrleitungen, eine dunklere Füllung für laufend oder offen statt Grün, das Medium der Rohrleitung als kurzer Code daneben (W für Wasser, S für Dampf, SIG für Signal) und eine Farbe nur an dem, was im Alarm ist oder von einer Regel gefärbt wird. `view` auf `hp` lässt eine Seite in ihr öffnen; die Werkzeugleiste schaltet für jeden, der schaut, in beide Richtungen um, und dabei wird nichts gespeichert. Der Fluss wird nur animiert, wenn die Person ihr System nicht um weniger Bewegung gebeten hat.
- **`machine`** ist eine Maschine auf einer Karte, sodass ein Werk mit vierzig Maschinen vierzig Kacheln ist und nicht vierhundert Karten. Der Titel der Karte ist der Name der Maschine. Ihr Zustand ist der erste von **fault** (die Regel `fault` gilt), **offline** (eine Regel `online` ist angegeben und gilt nicht), **running** (die Regel `running` gilt oder, ohne Regel `running`, der Schritt ist größer als null) und **idle**, in dieser Reihenfolge. Eine Maschine, von der noch niemand etwas gehört hat, ist im Leerlauf, was ruhig gezeichnet wird und nicht als Fehler: Ein Tag ohne gültigen Messwert versetzt nie eine Maschine in Störung oder offline. Die Regeln sind die Symbolregeln (`tag`, `op`, `value`, und `all` oder `any` davon), sodass dieselbe Regel, die eine Lampe leuchten lässt, sagt, dass eine Maschine läuft.

  `stage` ist ein Tag und `names` die Schrittnummer als Text auf ihren Namen (`{"tag": "dryer-5/stage", "names": {"1": "Freeze"}}`); eine Nummer ohne Namen liest sich in der Sprache der Person als "Schritt 3", und null liest sich als kein Schritt. `clock` ist die Zeit im Zyklus aus einem `hours`-, `minutes`- und `seconds`-Tag (jedes davon genügt), angezeigt als `3:25`, solange ein Zyklus läuft (die Register einer ruhenden Maschine halten ihren letzten Zyklus, daher zeigt sie keinen). `readings` sind bis zu sechs Zahlen, jede mit einem `tag`, einem `label` (nie dem rohen Tag-Namen), einer optionalen `unit` (sonst der des Tags) und `decimals`. `invalid` listet die Werte, die ein Gerät für "kein Sensor" sendet (ein Thermoelement, das offen liest, sendet bei manchen SPS 2519), und `min` und `max` den glaubhaften Bereich: Ein Messwert außerhalb von beiden erscheint als Strich, ebenso einer ohne gültigen Messwert, sodass ein Sentinel-Wert nie als Temperatur gelesen wird. `trend` ist eine kleine Linie eines Tags (`tag`, `minutes` von 5 bis 10080, 60 wenn weggelassen) unter den Messwerten. `screen` ist die ID des Glass-Bildschirms, den ein Tippen öffnet. Sie wird beim Speichern des Bildschirms nicht nachgeschlagen, weil Bildschirme in beliebiger Reihenfolge gespeichert werden: Ein Bildschirm, der nicht da ist oder der dieser Person nicht angeboten wird, lässt die Kachel ohne den Link. Auf einem Wanddisplay (unten) ist eine Kachel kein Link.

  Eine Kachel steuert nichts, daher nennt sie kein Schreib-Tag. Ihre Schrift wird aus der Breite der Kachel selbst bemessen (und auf einem Wanddisplay auch aus ihrer Höhe), sodass eine Kachel auf einem Telefon und auf einem Fernseher gleich gut lesbar ist. Hier ist eine vollständige Maschinenkarte:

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

- **`bits`** ist ein Alarm- oder Statuswort als benannte Bits: bis zu 64 bits, jedes mit einem `tag`, einem `label` (sein vollständiger Name, der der Tooltip der Zelle ist und das, was ein Screenreader sagt) und einem optionalen `short` von bis zu sechs Zeichen, den die Zelle zeigt (ihre Nummer, wenn weggelassen). Eine Zelle leuchtet, solange ihr Tag an ist, im `tone` der Karte (`bad`, der Standard, `warn`, `ok` oder `info`), und sagt neben der Farbe auch in Worten "on" oder "off". `invert` liest ein Bit andersherum. Ein Bit ohne gültigen Messwert ist abgedunkelt mit gestricheltem Rand, weder leuchtend noch ein Fehler. Unter dem Raster steht, wie viele an sind, und die ersten drei werden benannt.
- **Eine Zahl wird nie abgeschnitten.** Die `value`-Karte bemisst ihre Zahl nach der Breite der Karte, sodass `-1234.56` und `12345` in einer schmalen Karte vollständig lesbar sind; die Einheit zählt zur Breite.
- **`markdown`** wird in DOM-Knoten gebaut und nie in HTML, sodass nichts, was darin getippt wird, zu Markup oder einem Skript werden kann. Ein Link ist `[text](https://...)` oder `[text](screen:dryer-5)`, der einen anderen Glass-Bildschirm in HotLoop öffnet (die ID nach `screen:` ist eine Bildschirm-ID). Er ist nur dort ein Link, wo dieser Person der Bildschirm angeboten wird und die Seite kein Wanddisplay ist; überall sonst liest er sich als sein Wortlaut.
- **`gauge`, `value`, `map`, `setpoint`** zeigen „nicht mehr auf diesem Gateway“, wenn ihr Tag gelöscht wird, nachdem die Glass-Bildschirmseite gespeichert wurde, statt eines Zifferblatts, das sich nie bewegt.

## Die Panel-Karte

Eine `panel`-Karte ist eine ganze Bediener-Seite, so gezeichnet, wie ein Ingenieur sie angelegt hat: Elemente, in einer Box platziert (Text, Knöpfe, Schalter, Eingaben, Balken, Bilder, andere Boxen), jedes mit den Farben, dem Text und der Sichtbarkeit, die der Anlage folgen, und Drücken, Loslassen und Eingaben, die etwas tun. Es ist das, als was ein Perspective-Projekt herüberkommt ([Perspective-Import](/de/iot/perspective-import/)), und es ist weiterhin eine Karte: Eine Seitendatei trägt sie, die Rollen, die die Glass-Seite öffnen dürfen, sehen sie, und eine Karte steuert von sich aus nichts. Jeder Schreibzugriff, den ein Knopf macht, ist ein `POST /api/write` als die Person, die gedrückt hat, und trifft auf dasselbe Gate.

Die Konfiguration behält den Text, den die Leute geschrieben haben, sodass sich eine Seitendatei liest wie die Seite, von der sie kommt:

* `width`, `height`: die Box, in der die Elemente platziert werden, auf den Bildschirm skaliert.
* `root`: eine Box. Eine Box platziert ihre Kinder nach Anteil (`mode` percent, `pos` x, y, w, h von 0 bis 1) oder nach Pixel (`fixed`). Elementtypen: `box`, `text`, `button`, `toggle`, `input`, `number`, `image`, `bar`, `alarms`, `alarmlog`, `view`, `spark`, `flow`, `alarmbanner`.
* `props`: was das Element zeigt (`text`, `enabled`, `style` und so weiter). Ein Style ist eine Positivliste von CSS-Eigenschaften ohne Adresse darin.
* `bind`: eine Eigenschaft und der Ausdruck, der sie steuert, zum Beispiel `"style.backgroundColor": "if(tag(\"[edge]M1/Sts_Run\"), \"#D7E5DC\", \"#E1E5E7\")"`. Die Sprache hat `tag`, `if`, `isGood`, `getBit`, `numberFormat`, `toStr`, `replace`, `now`, `dateExtract`, `dateFormat`, `upper`, `isAuthorized` und einige mehr, die Operatoren `+ - * / % = != < <= > >= && || !` und die Verweise `{view.params.x}`, `{view.custom.x}`, `{page.props.path}` und `{session.props.auth.user.userName}`. Ein Tag ohne guten Messwert ist ein schlechter Wert, und `isGood` unterscheidet ihn.
* `on`: ein Ereignis (`action`, `press`, `release`, `cancel`, `leave`, `startup`, `shutdown`) und der Handler, ein kleines Python: Zuweisung, `if`, `for`, `def`, Aufrufe, Listen, Dictionaries, Slices, die arithmetischen und Bit-Operatoren. Er liest und schreibt Tags, öffnet und schließt Popups, navigiert, prüft die Sicherheitsstufen der Person und fragt Alarme ab. Ein Handler, der etwas anderes aufruft, kann nicht gespeichert werden.
* `params`, `custom`: die Parameter des Panels und seine eigenen Werte, jeweils mit einem Ausdruck, der sie aktuell hält. Ein Faceplate nimmt seine Parameter von dem, was es geöffnet hat.
* `path`, `route`, `hidden`, `popup`, `docks`: wie die anderen es öffnen, die Adresse, unter der es eine Seite ist, ob der Umschalter es auflistet, wie ein Popup sich öffnet und die Panels, die an seinem oberen und unteren Rand gezeichnet werden.
* `spark`: ein kleiner Trend eines Tags aus dem Verlauf (`props.tag` oder eine Bindung an `tag`, `minutes`, `step`, `min`, `max`, `threshold`, `color`, `unit`, `format`), der am Messwert endet, den die Seite jetzt hält. `flow`: eine Bahn, die sich bewegt, solange ihre `active`-Bindung wahr ist (`direction` 1 oder -1, `thickness`, `color`), und stillsteht, wenn nicht, und auch für eine Person stillsteht, die ihr Gerät um weniger Bewegung bittet. `alarmbanner`: der schlimmste anstehende Alarm, seine Priorität nach Nummer und Form wie nach Farbe, die Anzahl je Priorität und Acknowledge für jeden mit `alarms.ack` (`readOnly: true` lässt den Knopf weg, für eine Wandtafel).
* `themes`: die CSS-Custom-Properties, die die Styles eines Panels als `var(--name)` lesen, ein Satz für `light` und einer für `dark`, angewendet, wenn die Person das Theme wechselt. Ein Panel mit nur einem Satz zeichnet ihn in beiden. `phone`: der `path` des Panels, das ein Bildschirm unter 700 Pixeln Breite an seiner Stelle zeichnet, für ein Telefon in natürlicher Größe gelegt.
* `tags`: welches Gerät jeder Tag-Provider ist. `[edge]A/B` ist das Tag `A/B` am Gerät, das `tags.edge` nennt, sodass ein Panel auf eine andere SPS zu verlegen ein einziger Eintrag ist (`remap.devices`).

Das Speichern parst alles und nennt jedes Problem nach Element. Eine Panel-Seite kann mit ihren Bildern darin 4 MiB groß sein.

## Die Wandtafel

Die Wandtafel ist die Glass-Bildschirmseite `wall`, Art `wall`. Sie ist immer da, kann nicht gelöscht werden und hat keine Karten: Ihre Anzeigen sind die auf dem Bildschirm Board angehefteten Tags, gehalten in der eigenen Einstellung der Tafel, wo sie schon immer waren. `GET` und `PUT /api/board`, die Adresse `#board`, die Anheft-Auswahl und das Ziehen zum Anordnen sind unberührt.

Was sie davon hat, eine Glass-Bildschirmseite zu sein, ist die Umschaltleiste (sie ist die erste Pille auf jeder Glass-Bildschirmseite, und das Board hat die Leiste auch) und die Zuweisungen: Sie kann manchen Rollen angeboten werden, die Startseite einer Rolle sein und die eines physischen Bildschirms. Ein Fernseher an der Wand öffnet `/?screen=wall-tv` und bekommt das Board ohne Kopfzeile und Tabs.

## Rollen und Bildschirme

**Pro Rolle.** `roles` entscheidet, wem eine Glass-Bildschirmseite angeboten wird. `homeFor` entscheidet, wo eine Rolle landet. Ein Bediener, dessen Startseite `line-2` ist, öffnet HotLoop auf Linie 2. Mit einem URL-Fragment in der Adresse (`#alarms`) öffnet sich die Seite dort, wo die Adresse es sagt.

**Pro Bildschirm.** Ein Bildschirm ist ein physisches Display. Öffnen Sie HotLoop unter `/?screen=<name>`, und es zeigt die Glass-Bildschirmseite, dessen `screens` diesen Namen hat, ohne Kopfzeile, ohne Tabs und mit größeren Touch-Flächen, weil niemand, der an einem Panel-PC vorbeigeht, einen Ausweg aus der Seite braucht. Ein Name, den keine Glass-Bildschirmseite hat, sagt das, statt etwas anderes zu zeigen.

**Ein Wanddisplay passt sich seinem Bildschirm an.** Auf einem so geöffneten Bildschirm teilen sich die Karten die ganze Höhe des Displays, sodass ein für einen 1920 x 1080-Fernseher gebautes Board auf einem 3840 x 2160-Gerät dasselbe Board ist, ohne Scrollen: Zeilen sind gleiche Scheiben des Bildschirms, das `h` einer Karte sagt, wie viele Scheiben sie belegt, und die Schrift in einer Maschinenkachel, einem Bit-Raster und einer Zahlenkarte wird aus der Karte bemessen, sodass eine Karte hinten im Raum genauso lesbar ist wie die daneben. Setzen Sie die Alarmkarte zuerst, und sie liegt oben. Hängen Sie `&theme=dark` an die Adresse an (`/?screen=wall-tv&theme=dark`) für ein dunkles Display mit hohem Kontrast; das Display merkt es sich, die Adresse braucht es also einmal, und `&theme=light` setzt es zurück. Auf einem Wanddisplay ist nichts ein Link oder eine Schaltfläche, daher öffnet eine Kachel dort keinen anderen Bildschirm.

**Ein Panel meldet Menschen an, nicht sich selbst.** Ist niemand angemeldet, zeigt es ein einzelnes Feld "PIN oder Badge". Ein Bediener tippt seine PIN oder scannt seinen Badge (ein Keyboard-Wedge-Leser tippt ihn in das Feld), und das Panel öffnet die Glass-Seite. Sein Name und ein Knopf **Abmelden** sitzen in der Ecke, weil der Kopfbereich, der sie zeigen würde, fehlt. Jeder Schreibzugriff, den ein Knopf auf dieser Glass-Seite macht, geht als diese Person über Safe writes, und die Audit-Spur und das Logbuch nennen sie: "olga hat 250 nach line-02/Speed geschrieben", nicht "panel-3". Nach fünfzehn Minuten, in denen niemand den Bildschirm anfasst (eine Einstellung), meldet das Panel sie ab und geht zurück zum Feld, und ein danach gesendeter Schreibzugriff wird abgelehnt. Ein Administrator gibt jeder Person einen Code unter **Einstellungen, Benutzer**. Das Ganze, was ein Badge ist, wie der Code gespeichert wird und was er nicht tut, steht in [Authentifizierung und Benutzer](/de/iot/authentication/#kiosk-bedienfelder-pin-oder-ausweis-und-automatische-abmeldung).

Auf Ihrem eigenen Computer gilt nichts davon: Sie sind mit Ihrem Passwort angemeldet, der Schreibzugriff einer Taste geht direkt durch das Gate und protokolliert Sie, und es gibt keine Abmeldung bei Inaktivität. Ein Panel, das mit einem dauerhaften Bedienerkonto angemeldet war, so wie ein Panel vor den PINs betrieben werden musste, funktioniert weiter und schreibt weiter als dieses Konto. Geben Sie einem gemeinsamen Panel kein solches Login.

Das ist der Glass-Panel-Modus: eine Glass-Seite mit gesetztem `screens`, auf einer Maschine, die diese Adresse öffnet, wobei sich die Leute davor per PIN oder Badge anmelden.

## Einen Bildschirm bauen

Wer `dashboards.write` hat (Administratoren), sieht **Bearbeiten** auf einer Glass-Bildschirmseite und **Neue Glass-Bildschirmseite** in der Leiste. Beim Bearbeiten:

- sind Karten inaktiv, sodass das Greifen einer Taste zum Verschieben sie nicht drücken kann;
- ziehen Sie eine Karte auf eine andere, um sie dorthin zu setzen, oder benutzen Sie die Pfeile in ihrer Werkzeugleiste, die das sind, was ein Telefon hat, weil ein Touchscreen kein Ziehen startet;
- ziehen Sie die Ecke zum Skalieren: Die Breite rastet auf eine Spalte von zwölf ein, die Höhe auf eine Zeile;
- das Zahnrad bearbeitet die Karte, die Kopieren-Taste dupliziert sie, das Kreuz löscht sie;
- **Einstellungen** sind der Name, wem es angeboten wird, für wen es sich zuerst öffnet, seine physischen Bildschirme und sein Platz in der Umschaltleiste.

Nichts wird gespeichert, bis **Speichern**. **Verwerfen** wirft die Änderungen weg. Ein `409` beim Speichern heißt, jemand hat zuerst gespeichert: Die Seite bietet an, dessen Version zu laden.

**Exportieren** (neben Bearbeiten) speichert die Glass-Bildschirmseite auf dem Bildschirm als Datei, und **Importieren** (in der Leiste neben Neue Glass-Bildschirmseite, für wen `dashboards.write` hat) lädt eines in diese Installation, sodass ein Bildschirm ein Datensatz des Kunden ist und zwischen Installationen wandert, ohne dass ihn jemand neu baut. Siehe [Bildschirmdateien](/de/iot/screen-file/).

## Die Karten anordnen

| Breite | Spalten | Eine Karte mit `w` nimmt |
|---|---|---|
| Über 1100 px | 12 | `w` |
| 700 bis 1100 px | 6 | die Hälfte von `w`, aufgerundet |
| 480 bis 700 px | 2 | eine, oder beide, wenn `w` über 4 liegt |
| Unter 480 px | 1 | alles |

Zeilen sind 76 px hoch mit einem Abstand von 16 px bei den breiten Layouts. Auf einem Telefon ist eine Karte so hoch wie ihr Inhalt mit einer Untergrenze aus ihren Zeilen, sodass nichts abgeschnitten wird. Die Umschaltleiste scrollt seitlich in sich selbst, und die Seite nie.

## Auf einem Telefon

Die Web-Oberfläche lässt sich auf einem Telefon installieren und öffnet sich ohne Verbindung. Es ist dieselbe Seite mit einem Manifest, Symbolen und einem Service Worker, ausgeliefert von HotLoop selbst, sodass es nichts zu bauen und nichts auf dem Server zu installieren gibt.

**Installieren.** Unter Android hat das Menü von Chrome **App installieren**. Auf einem iPhone hat das Teilen-Blatt von Safari **Zum Home-Bildschirm**. Sie öffnet sich im Vollbild, mit dem Namen des Werks, und unter Android bietet ein langer Druck auf ihr Symbol Alarme und Glass an. Ein Browser installiert eine Seite und führt einen Service Worker nur über **https** oder auf `localhost` aus. Auf der einfachen `http://`-Adresse eines Werks öffnet sich HotLoop weiterhin in einem Tab genau wie immer, kann aber nicht installiert werden und funktioniert nicht offline. Stellen Sie für Telefone ein Zertifikat davor (den Ingress oder den Reverse-Proxy, den Sie schon haben). Der Browser sagt Ihnen, warum er nicht installiert: Entwicklertools von Chrome, Application, Manifest.

**Was sie behält.** Die Seite selbst und die letzte Antwort auf die Abfragen, die sich eine Person ansieht: die Alarmliste, die Glass-Bildschirmseiten, die Messwerte und Entitätszustände, die Geräte und Tags, den Status, den Anlagenbaum und das Board. Solange die Seite offen und verbunden ist, fragt sie diese einmal pro Minute ab, damit es etwas zum Öffnen gibt, und nicht, während das Telefon in der Tasche steckt. Öffnen Sie sie ohne Verbindung, und die Seite lädt, die Alarmliste und die Glass-Bildschirmseiten zeigen, was das Telefon zuletzt gesehen hat, und eine Leiste am unteren Rand sagt es, mit der Uhrzeit:

```
Offline. This is what this phone last saw as of 10/22/2026, 05:42:23. Nothing you
do here is sent until the connection is back.
```

Wenn die Verbindung wieder da ist, innerhalb weniger Sekunden, verschwindet die Leiste, der Bildschirm aktualisiert sich aus Live-Antworten und der Live-Strom verbindet sich neu.

**Offline und nie angemeldet.** Ein Telefon, das die App hat, aber nicht angemeldet ist (es war es nie, oder es hat sich abgemeldet, was leert, was es behalten hatte), hat ohne Verbindung nichts zu zeigen, also zeigt es den Anmeldebildschirm und sagt, warum: HotLoop antwortet von hier aus nicht, und sie versucht es weiter. In dem Moment, in dem HotLoop antwortet, lädt sich die Seite von selbst in die echte Anmeldung neu. Sie zeigt nie eine App mit nichts darin.

**Was sie nie tut.** Nichts, was irgendetwas ändert, wird von einer Offline-Seite gesendet. Ein Schreibzugriff, sei es ein Wert für ein Tag, ein Skript, ein Rezept oder eine Quittierung, wird abgelehnt, bevor er die Seite verlässt, mit dem Grund:

```
You are offline, so nothing was sent. Everything here is as of 10/22/2026, 05:42:23.
Try again when the connection is back.
```

Der Service Worker beantwortet, behält und reiht keinen Schreibzugriff ein, und es gibt in ihm keine Hintergrundsynchronisierung. Ein Befehl an eine Anlage wird nur von einer Person gesendet, die eine Live-Antwort ansieht, und eine ohne Verbindung gedrückte Taste wartet nirgends darauf, später hinauszugehen. Das Quittieren aus einer Benachrichtigung ist etwas Eigenes und braucht das Netz genauso: Die ntfy-App drückt ihre eigene Taste.

**Was sie nicht behält.** Den Live-Strom, Trends und Verlauf, das Logbuch, die Einstellungen, die Benutzer, die Eskalationsrichtlinie und alles zu Benachrichtigungen. Manches ist zu groß und jedes Mal anders, um es aufzubewahren, und manches enthält Dinge (die ntfy-Themen der Personen, Konten), die nicht in den Cache eines Telefons gehören, deshalb brauchen diese Bildschirme eine Antwort von HotLoop.

**Auf dem Telefon.** Was behalten wird, lebt im Cache-Speicher des Browsers auf diesem Telefon, höchstens 200 Antworten, die ältesten zuerst verworfen. **Abmelden leert ihn**, und das tut auch eine abgelaufene oder widerrufene Sitzung (das erste `401` leert ihn). Es wird nur eine angemeldete Sitzung behalten, sodass sich ein Offline-Telefon nie auf den Daten von jemand anderem öffnet. Eine neue HotLoop-Version bekommt einen eigenen Seiten-Cache, und der alte wird gelöscht; die Seite wird immer live geholt, wenn es eine Verbindung gibt, sodass eine neue Version oder ein umbenanntes Werk beim nächsten Öffnen erscheint.

Derselbe Test nimmt den Server weg, für Seite und Worker gleichermaßen, und lädt neu: Die Seite öffnet sich, die Alarmliste und eine Glass-Bildschirmseite zeigen, was behalten wurde, ein Schreibzugriff auf ein Tag und ein Quittieren werden beide abgelehnt, der Alarm ist weiterhin unquittiert und das Schreibprotokoll leer, nachdem die Verbindung zurück ist, und das Abmelden leert, was behalten wurde. Ausgeführt auf echter Hardware (2026-11-17), einschließlich Installation auf einem echten Telefon, Safari auf einem iPhone und dem Ausfall des WLANs eines echten Werks.

## Festlegen, wer Bildschirme öffnen und ändern darf

| Recht | Betrachter | Bediener | Administrator |
|---|---|---|---|
| `dashboards.read` | ja | ja | ja |
| `dashboards.write` | nein | nein | ja |

Lesen ist das Recht jeder Rolle, gefiltert durch `roles`. Schreiben ist das des Administrators. Was eine Karte beim Drücken tun kann, sind die eigenen Rechte der drückenden Person: Ein Betrachter sieht eine Schreibtaste deaktiviert, und der Server würde sie ablehnen, wenn er daran vorbeikäme.

## Die API

| Methode | Route | Recht |
|---|---|---|
| `GET` | `/api/dashboards` | `dashboards.read` |
| `POST` | `/api/dashboards` | `dashboards.write` |
| `GET` | `/api/dashboards/{id}` | `dashboards.read` |
| `PUT` | `/api/dashboards/{id}` | `dashboards.write` |
| `DELETE` | `/api/dashboards/{id}` | `dashboards.write` |
| `GET` | `/api/dashboards/{id}/export` | `dashboards.read` |
| `POST` | `/api/dashboards/import` | `dashboards.write` |

Die Referenz mit Bodys und Fehlern steht in [der HTTP-API](/de/iot/api/#glass). Jedes Anlegen, Speichern und Löschen ist als `config`-Ereignis zum Subjekt `dashboard:<id>` aktenkundig, sodass das Logbuch sagt, wer geändert hat, was ein Panel zeigt.

Die Tabelle ist `dashboards`, hinzugefügt in Migration 0023 für PostgreSQL, TimescaleDB und SQLite. Sie fügt nur hinzu ([Migrationen fügen nur hinzu](/de/iot/migrations/)). Die Zeile der Wandtafel wird von der Anwendung angelegt, wenn sie zum ersten Mal verlangt wird, nicht von der Migration, sodass eine aus einem Backup von vor den Glass-Bildschirmseiten wiederhergestellte Datenbank sie wieder hat.

## Was nicht dabei ist

- **Pixelgenaue Layouts.** Siehe oben. Wenn die HMI einer Maschine wirklich ein Bedienelement an einer festen Stelle braucht, ist das ein für diese Maschine gebauter Bildschirm, und es ist nicht das, was dies hier ist.
- **Sichtbarkeit pro Karte.** Eine Glass-Bildschirmseite wird Rollen angeboten; eine Karte nicht. Zwei Zielgruppen mit verschiedenen Karten sind zwei Glass-Bildschirmseiten.
- **Eine Kachelkarte.** Siehe die Karte `map`.
- **Glass-Bildschirmseiten im Relay.** Es hat keine Oberfläche.

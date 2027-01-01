---
title: "Bildschirmdateien"
description: "Einen Glass-Bildschirm als Datei exportieren und importieren, mit allen Tags, Geräten und Skripten gelistet und einer Zuordnung für andere Namen."
---

Ein Bildschirm gehört einem Kunden und reist als Datei. Exportieren Sie einen Glass-Bildschirm aus einer Installation und importieren Sie ihn in eine andere. Nichts daran lebt im Code von HotLoop: nicht das Layout, nicht die Tag-Namen, nicht der Text. Dieselbe Datei funktioniert in HotLoop IoT, Edge und Gateway, denn sie führen einen gemeinsamen Satz von Glass-Bildschirmen aus ([HotLoop Glass](/de/iot/dashboards/)).

Das Relay hat keine Oberfläche und keine Bildschirme. Die Glass-Bildschirme von Flow sind Teil seiner Flows, die ihren eigenen Import und Export haben. Bei HotLoop für CODESYS sind die Bildschirme die der Edge.

## Auf dem Glass-Bildschirm exportieren, in der Leiste importieren

Auf dem Glass-Bildschirm speichert **Export** (neben Edit) `<id>.hotloop-screen.json`. **Import**, in der Leiste neben New Glass screen, liest eine Datei. Es sagt Ihnen, was die Datei braucht und was hier fehlt. Sie ordnen jedes fehlende Tag, Gerät, jede fehlende Entität, jedes Skript und Rezept einem vorhandenen zu. Danach prüft es erneut und speichert.

Der Import braucht `dashboards.write`, ist also Sache eines Administrators. Der Export braucht `dashboards.read`, und der Glass-Bildschirm muss einer sein, der Ihnen angeboten wird.

Über die API nutzen Sie [`GET /api/dashboards/{id}/export`](/de/iot/api/#get-apidashboardsidexport) und [`POST /api/dashboards/import`](/de/iot/api/#post-apidashboardsimport). Das ruft der Bildschirm auf. Ein Import speichert nie etwas, das der Aufbau desselben Glass-Bildschirms ablehnen würde.

Bildschirme, die mit HotLoop ausgeliefert werden, kommen ebenfalls als Bildschirmdateien: siehe SCREEN-TEMPLATES.md.

## Die Datei ist einfaches JSON, bis 4 MiB, mit allem, was der Bildschirm braucht

Die Datei ist UTF-8-JSON, bis 4 MiB.

```json
{
  "format": "hotloop-screen",
  "formatVersion": 1,
  "exported": { "product": "edge", "version": "4.22.1", "at": "2026-11-19T16:00:00Z" },
  "screen": {
    "id": "line-2",
    "name": "Line 2",
    "kind": "cards",
    "roles": ["operator", "admin"],
    "homeFor": ["operator"],
    "screens": ["line-2-panel"],
    "position": 1,
    "cards": [
      { "id": "temp", "type": "gauge", "title": "Zone 1", "w": 3, "h": 3, "config": { "tag": "press-01/Zone1_Temp" } }
    ]
  },
  "requires": {
    "tags": [ { "key": "press-01/Zone1_Temp", "dataType": "float", "unit": "C", "writable": false } ],
    "entities": [], "scripts": [], "recipes": [], "devices": [], "equipment": []
  }
}
```

**`format` und `formatVersion`.** `format` ist immer `hotloop-screen`, und `formatVersion` ist eine ganze Zahl ab 1. Ein HotLoop liest seine eigene Version und ältere. Eine neuere lehnt es ab und sagt, welche Version die Datei hat und welche es liest. Ein zur Datei hinzugefügtes Feld ist eine neue Version, denn ein Leser lehnt ein Feld ab, das er nicht kennt, und ein stillschweigend weggelassenes Feld ist schlimmer als eine Ablehnung. Dies ist Version 1.

**`exported`.** Es sagt, welches Produkt in welcher Version die Datei geschrieben hat, und wann. Es ist für die Person, die die Datei liest. Nichts wird daran entschieden. Die Kartentypen entscheiden, ob ein HotLoop den Bildschirm zeigen kann, und ein unbekannter Kartentyp wird mit Namen abgelehnt.

**`screen`.** Es ist der Glass-Bildschirm, wie ihn die Glass-Bildschirm-API hält, ohne die eigene Buchführung der Installation. Diese Buchführung sind `version`, `updatedBy`, `createdAt` und `updatedAt`. `description` entfällt, wenn sie leer ist.

Karten stehen in Leserichtung. Jede hat ihre Größe (`w` von 12 Spalten, `h` in Zeilen) und ihre `config`, genau wie [HotLoop Glass](/de/iot/dashboards/#die-karten) jeden Typ beschreibt.

Das Layout ist ein Fluss von Karten, nie Pixelkoordinaten. Eine Symbolkarte platziert ihre Symbole pixelgenau auf ihrer eigenen Seite, innerhalb ihrer Konfiguration. Ihre Rohre stehen in der Konfiguration daneben. Ein Rohr hält fest, was welchen Anschlusspunkt welches Symbols verbindet, in welchem Medium und mit welchem Tag es fließt. Eine Route steht nie in der Datei. Die Seite berechnet sie überall, wo der Bildschirm geöffnet wird, neu, sodass ein R&I-Schema so gezeichnet zurückkommt, wie es ging.

**Assets sind enthalten.** Ein Grundriss auf einer Kartenkarte und der Hintergrund einer Symbolkarte sind base64-PNG-Daten-URLs. Sie liegen in der `config` der Karte. Eine Datei ist der ganze Bildschirm, ihn zu senden heißt also, auch das Bild zu senden. Die Grenzen sind die des Glass-Bildschirms: 700 KB pro Bild und 2 MiB pro Bildschirm.

**Verknüpfungen zwischen Bildschirmen.** Der `screen` einer `machine`-Karte und ein Markdown-Link der Form `[text](screen:dryer-5)` nennen einen anderen Glass-Bildschirm über seine ID. Sie stehen nicht in `requires`, und ein Import prüft sie nicht. Die Bildschirme eines Werks werden in beliebiger Reihenfolge importiert. Wo der Bildschirm fehlt oder der Person nicht angeboten wird, lesen sich die Kachel und der Link als einfacher Text. Eine Bildschirmdatei behält die IDs, wie sie geschrieben sind. Importieren Sie die Bildschirme, die eine Kachel öffnet, mit denselben IDs.

**`requires`.** Es listet auf, was der Bildschirm von der Installation braucht, auf der er landet, berechnet aus den Karten:

* Jedes Tag, das der Bildschirm liest. Jedes kommt mit dem Typ und der Einheit, die es dort hatte, wo es exportiert wurde. Es sagt auch, ob ein Button oder Sollwert darauf schreibt.
* Die Entitäten, Skripte, Rezepte, Geräte und Anlagen-IDs, die die Karten nennen.

Es ist für Menschen und für Werkzeuge, die vor dem Import nachsehen wollen. Der Import berechnet es aus den Karten neu und traut diesem Block nie. Weicht der Typ eines Tags in der Datei von dem Tag ab, auf dem es landet, ist das eine Warnung.

**Das Wandboard wird nicht exportiert.** Es sind die angehefteten Anzeigen einer Installation, kein Layout. Es zu exportieren ist ein `400`, und eine Datei, deren `kind` `wall` ist, wird abgelehnt.

**Zuweisungen.** `roles`, `homeFor`, `screens` und `position` stehen in der Datei, damit ein Bildschirm so zurückkommt, wie er ging. Sie sind auch der Teil, der am stärksten an eine Installation gebunden ist. Der Name eines Panels gehört in einer Installation zu einem Glass-Bildschirm, und eine Rolle hat eine Startseite. Ein Import wendet sie an. Er sagt es (`assignment`), wenn diese Installation diesen Bildschirmnamen oder die Startseite dieser Rolle schon einem anderen Glass-Bildschirm gibt. **Skip the assignments** lässt `screens` und `homeFor` weg und behält `roles`.

## Ein Import besteht fünf Prüfungen, bevor etwas gespeichert wird

Nichts wird gespeichert, bis jede Prüfung besteht:

1. **Die Datei.** Sie ist JSON, mit dem richtigen `format` und einer Version, die dieser Build liest. Sie hat kein Feld, das dieser Build nicht kennt, und ihre Art ist `cards`.
2. **Ihre Änderungen daran.** Sie können ihr eine neue ID oder einen neuen Namen geben, die Zuweisungen überspringen und die **Zuordnung** setzen. Die Zuordnung hat diese Teile:

* `tags` ordnet einen ganzen Schlüssel einem ganzen Schlüssel zu. Der alte Schlüssel ist das Tag, wie es die Datei nennt, oder wie es sich liest, wenn das Gerät umgezogen ist.
* `devices` ordnet ID zu ID zu. Es verschiebt auch den Geräteteil jedes Tags, das die Zuordnung `tags` nicht nennt. Einen Bildschirm von einer SPS auf eine andere zu verschieben ist deshalb ein Eintrag.
* `entities`, `scripts`, `recipes` und `equipment` ordnen IDs eins zu eins zu. IDs sind Zahlen, die nur dort etwas bedeuten, wo sie erzeugt wurden.

Der Legendentext eines Trends zieht mit seinem Tag um. Ein Zuordnungseintrag, den keine Karte benutzt hat, ist eine Warnung. Eine Zuordnung, die nichts bewirkt hat, ist so ein Bildschirm, der am Ende auf das Alte zeigt.

3. **Die eigenen Regeln des Glass-Bildschirms.** Sie betreffen die ID, den Namen, die Konfiguration jeder Karte, die Größen und die Bytegrenze. Sie werden in der gespeicherten Form geprüft.
4. **Alles, was die Karten nennen, vollständig.** Jedes fehlende Tag, jede Entität, jedes Skript, Rezept, Gerät und jede Anlagen-ID wird aufgelistet, nicht nur das erste. Ein Durchlauf sagt, was zuzuordnen ist. Ein Button oder Sollwert auf einem Tag, das nicht beschreibbar ist, ist `writable`. Ein Button-Wert oder eine Sollwertgrenze außerhalb des Bereichs des Tags ist `screen`. Eine Rolle, die es nicht gibt, ist ebenfalls `screen`.
5. **Die ID und die Zuweisungen.** Eine ID, die vergeben ist, ist `exists`, es sei denn, Sie haben darum gebeten, sie zu **ersetzen**. Ersetzen speichert über diesen Glass-Bildschirm in der Version, die er jetzt hat. Ein Speichern, das während Ihres Hinsehens gemacht wurde, ergibt deshalb ein `409` und keinen Überschreibvorgang.

Ein Probelauf tut all das und speichert nichts. Der Import wird als `config`-Ereignis am Glass-Bildschirm protokolliert. Das Ereignis sagt, wer importiert hat, aus welchem Produkt in welcher Version und wie viele Karten.

## Einen Bildschirm in vier Schritten von einer Installation auf eine andere verschieben

1. Auf der ersten Installation exportieren.
2. Stellen Sie auf der zweiten sicher, dass die Geräte und Tags existieren, die der Bildschirm liest. Sie tragen Adressen, die zum Werk gehören, also trägt eine Bildschirmdatei sie nicht.
3. Importieren. Unterscheiden sich die Tag-Namen, ordnen Sie sie im Dialog zu, oder ordnen Sie das Gerät zu, wenn nur das abweicht.
4. Der Bildschirm öffnet sich auf der zweiten Installation so, wie er auf der ersten war.

## Ein Perspective-Projekt kommt als Panels herein

Ein ganzes Ignition-Perspective-Projekt kommt als Panels herein, viele Bildschirme auf einmal. Es nutzt [seinen eigenen Import](/de/iot/perspective-import/) und keine Bildschirmdatei. Ein Panel exportiert und importiert sich wie jede andere Karte als Bildschirmdatei.

## Eine CODESYS-Visualisierung kommt auf dieselbe Weise herein

Derselbe Import liest eine CODESYS-Visualisierung, den nativen Export der IDE, und macht daraus den Bildschirm. Er sagt, was er weggelassen hat: [CODESYS-Bildschirmimport](/de/iot/codesys-screen-import/).

## Version 1 lässt Geräte, Tags, das Wandboard und Signaturen weg

Version 1 lässt die Geräte und Tags weg, die ein Bildschirm liest. Ihre Adressen gehören dem Werk und nicht dem Bildschirm. Sie lässt auch das Wandboard weg, mehrere Bildschirme in einer Datei und eine Signatur an der Datei. Eine Datei ist einfaches JSON, lesen Sie also eine, die Ihnen geschickt wurde, bevor Sie sie importieren.

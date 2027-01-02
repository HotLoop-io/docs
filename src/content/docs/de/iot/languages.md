---
title: "Sprachen der Weboberfläche"
description: "Weboberfläche auf Englisch und dreizehn weiteren Sprachen, Arabisch von rechts nach links gesetzt, wählbar oben in der Leiste oder auf der Anmeldekarte."
---

Ein Bediener, der den Bildschirm in seiner eigenen Sprache liest, macht am Pult weniger Fehler. Die Weboberfläche von HotLoop IoT, Edge und Gateway gibt es auf Englisch und in 13 weiteren Sprachen. HotLoop für CODESYS führt die Edge-Oberfläche aus, also gilt das auch dort. Die Sprachen sind:

* Spanisch (es), Französisch (fr), Italienisch (it) und Deutsch (de).
* Norwegisch Bokmål (nb), Bulgarisch (bg), Griechisch (el) und Koreanisch (ko).
* Japanisch (ja), Vietnamesisch (vi), Hindi (hi) und vereinfachtes Chinesisch (zh-Hans).
* Arabisch (ar), von rechts nach links gesetzt.

Wählen Sie eine im Sprachfeld in der oberen Leiste oder auf der Anmeldekarte. Die Wahl wird in diesem Browser gespeichert. Ohne Wahl nimmt die Seite die erste Sprache des Browsers, die HotLoop hat, und Englisch, wenn keine passt. Eine Sprache erscheint in der Auswahl nur, wenn ihre Datei vollständig ist.

Die Sprache bestimmt mehr als die Wörter:

* Jedes Wort auf jedem Bildschirm.
* Die Reihenfolge und die Zeichen von Zahlen, etwa ein Dezimalkomma im Deutschen, Französischen und Spanischen.
* Datum und Uhrzeit, im 24-Stunden-Format.
* Pluralformen. Arabisch hat sechs.
* Die Richtung der Seite.

Produkt- und Protokollnamen (HotLoop, Modbus, OPC UA, MQTT, Sparkplug, CODESYS, UniFi) bleiben, wie sie geschrieben sind. Werte aus dem Werk werden so angezeigt, wie sie sind. Das betrifft Tag-Namen, Gerätenamen, von jemandem getippte Alarmmeldungen und Fehlertext, den der Server zurückschickt.

## Jeder Bildschirm ist in jeder Sprache der Auswahl vollständig

* Jeder Bildschirm wird aus einer Meldung pro Satz gezeichnet. Eine Sprache ist nie eine halbe Seite eigener Wörter und eine halbe Seite Englisch. Sie erscheint in der Auswahl nur, wenn jeder Bildschirm vollständig ist.
* Plurale folgen den Unicode-CLDR-Regeln der jeweiligen Sprache. „1 Gerät“, „2 Geräte“ und die sechs Formen des Arabischen lesen sich alle so, wie es ein Muttersprachler erwartet.
* Zahlen und Datumsangaben stammen aus der eigenen Formatierung des Browsers für die gewählte Sprache. Ein deutscher Leser sieht 1.234,5 und ein US-Leser 1,234.5.
* Die Umschaltung der Sprache zeichnet jeden Bildschirm auf einmal neu, ohne Neuladen, während Englisch mit der Seite geladen wird. Jede andere Sprache wird erst geholt, wenn jemand sie wählt. Ein Werk, das in einer Sprache läuft, lädt nie die anderen zwölf herunter.
* Das Layout dreht sich für Arabisch von selbst. Ränder, Ausrichtung und Abstände kippen alle mit der Sprache.

Ein Browsertest in der vollständigen Suite belegt es auf der echten Seite. Er öffnet HotLoop in jeder Sprache in Desktop- und Telefonbreite und durchläuft jeden Bildschirm. Er prüft dies:

* Die Richtung stimmt.
* Nichts scrollt seitwärts.
* Keine Meldung erscheint als Platzhalter.
* Zahlen lesen sich nach der Art der Sprache.
* Die Wahl übersteht ein Neuladen.

## Serverbasierter Text, Dokumente und Chart-Werte bleiben in ihren eigenen Worten

* Text, den der Server sendet: Fehlermeldungen der API, Benachrichtigungs- und Alarmmeldungen sowie die CLI. Die Oberfläche zeigt sie, wie sie ankommen.
* Die Dokumentation, die Namen des OPC-UA-Servers, der MQTT-Broker und die Werte des Helm-Charts.

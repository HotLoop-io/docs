---
title: "Roadmap von Transmitter"
description: "Was HotLoop Transmitter heute bietet, Version für Version, vom ersten Publisher-Block bis zu den Delta-Frames."
---

Was HotLoop Transmitter heute bietet, Version für Version.

## Ausgeliefert in 1.3.0

* Zeitstempel auf die Millisekunde genau, aus der hochauflösenden Zeit der Uhr. `bHighResTimestamp` schaltet auf ganze Sekunden zurück.
* WSTRING-Felder, als UTF-8 in Variant und RawData gesendet (`AddWString`).
* Ein Status je Feld, damit ein ungültiger Wert als Bad gesendet wird (`SetStatus`).
* Mehrere DataSetMessages in einer NetworkMessage, mit dem Sizes-Array, sodass ein Datagramm mehr als einen Writer tragen kann (`AddDataSet`).
* Data Delta Frames und KeepAlive-Nachrichten, um die Bytes eines weitgehend gleichbleibenden Datensatzes zu senken. Eingeschaltet mit der Einstellung `bDeltaFrames`.

## Ausgeliefert in 1.2.0

* HotLoop Alarms (`alarms/`), eine Bibliothek, die die aktiven, wartenden und quittierten Alarme des CODESYS-Alarmmanagers in einfache Variablen liest und die Quittierung ausführt, die HotLoop zurückschreibt. Sie lief auf der echten Runtime 4.22.0.0, und die Alarmliste von HotLoop hat sie gelesen.

## Ausgeliefert in 1.1.0

* Zeitstempel in DataSetMessage und NetworkMessage aus der Echtzeituhr der SPS, standardmäßig an; `bTimestamp` schaltet sie ab.
* Die Bibliothek als CODESYS-`.package`, installiert über den CODESYS Installer.

## Ausgeliefert in 1.0.0

* Ein Publisher-Baustein, `FB_HLTX_Publisher`: eine NetworkMessage pro Veröffentlichungsintervall, eine DataSetMessage, ein Data Key Frame, UADP über UDP, aus Structured Text über SysSocket.
* Die Feldkodierungen Variant und RawData.
* Felder vom Typ BOOL, SINT, USINT, INT, UINT, DINT, UDINT, LINT, ULINT, REAL, LREAL, STRING und TIME sowie Arrays von allen außer STRING, in beiden Kodierungen.
* Unicast- und Multicast-Ziele, Publisher-ID, Writer-Group-ID, DataSetWriter-ID, Veröffentlichungsintervall, Gruppenversion und Konfigurationsversion, alle als Eingänge des Bausteins einstellbar.
* Ein nicht blockierendes Senden, begrenzte Kosten pro Aufruf, Zähler für gesendet, abgelehnt und übersprungen und ein Fehlerzustand, der die Anwendung nie ausfallen lässt.

## Als Nächstes

- **Die ARM64-CODESYS-Runtime.** Transmitter läuft als App auf einer CODESYS-Control-for-Linux-ARM64-Runtime, aus der IDE auf ein arm64-Gerät geladen.
- **Mehr CODESYS-Runtimes und CPUs.** Der Publisher läuft auf mehr CODESYS-Runtimes und Prozessorfamilien, neben der Control-for-Linux-SL-4.22.0.0-Runtime, auf der er heute läuft.
- **Big-Endian-CPUs.** Transmitter veröffentlicht korrekte Werte von Big-Endian-Prozessoren.
- **Multicast über ein Anlagennetz.** Der Publisher sendet an eine Multicast-Gruppe, die Empfänger auf anderen Hosts und anderen Segmenten lesen.
- **Der eigene Knoten eines Kunden.** Transmitter läuft auf dem SPS-Knoten eines Kunden und veröffentlicht die Werte dieser Anlage an HotLoop.

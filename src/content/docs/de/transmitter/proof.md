---
title: "Nachweis: vier Leser stimmen überein"
description: "Wie die Bibliothek gebaut, ausgeführt und von vier unabhängigen Lesern zurückgelesen wurde, und die eine Stelle, an der zwei von ihnen abweichen."
---

Diese Seite beschreibt den Lauf der 1.0.0. Der Lauf der 1.1.0, mit Zeitstempeln und dem `.package`, steht in den [Versionshinweisen zu 1.1.0](/de/releases/transmitter-1-1-0/). Seitdem lief die Bibliothek auch auf Bare Metal (2026-11-17).

## Sie baut sauber: 0 Fehler, 0 Warnungen

* Bibliothek: lässt sich im ScriptEngine von CODESYS 3.5.22.30 (SP22 Patch 3) mit 0 Fehlern und 0 Warnungen kompilieren.
* Die Beispielapplikation baut gegen die installierte Bibliothek mit 0 Fehlern und 0 Warnungen und steht zum Download bereit. Ihr Ziel ist das Gerät CODESYS Control for Linux SL (4102, 0000 0005, 4.20.0.0).

## Sie lädt und läuft auf CODESYS Control for Linux SL 4.22.0.0

CODESYS Control for Linux SL 4.22.0.0 lädt die Applikation als Bootprojekt. Es meldet `Application started` und `CODESYS Control ready`. Es läuft im Demomodus, weil keine Runtime-Lizenz vorhanden ist.

## Vier unabhängige Leser lesen jeden Wert direkt von der Leitung

Die Beispielapplikation hat zwei Publisher. Writer Group 1 und Dataset Writer 1 nutzen die Variant-Kodierung (1142 Byte). Writer Group 2 und Dataset Writer 2 nutzen die RawData-Kodierung (1144 Byte). Jeweils siebzehn Felder: eines von jedem Typ, den die Bibliothek unterstützt, ein REAL-Array mit 250 Elementen, ein INT-Array mit 4 Elementen und zwei Zähler.

Vier unabhängige Leser haben es gelesen.

| Leser | Was es ist | Variant | RawData |
|---|---|---|---|
| Ein Decoder, aus der Spezifikation geschrieben | allein aus OPC 10000-14 und 10000-6 geschrieben, der dieselben Variablen auch vom OPC-UA-Server der Runtime liest und vergleicht | jedes Feld gleich dem der SPS, keine Lücke in den Sequenznummern von NetworkMessage und DataSetMessage über den Mitschnitt | dasselbe |
| Ein unabhängiger OPC-UA-PubSub-Stack | ein Subscriber mit DataSet-Metadaten der 17 Felder | alle 15 geprüften Werte gleich, einschließlich String, beider Arrays und TIME | die 11 numerischen Skalare gleich. Dieser Stack liest weder RawData-Strings beliebiger Länge noch RawData-Arrays |
| Der UADP-Subscriber von HotLoop core | der Treiber in HotLoop core 4.19.4 und jedem späteren Release, gegen eine laufende Runtime ausgeführt, mit dem RawData-Layout in seinen DataSet-Typen | 21 Werte als gleich geprüft, einschließlich String, TIME und der Elemente 0, 1, 124 und 249 des 250-elementigen REAL-Arrays sowie aller vier des INT-Arrays, und beide Zähler laufen zwischen zwei Lesungen im Abstand von 3 Sekunden weiter | dieselben 21 Werte und dieselben zwei Zähler. 62 Key Frames empfangen, keiner abgelehnt |
| Ein zweiter Decoder | der UADP-Decoder in unserem eigenen Empfängercode, auf 222 mitgeschnittenen Datagrammen mit dem Layout der 17 Felder ausgeführt | alle 111 Nachrichten dekodiert, jeder geprüfte Wert korrekt | alle 111 Nachrichten dekodiert, jeder geprüfte Wert korrekt, die Arrays mit ihrer Int32-Länge und dem Padding |

## RawData-Arrays und Strings folgen dem Text der Spezifikation

Diese Bibliothek schreibt vor jedem RawData-Array eine Elementanzahl als Int32. Einen String schreibt sie als Int32-Länge, seine Bytes und danach Nullen als Auffüllung bis MaxStringLength. Das entspricht dem Referenz-Stack der OPC Foundation. Sie folgt dem Spezifikationstext: OPC 10000-14 7.2.4.5.11 („wird wie ein Structure-Datentyp behandelt“, Auffüllung „bis zur maximalen Größe, die durch ArrayDimensions oder MaxStringLength angegeben ist“) mit OPC 10000-6 5.2.5 („eindimensionale Arrays werden als Folge von Elementen codiert, der die Anzahl der Elemente als Int32-Wert vorangeht“).

Der Subscriber des HotLoop-Kerns und der zweite Decoder lesen die RawData-Arrays auf diese Weise, mit Länge und Auffüllung. Beide dekodieren das RawData dieser Bibliothek.

Ein Unterschied zum Referenz-Stack: Dieser wirft eine Ausnahme, wenn ein String länger als MaxStringLength ist. Diese Bibliothek kürzt den String an einer Zeichengrenze, denn eine SPS-Task hat keinen Ort, an den sie die Ausnahme werfen könnte.

## Was Sie auf Ihrer eigenen Steuerung prüfen

* Der Lauf fand auf CODESYS Control for Linux SL 4.22.0.0 unter x86-64 statt. Die Bibliothek ist Structured Text, und die Behandlung der Byte-Reihenfolge für ein Big-Endian-Target ist geschrieben. Prüfen Sie sie auf Ihrer eigenen Steuerung.
* Multicast: Der Baustein setzt TTL, Loopback und Sendeschnittstelle für eine Multicast-Gruppe. Prüfen Sie die Gruppe in Ihrem eigenen Netz.
* Der Baustein zählt Sendefehler und wartet länger, bevor er es erneut versucht, wenn das Netz ausfällt oder eine Adresse fehlt. Das Programm läuft weiter.
* Im Demomodus hält die Runtime am Ende ihres Zwei-Stunden-Fensters an, wie CODESYS es angibt.

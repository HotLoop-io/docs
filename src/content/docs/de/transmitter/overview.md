---
title: "HotLoop Transmitter: Überblick"
description: "Bringen Sie SPS-Werte als OPC UA PubSub (UADP) ins Netz, mit einer einzigen CODESYS-Bibliothek in Structured Text. Ohne weitere Bibliothek, ohne Konfigurator."
---

HotLoop Transmitter bringt SPS-Werte als OPC UA PubSub nach Teil 14 ins Netz. Es ist eine Bibliothek, die Sie in das CODESYS-Projekt legen. Es ist ein Messumformer im Sinne der Messschleife: Er legt den Prozesswert auf die Leitung, damit ihn alles lesen kann.

Sie ist in Structured Text über UDP von `SysSocket` geschrieben. Sie braucht keine weitere Bibliothek, keine zusätzliche Lizenz und keinen Konfigurator. Sie fügen die Bibliothek hinzu und rufen einen Funktionsbaustein einmal pro Zyklus auf. Danach geht in jedem Publishing-Intervall eine UADP-NetworkMessage an eine Unicast-Adresse oder eine Multicast-Gruppe hinaus.

Wenige Zeilen Structured Text genügen, damit eine CODESYS-SPS jeden OPC-UA-PubSub-Subscriber versorgt, HotLoop eingeschlossen. Jede Nachricht trägt einen Zeitstempel aus der Uhr der SPS, und `bTimestamp` schaltet ihn ab.

## Sie läuft im eigenen Zyklus Ihrer SPS, in Structured Text

Die Bibliothek läuft im eigenen Zyklus der SPS, in der IEC-61131-3-Runtime, und das Projekt referenziert sie. Eine CODESYS-Runtime führt Structured Text aus, darum ist die Bibliothek darin geschrieben. Die Tests und Werkzeuge drumherum (das Capture-Tool, der Verifier) sind in Go geschrieben.

## Veröffentlichen Sie Ihre ersten Werte in zwei Schritten

1. Installieren Sie `HotLoopTransmitter-1.3.0.library` über Tools, Library Repository, Install, oder installieren Sie `HotLoopTransmitter-1.3.0.package` mit dem CODESYS Installer. Fügen Sie sie danach dem Library Manager des Projekts hinzu. Die [Installationsseite](/de/transmitter/install/) hat die Downloads und die Einzelheiten.
2. Deklarieren Sie einen Publisher, fügen Sie die zu veröffentlichenden Variablen einmal beim Start hinzu und rufen Sie ihn in jedem Zyklus auf:

```iecst
PROGRAM PLC_PRG
VAR
    pub : HLTX.FB_HLTX_Publisher;
    bInit : BOOL;
END_VAR

IF NOT bInit THEN
    bInit := TRUE;
    pub.sDestination := '239.0.0.22';        // a unicast host or a multicast group
    pub.uiPort := 4840;
    pub.uiPublisherId := 1;
    pub.uiWriterGroupId := 1;
    pub.uiDataSetWriterId := 1;
    pub.tPublishingInterval := T#100MS;
    pub.AddReal(ADR(GVL.rTemperature));
    pub.AddBool(ADR(GVL.bRunning));
    pub.AddArray(ADR(GVL.aValues), HLTX.E_HLTX_Type.REAL_T, 250);
END_IF
pub.bEnable := TRUE;
pub();
```

Die [API-Seite](/de/transmitter/api/) listet jeden Eingang, Ausgang und jede Methode auf. Die [Seite zum Übertragungsformat](/de/transmitter/wire-format/) zeigt das Paket Byte für Byte, mit den Abschnitten der Spezifikation, die jedes Byte festlegen.

## Ihr Zyklus behält seine Zeit

* Es blockiert nie. Der Socket ist nicht blockierend, und die Nachricht wird in einem festen Puffer aufgebaut.
* Ein Aufruf kostet den Aufbau einer Nachricht, und zwar nur in Zyklen, die senden. Bei einer 20-ms-Task mit zwei Publishern und aktiven Zeitstempeln kommen im Mittel etwa 9,6 us pro Zyklus hinzu. Sendende Zyklen brauchen 10 bis 100 us mehr, und der längste Zyklus im Lauf dauerte 81 us. Ein ausgelasteter Host hat ein einzelnes Senden auf Millisekunden gedehnt. Die [Zeitseite](/de/transmitter/timing/) hat die gemessenen Zahlen und ihre Grenzen.
* Ein Socket-Fehler, eine falsche Adresse oder eine zu große Feldliste versetzt die Applikation nie in einen Fehlerzustand. Der Baustein meldet einen `eState` und einen `eError`, zählt den Fehler, und das Programm läuft weiter.
* Jede Nachricht passt in ein Paket, höchstens 1472 Byte, also wird nichts fragmentiert. Eine Feldliste, die nicht hineinpasst, versetzt den Baustein in `ConfigError`, und es wird nichts gesendet.

## Nachweis: Sie lief auf CODESYS Control für Linux und auf Bare Metal

Sie lief auf CODESYS Control for Linux SL 4.22.0.0 und auf Bare Metal (2026-11-17). Die [Zeitseite](/de/transmitter/timing/) und die [Nachweisseite](/de/transmitter/proof/) zeigen, was ausgeführt und was zurückgelesen wurde.

Im Einsatz in einem Werk? [HotLoop im Unternehmen nutzen](/de/business/) behandelt die Lizenzierung und wie Sie uns erreichen.

## Lizenz

Das HotLoop Source License Agreement 1.0, wie bei jedem HotLoop-Produkt. Unter dem HotLoop Source License Agreement 1.0 ist es kostenlos nutzbar und der Quellcode ist verfügbar. Jede Version wird vier Jahre nach ihrer Veröffentlichung zu AGPL-3.0 oder später. Abschnitt 5 erlaubt es Ihnen, die Bibliothek in Ihre eigenen SPS-Projekte einzubauen und das kompilierte Ergebnis auszuliefern oder zu verkaufen, nie die Bibliothek selbst. Die [Lizenzseite](https://hotloop.io/license/) hat den Text.

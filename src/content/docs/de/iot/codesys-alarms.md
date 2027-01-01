---
title: "Alarme einer CODESYS-SPS"
description: "Sehen Sie die eigenen Alarme einer CODESYS-SPS in der Alarmliste von HotLoop. Quittieren Sie einen in HotLoop, und der Alarmmanager der SPS bekommt es."
---

:::note[Enthält auch, was noch kommt]
Diese Seite beschreibt auch einiges, das neuer ist als HotLoop core 4.33.1, die aktuelle Version. Manches davon steckt vielleicht noch nicht in Ihrer Installation. Die [Versionshinweise](/de/releases/) zeigen, was sich bewegt hat.
:::

Ihre CODESYS-SPS weiß bereits, welche Alarme aktiv sind und welche auf eine Quittierung warten. HotLoop legt sie neben jedem anderen Alarm in seine Alarmliste, sodass Ihre Bediener mit einer einzigen Liste arbeiten. Eine Quittierung in HotLoop geht zurück an den Alarm-Manager der SPS. Ein CODESYS-Gerät liest die Alarme seiner SPS ab dem Moment der Verbindung, Sie müssen also nichts einschalten. Eine SPS ohne Alarme bleibt unberührt.

Ein CODESYS-Projekt kann eine Alarmkonfiguration führen: Gruppen, Klassen und Alarme, die eine Variable beobachten. Der Alarm-Manager hält aktive Alarme, Alarme, die auf eine Quittierung warten, und Alarme, die quittiert wurden, solange die Bedingung besteht.

## Ein Block im Projekt, und die Alarme der SPS erreichen HotLoop

Das Projekt braucht die Bibliothek HotLoop Alarms (`hotloop-transmitter/alarms`, im CODESYS-Bibliotheksverwalter installiert). Es braucht außerdem einen Baustein daraus:

```iecst
// a global variable list, with the symbol attributes already in the library's block
VAR_GLOBAL
    {attribute 'symbol' := 'readwrite'}
    Alarms : HLAL.FB_HLAL_Alarms;
END_VAR

// PLC_PRG, once per cycle
GVL_HLAL.Alarms(bEnable := TRUE);
```

Nehmen Sie die globale Variablenliste in die Symbolkonfiguration auf, wie jede Variable, die HotLoop liest. Der Block ist ein Client des Alarm-Managers und liest dessen eigene Schnittstellen. Es entsteht kein generierter Code, und eine OPC-UA-Alarm-Connector-Bibliothek ist nicht nötig. Er kopiert die aktiven Alarme in eine Tabelle aus einfachen Variablen (`aAlarms`, 64 Zeilen). Der OPC-UA-Server der Runtime exportiert diese Tabelle wie jede andere.

HotLoop findet den Block an dem, was er enthält: eine Variable `aAlarms` und eine Variable `udiAckRequest` in einem Objekt. Es sucht unter den globalen Variablenlisten und Programmen der Anwendung. In einem großen Projekt können Sie den Block in einer Geräteoption benennen, damit die Suche entfällt:

```json
{ "alarmSymbol": "GVL_HLAL.Alarms" }
```

## HotLoop legt zu jedem Alarm einen eigenen an und schickt Ihre Quittierung zurück

Einmal pro Sekunde fragt der Alarm-Sync jedes CODESYS-Gerät nach seiner Tabelle. Der Treiber liest sie nur, wenn die SPS eine Änderung meldet (`udiChanges`). Eine ruhige SPS kostet also zwei Variablen. HotLoop legt beim ersten Auftreten jedes Alarms einen eigenen an. Er hat die Bedingung `plc`, steht in der Liste mit den anderen und wird wie jeder zurückgestellt und gemeldet. Sein Name kommt aus der Meldung des Alarm-Managers. Gibt das Projekt keine an, kommt er aus der Gruppe und der Alarmnummer.

| Der Alarmmanager der SPS meldet | HotLoop zeigt |
|---|---|
| Aktiv (2) | aktiv, nicht quittiert |
| Aktiv und quittiert (4) | aktiv, quittiert |
| Wartet auf Bestätigung (3) oder inaktiv und nicht quittiert (5) | wieder normal, wartet auf Quittierung, ob während der Aktivität quittiert oder nicht |
| nicht in der Tabelle | normal |

Eine Quittierung in HotLoop wird in die Befehlsvariablen des Blocks geschrieben. Sie kann aus der Alarmliste, von einer Benachrichtigungstaste oder vom MCP-Tool kommen. Der Block führt sie über den Alarm-Manager aus. Er ruft `SetAcknowledge` für den Alarm auf, gefunden über seine interne Nummer. Eine Bestätigung oder Quittierung in der SPS kommt als der Zustand oben an. Eine WebVisu-Alarmtabelle ist ein Ort, an dem das passiert. HotLoop verzeichnet sie als von `plc` quittiert.

Die Quittierung ist die des Bedieners und läuft daher nicht über Safe writes. Sie braucht das Recht, Alarme zu quittieren, und die Befehlsvariablen des Blocks, in der Symbolkonfiguration lesend und schreibend exportiert. Sonst lehnt die Runtime den Schreibzugriff ab, und HotLoop protokolliert den Grund.

Die Alarmklasse entscheidet, welche Zustände es gibt. Eine Klasse, die nichts quittiert, setzt einen Alarm in dem Moment auf normal zurück, in dem seine Bedingung endet. Das ist der Standard einer von Hand angelegten Klasse, die SPS hat also nichts zu quittieren. Eine Klasse mit Quittiermethode (`ACK_REP_ACK`) liefert die Zustände oben.

## Zeitstempel in jeder Einheit kommen als richtige Zeit an

Der Alarm-Manager stempelt mit einem CODESYS-TIMESTAMP, und seine Hilfe nennt keine Einheit. Es ist dieselbe Art Zahl wie die Systemzeit. Eine 4.22-Runtime stempelt in Schritten von 100 Nanosekunden seit 1601, wie es eine Windows-Dateizeit tut. HotLoop liest die Einheit aus der Größe der Zahl. Sekunden, Millisekunden, Mikrosekunden und Nanosekunden seit 1970 werden also ebenfalls gelesen.

## Wogegen es gelaufen ist

Eine echte CODESYS-Control-for-Linux-SL-4.22.0.0-Runtime ließ zwei digitale Alarme in einer Klasse mit der Methode `ACK_REP_ACK` laufen. Die HotLoop-Alarms-Bibliothek war so installiert, wie ein Kunde sie hat. Der erste Alarm durchlief den ganzen Weg. HotLoop löste ihn aus, als seine Variable auslöste, und eine Quittierung in HotLoop las sich in der Tabelle der SPS als aktiv und quittiert. Nach dem Zurücksetzen zeigte HotLoop ihn als wartend auf seine Bestätigung. Eine Bestätigung in HotLoop leerte die Tabelle der SPS, während HotLoop normal zeigte. Der zweite Alarm lief in der anderen Reihenfolge.

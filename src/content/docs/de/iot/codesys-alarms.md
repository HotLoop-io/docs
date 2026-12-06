---
title: "Alarme einer CODESYS-SPS"
description: "Sehen Sie die eigenen Alarme einer CODESYS-SPS in der Alarmliste von HotLoop. Quittieren Sie einen in HotLoop, und der Alarmmanager der SPS bekommt es."
---

Ein CODESYS-Projekt kann eine Alarmkonfiguration enthalten: Alarmgruppen und Alarmklassen sowie Alarme, die eine Variable überwachen. Der Alarmmanager der SPS hält die aktiven Alarme. Er hält die auf Quittierung wartenden. Er hält die, die quittiert wurden, solange die Bedingung noch besteht. HotLoop zeigt sie in seiner Alarmliste. Eine in HotLoop vorgenommene Quittierung geht zurück an den Alarmmanager der SPS. Nichts muss eingeschaltet werden. Ein CODESYS-Gerät liest die Alarme seiner SPS ab dem Moment der Verbindung. Eine SPS ohne Alarme bleibt unberührt.

## Was die SPS braucht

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

Fügen Sie die globale Variablenliste der Symbolkonfiguration hinzu, wie jede Variable, die HotLoop liest. Der Baustein ist ein Client des Alarmmanagers. Er liest dessen eigene Schnittstellen, es ist also kein generierter Code im Spiel. Eine OPC-UA-Alarmconnector-Bibliothek ist nicht nötig. Er kopiert die aktiven Alarme des Alarmmanagers in eine Tabelle aus einfachen Variablen (`aAlarms`, 64 Zeilen). Der OPC-UA-Server der Runtime exportiert diese Tabelle wie jede andere.

HotLoop findet den Baustein an dem, was er enthält: eine Variable `aAlarms` und eine Variable `udiAckRequest` im selben Objekt. Es sucht unter den globalen Variablenlisten und Programmen der Anwendung. Eine Geräteoption benennt ihn, wenn ein Projekt so groß ist, dass die Suche nicht laufen sollte:

```json
{ "alarmSymbol": "GVL_HLAL.Alarms" }
```

## Was HotLoop damit macht

Einmal pro Sekunde fragt die Alarmsynchronisation jedes CODESYS-Gerät nach seiner Tabelle. Der Treiber liest die Tabelle nur, wenn die SPS meldet, dass sie sich geändert hat (`udiChanges`). Eine ruhige SPS kostet also zwei Variablen. Für jeden Alarm legt HotLoop beim ersten Mal einen eigenen Alarm an. Er hat die Bedingung `plc`, steht mit den anderen in der Liste und ist zurückstellbar und meldbar wie jeder. Er wird nach der Meldung des Alarmmanagers benannt. Liefert das Projekt keine, wird er nach Gruppe und Alarmnummer benannt.

| Der Alarmmanager der SPS meldet | HotLoop zeigt |
|---|---|
| Aktiv (2) | aktiv, nicht quittiert |
| Aktiv und quittiert (4) | aktiv, quittiert |
| Wartet auf Bestätigung (3) oder inaktiv und nicht quittiert (5) | wieder normal, wartet auf Quittierung, ob während der Aktivität quittiert oder nicht |
| nicht in der Tabelle | normal |

Eine in HotLoop vorgenommene Quittierung wird in die Befehlsvariablen des Bausteins geschrieben. Das gilt für die Alarmliste, eine Benachrichtigungsschaltfläche und das MCP-Werkzeug. Der Baustein führt sie über den Alarmmanager aus: `SetAcknowledge` auf den Alarm, gefunden über seine interne Nummer. Eine Quittierung oder Bestätigung in der SPS (eine WebVisu-Alarmtabelle) kommt in der Gegenrichtung. Sie kommt als der oben genannte Zustand, und HotLoop verzeichnet sie als quittiert von `plc`.

Die Quittierung ist Sache des Bedieners und läuft deshalb nicht über Safe writes. Sie braucht das Recht, Alarme zu quittieren. Sie braucht außerdem die Befehlsvariablen des Bausteins, lesend und schreibend in der Symbolkonfiguration exportiert. Sonst verweigert die Runtime das Schreiben, und HotLoop protokolliert den Grund.

Die Alarmklasse bestimmt, welche Zustände es gibt. Eine Klasse, die nichts quittiert, setzt einen Alarm in dem Moment auf normal zurück, in dem seine Bedingung wegfällt. Das ist der Standard einer von Hand angelegten Klasse. In der SPS gibt es nichts zu quittieren. Eine Klasse mit Quittiermethode (`ACK_REP_ACK` im Test) liefert die oben genannten Zustände.

## Zeiten

Der Alarmmanager stempelt mit einem CODESYS-TIMESTAMP. Laut seiner Hilfe ist das dieselbe Art Zahl wie die Systemzeit, und eine Einheit gibt sie nicht an. Eine 4.22-Runtime stempelt in 100-Nanosekunden-Schritten seit 1601, wie eine Windows-Dateizeit. HotLoop liest die Einheit an der Größe der Zahl. So werden auch Sekunden, Millisekunden, Mikrosekunden und Nanosekunden seit 1970 gelesen.

## Wogegen es gelaufen ist

Eine echte Runtime CODESYS Control for Linux SL 4.22.0.0 mit einer Alarmkonfiguration aus zwei digitalen Alarmen. Sie hat eine Alarmklasse mit der Methode `ACK_REP_ACK`. Die Bibliothek HotLoop Alarms ist installiert wie bei einem Kunden. Der erste Alarm durchlief den ganzen Weg. HotLoop löste ihn aus, als seine Variable auslöste. Eine Quittierung in HotLoop wurde in der Tabelle der SPS als aktiv und quittiert zurückgelesen. Nach dem Zurücksetzen zeigte HotLoop ihn als wartend auf seine Bestätigung. Eine Bestätigung in HotLoop leerte die Tabelle der SPS, und HotLoop zeigte normal. Der zweite Alarm lief in der anderen Reihenfolge.

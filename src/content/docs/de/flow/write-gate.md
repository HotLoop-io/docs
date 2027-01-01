---
title: "Jeder Modbus-Schreibzugriff ist protokolliert"
description: "Jeder Modbus-Schreibvorgang eines Flows läuft durch das Write Gate: Hauptschalter, Schreibflag, Bereichsprüfung und Audit-Zeile vor dem Senden."
---

Jeder Modbus-Schreibvorgang eines Flows läuft durch das Write Gate, das HotLoop Gateway nutzt. Kein Wert erreicht Ihre Anlage ohne Protokoll. Das Gate prüft den Hauptschalter, dann das Schreibflag und den Bereich des Ziels. Es schreibt eine Audit-Zeile vor dem Senden des Werts, schließt sie danach ab und hält eine Ablehnung als Ablehnung fest. Eine Schreibanfrage ist eine Audit-Zeile, egal wie viele Register sie trägt. Die Zeile nennt Gerät und Unit, das Ziel (etwa `holding:100:float32`) und den Wert oder die Liste. Sie nennt auch den Flow und den Knoten, die ihn angefordert haben.

Ein Ziel wird beim ersten Schreiben eines Flows scharf geschaltet, sodass jeder Flow, der vorher geschrieben hat, weiter schreibt. Die Zustandsdatenbank enthält zwei Tabellen: `write_tag`, die Schalter und Grenzen jedes Ziels enthält, und `write_audit`. Setzen Sie in `write_tag` den Wert `writable` auf 0, um ein Ziel abzuschalten. Setzen Sie `has_range`, `min_value` und `max_value`, um eine Zahl außerhalb der Grenzen abzulehnen. Der Hauptschalter ist `writes.enabled`, standardmäßig an. Write through HotLoop an einem Schreibknoten schickt den Wert weiterhin durch das eigene Gate von HotLoop.

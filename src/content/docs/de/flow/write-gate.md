---
title: "Jeder Modbus-Schreibzugriff ist protokolliert"
description: "Jeder Modbus-Schreibvorgang eines Flows läuft durch das Write Gate: Hauptschalter, Schreibflag, Bereichsprüfung und Audit-Zeile vor dem Senden."
---

:::note[Was kommt]
Diese Seite behandelt auch einige Dinge, die neuer sind als HotLoop Flow 2.23.2, die aktuelle Version. Teile davon sind möglicherweise nicht in Ihrer Installation enthalten. Die [Versionshinweise](/de/releases/) sagen, was sich geändert hat.
:::

Jeder Modbus- und Siemens-S7-Schreibvorgang eines Flows läuft über das Write Gate, das auch HotLoop Gateway nutzt. Kein Wert erreicht Ihre Anlagen ohne Protokoll. Das Gate prüft den Hauptschalter, dann das Schreibbar-Flag und den Bereich des Ziels. Es schreibt vor dem Senden des Werts eine Audit-Zeile, vervollständigt sie danach und hält eine Ablehnung als Ablehnung fest. Eine Schreibanforderung ist eine Audit-Zeile, egal wie viele Register sie trägt. Die Zeile nennt das Gerät: die Unit bei Modbus, Rack und Slot bei S7. Sie nennt das Ziel, etwa `holding:100:float32` oder `DB2.DBW50`, und den Wert oder die Liste. Sie nennt auch den Flow und den Knoten, die es angefordert haben.

Ein Ziel wird beim ersten Schreiben eines Flows scharf geschaltet, sodass jeder Flow, der vorher geschrieben hat, weiter schreibt. Die Zustandsdatenbank enthält zwei Tabellen: `write_tag`, die Schalter und Grenzen jedes Ziels enthält, und `write_audit`. Setzen Sie in `write_tag` den Wert `writable` auf 0, um ein Ziel abzuschalten. Setzen Sie `has_range`, `min_value` und `max_value`, um eine Zahl außerhalb der Grenzen abzulehnen. Der Hauptschalter ist `writes.enabled`, standardmäßig an. Write through HotLoop an einem Schreibknoten schickt den Wert weiterhin durch das eigene Gate von HotLoop.

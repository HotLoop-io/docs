---
title: "Versionshinweise: HotLoop core 4.32.14"
description: "Was HotLoop core 4.32.14 bringt, was sich beim Update ändert und was Sie lesen sollten, bevor Sie eine laufende Anlage anfassen."
sidebar:
  label: "4.32.14"
---

Das ist die erste Version mit den Änderungen von 4.32.11 bis 4.32.13: Diese Versionsnummern wurden nie veröffentlicht. Ein Edge hält seine Maschine am Laufen, wenn die Verbindung nach oben Probleme macht. Bei ausgefallenem, nicht erreichbarem Broker, bei einem Broker, der den Port verweigert oder die Verbindung schluckt, startet Edge in wenigen Sekunden statt in einer halben Minute, liefert seine Bildschirme, Alarme und seinen OPC-UA-Server und hält jeden Messwert, bis die Verbindung ihn annimmt. Antwortet ein Broker und weist den Edge ab, zeigt Settings „uplink refused“ mit dem Grund, und der Edge läuft weiter.

Upgrades werden fertig. Ein Gateway-Upgrade von 4.18.10, 4.18.11 oder 4.22.1 wartet nicht mehr auf ein Snapshot-Volume, das diese Versionen nie hatten. Jeder OPC-UA-Schreibvorgang steht im Schreib-Audit, auch die, die ein Betrachter oder ein schreibgeschützter Tag ablehnt. Der Sites-Bildschirm antwortet binnen sechs Sekunden, auch wenn die Verbindung einer Anlage tot ist, und ein nicht erreichbares Relay steht in der Flottenliste als reachable false.

Ein Kiosk-Panel, das eine Person abmeldet, löscht nicht mehr die PIN der nächsten. Die Matter-Kopplung versucht es erneut, wenn der Controller einen fehlgeschlagenen Versuch meldet.

Aktualisieren Sie mit einem einfachen `helm upgrade`. Keine Migration und kein neues Secret.

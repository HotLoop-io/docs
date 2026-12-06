---
title: "Versionshinweise: HotLoop core 4.25.6"
description: "Was HotLoop core 4.25.6 bringt, was sich beim Update ändert und was Sie lesen sollten, bevor Sie eine laufende Anlage anfassen."
sidebar:
  label: "4.25.6"
---

Ein Panel-PC öffnet seinen Glass-Bildschirm in einer Anlage mit neunzig Bildschirmen in Sekunden, ein Bildschirm passt mit seiner vollständigen unteren Leiste in sein Display, und ein Neustart wartet nicht mehr auf einen verirrten MQTT-Client.

## Was sich geändert hat

- **Ein Panel-PC öffnet seinen Bildschirm schnell.** Eine Anlage mit neunzig Bildschirmen erzeugte eine 17 MB große Liste, die jede Seite las, um die Bildschirmauswahl zu zeichnen, und dann für eine verlorene Verbindung behielt. Die Liste der Auswahl enthält jetzt die Karten keines Bildschirms mehr, sodass ein Panel den Bildschirm liest, den es nennt, plus ein paar Kilobyte, und ein Panel-PC nichts für eine verlorene Verbindung behält, weil er keine zu verlieren hat.
- **Ein Bildschirm passt in sein Display.** Auf einem Panel-PC wird die Seite so skaliert, dass sie zentriert in das Display passt, sodass eine Schaltflächenleiste am unteren Rand nie abgeschnitten wird, bei 1920 mal 1080 oder jeder anderen Größe.
- **Der integrierte Broker stoppt sauber.** Ein Client, der sich verbunden hat, während der Broker gestoppt wurde, wird jetzt ebenfalls getrennt, sodass ein Neustart oder ein Update nicht auf ihn wartet.

## Aktualisieren von 4.25.3

Ein einfaches `helm upgrade`. Keine Migration, kein neues Secret, kein geänderter Standardwert.

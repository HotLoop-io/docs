---
title: "Versionshinweise: HotLoop core 4.34.0"
description: "Was HotLoop core 4.34.0 bringt, was sich beim Update ändert und was Sie lesen sollten, bevor Sie eine laufende Anlage anfassen."
sidebar:
  label: "4.34.0"
---

Glass zeichnet bei einem Tipp eine eigene Bildschirmtastatur, ein Zahlenfeld und ein PIN-Feld in allen 14 Sprachen, sodass ein Panel mit Firefox im Kioskmodus keine eigene Tastatur braucht. Die Einstellungen haben eine Karte Tastatur mit Automatisch, Immer oder Aus für den Bildschirm vor Ihnen, und die Adresse eines Panels wie `/?screen=press&keys=off` legt es nur für dieses Panel fest. Das Feld bleibt bei einem langsamen Druck offen, sodass der Klick dort landet, wo Sie gezielt haben. Der S7-Treiber bedient neue Tags auf einer bestehenden Verbindung, Blockschreiben, einzelne Bit-Schreibvorgänge, die nur dieses Bit ändern, und Rohbytes, während jedes Lesen und Schreiben im Gateway denselben Code wie zuvor nutzt. Flow leitet seine Schreibvorgänge durch dasselbe Schreib-Gate und Audit-Protokoll wie das Gateway, weil dieses Gate jetzt in driverkit liegt. Eine Handy-App wie die Web-App. Sie hat jetzt den Vision-Bildschirm, die Maschinenkachel, Bitraster, Wand-TVs, MQTT-Broker, Historian-Ziele, OPC-UA-Zertifikate, Alarmeskalation, Blueprints, Protokolle, Standorte, Ereignisse und Benutzer. Ein Alarm auf den Tags einer Kamera trägt jetzt das Bild dieser Kamera.

Führen Sie ein einfaches `helm upgrade` aus, und jede Einstellung und jeder Messwert bleibt erhalten. Es gibt keine neuen Migrationen.

---
title: "Versionshinweise: HotLoop core 4.32.7"
description: "Was HotLoop core 4.32.7 bringt, was sich beim Update ändert und was Sie lesen sollten, bevor Sie eine laufende Anlage anfassen."
sidebar:
  label: "4.32.7"
---

Ein Standort, der seine Verbindung verliert, behält jeden Messwert, und jetzt behält auch der Verlauf des Gateways sie. Wenn ein Edge sich wieder verbindet und sendet, was er gespeichert hat, legt das Gateway jeden Messwert im Moment seiner Aufnahme ab, sodass ein Trend über einen Ausfall hinweg eine einzige lückenlose Linie ist. Der Live-Wert bleibt das, was der Standort jetzt liest.

Eine entfernte Station führt HotLoop Edge aus systemd direkt auf dem Gerät aus, liest und protokolliert also ganz ohne Verbindung weiter. Die neue Stationseinheit öffnet die seriellen und USB-Ports des Geräts und schaltet Schreiben ein, und ihr Installer richtet die Secrets aus dem Image ein, das schon auf der Platte liegt. Fertige Tag-Dateien bringen einen Victron-Solarladeregler und einen Batterie-Shunt über VE.Direct herein, schon in Volt und Ampere skaliert. Sechzehn Alarme und vier geplante Berichte werden ebenfalls aus Dateien geladen, sodass Sie nur die Alarmgrenzen auf dem Bildschirm Alarms an Ihre Batteriebank anpassen.

Aktualisieren Sie mit einem einfachen `helm upgrade`. Keine Migration und kein neues Secret.

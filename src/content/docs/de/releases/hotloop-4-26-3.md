---
title: "Versionshinweise: HotLoop core 4.26.3"
description: "Was HotLoop core 4.26.3 bringt, was sich beim Update ändert und was Sie lesen sollten, bevor Sie eine laufende Anlage anfassen."
sidebar:
  label: "4.26.3"
---

4.26.3 enthält 4.26.2, 4.26.1 und 4.26.0 mit allem, was darin steckt. Keine der drei ist auf `:stable` angekommen. Es behebt auch den Testaufbau, der 4.26.2 vor der Veröffentlichung gestoppt hat.

## Was sich geändert hat

- **Die Funktionen für Energie, Kameras, Funk, Protokolle und Historian** aus 4.26.0 bis 4.26.2 kommen hier an. Sie bekommen den Import von Smart-Home-Backups und das Home-Paket, Energiezähler und Kameraaufzeichnung. Sie bekommen den Assistenten für Matter, Thread, Zigbee und Z-Wave. Sie bekommen die signierte Protokollbibliothek mit Draft with AI und die Erkennung serieller Adapter. Sie bekommen AWS IoT Core über gegenseitiges TLS und die Historians für Event Hubs, Fabric und S3.

## Upgrade von 4.25.7

Ein einfaches `helm upgrade`. Die Migrationen `0033` bis `0036` fügen nur hinzu. Kein neues Secret, kein geänderter Standardwert.

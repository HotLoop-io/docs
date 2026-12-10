---
title: "Versionshinweise: HotLoop core 4.27.0"
description: "Was HotLoop core 4.27.0 bringt, was sich beim Update ändert und was Sie lesen sollten, bevor Sie eine laufende Anlage anfassen."
sidebar:
  label: "4.27.0"
---

Ein Zuhause hat Menschen darin. 4.27.0 bringt Haushaltsrollen (adult, kid und guest). Es bringt Aufrufe, die der Sprachassistent als die Person macht, die gesprochen hat. Es bringt Anwesenheit, damit ein Telefon sagt, wo seine Person ist. Glass-Karten wählen ihren Tag aus einem Tag-Baum. Der InfluxDB-Historian wird aus dem Chart eingestellt. Das Chart nimmt Sidecars auf.

## Was sich geändert hat

- **Haushaltsrollen.** Ein kid steuert Lichter, Ventilatoren und Schalter und liest die Räume. Ein guest steuert Lichter. Ein adult tut, was ein operator tut, und sieht, wo der Haushalt ist.
- **Aufrufe als die Person, die gesprochen hat.** Der Sprachassistent handelt für eine Person mit deren Berechtigungen, und ihr Name steht im Audit.
- **Anwesenheit.** Die Entitäten `person` und `zone` folgen jedem Telefon, für Regeln wie „wenn Kim nach Hause kommt“.
- **Ein Tag-Baum auf Glass-Karten.** Wert-, Anzeige-, Sollwert- und Trendkarten binden sich an einen Tag, indem man ihn auswählt.
- **InfluxDB aus dem Chart und der Baumpfad als `uns`-Tag.**
- **Sidecars im Chart.** `extraContainers`, `extraVolumes` und `shareProcessNamespace`.

## API-Änderungen

Neue Routen: `GET /api/presence`, `PUT /api/presence/zones`, `PUT /api/presence/persons` und `POST /api/presence/report`. Neue Berechtigungen: `presence.read`, `presence.report`, `presence.write`, `users.actas` und `values.write.<domain>`. Siehe [die HTTP-API](/de/iot/api/).

## Aktualisieren von 4.26.5

Ein einfaches `helm upgrade`. Keine Migration, kein neues Secret, keine geänderte Voreinstellung für ein bestehendes Konto.

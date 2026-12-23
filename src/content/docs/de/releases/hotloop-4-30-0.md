---
title: "Versionshinweise: HotLoop core 4.30.0"
description: "Was HotLoop core 4.30.0 bringt, was sich beim Update ändert und was Sie lesen sollten, bevor Sie eine laufende Anlage anfassen."
sidebar:
  label: "4.30.0"
---

Nehmen Sie den alten Historian mit, melden Sie sich bei Kafka so an, wie der Broker einer Anlage es wirklich will, und sprechen Sie richtig mit dem MQTT Engine von Ignition.

- **Einen älteren Historian importieren.** Settings, Import history oder `POST /api/import/history`. Er liest die SQL-Historian-Tabellen von Ignition, das Line Protocol von InfluxDB und annotiertes CSV, aufgezeichnete Werte der PI Web API, Exporte von AVEVA Historian und PI sowie jedes CSV, lang oder breit. Der Trend läuft über die Nahtstelle weiter, ein Bericht deckt das Jahr ab, und niemand hält den alten Server an, um etwas nachzuschlagen. Zeiten ohne Zone werden in der Zone gelesen, die Sie angeben, weil der Export eines alten Historians fast immer in Ortszeit ist, und der Import nennt Ihnen den ersten und den letzten Messwert, damit Sie ihn mit dem alten Trend vergleichen können. Siehe docs/HISTORIAN-IMPORT.md.
- **Kafka, das sich anmeldet wie der Broker einer Anlage.** Das Kafka-Historian-Ziel nimmt jetzt ein Client-Zertifikat (gegenseitiges TLS), Kerberos mit Passwort oder Keytab oder ein OAuth-Token und schreibt über eine Schema-Registry mit Avro, JSON Schema oder Protobuf. Secrets werden versiegelt und nie zurückgelesen. Ein Broker, der Sie abweist, wird mit seinen eigenen Worten als ausgefallen angezeigt. Siehe [Historian-Ziele](/de/iot/historian-targets/#kafka-api-ereignisstrom).
- **Der Edge-Publisher spricht MQTT Engine.** Typisierte Metriken mit Einheiten und Bereichen, Schreibvorgänge eines Hosts laufen durch dasselbe Schreibtor wie jedes andere Schreiben, und rebirth wird deklariert. Ich habe ihn gegen MQTT Engine auf Ignition laufen lassen, und was ein Host sieht, ist, was ein Mensch sieht.
- **Tests, die kein Internet brauchen.** Der Protokollkatalog-Test liest einen lokal bereitgestellten Snapshot und nicht 26 Bundles von hotloop.io, und der Logbuch-Test blättert, bis nichts mehr kommt.
- **Upgrade von 4.29.0.** Ein einfaches `helm upgrade`. Keine Migration und kein neues Secret.

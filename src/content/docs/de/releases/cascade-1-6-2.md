---
title: "Versionshinweise: HotLoop Cascade 1.6.2"
description: "Was HotLoop Cascade 1.6.2 bringt, was sich beim Update ändert und was Sie lesen sollten, bevor Sie eine laufende Anlage anfassen."
sidebar:
  label: "1.6.2"
---

## Worum es geht

1.6.2 gibt zwei Dingen in Cascade die Namen, die HotLoop überall verwendet. Der Ort, an dem Ihre gespeicherten Anmeldungen, Schlüssel und Tokens liegen, ist der Credential vault, im Menü und auf seiner Seite. Die Prüfung, die jeder Schreibzugriff auf die Anlage durchläuft, ist Safe writes, in der Hilfe des HotLoop-Schreibschritts und in dem, was der MCP-Server einem Agenten sagt. Alle vierzehn Sprachen sagen es, und die Engine, die API, das Dateiformat und jede Einstellung sind die von 1.6.1.

## Upgrade und zurück

Keine Migrationen. Führen Sie `helm upgrade` auf 1.6.2 aus, oder lassen Sie `:stable` die Quadlet-Units aktualisieren. 1.6.1 wieder einzuspielen ist sicher, weil sich nichts in der Datenbank geändert hat.

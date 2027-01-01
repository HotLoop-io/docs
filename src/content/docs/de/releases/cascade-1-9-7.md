---
title: "Versionshinweise: HotLoop Cascade 1.9.7"
description: "Was HotLoop Cascade 1.9.7 bringt, was sich beim Update ändert und was Sie lesen sollten, bevor Sie eine laufende Anlage anfassen."
sidebar:
  label: "1.9.7"
---

## Worum es geht

1.9.7 ist 1.9.6 auch auf arm64. Jedes arm-Gerät bekommt jetzt, was amd64-Geräte schon haben. Cascade öffnet sich im EmberNET-Dashboard mit Ihrer bestehenden Anmeldung, und niemand gibt ein Passwort zweimal ein.

## Upgrade und zurück

Keine Migrationen. `helm upgrade` auf 1.9.7, oder lassen Sie `:stable` die Quadlet-Units ausrollen. 1.9.6 zurückzuspielen ist sicher, weil sich in der Datenbank nichts geändert hat.

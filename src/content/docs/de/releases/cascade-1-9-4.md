---
title: "Versionshinweise: HotLoop Cascade 1.9.4"
description: "Was HotLoop Cascade 1.9.4 bringt, was sich beim Update ändert und was Sie lesen sollten, bevor Sie eine laufende Anlage anfassen."
sidebar:
  label: "1.9.4"
---

## Worum es geht

1.9.4 ist 1.9.2 auch auf arm64. Jedes arm-Gerät bekommt jetzt, was amd64-Geräte schon haben: Antworten, die während des Schreibens eintreffen, Evals, die einen Workflow bewerten, bevor eine Änderung live geht, Suche in Ihren eigenen Dokumenten mit Berechtigungsfilter und eine Anmeldung, die ein Aussetzen der Datenbank übersteht.

## Upgrade und zurück

Keine Migrationen. `helm upgrade` auf 1.9.4, oder lassen Sie `:stable` die Quadlet-Units ausrollen. 1.9.2 zurückzuspielen ist sicher, weil sich in der Datenbank nichts geändert hat.

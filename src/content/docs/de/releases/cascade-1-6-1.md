---
title: "Versionshinweise: HotLoop Cascade 1.6.1"
description: "Was HotLoop Cascade 1.6.1 bringt, was sich beim Update ändert und was Sie lesen sollten, bevor Sie eine laufende Anlage anfassen."
sidebar:
  label: "1.6.1"
---

## Worum es geht

1.6.1 ist 1.6.0 auch auf arm64. Ein günstiger Rechner und jede andere ARM-Maschine bekommt jetzt die Version, die amd64-Maschinen schon hatten. Der Code ist der von 1.6.0, das Chart ändert nur seine Version, und jede Einstellung, Route, Bildschirmseite und jedes Werkzeug ist das, was 1.6.0 hat, einschließlich Freigaben, KI-Schritten, Git, geschützten Instanzen und Konnektoren.

## Upgrade und zurück

Keine Migrationen. Führen Sie `helm upgrade` auf 1.6.1 aus, oder lassen Sie `:stable` die Quadlet-Units aktualisieren. 1.6.0 wieder einzuspielen ist sicher, weil sich nichts in der Datenbank geändert hat.

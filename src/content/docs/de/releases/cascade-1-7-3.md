---
title: "Versionshinweise: HotLoop Cascade 1.7.3"
description: "Was HotLoop Cascade 1.7.3 bringt, was sich beim Update ändert und was Sie lesen sollten, bevor Sie eine laufende Anlage anfassen."
sidebar:
  label: "1.7.3"
---

## Worum es geht

1.7.3 ist 1.7.1 auch auf arm64. Ein günstiger Rechner und jedes andere arm-Gerät bekommen jetzt das Release, das amd64-Geräte schon haben, mit Cascade als MCP-Client: Agent-Schritte, die die Werkzeuge von MCP-Servern nutzen, die Sie hinzufügen, die Freigabe einer Person vor den Werkzeugen, die Sie wählen, und den Schritt MCP: call a tool. Der Code ist der von 1.7.1, das Chart ändert nur seine Version, und jede Einstellung, Route, jeder Bildschirm und jedes Werkzeug ist das von 1.7.1.

## Upgrade und zurück

Keine Migrationen. `helm upgrade` auf 1.7.3, oder lassen Sie `:stable` die Quadlet-Units ausrollen. 1.7.1 zurückzuspielen ist sicher, weil sich in der Datenbank nichts geändert hat.

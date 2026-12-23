---
title: "Versionshinweise: HotLoop Cascade 1.8.2"
description: "Was HotLoop Cascade 1.8.2 bringt, was sich beim Update ändert und was Sie lesen sollten, bevor Sie eine laufende Anlage anfassen."
sidebar:
  label: "1.8.2"
---

## Worum es geht

1.8.2 ist 1.8.1 auch auf arm64. Ein günstiger Rechner und jedes andere arm-Gerät bekommen jetzt das Release, das amd64-Geräte schon haben: den MCP-Client, der ML-KEM-1024 mit P-384 als seinen einzigen postquantensicheren Austausch anbietet.

## Upgrade und zurück

Keine Migrationen. `helm upgrade` auf 1.8.2, oder lassen Sie `:stable` die Quadlet-Units ausrollen. 1.8.1 zurückzuspielen ist sicher, weil sich in der Datenbank nichts geändert hat.

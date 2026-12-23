---
title: "Versionshinweise: HotLoop Cascade 1.8.1"
description: "Was HotLoop Cascade 1.8.1 bringt, was sich beim Update ändert und was Sie lesen sollten, bevor Sie eine laufende Anlage anfassen."
sidebar:
  label: "1.8.1"
---

## Worum es geht

1.8.1 macht die Verbindungen des MCP-Clients so stark, wie sie sein können. Wenn ein Workflow einen anderen MCP-Server über TLS aufruft, bietet Cascade jetzt ML-KEM-1024 mit P-384 als postquantensicheren Schlüsselaustausch an und lässt die kleineren Hybride weg, sodass ein Server entweder den stärksten Austausch erfüllt oder die Verbindung die klassischen Kurven nutzt. Die MCP-Seite sagt dasselbe.

## Upgrade und zurück

Keine Migrationen. `helm upgrade` auf 1.8.1, oder lassen Sie `:stable` die Quadlet-Units ausrollen. 1.8.0 zurückzuspielen ist sicher, weil sich in der Datenbank nichts geändert hat.

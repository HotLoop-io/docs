---
title: "Versionshinweise: HotLoop core 4.32.3"
description: "Was HotLoop core 4.32.3 bringt, was sich beim Update ändert und was Sie lesen sollten, bevor Sie eine laufende Anlage anfassen."
sidebar:
  label: "4.32.3"
---

Die Charts von Gateway und Edge binden den Host mit HostToContainer-Propagation ein. Wenn ein Knoten ein Volume freigibt, das eine andere App genutzt hat, etwa ein Longhorn-Volume, dessen Pod umgezogen ist, gibt HotLoop es ebenfalls frei, sodass das Volume getrennt wird und die App auf ihrem neuen Knoten startet. Aktualisieren Sie mit einem einfachen `helm upgrade`. Keine Migration und kein neues Secret.

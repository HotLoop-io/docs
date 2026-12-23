---
title: "Versionshinweise: HotLoop core 4.31.2"
description: "Was HotLoop core 4.31.2 bringt, was sich beim Update ändert und was Sie lesen sollten, bevor Sie eine laufende Anlage anfassen."
sidebar:
  label: "4.31.2"
---

Ein Update bleibt nicht mehr an seinem eigenen Snapshot-Hook hängen.

- **Updates werden fertig.** Der Snapshot-Job vor dem Upgrade kam durch die Netzwerkrichtlinie des Charts nicht an die Datenbank, wartete also und hielt das Update auf. Die Charts von Gateway, Edge und IoT lassen ihn jetzt durch.
- **Upgrade von 4.31.1.** Ein einfaches `helm upgrade` auf das Chart, das Sie installiert haben. Keine Migration und kein neues Secret.

Die vollständigen Hinweise stehen im README.

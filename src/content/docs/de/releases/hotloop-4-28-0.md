---
title: "Versionshinweise: HotLoop core 4.28.0"
description: "Was HotLoop core 4.28.0 bringt, was sich beim Update ändert und was Sie lesen sollten, bevor Sie eine laufende Anlage anfassen."
sidebar:
  label: "4.28.0"
---

Der einheitliche Namensraum. Der Namensraum-Designer von EmberCORE speichert ein Modell der Anlage aus Unternehmen, Standort, Bereich, Linie und Zelle und schickt es an jedes HotLoop des Tenants. Ein Edge-Knoten, der das Modell hat, benennt jeden Tag, den er ablegt, nach seiner Adresse im Baum und trägt Einheit und Qualität des Tags mit, sodass Broker, Verlauf und Glass einen Punkt mit demselben Namen ansprechen. Der InfluxDB-Historian schreibt diese Adresse als Tag `uns` neben `device_id` und `tag_name`.

- **Nichts einzuschalten.** Ein Knoten, dem kein Modell geschickt wird, veröffentlicht genau wie bisher. Ein Modell, das sich nicht lesen lässt, wird ignoriert und protokolliert, und eine leere Retained-Nachricht nimmt das Modell weg.
- **Woher das Modell kommt.** EmberCORE veröffentlicht es als Retained-Nachricht unter `<tenant>/_uns/model`; der Knoten abonniert beim Verbinden, sodass einer, der neu startet, sofort das letzte Modell bekommt. Tags werden nach den Bindungen abgelegt, die der Designer speichert, geschrieben als `device/tag`-Filter.
- **Der OPC-UA-Server startet sauber neu.** Er gibt seinen Port frei, bevor Stop zurückkehrt, sodass ein Neustart auf demselben Port nicht mehr mit address already in use scheitert.
- **Upgrade von 4.27.1.** Ein einfaches `helm upgrade`. Keine Migration, kein neues Secret, keine API-Änderung. Siehe [Edge publish](/de/edge/edge-publish/).

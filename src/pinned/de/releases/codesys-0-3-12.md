---
title: "Versionshinweise: HotLoop for CODESYS 0.3.12"
description: "Das Chart umhüllt HotLoop 4.24.7. HotLoop läuft im eigenen Netz des Knotens. OPC UA liegt auf 4840, ohne dass etwas einzustellen ist."
sidebar:
  label: "0.3.12"
---

## Was sich geändert hat

- Das Chart umhüllt HotLoop 4.24.7. Jede Funktion hat einen Namen. Der OPC-UA-Service liegt auf 4840.

- HotLoop läuft standardmäßig im eigenen Netz des Knotens. Es hört das Multicast eines OPC-UA-PubSub-Publishers auf den Karten des Knotens.

- Der OPC-UA-Server lauscht auf 4850, und der Service veröffentlicht 4840. Die Runtime behält ihren eigenen 4840 auf dem Knoten.

- Die Kanäle Gotify und Discord sind an, und der Pod wartet nicht mehr auf ein Secret, das niemand angelegt hat.

Ihre Runtime behält ihren eigenen 4840 auf dem Knoten. Ihre Clients lesen die Variablen der SPS über den Service von HotLoop auf 4840. HotLoop hört das Multicast Ihres Publishers auf den eigenen Karten des Knotens.

0.3.12 wurde auf einem echten Cluster neben einer echten CODESYS-Runtime im Netz des Knotens installiert. Der Provisioner legte das Gerät, seinen Alarm und sein Bild ohne jeden Handgriff an. Ein Client las die Variablen der SPS über den Service auf 4840. Broker, Sicherung und Store and forward liefen ohne Neustarts. Der eigene OPC-UA-Server der Runtime antwortete die ganze Zeit auf dem 4840 des Knotens.

Installieren Sie es von hotloop.io/hotloop-codesys/ oder aus dem EmberCORE App Store. Läuft auf dem Knoten schon ein Broker auf 1883? Setzen Sie dann auch `hotloop-edge.broker.port` auf einen freien Port.

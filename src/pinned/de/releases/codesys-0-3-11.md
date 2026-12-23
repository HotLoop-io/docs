---
title: "Versionshinweise: HotLoop for CODESYS 0.3.11"
description: "Der OPC-UA-Server, Store and forward, der MQTT-Broker und die Sicherung sind an."
sidebar:
  label: "0.3.11"
---

## Was sich geändert hat

- Der OPC-UA-Server ist an. Ein SCADA, ein HMI oder ein Historian liest die Tags von HotLoop, und das EmberNet-Dashboard liest die Gesundheit der Box. Anmeldung ist Pflicht, ohne anonyme Sitzung.

- Store and forward ist an. Geben Sie ihm einen Sparkplug-Host, und jeder Messwert wird auf Platte gehalten, solange der Host fehlt. Er wird der Reihe nach gesendet, wenn der Host zurück ist.

- Der MQTT-Broker ist an, bereit für die Zugänge, die Sie in HotLoop anlegen.

- Die Sicherung ist an: ein Snapshot alle 24 Stunden auf dem eigenen Volume des Charts, die letzten 7 bleiben erhalten.

- Installieren Sie es von hotloop.io/hotloop-codesys/ oder aus dem EmberCORE App Store. Ein Upgrade von 0.3.10 behält Ihre Datenbank.

Teilen Sie, was HotLoop liest, mit Ihrem SCADA, Ihrem Sparkplug-Host und einer täglichen Sicherung. Es gibt nichts einzustellen. 0.3.11 schaltet die vier Teile an, die eine Anlage nutzt. Jedes funktioniert, sobald Sie das Chart installieren.

Es wurde auf einem echten Cluster neben einer echten CODESYS-Runtime installiert. Jeder Pod kam bereit hoch. Ein Client meldete sich am OPC-UA-Server an und las die Tags. Der Broker wies einen Client ohne Zugang ab und ließ einen mit Zugang veröffentlichen und empfangen. Eine Sicherung wurde geschrieben, und Store and forward hielt seine Warteschlange auf Platte, solange sein Host fehlte. Ein Upgrade von 0.3.10 behielt die Datenbank und startete alle vier.

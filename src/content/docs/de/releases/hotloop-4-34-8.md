---
title: "Versionshinweise: HotLoop core 4.34.8"
description: "Was HotLoop core 4.34.8 bringt, was sich beim Update ändert und was Sie lesen sollten, bevor Sie eine laufende Anlage anfassen."
sidebar:
  label: "4.34.8"
---

Der Flux-Tunnel, der neben HotLoop läuft, behält sein Post-Quanten-Zertifikat über jeden Neustart hinweg. Er läuft jetzt von einem eigenen kleinen Volume. Das ausgestellte ML-DSA-Zertifikat bleibt bei ihm, wenn der Pod neu angelegt wird. Jede Verbindung meldet sich mit Post-Quanten-Schlüsseln an.

Ein Historian-Ziel, dessen Datenbank Verbindungen annimmt und nie antwortet, hält höchstens drei wartende Versuche. Es bleibt auf Down und sagt warum. Eine Werksbox fügte früher etwa jede Minute einen hinzu, solange der Ausfall dauerte.

Die Alarmliste liest sich in einfachem Deutsch. Sie sehen „aktiv, nicht quittiert“ und „zurückgesetzt, nicht quittiert“, nicht das Zustandswort des Servers.

HotLoop bekommt einen Treiber für Bambu-Lab-Drucker über das eigene lokale MQTT des Druckers. Er prüft den Drucker gegen die CA von Bambu. Jeder Zustand, jede Temperatur, jeder Auftrag und jeder AMS-Slot ist ein Tag, und fünf Steuer-Tags werden bei Bedarf scharf geschaltet. Auftrag, Filament und Meldung eines Druckers erscheinen als Text auf jeder Glass-Karte. Ein AMS-Slot sagt in Worten, was darin ist.

Führen Sie ein einfaches `helm upgrade` aus, und jede Einstellung und jeder Messwert bleibt erhalten. Es gibt keine neuen Migrationen.

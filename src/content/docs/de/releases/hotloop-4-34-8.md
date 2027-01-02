---
title: "Versionshinweise: HotLoop core 4.34.8"
description: "Was HotLoop core 4.34.8 bringt, was sich beim Update ändert und was Sie lesen sollten, bevor Sie eine laufende Anlage anfassen."
sidebar:
  label: "4.34.8"
---

Der Flux-Tunnel, der neben HotLoop läuft, behält sein Post-Quanten-Zertifikat über jeden Neustart hinweg. Er läuft jetzt von einem eigenen kleinen Volume, sodass das ausgestellte ML-DSA-Zertifikat bei ihm bleibt, wenn der Pod neu angelegt wird, und jede Verbindung meldet sich mit Post-Quanten-Schlüsseln an.

Ein Historian-Ziel, dessen Datenbank Verbindungen annimmt und nie antwortet, hält höchstens drei wartende Versuche, bleibt ausgefallen und sagt warum, wo eine Werksbox früher etwa jede Minute einen hinzufügte, solange der Ausfall dauerte.

Die Alarmliste liest sich in einfachem Deutsch: „aktiv, nicht quittiert“ und „zurückgesetzt, nicht quittiert“, wo sie früher das Zustandswort ausgab, das der Server sendet.

HotLoop bekommt einen Treiber für Bambu-Lab-Drucker über das eigene lokale MQTT des Druckers, geprüft gegen die CA von Bambu, mit jedem Zustand, jeder Temperatur, jedem Auftrag und jedem AMS-Slot als Tag und fünf Steuer-Tags, die bei Bedarf scharf geschaltet werden. Auftrag, Filament und Meldung eines Druckers erscheinen als Text auf jeder Glass-Karte, und ein AMS-Slot sagt in Worten, was darin ist.

Führen Sie ein einfaches `helm upgrade` aus, und jede Einstellung und jeder Messwert bleibt erhalten. Es gibt keine neuen Migrationen.

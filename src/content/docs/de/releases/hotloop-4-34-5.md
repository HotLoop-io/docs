---
title: "Versionshinweise: HotLoop core 4.34.5"
description: "Was HotLoop core 4.34.5 bringt, was sich beim Update ändert und was Sie lesen sollten, bevor Sie eine laufende Anlage anfassen."
sidebar:
  label: "4.34.5"
---

Nach einem Stromausfall zeigt Ihr Anlagenbildschirm „HotLoop startet“ und nennt, worauf er wartet. Früher stand dort minutenlang ein Browserfehler. Die Seite wird zum echten Bildschirm, sobald HotLoop antwortet, und nach zwei Minuten nennt sie den langsamen Schritt. Sie spricht alle 14 Sprachen der Oberfläche.

Ihr Logbuch bleibt auf einer großen Box schlank. Der Live-Feed liest nur die Zeilen, die seit seinem letzten Blick geschrieben wurden. Jeder Monat des Logbuchs hat einen Index auf seine Zeit. Der Feed wartet, wenn ein Blick lange dauert. Bei einem Monat mit 39 Millionen Zeilen sank der Blick von 4 Sekunden auf 12 Millisekunden. Ein Gerät, das alle paar Sekunden abreißt, schreibt nicht mehr bei jedem Wechsel zwischen unbekannt und nicht verfügbar eine Zeile, sodass Ihr Logbuch festhält, was in der Anlage passiert ist.

Drei Bildschirmdateien werden importierbereit mitgeliefert: eine Bedienerlinie, eine Wartungsmaschine und die Nutzung pro Container. Eine Anlage startet mit einem funktionierenden Layout und passt es an.

Eine Historian-Datenbank, die die Verbindung annimmt und dann nicht mehr antwortet, steht nach dem Schreib-Timeout jetzt auf Down. Das Ziel nennt den Grund und versucht es mit einer frischen Verbindung erneut, wo es früher wortlos auf Starting stand. Die Messwerte warten in ihrer Warteschlange und gehen hinaus, sobald die Datenbank antwortet.

Führen Sie ein einfaches `helm upgrade` aus, und jede Einstellung und jeder Messwert bleibt erhalten. Es gibt keine neuen Migrationen.

---
title: "Versionshinweise: HotLoop core 4.25.3"
description: "Was HotLoop core 4.25.3 bringt, was sich beim Update ändert und was Sie lesen sollten, bevor Sie eine laufende Anlage anfassen."
sidebar:
  label: "4.25.3"
---

Der Entities-Bildschirm öffnet sich in einer Anlage mit elftausend Punkten schnell, und dieses Release enthält alles, was 4.25.2 geändert hat: In einer Anlage mit neunzig Glass-Bildschirmen findet man jeden davon in zwei Schritten, die Schaltflächen jeder Leiste bleiben in allen Sprachen vollständig, ein Alarm liest sich auf dem Telefon, die Kopfzeile begrüßt die angemeldete Person, und ein Switch-Port, den HotLoop ausschaltet, bleibt aus.

## Was sich geändert hat

- **Der Entities-Bildschirm öffnet sich in einer großen Anlage schnell.** Jede Kachel ging früher alle Entitäten der Anlage durch, um die Alarme zu finden, die sie überwachen. Die Alarme werden jetzt einmal gefunden, sodass sich der Bildschirm in einer Anlage mit elftausend Punkten in etwa zwei Dritteln der Zeit öffnet.
- **Die Glass-Bildschirmleiste fasst beliebig viele Bildschirme.** Die Bildschirme stehen in einer Zeile, die scrollt, der geöffnete Bildschirm bleibt im Blick, und **All screens** öffnet eine Suche, die einen Bildschirm schon beim Tippen findet. Import und New Glass screen bleiben bei jeder Breite und in allen vierzehn Sprachen in einer Zeile, und auf dem Telefon weicht die Zeile der Suche. Die Leiste von The Board funktioniert genauso.
- **Die obere Leiste verdeckt nie, was darunter liegt.** Überall dort, wo die obere Leiste für lange Wörter umbricht, folgt die Seite darunter ihrer tatsächlichen Höhe, sodass jede Schaltfläche darunter auf Tablet und Desktop gleichermaßen erreichbar bleibt.
- **Alarme lesen sich auf dem Telefon.** Auf einem schmalen Bildschirm setzt das Alarmbanner den Alarm in eine eigene Zeile und die Zähler und Acknowledge darunter, sodass der Text des Alarms immer zu sehen ist.
- **Importierte Bildschirme wissen, wer angemeldet ist.** Ein Perspective-Bildschirm, der die angemeldete Person zeigt oder ihre Rollen prüft, liest die in HotLoop angemeldete Person.
- **Der Offline-Worker bleibt schlank.** Er behält eine abgefragte Antwort alle dreißig Sekunden statt bei jeder Abfrage, sodass ein den ganzen Tag geöffneter Glass-Bildschirm auf dem anzeigenden Gerät nur einen Bruchteil eines Kerns kostet.
- **Ein UniFi-Port-Schreibvorgang wird bestätigt.** Wenn HotLoop einen Switch-Port aus- oder einschaltet, liest es zurück, worauf sich die Konsole eingestellt hat, und sendet die Änderung erneut, bis sie hält, oder meldet, dass sie nicht gehalten hat.

## Aktualisieren von 4.25.1

Ein einfaches `helm upgrade`. Keine Migration, kein neues Secret, kein geänderter Standardwert.

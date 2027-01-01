---
title: "Der Editor von HotLoop Flow"
description: "Der Flow-Editor in Hell und Dunkel: die Zeichenfläche, die Prüfung vor einem Deployment, eine verfolgte Nachricht und die Anmeldung."
---

Sehen Sie Ihre ganze Linie auf einem Bildschirm. Der Editor folgt Ihrem System, hell oder dunkel, und jedes Bild unten wird in beiden Varianten gezeigt, zuerst die helle. Jedes Bild stammt aus `web/shots/screenshots.sh`, das das echte Binary und einen echten Browser startet. Die Bilder werden neu aufgenommen, wenn sich der Editor ändert, sodass sie zu dem passen, was Sie betreiben. Die Anlage auf der Zeichenfläche ist eine Ofenlinie mit zwei Deployments dahinter.

## Verdrahten, ausführen, beobachten

![Der Editor an einer Ofenlinie: die Zeichenfläche, der Deployment-Verlauf und die Debug- und Laufzeit-Bereiche](/synced/flow/docs/screenshots/editor.png)
![Dasselbe, in Dunkel](/synced/flow/docs/screenshots/editor-dark.png)

Die Zeichenfläche zeigt, was läuft. Das Debug-Dock darunter gibt aus, was Ihre Debug-Nodes sehen. Die Runtime-Tabelle daneben zählt, was in jeden Node hinein- und aus ihm herausging, und zeigt für jede Warteschlange einen Füllbalken. Wenn eine Linie sich danebenbenimmt, lesen Sie es am Bildschirm ab, statt ein Log zu durchwühlen.

## Prüfen, bevor es die Linie erreicht

![Der Prüfbereich mit einem geänderten Knoten und einem Notizfeld, neben der Zeichenfläche mit diesem Knoten umrandet](/synced/flow/docs/screenshots/review.png)
![Dasselbe, in Dunkel](/synced/flow/docs/screenshots/review-dark.png)

Deploy öffnet eine Prüfung, statt zu deployen. Es zeichnet die Änderung auf die Zeichenfläche, beschreibt sie in Worten und fragt nach einer Notiz. Die Notiz landet neben Ihrem Namen im Verlauf, sodass, wer nachts um 2 Uhr angerufen wird, sehen kann, was sich geändert hat und warum.

## Eine Nachricht entlang der Verbindungen verfolgen

![Eine verfolgte Nachricht, auf der Zeichenfläche beleuchtet, mit der Zeit, die jeder Knoten damit verbracht hat, und die Debug-Leiste darunter](/synced/flow/docs/screenshots/debug.png)
![Dasselbe, in Dunkel](/synced/flow/docs/screenshots/debug-dark.png)

Klicken Sie bei einer Debug-Zeile auf Trace, und der Weg, den diese Nachricht genommen hat, leuchtet Sprung für Sprung über die Zeichenfläche auf. Sie sehen, was jeder Node damit gemacht hat und wie lange es dauerte. Machen Sie daraus einen Test oder spielen Sie sie in einen Entwurf zurück, im selben Panel.

## Einmal anmelden, über die Karte oder das Dashboard

![Die Anmeldekarte](/synced/flow/docs/screenshots/signin.png)
![Dasselbe, in Dunkel](/synced/flow/docs/screenshots/signin-dark.png)

![Der Hinweis, den eine Runtime zeigt, wenn das Dashboard Leute anmeldet und diese Seite auf anderem Weg geöffnet wurde](/synced/flow/docs/screenshots/dashboard-signin.png)
![Dasselbe, in Dunkel](/synced/flow/docs/screenshots/dashboard-signin-dark.png)

Flow startet gesperrt, sodass das Erste, was jeder sieht, eine Anmeldung ist. Meldet das EmberCORE-Dashboard die Leute an, verweist eine anders geöffnete Runtime auf das Dashboard. Ein zweites Passwort verlangt sie nicht.

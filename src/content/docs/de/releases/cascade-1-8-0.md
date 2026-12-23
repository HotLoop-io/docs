---
title: "Versionshinweise: HotLoop Cascade 1.8.0"
description: "Was HotLoop Cascade 1.8.0 bringt, was sich beim Update ändert und was Sie lesen sollten, bevor Sie eine laufende Anlage anfassen."
sidebar:
  label: "1.8.0"
---

## Worum es geht

1.8.0 gibt dem Editor eine richtige Tastatur. Drücken Sie Strg+K (Cmd+K auf dem Mac) auf jedem Bildschirm, und eine Palette bringt Sie mit ein paar Buchstaben zu Workflows, Executions, Insights, Variables, Credentials, Projects oder jeder Einstellungsseite. Drücken Sie /, um zum Suchfeld des aktuellen Bildschirms zu springen. Drücken Sie ?, und jede Taste, die der Bildschirm versteht, wird in Ihrer Sprache gelistet.

## Einen Workflow mit den Tasten bearbeiten

Klicken Sie einen Schritt an und kopieren, schneiden oder fügen Sie ihn mit Strg+C, Strg+X und Strg+V ein. Die Kopie landet in Ihrer echten Zwischenablage, sodass sie sich in einen anderen Workflow einfügen lässt. Strg+D dupliziert den Schritt neben dem Original. Strg+Z macht rückgängig, Strg+Umschalt+Z und Strg+Y wiederholen, und ein Schwall Tippen ist ein Schritt zurück, nicht ein Buchstabe. Die Pfeiltasten schieben den ausgewählten Schritt, mit Umschalt für einen größeren Sprung. Entf entfernt ihn, Strg+S speichert, und Esc lässt die Auswahl los.

## Esc schließt, was oben liegt

Das Menü Settings und die Palette schließen sich mit Esc und geben den Fokus an den Knopf zurück, mit dem Sie sie geöffnet haben. Nichts davon greift, während Sie in ein Feld tippen, und kein Tastenkürzel des Browsers wird belegt.

## Upgrade und zurück

Keine Migrationen. `helm upgrade` auf 1.8.0, oder lassen Sie `:stable` die Quadlet-Units ausrollen. 1.7.3 zurückzuspielen ist sicher, weil sich in der Datenbank nichts geändert hat. Der Lizenztext im Image enthält jetzt den Abschnitt zu geschützten Materialien, im selben Wortlaut wie im Rest von HotLoop.

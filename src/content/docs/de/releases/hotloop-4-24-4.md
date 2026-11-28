---
title: "Versionshinweise: HotLoop core 4.24.4"
description: "Was HotLoop core 4.24.4 bringt, was sich beim Update ändert und was Sie lesen sollten, bevor Sie eine laufende Anlage anfassen."
sidebar:
  label: "4.24.4"
---

Die Bildschirme, die Sie in HotLoop bauen, haben einen Namen: Glass. Das Menü sagt Glass, und jede Beschriftung, jeder Titel, jeder leere Zustand und jeder Hilfetext, der einen Bildschirm Dashboard nannte, sagt Glass-Bildschirmseite; das liest sich in allen vierzehn Sprachen gleich, weil Glass der Name des Produkts ist und überall Glass bleibt, wo es gelesen wird. Nur für amd64 gebaut; der Multi-Arch-Build folgt als nächste Version.

## Was sich geändert hat

- **HotLoop Glass.** Der Menüeintrag Dashboards heißt jetzt Glass, mit seinen Schaltflächen Neu, Einstellungen, Exportieren und Importieren, seinen leeren Zuständen und seinem Hilfetext. Die Wörter drumherum sind schlicht ins Spanische, Französische, Italienische, Deutsche, Norwegische, Bulgarische, Griechische, Koreanische, Japanische, Vietnamesische, Hindi, Chinesische und Arabische übersetzt. Die installierte App auf einem Telefon bietet neben Alarmen eine Glass-Verknüpfung an. Siehe [HotLoop Glass](/de/iot/dashboards/), das seinen Namen behält, damit jeder Link weiter funktioniert.
- **Auch die Meldungen sagen Glass.** Die Logbuch-Zeile, die sagt, wer einen Bildschirm gebaut, gespeichert, importiert oder gelöscht hat, der Grund, den eine Schreibtaste im Audit-Protokoll hinterlässt (`Glass screen <id> / <card>`), die Fehler, mit denen ein Speichern oder ein Import antwortet, und die Beschreibungen der MCP-Werkzeuge, die einen Bildschirm bauen, ändern, exportieren und importieren, verwenden alle den neuen Namen. Siehe [Agentenzugriff](/de/iot/mcp/) und [Bildschirmdateien](/de/iot/screen-file/).

## Migrationen

Keine.

## API-Änderungen

Keine. Keine Route, Berechtigung, Einstellung, Datenbanktabelle und keine Bildschirmdatei hat sich geändert. `/api/dashboards`, `dashboards.read` und `dashboards.write`, die Adresse `#dashboards` des Bildschirms, das Subjekt `dashboard:<id>` im Logbuch und das Dateiformat `hotloop-screen` sind wie zuvor, sodass jedes Skript, jedes Lesezeichen, jede Panel-Adresse und jeder gespeicherte Bildschirm weiter funktioniert.

## Aktualisieren von 4.24.3

Ein einfaches `helm upgrade`. Keine Migration und kein neues Secret. Der Wortlaut einer Logbuch-Zeile oder eines Audit-Grundes, die vor dem Update geschrieben wurden, ändert sich nicht; neue sagen Glass-Bildschirmseite.

## Was nicht bewiesen ist

- Der Bildschirmtext in den dreizehn anderen Sprachen als Englisch folgt dem gemeinsamen HotLoop-Glossar. Ein Muttersprachler jeder Sprache hat ihn nicht durchgesehen.

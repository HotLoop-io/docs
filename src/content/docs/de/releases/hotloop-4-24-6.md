---
title: "Versionshinweise: HotLoop core 4.24.6"
description: "Was HotLoop core 4.24.6 bringt, was sich beim Update ändert und was Sie lesen sollten, bevor Sie eine laufende Anlage anfassen."
sidebar:
  label: "4.24.6"
---

Jede Funktion hat genau einen Namen, im Menü, in den Bildschirmen, im Hilfetext und auf hotloop.io derselbe.

## Was sich geändert hat

- **Ein Name pro Funktion im Menü.** Alarm management, Automation rules, Rule blueprints, Procedures, Setpoint recipes, Energy monitoring, Equipment entities, Plant tree, Multi-site roll-up, Agent access und The Board. Die Ansicht Discovered im Bildschirm Devices heißt Device discovery.
- **Die Teile innerhalb einer Funktion tragen denselben Namen.** Ein Skript ist überall dort eine procedure, wo man eines auswählt, ausführt oder baut. Ein Helper ist ein operator value. Der Anlagenbaum ist überall der plant tree, wo ein Bildschirm ihn erwähnt. Alarm shelving und Alarm paging benennen diese beiden Teile in ihrem Hilfetext, und jeder Schreibvorgang läuft über Safe writes, den Namen, unter dem das Write-Gate in jeder Abfrage antwortet.
- **Die Zeile im Bedienerprotokoll.** Die Notiz, die ein Geräte-Setup hinterlässt, wenn sein erster Glass-Bildschirm nicht gespeichert werden konnte, sagt Glass-Bildschirmseite, die letzte Stelle, an der das alte Wort stand.
- **Die OPC UA Services bleiben auf 4840.** Die Edge- und Gateway-Charts veröffentlichen den OPC-UA-Server über den Release-Service und `<release>-opcua` auf `opcuaServer.service.port` (Standard 4840), mit dem Zielport auf dem benannten Port des Containers. Wer den Server im Netz des Knotens auf 4850 verschiebt, neben eine CODESYS-Runtime, die 4840 belegt, leert den Task Manager des Dashboards nicht mehr. Die Kommentare zu den Brokern in den Chart-Werten sagen jetzt, dass der Broker ohne Benutzer startet.
- **Alle vierzehn Sprachen.** Die Wörter um jeden Namen sind aus der gemeinsamen HotLoop-Begriffsbasis schlicht ins Spanische, Französische, Italienische, Deutsche, Norwegische, Bulgarische, Griechische, Koreanische, Japanische, Vietnamesische, Hindi, Chinesische und Arabische übersetzt. Safe writes bleibt in jeder Sprache Safe writes, so wie Glass Glass bleibt.

## Migrationen

Keine.

## API-Änderungen

Keine. Keine Route, Berechtigung, Einstellung, Datenbanktabelle, kein MCP-Werkzeugname, keine Bildschirmdatei und kein Konfigurationsschlüssel hat sich geändert. `/api/scripts`, `scripts.run`, `/api/equipment`, `call_script`, `script:<id>`, `HOTLOOP_NOTIFY_ENABLED` und der Rest sind wie zuvor, sodass jedes Skript, jedes Lesezeichen, jeder Agent und jede gespeicherte Datei weiter funktioniert.

## Aktualisieren von 4.24.5

Ein normales `helm upgrade`. Keine Migration und kein neues Secret.

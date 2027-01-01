---
title: "Profil: eine Datei richtet Bildschirme ein"
description: "Geben Sie HotLoop for CODESYS eine JSON-Datei mit Revision, Gerät samt Variablen, Alarmen und einem Bildschirm, und es baut und hält Ihr Setup."
sidebar:
  label: "Das Profil"
---

Sie beschreiben Ihre SPS einmal, in einem Profil, und HotLoop baut den Rest. Ein Profil ist eine JSON-Datei in einem Secret im Namespace der Installation, unter dem Schlüssel `profile.json`. Es liegt außerhalb des Charts und des Provisioner-Images, sodass beide generisch und öffentlich bleiben und keines die Variablen von irgendwem nennt. Wer die App installiert, liefert es. Auf EmberNET schreibt der Store es als `<release>-profile`.

Der Provisioner liest es bei jedem Durchlauf neu, sodass ein neueres Profil ohne Neustart eine laufende Installation erreicht.

## Vier Schlüssel beschreiben Ihr ganzes Setup

| Schlüssel | Was er enthält |
|---|---|
| `revision` | Eine ganze Zahl ab 1. Bildschirm und Alarme werden nur ersetzt, wenn sie höher ist als die Revision, die sie erzeugt hat. |
| `device` | `id`, `name`, `options` (die Optionen des Konnektors, etwa `browseRoot`, `arrayElements` und `browseMaxNodes`) und `points`, die Variablennamen, die HotLoop aus der SPS behält. |
| `alarms` | HotLoop-Alarmdefinitionen, jede mit einer `id`. |
| `dashboard` | Ein HotLoop-Bildschirm mit einer `id`. Eine [Glass-Bildschirmseite](/de/iot/dashboards/) ist eine Liste von Karten. |

Ein Profil erzeugt einen Bildschirm. Es erzeugt ein Gerät aus `device` oder mehrere aus `devices`, was als Nächstes beschrieben wird.

## Fügen Sie eine Geräteliste für Listener und mehrere Protokolle hinzu

Ein Profil kann `devices` neben `device` oder anstelle davon enthalten. Jeder Eintrag ist der Body des `POST /api/devices` von HotLoop (`id`, `name`, `protocol`, `address`, `enabled`, `pollIntervalMs`, `timeoutMs` und `config`, der eigene Block des Protokolls) mit seinen `tags`, den Deskriptoren, die HotLoop für das Gerät importiert: `name`, `address`, `dataType` und optional `unit`, `description` und `deviceClass`. Das deckt einen OPC-UA-PubSub-Listener (UADP) mit seinen RawData-`dataSets`, einen OPC-UA-Client und mehrere Geräte in einem Profil ab. Bei jedem Durchlauf:

- ein Gerät, das HotLoop nicht hat, wird angelegt, und eines, das es hat, bleibt unangetastet, sodass die Änderung einer Person erhalten bleibt, bis die `revision` des Profils höher ist als die, die das Gerät erzeugt hat;
- jeder Tag des Profils, der dem Gerät fehlt, wird importiert, schreibgeschützt;
- nichts davon wartet auf den OPC-UA-Server des Knotens, sodass ein Listener nur lauscht und eine Runtime, die ausgefallen ist oder neu startet, nichts anderes aufhält (das einzelne `device` liest weiterhin die Runtime, und ein Durchlauf bei ihrem Ausfall sagt das und versucht es erneut);
- ohne `devices` funktioniert das Profil genau wie zuvor, und sind beide vorhanden, gelten beide.

Für Sie heißt das, dass ein PubSub-Listener, etwa einer, der von [HotLoop Transmitter](/de/transmitter/overview/) gespeist wird, von selbst konfiguriert zurückkommt, ohne eine SPS zum Lesen.

## Ein funktionierendes Beispiel zum Kopieren

Das ist das Profil hinter den Bildschirmfotos der [Übersicht](/de/codesys/overview/), gegen das Demoprogramm von HotLoop. `GVL_Demo` ist die Variablenliste des Demoprogramms, und die Beschriftungen sind ausgedacht.

```json
{
  "revision": 2,
  "device": {
    "id": "line-2",
    "name": "Line 2 PLC",
    "options": {"browseRoot": "Application.GVL_Demo", "arrayElements": 4, "browseMaxNodes": 500},
    "points": ["GVL_Demo.bRun", "GVL_Demo.rTemp", "GVL_Demo.udiCycles", "GVL_Demo.nEcho", "GVL_Demo.rEcho", "GVL_Demo.rReadOnly"]
  },
  "alarms": [
    {"id": "line-2-mixer-hot", "name": "Mixer temperature high", "tagName": "GVL_Demo.rTemp", "condition": "hi", "limit": 20, "deadband": 0.5, "priority": 2, "message": "{device}/{tag} at {value}, limit {limit}"}
  ],
  "dashboard": {
    "id": "line-2-screen", "name": "Line 2", "description": "The Line 2 screen.", "kind": "cards", "roles": [], "homeFor": [], "screens": [],
    "cards": [
      {"id": "t", "type": "value", "title": "Mixer temperature", "w": 3, "h": 2, "config": {"tag": "line-2/GVL_Demo.rTemp", "decimals": 1}},
      {"id": "tr", "type": "trend", "title": "Mixer temperature, last 15 minutes", "w": 6, "h": 3, "config": {"tags": ["line-2/GVL_Demo.rTemp"], "minutes": 15}},
      {"id": "al", "type": "alarms", "title": "Line 2 alarms", "w": 6, "h": 3, "config": {"outstanding": true, "limit": 8}}
    ]
  }
}
```

Der `tag` einer Karte ist die Geräte-ID, ein Schrägstrich und der Name des Punkts. Die Kartentypen, die Alarmbedingungen und die übrigen Schlüssel eines Bildschirms sind dieselben wie in den [Glass-Bildschirmseiten](/de/iot/dashboards/) von HotLoop und [der HTTP-API](/de/iot/api/).

## Was der Provisioner für Sie tut

- **Er legt das Gerät an**, wenn es keines gibt, und fügt jede Variable aus `points` hinzu, die die SPS hat und das Gerät nicht.
- **Er hält Ihre SPS schreibgeschützt.** Jeder Tag, den er anlegt, ist schreibgeschützt, und ein Profil kann keinen als beschreibbar markieren.
- **Er legt die Alarme und den Bildschirm an**, wenn sie fehlen, und ersetzt sie nur, wenn `revision` höher ist als die, die sie erzeugt hat. Eine Änderung, die eine Person in HotLoop am Bildschirm vorgenommen hat, bleibt also erhalten, bis ein neueres Profil ausgeliefert wird.
- **Er schaut weiter nach.** Er schaut alle fünf Minuten nach, und früher nach einem Durchlauf, der nicht fertig wurde, weil die Runtime oder HotLoop noch nicht antwortete.

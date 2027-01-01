---
title: "HotLoop Edge: Edge-HMI läuft ohne WAN weiter"
description: "Stellen Sie ein Edge-HMI an die Maschine mit HotLoop Glass, OPC-UA-Server und Sparkplug B und behalten Sie jeden Messwert bei WAN-Ausfall."
sidebar:
  label: "Übersicht"
---

:::note[Edge gibt es ab Version 4.18.10]
Laden Sie das Image `ghcr.io/hotloop-io/hotloop-edge:{{hotloop}}`, gebaut für amd64, arm64 und arm/v7, oder das Chart `hotloop-edge` von `https://hotloop.io/hotloop`. Das Image ist auf amd64 etwa 68 MB und auf arm 64 MB groß, und beides lädt ohne Anmeldung. Die Quadlet-Units liegen im Verzeichnis `edge/` von [Podman Quadlet](/de/install/quadlet/), und [die Installationsseite](/de/edge/install/) führt durch jeden Weg. Das Gateway veröffentlicht seit 4.5.0 Sparkplug vom Edge nach oben. Seit 4.18.10 erledigt Edge dieselbe Aufgabe in einem eigenen kleinen Image.
:::

Ein WAN-Ausfall sollte den Bildschirm an Ihrer Maschine nie dunkel machen, und mit Edge tut er es nicht. Edge ist eine Box neben der Linie. Sie liest die Maschine und führt Ihre Regeln vor Ort aus, sodass die Linie sichtbar bleibt. Wenn die Verbindung zurückkehrt, meldet sie dem Rest des Werks, was sie gesehen hat. Jeder Schreibzugriff läuft durch dasselbe Schreib-Gate wie im übrigen HotLoop.

Es hat alles, was [IoT](/de/iot/overview/) hat, plus zwei Dinge, die am Edge zählen.

## Stellen Sie dem Bediener ein Edge-HMI vor die Nase

Sie brauchen einen Bildschirm neben der Maschine, und er muss weiterlaufen. HotLoop Glass ist ein Edge-HMI im Browser, auf jeder günstigen Box neben der Maschine. Es ist HMI-Software für Panel-PCs mit HMI-Kioskmodus. Sie binden ein Bild an ein physisches Display, und der Panelmodus öffnet es randlos. Betreiben Sie es neben Ignition Edge oder wählen Sie es als Alternative zu Ignition Edge an Standorten ohne Lizenz. [Installieren Sie HotLoop Edge auf Ihrer Box](/de/edge/install/).

## Behalten Sie jeden Messwert, wenn das WAN ausfällt

- **[Sparkplug-Veröffentlichung und Store-and-Forward](/de/edge/edge-publish/).** Edge veröffentlicht alles, was es liest, als Sparkplug-B-Edge-Node nach oben. Fällt die Verbindung aus, puffert Edge auf die Platte und spielt in Reihenfolge ab, sobald sie zurück ist. Der Historian oben erhält die Lücke aufgefüllt statt eines Lochs, solange der Ausfall in die Warteschlange passt. Die Warteschlange hat standardmäßig 64 MiB, etwa 248.000 Messwerte. Das reicht für etwa 41 Minuten bei 100 Messwerten pro Sekunde und für etwa zwei Minuten bei 2000. Danach gehen die ältesten zuerst, jeder wird gezählt, und `edgePublish.queueMaxBytes` hebt die Grenze an. Messwerte bleiben im Speicher, bis der Broker sie bestätigt, und gehen auf die Platte, wenn er ausfällt. Ein Test trennt die Verbindung unter Last, beendet den Prozess mitten im Ausfall und zählt jeden Messwert. Bei aktiver Verbindung kostet ein harter Abbruch höchstens etwa einen Abfragezyklus an Messwerten.
- **[OPC-UA-Server](/de/edge/opc-ua-server/).** Der Server ist gesichert. Ein Client schreibt ein beschreibbares Tag über Sichere Schreibzugriffe, mit derselben Scharfschaltung und Protokollierung wie jeder andere Schreibzugriff. Ihr vorhandenes SCADA sieht jedes Tag ohne neuen Treiber. Ignition 8.3.9 hat ihn durchgängig gelesen. Er läuft ab dem ersten Start auf Port 4840.

Lokale Bildschirme und Logik laufen bei unterbrochener Uplink-Verbindung weiter. Ein Test startet die echte Binärdatei gegen eine Verbindung, die alles verschluckt, und beweist es. Eine Box, die während eines WAN-Ausfalls neu startet, kommt mit ihren Bildschirmen und Alarmen hoch. Vor 4.18.10 lief sie in eine Absturzschleife, ohne Bildschirme und Alarme, bis das WAN zurückkam. HotLoop Glass ist der Ort der Bildschirme und steht in [IoT](/de/iot/dashboards/). Ein gemeinsam genutztes Panel meldet Personen per PIN oder Ausweis an, sodass jeder Schreibzugriff einen Namen trägt. Bei Inaktivität meldet es sie ab. Glass zeichnet Prozesssymbole, durch Rohrleitungen verbunden, mit Motor- und Ventil-Faceplates daneben. Die Hochleistungsansicht ist die graue ISA-101-Seite für Bediener.

## Nutzen Sie Edge an der Maschine und das Gateway über die Standorte hinweg

Edge deckt eine Box neben einer Linie ab. Flottenverwaltung, Mehrstandort-Übersichten und geplante Berichte gehören zum [Gateway](/de/gateway/overview/). Sie sind nicht Teil der Edge-Binärdatei.

## Wählen Sie die Datenbank, die zur Box passt

Edge läuft mit SQLite, PostgreSQL oder TimescaleDB aus derselben Binärdatei. Chart und Quadlet-Units nutzen standardmäßig TimescaleDB und behalten 90 Tage Verlauf, sofern Sie das nicht ändern. Im Chart ist das `database.type`, und `HOTLOOP_DB_TYPE=sqlite` stellt die Box auf eine Datei ohne Datenbank-Container. [Die Produktübersicht](/de/products/) hat die Tabelle.

## Installieren Sie Edge und halten Sie die Linie sichtbar

[Die Edge-Installationsseite](/de/edge/install/) zeigt Helm und Podman Quadlet mit den Befehlen. Der Wechsel eines Standorts auf das nächstgrößere Produkt behält jedes Gerät, Tag, jede Entität, Automatisierung, jeden Alarm, Benutzer und jede Stunde Verlauf. [Die Produktübersicht](/de/products/) nennt die Schritte. Installieren Sie Edge jetzt, und der nächste WAN-Ausfall findet Ihre Bildschirme, Alarme und Ihren Verlauf bereits auf der Box laufen.

Setzen Sie es in einem Werk ein? [HotLoop im Unternehmen nutzen](/de/business/) behandelt die Lizenz und wie Sie uns erreichen.

---
title: "HotLoop IoT: Automation auf einer Box"
description: "Betreiben Sie Entitäten, Automationen, Glass-Bildschirme, Alarme, MQTT-Erkennung und native Treiber auf einer Box. HotLoop IoT läuft mit SQLite oder Postgres."
sidebar:
  label: "Übersicht"
---

:::note[IoT ist erschienen, erstmals in 4.18.10]
Das Image ist `ghcr.io/hotloop-io/hotloop-iot:{{hotloop}}`. Es wird für amd64, arm64 und arm/v7 gebaut, etwa 63 MB auf amd64 und 58 MB auf einer günstigen Box. Das Chart ist `hotloop-iot` von `https://hotloop.io/hotloop`. Beide lassen sich ohne Anmeldung ziehen. Die Quadlet-Units liegen im Verzeichnis `iot/` von [Podman Quadlet](/de/install/quadlet/). [Installieren Sie es](/de/iot/install/). Die Seiten in diesem Abschnitt sagen, wogegen jedes Feature gelaufen ist. Folgt eine Seite `main` und nicht dem Release, sagt sie auch das.
:::

Sie wollen jeden Messwert behalten, jeden Alarm auslösen und nichts versehentlich bewegen, auf einer kleinen Box. IoT ist die Basis, auf der Edge und das Gateway gebaut sind. Es trägt die Entitäten, die Regeln, die Alarme und das eine Write Gate, das nichts umgeht. Es ist das kleinste Image der drei vollständigen Produkte. Wählen Sie IoT für ein günstiges ARM-Board, einen NUC im Schrank, smarte Steckdosen und Sensoren oder eine SPS.

[Edge](/de/edge/overview/) ist IoT plus die Maschinenebene, und das [Gateway](/de/gateway/overview/) ist Edge plus die Standortebene. Ein größeres Produkt nimmt IoT nie etwas weg, daher steckt alles auf diesen Seiten in beiden.

## Alles, was Sie in IoT bekommen

- **Entitäten und der Anlagenbaum.** Jeder Tag bekommt eine Entität mit einer ID, die sich nie ändert, aufgehängt an einem einzigen ISA-95-Baum. [Entitäten](/de/iot/entities/), [der Anlagenbaum](/de/iot/equipment/).
- **Automatisierungen, Regel-Blueprints, Skripte und Sollwert-Rezepte.** Regeln, die beim Speichern kompiliert werden, benannte Abläufe und Sollwertsätze, die durch das Schreib-Gate gehen. [Automatisierungen](/de/iot/automations/), [Regel-Blueprints](/de/iot/blueprints/), [Skripte](/de/iot/scripts/), [Sollwert-Rezepte](/de/iot/recipes/).
- **Helfer, das Logbuch und die Sonne.** Die Werte, die Ihren Leuten gehören, eine einzige Zeitleiste von allem, was passiert ist, und der Sonnenaufgang, auf der Box berechnet. [Helfer](/de/iot/helpers/), [Logbuch](/de/iot/logbook/), [die Sonne](/de/iot/sun/).
- **Glass, Benachrichtigungen und Agentenzugriff.** Glass-Bildschirme werden pro Rolle gebaut, und Alarme melden sich auf einem Handy. Ein Agent liest die Anlage und berührt nur, was Sie scharf geschaltet haben. [HotLoop Glass](/de/iot/dashboards/), [Benachrichtigungen](/de/iot/notifications/), [Agentenzugriff](/de/iot/mcp/).
- **Jeder native Treiber (eine CODESYS-Runtime nach Symbolname und OPC UA PubSub über UADP inklusive), MQTT mit Discovery und ein eingebetteter Broker.** [Native Treiber](/de/iot/protocols/), [der Broker](/de/iot/broker/), [MQTT-Discovery](/de/iot/mqtt-discovery/), [Netzwerk-Discovery](/de/iot/network-discovery/).
- **Geräte, die direkt anschließen, und Importe aus dem, was Sie heute betreiben.** Serielle und Textgeräte, Arduino-Boards, ONVIF-Kameras und Shelly-Geräte werden zu Tags, ohne Cloud dazwischen. Eine Home-Assistant-Sicherung und ein Ignition-Perspective-Projekt kommen als Regeln, Skripte und Glass-Bildschirme herüber. Die eigenen Alarme einer CODESYS-SPS landen in der Alarmliste. [Serielle und Textgeräte](/de/iot/serial-protocols/), [Arduino](/de/iot/firmata/), [ONVIF-Kameras](/de/iot/onvif/), [Shelly](/de/iot/shelly/), [das Home-Paket](/de/iot/home-pack/), [Home-Assistant-Import](/de/iot/home-assistant-import/), [Perspective-Import](/de/iot/perspective-import/), [CODESYS-Alarme](/de/iot/codesys-alarms/).
- **UniFi, nur lesend, bis Sie einen Befehl scharf schalten,** und **Historie in Ihre eigene Datenbank oder einen Kafka-Broker geschrieben.** UniFi liest das Netzwerk. Die wenigen Punkte, die Befehle sind (eine Locate-LED, ein Neustart, ein PoE-Power-Cycle, ein WLAN ein oder aus, eine Client-Sperre), tun nichts, bis jemand dieses Tag als beschreibbar markiert. [UniFi](/de/iot/unifi/), [Historian-Ziele](/de/iot/historian-targets/).
- **Wetter, Energie, Bildschirme, die mitreisen, und dreizehn weitere Sprachen.** Eine Dachstation ist eine Entität. Ein Zähler ist ein Tag, das als verbrauchte Energie gelesen wird, in 15-Minuten-Eimern mit Tarif und Leistungspreis gehalten. Ein Glass-Bildschirm wird in eine Datei exportiert und in eine andere Installation importiert. Eine CODESYS-Visualisierung kommt als Bildschirm herein. Die Weboberfläche spricht Englisch und dreizehn weitere Sprachen. [Energie](/de/iot/energy/), [Wetter](/de/iot/weather/), [Bildschirmdateien](/de/iot/screen-file/), [CODESYS-Bildschirmimport](/de/iot/codesys-screen-import/), [Sprachen](/de/iot/languages/).
- **Benutzer, Sicherungen und Migrationen, die nur hinzufügen.** [Authentifizierung](/de/iot/authentication/), [Sicherungen](/de/iot/backup/), [Migrationen](/de/iot/migrations/) und [die HTTP-API](/de/iot/api/).

[Das Schreib-Gate](/de/gateway/write-gate/) ist die eine Seite, die Sie lesen sollten, bevor ein echtes Werk etwas davon sieht. Es gilt für jedes Produkt.

## IoT bleibt klein: Maschinen- und Standortebene leben in Edge und im Gateway

Edge und das Gateway tragen den OPC-UA-Server und das Sparkplug-Publishing mit Store-and-Forward. Sie tragen auch Flotte, Mehrstandort und geplante Berichte. Nichts davon ist in IoT abgeschaltet, denn nichts davon steckt in der Binärdatei. Keine Umgebungsvariable und kein schlechter Tag kann es einschalten. Die API behält trotzdem jede Route, und eine Route für etwas, das IoT nicht hat, antwortet mit `404` und nennt das Produkt, das es hat.

## SQLite oder PostgreSQL für Ihre Box wählen

IoT läuft mit SQLite oder PostgreSQL. Das Chart und die Quadlet-Units betreiben standardmäßig PostgreSQL 17 mit 30 Tagen Historie. `HOTLOOP_DB_TYPE=sqlite` legt alles auf eine Datei, ganz ohne Datenbank-Container. Im Chart ist das `database.type`, und wer beim IoT-Chart `timescaledb` verlangt, lässt die Installation scheitern. Der Wechsel zu einer anderen Datenbank ist eine Sicherung und eine Wiederherstellung. [Die Produktübersicht](/de/products/) hat die Tabelle, und [Sicherungen](/de/iot/backup/) hat die Wiederherstellung.

## Mit Helm oder Podman Quadlet installieren

Die zwei Wege sind dieselben wie beim Rest der Produktlinie. [Die IoT-Installationsseite](/de/iot/install/) hat die Befehle für beide. Die Boxen folgen `:stable` und aktualisieren sich selbst, und [diese Seite](/de/install/auto-update/) sagt, was passiert, wenn ein Update nicht startet.

[Richten Sie eine kostenlose Demo ein](https://hotloop.io/free-demo/) und lesen Sie Ihr erstes Gerät noch in derselben Stunde.

Setzen Sie es in einem Werk ein? [HotLoop im Unternehmen nutzen](/de/business/) behandelt die Lizenz und wie Sie uns erreichen.

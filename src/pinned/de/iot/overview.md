---
title: "HotLoop IoT im Überblick"
description: "HotLoop IoT ist die Automatisierungsbasis: Entitäten, Automationen, Glass-Bildschirmseiten, Alarme, MQTT, native Treiber, in Go, mit SQLite oder Postgres."
sidebar:
  label: "Übersicht"
---

:::note[IoT ist erschienen, erstmals in 4.18.10]
Das Image ist `ghcr.io/hotloop-io/hotloop-iot:{{hotloop}}`, gebaut für amd64, arm64 und arm/v7, etwa 31 MB auf amd64 und 29 MB auf einem Board, und das Chart ist `hotloop-iot` von `https://hotloop.io/hotloop`. Beides lässt sich ohne Anmeldung laden. Die Quadlet-Units liegen im Verzeichnis `iot/` von [Podman Quadlet](/de/install/quadlet/). [Installieren Sie es](/de/iot/install/). Die Seiten dieses Abschnitts sagen, wogegen jede Funktion gelaufen ist, und wo eine Seite `main` folgt und nicht dem Release, sagen sie auch das.
:::

IoT ist die Basis, auf der Edge und das Gateway gebaut sind. Wenn die Box vor Ihnen ein Board ist, ein NUC im Schrank, ein Regal voller smarter Steckdosen und Sensoren oder eine SPS auf einer Werkbank, ist das hier das richtige Produkt. Es ist das kleinste Image der drei vollständigen Produkte und trägt trotzdem alles, was HotLoop nützlich macht: die Entitäten, die Regeln, die Alarme und das eine Schreib-Gate, das nichts umgeht.

Ein größeres Produkt nimmt ihm nie etwas weg. [Edge](/de/edge/overview/) ist IoT plus die Maschinenebene. Das [Gateway](/de/gateway/overview/) ist Edge plus die Standortebene. Alles auf diesen Seiten steckt in beiden.

## Was IoT hat

- **Entitäten und der Anlagenbaum.** Jeder Tag bekommt eine Entität mit einer ID, die sich nie ändert, aufgehängt an einem einzigen ISA-95-Baum. [Entitäten](/de/iot/entities/), [der Anlagenbaum](/de/iot/equipment/).
- **Automatisierungen, Regel-Blueprints, Skripte und Sollwert-Rezepte.** Regeln, die beim Speichern kompiliert werden, benannte Abläufe und Sollwertsätze, die durch das Schreib-Gate gehen. [Automatisierungen](/de/iot/automations/), [Regel-Blueprints](/de/iot/blueprints/), [Skripte](/de/iot/scripts/), [Sollwert-Rezepte](/de/iot/recipes/).
- **Helfer, das Logbuch und die Sonne.** Die Werte, die Ihren Leuten gehören, eine einzige Zeitleiste von allem, was passiert ist, und der Sonnenaufgang, auf der Box berechnet. [Helfer](/de/iot/helpers/), [Logbuch](/de/iot/logbook/), [die Sonne](/de/iot/sun/).
- **Glass, Benachrichtigungen und Agentenzugriff.** HotLoop-Glass-Bildschirmseiten, nach Rolle aufgebaut, Alarme, die ein Telefon melden, und ein Agent, der die Anlage lesen und nur anfassen kann, was Sie scharf geschaltet haben. [HotLoop Glass](/de/iot/dashboards/), [Benachrichtigungen](/de/iot/notifications/), [Agentenzugriff](/de/iot/mcp/).
- **Jeder native Treiber (eine CODESYS-Runtime nach Symbolname und OPC UA PubSub über UADP inklusive), MQTT mit Discovery und ein eingebetteter Broker.** [Native Treiber](/de/iot/protocols/), [der Broker](/de/iot/broker/), [MQTT-Discovery](/de/iot/mqtt-discovery/), [Netzwerk-Discovery](/de/iot/network-discovery/).
- **Geräte, die direkt andocken, und Importe aus dem, was Sie heute einsetzen.** Serielle und Textgeräte, Arduino-Platinen, ONVIF-Kameras und Shelly-Geräte werden zu Tags, ohne Cloud dazwischen. Eine Home-Assistant-Sicherung und ein Ignition-Perspective-Projekt kommen als Regeln, Skripte und Glass-Bildschirmseiten herüber, und die eigenen Alarme einer CODESYS-SPS landen in der Alarmliste. [Serielle und Textgeräte](/de/iot/serial-protocols/), [Arduino](/de/iot/firmata/), [ONVIF-Kameras](/de/iot/onvif/), [Shelly](/de/iot/shelly/), [das Home-Paket](/de/iot/home-pack/), [Home-Assistant-Import](/de/iot/home-assistant-import/), [Perspective-Import](/de/iot/perspective-import/), [CODESYS-Alarme](/de/iot/codesys-alarms/).
- **UniFi, nur lesend, bis Sie einen Befehl scharf schalten,** und **Verlauf, der in Ihre eigene Datenbank oder an einen Kafka-Broker geschrieben wird.** UniFi liest das Netzwerk, und die wenigen Punkte, die Befehle sind (eine Orts-LED, ein Neustart, ein PoE-Stromzyklus, ein WLAN an oder aus, eine Client-Sperre), tun nichts, bis jemand diesen Tag als beschreibbar markiert. [UniFi](/de/iot/unifi/), [Historian-Ziele](/de/iot/historian-targets/).
- **Wetter, Energie, Bildschirme, die mitreisen, und dreizehn weitere Sprachen.** Eine Dachstation ist eine Entität. Ein Zähler ist ein Tag, der als verbrauchte Energie gelesen wird, in 15-Minuten-Intervallen mit Tarif und Leistungspreis abgelegt. Eine Glass-Bildschirmseite wird in eine Datei exportiert und in eine andere Installation importiert, und eine CODESYS-Visualisierung wird als Bildschirm importiert. Die Weboberfläche spricht Englisch und dreizehn weitere Sprachen. [Energie](/de/iot/energy/), [Wetter](/de/iot/weather/), [Bildschirmdateien](/de/iot/screen-file/), [CODESYS-Bildschirmimport](/de/iot/codesys-screen-import/), [Sprachen](/de/iot/languages/).
- **Benutzer, Sicherungen und Migrationen, die nur hinzufügen.** [Authentifizierung](/de/iot/authentication/), [Sicherungen](/de/iot/backup/), [Migrationen](/de/iot/migrations/) und [die HTTP-API](/de/iot/api/).

[Das Schreib-Gate](/de/gateway/write-gate/) ist die eine Seite, die Sie lesen sollten, bevor ein echtes Werk etwas davon sieht. Es gilt für jedes Produkt.

## Was es nicht hat

Keinen OPC-UA-Server, keine Sparkplug-Veröffentlichung mit Store and Forward, keine Flotte, kein Multi-Standort, keine geplanten Berichte. In IoT sind sie nicht ausgeschaltet, sie sind nicht im Binary, also kann keine Umgebungsvariable und kein schlechter Tag sie einschalten. Die API behält trotzdem jede Route, und eine Route für etwas, das IoT nicht hat, antwortet mit `404` und nennt das Produkt, das es hat.

## Datenbanken

SQLite oder PostgreSQL. Das Chart und die Quadlet-Units betreiben standardmäßig PostgreSQL 17 mit 30 Tagen Verlauf, und `HOTLOOP_DB_TYPE=sqlite` stellt alles auf eine Datei ganz ohne Datenbank-Container. Im Chart ist das `database.type`, und `timescaledb` vom IoT-Chart zu verlangen, lässt die Installation fehlschlagen. Der Wechsel auf eine andere Datenbank ist eine Sicherung und eine Wiederherstellung. [Die Produktübersicht](/de/products/) hat die Tabelle, und [Sicherungen](/de/iot/backup/) hat die Wiederherstellung.

## Installation

Helm oder Podman Quadlet, dieselben zwei Wege wie beim Rest der Produktreihe, und [die IoT-Installationsseite](/de/iot/install/) hat die Befehle für beide. Die Boxen folgen `:stable` und aktualisieren sich selbst, und [diese Seite](/de/install/auto-update/) sagt, was passiert, wenn ein Update nicht starten kann.

Setzen Sie es in einem Werk ein? [HotLoop im Unternehmen nutzen](/de/business/) behandelt die Lizenz und wie Sie uns erreichen.

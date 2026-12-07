---
title: "HotLoop-Roadmap"
description: "Was HotLoop core heute bietet und was als Nächstes kommt: Treiber, Glass-Bildschirme, Edge, Flottenverwaltung und OPC UA PubSub."
---

HotLoop core ist IoT, Edge, Gateway und Edge Relay: ein Code, eine Version, ein Release für alle vier. Alles unter Heute enthalten ist heute im Paket. Als Nächstes sagt, was jeder Punkt tun wird, sobald er da ist.

Die anderen Linien haben eigene Roadmaps: <a href="/de/flow/roadmap/">Flow</a>, <a href="/de/cascade/roadmap/">Cascade</a>, <a href="/de/codesys/roadmap/">HotLoop for CODESYS</a> und <a href="/de/transmitter/roadmap/">Transmitter</a>. Die <a href="/de/products/">Produktpalette</a> zeigt alle acht nebeneinander.

## Heute enthalten

- **Neunzehn native Treiber in einem Programm.** OPC UA, Modbus TCP/RTU, MQTT und Sparkplug B, EtherNet/IP, S7comm, MTConnect, HTTP und REST, UniFi Network, SNMP, BACnet/IP, CODESYS, OPC UA PubSub, Shelly, Firmata, ONVIF, UniFi Protect, UniFi Access, Text- und serielle Protokolle und Box health. Kein Plugin zu installieren und kein Treiberpaket zu kaufen.
- **Ein Anlagenbaum mit einer Entität für jedes Tag.** Ein ISA-95-Baum, IDs, die sich nie ändern, und Motoren, Ventile und PID-Regler, gebaut aus den Tags, die sie wirklich sind, sodass sich Regeln, Bildschirme und Agenten wie die Anlage lesen.
- **Helfer, Skripte, Sollwert-Rezepte, Regel-Blueprints und das Logbuch.** Regeln, die beim Speichern kompiliert werden, benannte Abläufe, ein Produktwechsel als ein geprüfter und zurückgelesener Schritt, eine Zeitleiste von allem, was passiert ist, und die Sonne, auf der Box berechnet.
- **Glass-Bildschirme für Panel, Wand und Telefon.** Bildschirme pro Rolle, Prozesssymbole mit Rohren verbunden, die Hochleistungsansicht, Anmeldung per PIN oder Badge an gemeinsam genutzten Panels, CODESYS-Bildschirme als Glass-Bildschirme importiert und Bildschirmdateien, die zwischen Installationen wandern.
- **Geführte Integrationen und Discovery.** ESPHome-, Zigbee2MQTT-, Tasmota- und Shelly-Geräte über MQTT und Geräte, die sich per mDNS, SSDP und DHCP melden. Alles kommt schreibgeschützt an, bis Sie es scharf schalten.
- **Energie, Wetter und Alarmmeldung.** Zähler, gelesen als Energie mit Tarifen und Leistungspreisen, eine Dachstation als eine Entität und ISA-18.2-Alarme, die ein Telefon melden.
- **UniFi, Lesen und Befehle.** Network, Protect, Access und Strom. Clients über die MAC erkannt, eine OT-Überwachung, die bei allem Neuen alarmiert, Port-Stromzyklen mit Pause und geschützten Uplinks und ein Selbstheilungs-Blueprint, der den Port eines stummen Geräts einmal zyklisiert und dann alarmiert.
- **Historian-Ziele.** Verlauf, geschrieben in Ihre eigene Datenbank oder als Kafka-Ereignisstrom hinaus.
- **OPC UA PubSub.** Abonnieren und Veröffentlichen über UADP, mit signierten und verschlüsselten Nachrichten, auch über einen Multicast-Router.
- **Interoperabilität mit Ignition.** OPC UA in beide Richtungen gelesen mit Ignition 8.3.9 über einen gesicherten Kanal.
- **Edge.** Ein OPC-UA-Server für das SCADA, das Sie schon haben, und Sparkplug-Publishing mit Store-and-Forward, das die Anlage bei ausgefallener Verbindung weiterlaufen lässt.
- **Edge Relay und Flottenverwaltung.** Ein kleiner Weiterleiter ohne Datenbank und ohne Bildschirm und ein Gateway, das jedes registrierte Relay verfolgt und steuert.
- **Agentenzugriff.** Mehr als 170 Werkzeuge, mit denen ein Agent die Anlage liest und nur anfasst, was Sie scharf geschaltet haben, über Safe writes.
- **Safe updates und Safe writes.** Boxen folgen `:stable` und rollen sich selbst zurück, wenn ein Update nicht startet, und jeder Schreibzugriff läuft durch ein Gate mit Prüfspur.

## Als Nächstes

- **Rotierende Schlüssel für OPC UA PubSub.** Ein Security Key Service, damit signierte und verschlüsselte PubSub-Schlüssel rotieren, statt statisch zu bleiben.
- **PubSub mit Siemens und Beckhoff.** Array- und Strukturfelder in dem, was HotLoop veröffentlicht, gesendete und beantwortete Discovery-Anfragen und Läufe gegen Siemens- und Beckhoff-Publisher.
- **Schalter im Einstellungsbildschirm.** Schalten Sie den OPC-UA-Server, Store-and-Forward, den MQTT-Broker und Backups unter Einstellungen ein oder aus, sehen Sie, ob jeder läuft, und behalten Sie die Wahl über jeden Neustart und jedes Update, in allen 14 Sprachen.
- **OPC UA mit mehr Servern.** KEPServerEX, WinCC, Siemens und Beckhoff, jeder Lauf veröffentlicht.
- **Berichte dort, wo Sie sie lesen.** Zustellung über echte Mailanbieter, in Excel und Google Sheets und im Browser eines Telefons.

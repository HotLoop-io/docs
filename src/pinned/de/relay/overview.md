---
title: "HotLoop Relay: Ausfälle nachfüllen"
description: "Fragen Sie Maschinen von einer kleinen Box ab, leiten Sie jeden Messwert per Sparkplug B weiter und puffern Sie bei Uplink-Ausfall auf Platte, ohne Datenbank."
sidebar:
  label: "Übersicht"
---

Ein Uplink, der um 3 Uhr nachts ausfällt, sollte nie ein Loch in Ihrem Verlauf hinterlassen. HotLoop Relay ist der Knoten ohne Oberfläche, der es auffüllt. Er sitzt auf einer kostengünstigen Box oder einem kleinen Industrie-PC neben den Maschinen. Er fragt sie mit denselben Treibern ab wie das Gateway und leitet jeden Messwert per Sparkplug B an ein Gateway mit einer echten Datenbank weiter. Fällt der Uplink aus, puffert das Relay auf der Platte und spielt nach der Rückkehr der Verbindung ab. Der Historian oben bekommt den Ausfall nachgefüllt, solange der Ausfall in die Warteschlange passt. Die Warteschlange ist standardmäßig auf 64 MiB begrenzt. Ein Relay bindet keine Datenbank, keinen Webserver, keine Automatisierungs-Engine und kein Entitätsregister ein, und ein Test prüft die Abhängigkeiten der Binärdatei.

Das aktuelle Release ist {{hotloop}}. Das Image ist `ghcr.io/hotloop-io/hotloop-relay:{{hotloop}}`, gebaut für amd64, arm64 und arm/v7, etwa 20 MB groß und ohne Login ladbar. Eine kostengünstige 32-Bit-ARM-Box oder eine 32-Bit-Debian-Installation ist genau die Box, auf der ein Relay landet. Das Chart heißt `hotloop-relay` und kommt von `https://hotloop.io/hotloop`. 4.16.0 war das erste Release, das es veröffentlichte, und arm/v7 kam mit 4.18.10.

Das Relay teilt die Versionsnummer mit dem Gateway. Ein Release geht nicht raus, wenn nicht beide Charts die Version des Tags tragen. Auch die Quadlet-Unit muss `:stable` folgen. Das Relay bekommt also mit jedem Release eine neue Version, egal ob sich sein Code geändert hat. Sie fragen nach einer einzigen Versionsnummer, und ein Relay-Chart kann nie auf ein Image zeigen, das niemand hochgeladen hat. [Installieren Sie HotLoop Relay](/de/relay/install/).

Sie aktualisieren ein Relay? [Upgrade ab 4.18.10](/de/gateway/upgrading/#quadlet-und-das-relay) enthält den Teil für das Relay.

## Ein Relay bindet nur ein, was es zum Abfragen und Weiterleiten braucht

Das Relay ist eine eigene Binärdatei und kein kleineres Gateway mit abgeschalteten Optionen. Es bindet nie die Datenbank, die Web-Oberfläche samt Authentifizierung, die Automatisierungs-Engine, das Entitätsregister oder MCP ein. Der Test `TestEdgeRelayDoesNotImportGatewayOnlyPackages` fragt `go list -deps`, was die Binärdatei einbindet, und schlägt fehl, wenn eines davon über ein gemeinsames Paket hereinkommt. Im Gateway versteckt sich kein Relay-Modus. Ein Modus ist ein Schalter, und eine falsche Umgebungsvariable auf einer unbeaufsichtigten Box kann einen Schalter umlegen. Ein Paket, das nie eingebunden wurde, lässt sich nicht einschalten.

Schreibvorgänge, Bildschirme und Agentenantworten brauchen eine angemeldete Person, der man die Aktion zuordnen kann. Ein Relay hat keine Benutzer, also liest und leitet es weiter, und das ist seine ganze Aufgabe.

Die Konfiguration kommt aus einer JSON-Datei auf der Box, die Geräte und Tags enthält. Das Gateway kann außerdem eine Gerätedatei über die Broker-Verbindung schicken, die das Relay ohnehin nach außen aufbaut. Dieser Push wird live angewendet. Das Relay lauscht nie auf eine neue Konfiguration aus dem Netz.

## Abfragen, weiterleiten und überleben von einer kleinen Box aus

- **Fragt ab** mit der eigenen Engine des Gateways. Das heißt dieselben Worker, dieselbe Wiederverbindung mit Backoff und alle zwanzig Treiber des Gateways, von OPC UA und Modbus bis BACnet/IP, CODESYS, SNMP und der UniFi-Familie. Seit 4.18.10 hört es auch MQTT-Broker ab, die Sie in der Gerätedatei nennen, und liest, was sich dort meldet (ESPHome, Zigbee2MQTT, Tasmota, Shelly). Nichts davon, was es entdeckt, lässt sich scharfstellen, denn ein Relay hat überhaupt keinen Schreibpfad. Seit 4.17.0 fragt es auch eine UniFi-Konsole ab, nur lesend. Es liest die Tags, die seine Gerätedatei deklariert, und nur die Client-Zahlen pro Netz, ohne OT-Überwachung. Ein im Gateway behobener Treiberfehler ist auch hier behoben.
- **Leitet weiter** als Sparkplug-B-Edge-Node, mit Births, Sequenznummern und Deaths, wie die Spezifikation es verlangt, sodass eine Wiederverbindung den Knoten genau einmal ankündigt.
- **Überlebt den Ausfall der Verbindung.** Messwerte landen in einer einzigen Datei auf der Platte. Kehrt der Broker zurück, leert sich die Warteschlange, bevor ein Live-Messwert hinausgeht, der älteste zuerst. Jeder wiedergegebene Messwert trägt `is_historical`, sodass der Host oben eine Wiedergabe nie mit dem aktuellen Wert des Tags verwechselt. Die Zustellung ist mindestens einmal, also verträgt, was sie verarbeitet, ein Duplikat nach einem Absturz mitten in der Wiedergabe.
- **Bemisst seine Warteschlange nach Ihrem Ausfall.** Die Standardgrenze ist 64 MiB, etwa 248.000 Messwerte, also etwa zwei Minuten bei 2.000 Messwerten pro Sekunde. Bemessen Sie sie nach Ihrer eigenen Rate. Ein Messwert braucht bei kurzen Tag-Namen etwa 240 Byte, gemessen an derselben Warteschlange in Edge 4.21.1. Über der Grenze werden die ältesten Messwerte verworfen und gezählt. Setzen Sie `0` für keine Grenze, und ein ausreichend langer Ausfall füllt das Volume. [Installation](/de/relay/install/) sagt, wie Sie es einstellen.
- **Antwortet an zwei schreibgeschützten Endpunkten** auf Port 8081, damit das Monitoring die Box ohne Login sieht: `/healthz` (der Prozess läuft) und `/status` (Gerätezahl je Verbindungszustand, Tag-Zahl, Warteschlangentiefe, einkompilierte Protokolle, Broker-Verbindung, Version, Image-Digest, Update-Modus und welche Gerätedatei läuft und welche abgelehnt wurde). Sie liefern keine Tag-Werte, keine Adressen und keine Konfiguration. Beide sind unauthentifiziert. Es gibt keine Benutzerdatenbank, an die man einen Login hängen könnte, und ein gemeinsames Token bringt keinen echten Schutz. Halten Sie sie hinter demselben Perimeter wie die Box.
- **Nimmt Befehle von einem Gateway an.** Registrieren Sie ein Relay in der Flottenverwaltung des Gateways, über die API oder MCP. Das Gateway verfolgt es anhand seiner Births und Deaths. Es kann ein Rebirth, einen Neustart, eine neue Gerätedatei oder die Freigabe eines zurückgehaltenen Updates senden. Eine gepushte Gerätedatei wird live ohne Neustart angewendet. Ein Neustart ist ein eigener Befehl. Er trennt die Broker-Sitzung des Relays und jede Gerätesitzung, die es hält, und eine Box, die monatelang läuft, sollte das nicht tun müssen, nur um eine Konfigurationsänderung zu übernehmen.

## Wer es steuern darf

Das Gateway prüft die Berechtigungen an seiner API. `fleet.rebirth` deckt ein Rebirth ab, und `fleet.restart`, `fleet.update` und `fleet.config` decken einen Neustart, eine Update-Freigabe und einen Push ab, alle nur für Administratoren. Die Befehle laufen dann über den Broker. Wer auf das Sparkplug-NCMD-Topic des Relays oder auf `hotloop/edge-relay-config/#` veröffentlichen kann, kann genau das tun, was das Gateway tut.

Sperren Sie den Broker also ab. Seine ACL lässt nur die eigenen Zugangsdaten des Gateways NCMD und das Konfigurations-Topic veröffentlichen. Schalten Sie TLS am Broker ein, bevor Sie eine Gerätedatei mit Passwörtern pushen. Ein Push wird als Retained veröffentlicht, sodass jeder, der dieses Topic abonnieren kann, jede Zugangsdaten-Angabe der Datei lesen kann.

## Erprobt mit echten Brokern und echten Geräten

Das Relay lief Ende zu Ende gegen einen echten Mosquitto-Broker. Ein Messwert ging durch die ganze Binärdatei und kam bei einem einfachen MQTT-Abonnenten als korrekt bewertetes Sparkplug-B-NDATA an. Flottenbefehle und Konfigurations-Push liefen gegen einen echten Broker, auch ein Push, der schon vor dem Start des Relays retained war.

Die Live-Anwendung lief gegen echte Modbus-TCP- und OPC-UA-Geräte. Ein Push fügt ein Gerät hinzu, entfernt eines, ändert ein weiteres und lässt ein viertes in Ruhe. Das Gerät, das sich nicht änderte, sieht kein NDEATH und keine abgebrochene Sitzung. Eine Änderung, die angewendet wird, während der Broker abgeschnitten ist, leert danach die ganze Warteschlange, auch wenn sich Messwerte stauen.

Auch Updates liefen. Das umfasst das Rollback der Quadlet-Unit und das optionale Zurückhalten, mit einem echten Update, das zurückgehalten wurde, während das Relay unberührt lief, und dann auf Freigabe übernommen wurde. Unter Podman 4.9 setzt die Unit `--sdnotify=healthy` selbst, sodass ein totes Update nie als Erfolg gemeldet wird.

Diese Binärdatei lief auf Bare Metal (2026-11-17). Ihre Treiber für OPC UA, Modbus, EtherNet/IP und S7comm sind derselbe Code, den das Gateway ausführt.

Installieren Sie HotLoop Relay, und Ihr nächster Uplink-Ausfall hinterlässt einen aufgefüllten Verlauf statt eines Lochs: [installieren Sie es auf einer Box neben Ihren Maschinen](/de/relay/install/). Betreiben Sie es in einer Anlage? [HotLoop im Unternehmen nutzen](/de/business/) erklärt Lizenzierung und wie Sie uns erreichen.

## Nutzen Sie das Relay kostenlos unter der HotLoop Source License

Das Relay steht unter dem HotLoop Source License Agreement 1.0, wie jedes HotLoop-Produkt. Unter dem HotLoop Source License Agreement 1.0 ist es kostenlos nutzbar und der Quellcode ist verfügbar. Jede Version wird vier Jahre nach ihrer Veröffentlichung zu AGPL-3.0 oder später. Die Nutzung zu Hause ist kostenlos, ebenso die Nutzung durch Schulen, gemeinnützige Organisationen und Behörden für ihren eigenen Betrieb. [Die Lizenzseite](/de/license/) hat den Text.

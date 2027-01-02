---
title: "HotLoop Relay: Ausfälle nachfüllen"
description: "Fragen Sie Maschinen von einer kleinen Box ab, leiten Sie jeden Messwert per Sparkplug B weiter und puffern Sie bei Uplink-Ausfall auf Platte, ohne Datenbank."
sidebar:
  label: "Übersicht"
---

Ein Uplink, der um 3 Uhr nachts ausfällt, sollte nie ein Loch in Ihrem Verlauf hinterlassen. HotLoop Relay ist der kopflose Knoten, der es auffüllt. Er sitzt auf einer günstigen Box oder einem kleinen Industrie-PC neben den Maschinen. Er fragt sie mit den eigenen Treibern des Gateways ab. Dann leitet er jeden Messwert über Sparkplug B an ein Gateway weiter, das eine echte Datenbank hat. Fällt der Uplink aus, stellt das Relay auf die Platte in die Warteschlange und spielt nach, wenn die Verbindung zurückkehrt. Der Historian auf der anderen Seite bekommt den Ausfall nachgefüllt, solange der Ausfall in die Warteschlange passt. Die Warteschlange ist standardmäßig auf 64 MiB begrenzt. Ein Relay bindet keine Datenbank, keinen Webserver, keine Automatisierungs-Engine und kein Entitätsregister ein. Ein Test prüft die Abhängigkeiten der Binärdatei.

Das aktuelle Release ist {{hotloop}}. Das Image ist `ghcr.io/hotloop-io/hotloop-relay:{{hotloop}}`, gebaut für amd64, arm64 und arm/v7, etwa 20 MB groß und ohne Login zu ziehen. Auf einer günstigen 32-Bit-ARM-Box oder einer 32-Bit-Debian-Installation landet ein Relay. Das Chart ist `hotloop-relay` von `https://hotloop.io/hotloop`. 4.16.0 war das erste Release, das es veröffentlichte, und arm/v7 kam mit 4.18.10.

Das Relay teilt die Versionsnummer mit dem Gateway. Ein Release geht nicht raus, wenn nicht beide Charts die Version des Tags tragen. Auch die Quadlet-Unit muss `:stable` folgen. Das Relay bekommt also mit jedem Release eine neue Version, egal ob sich sein Code geändert hat. Sie fragen nach einer einzigen Versionsnummer, und ein Relay-Chart kann nie auf ein Image zeigen, das niemand hochgeladen hat. [Installieren Sie HotLoop Relay](/de/relay/install/).

Sie aktualisieren ein Relay? [Upgrade ab 4.18.10](/de/gateway/upgrading/#quadlet-und-das-relay) enthält den Teil für das Relay.

## Ein Relay bindet nur ein, was es zum Abfragen und Weiterleiten braucht

Das Relay ist eine eigene Binärdatei und kein kleineres Gateway mit ausgeschalteten Optionen. Es bindet nie die Datenbank, die Weboberfläche samt Authentifizierung, die Automatisierungs-Engine, das Entitätsregister oder MCP ein. Jeder Build wird geprüft, damit keines dieser Pakete über ein gemeinsames hineinrutscht. Im Gateway versteckt sich kein Relay-Modus. Ein Modus ist ein Schalter, und eine falsche Umgebungsvariable auf einer unbeaufsichtigten Box kann einen Schalter umlegen. Ein Paket, das nie eingebunden wurde, lässt sich nicht einschalten.

Schreibvorgänge, Bildschirme und Agentenantworten brauchen eine angemeldete Person, der man die Aktion zuordnen kann. Ein Relay hat keine Benutzer, also liest und leitet es weiter, und das ist seine ganze Aufgabe.

Die Konfiguration kommt aus einer JSON-Datei auf der Box, die Geräte und Tags enthält. Das Gateway kann außerdem eine Gerätedatei über die Broker-Verbindung schicken, die das Relay ohnehin nach außen aufbaut. Dieser Push wird live angewendet. Das Relay lauscht nie auf eine neue Konfiguration aus dem Netz.

## Abfragen, weiterleiten und überleben von einer kleinen Box aus

- **Fragt ab** mit der eigenen Engine des Gateways. Das heißt dieselben Worker und dieselbe Wiederverbindung mit Backoff. Es heißt auch alle einundzwanzig Treiber des Gateways, von OPC UA und Modbus bis BACnet/IP, CODESYS, SNMP und der UniFi-Familie. Seit 4.18.10 hört es auch MQTT-Broker ab, die Sie in der Gerätedatei nennen. Es liest, was sich dort meldet (ESPHome, Zigbee2MQTT, Tasmota, Shelly). Nichts davon, was es entdeckt, lässt sich scharfstellen, denn ein Relay hat überhaupt keinen Schreibpfad. Seit 4.17.0 fragt es auch eine UniFi-Konsole ab, nur lesend. Es liest die Tags, die seine Gerätedatei deklariert, und nur die Client-Zahlen pro Netz, ohne OT-Überwachung. Ein im Gateway behobener Treiberfehler ist auch hier behoben.
- **Leitet weiter** als Sparkplug-B-Edge-Knoten. Births, Sequenznummern und Deaths folgen der Spezifikation, sodass eine Wiederverbindung den Knoten genau einmal ankündigt.
- **Überlebt den Ausfall der Verbindung.** Messwerte landen in einer einzigen Datei auf der Platte. Kehrt der Broker zurück, leert sich die Warteschlange, bevor ein Live-Messwert hinausgeht, der älteste zuerst. Jeder wiedergegebene Messwert trägt `is_historical`, sodass der Host oben eine Wiedergabe nie mit dem aktuellen Wert des Tags verwechselt. Die Zustellung ist mindestens einmal, also verträgt, was sie verarbeitet, ein Duplikat nach einem Absturz mitten in der Wiedergabe.
- **Bemisst seine Warteschlange nach Ihrem Ausfall.** Die Standardgrenze ist 64 MiB, etwa 248.000 Messwerte, also etwa zwei Minuten bei 2.000 Messwerten pro Sekunde. Bemessen Sie sie nach Ihrer eigenen Rate. Ein Messwert braucht bei kurzen Tag-Namen etwa 240 Byte, gemessen an derselben Warteschlange in Edge 4.21.1. Über der Grenze werden die ältesten Messwerte verworfen und gezählt. Setzen Sie `0` für keine Grenze, und ein ausreichend langer Ausfall füllt das Volume. [Installation](/de/relay/install/) sagt, wie Sie es einstellen.
- **Beantwortet zwei nur lesende Endpunkte** auf Port 8081, sodass das Monitoring die Box ohne Login sieht. `/healthz` sagt, dass der Prozess läuft. `/status` gibt Gerätezahlen nach Verbindungszustand, Tag-Zahl, Warteschlangentiefe und einkompilierte Protokolle. Es gibt auch die Broker-Verbindung, Version, Image-Digest und den Update-Modus. Es sagt, welche Gerätedatei läuft und welche abgelehnt wurde. Sie geben keine Tag-Werte, keine Adressen und keine Konfiguration zurück. Beide sind nicht authentifiziert. Es gibt keine Benutzerdatenbank, an die man ein Login hängen könnte, und ein gemeinsames Token bringt keinen echten Schutz. Halten Sie sie hinter demselben Perimeter wie die Box.
- **Nimmt Befehle von einem Gateway entgegen.** Registrieren Sie ein Relay in der Flottenverwaltung des Gateways, über die API oder MCP. Das Gateway verfolgt es anhand seiner Births und Deaths. Es kann ein Rebirth senden, einen Neustart, eine neue Gerätedatei oder die Freigabe für ein Update, das es zurückhält. Eine gepushte Gerätedatei gilt live ohne Neustart. Ein Neustart ist ein eigener Befehl. Er wirft die Broker-Sitzung des Relays und jede Gerätesitzung, die es hält, weg. Eine Box, die monatelang läuft, sollte das nicht für eine Konfigurationsänderung tun.

## Wer es steuern darf

Das Gateway prüft Berechtigungen an seiner API, wo `fleet.rebirth` ein Rebirth abdeckt. `fleet.restart`, `fleet.update` und `fleet.config` decken einen Neustart, eine Update-Freigabe und einen Push ab, und alle sind nur Administratoren vorbehalten. Die Befehle laufen dann über den Broker. Jeder, der auf das Sparkplug-NCMD-Topic des Relays veröffentlichen kann, kann genau das tun, was das Gateway tut. Dasselbe gilt für jeden, der auf `hotloop/edge-relay-config/#` veröffentlichen kann.

Sperren Sie den Broker also ab. Seine ACL lässt nur die eigenen Zugangsdaten des Gateways NCMD und das Konfigurations-Topic veröffentlichen. Schalten Sie TLS am Broker ein, bevor Sie eine Gerätedatei mit Passwörtern pushen. Ein Push wird als Retained veröffentlicht, sodass jeder, der dieses Topic abonnieren kann, jede Zugangsdaten-Angabe der Datei lesen kann.

## Erprobt mit echten Brokern und echten Geräten

Das Relay lief Ende zu Ende gegen einen echten Mosquitto-Broker. Ein Messwert ging durch die ganze Binärdatei und kam bei einem einfachen MQTT-Abonnenten als korrekt bewertetes Sparkplug-B-NDATA an. Flottenbefehle und Konfigurations-Push liefen gegen einen echten Broker, auch ein Push, der schon vor dem Start des Relays retained war.

Die Live-Anwendung lief gegen echte Modbus-TCP- und OPC-UA-Geräte. Ein Push fügt ein Gerät hinzu, entfernt eines, ändert ein weiteres und lässt ein viertes in Ruhe. Das Gerät, das sich nicht änderte, sieht kein NDEATH und keine abgebrochene Sitzung. Eine Änderung, die angewendet wird, während der Broker abgeschnitten ist, leert danach die ganze Warteschlange, auch wenn sich Messwerte stauen.

Updates wurden ebenfalls ausgeführt. Das umfasst den Rollback der Quadlet-Unit und das Opt-in-Halten. Ein echtes Update wurde zurückgehalten, während das Relay unberührt lief, und dann auf Freigabe übernommen. Auf Podman 4.9 setzt die Unit `--sdnotify=healthy` selbst, sodass ein totes Update nie als Erfolg gemeldet wird.

Diese Binärdatei lief auf Bare Metal (2026-11-17). Ihre Treiber für OPC UA, Modbus, EtherNet/IP und S7comm sind derselbe Code, den das Gateway ausführt.

[Installieren Sie HotLoop Relay](/de/relay/install/) neben Ihren Maschinen, und Ihr nächster Uplink-Ausfall hinterlässt einen aufgefüllten Verlauf und kein Loch. Sie betreiben es in einem Werk? [HotLoop im Unternehmen nutzen](/de/business/) behandelt Lizenzierung und wie Sie uns erreichen.

## Nutzen Sie das Relay kostenlos unter der HotLoop Source License

Das Relay steht unter dem HotLoop Source License Agreement 1.0, wie jedes HotLoop-Produkt. Unter dem HotLoop Source License Agreement 1.0 ist es kostenlos nutzbar und der Quellcode ist verfügbar. Jede Version wird vier Jahre nach ihrer Veröffentlichung zu AGPL-3.0 oder später. Die Nutzung zu Hause ist kostenlos, ebenso die Nutzung durch Schulen, gemeinnützige Organisationen und Behörden für ihren eigenen Betrieb. [Die Lizenzseite](/de/license/) hat den Text.

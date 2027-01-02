---
title: "SPS-Gateway, SPS-Historian und MQTT-Historian"
description: "Behalten Sie jeden Messwert mit einem SPS- und MQTT-Historian in einer Box, dazu ISA-18.2-Alarmmanagement und ein SPS-Gateway mit 21 nativen Treibern."
sidebar:
  label: "Übersicht"
---

:::note[{{hotloop}} ist da]
Vier Produkte kommen aus einem Tag: [IoT](/de/iot/overview/), [Edge](/de/edge/overview/), das Gateway und das [Relay](/de/relay/overview/), jedes mit eigenem Image und eigenem Chart. Alle vier werden in {{hotloop}} für amd64 und arm64 gebaut. Die drei kleinen gibt es auch für arm/v7. Das Gateway behält `ghcr.io/hotloop-io/hotloop:{{hotloop}}` und das Chart `hotloop` von `https://hotloop.io/hotloop`, und beides lässt sich ohne Login laden. [Installieren Sie das Gateway](/de/gateway/install/).

Ein Upgrade behält Ihre Daten, und der Weg hängt davon ab, wo Sie starten. Ab 4.18.11 ist es ein `helm upgrade`, und Agenten können danach schreiben, lesen Sie also die zwei Änderungen. Ab 4.17.0 ist es ein einfaches `helm upgrade`. Lassen Sie `--reuse-values` weg, denn ein paar Standardwerte haben sich verschoben. Von 4.16.0 oder 4.3.1 aus gehen Sie zuerst über 4.17.0. [Lesen Sie zuerst die Upgrade-Seite](/de/gateway/upgrading/), dann erfahren Sie hier, was Ihnen sonst ein hängendes Rollout verraten würde.
:::

Ein Historian, ein Alarmserver, eine Regel-Engine und ein Haufen Klebercode sind vier Systeme mit vier Takten, und Sie verbringen Ihre Nächte damit, herauszufinden, welches stehen geblieben ist. HotLoop Gateway ersetzt sie durch ein Chart. Es fragt SPS und Server in deren eigenen Protokollen ab und speichert jeden Messwert samt Qualität in einem Historian. Es löst ISA-18.2-Alarme aus, die ein Telefon anpiepsen, führt Automatisierungen über alles aus und übergibt die ganze Anlage per MCP an Agenten. Ein Standort betreibt das Gateway und seine Datenbank, sonst nichts.

Das Gateway kann auch Anlagen steuern, deshalb geht jeder Wert, der zu einem Gerät will, durch [ein einziges Write Gate](/de/gateway/write-gate/). Jeder Tag ist schreibgeschützt, bis jemand ihn scharfstellt. Ein Wert außerhalb seines Bereichs wird abgelehnt statt gekappt. Jeder Versuch wird protokolliert, bevor er die Leitung berührt, Ablehnungen eingeschlossen.

Es ist von Grund auf in Go geschrieben, als eine statische Binärdatei auf einer Distroless-Basis, ohne Sidecar und ohne Interpreter. Es läuft als Nicht-Root-Benutzer mit allen entzogenen Capabilities auf einem schreibgeschützten Root-Dateisystem.

## Halten Sie den SPS-Verlauf mit Industrie-Historian-Software direkt an der Maschine

Der Verlauf gehört neben die SPS, deshalb speichert die Industrie-Historian-Software im Gateway jeden Messwert mit seiner Qualität. Sie brauchen keinen Lizenzschlüssel und keinen separaten Server, und das Qualitätskennzeichen sagt Ihnen, welchen Werten Sie trauen können. [Installieren Sie HotLoop kostenlos und starten Sie die Aufzeichnung](/de/iot/install/).

## Zeichnen Sie jedes MQTT-Topic und jedes Alarmereignis in derselben Box auf

Der MQTT-Historian speichert jedes Topic. Das ISA-18.2-Alarmmanagement hält jedes Ereignis im Protokoll fest, sodass das Alarmmanagement nicht länger in einer Tabelle lebt. Die industrielle Alarmmanagement-Software, die dieses Protokoll führt, gehört zur selben Box. [Laden Sie HotLoop herunter](/de/iot/install/) und starten Sie die Aufzeichnung.

## Beginnen Sie mit der Seite, die zu Ihrer Aufgabe passt

Diese Seiten gelten für {{hotloop}} und für jedes Release bis zurück zu 4.16.0:

- [Installation](/de/gateway/install/) behandelt Helm aus dem veröffentlichten Chart oder Podman Quadlet auf einer Box. Sie behandelt auch den Schlüssel, den Sie sichern müssen, und die wenigen Werte, die Sie setzen, bevor eine echte Anlage es sieht.
- [Upgrade](/de/gateway/upgrading/) ist das Verfahren, das Ihre Daten ab 4.17.0, 4.16.0 oder 4.3.1 erhält. Sie listet jede API-Änderung auf, über die ein Skript stolpert.
- [Das Write Gate](/de/gateway/write-gate/) listet jede Prüfung zwischen einer Anfrage und einer Maschine auf, in der Reihenfolge, in der der Code sie ausführt, und was jede Ablehnung antwortet.
- [Native Treiber](/de/iot/protocols/) listet alle einundzwanzig auf, dazu die acht weiteren Protokolle, die über den Gateway-Modus hereinkommen.
- [Automatisierungen](/de/iot/automations/) behandelt Trigger, Bedingungen und Aktionen. Sie erklärt auch, warum eine Regel beim Speichern kompiliert wird und nicht erst, wenn sie um 3 Uhr nachts auslöst.
- [Agentenzugriff](/de/iot/mcp/) ist das Gateway als MCP-Server und -Client, und wie ein Gateway alle Standorte liest.

Neu in 4.19.4, nicht in 4.18.11:

- Agenten schreiben durch dasselbe Gate wie die Oberfläche (MCP ist in jedem Produkt aktiv, und der Endpunkt hat immer ein Token).
- Ein Wert, der in einen skalierten Tag geschrieben wird, landet so im Register, wie Sie es gemeint haben.
- Eine CODESYS-Runtime wird über die Namen in ihrer Symbol Configuration gelesen.
- Ein Kafka-Ereignisstrom kommt zu den Historian-Zielen hinzu.
- OPC UA PubSub über UADP abonniert und veröffentlicht, und `hostNetwork` ist eine Chart-Einstellung.

4.19.5 ist der Multi-Arch-Build. 4.19.8 bringt eine Logbook-Korrektur und Tag-Auswahlen, die die ganze Anlage durchsuchen. [Die Versionshinweise](/de/releases/hotloop-4-19-4/) sagen, was jedes bringt und was es kostet.

Neu in 4.18.11, nicht in 4.18.10: Die Datenbank ist PostgreSQL 17 mit einem Upgrade, das sich selbst ausführt. SNMP und BACnet/IP kommen über einen einzigen Integrationsfluss. Dazu kommen Kiosk-Anmeldung mit Sperre, Alarmeskalation und eine Oberfläche, die sich auf dem Telefon installieren lässt. [Die Versionshinweise](/de/releases/hotloop-4-18-11/) sagen, was jedes bringt und was es kostet.

Neu in 4.18.10, nicht in 4.17.0: die Produktfamilie mit vier Produkten und die Wahl der Datenbank. Dazu kommen MQTT, Netzwerkerkennung, Historian-Ziele und Boxen, die sich selbst aktualisieren. [Die Versionshinweise](/de/releases/hotloop-4-18-10/) sagen, was jedes bringt.

Neu in 4.17.0 gegenüber 4.16.0:

- [Rezepte](/de/iot/recipes/), [Skripte](/de/iot/scripts/), [Blueprints](/de/iot/blueprints/), [Helfer](/de/iot/helpers/), [Logbuch](/de/iot/logbook/) und [UniFi Network](/de/iot/unifi/). [Die Release Notes](/de/releases/hotloop-4-17-0/) sagen, was jedes davon bringt.

## Jeder Messwert, Alarm und jede Entität behält ihre Bedeutung

**Historian.** Das Gateway nutzt standardmäßig TimescaleDB (seit 4.18.11 auf PostgreSQL 17), und reines PostgreSQL oder eine SQLite-Datei funktionieren ebenfalls, weil [die Datenbank eine Einstellung ist](/de/releases/hotloop-4-18-10/). Die Verlaufstabelle ist eine Hypertable, wenn die Erweiterung da ist, und nativ nach Bereichen partitioniert, wenn nicht, sodass reines PostgreSQL funktioniert, statt zu scheitern. Setzen Sie ein Totband pro Tag. Ein Sensor, der im letzten Bit zittert, schreibt sonst in jedem Zyklus eine Zeile, und tausend Tags, die jede Sekunde abgefragt werden, sind rund 86 Millionen Zeilen am Tag.

**Alarme.** Das Gateway folgt ISA-18.2, auch dem Zustand, den die meisten selbstgebauten Systeme vergessen: `rtn-unack`, ein Alarm, der von selbst verschwand, bevor ihn jemand sah. Quittiert und wieder normal sind getrennte Achsen. Der kurze Ausreißer um 03:00 steht noch in der Liste, wenn die Frühschicht kommt, statt ungesehen zu verschwinden. Asymmetrische Totbänder und Ein- und Ausschaltverzögerungen verhindern, dass ein Grenzwert die Liste in Rauschen flattern lässt, das niemand liest. Das Zurückstellen endet nach spätestens 24 Stunden, denn ein Zurückstellen ohne Ende ist eine Unterdrückung, die niemand aufgeschrieben hat.

**Qualität.** Jeder Messwert trägt gut, unsicher oder schlecht, und schlecht heißt, der Wert ist unbekannt, nie null. Alarme behalten bei einem schlechten Messwert ihren Zustand, statt ihn auszuwerten, sodass ein toter Sensor als toter Sensor erscheint und nicht als Prozessstörung. Trends und Berichte aggregieren nur gute Messwerte und zählen, was sie ausgelassen haben. Ein Zeitraum ohne einen guten Messwert bekommt gar keinen Wert. Null ist ein Messwert (ein geschlossenes Ventil, ein Durchfluss von nichts), und diesen hat niemand genommen.

**Entitäten.** Sie arbeiten mit der Zulaufpumpe, nicht mit Register 40001. Jeder Tag bekommt ganz von selbst eine Entität. Ein Motor, ein Ventil oder ein PID-Regelkreis ist eine Entität, gebaut aus den Tags, aus denen er wirklich besteht, und alles hängt an einem ISA-95-Anlagenbaum. Regeln, Bildschirme und Agenten lesen sich wie die Anlage und nicht wie eine Registerkarte. Ein Motor läuft, wenn sein Laufkontakt es sagt, nie weil wir ihm das Starten befohlen haben.

**Benachrichtigung.** Das Gateway benachrichtigt über ntfy, Gotify, Discord, Webhook und E-Mail. Tippen Sie am Telefon auf Quittieren, und der Alarm ist im Gateway quittiert, über einen Link, der signiert ist, abläuft und nur einmal funktioniert. Der Discord-Bot wurde gegen einen Ersatz getestet, der das dokumentierte Discord-Protokoll durchsetzt.

## Fahren Sie die Anlage mit Bildschirmen, die die Wahrheit sagen

**Board** ist der Bildschirm, der an einer Wand stehen bleibt. Angeheftete Tags sind Anzeigen, deren Alarmgrenzen dort auf dem Bogen liegen, wo sie wirklich hingehören, mit der letzten Minute Verlauf darunter. Das Layout wird mit der Anlage gespeichert und nicht in einem Browser, sodass der Panel-PC in der Halle und der Laptop im Büro dasselbe Board zeigen.

**Entitäten** ist die Anlage, wie die Leute über sie sprechen, jedes Ding an seinem Platz im Baum. Die Qualität wird vor dem Wert gezeichnet. Ein schlechter Messwert zeigt seinen letzten guten Wert grau und schraffiert, sodass nichts, dem Sie nicht trauen können, je wie etwas aussieht, dem Sie trauen können. Ein Bediener, der einer veralteten Zahl glaubt, ist der Weg, auf dem ein Tank überläuft. **Anlage** ist der Baumeditor.

**Übersicht, Geräte, Tags, Trends, Alarme, Automatisierungen und Protokolle** sind die Arbeitsbildschirme. 4.17.0 fügt vier hinzu: **Logbuch** ist die Zeitleiste, **Skripte** führt benannte Abläufe mit einem Formular für ihre Felder aus, **Sollwert-Rezepte** wendet einen Satz Sollwerte an und zeigt genau, was hinausging (ein Wert, der nicht zurückgelesen wurde, ist bernsteinfarben, nie grün), und **Regel-Blueprints** macht aus einer Regel mit Lücken eine echte Regel, mit **Erst prüfen**, das zeigt, was sie täte, bevor sie existiert. Seit 4.18.10 listet **Geräte** auch, was die Erkennung gefunden hat, schreibgeschützt, bis ein Administrator es annimmt. **Standorte** liest über mehrere Werke, und ein Standort, der nicht antwortet, wird als nicht erreichbar gezeigt, mit dem Grund, und aus der Zusammenfassung ausgelassen. Ein nicht erreichbares Werk als null Alarme zu zählen, ist so, wie eine Zentrale in der schlimmsten Nacht des Jahres entscheidet, dass alles in Ordnung ist.

**Einstellungen** zeigt, womit das Gateway tatsächlich läuft: jede Einstellung, ihren wirksamen Wert und ob er aus der Datenbank, einer Umgebungsvariablen oder dem Standard stammt. Wenn es etwas Unerwartetes tut, erfahren Sie hier, warum. Die Sicherheitsschalter sind dort schreibgeschützt, weil die Hauptkontrolle darüber, ob dieser Prozess Anlagen steuern darf, außerhalb der Browsersitzung liegt, die die Schreibvorgänge auslöst.

## Fangen Sie klein an und wachsen Sie ohne Umbau zum Gateway

HotLoop ist eine Codebasis, die als vier Produkte erscheint, alle gemeinsam aus einem Tag veröffentlicht: IoT, Edge, das Gateway und das Relay. Das Gateway ist die Spitze der Reihe. Es hat alles aus IoT und Edge, dazu Flottenverwaltung, Mehrstandort-Übersichten und geplante Berichte. Funktionen trennen die Produkte, Protokolle nie. Jedes Produkt spricht jedes Protokoll, das wir haben, sodass niemand eine Stufe höher kaufen muss, um die SPS auf seinem Prüftisch zu lesen. Installieren Sie das Gateway, und ein Chart ersetzt den Historian, den Alarmserver, die Regel-Engine und den Klebercode. [Die Produktübersicht](/de/products/) sagt, was jedes enthält.

Alle vier sind heute installierbar, alle in {{hotloop}}. Das Relay hat ein eigenes Image und ein eigenes Chart, etwa 20 MB gegenüber den 70 des Gateways, ohne Datenbank und ohne Oberfläche. Die Flottenverwaltung des Gateways verfolgt und steuert jedes registrierte Relay über die API und MCP (`/api/fleet`).

Im Einsatz in einem Werk? [HotLoop im Unternehmen nutzen](/de/business/) behandelt die Lizenzierung und wie Sie uns erreichen.

## Sehen Sie, was jedes Release gebracht hat

Jedes Release hat eigene Hinweise, und die Hinweise halten das Detail an einem Ort.

- [4.25.0](/de/releases/hotloop-4-25-0/): Ein Ignition-Perspective-Projekt kommt als Glass an, das die Linie fährt, Sicherheitsstufen entscheiden, wer welche Anlage schreiben lassen darf, der OPC-UA-Server nimmt Schreibvorgänge über Safe writes an, ein Backup lässt sich auf einem laufenden Gateway wiederherstellen und OPC-UA-PubSub-Schlüssel rotieren von selbst. Dieser Build ist nur amd64, und 4.25.1 ist der kleine Schritt, der die arm-Images baut.
- [4.24.6](/de/releases/hotloop-4-24-6/): Jede Funktion hat einen einzigen Namen im Menü, in den Bildschirmen und im Hilfetext, in allen vierzehn Sprachen. Dieser Build ist nur für amd64, und 4.24.7 ist der eine kleine Schritt, der die arm-Images baut.
- [4.24.0](/de/releases/hotloop-4-24-0/): Bildschirme sind P&IDs, mit Tanks, Pumpen und Ventilen, verbunden durch Rohrleitungen, die ihren Weg selbst in rechten Winkeln legen, ein Medium führen und sich neu legen, wenn ein Symbol sich bewegt; die eigenen Alarme einer CODESYS-SPS erscheinen in der Alarmliste, und eine Quittierung geht an die SPS zurück; ein Skriptlauf endet immer, und das Datenvolume einer Maschine lässt sich immer lesen. Dieser Build ist nur für amd64, und die nächste Version ist der eine kleine Schritt, der die arm-Images baut.
- [4.23.6](/de/releases/hotloop-4-23-6/): UniFi Protect, Access und PDU-Steckdosen, ein Shelly-Gerät, OPC-UA-PubSub-Sicherheit und -Metadaten, ein stummes Modbus-Gerät, das jeden Punkt als schlecht liest, und die fertigen Funktionen vom ersten Start an, mit den Alarmkanälen und dem Edge-Publisher, die unter Einstellungen auf ein Ziel warten. Sie enthält auch die Änderungen von 4.23.4 und 4.23.5, weil keine von beiden veröffentlicht wurde. Dieser Build ist nur für amd64, und die nächste Version ist der eine kleine Schritt, der die arm-Images baut.
- [4.23.3](/de/releases/hotloop-4-23-3/): Jedes Symbol auf jedem Bildschirm kann durch eine Regel auf einem Tag angezeigt und eingefärbt werden, und ein WebVisu-Bildschirm behält beim Import sein Ausblenden und seine Alarmfarben. Dieser Build ist nur für amd64.
- [4.23.2](/de/releases/hotloop-4-23-2/): Eine CODESYS-Visualisierung wird als Bildschirm importiert, die Maschine meldet ihren eigenen Zustand an das EmberNET-Dashboard hinter einem Login, der lesen kann und sonst nichts, und ein Energiezähler kann einen Leistungspreis tragen. Dieser Build ist nur für amd64, und die nächste Version ist der eine kleine Schritt, der die arm-Images baut.
- [4.23.1](/de/releases/hotloop-4-23-1/): Wetterstationen und Energiezähler, die Weboberfläche in dreizehn weiteren Sprachen, Dashboards, die in eine Datei exportiert und in eine andere Installation importiert werden, und die ersten Befehle an eine UniFi-Konsole. 4.23.0 wurde getaggt und nie veröffentlicht, deshalb enthält dieses Release, was seine Notes auflisten. Dieser Build ist nur amd64.
- [4.22.1](/de/releases/hotloop-4-22-1/): der Multi-Arch-Build von 4.22.0, ohne Änderung am Produkt.
- [4.22.0](/de/releases/hotloop-4-22-0/): Eine Panel-Seite füllt ihren Bildschirm in jeder Größe von Rand zu Rand, der Alarme-Bildschirm importiert eine CODESYS-Export-Alarms-Datei, und OPC-UA-PubSub-Geräte auf derselben Adresse und demselben Port teilen sich einen Socket. Dieser Build ist nur amd64, und 4.22.1 ist der eine kleine Schritt, der die arm-Images baut.
- [4.21.1](/de/releases/hotloop-4-21-1/): der Multi-Arch-Build von 4.21.0, ohne Änderung am Produkt.
- [4.21.0](/de/releases/hotloop-4-21-0/): Ein Client kann sich mit einem X.509-Zertifikat am OPC-UA-Server anmelden, das ein Administrator einem Benutzer zugewiesen hat (aus bis `HOTLOOP_OPCUA_SERVER_ALLOW_X509=true`), OPC-UA-Passwörter von 65 bis 72 Bytes melden an, und die veralteten Sicherheitsrichtlinien `Basic128Rsa15` und `Basic256` sind standardmäßig aus, auch bei Upgrades (`HOTLOOP_OPCUA_SERVER_ALLOW_DEPRECATED_POLICIES=true` holt sie für einen alten Client zurück). Der CODESYS-Alarmimport liest einen Outside-range-Alarm als lo und hi. Eine Migration, 0027, die nur eine Tabelle hinzufügt.
- [4.20.2](/de/releases/hotloop-4-20-2/): Ein EtherNet/IP-Gerät mit zwei oder mehr Tags in einem Stapel bringt seine Abfrage nicht mehr zum Absturz, und `version` gibt die Version ohne Konfiguration aus. Das erste Core-Release unter der EmberNET Source License 1.0.
- [4.20.1](/de/releases/hotloop-4-20-1/): der Multi-Arch-Build von 4.20.0, ohne Änderung am Produkt.
- [4.20.0](/de/releases/hotloop-4-20-0/): Die neue Weboberfläche ist die Seite unter `/`, die alte ist weg, mit denselben Bildschirmen und Bedienelementen, den Farben von HotLoop, den Bildschirmen gruppiert in Betrieb, Werk, Bauen und System und einer Leiste mit fünf Einträgen auf dem Telefon. MCP kann alles ändern, was es lesen kann: 128 Tools, vierundsechzig, die die Konfiguration ändern, und siebenunddreißig für die eigenen Funktionen des Administrators, jedes eine Route der API, ausgeführt durch ihren eigenen Handler mit der Berechtigung dieser Route, einem Pflichtgrund und dem Agenten in der Audit-Zeile, hinter `allowMcpWrites`. Dieser Build ist nur amd64, und das nächste Release baut die arm-Images.
- [4.19.11](/de/releases/hotloop-4-19-11/): die Dashboard-Karten für Sollwert und Symbolseite, ein Schreibvorgang auf ein CODESYS- oder OPC-UA-Tag, der aus der SPS zurückgelesen wird, ein CODESYS-Gerät, das einmal pro Sekunde gelesen wird, aus einem CODESYS-Projekt importierte Alarme, die UniFi-Bildschirme, die vor der Zahl daneben eine Kurve zeichnen, und ein Kafka- oder Redpanda-Ziel, das sagt, warum ein Broker Schreibvorgänge ablehnt. Dieser Build ist nur amd64, und das nächste Release ist der eine kleine Schritt, der die arm-Images baut.
- [4.19.10](/de/releases/hotloop-4-19-10/): der Multi-Arch-Build von 4.19.8, ohne Änderung am Produkt. Es gibt kein 4.19.9.
- [4.19.8](/de/releases/hotloop-4-19-8/): Die Schaltfläche Ältere Einträge im Logbuch behält ihre Seite, und jede Tag-Auswahl durchsucht die ganze Anlage. Es enthält auch die Änderungen von 4.19.6 und 4.19.7, weil keines davon veröffentlicht wurde.
- [4.19.5](/de/releases/hotloop-4-19-5/): der Multi-Arch-Build von 4.19.4, mit sonst nichts darin.
- [4.19.4](/de/releases/hotloop-4-19-4/): Agenten-Schreibzugriffe und ein Token an jedem MCP-Endpunkt, skalierte Schreibvorgänge, die richtig ankommen, CODESYS über Symbolnamen, ein Kafka-Ereignisstrom, OPC UA PubSub über UADP und `hostNetwork`. Es gibt kein 4.19.0 bis 4.19.3, und die Notes sagen, warum.
- [4.18.11](/de/releases/hotloop-4-18-11/): PostgreSQL 17 mit einem Upgrade, das von selbst läuft (lesen Sie dieses, bevor Sie ein laufendes Werk aktualisieren), SNMP und BACnet/IP über einen gemeinsamen Integrationsablauf, Kiosk-Anmeldung mit Sperre, Alarmeskalation und eine Oberfläche, die sich auf dem Telefon installieren lässt.
- [4.18.10](/de/releases/hotloop-4-18-10/): die Produktreihe aus vier Produkten, die Wahl der Datenbank, MQTT und Netzwerkerkennung, Historian-Ziele und Boxen, die sich selbst aktualisieren. Es gibt kein 4.18.0 bis 4.18.9, und die Notes sagen, warum.
- [4.17.0](/de/releases/hotloop-4-17-0/): Rezepte, Skripte, Blueprints, Helfer, das Logbuch und UniFi Network, schreibgeschützt.

## Nutzen Sie das Gateway kostenlos unter der HotLoop Source License

HotLoop Gateway steht unter der HotLoop Source License Agreement 1.0, wie jedes HotLoop-Produkt. Unter dem HotLoop Source License Agreement 1.0 ist es kostenlos nutzbar und der Quellcode ist verfügbar. Jede Version wird vier Jahre nach ihrer Veröffentlichung zu AGPL-3.0 oder später. Die Nutzung zu Hause ist kostenlos, ebenso die Nutzung durch Schulen, gemeinnützige Organisationen und Behörden für ihren eigenen Betrieb. Es gibt keine Lizenzschlüssel, und zur Laufzeit wird nichts freigeschaltet. [Die Lizenzseite](/de/license/) enthält den Text, und [HotLoop im Unternehmen nutzen](/de/business/) erklärt beide Wege, es bei der Arbeit zu betreiben.

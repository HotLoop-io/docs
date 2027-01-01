---
title: "HotLoop Transmitter installieren"
description: "Installieren Sie die Bibliothek im CODESYS-Bibliotheksverzeichnis, binden Sie sie in Ihr Projekt ein und beheben Sie Baustein-Fehler mit der Tabelle."
---

Sie brauchen CODESYS 3.5 SP22 oder neuer und eine Runtime, deren Target die Komponenten SysSocket und SysTimeRtc besitzt. Die CODESYS-Control-Runtimes für Linux SL haben beide. SysTimeRtc ist neu in 1.1.0 und liefert den Zeitstempel.

## Alles in einem Durchgang mit dem CODESYS Installer installieren

Seit 1.1.0 enthält das Release auch `HotLoopTransmitter-1.3.0.package`, das Sie hier finden: https://hotloop.io/hotloop-transmitter/1.3.0/HotLoopTransmitter-1.3.0.package. Installieren Sie es mit dem CODESYS Installer in der IDE: Tools, CODESYS Installer, oder überspringen Sie das Fenster und nutzen Sie die Kommandozeile, `PackageManagerCLI.exe --profile="<your profile>" --install=<file>.package --targetProfiles="<your profile>"`. Der Installer legt die Bibliothek im Verzeichnis dieses Profils unter dem Hersteller HotLoop ab, sodass Sie mit Schritt 3 weitermachen. Beide Wege führen zur selben Bibliothek, weil das Paket die `.library`-Datei in einem ZIP ist, das der Installer liest.

## Aus der Bibliotheksdatei installieren, Schritt für Schritt

1. Laden Sie `HotLoopTransmitter-1.3.0.library` von https://hotloop.io/hotloop-transmitter/1.3.0/HotLoopTransmitter-1.3.0.library herunter und prüfen Sie sie gegen `SHA256SUMS` im selben Ordner (`sha256sum -c SHA256SUMS`).
2. In der CODESYS-IDE: Tools, Library Repository, Install, die Datei wählen, und sie landet im Verzeichnis unter dem Hersteller HotLoop.
3. Öffnen Sie in Ihrem Projekt den Library Manager der Anwendung, Add Library, und wählen Sie HotLoop Transmitter. SysSocket, SysTimeRtc und ihre Schnittstellenbibliotheken kommen als Abhängigkeiten mit und brauchen nichts von Ihnen.
4. Deklarieren Sie einen `HLTX.FB_HLTX_Publisher`, fügen Sie Ihre Felder hinzu und rufen Sie ihn in jedem Zyklus auf (das README hat das Beispiel).
5. Auf die Steuerung herunterladen, deren Netz das Ziel erreichen muss; bei Multicast müssen die Switches des Netzes die Gruppe weiterleiten.

Die Datei `.compiled-library` ist dieselbe Bibliothek ohne ihren Quelltext, im selben Ordner wie `HotLoopTransmitter-1.3.0.compiled-library`. Installieren Sie diese, damit der Structured Text verborgen bleibt.

Jeder UDP-Listener auf dem Zielport zeigt Ihnen, was ankommt. Ein kleines Go-Programm eignet sich gut, weil es auf einem Port lauscht oder einer Multicast-Gruppe beitritt. Es gibt jedes Datagramm als JSON-Zeile mit seinem Hex-Dump aus.

## HotLoop Alarms für die eigenen Alarme der SPS hinzufügen

Seit 1.2.0 liegen im selben Ordner auch `HotLoopAlarms-1.0.0.0.library` und `HotLoopAlarms-1.0.0.0.compiled-library`, die Bibliothek für die eigenen Alarme einer SPS. Installieren Sie eine der beiden wie die Transmitter-Bibliothek und fügen Sie sie dem Library Manager der Applikation hinzu. Das Projekt braucht eine Alarm Configuration, und HotLoop 4.23.6 und neuer liest den Baustein.

## Einen Baustein-Fehler mit der Tabelle beheben

| `eError` | Bedeutung | Was zu tun ist |
|---|---|---|
| `NoFields` | es wurde kein Feld hinzugefügt | vor dem Aktivieren eine `Add`-Methode aufrufen |
| `BadInterval` | `tPublishingInterval` liegt unter 1 ms | setzen Sie es |
| `BadAddress` | `sDestination` ist keine IPv4-Adresse in Punktschreibweise | korrigieren Sie sie |
| `SocketCreate`, `SocketOption` | die Runtime hat einen Socket-Aufruf abgelehnt; `diLastSocketResult` enthält den Code | der Baustein versucht es nach `tRetry` selbst erneut |
| `TooBig` | die Felder passen nicht in 1472 Byte | weniger veröffentlichen oder zwei Publisher mit unterschiedlichen Writer-IDs nutzen |
| `BadField` | eine gespeicherte Adresse wurde gelöscht | `Clear()` und die Felder neu hinzufügen |

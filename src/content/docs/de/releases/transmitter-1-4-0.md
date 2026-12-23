---
title: "Versionshinweise: HotLoop Transmitter 1.4.0"
description: "Sehen Sie, wie lange jede Task jeder CODESYS-Runtime läuft, aus einem Baustein im Programm."
---

## Neu

- FB_HLTX_TaskInfo liest die eigenen Statistiken einer Task in einfache Variablen, die Zahlen des CODESYS-Task-Monitors.

- Nennen Sie die Instanz `HLTX_Task<name>`, und HotLoop for CODESYS behält sie ohne Änderung am Profil.

- EmberCORE führt jede Task unter den Zykluszeiten ihrer Runtime auf: aktueller, mittlerer und längster Zyklus sowie Jitter.

- Ein Projekt auf 1.3.0 verhält sich wie zuvor. Der Baustein ist nur da, wenn Sie ihn deklarieren.

Sie sehen jetzt, wie lange jede Task jeder CODESYS-Runtime läuft, ohne Trace-Sitzung. Ein Baustein legt die eigenen Task-Statistiken der Runtime in einfache Variablen, und HotLoop und EmberCORE lesen sie. Ein Projekt auf 1.3.0 sendet dieselben Bytes wie zuvor.

Installieren Sie die neue `.library`, oder öffnen Sie das `.package` mit dem CODESYS Installer. Stellen Sie die Bibliotheksversion im Library Manager Ihres Projekts auf 1.4.0.0 und kompilieren Sie. HotLoop Alarms 1.0.0.0 kommt unverändert mit.

Laden Sie die `.library`, die `.compiled-library` oder das `.package` von Transmitter herunter. Dazu kommt die `.library` oder `.compiled-library` von HotLoop Alarms. Beides liegt auf [hotloop.io/hotloop-transmitter/1.4.0/](https://hotloop.io/hotloop-transmitter/1.4.0/HotLoopTransmitter-1.4.0.library). Prüfen Sie die Dateien mit `SHA256SUMS` im selben Ordner. Die [Installationsseite](https://hotloop.io/docs/transmitter/install/) hat den Rest.

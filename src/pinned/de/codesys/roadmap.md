---
title: "Roadmap für HotLoop for CODESYS"
description: "Sehen Sie, was HotLoop for CODESYS heute liefert, vom Chart und Provisioner bis zu Läufen auf Bare Metal, und was als Nächstes kommt."
sidebar:
  label: "Roadmap"
---

Hier steht, was HotLoop for CODESYS heute liefert und was als Nächstes kommt, damit Sie Ihre Installation planen können. [Aktueller Stand](/de/codesys/where-it-stands/) hat die Belege.

## Heute geliefert: was Sie jetzt installieren können

- Ein Chart um HotLoop Edge mit Standardwerten für eine Runtime auf einem Knoten: SQLite, ein Replikat, Toleranzen, die beide Pods bei verlorener Control Plane behalten.
- Ein Provisioner, der ein Profil anwendet und es richtig hält, mit einer Revision, die schützt, was eine Person geändert hat.
- Ein Profil, das eine Liste von Geräten beliebiger von HotLoop gesprochener Protokolle trägt, sodass ein Listener ohne SPS konfiguriert zurückkommt.
- Gerät, Tags, Alarm und Bild ohne Handgriff erstellt, gegen eine CODESYS Control for Linux SL 4.22.0.0 Runtime in einem Container.
- Wiederherstellung nach einem Runtime-Neustart ohne Eingriff, in etwa 88 Sekunden.
- Eine signierte Anmeldung aus dem EmberCORE-Dashboard, mit den Ablehnungen.
- HotLoop {{codesysNeeds}}, das Release, das das Chart umhüllt.
- Das Chart veröffentlicht unter `{{codesysChartRepo}}`, {{codesys}} das neueste.
- Das Provisioner-Image öffentlich, es lässt sich also ohne Anmeldung ziehen, 0.3.3.
- Ein Multi-Arch-Provisioner-Image, amd64 und arm64, ab 0.3.3 und Chart 0.3.8.
- Zwei OPC-UA-PubSub-Listener auf einem UDP-Port, mit HotLoop 4.22.0 und Chart 0.3.7.
- [Versionshinweise](/de/releases/codesys-0-3-10/) für jedes Chart, 0.3.0 bis 0.3.10.
- Auf Bare Metal ausgeführt (2026-11-17), einschließlich einer Installation von der echten App-Store-Seite, so wie es die Mitarbeiter tun, k3s v1.35.7, einem Knoten, der seine Verbindung zur Control Plane tatsächlich verliert und die Pods behält, einem Download aus der CODESYS-IDE bei laufender Runtime, einer Runtime im eigenen Netz des Hosts neben dem HotLoop-Pod auf einem Knoten und einer Runtime mit eingeschalteter Benutzerverwaltung und einem zertifikatgesicherten OPC-UA-Endpunkt.

## Als Nächstes: mehr als ein Bildschirm pro Profil

- **Mehrere Bildschirme in einem Profil.** Ein Profil wird mehrere Bildschirme tragen, jeder ohne Handgriff erzeugt.

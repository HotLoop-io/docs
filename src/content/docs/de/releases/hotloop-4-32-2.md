---
title: "Versionshinweise: HotLoop core 4.32.2"
description: "Was HotLoop core 4.32.2 bringt, was sich beim Update ändert und was Sie lesen sollten, bevor Sie eine laufende Anlage anfassen."
sidebar:
  label: "4.32.2"
---

Jeder Glass-Bildschirm hat eine Tastatur. Das ist das erste Release damit; die Versionsnummern 4.32.0 und 4.32.1 wurden nie veröffentlicht.

- **Springen Sie überallhin.** Strg+K öffnet eine Palette der Bildschirme, / springt zur Suche des aktuellen Bildschirms, und ? listet jede Taste in Ihrer Sprache.
- **Esc lässt los.** Es schließt den obersten Dialog, die Schublade oder die Auswahl und gibt den Fokus dorthin zurück, wo Sie waren.
- **Bauen Sie mit den Tasten.** Fokussieren Sie eine Karte, und verschieben, duplizieren, löschen, kopieren, fügen Sie sie ein, widerrufen, wiederholen und speichern Sie sie ohne die Maus.
- **Namespace-Bindungen füllen den Baum.** Eine Bindung, die aus einem Broker-Topic mit dem Edge-Knoten davor geschrieben wird, legt den Tag jetzt auch im Publisher und im Historian ab.
- **Ignition-Rebirth.** Ein Gateway, das Sparkplug-Host ist, bittet seine Knoten beim Verbinden um einen Rebirth, und `docs/EDGE-VS-IGNITION-EDGE.md` stellt Edge und Ignition Edge Funktion für Funktion nebeneinander.
- **Eine HotLoop-App für Android.** Glass, Alarme, die per Push kommen und quittiert werden, Trends, Flow und Cascade in einer nativen App für Handy und Tablet.
- **HotLoop TV auf Samsung und LG.** Für Tizen und webOS gepackt, mit der HotLoop-Wortmarke auf jedem Bildschirm.
- **Standbys starten aus dem neuesten Backup.** Eine geplante Übergabe fordert zuerst ein Backup an und startet den Standby daraus, wobei die alten Daten erhalten bleiben, und ein neu startender Pod stellt nie über das wieder her, was er hat.
- **Eine Datei einfügen.** Strg+V legt eine Datei in das angezeigte Dateifeld.
- **Upgrade von 4.31.3.** Ein einfaches `helm upgrade` auf das Chart, das Sie installiert haben. Keine Migration und kein neues Secret.

Die vollständigen Hinweise stehen im README.

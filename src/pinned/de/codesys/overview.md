---
title: "HotLoop for CODESYS: Bildschirme an der SPS"
description: "Geben Sie Ihrer CODESYS-SPS Bildschirme, Alarme und Verlauf neben der Runtime, gelesen über deren eigenen OPC-UA-Server, ohne etwas in CODESYS zu installieren."
sidebar:
  label: "Überblick"
---

Ihre Bediener brauchen einen Bildschirm, und die SPS braucht keinen Download, um ihn zu liefern. HotLoop for CODESYS ist HotLoop, das auf demselben Knoten läuft wie eine CODESYS-Runtime. Es liest die Variablen der SPS über den OPC-UA-Server der Runtime selbst. Es legt sie auf Bildschirme für einen Panel-PC, ein Telefon oder eine Wand. Es löst Alarme darauf aus und bewahrt den Verlauf. In CODESYS wird nichts installiert, und nichts schreibt in die SPS. Es ist der Bildschirm, den Sie sonst in CODESYS WebVisu bauen würden, nur außerhalb der Runtime gezeichnet. Die Bediener bekommen einen Bildschirm ohne Download auf die SPS, und die SPS bekommt ein zweites Augenpaar, das von nichts anderem auf dem Knoten abhängt.

Es ist eines der acht HotLoop-Produkte, mit eigener Release-Linie. Das neueste Chart ist {{codesys}}, veröffentlicht am 2026-12-20. Darunter liegt HotLoop Edge, sodass alles auf den [Edge-Seiten](/de/edge/overview/) auch hier gilt.

![Das Glass-Bild Line 2: vier Wertkarten, eine Anzeige, ein Fünfzehn-Minuten-Trend und eine Alarmliste](/codesys/screen.png)
![Dasselbe, dunkel](/codesys/screen-dark.png)

Diese Bildschirme stammen aus einem echten Lauf: HotLoops Standardoberfläche liest eine CODESYS-Control-for-Linux-SL-4.22.0.0-Runtime. Das SPS-Programm ist die Demo von HotLoop, also sind die Zahlen die der Demo. Das [Profil](/de/codesys/profile/) liefert die Beschriftungen (Line 2, Mixer temperature, Riverside Bottling).

## Drei Teile geben Ihnen einen funktionierenden Bildschirm

| Teil | Was es ist | Wo es liegt |
|---|---|---|
| Das Chart `hotloop-codesys` | Ein Wrapper um `hotloop-edge` mit Standardwerten für eine Runtime auf einem Knoten: SQLite, ein Replikat, und jede HotLoop-Edge-Funktion eingeschaltet. Jede Korrektur der HotLoop-Charts kommt hier an. | `{{codesysChartRepo}}` |
| Der Provisioner | Eine statische Go-Binärdatei, die ein Profil auf HotLoop anwendet und es richtig hält. Sie hält kein Profil. | `ghcr.io/hotloop-io/hotloop-provision` |
| Ein Profil | Eine JSON-Datei: das Gerät, die zu behaltenden Variablen, die Alarme und ein Bild. Die einzige Eingabe, die Sie geben. | Ein Secret im Namespace der Installation, [hier beschrieben](/de/codesys/profile/) |

## Lesen Sie jede Variable unter dem Namen, den Ihr Programmierer ihr gab

CODESYS dokumentiert genau einen Weg, wie ein Dritter die Variablen einer Steuerung liest, und das ist der OPC-UA-Server der Runtime selbst. Die SPS veröffentlicht, was Sie sehen wollen, mit einer Symbol Configuration in der IDE. HotLoop liest diese Variablen unter den Namen, die der Programmierer ihnen gab, wie `Application.GVL_Line.rTemp`, und nicht über eine Node-ID. Die Symbol Configuration ist die einzige Änderung am SPS-Projekt. Das Kanalprotokoll des CODESYS Gateways ist für Dritte nicht dokumentiert, also nutzt HotLoop OPC UA.

Der CODESYS-Konnektor im HotLoop-Kern übernimmt das Lesen. Er ist der OPC-UA-Treiber plus das, was eine CODESYS-SPS obendrein braucht. Er erkennt, was die Anwendung exportiert und welche Typen sie hat, und läuft durch Arrays und Strukturen bis zu einem Punkt pro Feld. Er verbindet sich nach einem Neustart oder Download von selbst neu und schneidet jede Anfrage auf die Grenzen zu, die die Runtime veröffentlicht. Die [Protokollseite](/de/iot/protocols/) enthält die Referenz des Konnektors ab HotLoop 4.19.4 und sagt, wogegen der Konnektor verifiziert wurde und wogegen nicht.

## Der Provisioner hält Ihre Bildschirme von selbst richtig

Sobald HotLoop und die Runtime des Knotens beide antworten, richtet der Provisioner Gerät, Variablen, Alarme und Bildschirm des Profils ein und schaut dann alle fünf Minuten wieder nach. Eine Variable, die die SPS seitdem dazubekommen hat, wird ergänzt, und eine, die die SPS nicht mehr hat, liest sich als schlecht mit der Begründung des Servers. Bildschirm und Alarme werden angelegt, wenn sie fehlen. Sie werden nur ersetzt, wenn die `revision` des Profils höher ist als die, die sie erzeugt hat, sodass eine von einem Menschen vorgenommene Änderung bis zu einem neueren Profil erhalten bleibt.

## Schreibgeschützt von Grund auf, ohne der Runtime etwas hinzuzufügen

- **Ihre SPS bleibt schreibgeschützt.** Jeder Tag, den der Provisioner einrichtet, ist schreibgeschützt, und das Profil markiert keinen als beschreibbar. Wenn später jemand einen Tag scharfstellt, haben das [Write Gate](/de/gateway/write-gate/) und die eigenen Symbolrechte der SPS beide ein Wort mitzureden.
- **Die Runtime bleibt unberührt.** HotLoop fügt keine Bibliothek, keine Task und keinen Agenten hinzu.
- **Ihr Knoten bleibt schlank.** HotLoop nutzt SQLite auf dem eigenen Speicher des Knotens mit einem Replikat, also gibt es keinen Datenbank-Pod.
- **Ihre Bildschirme überstehen eine verlorene Verbindung.** Beide Pods tolerieren einen nicht erreichbaren oder nicht bereiten Knoten ohne Zeitlimit, und die Toleranzen stehen im Chart. [Aktueller Stand](/de/codesys/where-it-stands/) sagt, was auf einem echten Knoten gelaufen ist.

## Bringen Sie noch heute Bildschirme neben Ihre SPS

HotLoop sitzt neben der Runtime und liest sie über deren eigenen OPC-UA-Server. Ihr SPS-Projekt ändert sich nur durch die Symbol Configuration. [Installieren Sie HotLoop for CODESYS](/de/codesys/install/), lesen Sie, was ein [Profil](/de/codesys/profile/) enthält, oder sehen Sie den [aktuellen Stand](/de/codesys/where-it-stands/) und die [Roadmap](/de/codesys/roadmap/). Betreiben Sie es in einer Anlage? [HotLoop im Unternehmen nutzen](/de/business/) erklärt Lizenzierung und wie Sie uns erreichen.

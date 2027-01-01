---
title: "CODESYS WebVisu in HTML5 konvertieren"
description: "CODESYS WebVisu in HotLoop zu HTML5 machen: die Visualisierung aus der IDE exportieren, als Glass-Bildschirm auf denselben SPS-Variablen importieren."
sidebar:
  label: "WebVisu zu HotLoop"
---

Ihre Bediener haben bereits einen CODESYS-Bildschirm. Konvertieren Sie CODESYS WebVisu in HTML5 und betreiben Sie den Bildschirm in HotLoop, außerhalb der Runtime, auf denselben SPS-Variablen. Er öffnet sich in jedem Browser.

## Bevor Sie anfangen: HotLoop die SPS lesen lassen

[HotLoop for CODESYS](/de/codesys/overview/) liest die SPS über den OPC-UA-Server der Runtime selbst, ohne dass in CODESYS etwas installiert wird. Die SPS veröffentlicht die Variablen mit einer Symbol Configuration in der IDE. Der Bildschirm liest sie unter den Namen, die der Programmierer ihnen gegeben hat.

## 1. Aus der IDE exportieren

Wählen Sie die Visualisierung im Projektbaum aus und nutzen Sie **Project, Export**, das eine `.export`-Datei schreibt. **Export PLCopenXML** enthält keine Visualisierung, und HotLoop sagt es Ihnen, wenn Sie diese Option wählen. Eine TwinCAT-Datei `.TcVIS` läuft durch denselben Konverter.

## 2. Die Datei lesen und sehen, was ankommt, bevor etwas gespeichert wird

Wählen Sie auf dem Bildschirm Glass **Importieren**, wählen Sie die `.export`-Datei und klicken Sie auf **Datei lesen**. Bevor etwas gespeichert wird, zeigt es Ihnen:

- die gefundene Visualisierung, und es fragt, welche, wenn die Datei mehrere enthält,
- jeden Tag, den der Bildschirm liest und den diese Installation noch braucht,
- **Einen Blick wert**: jedes Element, das es nicht auf den Bildschirm übernommen hat, mit dem Grund.

## 3. Die SPS-Variablen mit einem Handgriff Ihren Tags zuordnen

Ordnen Sie das Gerät `plc` dem HotLoop-Gerät zu, an dem Ihre SPS hängt, und alle Tags wandern mit. Sie können sie auch einzeln zuordnen. Die Variablen kommen als `plc/<GVL>.<variable>` an.

## 4. Importieren, wenn nichts mehr im Weg steht

Gespeichert wird erst, wenn nichts mehr im Weg steht. Eine Schaltfläche oder ein Sollwert auf einem Tag, das nicht als beschreibbar markiert ist, wird abgelehnt, genau wie bei einem Build. Der Bildschirm hat nie ein Bedienelement, das das Write Gate abweisen würde.

## Was Sie bekommen: den ganzen Bildschirm, pixelgenau an seinem Platz

Anzeigen, Beschriftungen, Lampen, Schalter, Tasten, Messinstrumente sowie die Rohre und Behälter dahinter kommen mit. Jedes Element sitzt pixelgenau an seinem Platz, und der Bildschirm wird als ein skaliertes Bild gezeichnet. Er behält seine Form auf einem Wandpanel und auf einem Smartphone. Variablen für Unsichtbarkeit und Farbumschaltung werden zu Regeln an den Symbolen. [Der CODESYS-Bildschirmimport](/de/iot/codesys-screen-import/) hat die vollständige Tabelle und die Liste dessen, was nicht mitkommt. Der Import meldet jedes davon in einer Zeile und lässt nie eines stillschweigend fallen.

## Dann den Bildschirm öffnen und zu Ihrem machen

Öffnen Sie den Bildschirm. Gleichen Sie die Anzeigen mit der Anlage ab und setzen Sie dann die Sollwert- und Tastenkarten dorthin, wo Ihre Bediener sie erwarten. Ab hier sind ein importierter und ein von Hand gebauter Bildschirm dasselbe. Jeder wird als [Bildschirmdatei](/de/iot/screen-file/) exportiert und bekommt bei jedem Speichern eine Version. Jeder wandert auf dieselbe Weise in eine andere Installation.

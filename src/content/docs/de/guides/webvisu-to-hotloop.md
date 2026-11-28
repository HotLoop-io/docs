---
title: "CODESYS WebVisu in HTML5 konvertieren"
description: "CODESYS WebVisu in HotLoop in HTML5 konvertieren: die Visualisierung aus der IDE exportieren und als Glass-Bildschirm auf denselben SPS-Variablen importieren."
sidebar:
  label: "WebVisu zu HotLoop"
---

Ihre Bediener haben schon einen CODESYS-Bildschirm. So konvertieren Sie CODESYS WebVisu in HTML5: Sie lassen den Bildschirm in HotLoop laufen, in jedem Browser und außerhalb der Runtime, auf denselben SPS-Variablen.

## Bevor Sie anfangen

HotLoop muss die SPS lesen. [HotLoop for CODESYS](/de/codesys/overview/) tut das über den OPC-UA-Server der Runtime selbst, ohne dass etwas in CODESYS installiert wird. Die SPS veröffentlicht die Variablen mit einer Symbol Configuration in der IDE, und der Bildschirm liest sie unter den Namen, die der Programmierer ihnen gegeben hat.

## 1. Aus der IDE exportieren

Wählen Sie die Visualisierung im Projektbaum aus und verwenden Sie **Projekt, Exportieren**, was eine `.export`-Datei schreibt. Verwenden Sie nicht **PLCopenXML exportieren**, das keine Visualisierung enthält, und HotLoop sagt das, wenn Sie es wählen. Eine TwinCAT-`.TcVIS`-Datei läuft durch denselben Konverter.

## 2. Die Datei lesen

Wählen Sie auf dem Bildschirm Glass **Importieren**, wählen Sie die `.export`-Datei und klicken Sie auf **Datei lesen**. Bevor etwas gespeichert wird, zeigt es Ihnen:

- die gefundene Visualisierung, und es fragt, welche, wenn die Datei mehrere enthält,
- jedes Tag, das der Bildschirm liest und das diese Installation nicht hat,
- **Prüfen Sie das**: jedes Element, das es nicht auf den Bildschirm setzen konnte, mit dem Grund.

## 3. Die Variablen zuordnen

Die Variablen kommen als `plc/<GVL>.<variable>` an. Ordnen Sie das Gerät `plc` dem HotLoop-Gerät zu, an dem die SPS hängt, und alle Tags ziehen auf einmal um, oder ordnen Sie sie einzeln zu.

## 4. Importieren

Es wird nichts gespeichert, solange etwas im Weg ist. Eine Schaltfläche oder ein Sollwert auf einem Tag, das nicht als schreibbar markiert ist, wird abgelehnt, genau wie bei einem Build, sodass der Bildschirm nie ein Bedienelement hat, das das Schreib-Gate abweisen würde.

## Was Sie bekommen

Anzeigen, Beschriftungen, Lampen, Schalter, Schaltflächen, Messgeräte und die Rohre und Behälter dahinter kommen mit, jedes Element an seinem Pixelplatz und der Bildschirm als ein skaliertes Bild gezeichnet, sodass er seine Form auf einem Wandpanel wie auf einem Telefon behält. Invisible- und Toggle-color-Variablen werden zu Regeln an den Symbolen. [CODESYS-Bildschirmimport](/de/iot/codesys-screen-import/) hat die vollständige Tabelle und die Liste dessen, was nicht mitkommt, jeweils in einer Zeile beim Import genannt und nie stillschweigend weggelassen.

## Danach

Öffnen Sie den Bildschirm, prüfen Sie die Anzeigen gegen die Anlage und legen Sie die Sollwert- und Schaltflächenkarten dorthin, wo Ihre Bediener sie erwarten. Ab hier sind ein importierter und ein von Hand gebauter Bildschirm gleich: Er wird als [Bildschirmdatei](/de/iot/screen-file/) exportiert, legt bei jedem Speichern eine Version an und kommt auf dieselbe Weise in eine andere Installation.

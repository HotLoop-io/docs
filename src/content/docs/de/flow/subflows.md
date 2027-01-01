---
title: "Subflows: einmal bauen, mehrfach nutzen"
description: "Fassen Sie Nodes zu einem wiederverwendbaren Node mit eigenen Eigenschaften zusammen und sehen Sie, was ein Subflow mit dem umgebenden Flow teilt."
---

Fassen Sie eine Gruppe von Nodes einmal zusammen und verwenden Sie sie überall wieder, jede Instanz für sich eingerichtet. Jede Instanz erhält eine eigene Kopie der Nodes der Vorlage, einen eigenen Flow-Kontext und eigene aufgelöste Eigenschaften. Dieselbe Vorlage zeigt in einer Instanz `4.2 bar` und in der nächsten `4.2 kPa`. Das ist von Anfang bis Ende über ein echtes Deployment verifiziert und nicht in einem Unit-Test behauptet.

Die Expansion erzeugt einen **separaten Graphen**, statt die geparsten Flows umzuschreiben. Diese eine Entwurfsentscheidung lässt die Flow-Datei unangetastet, sodass der byteidentische Round-Trip weiter gilt. Der expandierte Graph ist ein gewöhnlicher Graph. Scheduler, Catch-Routing, Metriken und Statusereignisse funktionieren in einem Subflow ohne Sonderfälle.

Verschachtelung funktioniert. Ein Fehler, den in einem Subflow niemand abfängt, läuft bis zum Catch-Node des aufrufenden Tabs hinaus. Kein Fehler verschwindet. Ein Konfigurations-Node, der in einer Vorlage deklariert ist, wird von allen Instanzen **geteilt**, statt kopiert zu werden. Ein MQTT-Broker in einem Subflow bedeutet, dass der Autor eine einzige Verbindung will. Ihn zu kopieren würde pro Instanz eine Verbindung öffnen, gegen etwas, das sie mit ziemlicher Sicherheit zählt.

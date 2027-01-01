---
title: "LabVIEW-Alternativen: VIs importieren"
description: "LabVIEW-Alternativen, die Ihre VIs lesen: VI importieren, Prüfstand auf dem Diagramm laufen lassen, Panel am Smartphone öffnen. HotLoop FlowLab ist gratis."
sidebar:
  label: "LabVIEW-VI-Import"
---

Sie haben LabVIEW-Programme, und FlowLab betreibt dieselbe Art Prüfstand. Importieren Sie ein VI, und FlowLab öffnet es und listet auf, was darin steckt und was noch Ihre Hand braucht. Sie starten mit der Verdrahtung des VI selbst, nie mit einer leeren Seite.

## Die Aufgabe von LabVIEW in einem Werk erledigen, das Ihnen gehört

Sie wollen die Aufgabe von LabVIEW in der Fertigung. HotLoop ist mit LabVIEW kompatibel und erledigt dieselbe Aufgabe. Es verbindet die Maschine, führt die Historie und legt einen Bildschirm in den Browser. [Richten Sie eine kostenlose Demo ein](https://hotloop.io/free-demo/).

## LabVIEW-Alternativen, die in Datenfluss denken

In einem FlowLab-Diagramm läuft jeder Knoten einmal, wenn jeder verdrahtete Eingang einen Wert hat. Zwei Knoten ohne Leitung dazwischen laufen gleichzeitig. So denkt ein Prüfstand: ein Gerät lesen, auswerten, prüfen, ob es stabil ist, anzeigen, aufschreiben.

While- und For-Schleifen tragen einen Wert von einem Durchlauf zum nächsten. Ein Fehler läuft auf einer eigenen Leitung. Eine Laufleiste bietet Highlight Execution, Probes, Breakpoints und Einzelschritt. FlowLab hat 37 eigene Knotentypen.

[FlowLab in der Dokumentation öffnen.](/de/flow/flowlab/)

## Ihre LabVIEW-VIs übernehmen und ihre Verdrahtung behalten

Importieren Sie eine .vi, und FlowLab öffnet sie als Diagramm-Tab mit den eigenen Leitungen des VI. Sie erhalten die Konstanten mit ihren Werten und jeden Frontpanel-Anschluss als Bedienelement oder Anzeige. Aufrufe anderer VIs kommen mit Namen an, Schleifen und Case-Strukturen mit ihren Rümpfen.

Alle 425 VIs des MIT-lizenzierten Icon-Editors von NI liefen durch den Reader. Die Leitungsanzahl stimmte bei jedem mit dem unabhängigen Referenz-Reader überein. Eine Primitive kommt als benannter Knoten an, verdrahtet wie zuvor. Tauschen Sie sie gegen den FlowLab-Knoten mit derselben Aufgabe, und das Diagramm läuft. Der Importdialog listet auf, was angekommen ist, bevor etwas hinzugefügt wird.

[Ein LabVIEW-VI importieren, Schritt für Schritt.](/de/guides/labview-vi-import/)

## Ein VI aus dem Flow-Editor oder über die Admin-API importieren

Wählen Sie im Flow-Editor **Importieren** und dann die `.vi`-Datei. Der Dialog listet jede Lücke auf, und nichts wird hinzugefügt, bis Sie auf **Importieren** klicken. Das Lesen eines VI speichert und deployt nichts.

Über die Admin-API rufen Sie `POST /flows/import-vi` mit dem Dateinamen und dem VI als Base64 auf. Ein Agent ruft das Tool `import_vi` auf.

## Genau sehen, was mitkommt

- Die Beschreibung des VI und die LabVIEW-Version, die es gespeichert hat.
- Die Namen auf dem Frontpanel, in der Reihenfolge, in der die Datei sie hält.
- Das Blockdiagramm, als FlowLab-Diagramm-Tab mit den eigenen Leitungen des VI.
- Die Konstanten mit ihren nach Typ gelesenen Werten und jeden Frontpanel-Anschluss als Bedienelement oder Anzeige.
- Aufrufe anderer VIs mit Namen, Schleifen und Case-Strukturen sowie das Diagramm jeder Struktur als eigener Tab.
- Freie Beschriftungen und Kommentare im Diagramm.

Das Ergebnis kommt als Flows an. Ein Kommentar im ersten sagt all das, sodass ein importiertes VI nie als von Ihnen gezeichnetes Diagramm durchgeht.

## Was Sie von Hand fertigstellen

LabVIEW nummeriert seine Primitiven, und die Tabelle, was jede Nummer bewirkt, bleibt in LabVIEW. Eine Primitive kommt als benannter LabVIEW-Knoten an, verdrahtet wie zuvor. Ersetzen Sie sie durch den FlowLab-Knoten mit derselben Aufgabe, und das Diagramm läuft. Die Fehlerliste nennt jede einzelne.

FlowLab rät an dieser Stelle nie. Eine Vermutung liefert Zahlen, die richtig aussehen und es nicht sind, die schlimmste Antwort an einem Prüfstand.

Jedes Mal listet der Dialog auf, was der Reader unberührt lässt:

- die Einstellungen innerhalb der Knoten,
- die Standardwerte, Bereiche und Formate der Frontpanel-Bedienelemente,
- das Layout des Frontpanels,
- der Inhalt der VIs, die es aufruft.

Jedes aufgerufene VI ist eine eigene Datei, importieren Sie es also ebenfalls.

## Nachweis: Der Reader lief über mehr als 425 echte VIs

Der Reader lief über alle 425 VIs des MIT-lizenzierten NI-Icon-Editors, gespeichert von LabVIEW. Bei jedem entspricht seine Leitungsanzahl der Zahl der Signale, die der unabhängige pylabview-Reader in derselben Datei findet. Keine Leitung hat keine Quelle oder keinen Besitzer, und kein VI wird abgelehnt. [FlowLab](/de/flow/flowlab/) hat den Rest des Diagrammmodells. Der [Flow-Schnellstart](/de/flow/quick-start/) gibt Ihnen eine Runtime zum Importieren.

## Antworten auf die Fragen, die Prüfingenieure zuerst stellen

### Was sind die besten LabVIEW-Alternativen für einen Prüfstand?

HotLoop FlowLab behält Ihre VIs und zeichnet den Datenfluss im Browser. Es importiert eine .vi, läuft unter Linux und schreibt ein TDMS-Log, das Sie mit den eigenen Werkzeugen von NI öffnen.

### Kann FlowLab ein LabVIEW-VI öffnen?

Ja. Wählen Sie die .vi im Importdialog des Flow-Editors. FlowLab liest die Frontpanel-Namen und das Blockdiagramm. Das umfasst Konstanten, Anschlüsse, Aufrufe anderer VIs, Schleifen, Case-Strukturen und die Leitungen dazwischen. Es listet auf, was angekommen ist, bevor etwas hinzugefügt wird.

### Gibt es eine kostenlose LabVIEW-Alternative für Linux?

Ja. FlowLab läuft unter Linux und öffnet sich im Browser. Die Nutzung von HotLoop zu Hause ist kostenlos, ebenso durch Schulen, gemeinnützige Organisationen und Behörden. Die geschäftliche Nutzung läuft über EmberNET, wo sie ebenfalls kostenlos ist.

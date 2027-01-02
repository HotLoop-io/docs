---
title: "Node-RED-Alternativen für Ihre Flows"
description: "Node-RED-Alternativen, die Ihre flows.json ausführen: HotLoop Flow ergänzt Queue-Obergrenzen, Deploy-Protokolle, Tracing und fertige Glass-Bildschirme."
sidebar:
  label: "Von Node-RED zu Flow"
---

Sie haben es in Node-RED gebaut, und es läuft. Führen Sie dieselbe flows.json in HotLoop Flow aus. Sie sehen an Ihrem Schreibtisch, was Ihr Eingreifen braucht, bevor eine Linie es Ihnen zeigt.

## Eine Node-RED-Alternative, die Sie produktiv einsetzen können

Der Wildwuchs in Node-RED kostet Sie. HotLoop überführt dieselben Verbindungen in ein System, das Ihnen gehört, mit 21 nativen Treibern und HotLoop-Glass-Bildschirmen. [Richten Sie eine kostenlose Demo ein](https://hotloop.io/free-demo/).

## Ein Node-RED-HMI, das Sie produktiv einsetzen können

Sie haben die Flows gebaut, und jetzt brauchen Sie ein Node-RED-HMI, das in der Produktion hält. HotLoop Glass ist dieses HMI. [Richten Sie eine kostenlose Demo ein](https://hotloop.io/free-demo/).

## Node-RED-Alternativen, die Ihre Flows behalten

Flow liest Node-REDs v1-flows.json, das flache JSON-Array hinter jedem Node-RED-Export und jedem Eintrag der Flow-Bibliothek. Zeigen Sie es auf Ihre Datei, und es läuft. Ein Knotentyp, den dieser Build nicht kennt, übersteht Laden und Speichern mit allen Eigenschaften unversehrt. Sie können einen Flow hier ausführen und ihn danach an Node-RED zurückgeben.

Wir haben die 62 aufgezeichneten Beispiel-Flows von Node-RED selbst durch beide Runtimes geschickt. Flow liefert bei allen 62 das, was Node-RED liefert. Flow listet vor dem Deploy jeden Knoten auf, den es überspringt, sodass jede Überraschung an Ihrem Schreibtisch passiert.

[Lesen Sie den Migrationsleitfaden.](/de/flow/migrating-from-node-red/)

## Ein Node-RED-HMI, das fertig ankommt

Ein Node-RED-HMI heißt, den Bildschirm selbst zu bauen. Glass-Karten kommen fertig: Anzeigen, Trends, Schreibtasten und Alarmlisten. Ein Layout klappt sich vom Panel-PC bis zum Smartphone zusammen. Jeder Schreibvorgang einer Taste läuft durch Safe writes, sodass der Bildschirm nie von selbst eine Maschine ansteuert.

[So funktioniert Glass.](https://hotloop.io/features/#glass)

## 1. Die Flows-Datei übernehmen

Flow liest Node-REDs v1-`flows.json`, das flache JSON-Array hinter jedem Node-RED-Export und jedem Eintrag der Flow-Bibliothek. Es lädt und speichert Byte für Byte, sodass die Datei in git gleich bleibt, wenn ein Pod neu startet. Eine Änderung an einer Eigenschaft ist ein Diff von einer Zeile.

## 2. Den Importbericht ausführen

```bash
hotloop-flow import flows.json
```

Der Bericht listet jeden Knotentyp in der Datei auf, auch die in Subflows. Er teilt sie in unterstützt, teilweise unterstützt mit ausformulierter Lücke und nicht unterstützt. Ein Knoten, der auf einen fehlenden oder falschen Konfigurationsknoten zeigt, wird mit der gesuchten ID genannt.

## 3. Die Lücken anhand der Kompatibilitätsmatrix lesen

Jeder Knoten sagt, wie er sich zu Node-RED verhält: vollständig, teilweise, abweichend oder nur in Flow. Ein Test lässt den Build scheitern, wenn ein Knoten teilweise Kompatibilität behauptet, ohne aufzuführen, was fehlt. Die ganze Matrix ist [Node-RED-Kompatibilität](/de/flow/compatibility/).

Die Abweichungen sind gewollt. Jeder Empfänger eines Fan-outs bekommt seine eigene Kopie. Der `exec`-Knoten läuft aus einer Allowlist ohne Shell, und die Datei-Knoten sind eingegrenzt. Jede Queue hat eine Obergrenze, wie [Gegendruck, sichtbar gemacht](/de/flow/back-pressure/) erklärt.

## 4. Die Community-Knoten behalten, auf die sich ein Werk stützt

Flow führt die Node-RED-Typen für Modbus, Dashboard (als HotLoop Glass gezeichnet), PostgreSQL und E-Mail nativ in Go aus. Jeder behält seinen eigenen Typnamen, und ein Flow, der sie nutzt, lädt und läuft unverändert.

Andere Community-Knoten brauchen Node.js, weil sie npm-Pakete sind. Jeder scheitert für sich, mit genanntem Typ, und der Rest des Flows startet. Für das, was Sie selbst schreiben, treten [signierte WebAssembly-Plugins](/de/flow/plugins/) an die Stelle eines npm-Pakets.

## 5. Zugangsdaten mitbringen und das Administratorkonto festlegen

Node-REDs `flows_cred.json` wird schreibgeschützt importiert. Alles, was so gelesen wird, wird beim nächsten Speichern mit authentifizierter Verschlüsselung neu verschlüsselt. Legen Sie das Administratorkonto und das Zugangsdaten-Secret, das Flow braucht, vor dem ersten Start fest, wie der [Schnellstart](/de/flow/quick-start/) zeigt.

## 6. Zeitpläne, JSONata und Link Call prüfen, dann deployen

- **Zeitpläne.** Ein Inject mit Crontab feuert in derselben Minute wie der von Node-RED. Geprüft wurde das an 22 620 Auslösungen in sechs Zeitzonen, beidseits echter Zeitumstellungen.
- **JSONata.** Flows eigene Engine besteht 1 673 der 1 686 veröffentlichten Testfälle. Die 13 Fehlschläge sind in einem Test mit dem Grund für jeden festgehalten. `$moment` sagt Ihnen, was Sie stattdessen verwenden, statt still zu scheitern.
- **Link Call.** Es funktioniert, mit dem Rückgabemodus von Link Out.

Dann deployen. Das Deploy zeigt die Änderung auf der Arbeitsfläche und in Worten. Es fragt nach einer Notiz und führt ein Protokoll, das Sie vergleichen und zurückrollen können. [Node-RED-Flows übernehmen](/de/flow/migrating-from-node-red/) hat die lange Fassung jedes Schritts. [HotLoop Flow installieren](/de/flow/install/) bringt eine Runtime zum Laufen.

## Antworten auf die Fragen, die Käufer zuerst stellen

### Was ist die beste Node-RED-Alternative für die Industrieautomatisierung?

HotLoop Flow behält Ihre Flows. Es führt dieselbe flows.json aus. Es ergänzt eine Obergrenze für jede Queue, ein Protokoll jedes Deploys, Tracing, Replay und einen abgeschotteten Function-Knoten.

### Kann ich meine Node-RED-Flows in HotLoop Flow importieren?

Ja. Flow liest die flache flows.json, in der jeder Node-RED-Export geschrieben ist, und führt sie aus. Eine Datei wird Byte für Byte geladen und gespeichert, sodass eine Änderung an einer Eigenschaft in git ein Diff von einer Zeile bleibt.

### Gibt es ein Node-RED-HMI, das sofort einsatzbereit ist?

Ja. HotLoop Glass liefert Anzeigen, Trends, Schreibtasten und Alarmlisten als fertige Karten, sodass Sie sich den Bau des Bildschirms sparen. Jeder Schreibvorgang läuft durch Safe writes.

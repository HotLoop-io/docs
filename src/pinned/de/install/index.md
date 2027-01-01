---
title: "HotLoop installieren und Ihre SPS heute lesen"
description: "Installieren Sie jedes HotLoop-Produkt mit Helm auf k3s oder Podman Quadlet auf einer Box, und jede Box folgt dem Stable-Tag und aktualisiert sich selbst."
sidebar:
  label: "Installation"
---

Sie wollen, dass HotLoop Ihre Anlagen ohne lange Einrichtung liest, und zwei echte Installationswege bringen Sie dorthin. Nutzen Sie Helm auf k3s oder einem beliebigen Kubernetes, oder Podman mit Quadlet auf einer Box, die nicht in einem Cluster läuft. Beide laufen weiter, auch wenn die Shell, die sie gestartet hat, längst beendet ist. Ein einfaches `podman run` eignet sich zum Ausprobieren, und die Seite zu Flow sagt das, aber es ist keine Installation.

## Wählen Sie den Installationsweg, der zu Ihrer Box passt

| Sie haben | Nutzen Sie | Seite |
|---|---|---|
| Einen k3s- oder Kubernetes-Cluster | Helm | [k3s und Helm](/de/install/helm/) |
| Ein Board, ein NUC oder einen kleinen Industrie-PC, ohne Cluster | Podman Quadlet | [Podman Quadlet](/de/install/quadlet/) |
| Beides, und Sie wollen wissen, wie sich Updates verhalten | | [Sichere Updates](/de/install/auto-update/) |

## Installieren Sie heute eines von acht Produkten

| Produkt | Neuestes Release | Helm | Quadlet | Hier starten |
|---|---|---|---|---|
| [HotLoop IoT](/de/iot/overview/) | {{hotloop}} | Ja | Ja | [IoT installieren](/de/iot/install/) |
| [HotLoop Edge](/de/edge/overview/) | {{hotloop}} | Ja | Ja | [Edge installieren](/de/edge/install/) |
| [HotLoop Gateway](/de/gateway/overview/) | {{hotloop}} | Ja | Ja | [Das Gateway installieren](/de/gateway/install/) |
| [HotLoop Relay](/de/relay/overview/) | {{hotloop}} | Ja | Ja | [Das Relay installieren](/de/relay/install/) |
| [HotLoop Flow](/de/flow/overview/) | {{flow}} | Ja | Ja | [Flow installieren](/de/flow/install/) |
| [HotLoop Cascade](/de/cascade/overview/) | {{cascade}} | Ja, ohne Login | Ja, ohne Login, siehe [Cascade mit Podman Quadlet](/de/cascade/quadlet/) | [Cascade betreiben](/de/cascade/running/) |
| [HotLoop for CODESYS](/de/codesys/overview/) | {{codesys}} | Ja, oder der EmberCORE App Store | Nein | [HotLoop for CODESYS installieren](/de/codesys/install/) |
| [HotLoop Transmitter](/de/transmitter/overview/) | 1.3.0 | Nein, es ist eine CODESYS-Bibliothek | Nein, es ist eine CODESYS-Bibliothek | [Transmitter installieren](/de/transmitter/install/) |

HotLoop IoT, Edge, Gateway und Relay kommen im Gleichschritt aus einem Tag und teilen sich deshalb eine Versionsnummer. Flow, Cascade, HotLoop for CODESYS und Transmitter haben jeweils eine eigene. Die Quadlet-Units für IoT, Edge und Gateway brauchen Podman 5.0 oder neuer, und die Unit für Relay lief auf Podman 4.9.3. Debian Bookworm liefert Podman 4.3 ohne Quadlet, also gehört eine kostengünstige Box auf Trixie oder neuer.

## Installieren Sie über den EmberNET App Store in 1 Minute 7 Sekunden

Auf EmberNET ist der App Store die Installation. Er führt dasselbe Helm-Chart für Sie auf dem gewählten Knoten aus, sodass Sie Chart, Values-Datei und Kommandozeile überspringen. Wir haben es auf einem echten Knoten gestoppt: 1 Minute 7 Sekunden vom Öffnen des App Stores bis zu Live-Messwerten auf dem Board.

<figure>
<video controls preload="none" playsinline width="1920" height="1080" poster="/embernet-install/poster.webp" aria-label="Installing HotLoop Gateway from the EmberNET App Store, start to live data in 1 minute 7 seconds" style="width:100%;height:auto;aspect-ratio:16/9">
<source src="/embernet-install/install-hotloop-on-embernet.mp4" type="video/mp4" />
<source src="/embernet-install/install-hotloop-on-embernet.webm" type="video/webm" />
Ihr Browser kann dieses Video nicht abspielen. <a href="/embernet-install/install-hotloop-on-embernet.mp4">Herunterladen</a>.
</video>
<figcaption>One take, real time. The clock runs from the moment the App Store opens until HotLoop is reading data, and the wait for the install is shown at four times speed.</figcaption>
</figure>

1. Öffnen Sie in EmberCORE den **App Store**.

   ![Der EmberCORE App Store mit den Filtern Kategorie, Herausgeber und Sortierung](/embernet-install/hotloop-install-01-app-store.webp)

2. Wählen Sie die Kategorie **HotLoop** und drücken Sie bei HotLoop Gateway auf **Bereitstellen**. Jedes HotLoop-Produkt hat in dieser Kategorie seine eigene Karte.

   ![Der App Store, gefiltert auf die Kategorie HotLoop, mit den Karten HotLoop Cascade, Edge, Relay, Flow, Gateway und IoT](/embernet-install/hotloop-install-02-hotloop-apps.webp)

3. Wählen Sie den Knoten und drücken Sie erneut auf **Bereitstellen**.

   ![Der Dialog zum Bereitstellen von HotLoop Gateway mit gewähltem Knoten](/embernet-install/hotloop-install-03-choose-node.webp)

4. EmberCORE bestätigt die Installation, und HotLoop Gateway erscheint unter **Laufende Apps** mit seiner Version und seiner Flux-Adresse.

   ![Die EmberCORE-Meldung, dass HotLoop Gateway auf dem Knoten installiert wird](/embernet-install/hotloop-install-04-installing.webp)

   ![Laufende Apps mit HotLoop Gateway im Zustand Läuft, mit Version, Flux-Adresse online und den Schaltflächen Starten, Öffnen, Pod-Shell, Geräte-Shell und Entfernen](/embernet-install/hotloop-install-05-running.webp)

5. Drücken Sie auf **Starten**. EmberCORE meldet Sie an, und HotLoop öffnet sich mit den Zustandswerten der Box schon in Betrieb, sodass Sie als Erstes Live-Daten sehen.

   ![HotLoop Gateway in EmberCORE geöffnet und angemeldet, mit einem Gerät, 4 von 4 Tags melden und ohne Alarme, mit Glass im Menü](/embernet-install/hotloop-install-06-hotloop-signed-in.webp)

6. Pinnen Sie die Tags, die Ihnen wichtig sind, und sie werden zu Live-Anzeigen auf dem Board.

   ![Der Dialog zum Anpinnen von Tags mit den CPU-, Speicher- und Datenträger-Tags des Knotens](/embernet-install/hotloop-install-07-pin-a-tag.webp)

   ![Das HotLoop-Board mit Live-Anzeigen für CPU-, Speicher- und Datenträgerauslastung des Knotens, mit Glass im Menü](/embernet-install/hotloop-install-08-board-live.webp)

Die EmberNET-Dokumentation führt dieselbe Installation Seite für Seite vor: [HotLoop Gateway auf EmberNET](https://embernet.ai/docs/app-store/hotloop).

## Sichern Sie Ihre Daten, bevor sich eine echte Anlage darauf verlässt

- Lesen Sie [das Write Gate](/de/gateway/write-gate/). Es ist in jedem Produkt gleich, und deshalb bewegt nichts eine Maschine, die Sie nicht scharfgestellt haben.
- Legen Sie die Datenbank auf einer kostengünstigen Box auf eine USB-SSD und nicht auf die SD-Karte. Der Verlauf schreibt den ganzen Tag, jeden Tag, und genau daran nutzen sich SD-Karten ab.
- Sichern Sie den Schlüssel für die Gerätepasswörter. Er liegt außerhalb der Datenbank und außerhalb eines Backups, gehört also zu Ihren Daten. [Backups](/de/iot/backup/) erklärt, wie.
- Machen Sie ein Backup, bevor Sie einen Standort auf ein höheres Produkt heben oder über ein Release hinweg aktualisieren, und kopieren Sie es von der Box weg.

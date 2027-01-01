---
title: "HotLoop for CODESYS: echt erprobt"
description: "Sehen Sie, wogegen HotLoop for CODESYS gelaufen ist, von einer Live-CODESYS-Runtime auf einem k3s-Knoten bis zu Bare Metal, und was veröffentlicht ist."
sidebar:
  label: "Stand"
---

Bevor Sie HotLoop neben eine SPS stellen, wollen Sie wissen, wogegen es wirklich gelaufen ist. Diese Seite listet auf, was veröffentlicht und was bewiesen ist.

## Laden Sie das veröffentlichte Chart und das Provisioner-Image

- **Das Chart.** `hotloop-codesys` {{codesys}} steht im Index unter `{{codesysChartRepo}}`, veröffentlicht am 2026-12-20, mit jeder früheren Version daneben. Es umhüllt HotLoop {{codesysNeeds}}. [Die Versionshinweise](/de/releases/codesys-0-3-5/) sagen, was jedes Chart geändert hat, sodass Sie wissen, was sich bewegt hat, bevor Sie {{codesys}} installieren.
- **Das Provisioner-Image.** `ghcr.io/hotloop-io/hotloop-provision` in 0.3.3 lässt sich ohne Login für amd64 und arm64 laden, und das Chart führt es aus.
- **Der App-Store-Eintrag.** Der EmberCORE App Store listet es, und EmberNET installiert es auf Ihrem Tenant.

## Wogegen es gelaufen ist: eine echte Runtime auf einem k3s-Knoten

Das Chart lief auf einem k3s-Knoten mit Store-förmigen Werten. Derselbe Knoten führte eine echte CODESYS-Control-for-Linux-SL-4.22.0.0-Runtime mit einem Demoprogramm und ein HotLoop-Edge-Image aus. Es lieferte all das:

- Das Gerät, seine Tags (keiner beschreibbar), sein Alarm und sein Bildschirm erschienen ohne Handgriff.
- Jeder Wert wurde gut gelesen und bewegte sich.
- Die Pods kamen nach dem Löschen eines Pods zurück.
- Bei einem Neustart der Runtime las sich die Installation als schlecht mit der Begründung "die Runtime der SPS antwortet nicht". Sie kam etwa 88 Sekunden später von selbst zurück.
- Eine signierte Anmeldung aus dem Dashboard meldete eine Person als Bediener oder Admin an. Eine falsche App, ein falscher Tenant, eine abgelaufene, ein falscher Aussteller und eine manipulierte wurden jeweils abgelehnt.
- Das veröffentlichte Chart wird mit Helm aus dem Live-Index gerendert.

Der CODESYS-Treiber im HotLoop-Kern ist der Konnektor darunter. Er ist live gegen eine CODESYS-Control-for-Linux-SL-4.22.0.0-Runtime für Lesen und Schreiben verifiziert. Das alles lief auch auf Bare Metal (2026-11-17).

## Ein Profil erzeugt einen Bildschirm und ein oder mehrere Geräte

Ein Profil erzeugt einen Bildschirm, und es erzeugt ein Gerät aus `device` oder mehrere beliebiger Protokolle aus `devices`. [Die Roadmap](/de/codesys/roadmap/) sagt, was als Nächstes kommt.

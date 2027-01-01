---
title: "HotLoop for CODESYS neben einer Runtime"
description: "Installieren Sie HotLoop for CODESYS aus dem EmberCORE App Store oder mit Helm und sehen Sie, was der Knoten braucht, was es selbst tut und wie Sie es prüfen."
sidebar:
  label: "Installation"
---

Sie können Bildschirme neben Ihrer CODESYS-Runtime mit einer Installation haben. HotLoop for CODESYS ist ein Helm-Chart, `hotloop-codesys`, das HotLoop Edge und einen Provisioner auf demselben Knoten wie die Runtime installiert. Das Chart ist unter `{{codesysChartRepo}}` veröffentlicht, mit {{codesys}} als neuestem, und das Provisioner-Image lässt sich ohne Login laden. Auf EmberNET ist es eine App-Store-App, und überall sonst ist es Helm auf k3s.

## Prüfen Sie vier Dinge auf dem Knoten, bevor Sie installieren

- **Eine CODESYS-Runtime auf demselben Knoten, die ihren OPC-UA-Server auf Port 4840 veröffentlicht.** Der Provisioner ermittelt die Adresse des eigenen Knotens aus Kubernetes und liest `<node address>:4840`. Das Chart der Runtime veröffentlicht diesen Port auf dem Host.
- **Eine Symbol Configuration im SPS-Programm** mit eingeschaltetem *Support OPC UA features*, die die Variablen auflistet, die Sie sehen wollen, oder `{attribute 'symbol' := 'read'}` an ihnen in der Deklaration. Eine SPS ohne Symbol Configuration beantwortet die Einrichtung mit einer Meldung, die Ihnen sagt, dass Sie eine hinzufügen sollen. Das ist die einzige Änderung am SPS-Projekt.
- **HotLoop {{codesysNeeds}}**, das das Chart umhüllt. Der CODESYS-Konnektor kam mit HotLoop 4.19.4. Das Chart hängt vom Chart `hotloop-edge` auf der Linie `~{{codesysNeeds}}` ab.
- **Ein Profil.** Ein Secret mit einem Schlüssel. [Die Profilseite](/de/codesys/profile/) zeigt seine Form.

## Aus dem EmberCORE App Store

Das Chart ist für Mitarbeiter markiert, daher listet der Store es für das EmberNET-Personal, das es auf dem Tenant des Kunden installiert. Fragen Sie den, der Ihren Tenant betreut, und er erledigt es für Sie. Der Store schreibt das Profil als `<release>-profile` in den Namespace des Tenants. Er gibt dem Chart außerdem den gewählten Knoten und die Labels des Tenants mit und übergibt den öffentlichen Schlüssel des Dashboards für die Anmeldung. Danach bleibt nichts mehr zu tun.

## Installieren Sie mit Helm auf k3s

```bash
kubectl -n <namespace> create secret generic <release>-profile --from-file=profile.json
helm repo add hotloop-codesys {{codesysChartRepo}}
helm repo update
helm install <release> hotloop-codesys/hotloop-codesys --version {{codesys}} -n <namespace>
```

Nennen Sie das Secret `<release>-profile`, oder ändern Sie, wonach das Chart sucht, mit `profile.existingSecret` (das Secret) und `profile.key` (der Schlüssel, standardmäßig `profile.json`). Um die Installation an den Knoten der Runtime zu binden, setzen Sie `nodeSelector`. Für HotLoop allein ohne Profil, zum Einrichten von Hand, installieren Sie mit `--set provisioner.enabled=false`.

## Lassen Sie die Runtime im Netz des Knotens laufen

Eine Runtime, die aus ihrem Chart mit `network.hostNetwork=true` installiert wurde, belegt den Host-Port 8080 für WebVisu, sodass die Seite von HotLoop dort nicht ebenfalls auf 8080 lauschen kann. Das Chart lässt die Seite von HotLoop im Pod auf 8090 lauschen. Es behält den Service auf 8080, sodass die App-Store-Kachel und der Provisioner sie wie zuvor erreichen. Installieren Sie bei beiden mit eingeschaltetem Host-Netzwerk:

```bash
helm install <release> hotloop-codesys/hotloop-codesys --version {{codesys}} -n <namespace> \
  --set hotloop-edge.hostNetwork=true --set hotloop-edge.service.targetPort=8090
```

Die OPC-UA-PubSub-Listener von HotLoop binden einen UDP-Port exklusiv, zwei Listener auf einem Port können also nicht beide verbinden. Der Provisioner lehnt ein Profil ab, das das verlangt, und sagt warum.

## Sehen Sie zu, wie sich die Installation selbst einrichtet

1. HotLoop Edge startet auf diesem Knoten mit SQLite auf dem local-path-Speicher des Knotens. Kein Datenbank-Pod, ein Replikat, und die Update-Strategie ist `Recreate`.
2. Der Provisioner startet auf demselben Knoten. Er liest das eingehängte Profil bei jedem Durchlauf, sodass ein neueres Profil eine laufende Installation erreicht. Er wartet auf HotLoop und auf die CODESYS-Runtime des Knotens und richtet dann Gerät, Variablen, Alarme und Bildschirm des Profils ein.
3. Er schaut alle fünf Minuten erneut nach und hält das Gerät aktuell, wenn sich das SPS-Programm ändert. Variablen, die ein Profil auflistet und die die SPS jetzt hat, werden hinzugefügt, und eine, die die SPS nicht mehr hat, liest sich mit dem Grund des Servers als schlecht.
4. Beide Pods tolerieren `node.kubernetes.io/unreachable` und `not-ready` ohne `tolerationSeconds`, sodass ein Knoten, der seine Control Plane verliert, sie behält. Das Chart bringt das selbst mit und hängt nicht von der Einstellung des Clusters ab.

Der OPC-UA-Server, der eingebettete Broker, die Edge-Veröffentlichung mit Store-and-Forward und Backups sind alle ab dem ersten Start aktiv. Jede HotLoop-Edge-Funktion ist neben der Runtime da, und die Werte von `hotloop-edge` ändern jede davon.

## Bestätigen Sie, dass es Ihre SPS liest

```bash
kubectl -n <namespace> logs deploy/<release>-provision
```

Ein guter Start meldet, dass das Gerät mit seinen Variablen eingerichtet wurde, keine davon schreibbar, und dass die Alarme und der Bildschirm angelegt wurden. Öffnen Sie den HotLoop-Service, melden Sie sich als `admin` an und sehen Sie sich Geräte und Glass an. Das Admin-Passwort steht im Release-Secret, genau wie bei jedem HotLoop-Chart.

## Melden Sie Personen vom Dashboard aus an

Ab HotLoop 4.19 meldet das Edge-Chart eine Person anhand der signierten Assertion des EmberCORE-Dashboards an (die `embernetSignin`-Werte, vier `HOTLOOP_AUTH_ASSERTION_*`-Variablen und die Service-Annotation `embernet.ai/signin: assertion`). Dieses Chart erbt all das vom Subchart `hotloop-edge`, und der Store übergibt ihm den öffentlichen Schlüssel. Der Provisioner nutzt das Admin-Konto des Charts, das die lokale Anmeldung weiterhin erlaubt. In einem Testcluster meldete eine gültige Assertion eine Person als Bediener oder Admin an. Eine falsche App, ein falscher Tenant, eine abgelaufene, ein falscher Aussteller und eine manipulierte wurden jeweils abgelehnt.

## Auf Bare Metal laufen lassen, gerendert aus dem Live-Index

Es lief auf Bare Metal (2026-11-17), und das Chart wird mit Helm aus dem Live-Index gerendert. [Wo es steht](/de/codesys/where-it-stands/).


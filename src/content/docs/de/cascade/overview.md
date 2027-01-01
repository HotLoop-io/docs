---
title: "Cascade: Jobs, die Neustarts überstehen"
description: "Lassen Sie die Anlage mit allem sprechen: Workflows mit Prüfpunkten, Wiederholungen als Datenbankzeile, in einer statischen Go-Binärdatei."
---

Cascade bringt die Anlage mit allem anderen ins Gespräch und hält sie im Gespräch, wenn eine Verbindung abreißt. Ein Alarm, ein Webhook, ein Zeitplan, eine neue Zeile oder ein MQTT-Schwall wird zu einem Stapel von Elementen. Die Elemente laufen durch Schritte, die echte Systeme mit echten Zugangsdaten aufrufen. Startet die Box neu oder fällt ein Worker mittendrin aus, übernimmt ein anderer Worker beim nächsten unfertigen Schritt. Jeder fertige Schritt bekommt einen Prüfpunkt, sodass der Job innerhalb einer Minute weiterläuft. Ein abgebrochener Schritt läuft mit demselben Idempotenzschlüssel erneut. Ist eine API nicht erreichbar, wartet ein Schritt mit Wiederholungsrichtlinie und versucht es erneut. Jeder Wiederholungsversuch ist eine Zeile in der Datenbank, sodass er einen Neustart übersteht.

Es ist eine einzige statische Go-Binärdatei. Betreiben Sie sie auf SQLite auf einer günstigen Box oder auf Postgres mit so vielen k3s-Workern, wie Sie möchten. Postgres ist zugleich die Warteschlange, sodass ein Anlagen-Cluster kein Redis betreiben muss.

## Was Cascade sicher und offen hält

Cascade hält die Anlage im Gespräch mit allem anderen, und vier Entscheidungen machen das sicher für Ihre Anlagen und Ihr Team.

**Ihre Anlagen bewegen sich nur über Safe writes.** Cascade liest und abonniert, während alles, was ein Ventil bewegt oder einen Sollwert ändert, über die Safe writes von HotLoop läuft. Das Audit des Write Gate sieht deshalb jeden Schreibvorgang, gleich welcher Workflow ihn ausgelöst hat. Ihr Audit-Protokoll bleibt ehrlich, weil kein Workflow eine Hintertür zur SPS hat.

**Ausdrücke bleiben klein, sicher und endlich.** Feldausdrücke nutzen expr, dieselbe kleine Sprache wie die Automationen von HotLoop. Sie endet immer und berührt weder Betriebssystem noch Netzwerk noch Dateisystem, sodass expr in jedem Feld sicher ist. JavaScript lebt an genau einer Stelle. Der Code-Schritt führt es in einem getrennten, abgeschotteten Prozess aus, ohne Geheimnisse, ohne Netzwerk und ohne Dateisystem. Hält man JavaScript aus allen anderen Feldern heraus, bleibt auch die Remote-Code-Ausführung draußen.

**Jede Funktion kommt bei allen an.** SSO, erzwungene MFA, RBAC, Audit, Versionsverlauf, API-Schlüssel mit begrenztem Umfang und HA-Worker kommen bei allen an. Im Code gibt es nirgends eine Lizenzprüfung, sodass später nichts zurückgenommen wird.

**Cascade läuft ohne die Cloud.** Es gibt keinen Lizenzserver und keine Cloud-Abhängigkeit. Die einzigen Verbindungen, die die Box verlassen, sind die Aufrufe Ihrer Schritte und der OTLP-Endpunkt, den Sie nennen. Jeder Aufruf eines Schritts läuft durch eine einzige Egress-Richtlinie. Nichts wird irgendwohin gesendet, bis Sie es nennen.

## Setzen Sie Cascade in Ihrer Anlage ein

Jeder fertige Schritt bekommt einen Prüfpunkt, sodass ein Job nach einem Ausfall dort weitermacht, wo er stehen blieb. [Cascade betreiben](/de/cascade/running/), es [mit Podman Quadlet](/de/cascade/quadlet/) betreiben oder [die Cascade-Roadmap](/de/cascade/roadmap/) lesen. Sie setzen es in einer Anlage ein? [HotLoop im Unternehmen nutzen](/de/business/) behandelt Lizenzen und wie Sie uns erreichen.

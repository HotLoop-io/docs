---
title: "Hängende Jobs erkennen, bevor jemand klagt"
description: "Lesen Sie Health, Readiness, Prometheus-Metriken und Traces jedes Laufs und Schritts, damit ein hängender Job im Diagramm auffällt, nicht in einer Beschwerde."
---

Sehen Sie einen hängenden Job in einem Diagramm, bevor er zur Beschwerde wird. `/healthz` sagt, dass der Prozess läuft. `/readyz` sagt, dass er seine Arbeit tun kann: Die Datenbank antwortet und hat das Schema, das diese Binärdatei braucht. `/metrics` ist Prometheus und meldet:

- Ausführungen nach Status und wie lange sie dauerten
- die Zeit in jedem Schritttyp
- wie viele Ausführungen in der Warteschlange, in Arbeit oder wartend sind und wie lange die älteste schon wartet
- die Latenz von Webhooks
- Fehler bei der OAuth-Erneuerung
- welche Trigger eine Verbindung halten

Die drei Endpunkte teilen sich die Hauptadresse oder bekommen mit `HOTLOOP_CASCADE_OPS_LISTEN` eine eigene. Ein Worker hat keine andere Adresse und nutzt daher `:8081`. Setzen Sie `HOTLOOP_CASCADE_METRICS_TOKEN`, dann verlangt `/metrics` ein Bearer-Token.

Jede Ausführung ist ein OpenTelemetry-Trace mit einem Span je Schritt. Nennen Sie einen OTLP-Endpunkt über die Standardvariablen (`OTEL_EXPORTER_OTLP_ENDPOINT` und ihre Familie), dann gehen die Spans dorthin. Ohne Angabe wird nichts gesendet. Die Trace-ID ist die ID der Ausführung oder der Trace des Aufrufers, wenn ein Webhook mit einem `traceparent` ankommt. Der HTTP-Schritt gibt einen an das weiter, was er aufruft.

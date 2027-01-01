---
title: "Se en fastlåst jobb før noen klager"
description: "Les helse, beredskap, Prometheus-målinger og spor for hver kjøring og hvert steg, så en fastlåst jobb vises i en graf og ikke i en klage."
---

Se en fastlåst jobb i en graf før den blir en klage. `/healthz` sier at prosessen lever. `/readyz` sier at den kan gjøre jobben: databasen svarer og har skjemaet denne binærfilen trenger. `/metrics` er Prometheus og rapporterer:

- kjøringer etter status og hvor lang tid de tok
- tiden brukt i hver stegtype
- hvor mange kjøringer som står i kø, kjører eller venter, og hvor lenge den eldste har ventet
- webhook-latens
- feil ved fornyelse av OAuth
- hvilke triggere som holder en tilkobling

De tre endepunktene deler hovedadressen, eller får en egen med `HOTLOOP_CASCADE_OPS_LISTEN`. En worker har ingen annen adresse, så den bruker `:8081`. Sett `HOTLOOP_CASCADE_METRICS_TOKEN`, så ber `/metrics` om et bearer-token.

Hver kjøring er ett OpenTelemetry-spor med en span for hvert steg. Oppgi et OTLP-endepunkt med standardvariablene (`OTEL_EXPORTER_OTLP_ENDPOINT` og familien rundt) så sendes spanene dit. Oppgir du ingen, sendes ingenting. Spor-ID-en er kjøringens ID, eller kallerens spor når en webhook kommer med en `traceparent`. HTTP-steget sender en videre til det det kaller.

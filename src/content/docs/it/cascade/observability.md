---
title: "Individua un job bloccato in anticipo"
description: "Leggi salute, prontezza, metriche Prometheus e tracce di ogni esecuzione e passo, e vedi un job bloccato su un grafico, non in una lamentela."
---

Vedi un job bloccato su un grafico prima che diventi una lamentela. `/healthz` dice che il processo è attivo. `/readyz` dice che può fare il suo lavoro: il database risponde e ha lo schema che serve a questo binario. `/metrics` è Prometheus e riporta:

- le esecuzioni per stato e quanto sono durate
- il tempo speso in ogni tipo di passo
- quante esecuzioni sono in coda, in corso o in attesa, e da quanto aspetta la più vecchia
- la latenza dei webhook
- i fallimenti di rinnovo OAuth
- quali trigger tengono una connessione

I tre endpoint condividono l'indirizzo principale, oppure ne usano uno proprio con `HOTLOOP_CASCADE_OPS_LISTEN`. Un worker non ha altro indirizzo, quindi usa `:8081`. Imposta `HOTLOOP_CASCADE_METRICS_TOKEN` e `/metrics` chiede un token bearer.

Ogni esecuzione è una traccia OpenTelemetry con uno span per ogni passo. Indica un endpoint OTLP con le variabili standard (`OTEL_EXPORTER_OTLP_ENDPOINT` e la sua famiglia) e gli span vanno lì. Se non ne indichi nessuno, non viene inviato nulla. L'id della traccia è l'id dell'esecuzione, oppure la traccia del chiamante quando un webhook arriva con un `traceparent`. Il passo HTTP ne inoltra uno a ciò che chiama.

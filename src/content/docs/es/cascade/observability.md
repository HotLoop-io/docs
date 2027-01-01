---
title: "Vea un trabajo atascado antes de la queja"
description: "Lea salud, disponibilidad, métricas de Prometheus y trazas de cada ejecución y paso, y vea un trabajo atascado en una gráfica, no en una queja."
---

Vea un trabajo atascado en una gráfica antes de que se convierta en una queja. `/healthz` dice que el proceso está vivo. `/readyz` dice que puede hacer su trabajo: la base de datos responde y tiene el esquema que este binario necesita. `/metrics` es Prometheus e informa de:

- ejecuciones por estado y cuánto tardaron
- el tiempo dedicado a cada tipo de paso
- cuántas ejecuciones están en cola, en curso o en espera, y cuánto lleva esperando la más antigua
- la latencia de los webhooks
- los fallos de renovación de OAuth
- qué disparadores mantienen una conexión

Los tres endpoints comparten la dirección principal, o usan una propia con `HOTLOOP_CASCADE_OPS_LISTEN`. Un worker no tiene otra dirección, así que usa `:8081`. Defina `HOTLOOP_CASCADE_METRICS_TOKEN` y `/metrics` pedirá un token bearer.

Cada ejecución es una traza de OpenTelemetry con un span por paso. Indique un endpoint OTLP con las variables estándar (`OTEL_EXPORTER_OTLP_ENDPOINT` y su familia) y los spans se envían allí. Si no indica ninguno, no se envía nada. El id de traza es el id de la ejecución, o la traza del llamante cuando un webhook llega con un `traceparent`. El paso HTTP lo transmite a lo que llama.

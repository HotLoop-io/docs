---
title: "Repérez un job bloqué avant la plainte"
description: "Lisez santé, disponibilité, métriques Prometheus et traces de chaque exécution et étape, et voyez un job bloqué sur un graphe, pas dans une plainte."
---

Voyez un job bloqué sur un graphe avant qu'il devienne une plainte. `/healthz` dit que le processus tourne. `/readyz` dit qu'il peut faire son travail : la base répond et possède le schéma dont ce binaire a besoin. `/metrics` est du Prometheus et rapporte :

- les exécutions par statut et leur durée
- le temps passé dans chaque type d'étape
- combien d'exécutions sont en file, en cours ou en attente, et depuis combien de temps attend la plus ancienne
- la latence des webhooks
- les échecs de renouvellement OAuth
- quels déclencheurs gardent une connexion

Les trois endpoints partagent l'adresse principale, ou prennent une adresse à eux avec `HOTLOOP_CASCADE_OPS_LISTEN`. Un worker n'a pas d'autre adresse, il utilise donc `:8081`. Définissez `HOTLOOP_CASCADE_METRICS_TOKEN` et `/metrics` demande un jeton bearer.

Chaque exécution est une trace OpenTelemetry avec un span par étape. Indiquez un endpoint OTLP avec les variables standard (`OTEL_EXPORTER_OTLP_ENDPOINT` et sa famille) et les spans y partent. Sans endpoint indiqué, rien n'est envoyé. L'id de trace est celui de l'exécution, ou la trace de l'appelant quand un webhook arrive avec un `traceparent`. L'étape HTTP en transmet un à ce qu'elle appelle.

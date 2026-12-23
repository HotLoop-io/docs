---
title: "Notes de version: HotLoop core 4.30.0"
description: "Ce qu'apporte HotLoop core 4.30.0, ce qui change à la mise à jour et ce qu'il faut lire avant de toucher une usine en production."
sidebar:
  label: "4.30.0"
---

Emportez l'ancien historien avec vous, connectez-vous à Kafka comme le broker d'une usine le veut vraiment, et parlez correctement au MQTT Engine d'Ignition.

- **Importez un historien hérité.** Settings, Import history, ou `POST /api/import/history`. Il lit les tables d'historien SQL d'Ignition, le protocole de lignes InfluxDB et le CSV annoté, les valeurs enregistrées de PI Web API, les exports d'AVEVA Historian et de PI, et tout CSV, long ou large. La tendance se poursuit à travers la jointure, un rapport couvre l'année et personne ne garde l'ancien serveur allumé pour consulter quelque chose. Les heures sans fuseau sont lues dans le fuseau que vous donnez, parce que l'export d'un ancien historien est presque toujours en heure locale, et l'import vous indique la première et la dernière lecture pour que vous puissiez les comparer à l'ancienne tendance. Voir docs/HISTORIAN-IMPORT.md.
- **Kafka qui se connecte comme le broker d'une usine.** La cible d'historien Kafka accepte désormais un certificat client (TLS mutuel), Kerberos avec un mot de passe ou un keytab, ou un jeton OAuth, et écrit via un registre de schémas avec Avro, JSON Schema ou Protobuf. Les secrets sont scellés et jamais relus. Un broker qui vous refuse est affiché hors service avec ses propres mots. Voir [Cibles d'historien](/fr/iot/historian-targets/#api-kafka-flux-dévénements).
- **Le publicateur edge parle MQTT Engine.** Des métriques typées avec unités et plages, les écritures d'un hôte passent par la même porte d'écriture que toute autre écriture, et le rebirth est déclaré. Je l'ai exécuté contre MQTT Engine sur Ignition, et ce que voit un hôte est ce que voit une personne.
- **Des tests qui n'ont pas besoin d'internet.** Le test du catalogue de protocoles lit un instantané servi en local et non 26 bundles de hotloop.io, et le test du journal pagine jusqu'à épuisement.
- **Mise à jour depuis la 4.29.0.** Un simple `helm upgrade`. Pas de migration et pas de nouveau secret.

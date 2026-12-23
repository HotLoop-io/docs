---
title: "Note di rilascio: HotLoop core 4.30.0"
description: "Cosa porta HotLoop core 4.30.0, cosa cambia all'aggiornamento e cosa leggere prima di toccare un impianto in funzione."
sidebar:
  label: "4.30.0"
---

Porta con te il vecchio storico, accedi a Kafka come lo vuole davvero il broker di un impianto e parla come si deve con il MQTT Engine di Ignition.

- **Importa uno storico precedente.** Settings, Import history, oppure `POST /api/import/history`. Legge le tabelle dello storico SQL di Ignition, il line protocol di InfluxDB e il CSV annotato, i valori registrati di PI Web API, le esportazioni di AVEVA Historian e PI, e qualsiasi CSV, lungo o largo. Il trend prosegue attraverso la giuntura, un report copre l'anno e nessuno tiene acceso il vecchio server per consultare qualcosa. Gli orari senza fuso vengono letti nel fuso che indichi, perché l'esportazione di un vecchio storico è quasi sempre in ora locale, e l'import ti dice la prima e l'ultima lettura così puoi controllarle con il vecchio trend. Vedi docs/HISTORIAN-IMPORT.md.
- **Kafka che accede come il broker di un impianto.** La destinazione storico Kafka ora accetta un certificato client (TLS reciproco), Kerberos con password o keytab, o un token OAuth, e scrive attraverso uno schema registry con Avro, JSON Schema o Protobuf. I segreti sono sigillati e non vengono mai riletti. Un broker che ti rifiuta viene mostrato giù con le sue stesse parole. Vedi [Destinazioni dello storico](/it/iot/historian-targets/#api-kafka-flusso-di-eventi).
- **Il publisher edge parla MQTT Engine.** Metriche tipizzate con unità e intervalli, le scritture di un host passano per la stessa porta di scrittura di ogni altra scrittura, e il rebirth è dichiarato. L'ho eseguito contro MQTT Engine su Ignition, e ciò che vede un host è ciò che vede una persona.
- **Test che non hanno bisogno di internet.** Il test del catalogo dei protocolli legge uno snapshot servito in locale e non 26 bundle da hotloop.io, e il test del registro pagina finché i dati non finiscono.
- **Aggiornare dalla 4.29.0.** Un semplice `helm upgrade`. Nessuna migrazione e nessun nuovo segreto.

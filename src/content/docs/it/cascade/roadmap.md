---
title: "Roadmap di Cascade"
description: "Ciò che Cascade offre oggi, dall'identità e dalle approvazioni a Git e ai passi di IA, e ciò che farà dopo."
---

Cascade è l'automazione dei flussi di lavoro per l'impianto, in un solo binario. Tutto qui è gratuito, senza livelli a pagamento e senza alcun controllo di licenza nel codice. Tutto ciò che è sotto Già disponibile è in Cascade oggi. Prossimamente indica che cosa farà ogni voce quando arriverà.

## Già disponibile

- **Il motore.** Esecuzioni durevoli, una coda Postgres e worker, espressioni, un passo Code nella sua gabbia, un caveau di credenziali con OAuth2, webhook, pianificazioni e trigger MQTT.
- **Identità e governance.** Utenti con MFA obbligatoria, OIDC, SAML, LDAP e Active Directory, SCIM, ruoli personalizzati, progetti e RBAC, audit, cronologia delle versioni, segreti esterni, streaming dei log, variabili, cartelle, statistiche e politiche di oscuramento delle esecuzioni.
- **L'editor in 14 lingue.** Inglese, spagnolo, francese, italiano, tedesco, norvegese bokmål, bulgaro, greco, coreano, giapponese, vietnamita, hindi, cinese semplificato e arabo, con l'arabo scritto da destra a sinistra. Date, numeri e durate seguono la lingua.
- **Un server MCP.** Un agente comanda Cascade dall'esterno, con strumenti per le schermate dell'editor e per eliminare una persona.
- **Moduli con approvazione umana.** Un passo Ask for approval ferma un'esecuzione e chiede a una persona sul telefono, poi prosegue da Approvato o Rifiutato con chi ha risposto, quando e che cosa ha detto.
- **Git, ambienti e istanze protette.** I flussi di lavoro di un progetto vivono in un repository Git, un file ciascuno. Push e pull da una schermata, dall'API o da MCP, e un'istanza protetta riceve i suoi flussi di lavoro solo da Git.
- **Connettori come file.** Descrivete qualsiasi API web in un file e ogni chiamata diventa un passo, con gli strumenti per scriverne, provarne, pubblicarne e installarne uno.
- **Passi di IA.** Ask a model e Run an agent, sul vostro modello, locale o ospitato con la vostra chiave.
- **Scalabilità.** Un ruolo webhook, un limite di concorrenza per flusso di lavoro e molte istanze principali su un solo database che attivano ogni slot pianificato esattamente una volta.
- **Un nuovo editor.** Riscritto in Astro con isole Svelte, incorporato nell'unico binario, con i colori di HotLoop e la modalità chiara o scura del vostro sistema.

## Prossimamente

- **Un costruttore di flussi di lavoro sul vostro modello.** Descrivete un flusso di lavoro a parole e fatelo costruire dal vostro modello, senza nulla di ospitato.

---
title: "Risolvi un rifiuto di avvio di Flow"
description: "Leggi ogni rifiuto di avvio di Flow, che cosa significa e la correzione in una riga."
---

Oltre ai semplici errori di configurazione, come un refuso nel YAML o una porta sbagliata, Flow si rifiuta di avviarsi per cinque motivi. Ogni rifiuto protegge l'impianto. Ognuno stampa la correzione invece di uno stack trace. Chi sta fissando un CrashLoopBackOff legge la risposta nel log.

| Rifiuto | Correzione |
|---|---|
| L'autenticazione è disattivata | Configurare un utente. Oppure, se la rete è davvero isolata e si è deciso di assumersene la responsabilità, impostare `HOTLOOP_FLOW_INSECURE=true` nell'ambiente. `auth.enabled: false` nel file da solo non basta. (Fino alla 2.0.4 inclusa la variabile non faceva nulla e si otteneva comunque questo rifiuto. Corretto nella 2.0.5.) |
| L'autenticazione è attiva senza utenti | Impostare `auth.users`, oppure `HOTLOOP_FLOW_ADMIN_USER` e `HOTLOOP_FLOW_ADMIN_PASSWORD_HASH`. |
| Un `passwordHash` che non è bcrypt | Eseguire `hotloop-flow hash-password`. Questo controllo esiste perché una password in chiaro non finisca mai per errore in un ConfigMap. |
| Nessun segreto per le credenziali | Impostare `HOTLOOP_FLOW_CREDENTIAL_SECRET`. Oppure `HOTLOOP_FLOW_ALLOW_PLAINTEXT_CREDENTIALS=true` se questa istanza non custodisce alcun segreto. |
| `discovery` o `exec` attivi con una lista di consentiti vuota | Elencare ciò che è permesso, oppure disattivare la funzione. Una lista di consentiti vuota letta in modo permissivo è esattamente il modo in cui una capacità ristretta diventa una shell. |

Un singolo nodo difettoso non impedisce mai a Flow di avviarsi. Un flusso con un solo nodo rotto esegue tutti gli altri nodi e registra l'errore. Far girare 40 nodi su 41 e dirlo vale più che fermare una linea per un refuso in una finestra di dialogo. Una allowlist di exec che nomina qualcosa non ancora nel `PATH` avvisa all'avvio. Si risolve di nuovo quando un flusso la usa, perché un volume montato può portarla dopo l'avvio.

Se il file del flusso non si riesce a leggere, Flow prova i backup dal più recente. Tiene il file corrotto accanto come `.corrupt` e registra esattamente su quale backup è ripiegato. Se nessuno è leggibile, si ferma lì. Non parte mai vuoto facendo finta di stare bene mentre tutti i tuoi flussi sono spariti. Un deploy scrive il file del flusso *prima* di fermare il vecchio runtime. Se il salvataggio fallisce, i tuoi flussi precedenti continuano a girare. Quell'ordine è voluto, e un test fallisce se qualcuno lo inverte.

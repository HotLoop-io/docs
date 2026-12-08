---
title: "Note di rilascio: HotLoop Cascade 1.7.1"
description: "Cosa include HotLoop Cascade 1.7.1, cosa cambia con l'aggiornamento e cosa leggere prima di toccare un impianto in funzione."
sidebar:
  label: "1.7.1"
---

## Di cosa si tratta

La 1.7.1 rende Cascade un client MCP. Finora un agente poteva usare Cascade da fuori, tramite il server MCP. Ora un flusso può andare nell'altro senso: un passo agente di IA può usare gli strumenti di server MCP gestiti da altri, come uno storico, un sistema di manutenzione o il servizio di un fornitore, come usa i tuoi altri flussi.

## Aggiungere un server, scegliere i suoi strumenti

Un server MCP è un nuovo tipo di credenziale, Server MCP. Il suo indirizzo e il suo token vivono nel vault delle credenziali come ogni altro segreto, sigillati, mai più mostrati e mai in un registro. Parla i trasporti MCP attuali su TLS, esce attraverso la policy di uscita come ogni chiamata di un flusso, e accetta un certificato CA se il server usa una tua autorità.

Sul passo agente, aggiungi il server e premi Carica gli strumenti. Cascade si collega, elenca ciò che il server offre e tu spunti gli strumenti che l'agente può usare, o li lasci tutti. Aggiorna interroga di nuovo il server. Uno strumento che non hai scelto non viene mai offerto, e se il modello lo chiede comunque gli si dice che non esiste e il server non viene mai chiamato.

## Una persona può dire di sì per prima

Per ogni server scegli quando una chiamata aspetta: mai, per ogni strumento, per ogni strumento che cambia qualcosa, o per gli strumenti che spunti. Una chiamata che aspetta ferma l'esecuzione come fa Chiedi approvazione, sulla stessa pagina, con lo strumento, il server e gli argomenti esatti davanti all'approvatore. Se approva, la chiamata parte. Se rifiuta, o lascia scadere, all'agente si dice che è stata rifiutata e prosegue. Con un no non si chiama nulla.

Ogni chiamata è una riga del registro di audit: quale server, quale strumento, come è finita e chi l'ha approvata. Nomina gli argomenti e mai i loro valori.

## Uno strumento da un flusso

Il nuovo passo MCP: call a tool chiama un singolo strumento con gli argomenti che dai, senza alcun modello, e mette la risposta sull'elemento. Metti un passo Chiedi approvazione davanti quando deve decidere una persona.

## Anche in questa versione

Tutto questo è nell'editor nelle quattordici lingue. Il server MCP ora segna come di sola lettura gli strumenti che si limitano a leggere, così una piattaforma di agenti che chiede prima di una modifica può distinguerli. L'API ha una nuova rotta, `POST /api/v1/credentials/{credential}/mcp-tools`, e il server MCP ha un nuovo strumento, `list_mcp_tools`, che porta il totale a 92. La pagina MCP ha l'intera metà client.

## Aggiornare, e tornare indietro

Nessuna migrazione. Fai `helm upgrade` alla 1.7.1, o lascia che `:stable` aggiorni le unità Quadlet. Tornare alla 1.6.3 è sicuro, perché nulla è cambiato nel database, anche se un flusso che usa un server MCP lì non verrà eseguito.

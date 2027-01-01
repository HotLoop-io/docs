---
title: "Invio alle stazioni di un tenant"
description: "Un file di flussi e i suoi diagrammi FlowLab su ogni installazione Flow di un tenant, una alla volta, con verifica e ripristino in caso di errore."
---

Un tenant in EmberNET può eseguire più installazioni di HotLoop Flow, una per ogni stabilimento o linea. Chiamiamo ciascuna una stazione. Questa pagina porta un unico file di flussi, e quindi un unico insieme di diagrammi FlowLab, su tutte, controlla ciascuna e rimette com'era la stazione che fallisce.

In breve, `hotloop-flow stations push -tenant acme -file flows.json` invia alle stazioni che EmberNET mostra in esecuzione per `acme`, una alla volta. Se dopo una stazione non è a posto, quella stazione torna a ciò che aveva e l'invio si ferma. Se il file riavviasse un logger in esecuzione, non succede nulla finché non confermi il riavvio.

## Da dove arrivano le stazioni

Nessuno digita una stazione a mano. L'elenco è quello che la dashboard di EmberNET mostra in esecuzione per il tenant, lo stesso della sua pagina Running Apps. Comprende ogni app con l'etichetta `hotloop-flow` che è in esecuzione e appartiene al tenant. Una stazione si raggiunge al suo indirizzo Flux quando la dashboard ne segnala uno, altrimenti al suo indirizzo di cluster. Esegui l'invio da un posto in cui quell'indirizzo si risolve.

Il tenant è sempre indicato, e un invio riguarda sempre e solo quel tenant. La dashboard viene interrogata con il tuo token della dashboard e ti limita ai tenant che puoi vedere. La risposta viene ricontrollata: una riga che arriva per un altro tenant viene scartata e contata, mai usata. Un tenant senza Flow in esecuzione risponde con un errore.

## Il comando

```bash
hotloop-flow stations list -tenant acme
hotloop-flow stations push -tenant acme -file flows.json -note "new line 3 logger"
```

L'indirizzo della dashboard viene da `-dashboard` o da `HOTLOOP_FLOW_DASHBOARD_URL`, e il suo token da `-dashboard-token-file` o da `HOTLOOP_FLOW_DASHBOARD_TOKEN`. Il token che le stazioni accettano viene da `-token-file` o da `HOTLOOP_FLOW_TOKEN`, come per `hotloop-flow deploy`. Crealo con `hotloop-flow token` e dai a ogni stazione quel token come token API con `flows.read`, `flows.write` e `status.read`. Un semplice token di deploy ha solo i primi due, e il controllo ha bisogno del terzo per leggere i diagrammi di ogni stazione. Le stazioni di uno stesso tenant usano lo stesso token.

| Opzione | Cosa fa |
|---|---|
| `-dry-run` | Pianifica ogni stazione e non ne modifica nessuna. Mostra cosa c'è in produzione, cosa riavvierebbe ciascuna e quali non è stato possibile pianificare. |
| `-confirm-restart` | Accettate che questo invio possa riavviare logger in esecuzione. |
| `-window 02:00-04:00` | Le ore in cui un riavvio è accettato in anticipo, in `-window-zone` (un nome IANA, UTC se omesso). Un invio dentro la finestra procede. Può superare la mezzanotte, `22:00-02:00`. |
| `-settle 5s` | Quanto tempo hanno i diagrammi di una stazione per partire prima che la verifica li dichiari non in esecuzione. |
| `-json` | Il report in JSON. |

Lo stato di uscita 0 significa che ogni stazione è a posto. Il 3 significa che una stazione è fallita e l'invio si è fermato, e il 4 che l'invio aspetta il tuo consenso ai riavvii. Il 5 significa che alcune stazioni sono state saltate perché non hanno risposto o non si possono pianificare.

## Cosa fa un invio

Per prima cosa pianifica tutte le stazioni senza modificarne nessuna. Per ciascuna legge il file di flussi e la revisione attivi, trova il record di deploy a cui può tornare ed elenca i suoi diagrammi. Poi calcola quali logger in esecuzione il file riavvierebbe. Quindi, se nulla richiede un sì, procede stazione per stazione in ordine di nome.

1. **Distribuire** il file con la revisione vista dal piano, così un deploy fatto da qualcun altro nel frattempo viene rifiutato e mai sovrascritto. Si riavvia solo ciò che è cambiato. Le credenziali non viaggiano mai. Ogni stazione tiene le proprie password, e le scritture di uno strumento restano disattivate finché qualcuno su quella stazione non le attiva.
2. **Controllare.** La stazione deve rispondere con la revisione che tutte le stazioni devono avere. La revisione deriva dal contenuto del file, quindi lo stesso file è la stessa revisione ovunque. L'invio dice qual è prima di iniziare. Ogni diagramma del file che parte da solo deve essere sulla stazione, senza problemi, e in esecuzione o terminato entro il tempo di assestamento. Anche un nodo che non è partito fa fallire il controllo.
3. **Una stazione che non supera il controllo torna indietro.** Viene riportata al deploy in cui si trovava, come deploy a sé, e poi si verifica che sia sulla sua vecchia revisione. L'invio si ferma lì.

Il report dice cosa è successo a ogni stazione:

| Stato | Significato |
|---|---|
| `done` | Distribuita e superata la verifica. |
| `unchanged` | Già su questa revisione, e i suoi diagrammi sono come devono essere. |
| `failed` | Non distribuita (la stazione l'ha rifiutata, o qualcuno ha distribuito nel frattempo), oppure già su questa revisione e non a posto. Non è stato cambiato nulla. |
| `reverted` | Ha fallito la verifica ed è tornata alla revisione che aveva. |
| `revert-failed` | Ha fallito la verifica e non è stato possibile riportarla indietro. Questa richiede una persona. |
| `skipped` | Non toccata. Non ha risposto, oppure non ha un record di deploy della sua revisione in produzione, quindi un invio fallito non avrebbe potuto essere annullato lì. Distribuite una volta a mano, oppure sistemate il collegamento, e inviate di nuovo. |
| `not-started` | L'invio si è fermato prima di questa stazione. È com'era. |
| `planned` | La risposta di una simulazione. |

Le stazioni saltate non fermano l'invio. Un invio è ripetibile: una stazione già sulla revisione risulta `unchanged`, quindi un secondo invio completa solo ciò che il primo non ha fatto.

## Riavvii

Un diagramma che parte da solo è un logger. Distribuirne uno modificato lo riavvia, e uno rimosso si ferma. Un invio che farebbe questo a un logger in esecuzione si ferma prima di toccare qualsiasi cosa. Il rapporto nomina ogni stazione e ogni logger. Poi una di queste tre cose lo lascia procedere:

- rispondete sì al prompt, quando il comando è eseguito in un terminale;
- passate `-confirm-restart`;
- l'ora rientra nella finestra indicata con `-window`.

Niente si riavvia senza una di esse. Un diagramma che non è cambiato mantiene la sua esecuzione, e uno nuovo parte semplicemente.

## Da un'istanza, e per un agente

Un'istanza può inviare alle stazioni del proprio tenant tramite la sua API di amministrazione, e gli strumenti MCP `list_stations` e `push_to_stations` usano questo percorso. Imposta tutti e quattro questi valori, nel file di configurazione sotto `stations:` o tramite ambiente. Compaiono allora le rotte `GET /stations` e `POST /stations/push`. Senza, non esistono.

| Impostazione | Ambiente | Cos'è |
|---|---|---|
| `stations.dashboardUrl` | `HOTLOOP_FLOW_STATIONS_DASHBOARD_URL` | La dashboard EmberNET che conosce le installazioni del tenant. |
| `stations.tenant` | `HOTLOOP_FLOW_STATIONS_TENANT` | L'unico tenant per cui questa istanza invia. Una richiesta non può nominarne un altro. |
| `stations.dashboardTokenFile` | `HOTLOOP_FLOW_STATIONS_DASHBOARD_TOKEN_FILE` | Un file che contiene il token della dashboard. |
| `stations.deployTokenFile` | `HOTLOOP_FLOW_STATIONS_DEPLOY_TOKEN_FILE` | Un file che contiene il token di deploy che le stazioni accettano. |

Nel chart sono `stations.dashboardUrl`, `stations.tenant`, `stations.dashboardTokenSecret` e `stations.deployTokenSecret`, ciascun Secret con un solo token e montato come file. Con Podman e Quadlet sono le quattro variabili d'ambiente e i due segreti montati di [Distribuire Flow](/it/flow/deploying/). Imposta tutti e quattro o nessuno: un render del chart con solo alcuni viene rifiutato, e così un avvio con solo alcuni.

`POST /stations/push` richiede `flows.write` e accetta `{flows, note, confirmRestart, window, windowZone, dryRun}`. Se ometti `flows`, invia ciò che esegue questa istanza. Risponde con lo stesso rapporto più `ok`, e un invio compare nel registro di audit come `stations.push`. `GET /stations` richiede `flows.read`. Un invio in attesa di un sì risponde con `needsConfirm` true e non ha cambiato nulla. Rinvialo con `confirmRestart` o con una finestra.

## Contro che cosa è stato eseguito

Un sostituto ha servito la risposta della dashboard, perché la dashboard richiede una persona autenticata e un cluster. La forma dell'elenco della dashboard è stata letta dalla dashboard reale per un tenant reale. Verifica con `stations list` e `-dry-run` che l'indirizzo dato dalla dashboard sia raggiungibile da dove esegui l'invio.

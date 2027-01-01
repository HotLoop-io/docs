---
title: "Git, ambienti e istanze protette"
description: "Tieni i workflow di un progetto in un repository Git, dai a un'istanza il nome sviluppo o produzione e fai cambiare la produzione solo con un pull."
---

:::note[Comprende anche ciò che sta arrivando]
Una parte di questa pagina è più recente di HotLoop Cascade 1.9.5, quindi le [note di rilascio](/it/releases/) dicono cosa contiene la tua installazione.
:::

I workflow di un progetto possono vivere in un repository Git. Costruisci su un'istanza di sviluppo e fai push, e un'istanza di produzione fa pull degli stessi workflow. Così ogni modifica a ciò che gira sulla linea ha un autore, un messaggio e un commit che puoi rivedere. Un'istanza di produzione può essere protetta, e allora i suoi workflow non cambiano in nessun altro modo.

## Collegare un progetto

Nella schermata Projects, apri un progetto e usa la sua scheda **Git**. Chiede l'indirizzo del repository, il branch, una cartella nel repository e un accesso. Tramite API è `PUT /api/v1/projects/{project}/git`, e tramite MCP `connect_git`.

* L'indirizzo è `https://`, senza accesso al suo interno. HTTP funziona per un server della tua rete. Gli indirizzi SSH vengono rifiutati.
* L'accesso è una credenziale di tipo **Git repository login**. Contiene un nome utente e un token o una password, sigillati nella cassaforte. Un repository che non richiede accesso non ne prende nessuno. La credenziale deve essere nel progetto o condivisa con esso.
* Il branch è `main` per impostazione predefinita, e un branch che non esiste ancora viene creato dal primo push. La cartella è dove vanno i file del progetto: vuota è la radice del repository.
* Ogni chiamata passa per la policy di uscita. Un server Git sulla tua rete di impianto deve essere consentito per nome host o indirizzo in `HOTLOOP_CASCADE_EGRESS_ALLOW`.

Collegare un progetto a un repository o a una cartella diversi dimentica ciò che era allineato con il vecchio.

## Cosa c'è nel repository

Un file per workflow, nella cartella: `oven-setpoint--0197b2a4-....yaml`, il nome del workflow e il suo id. Il file è il workflow così come lo conserva Cascade. L'id è ciò che lo rende lo stesso workflow su ogni istanza. Quindi un workflow tirato in produzione mantiene il suo id, e rinominarlo nell'editor sposta il suo file. Le credenziali non vanno mai nel repository, né le variabili, le esecuzioni o chi è membro del progetto. Differiscono tra gli ambienti, quindi un workflow si riferisce a una credenziale tramite lo slot che occupa.

I casi di valutazione di un workflow (`docs/AI.md`) viaggiano accanto a esso come `oven-setpoint--0197b2a4-....eval.jsonl`. Un'istanza protetta può trattenere un pull finché i casi di un workflow modificato non soddisfano il gate di valutazione del progetto.

Funziona anche un file scritto a mano. Chiamalo `anything--<a new uuid>.yaml`, o solo `<uuid>.yaml`, e il pull successivo ne fa un workflow.

## Stato, push e pull

`GET .../git/status` (`git_status`) mette ogni workflow accanto al repository:

| Stato | Significato |
|---|---|
| allineato | Uguale su entrambi i lati. |
| solo qui | Mai inviato con push. |
| solo nel repository | Mai scaricato con pull. |
| modificato qui | Modificato qui dall'ultima sincronizzazione; fai push. |
| modificato nel repository | Modificato lì dall'ultima sincronizzazione; fai pull. |
| modificato su entrambi i lati | Un conflitto. |
| diverso, mai sincronizzato | Su entrambi i lati, diverso, e mai allineato. |
| eliminato nel repository, eliminato qui | Sparito da un lato dall'ultima sincronizzazione. |

**Push** (`POST .../git/push`, `git_push`) scrive ogni workflow che non è già nel repository. Li committa come la persona che ha fatto push, con il messaggio che ha dato, e invia. A un workflow eliminato qui viene rimosso il file. Un nuovo push senza modifiche non crea alcun commit. Un workflow modificato nel repository dall'ultima sincronizzazione viene lasciato com'è e segnalato. Il push cancellerebbe quella modifica. Fai prima un pull, oppure un push con `force` per far vincere questa istanza.

**Pull** (`POST .../git/pull`, `git_pull`) fa corrispondere il progetto al repository. I file nuovi diventano workflow, disattivati finché qualcuno non li attiva. I file modificati diventano nuove versioni, nella cronologia del workflow, con la versione che hanno sostituito. Nulla va perso per strada. Un workflow modificato qui e non inviato viene conservato. Un conflitto viene segnalato e lasciato com'è, a meno che `force` dica che vince il repository. Un workflow eliminato nel repository viene eliminato qui solo se passi `prune`. Una nuova versione di un workflow attivo che non girerebbe viene rifiutata e segnalata, non messa in posizione.

Ogni risposta elenca ogni workflow con ciò che gli è stato fatto. La risposta è created, updated, deleted, pushed, removed, kept, o refused con il motivo.

Push e pull richiedono di poter modificare i workflow nel progetto (il pull richiede di poterli creare, e `prune` di poterli eliminare). Lo stato richiede di poterli leggere, e collegare e scollegare richiedono `project.update`. Il registro di audit annota `git.connected`, `git.pushed`, `git.pulled` e `git.disconnected`.

## Ambienti

Un'istanza ha un nome per ciò che è, come `development` o `production`. Un badge in alto a ogni schermata lo mostra. Impostalo nella pagina Settings, oppure con `HOTLOOP_CASCADE_ENVIRONMENT` (il valore `environment` del chart). La variabile prevale e non si può cambiare dall'editor.

Il modo di gestire gli ambienti è un repository e un branch per ogni percorso di promozione. L'istanza di sviluppo fa push su un branch. Il tuo processo esistente rivede e unisce la modifica in Git, e l'istanza di produzione fa pull del branch che segue. Ambienti diversi hanno le proprie credenziali, variabili e progetti, perché non sono nel repository.

## Istanze protette

Un'istanza protetta rifiuta che i suoi workflow vengano modificati a mano. L'editor, l'API e MCP rifiutano di creare, salvare, ripristinare o eliminare un workflow, e il messaggio dice perché. L'editor smette di offrire queste azioni. L'istanza continua a fare pull da Git, perché è così che i suoi workflow cambiano, e non fa push. Tutto ciò che differisce tra ambienti resta aperto. Vi rientrano credenziali, variabili, esecuzione dei workflow, lettura delle esecuzioni e attivazione o disattivazione di un workflow.

Un proprietario o amministratore lo attiva dalla pagina Settings. Oppure imposta `HOTLOOP_CASCADE_PROTECTED=true`, che è il valore `protected` del chart. Il valore del deployment è quello proprio dell'istanza: nessuna impostazione, rotta o strumento può disattivarlo.

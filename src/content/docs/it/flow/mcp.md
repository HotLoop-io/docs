---
title: "MCP, in entrambe le direzioni"
description: "Un agente può chiamare un flusso come strumento, e un flusso può chiamare lo strumento di qualsiasi server MCP, con tre nodi e un nodo di configurazione."
---

Un agente che parla il Model Context Protocol può chiamare un flusso come strumento. Un flusso può anche chiamare uno strumento su qualsiasi server MCP, compreso quello di HotLoop. Lo fanno tre nodi e un nodo di configurazione. `mcp tool` e `mcp result` servono un flusso, e `mcp client` su una connessione `hotloop-flow-mcp-server` chiama verso l'esterno. Se collegate solo sensori a dashboard, potete saltare tutto questo. Un flusso che non usa nessuno di questi nodi non fa mai una chiamata MCP, e gli unici strumenti che Flow serve di suo sono quelli che leggono e modificano i suoi flussi ([sotto](#gli-strumenti-propri-di-flow)).

Il protocollo è quello dell'SDK Go (`github.com/modelcontextprotocol/go-sdk` v1.8.0, con licenza permissiva e alcuni file ancora sotto MIT mentre il progetto completa il cambio di licenza). Lo mantiene il progetto MCP. Parla la revisione attuale della specifica, 2026-07-28, che non ha handshake e porta la versione in ogni richiesta. Le revisioni con handshake fino a 2025-11-25 funzionano sullo stesso endpoint. Un client ottiene quella con cui apre, quindi non c'è nulla da configurare.

## Flussi come strumenti

Un nodo `mcp tool` dichiara uno strumento con un nome, una descrizione per il modello che la legge e uno schema di input. Finché il flusso è distribuito, Flow lo serve su `/mcp` (sotto la radice di amministrazione, se l'avete spostata). Una chiamata diventa un messaggio in uscita dal nodo. `msg.payload` contiene gli argomenti della chiamata e `msg.topic` il nome dello strumento. `msg.mcp` contiene `tool`, `caller` e `callId`. Un nodo `mcp result` più avanti rimanda la risposta, come `http response` risponde a `http in`. Tutto ciò che sta in mezzo è un flusso come gli altri.

```json
[
  {"id": "t1", "type": "tab", "label": "Line"},
  {"id": "tool", "type": "mcp tool", "z": "t1", "toolName": "line_status",
   "description": "Status of a production line: its state and speed.",
   "schema": "{\"type\":\"object\",\"properties\":{\"line\":{\"type\":\"string\",\"enum\":[\"L1\",\"L2\",\"L3\"]}},\"required\":[\"line\"],\"additionalProperties\":false}",
   "x": 100, "y": 100, "wires": [["status"]]},
  {"id": "status", "type": "function", "z": "t1", "name": "status", "outputs": 1,
   "func": "msg.payload = {line: msg.payload.line, state: 'running', askedBy: msg.mcp.caller};\nreturn msg;",
   "x": 300, "y": 100, "wires": [["answer"]]},
  {"id": "answer", "type": "mcp result", "z": "t1", "x": 500, "y": 100, "wires": []}
]
```

**Lo schema viene controllato prima che il flusso giri.** È JSON Schema, letto come lo legge il nodo `json`. La bozza è 2020-12 salvo che lo schema ne indichi un'altra, e un `$ref` verso un altro URL è un errore. Uno schema non valido, una radice che non è un oggetto, un nome di strumento che MCP non ammette o due nodi che servono lo stesso nome fanno fallire la distribuzione di quel nodo. La distribuzione ne dà il motivo. Una chiamata i cui argomenti non corrispondono riceve un errore di strumento che nomina il campo sbagliato, `arguments.line: value must be one of "L1", "L2", "L3"`. Il modello può correggere e riprovare, e il flusso non vede mai la chiamata errata. Un payload oggetto torna come oggetto e come testo JSON, e il testo torna come testo. Un `mcp result` alimentato da un nodo Catch, o con "The work failed" spuntato, risponde con un errore di strumento con le parole dell'errore stesso. Una chiamata a cui nulla risponde lo viene a sapere dopo il timeout di risposta, 30 secondi se non lo cambiate. L'errore va a un nodo Catch. Una ridistribuzione aspetta le chiamate in corso.

**Un agente è un chiamante come gli altri.** `/mcp` accetta gli stessi token dell'API di amministrazione, un token di sessione o un token API. Ogni chiamata ha un chiamante. Nessun token è un 401, un token che Flow non conosce è un 401 e un token senza il permesso `mcp.call` è un 403, tutto prima che il protocollo veda la richiesta. Un'istanza avviata con `HOTLOOP_FLOW_INSECURE` risponde 403 a ogni richiesta `/mcp`, perché una chiamata a uno strumento ha bisogno di un chiamante da scrivere nel registro di audit. Un token per un agente è un token come gli altri:

```yaml
auth:
  tokens:
    - name: agent
      hash: sha256:...          # from: hotloop-flow token -name agent
      permissions: ["mcp.call"]
      rateLimit: {calls: 60, per: 1m}   # optional; no rateLimit, no limit
```

La chiamata gira con i diritti di quell'identità, quindi ogni chiamante ha bisogno di `mcp.call` (o `mcp.*`, o `*`). Mettete un altro permesso nella casella "Extra permission" di uno strumento, per esempio `mcp.line3`. Il chiamante ha allora bisogno anche di quello e senza non vede lo strumento nell'elenco. Due agenti possono condividere un Flow e vedere strumenti diversi.

**Un token può essere limitato a un numero fisso di chiamate.** `rateLimit` su un token API in `auth.tokens` è `calls` in una finestra, `per`, e la finestra è di un minuto se la omettete. La finestra parte con la prima chiamata del token. Una chiamata oltre il numero viene rifiutata fino alla fine della finestra, poi il conteggio riparte. Una chiamata rifiutata non arriva mai al flusso. Riceve un errore di strumento che dice quanti secondi aspettare, così un agente in un ciclo viene invitato a rallentare con parole che legge. La specifica non nomina alcun errore per questo, quindi Flow usa l'errore di strumento che già definisce per una chiamata che non si può fare. Un token senza `rateLimit` non viene mai limitato, e nemmeno un token di sessione, perché è di una persona. Ogni token conta per conto suo e il conteggio sta in memoria, quindi un riavvio lo fa ripartire. Un rifiuto è una riga `mcp.refused` con il motivo `rate limit exceeded`, così anche un'ondata si vede nel registro di audit.

**Ogni chiamata è nel registro di audit, con il nome del chiamante.** `mcp.call` viene scritto prima che il flusso giri, con lo strumento, il nodo e un id di chiamata. `mcp.result` lo segue, con l'esito e i millisecondi. `mcp.refused` registra un token sbagliato, un token che non ha il permesso, uno strumento che non può chiamare o argomenti che non corrispondevano. Gli argomenti in sé non vengono mai scritti. Nemmeno una richiesta senza alcun token viene scritta, perché dall'altra parte non c'è nessuno da nominare. `GET /audit?event=mcp.` legge tutto, e `?user=token:agent` restringe a un agente.

Provatelo con l'inspector del progetto MCP, che non richiede nulla da Flow:

```bash
npx @modelcontextprotocol/inspector@2.12.0 --cli http://localhost:1880/mcp \
  --transport http --header "Authorization: Bearer $TOKEN" \
  --method tools/call --tool-name line_status --tool-arg line=L3
```

Un test di flusso mette il messaggio che una chiamata avrebbe prodotto dove si trova il nodo `mcp tool`. `mcp result` consegna al test ciò che avrebbe risposto come `{isError, text, structuredContent}`, così il flusso si prova senza server.

## Gli strumenti propri di Flow

Un agente deve anche vedere e cambiare i flussi, quindi Flow serve 45 strumenti propri sullo stesso `/mcp`, accanto a quelli dei flussi. Leggono e scrivono. Sette riguardano i flussi, nella tabella qui sotto, mentre gli altri sono le restanti rotte dell'API di amministrazione. Coprono le impostazioni, la palette, il registro di audit, il dettaglio e le differenze delle distribuzioni, l'esportazione, i test di flusso, le tracce dei messaggi, i numeri del runtime e il reset di un secondo fattore. Coprono anche i diagrammi e gli strumenti di misura: elencare e leggere un diagramma, avviarlo e fermarlo, guidare il suo debugger, impostare un controllo sul suo pannello e attivare o disattivare le scritture di uno strumento. La pagina MCP riporta ogni strumento, la sua rotta e il suo permesso, e le poche rotte che non sono strumenti e perché.

| Strumento | Cosa fa | Permesso |
|---|---|---|
| `list_flows` | ogni scheda e sottoflusso: id, etichetta, disabilitato, numero di nodi e la revisione | `flows.read` |
| `get_flows` | l'intero insieme distribuito come lo legge l'editor, con la revisione | `flows.read` |
| `get_flow` | una scheda o un sottoflusso con i suoi nodi, per id | `flows.read` |
| `deploy_flows` | **deploy**: sostituisce l'intero insieme, con la revisione che avete letto e una nota | `flows.write` |
| `list_deployments` | la cronologia delle distribuzioni, dalla più recente | `flows.read` |
| `rollback_deployment` | **roll back** a una distribuzione precedente, come una nuova | `flows.write` |
| `inject_node` | **press** di un nodo inject, con un messaggio vostro | `inject.write` |

Nessuno è una seconda implementazione. Ognuno esegue il gestore proprio dell'API di amministrazione per lo stesso compito, come il chiamante autenticato dall'endpoint. Una distribuzione incontra quindi tutto ciò che incontra una distribuzione dall'editor. Il documento deve essere analizzabile e la revisione deve essere quella corrente (una vuota sovrascrive). I fili che non concordano su ciò che vi transita vengono rifiutati, i plugin non ammessi vengono rifiutati e i test di flusso che falliscono rifiutano la distribuzione, ciascuno con le parole della rotta. La cronologia delle distribuzioni registra il chiamante e la nota. Il registro di audit ha la riga `deploy` o `inject` con il nome del chiamante, accanto alle righe `mcp.call` e `mcp.result` che lascia ogni chiamata a uno strumento. Un chiamante ha bisogno di `mcp.call` e del permesso proprio dello strumento, e uno strumento che non può chiamare non compare nel suo elenco. Gli strumenti restano dopo una distribuzione, che toglie solo gli strumenti dei flussi. Un flusso non può servire nessuno dei loro nomi.

`deploy_flows` sostituisce l'intero insieme, quindi un agente legge prima `get_flows`. Rimanda l'insieme modificato, con la `rev` che ha ricevuto.

## Chiamare strumenti su altri server

Un nodo `mcp client` chiama uno strumento quando arriva un messaggio, su una connessione `hotloop-flow-mcp-server`. La connessione contiene l'indirizzo MCP del server, un token bearer se lo richiede e un timeout. Lo strumento e i suoi argomenti sono input tipizzati, quindi entrambi possono venire dal messaggio. `msg.payload` è la risposta strutturata dello strumento quando ce l'ha, il testo quando tutto ciò che ha detto era testo, e il contenuto così com'è arrivato quando era altro. `msg.mcp` contiene il server, lo strumento e l'intera risposta. L'altra operazione, "List the tools", mette in `msg.payload` ogni strumento del server con la sua descrizione e il suo schema di input.

Uno strumento che segnala un errore ne solleva uno con le parole del server, così un nodo Catch vede ciò che avrebbe visto il modello. **Una chiamata non viene mai inviata due volte.** Uno strumento può muovere un'apparecchiatura, e una connessione caduta non dice se il server l'ha eseguito. L'errore dice che la connessione è fallita, e il messaggio successivo si riconnette. Il token va all'indirizzo che avete indicato e da nessun'altra parte, quindi un reindirizzamento non viene seguito e un errore non ripete mai il token. La connessione si fida delle radici di certificati del sistema e di nient'altro.

Per HotLoop è l'indirizzo del suo `/mcp` e il `mcp-token` dal Secret della sua release. Tutti gli strumenti della documentazione MCP di HotLoop ci sono:

```json
{"id": "plant", "type": "mcp client", "z": "t1", "server": "hotloop",
 "tool": "get_plant_status", "toolType": "str", "arguments": "{}", "argumentsType": "json",
 "x": 300, "y": 100, "wires": [["use"]]}
```

HotLoop vede la chiamata come quella di un client MCP, con le sue regole. MCP legge e scrive attraverso la stessa barriera di tutti gli altri. Un `write_tag` su un tag armato nell'intervallo passa quando le scritture proprie di HotLoop sono attive. Uno che HotLoop rifiuta, per esempio un tag che nessuno ha contrassegnato come scrivibile, torna come errore del nodo con le parole di HotLoop. Per scrivere attraverso la barriera di HotLoop da un flusso senza MCP, usate i nodi HotLoop qui sopra.

## Con cosa è stato provato

**Il server** è provato con il client dell'SDK Go su vero HTTP, in entrambe le epoche. I test coprono elenco, chiamata, argomenti rifiutati, un permesso rifiutato, un token rifiutato, le righe di audit e uno strumento che sparisce quando il suo nodo si ferma. Fanno girare anche l'intero server di amministrazione davanti, con veri token API e di sessione e il registro di audit su disco. L'Inspector CLI 2.12.0 del progetto MCP ha elencato gli strumenti di un Flow in esecuzione e li ha chiamati. Flow lo ha rifiutato senza token e con uno inventato. Il nodo `mcp client` è stato eseguito contro un vero HotLoop 4.18.10 (l'immagine IoT pubblicata). Ha elencato i suoi 27 strumenti, ha chiamato `get_plant_status`, `list_devices` e `get_states`, e ha usato le risposte. HotLoop lo ha rifiutato con un token sbagliato e senza token, e ha dato il proprio errore per uno strumento che non esiste e per una scrittura che MCP non può fare. Uno strumento di Flow chiamato dall'Inspector ha eseguito un flusso che ha chiamato l'MCP di HotLoop e ha risposto con ciò che questo aveva detto.

Un token bearer è la via d'ingresso, in entrambe le direzioni. HotLoop 4.18.10 parla le revisioni con handshake, e il nodo lo incontra così. Un server con handshake che dimentica una sessione, come dopo un riavvio, fa fallire la prima chiamata successiva, una volta. La seguente si riconnette. Il rate limiting è per token API e parte quando lo impostate. Un token senza `rateLimit` è limitato dalle code, che hanno già un tetto, e dalla dimensione della richiesta, 4 MiB.

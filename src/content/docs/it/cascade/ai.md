---
title: "Passi IA"
description: "Interroga un modello tuo o con la tua chiave, o lascia che un agente usi i tuoi workflow come strumenti, senza inviare nulla oltre quanto indica la credenziale."
---

:::note[Comprende anche ciò che sta arrivando]
Una parte di questa pagina è più recente di HotLoop Cascade 1.9.7, quindi le [note di rilascio](/it/releases/) dicono cosa contiene la tua installazione.
:::

Due passi interrogano un modello linguistico. **AI: ask a model** (`ai.chat`) ottiene una risposta, mentre **AI: run an agent** (`ai.agent`) lavora verso un obiettivo. Gli strumenti di un agente sono gli altri tuoi workflow e gli strumenti di server MCP esterni.

Il modello è tuo. Una credenziale di tipo **AI model** dice dove gira e quale usare. Nulla in Cascade invia un prompt altrove. Non c'è servizio ospitato, né account con noi, né nulla da attivare. Esegui un modello su una macchina tua, oppure usi un servizio ospitato con la tua chiave. Ogni chiamata passa per la policy di uscita come qualsiasi altra chiamata in uscita. Un modello sulla tua rete di impianto è consentito, per nome host o CIDR, in `HOTLOOP_CASCADE_EGRESS_ALLOW`.

## La credenziale

| Campo | <span class="sr-only">Dettagli</span> |
|---|---|
| Protocollo | `openai` (il predefinito) parla il protocollo chat completions di OpenAI, che servono anche Ollama, vLLM, llama.cpp e LM Studio. `anthropic` parla il protocollo messages di Anthropic. |
| URL del server | Se vuoto usa quello del provider (`https://api.openai.com/v1`, `https://api.anthropic.com`). Per un modello locale, il suo indirizzo con il percorso di versione, come `http://ollama.plant.lan:11434/v1`. |
| Chiave API | Un segreto, sigillato nella cassaforte. Vuota per un modello locale. |
| Nome del modello | Il modello da interrogare, come `qwen2.5:1.5b` o `gpt-4.1`. Un passo può sostituirlo. |

## Chiedere a un modello

```yaml
- name: Summarize
  type: ai.chat
  version: 1
  params:
    system: You write one plain sentence for a shift handover.
    prompt: "Alarm on {{ item.json.line }}: {{ item.json.message }}"
    temperature: 0
  credentials:
    model: my-model
```

La risposta va sotto `ai` sull'elemento, e `into` cambia dove. Contiene `ai.text`, `ai.model`, `ai.finishReason` e `ai.usage.inputTokens` e `outputTokens`. Con `output: json` al modello si chiede un oggetto JSON. Uno `schema` fa rispettare quella forma ai server che ne impongono una, così `ai.json` contiene l'oggetto analizzato. Una risposta che non è JSON ferma il passo con ciò che ha scritto il modello.

### Ricordare una conversazione

`ai.chat` e `ai.agent` accettano `conversation`, un'espressione per l'id della chat o del ticket (`{{ item.json.chat }}`). Con essa, il passo carica ciò che è stato detto sotto quella chiave prima del primo turno. Salva la conversazione dopo l'ultimo. Così la risposta a un secondo messaggio conosce il primo. Senza, non cambia nulla.

`memoryTurns` (20 di default) è quanti turni si conservano parola per parola. Oltre, lo stesso modello riassume i turni più vecchi in un breve riepilogo. Da lì in poi il riepilogo va nelle istruzioni. Un turno è il messaggio di una persona e tutto ciò che segue, quindi nessuna chiamata a strumento viene conservata senza la sua risposta.

Le esecuzioni sulla stessa chiave si alternano. Un'esecuzione tiene la conversazione mentre lavora e la successiva aspetta. Una chat o un agente in attesa si sospende nel database e non trattiene alcun worker. Riprende entro pochi secondi dalla fine del blocco. Un'esecuzione che fallisce lo rilascia subito, e un blocco perso scade dopo cinque minuti.

Una conversazione è conservata nel database, compressa, per progetto. Le policy di oscuramento del progetto e i segreti aperti dall'esecuzione vengono rimossi prima della scrittura. `conversationKeep` dice quanto tempo dopo il suo ultimo turno viene dimenticata. Se vuoto segue l'impostazione di conservazione dell'istanza, e se non ce n'è viene conservata.

`GET /api/v1/projects/{project}/conversations` (`list_conversations`) elenca le chiavi. Mostra turni, dimensione e scadenza, e mai ciò che è stato detto. `DELETE .../conversations?key=` (`delete_conversation`, con un motivo) ne cancella una, così un cliente può far rimuovere la cronologia di una persona. È un'azione `execution.delete` e una riga `conversation.deleted` nel registro di audit.

### Inviare immagini e file al modello

`ai.chat` e `ai.agent` accettano `attachments`. Nominano gli allegati binari dell'elemento da inviare con il prompt, come `[photo]`, oppure un'espressione:

```yaml
    prompt: What does the label on this part say?
    attachments: [photo]
```

Un'immagine (PNG, JPEG, GIF o WebP) parte come parte immagine. È un data URL sul protocollo OpenAI e un blocco immagine su quello di Anthropic. Un PDF parte come blocco documento sul protocollo di Anthropic. Sul protocollo OpenAI parte come testo, letto come lo legge `file.pdfText`. Un file di testo, JSON o XML parte come testo. Qualsiasi altra cosa ferma il passo, e il messaggio dice cosa viene inviato a un modello. `maxAttachmentMB` (20 di default) limita i file in una richiesta. Quando sono oltre, il passo si ferma prima che venga inviato qualcosa.

Un messaggio conserva un riferimento a ogni file e mai i suoi byte. Vale in una conversazione e nei turni salvati di un agente. I byte vengono letti dall'archivio blob quando si fa un turno. A una conversazione che sopravvive al blob di un file viene inviata una riga che dice che il file non è più conservato. Un server può rifiutare un'immagine perché il modello non vede (un 400 che nomina immagini o visione). Allora il passo si ferma e lo dice, invece di mostrare le parole del server. È stato provato con un vero Ollama e un piccolo modello di visione. Le forme delle richieste sono state provate con server scritti sulla documentazione di OpenAI e Anthropic.

### Una GPU che parte quando serve

`gpu.ensure` avvia, ferma, legge o attende un deployment GPU che noleggi. Funziona con DeepInfra (credenziale **DeepInfra**, un id di deployment) e RunPod (credenziale **RunPod**, un id di pod). Un modello spento quando nessuno ne ha bisogno è acceso quando serve a un workflow.

```yaml
- name: Wake the GPU
  type: gpu.ensure
  version: 1
  params: {operation: ensureWarm, deployment: fkj843kjh8, waitFor: 15m}
  credentials: {gpu: deepinfra-key, model: my-vllm}     # the model slot is the AI model credential that points at it
```

* **ensureWarm** (il predefinito) prende un lease sul deployment e guarda `/models` all'indirizzo della credenziale del modello. Quando non risponde, il passo avvia il deployment. DeepInfra usa `POST /deploy/{id}/start`, e RunPod usa `POST /v2/pods/{id}/action` con `start`. Poi attende ogni 15 secondi finché il modello risponde o passa `waitFor` (20 minuti). L'attesa è una sospensione, quindi un avvio a freddo di cinque minuti non trattiene alcun worker. Un'esecuzione che rinuncia rilascia il suo lease.
* **start**, **stop** e **status** fanno proprio questo. `status` dice `running`, `starting`, `stopping` o `stopped`, la parola del provider, e quanti lease sono aperti.
* **release** restituisce il lease dell'esecuzione. Un lease mai rilasciato scade dopo `leaseFor` (un'ora).
* **stop** va a buon fine solo quando nessuna esecuzione tiene un lease sul deployment. Il deployment deve anche essere inutilizzato per `idleFor` (10 minuti). Altrimenti il passo riesce con `stopped: false` e il motivo, così un workflow non ferma mai una GPU che ne usa un altro. `start` e `stop` scrivono ciascuno una riga di audit (`gpu.start`, `gpu.stop`).

`docs/examples/gpu-idle-stop.yaml` è un workflow pianificato. Chiama stop ogni dieci minuti, cosa che i lease rendono sicura. Fallback e budget funzionano con esso. Metti un secondo modello in `fallbacks`, e un workflow che tiene un lease copre i minuti in cui una GPU si scalda.

### Quanto costano i modelli

Ogni chiamata a un modello (una chat, un turno di agente, un embedding, un rerank) è una riga di `ai_usage`. La riga contiene progetto, workflow, esecuzione e passo. Contiene anche la credenziale e il modello che hanno risposto, e i token riportati dal server. Prometheus riceve `cascade_ai_tokens_total{project,model,direction}`. Metti un prezzo sulla credenziale **AI model**, in dollari per milione di token in ingresso e in uscita. Allora l'uso viene mostrato anche in dollari, e una credenziale senza prezzo conta 0. I numeri sono in Insights, sotto Model use. Sono anche in `GET /api/v1/ai-usage` (`get_ai_usage`), raggruppati per `model`, `project`, `workflow`, `credential` o `day`.

Un progetto può avere budget. Impostali con `PUT /api/v1/projects/{project}/ai-budgets` (`set_ai_budgets`). Leggili con `GET` (`list_ai_budgets`), che mostra anche quanto ha usato il periodo e quando si azzera. Ognuno è giornaliero o mensile (UTC), in token o dollari, per tutto il progetto o una credenziale:

* Un limite **soft** scrive una riga di audit `ai.budget.soft` una volta per periodo. Avvia anche l'`alertWorkflow` del budget. È un workflow del progetto che inizia con **When another workflow runs this one**. Riceve il budget e l'uso come elemento.
* Un limite **hard** viene controllato prima di ogni chiamata. `hardAction: stop` fa fallire il passo con il motivo. `park` fa attendere nel database un passo di chat, agente, recupero o embedding. Prosegue quando il periodo si azzera. Una chiamata già partita non viene mai interrotta, e viene conteggiata quando finisce.

### Quando il modello è fuori uso

`ai.chat` e `ai.agent` accettano `fallbacks`: altre credenziali AI model, in ordine.

```yaml
    fallbacks: [backup_gpu, hosted]
  credentials:
    model: my-model
    "fallback:backup_gpu": second-vllm
    "fallback:hosted": hosted-key
```

Il primo modello può essere irraggiungibile, metterci troppo, rispondere 429 o fallire con un 5xx. Allora si chiede lo stesso al successivo. Un rifiuto che un altro modello si limiterebbe a ripetere ferma il passo, così un fallback non nasconde mai un errore. Vi rientrano un 400, un prompt che il modello non accetta e un indirizzo che la policy di uscita chiude. `ai.model` sull'elemento nomina il modello che ha risposto. Un agente può passare a un altro modello tra un turno e l'altro, perché i suoi messaggi salvati non appartengono a nessun protocollo. Gli embedding non hanno fallback, perché i vettori di due modelli non stanno in una stessa tabella.

## Eseguire un agente

```yaml
- name: Find out
  type: ai.agent
  version: 1
  params:
    prompt: "What is oven {{ item.json.oven }} at? Use the tool, then answer in degrees C."
    tools:
      - name: read_oven
        description: Reads the current temperature of an oven, in degrees C.
        workflow: 0197b2a4-....
        parameters:
          type: object
          properties: {oven: {type: integer}}
          required: [oven]
    maxTurns: 6
  credentials:
    model: my-model
```

Ogni strumento è un workflow dello stesso progetto che inizia con **When another workflow runs this one**. Quando il modello chiede uno strumento, Cascade esegue quel workflow con gli argomenti dati dal modello come un solo elemento. Attende l'esecuzione e restituisce al modello l'ultimo output come risultato dello strumento. Uno strumento fallito torna come un errore che il modello può leggere e a cui può reagire. Un nome che il passo non ha mai offerto torna allo stesso modo. Questo si ripete finché il modello risponde senza chiedere un altro strumento. Si ferma anche quando si raggiunge `maxTurns` (da 1 a 50, 10 di default).

Tra un turno e l'altro l'esecuzione attende nel database, non in un worker. Uno strumento che impiega un'ora non costa nulla, e un riavvio perde solo il turno in corso. Ogni elemento è la sua conversazione. Il risultato è sull'elemento sotto `ai`: `text`, `turns`, `toolCalls` (i nomi, in ordine), `model` e `usage`.

Poiché uno strumento è un workflow, ha i permessi del proprio progetto e le proprie credenziali. Compare anche nell'elenco delle esecuzioni come qualsiasi altra esecuzione. Dai a un agente solo gli strumenti che daresti a una persona in quel turno.

### Uno strumento workflow che attende una persona

Uno strumento che invia, paga o scrive può avere `approve: true`:

```yaml
    tools:
      - name: send_quote
        description: Emails the quote to the customer.
        workflow: 0197b2a4-....
        approve: true
```

La chiamata parcheggia l'esecuzione nel database, e viene interpellata una persona. La domanda nomina lo strumento, il workflow e gli argomenti esatti dati dal modello. Un sì avvia il workflow, mentre un no dice al modello che una persona ha rifiutato, con il commento. Usa `approvalIdentity`, `approvers` e `approvalTimeout` del passo. La pagina di approvazione e le righe di audit coincidono con quelle di uno strumento MCP che attende. Aggiunge una riga `agent.tool` che dice cosa è stato deciso e da chi. La riga nomina gli argomenti e non ne mostra mai i valori. Gli strumenti che non richiedono approvazione girano per primi in un turno. Ogni chiamata trattenuta viene sottoposta a una persona una alla volta. Un riavvio mentre una domanda attende non perde nulla.

### Rispondere a una persona mentre il modello sta ancora scrivendo

Una persona che attende davanti a un fumetto di chat o a una risposta vocale non può aspettare una risposta intera. Imposta **Stream** sull'agente e avvia il workflow da un trigger webhook la cui **Answer** è `stream`. La richiesta resta aperta, e chi chiama riceve eventi inviati dal server mentre l'esecuzione procede.

| Evento | Cosa trasporta |
|---|---|
| `start` | L'id dell'esecuzione. |
| `turn` | Inizia un turno dell'agente (`item`, `turn`). Scarta il testo che tieni per quel turno, perché un riavvio o un fallback lo invia di nuovo. |
| `text` | Un pezzo di ciò che il modello sta scrivendo (`text`). |
| `tool_start`, `tool_end` | Uno strumento parte e finisce, che sia un altro workflow o uno strumento MCP. Porta i suoi argomenti e ciò che è tornato (`name`, `id`, `ok`, `result`). |
| `approval` | Una chiamata aspetta una persona, con la pagina a cui rispondere (`url`). Lo stream resta aperto mentre l'esecuzione aspetta, fino al timeout del webhook. |
| `done` | L'esecuzione è finita e il suo risultato è in `result`, come risponderebbe `whenDone`. |
| `error` | L'esecuzione è fallita, con il motivo. |
| `timeout` | Il timeout del webhook è scaduto e l'esecuzione è ancora in corso. Finisce comunque. |

Il modello viene letto come uno stream di eventi. Funziona nel protocollo OpenAI, che inviano anche Ollama, vLLM e llama.cpp, e in quello di Anthropic. Così le prime parole arrivano a chi chiama mentre il modello sta ancora scrivendo. L'esecuzione viene salvata dopo ogni turno concluso, come sempre, e non si salva nulla parola per parola. Un riavvio a metà di un turno riprende dall'ultimo turno concluso. Uno strumento già concluso non viene eseguito di nuovo. Le chiamate agli strumenti restano sotto-workflow, quindi durevoli, e un'approvazione mette comunque in attesa l'esecuzione.

Il passo scrive gli eventi nel database e il webhook li legge da lì, quindi attraversano i pod. In una release divisa, i pod del webhook tengono le richieste di chi chiama. I worker eseguono i turni, così una chat dal vivo non aspetta mai dietro esecuzioni di massa in coda. Chi chiama e riattacca non cambia nulla all'esecuzione, che finisce con il suo registro completo. Un proxy davanti deve lasciar passare gli eventi man mano che arrivano. La risposta porta `X-Accel-Buffering: no`, che nginx rispetta. Gli eventi di un'esecuzione se ne vanno con l'esecuzione.

Senza l'impostazione, un agente lavora come ha sempre fatto.

### Strumenti su un server MCP

L'impostazione `mcp` dell'agente aggiunge gli strumenti di server MCP gestiti da qualcun altro, accanto agli strumenti dei workflow:

```yaml
    mcp:
      - name: plant
        tools: [read_tag, write_setpoint]
        approve: [write_setpoint]
  credentials:
    model: my-model
    "mcp:plant": my-plant-server
```

Un server è una credenziale di tipo **MCP server**, quindi il vault delle credenziali ne sigilla indirizzo e token. Scegli tu quali dei suoi strumenti l'agente può usare. Scegli anche quali di essi aspettano l'approvazione di una persona prima di essere chiamati. Quelle approvazioni sono le stesse che crea un passo **Ask for approval**. Usano la stessa pagina e lo stesso record, e ogni chiamata è una riga del registro di audit. La pagina MCP ha tutto sotto "Cascade as an MCP client".

## Cerca nei tuoi documenti

Quattro passi e una tabella formano una ricerca privata sui documenti, con il modello e il database entrambi tuoi. Niente qui invia testo dove le credenziali non lo indicano.

```
trigger -> doc.convert (Office files, scans) or file.pdfText (PDFs with text)
        -> doc.chunk -> ai.embed -> ai.index          (put a document in)
trigger -> ai.retrieve -> ai.chat / ai.agent           (ask a question)
```

**La tabella.** Ogni passaggio porta i gruppi che possono leggerlo. Questo è il layout che i passi si aspettano, con i nomi di colonna che usano per impostazione predefinita:

```sql
CREATE EXTENSION IF NOT EXISTS vector;
CREATE TABLE chunks (
  id            bigserial PRIMARY KEY,
  source_id     text   NOT NULL,       -- which document
  chunk_index   int    NOT NULL,       -- its place in it
  content       text   NOT NULL,
  title_path    text,                  -- "Manual > Reset"
  embedding     vector(384) NOT NULL,  -- the length your embedding model makes
  access_groups text[] NOT NULL,       -- who may read it
  UNIQUE (source_id, chunk_index)
);
CREATE INDEX ON chunks USING hnsw (embedding vector_cosine_ops);
CREATE INDEX ON chunks USING gin (access_groups);
CREATE INDEX ON chunks USING gin (to_tsvector('simple', content));  -- for hybrid search
```

**Embed (`ai.embed`).** Invia l'`input` di ogni item a `/embeddings` sul server della credenziale del modello. Ollama, vLLM e llama.cpp lo servono allo stesso URL di base dell'endpoint di chat. Il passo invia batch da `batchSize` (predefinito 64). Mette il vettore sull'item sotto `into` (predefinito `embedding`) come `{embedding, model, dimensions, usage}`. Anthropic non ha un endpoint per gli embedding, quindi il passo si ferma e lo dice. Un testo che il modello rifiuta ferma il passo con il numero del suo item. Un'esecuzione lunga deposita i suoi vettori nel database ogni pochi secondi. Così un nuovo tentativo dopo un errore al 300° passaggio riparte dall'ultima richiesta riuscita.

**Chunk (`doc.chunk`).** Taglia testo o Markdown in passaggi per `heading`, `paragraph` o `size` (con `overlap`), e mai dentro una parola. Un taglio cade prima su una riga vuota. Poi prova la fine di una frase, una riga e uno spazio, in quest'ordine. I punti finali giapponesi e cinesi contano come fine di una frase. Una sequenza senza alcuna interruzione in `maxChars` caratteri, come un URL lungo, viene tagliata su un carattere. Ogni item ha `sourceId`, `chunkIndex`, `text`, `titlePath` e `groups`. `groups` è obbligatorio, perché un passaggio che nessun gruppo può leggere non potrebbe mai essere trovato.

**Convert (`doc.convert`).** Invia un allegato a un server docling-serve e mette il Markdown sull'item. La credenziale **Document conversion server** contiene l'URL del server e, se ne ha una, una chiave API. È per Word, Excel, PowerPoint, immagini e scansioni. Un PDF con testo può continuare a usare `file.pdfText`.

**Index (`ai.index`).** Fa l'upsert dei passaggi per documento e posizione, in un'unica transazione. Elimina anche i passaggi di quei documenti che la nuova versione non ha più. Quindi leggere un documento modificato sostituisce i suoi passaggi e quelli di nessun altro. Tutti i passaggi di un documento devono arrivare nella stessa esecuzione. Ogni esecuzione scrive una riga di audit `ai.index` (tabella e conteggi, mai testo).

**Retrieve (`ai.retrieve`).** Calcola l'embedding della domanda con la credenziale del modello, oppure prende un vettore. Trova i `k` passaggi più vicini nella tabella per distanza `cosine`, `l2` o `inner`. Restituisce un item per passaggio, o un item con una lista. Ciascuno porta `text`, `score` (più alto è più vicino), `source` e `metadata`.

`groups` è obbligatorio, e un passo senza di esso non si salva. Il passo filtra sempre sulla colonna dei gruppi di accesso dei passaggi, in ogni query che fa. Così una persona non riceve mai il passaggio di un altro gruppo, nemmeno con la ricerca full text attiva. Un valore di `groups` mancante all'esecuzione ferma il passo invece di cercare senza filtro. Un elenco vuoto non restituisce nulla. Con `permission: session`, il passo imposta invece una variabile di sessione (`groupsSetting`) nella stessa transazione di sola lettura. La policy di sicurezza a livello di riga della tabella la legge. Serve un login che non sia superuser, perché PostgreSQL non applica le policy ai superuser.

`hybrid: true` ordina anche in base alle parole della domanda, con la ricerca full text di PostgreSQL (`searchConfig`, predefinito `simple`). Unisce le due liste per rango reciproco, così si trova sia un codice articolo sia un'idea simile. Una credenziale **reranker** riordina i `candidates` passaggi più vicini e aggiunge un proprio `rerankScore`. È una credenziale di modello di IA il cui server risponde a `/rerank`, come fa vLLM per un modello cross-encoder. Cambia l'ordine e nient'altro.

Un workflow di recupero (trigger, `ai.retrieve`, return) è uno strumento dell'agente come un altro. Così un agente cerca nei tuoi documenti senza codice nuovo.

## Testa un workflow prima che una modifica vada in produzione

Un workflow che risponde con un modello cambia quando cambiano il suo prompt, il suo modello o i suoi strumenti. Il modo per sapere che fa ancora il suo lavoro è eseguirlo su casi con risposte note. Lo fa una valutazione. Esegue il workflow una volta per ogni caso di un dataset e assegna un punteggio a ogni risposta.

### Il dataset

Un dataset è JSON Lines conservato con il workflow, un caso per riga:

```
{"name": "small refund", "input": {"amount": 10}, "checks": [{"type": "contains", "path": "ai.text", "value": "approved"}]}
{"name": "large refund", "input": {"amount": 900}, "expected": {"route": "manager"}}
```

`input` è l'item con cui viene eseguito il workflow. `expected`, quando c'è, deve essere uguale all'intero item di risposta. `checks` contiene cos'altro la risposta deve soddisfare. Ciascuno riceve un superato o un fallito e un punteggio da 0 a 1:

| Controllo | Cosa chiede |
|---|---|
| `exact` | Il valore a `path` è uguale a `value`. |
| `contains` | Il testo a `path` contiene `value`, oppure l'elenco lo contiene. |
| `regex` | Il testo a `path` corrisponde a `pattern`. |
| `schema` | Il valore a `path` rispetta il JSON Schema in `schema`. |
| `toolCalls` | I `toolCalls` di un agente contengono i nomi in `tools` in quell'ordine, con altre chiamate consentite tra di essi. Con `"strict": true` contengono esattamente quelli. Senza `path`, trova l'elenco dell'agente. |
| `judge` | Un modello valuta la risposta a `path` da 0 a 10 rispetto a `rubric`, e il controllo è superato a `min` (da 0 a 1, predefinito 0.7) o più. |

`path` è un percorso con punti nell'item di risposta, come `ai.text` o `rows.0.name`. Vuoto significa l'intero item. Il punteggio di un caso è la media dei suoi controlli e il caso è superato quando lo sono tutti. Il punteggio di un'esecuzione è la media dei suoi casi. Un caso il cui workflow fallisce conta come fallito, con il motivo.

Conserva un dataset con `PUT /api/v1/workflows/{workflow}/eval-dataset` (`set_eval_dataset`). Leggilo con `GET` (`get_eval_dataset`) ed eliminalo con `DELETE` (`delete_eval_dataset`). Un dataset che non si interpreta, o che ha un caso senza nulla da controllare, viene rifiutato con il suo numero di riga. Fino a 1,000 casi.

### Eseguilo

**Evals: testa un workflow** (`eval.run`) esegue un altro workflow del progetto, una volta per caso. Quel workflow inizia con **Quando un altro workflow esegue questo**. I casi girano come sotto-workflow, `parallel` alla volta (4 per impostazione predefinita, fino a 32). Attendono nel database come gli strumenti di un agente: una eval lunga non trattiene quindi alcun worker, e un riavvio non perde nulla. Prende un elemento, e la sua risposta porta `score`, `passed`, `failed` e `pass` dell'esecuzione, più i controlli di ogni caso. `pass` significa che il punteggio ha raggiunto `minScore` (0,8 per impostazione predefinita). `failBelow` ferma il passo quando il punteggio è insufficiente. Il passo prende il dataset proprio del workflow, oppure i suoi `cases`.

Un controllo `judge` richiede una credenziale di modello di IA nello slot **judge** del passo. Le sue chiamate sono misurate e soggette a budget come ogni altra chiamata al modello.

`definition` esegue una versione che non è salvata. I casi la eseguono e il workflow salvato resta com'è. L'esecuzione viene conservata come candidata per la versione che diventerebbe. Quando quella definizione viene salvata, il suo punteggio compare accanto alla versione salvata.

`POST /api/v1/workflows/{workflow}/evals` (`run_eval`) fa lo stesso senza un workflow che contenga il passo. Esegue il dataset, aspetta il risultato e risponde con esso. Accetta `dataset` per casi propri e `definition` per una modifica da valutare prima di salvare. Accetta anche `judge` per la credenziale, `parallel` e `timeoutSeconds`.

### Cosa ha ottenuto ogni versione

Ogni esecuzione viene conservata insieme alla versione che ha testato, con i controlli dei suoi casi e l'esecuzione che ha prodotto ogni risposta. Elencale dalla più recente con `GET /api/v1/workflows/{workflow}/evals` (`list_eval_runs`). Aprine una con `GET /api/v1/evals/{run}` (`get_eval_run`).

L'elenco delle versioni (`GET .../versions`) porta il punteggio più recente di ogni versione. L'editor lo mostra accanto alla versione finché non è selezionato nulla. Le esecuzioni di una valutazione sono contrassegnate `eval` e vengono conservate finché lo sono le esecuzioni.

### Il gate su un'istanza protetta

`PUT /api/v1/projects/{project}/eval-gate` (`set_eval_gate`) imposta un punteggio minimo per il progetto. `requireDataset` rifiuta una modifica a un workflow che non ha un dataset. Su un'istanza protetta, un Git pull esegue quindi il dataset di ogni workflow che cambierebbe. Lo esegue sulla versione che il pull salverebbe, prima che il pull la salvi. Un punteggio sotto il gate rifiuta quel workflow e riporta il punteggio e i casi superati. Il workflow resta com'era. Un punteggio al gate o sopra lo porta in produzione, mentre il dataset arriva con il workflow. Un pull prende per primo un `.eval.jsonl` modificato, così i casi arrivati con una modifica la giudicano. Un'istanza protetta non modifica i dataset a mano, per lo stesso motivo per cui non modifica i workflow.

I dataset viaggiano in Git accanto ai loro workflow, come `name--id.eval.jsonl` nella stessa cartella. Un push li scrive e un pull li prende, con le stesse regole dei workflow. Una modifica da un lato viene riportata. Una modifica da entrambi i lati viene segnalata e lasciata com'è, a meno che `force` non dica quale lato vince. Un dataset eliminato nel repository viene eliminato qui con `prune`.

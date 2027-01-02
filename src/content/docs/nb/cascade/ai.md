---
title: "KI-steg"
description: "Spør en modell du kjører eller har nøkkel til, eller la en agent bruke dine andre workflows som verktøy, uten at noe sendes dit legitimasjonen ikke navngir."
---

:::note[Dekker også det som kommer]
Noe av denne siden er nyere enn HotLoop Cascade 1.9.7, så [utgivelsesnotatene](/nb/releases/) sier hva installasjonen din inneholder.
:::

To steg spør en språkmodell. **AI: ask a model** (`ai.chat`) får ett svar, mens **AI: run an agent** (`ai.agent`) arbeider mot et mål. En agents verktøy er dine andre workflows og verktøyene til eksterne MCP-servere.

Modellen er din. En legitimasjon av typen **AI model** sier hvor den kjører og hvilken som skal brukes. Ingenting i Cascade sender en prompt noe annet sted. Det finnes ingen vertstjeneste, ingen konto hos oss og ingenting å slå på. Du kjører en modell på en maskin du eier, eller bruker en vertstjeneste med din egen nøkkel. Hvert kall går gjennom utgangspolicyen som alle andre utgående kall. En modell på anleggsnettverket ditt tillates, med vertsnavn eller CIDR, i `HOTLOOP_CASCADE_EGRESS_ALLOW`.

## Legitimasjonen

| Felt | <span class="sr-only">Detaljer</span> |
|---|---|
| Protokoll | `openai` (standard) snakker OpenAIs chat completions-protokoll, som også Ollama, vLLM, llama.cpp og LM Studio serverer. `anthropic` snakker Anthropics messages-protokoll. |
| Server-URL | Tom bruker leverandørens egen (`https://api.openai.com/v1`, `https://api.anthropic.com`). For en lokal modell, adressen dens med versjonsstien, som `http://ollama.plant.lan:11434/v1`. |
| API-nøkkel | En hemmelighet, forseglet i hvelvet. Tom for en lokal modell. |
| Modellnavn | Modellen det spørres hos, som `qwen2.5:1.5b` eller `gpt-4.1`. Et steg kan overstyre den. |

## Spør en modell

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

Svaret havner under `ai` på elementet, og `into` endrer hvor. Det inneholder `ai.text`, `ai.model`, `ai.finishReason` og `ai.usage.inputTokens` og `outputTokens`. Med `output: json` bes modellen om et JSON-objekt. Et `schema` får servere som håndhever ett til å holde seg til den formen, så `ai.json` inneholder det parsede objektet. Et svar som ikke er JSON stopper steget med det modellen skrev.

### Husk en samtale

`ai.chat` og `ai.agent` tar `conversation`, et uttrykk for chat-id-en eller sak-id-en (`{{ item.json.chat }}`). Med det laster steget det som er sagt under den nøkkelen før første runde. Det lagrer samtalen etter den siste. Så svaret på en andre melding kjenner den første. Uten det endres ingenting.

`memoryTurns` (standard 20) er hvor mange runder som beholdes ord for ord. Utover det folder samme modell de eldste rundene sammen til et kort sammendrag. Sammendraget går i instruksjonene fra da av. En runde er en persons melding og alt som følger, så ingen verktøykall beholdes uten svaret sitt.

Kjøringer på én nøkkel går på tur. En kjøring holder samtalen mens den jobber, og den neste venter. En ventende chat eller agent suspenderes i databasen og holder ingen worker. Den tar opp igjen innen noen sekunder etter at holdet er slutt. En kjøring som feiler slipper straks, og et hold som går tapt utløper etter fem minutter.

En samtale lagres i databasen, komprimert, per prosjekt. Prosjektets maskeringspolicyer og hemmelighetene kjøringen åpnet renses ut av den før den skrives. `conversationKeep` sier hvor lenge etter siste runde den glemmes. Tom følger instansens oppbevaringsinnstilling, og uten en beholdes den.

`GET /api/v1/projects/{project}/conversations` (`list_conversations`) lister nøklene. Den viser rundene, størrelsen og utløpet deres, og aldri hva som ble sagt. `DELETE .../conversations?key=` (`delete_conversation`, med en grunn) sletter en, så en kunde kan få fjernet en persons historikk. Det er en `execution.delete`-handling og en `conversation.deleted`-rad i revisjonsloggen.

### Send bilder og filer til modellen

`ai.chat` og `ai.agent` tar `attachments`. De navngir elementets binære vedlegg som sendes med prompten, som `[photo]`, eller et uttrykk:

```yaml
    prompt: What does the label on this part say?
    attachments: [photo]
```

Et bilde (PNG, JPEG, GIF eller WebP) sendes som en bildedel. Det er en data-URL på OpenAI-protokollen og en bildeblokk på Anthropics. En PDF sendes som en dokumentblokk på Anthropics protokoll. På OpenAI-protokollen sendes den som teksten sin, lest slik `file.pdfText` leser den. En tekst-, JSON- eller XML-fil sendes som tekst. Alt annet stopper steget, og meldingen sier hva en modell får sendt. `maxAttachmentMB` (standard 20) setter tak på filene i én forespørsel. Når de er over, stopper steget før noe sendes.

En melding beholder en referanse til hver fil og aldri bytene. Det gjelder i en samtale og i en agents lagrede runder. Bytene leses fra blob-lageret når en runde gjøres. En samtale som overlever en fils blob får en linje som sier at filen ikke lenger beholdes. En server kan avvise et bilde fordi modellen ikke kan se (en 400 som nevner bilder eller syn). Da stopper steget og sier det, i stedet for å vise serverens ord. Dette er prøvd mot en ekte Ollama med en liten synsmodell. Forespørselsformene er prøvd mot servere skrevet etter OpenAI- og Anthropic-dokumentasjonen.

### En GPU som starter når den trengs

`gpu.ensure` starter, stopper, leser eller venter på en GPU-utrulling du leier. Den fungerer med DeepInfra (legitimasjon **DeepInfra**, en utrullings-id) og RunPod (legitimasjon **RunPod**, en pod-id). En modell som er av når ingen trenger den, er på når en workflow gjør det.

```yaml
- name: Wake the GPU
  type: gpu.ensure
  version: 1
  params: {operation: ensureWarm, deployment: fkj843kjh8, waitFor: 15m}
  credentials: {gpu: deepinfra-key, model: my-vllm}     # the model slot is the AI model credential that points at it
```

* **ensureWarm** (standard) tar en leie på utrullingen og ser på `/models` på modellegitimasjonens adresse. Når den ikke svarer, starter steget utrullingen. DeepInfra bruker `POST /deploy/{id}/start`, og RunPod bruker `POST /v2/pods/{id}/action` med `start`. Så venter det hvert 15. sekund til modellen svarer eller `waitFor` (20 minutter) er gått. Ventingen er en suspensjon, så en kaldstart på fem minutter holder ingen worker. En kjøring som gir opp slipper leien sin.
* **start**, **stop** og **status** gjør akkurat det. `status` sier `running`, `starting`, `stopping` eller `stopped`, leverandørens eget ord, og hvor mange leier som er åpne.
* **release** gir kjøringens leie tilbake. En leie som aldri slippes utløper etter `leaseFor` (en time).
* **stop** går bare gjennom når ingen kjøring holder en leie på utrullingen. Utrullingen må også ha vært ubrukt i `idleFor` (10 minutter). Ellers lykkes steget med `stopped: false` og grunnen, så en workflow aldri stopper en GPU en annen bruker. `start` og `stop` skriver hver en revisjonsrad (`gpu.start`, `gpu.stop`).

`docs/examples/gpu-idle-stop.yaml` er en workflow på timeplan. Den kaller stop hvert tiende minutt, noe leiene gjør trygt. Reservemodeller og budsjetter virker sammen med den. Legg en andre modell i `fallbacks`, så dekker en workflow som holder en leie minuttene en GPU varmer opp.

### Hva modellene koster

Hvert kall til en modell (en chat, en agentrunde, en embedding, en rerank) er en rad i `ai_usage`. Raden har prosjektet, workflowen, kjøringen og steget. Den har også legitimasjonen og modellen som svarte, og tokenene serveren rapporterte. Prometheus får `cascade_ai_tokens_total{project,model,direction}`. Sett en pris på legitimasjonen **AI model**, i dollar per million inn- og ut-tokens. Da vises bruken også i dollar, og en legitimasjon uten pris teller 0. Tallene står i Insights, under Model use. De står også i `GET /api/v1/ai-usage` (`get_ai_usage`), gruppert etter `model`, `project`, `workflow`, `credential` eller `day`.

Et prosjekt kan ha budsjetter. Sett dem med `PUT /api/v1/projects/{project}/ai-budgets` (`set_ai_budgets`). Les dem med `GET` (`list_ai_budgets`), som også viser hva perioden har brukt og når den nullstilles. Hvert er daglig eller månedlig (UTC), i tokens eller dollar, for hele prosjektet eller én legitimasjon:

* En **soft**-grense skriver en `ai.budget.soft`-revisjonsrad én gang per periode. Den starter også budsjettets `alertWorkflow`. Det er en workflow i prosjektet som starter med **When another workflow runs this one**. Den får budsjettet og bruken som element.
* En **hard**-grense sjekkes før hvert kall. `hardAction: stop` feiler steget med grunnen. `park` får et chat-, agent-, gjenfinnings- eller embedding-steg til å vente i databasen. Det fortsetter når perioden nullstilles. Et kall som allerede er ute kuttes aldri, og det telles når det er ferdig.

### Når modellen er nede

`ai.chat` og `ai.agent` tar `fallbacks`: flere AI model-legitimasjoner, i rekkefølge.

```yaml
    fallbacks: [backup_gpu, hosted]
  credentials:
    model: my-model
    "fallback:backup_gpu": second-vllm
    "fallback:hosted": hosted-key
```

Den første modellen kan være utilgjengelig, bruke for lang tid, svare 429 eller feile med en 5xx. Da spørres den neste om det samme. En avvisning en annen modell bare ville gjentatt stopper steget, så en reserve skjuler aldri en feil. Det gjelder en 400, en prompt modellen ikke tar imot og en adresse utgangspolicyen stenger. `ai.model` på elementet navngir modellen som svarte. En agent kan bytte til en annen modell mellom rundene, fordi de lagrede meldingene ikke tilhører noen protokoll. Embeddinger har ingen reserve, fordi vektorer fra to modeller ikke hører hjemme i én tabell.

## Kjør en agent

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

Hvert verktøy er en workflow i samme prosjekt som starter med **When another workflow runs this one**. Når modellen ber om et verktøy, kjører Cascade den workflowen med argumentene modellen ga som ett element. Den venter på kjøringen og gir siste utgang tilbake til modellen som verktøyets resultat. Et verktøy som feiler går tilbake som en feil modellen kan lese og reagere på. Et navn steget aldri tilbød går tilbake på samme måte. Dette gjentas til modellen svarer uten å be om et nytt verktøy. Det stopper også når `maxTurns` (1 til 50, standard 10) er nådd.

Mellom rundene venter kjøringen i databasen, ikke i en worker. Et verktøy som tar en time koster ingenting, og en omstart mister bare runden som pågår. Hvert element er sin egen samtale. Resultatet ligger på elementet under `ai`: `text`, `turns`, `toolCalls` (navnene, i rekkefølge), `model` og `usage`.

Fordi et verktøy er en workflow, har det tillatelsene til sitt eget prosjekt og sin egen legitimasjon. Det dukker også opp i kjøringslisten som enhver annen kjøring. Gi en agent bare verktøyene du ville gitt en person på det skiftet.

### Et workflow-verktøy som venter på en person

Et verktøy som sender, betaler eller skriver kan ha `approve: true`:

```yaml
    tools:
      - name: send_quote
        description: Emails the quote to the customer.
        workflow: 0197b2a4-....
        approve: true
```

Kallet parkerer kjøringen i databasen, og en person spørres. Spørsmålet navngir verktøyet, workflowen og de nøyaktige argumentene modellen ga. Et ja starter workflowen, mens et nei forteller modellen at en person avslo, med kommentaren. Det bruker stegets `approvalIdentity`, `approvers` og `approvalTimeout`. Godkjenningssiden og revisjonsradene tilsvarer dem for et MCP-verktøy som venter. Det legger til en `agent.tool`-rad som sier hva som ble avgjort og av hvem. Raden navngir argumentene og viser aldri verdiene deres. Verktøy som ikke trenger godkjenning kjører først i en runde. Hvert holdt kall legges fram for en person én om gangen. En omstart mens et spørsmål venter mister ingenting.

### Svar en person mens modellen fortsatt skriver

En person som venter på en chatboble eller et stemmesvar kan ikke vente på et helt svar. Sett **Stream** på agenten og start workflowen fra en webhook-trigger der **Answer** er `stream`. Forespørselen holdes åpen, og den som kaller får server-sendte hendelser underveis i kjøringen.

| Hendelse | Hva den bærer |
|---|---|
| `start` | Kjøringens id. |
| `turn` | En tur for agenten begynner (`item`, `turn`). Kast teksten du holder for den turen, for en omstart eller en fallback sender den på nytt. |
| `text` | En bit av det modellen skriver (`text`). |
| `tool_start`, `tool_end` | Et verktøy starter og er ferdig, enten det er en annen arbeidsflyt eller et MCP-verktøy. Det bærer argumentene sine og det som kom tilbake (`name`, `id`, `ok`, `result`). |
| `approval` | Et kall venter på en person, med siden svaret gis på (`url`). Strømmen holdes åpen mens kjøringen venter, opptil webhookens tidsavbrudd. |
| `done` | Kjøringen er over og resultatet ligger i `result`, slik `whenDone` ville svart. |
| `error` | Kjøringen feilet, med årsaken. |
| `timeout` | Webhookens tidsavbrudd er passert og kjøringen pågår fortsatt. Den blir likevel ferdig. |

Modellen leses som en hendelsesstrøm. Det fungerer i OpenAI-protokollen, som Ollama, vLLM og llama.cpp også sender, og i Anthropics. Så de første ordene når den som kaller mens modellen fortsatt skriver. Kjøringen lagres etter hver ferdige tur, som alltid, og ingenting lagres per ord. En omstart midt i en tur fortsetter fra siste ferdige tur. Et verktøy som var ferdig, kjøres ikke på nytt. Verktøykall er fortsatt underarbeidsflyter, så de er varige, og en godkjenning parkerer fortsatt kjøringen.

Trinnet skriver hendelsene til databasen, og webhooken leser dem derfra, så de krysser pods. I en delt utgivelse holder webhook-podene på anropernes forespørsler. Workerne kjører turene, så en live chat aldri venter bak køede massekjøringer. En som kaller og legger på, endrer ingenting for kjøringen, som blir ferdig med hele loggen intakt. En proxy foran må slippe hendelsene gjennom etter hvert som de kommer. Svaret har `X-Accel-Buffering: no`, som nginx respekterer. En kjørings hendelser forsvinner når kjøringen forsvinner.

Uten innstillingen jobber en agent som den alltid har gjort.

### Verktøy på en MCP-server

Agentens `mcp`-innstilling legger til verktøyene fra MCP-servere noen andre driver, ved siden av arbeidsflytverktøyene:

```yaml
    mcp:
      - name: plant
        tools: [read_tag, write_setpoint]
        approve: [write_setpoint]
  credentials:
    model: my-model
    "mcp:plant": my-plant-server
```

En server er en legitimasjon av typen **MCP server**, så legitimasjonshvelvet forsegler adressen og tokenet. Du velger hvilke av verktøyene agenten kan bruke. Du velger også hvilke av dem som venter på en persons godkjenning før de kalles. Disse godkjenningene er de samme som et **Ask for approval**-trinn lager. De bruker samme side og samme oppføring, og hvert kall er en rad i revisjonsloggen. MCP-siden har alt under «Cascade as an MCP client».

## Søk i dine egne dokumenter

Fire trinn og en tabell gir et privat søk over dokumenter, med modellen og databasen begge dine. Ingenting her sender tekst til steder legitimasjonene ikke nevner.

```
trigger -> doc.convert (Office files, scans) or file.pdfText (PDFs with text)
        -> doc.chunk -> ai.embed -> ai.index          (put a document in)
trigger -> ai.retrieve -> ai.chat / ai.agent           (ask a question)
```

**Tabellen.** Hver passasje bærer gruppene som kan lese den. Dette er oppsettet trinnene forventer, med kolonnenavnene de bruker som standard:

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

**Embed (`ai.embed`).** Sender hvert elements `input` til `/embeddings` på serveren til modelllegitimasjonen. Ollama, vLLM og llama.cpp serverer det på samme basis-URL som chat-endepunktet. Trinnet sender grupper på `batchSize` (standard 64). Det legger vektoren på elementet under `into` (standard `embedding`) som `{embedding, model, dimensions, usage}`. Anthropic har ikke noe embeddings-endepunkt, så trinnet stopper og sier det. En tekst modellen avviser, stopper trinnet med elementets nummer. En lang kjøring parkerer vektorene sine i databasen med noen sekunders mellomrom. Et nytt forsøk etter en feil ved passasje 300 starter derfor fra den siste forespørselen som fungerte.

**Chunk (`doc.chunk`).** Skjærer tekst eller Markdown i passasjer etter `heading`, `paragraph` eller `size` (med `overlap`), og aldri inni et ord. Et snitt lander først på en tom linje. Så prøver det slutten av en setning, en linje og et mellomrom, i den rekkefølgen. Japanske og kinesiske punktum teller som slutten på en setning. En strekning uten noe brudd på `maxChars` tegn, som en lang URL, kuttes ved et tegn. Hvert element har `sourceId`, `chunkIndex`, `text`, `titlePath` og `groups`. `groups` er påkrevd, for en passasje ingen gruppe kan lese, ville aldri blitt funnet.

**Convert (`doc.convert`).** Sender et vedlegg til en docling-serve-server og legger Markdown på elementet. Legitimasjonen **Document conversion server** inneholder serverens URL, og en API-nøkkel hvis den har en. Den er for Word, Excel, PowerPoint, bilder og skanninger. En PDF med tekst kan fortsette å bruke `file.pdfText`.

**Index (`ai.index`).** Gjør upsert av passasjene etter dokument og sted, i én transaksjon. Den sletter også passasjene til de dokumentene som den nye versjonen ikke lenger har. Å lese et endret dokument erstatter derfor dets egne passasjer og ingen andres. Alle passasjene i et dokument må komme i samme kjøring. Hver kjøring skriver én revisjonsrad `ai.index` (tabell og antall, aldri tekst).

**Retrieve (`ai.retrieve`).** Lager embedding av spørsmålet med modelllegitimasjonen, eller tar en vektor. Den finner de `k` nærmeste passasjene i tabellen etter `cosine`-, `l2`- eller `inner`-avstand. Den returnerer ett element per passasje, eller ett element med en liste. Hvert bærer `text`, `score` (høyere er nærmere), `source` og `metadata`.

`groups` er påkrevd, og et trinn uten det lar seg ikke lagre. Trinnet filtrerer alltid på kolonnen med passasjenes tilgangsgrupper, i hver spørring det gjør. Så en person får aldri en annen gruppes passasje, heller ikke med fulltekstsøk slått på. En `groups`-verdi som mangler når trinnet kjører, stopper det i stedet for å søke ufiltrert. En tom liste gir ingenting. Med `permission: session` setter trinnet i stedet en sesjonsvariabel (`groupsSetting`) i samme skrivebeskyttede transaksjon. Tabellens egen radnivåsikkerhetspolicy leser den. Det krever en innlogging som ikke er superbruker, fordi PostgreSQL ikke bruker policyer på dem.

`hybrid: true` rangerer også etter ordene i spørsmålet, med PostgreSQLs fulltekstsøk (`searchConfig`, standard `simple`). Det slår sammen de to listene etter gjensidig rangering, så et delenummer blir funnet like godt som en lignende idé. En **reranker**-legitimasjon omsorterer de `candidates` nærmeste passasjene og legger til sin egen `rerankScore`. Det er en KI-modelllegitimasjon der serveren svarer på `/rerank`, slik vLLM gjør for en cross-encoder-modell. Den endrer rekkefølgen og ingenting annet.

En hentearbeidsflyt (trigger, `ai.retrieve`, return) er et agentverktøy som alle andre. Så en agent søker i dokumentene dine uten ny kode.

## Test en arbeidsflyt før en endring går live

En arbeidsflyt som svarer med en modell endrer seg når prompten, modellen eller verktøyene endres. Måten å vite at den fortsatt gjør jobben på, er å kjøre den på tilfeller med kjente svar. Det gjør en eval. Den kjører arbeidsflyten én gang for hvert tilfelle i et datasett og gir hvert svar en poengsum.

### Datasettet

Et datasett er JSON Lines som ligger sammen med arbeidsflyten, ett tilfelle per linje:

```
{"name": "small refund", "input": {"amount": 10}, "checks": [{"type": "contains", "path": "ai.text", "value": "approved"}]}
{"name": "large refund", "input": {"amount": 900}, "expected": {"route": "manager"}}
```

`input` er elementet arbeidsflyten kjøres med. `expected`, når den finnes, må være lik hele svarelementet. `checks` inneholder hva svaret ellers må tilfredsstille. Hver får bestått eller ikke bestått og en poengsum fra 0 til 1:

| Sjekk | Hva den spør om |
|---|---|
| `exact` | Verdien ved `path` er lik `value`. |
| `contains` | Teksten ved `path` inneholder `value`, eller listen inneholder den. |
| `regex` | Teksten ved `path` matcher `pattern`. |
| `schema` | Verdien ved `path` passer til JSON Schema i `schema`. |
| `toolCalls` | En agents `toolCalls` inneholder navnene i `tools` i den rekkefølgen, med andre kall tillatt imellom. Med `"strict": true` inneholder de akkurat disse. Uten `path` finner den agentens liste. |
| `judge` | En modell vurderer svaret ved `path` mot `rubric` fra 0 til 10, og sjekken består ved `min` (0 til 1, standard 0.7) eller mer. |

`path` er en punktsatt sti inn i svarelementet, som `ai.text` eller `rows.0.name`. Tom betyr hele elementet. Poengsummen til et tilfelle er gjennomsnittet av sjekkene, og det består når alle består. Poengsummen til en kjøring er gjennomsnittet av tilfellene. Et tilfelle der arbeidsflyten feiler, teller som ikke bestått, med årsaken.

Lagre et datasett med `PUT /api/v1/workflows/{workflow}/eval-dataset` (`set_eval_dataset`). Les det med `GET` (`get_eval_dataset`) og slett det med `DELETE` (`delete_eval_dataset`). Et datasett som ikke lar seg tolke, eller har et tilfelle uten noe å sjekke, avvises med linjenummeret. Opptil 1,000 tilfeller.

### Kjør den

**Evals: test a workflow** (`eval.run`) kjører en annen arbeidsflyt i prosjektet, én gang per tilfelle. Den arbeidsflyten starter med **When another workflow runs this one**. Tilfellene kjører som underarbeidsflyter, `parallel` om gangen (standard 4, opptil 32). De venter i databasen som en agents verktøy. En lang eval holder derfor ingen worker, og en omstart mister ingenting. Den tar ett item, og svaret bærer kjøringens `score`, `passed`, `failed` og `pass`, pluss sjekkene for hvert tilfelle. `pass` betyr at poengsummen nådde `minScore` (standard 0.8). `failBelow` stopper steget når poengsummen er for lav. Steget tar arbeidsflytens eget datasett, eller egne `cases`.

En `judge`-sjekk trenger en KI-modelllegitimasjon i trinnets **judge**-plass. Kallene måles og budsjetteres som alle andre modellkall.

`definition` kjører en versjon som ikke er lagret. Tilfellene kjører den, og den lagrede arbeidsflyten forblir som den er. Kjøringen beholdes som kandidat for versjonen den ville blitt. Når den definisjonen lagres, vises poengsummen ved siden av den lagrede versjonen.

`POST /api/v1/workflows/{workflow}/evals` (`run_eval`) gjør det samme uten en arbeidsflyt som holder trinnet. Den kjører datasettet, venter på resultatet og svarer med det. Den tar `dataset` for egne tilfeller og `definition` for en endring som skal vurderes før lagring. Den tar også `judge` for legitimasjonen, `parallel` og `timeoutSeconds`.

### Hva hver versjon fikk

Hver kjøring beholdes mot versjonen den testet, med sjekkene for tilfellene og kjøringen som laget hvert svar. List dem nyeste først med `GET /api/v1/workflows/{workflow}/evals` (`list_eval_runs`). Åpne en med `GET /api/v1/evals/{run}` (`get_eval_run`).

Versjonslisten (`GET .../versions`) bærer hver versjons nyeste poengsum. Editoren viser den ved siden av versjonen så lenge ingenting er valgt. En evals kjøringer er merket `eval` og beholdes så lenge kjøringer beholdes.

### Porten på en beskyttet instans

`PUT /api/v1/projects/{project}/eval-gate` (`set_eval_gate`) setter en minimumspoengsum for prosjektet. `requireDataset` avviser en endring i en arbeidsflyt som ikke har noe datasett. På en beskyttet instans kjører en Git-pull da datasettet til hver arbeidsflyt den ville endret. Den kjører mot versjonen pullen ville lagret, før pullen lagrer den. En poengsum under porten avviser den arbeidsflyten og rapporterer poengsummen og tilfellene som besto. Arbeidsflyten forblir som den var. En poengsum ved porten eller over setter den live, mens datasettet følger med arbeidsflyten. En pull tar en endret `.eval.jsonl` først, så tilfellene som fulgte med en endring, bedømmer den. En beskyttet instans redigerer ikke datasett for hånd, av samme grunn som den ikke redigerer arbeidsflyter.

Datasett reiser i Git ved siden av arbeidsflytene sine, som `name--id.eval.jsonl` i samme mappe. En push skriver dem og en pull tar dem, med de samme reglene som for arbeidsflytene. En endring på den ene siden bæres over. En endring på begge sider rapporteres og lades være, med mindre `force` sier hvilken side som vinner. Et datasett slettet i repositoryet slettes her med `prune`.

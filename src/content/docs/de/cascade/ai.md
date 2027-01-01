---
title: "KI-Schritte"
description: "Fragen Sie ein eigenes Modell oder eines mit Ihrem Schlüssel, oder lassen Sie einen Agenten Ihre Workflows nutzen, ohne Daten an ungenannte Orte zu senden."
---

:::note[Enthält auch, was noch kommt]
Ein Teil dieser Seite ist neuer als HotLoop Cascade 1.9.5, die [Versionshinweise](/de/releases/) sagen daher, was Ihre Installation enthält.
:::

Zwei Schritte fragen ein Sprachmodell. **AI: ask a model** (`ai.chat`) erhält eine Antwort, während **AI: run an agent** (`ai.agent`) auf ein Ziel hinarbeitet. Die Werkzeuge eines Agenten sind Ihre anderen Workflows und die Werkzeuge externer MCP-Server.

Das Modell gehört Ihnen. Zugangsdaten vom Typ **AI model** sagen, wo es läuft und welches genutzt wird. Nichts in Cascade schickt einen Prompt woandershin. Es gibt keinen gehosteten Dienst, kein Konto bei uns und nichts einzuschalten. Sie betreiben ein Modell auf einem eigenen Rechner oder nutzen einen gehosteten Dienst mit Ihrem eigenen Schlüssel. Jeder Aufruf geht durch die Egress-Richtlinie wie jeder andere ausgehende Aufruf. Ein Modell in Ihrem Werksnetz wird per Hostname oder CIDR in `HOTLOOP_CASCADE_EGRESS_ALLOW` erlaubt.

## Die Zugangsdaten

| Feld | <span class="sr-only">Details</span> |
|---|---|
| Protokoll | `openai` (der Standard) spricht das Chat-Completions-Protokoll von OpenAI, das auch Ollama, vLLM, llama.cpp und LM Studio bedienen. `anthropic` spricht das Messages-Protokoll von Anthropic. |
| Server-URL | Leer nutzt die des Anbieters (`https://api.openai.com/v1`, `https://api.anthropic.com`). Für ein lokales Modell seine Adresse mit dem Versionspfad, etwa `http://ollama.plant.lan:11434/v1`. |
| API-Schlüssel | Ein Secret, im Tresor versiegelt. Leer bei einem lokalen Modell. |
| Modellname | Das Modell, das gefragt wird, etwa `qwen2.5:1.5b` oder `gpt-4.1`. Ein Schritt kann es überschreiben. |

## Ein Modell fragen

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

Die Antwort steht unter `ai` am Element, und `into` ändert, wo. Sie enthält `ai.text`, `ai.model`, `ai.finishReason` und `ai.usage.inputTokens` und `outputTokens`. Mit `output: json` wird das Modell um ein JSON-Objekt gebeten. Ein `schema` lässt Server, die eines durchsetzen, sich an diese Form halten, sodass `ai.json` das geparste Objekt enthält. Eine Antwort, die kein JSON ist, stoppt den Schritt mit dem, was das Modell schrieb.

### Ein Gespräch merken

`ai.chat` und `ai.agent` nehmen `conversation`, einen Ausdruck für die Chat-ID oder Ticket-ID (`{{ item.json.chat }}`). Damit lädt der Schritt vor der ersten Runde, was unter diesem Schlüssel gesagt wurde. Nach der letzten Runde speichert er das Gespräch. So kennt die Antwort auf eine zweite Nachricht die erste. Ohne ihn ändert sich nichts.

`memoryTurns` (Standard 20) ist, wie viele Runden wörtlich behalten werden. Darüber hinaus faltet dasselbe Modell die ältesten Runden zu einer kurzen Zusammenfassung. Die Zusammenfassung steht von da an in den Anweisungen. Eine Runde ist die Nachricht einer Person und alles, was folgt, sodass kein Werkzeugaufruf ohne seine Antwort bleibt.

Läufe auf einem Schlüssel kommen der Reihe nach dran. Ein Lauf hält das Gespräch, während er arbeitet, und der nächste wartet. Ein wartender Chat oder Agent wird in der Datenbank suspendiert und hält keinen Worker. Er macht wenige Sekunden nach dem Ende der Sperre weiter. Ein Lauf, der fehlschlägt, lässt sofort los, und eine verlorene Sperre verfällt nach fünf Minuten.

Ein Gespräch wird in der Datenbank gespeichert, komprimiert, pro Projekt. Die Schwärzungsrichtlinien des Projekts und die Secrets, die der Lauf geöffnet hat, werden vor dem Schreiben herausgefiltert. `conversationKeep` sagt, wie lange nach seiner letzten Runde es vergessen wird. Leer folgt der Aufbewahrungseinstellung der Instanz, und ohne eine wird es behalten.

`GET /api/v1/projects/{project}/conversations` (`list_conversations`) listet die Schlüssel. Es zeigt ihre Runden, Größe und ihr Ablaufdatum, nie was gesagt wurde. `DELETE .../conversations?key=` (`delete_conversation`, mit einem Grund) löscht eines, sodass ein Kunde den Verlauf einer Person entfernen lassen kann. Es ist eine Aktion `execution.delete` und eine Zeile `conversation.deleted` im Audit-Log.

### Bilder und Dateien an das Modell senden

`ai.chat` und `ai.agent` nehmen `attachments`. Sie benennen die binären Anhänge des Elements, die mit dem Prompt gesendet werden, etwa `[photo]`, oder einen Ausdruck:

```yaml
    prompt: What does the label on this part say?
    attachments: [photo]
```

Ein Bild (PNG, JPEG, GIF oder WebP) geht als Bildteil. Das ist eine Daten-URL beim OpenAI-Protokoll und ein Bildblock bei dem von Anthropic. Ein PDF geht beim Anthropic-Protokoll als Dokumentblock. Beim OpenAI-Protokoll geht es als sein Text, gelesen so, wie `file.pdfText` es liest. Eine Text-, JSON- oder XML-Datei geht als Text. Alles andere stoppt den Schritt, und die Meldung sagt, was an ein Modell gesendet wird. `maxAttachmentMB` (Standard 20) begrenzt die Dateien in einer Anfrage. Sind sie darüber, stoppt der Schritt, bevor etwas gesendet wird.

Eine Nachricht behält eine Referenz auf jede Datei und nie ihre Bytes. Das gilt in einem Gespräch und in den gespeicherten Runden eines Agenten. Die Bytes werden aus dem Blob-Speicher gelesen, wenn eine Runde gemacht wird. Ein Gespräch, das den Blob einer Datei überlebt, bekommt eine Zeile, die sagt, dass die Datei nicht mehr aufbewahrt wird. Ein Server kann ein Bild ablehnen, weil das Modell nicht sehen kann (ein 400, der Bilder oder Vision nennt). Dann stoppt der Schritt und sagt das, statt die Worte des Servers zu zeigen. Das wurde mit einem echten Ollama und einem kleinen Vision-Modell erprobt. Die Anfrageformen wurden gegen Server erprobt, die nach der Dokumentation von OpenAI und Anthropic geschrieben sind.

### Eine GPU, die startet, wenn sie gebraucht wird

`gpu.ensure` startet, stoppt, liest oder wartet auf ein GPU-Deployment, das Sie mieten. Es arbeitet mit DeepInfra (Zugangsdaten **DeepInfra**, eine Deployment-ID) und RunPod (Zugangsdaten **RunPod**, eine Pod-ID). Ein Modell, das aus ist, wenn es niemand braucht, ist an, wenn ein Workflow es braucht.

```yaml
- name: Wake the GPU
  type: gpu.ensure
  version: 1
  params: {operation: ensureWarm, deployment: fkj843kjh8, waitFor: 15m}
  credentials: {gpu: deepinfra-key, model: my-vllm}     # the model slot is the AI model credential that points at it
```

* **ensureWarm** (der Standard) nimmt einen Lease auf das Deployment und sieht unter `/models` an der Adresse der Modell-Zugangsdaten nach. Antwortet es nicht, startet der Schritt das Deployment. DeepInfra nutzt `POST /deploy/{id}/start`, und RunPod nutzt `POST /v2/pods/{id}/action` mit `start`. Dann wartet er alle 15 Sekunden, bis das Modell antwortet oder `waitFor` (20 Minuten) verstreicht. Das Warten ist eine Suspendierung, ein Kaltstart von fünf Minuten hält also keinen Worker. Ein Lauf, der aufgibt, gibt seinen Lease frei.
* **start**, **stop** und **status** tun genau das. `status` sagt `running`, `starting`, `stopping` oder `stopped`, das eigene Wort des Anbieters, und wie viele Leases offen sind.
* **release** gibt den Lease des Laufs zurück. Ein Lease, der nie freigegeben wird, verfällt nach `leaseFor` (eine Stunde).
* **stop** geht nur durch, wenn kein Lauf einen Lease auf das Deployment hält. Das Deployment muss außerdem `idleFor` (10 Minuten) ungenutzt sein. Sonst gelingt der Schritt mit `stopped: false` und dem Grund, sodass ein Workflow nie eine GPU stoppt, die ein anderer nutzt. `start` und `stop` schreiben je eine Audit-Zeile (`gpu.start`, `gpu.stop`).

`docs/examples/gpu-idle-stop.yaml` ist ein Workflow nach Zeitplan. Er ruft alle zehn Minuten stop auf, was die Leases sicher machen. Fallbacks und Budgets wirken damit zusammen. Legen Sie ein zweites Modell in `fallbacks`, und ein Workflow mit Lease deckt die Minuten ab, in denen eine GPU warmläuft.

### Was die Modelle kosten

Jeder Aufruf eines Modells (ein Chat, eine Agentenrunde, ein Embedding, ein Rerank) ist eine Zeile in `ai_usage`. Die Zeile enthält Projekt, Workflow, Lauf und Schritt. Sie enthält auch die Zugangsdaten und das Modell, das antwortete, und die Tokens, die der Server meldete. Prometheus erhält `cascade_ai_tokens_total{project,model,direction}`. Setzen Sie einen Preis auf die Zugangsdaten **AI model**, in Dollar pro Million Eingabe- und Ausgabe-Tokens. Dann wird die Nutzung auch in Dollar gezeigt, und Zugangsdaten ohne Preis zählen 0. Die Zahlen stehen unter Insights, bei Model use. Sie stehen auch in `GET /api/v1/ai-usage` (`get_ai_usage`), gruppiert nach `model`, `project`, `workflow`, `credential` oder `day`.

Ein Projekt kann Budgets haben. Setzen Sie sie mit `PUT /api/v1/projects/{project}/ai-budgets` (`set_ai_budgets`). Lesen Sie sie mit `GET` (`list_ai_budgets`), das auch zeigt, was die Periode verbraucht hat und wann sie zurückgesetzt wird. Jedes ist täglich oder monatlich (UTC), in Tokens oder Dollar, für das ganze Projekt oder eine Zugangsdaten:

* Ein **soft**-Limit schreibt einmal pro Periode eine Audit-Zeile `ai.budget.soft`. Es startet auch den `alertWorkflow` des Budgets. Das ist ein Workflow des Projekts, der mit **When another workflow runs this one** beginnt. Er erhält das Budget und die Nutzung als sein Element.
* Ein **hard**-Limit wird vor jedem Aufruf geprüft. `hardAction: stop` lässt den Schritt mit dem Grund fehlschlagen. `park` lässt einen Chat-, Agenten-, Retrieval- oder Embedding-Schritt in der Datenbank warten. Er macht weiter, wenn die Periode zurückgesetzt wird. Ein bereits laufender Aufruf wird nie abgebrochen und zählt, wenn er endet.

### Wenn das Modell ausfällt

`ai.chat` und `ai.agent` nehmen `fallbacks`: weitere AI-model-Zugangsdaten, der Reihe nach.

```yaml
    fallbacks: [backup_gpu, hosted]
  credentials:
    model: my-model
    "fallback:backup_gpu": second-vllm
    "fallback:hosted": hosted-key
```

Das erste Modell kann unerreichbar sein, zu lange brauchen, 429 antworten oder mit einem 5xx fehlschlagen. Dann wird das nächste dasselbe gefragt. Eine Ablehnung, die ein anderes Modell nur wiederholen würde, stoppt den Schritt, sodass ein Fallback nie einen Fehler verbirgt. Dazu gehören ein 400, ein Prompt, den das Modell nicht annimmt, und eine Adresse, die die Egress-Richtlinie schließt. `ai.model` am Element nennt das Modell, das antwortete. Ein Agent kann zwischen Runden zu einem anderen Modell wechseln, weil seine gespeicherten Nachrichten zu keinem Protokoll gehören. Embeddings haben keinen Fallback, weil Vektoren zweier Modelle nicht in eine Tabelle gehören.

## Einen Agenten ausführen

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

Jedes Werkzeug ist ein Workflow im selben Projekt, der mit **When another workflow runs this one** beginnt. Wenn das Modell ein Werkzeug anfordert, führt Cascade diesen Workflow mit den vom Modell gegebenen Argumenten als ein Element aus. Es wartet auf den Lauf und gibt die letzte Ausgabe als Ergebnis des Werkzeugs an das Modell zurück. Ein fehlgeschlagenes Werkzeug kommt als Fehler zurück, den das Modell lesen und auf den es reagieren kann. Ein Name, den der Schritt nie angeboten hat, kommt genauso zurück. Das wiederholt sich, bis das Modell antwortet, ohne ein weiteres Werkzeug anzufordern. Es stoppt auch, wenn `maxTurns` (1 bis 50, Standard 10) erreicht ist.

Zwischen den Runden wartet der Lauf in der Datenbank, nicht in einem Worker. Ein Werkzeug, das eine Stunde braucht, kostet nichts, und ein Neustart verliert nur die laufende Runde. Jedes Element ist sein eigenes Gespräch. Das Ergebnis steht am Element unter `ai`: `text`, `turns`, `toolCalls` (die Namen, der Reihe nach), `model` und `usage`.

Weil ein Werkzeug ein Workflow ist, hat es die Berechtigungen seines eigenen Projekts und seine eigenen Zugangsdaten. Es erscheint auch wie jeder andere Lauf in der Liste der Ausführungen. Geben Sie einem Agenten nur die Werkzeuge, die Sie einer Person in dieser Schicht geben würden.

### Ein Workflow-Werkzeug, das auf eine Person wartet

Ein Werkzeug, das sendet, bezahlt oder schreibt, kann `approve: true` tragen:

```yaml
    tools:
      - name: send_quote
        description: Emails the quote to the customer.
        workflow: 0197b2a4-....
        approve: true
```

Der Aufruf parkt den Lauf in der Datenbank, und eine Person wird gefragt. Die Frage nennt das Werkzeug, den Workflow und die genauen Argumente, die das Modell gab. Ein Ja startet den Workflow, während ein Nein dem Modell sagt, dass eine Person abgelehnt hat, mit dem Kommentar. Es nutzt `approvalIdentity`, `approvers` und `approvalTimeout` des Schritts. Die Freigabeseite und die Audit-Zeilen entsprechen denen eines MCP-Werkzeugs, das wartet. Es fügt eine Zeile `agent.tool` hinzu, die sagt, was entschieden wurde und von wem. Die Zeile nennt die Argumente und zeigt nie ihre Werte. Werkzeuge, die keine Freigabe brauchen, laufen in einer Runde zuerst. Jeder gehaltene Aufruf wird einer Person einzeln vorgelegt. Ein Neustart, während eine Frage wartet, verliert nichts.

### Eine Person beantworten, während das Modell noch schreibt

Eine Person, die vor einer Chatblase oder einer Sprachantwort wartet, kann nicht auf eine ganze Antwort warten. Setzen Sie **Stream** am Agenten und starten Sie den Workflow aus einem Webhook-Trigger, dessen **Answer** `stream` ist. Die Anfrage bleibt offen, und der Aufrufer erhält Server-Sent Events, während der Lauf läuft.

| Ereignis | Was es trägt |
|---|---|
| `start` | Die ID der Ausführung. |
| `turn` | Ein Zug des Agenten beginnt (`item`, `turn`). Verwerfen Sie den Text, den Sie für diesen Zug halten, denn ein Neustart oder ein Fallback sendet ihn erneut. |
| `text` | Ein Stück dessen, was das Modell schreibt (`text`). |
| `tool_start`, `tool_end` | Ein Tool startet und endet, ob es ein anderer Workflow oder ein MCP-Tool ist. Es trägt seine Argumente und das, was zurückkam (`name`, `id`, `ok`, `result`). |
| `approval` | Ein Aufruf wartet auf eine Person, mit der Seite, auf der geantwortet wird (`url`). Der Stream bleibt offen, solange der Lauf wartet, bis zum Timeout des Webhooks. |
| `done` | Der Lauf ist zu Ende und sein Ergebnis steht in `result`, so wie `whenDone` es antworten würde. |
| `error` | Der Lauf ist fehlgeschlagen, mit dem Grund. |
| `timeout` | Das Timeout des Webhooks ist abgelaufen und der Lauf läuft noch. Er wird trotzdem fertig. |

Das Modell wird als Event-Stream gelesen. Das funktioniert im OpenAI-Protokoll, das auch Ollama, vLLM und llama.cpp senden, und im Protokoll von Anthropic. So erreichen die ersten Worte den Aufrufer, während das Modell noch schreibt. Der Lauf wird nach jedem abgeschlossenen Zug gespeichert, wie immer, und pro Wort wird nichts gespeichert. Ein Neustart mitten in einem Zug macht beim letzten abgeschlossenen Zug weiter. Ein Tool, das schon fertig war, läuft nicht noch einmal. Tool-Aufrufe sind weiterhin Sub-Workflows, also dauerhaft, und eine Freigabe parkt den Lauf weiterhin.

Der Schritt schreibt die Events in die Datenbank, und der Webhook liest sie von dort, sodass sie Pods überqueren. In einem geteilten Release halten die Webhook-Pods die Anfragen der Aufrufer. Die Worker führen die Züge aus, sodass ein Live-Chat nie hinter eingereihten Massenläufen wartet. Ein Aufrufer, der auflegt, ändert nichts am Lauf, der mit vollständigem Protokoll endet. Ein vorgeschalteter Proxy muss die Events so durchreichen, wie sie kommen. Die Antwort trägt `X-Accel-Buffering: no`, was nginx beachtet. Die Events eines Laufs verschwinden mit dem Lauf.

Ohne die Einstellung arbeitet ein Agent wie immer.

### Tools auf einem MCP-Server

Die Einstellung `mcp` des Agenten fügt die Tools von MCP-Servern hinzu, die jemand anderes betreibt, neben den Workflow-Tools:

```yaml
    mcp:
      - name: plant
        tools: [read_tag, write_setpoint]
        approve: [write_setpoint]
  credentials:
    model: my-model
    "mcp:plant": my-plant-server
```

Ein Server ist ein Zugangsdatensatz vom Typ **MCP server**, sodass der Tresor für Zugangsdaten seine Adresse und sein Token versiegelt. Sie wählen, welche seiner Tools der Agent nutzen darf. Sie wählen auch, welche davon vor dem Aufruf auf die Freigabe einer Person warten. Diese Freigaben sind dieselben, die ein Schritt **Ask for approval** erzeugt. Sie nutzen dieselbe Seite und denselben Datensatz, und jeder Aufruf ist eine Zeile im Audit-Log. Die MCP-Seite hat alles unter „Cascade as an MCP client".

## Durchsuchen Sie Ihre eigenen Dokumente

Vier Schritte und eine Tabelle ergeben eine private Suche über Dokumente, mit Modell und Datenbank, die beide Ihnen gehören. Nichts davon sendet Text irgendwohin, wo die Zugangsdaten es nicht nennen.

```
trigger -> doc.convert (Office files, scans) or file.pdfText (PDFs with text)
        -> doc.chunk -> ai.embed -> ai.index          (put a document in)
trigger -> ai.retrieve -> ai.chat / ai.agent           (ask a question)
```

**Die Tabelle.** Jede Passage trägt die Gruppen, die sie lesen dürfen. Das ist das Layout, das die Schritte erwarten, mit den Spaltennamen, die sie standardmäßig verwenden:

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

**Embed (`ai.embed`).** Sendet den `input` jedes Items an `/embeddings` auf dem Server der Modell-Zugangsdaten. Ollama, vLLM und llama.cpp bedienen ihn unter derselben Basis-URL wie den Chat-Endpoint. Der Schritt sendet Batches mit `batchSize` (Standard 64). Er legt den Vektor unter `into` (Standard `embedding`) als `{embedding, model, dimensions, usage}` am Item ab. Anthropic hat keinen Embeddings-Endpoint, also stoppt der Schritt und sagt das. Ein Text, den das Modell ablehnt, stoppt den Schritt mit seiner Item-Nummer. Ein langer Lauf legt seine Vektoren alle paar Sekunden in der Datenbank ab. Ein Wiederholungsversuch nach einem Fehler bei der 300. Passage beginnt daher bei der letzten Anfrage, die funktioniert hat.

**Chunk (`doc.chunk`).** Schneidet Text oder Markdown in Passagen nach `heading`, `paragraph` oder `size` (mit `overlap`), und nie mitten in einem Wort. Ein Schnitt landet zuerst auf einer Leerzeile. Dann versucht er das Ende eines Satzes, einen Zeilenumbruch und ein Leerzeichen, in dieser Reihenfolge. Japanische und chinesische Satzpunkte zählen als Satzende. Ein Abschnitt ohne jede Trennstelle auf `maxChars` Zeichen, etwa eine lange URL, wird an einem Zeichen geschnitten. Jedes Item hat `sourceId`, `chunkIndex`, `text`, `titlePath` und `groups`. `groups` ist Pflicht, weil eine Passage, die keine Gruppe lesen kann, nie gefunden werden könnte.

**Convert (`doc.convert`).** Sendet einen Anhang an einen docling-serve-Server und legt das Markdown am Item ab. Die Zugangsdaten **Document conversion server** enthalten die URL des Servers und, falls er einen hat, einen API-Schlüssel. Er ist für Word, Excel, PowerPoint, Bilder und Scans gedacht. Ein PDF mit Text kann weiter `file.pdfText` verwenden.

**Index (`ai.index`).** Führt ein Upsert der Passagen nach Dokument und Stelle in einer Transaktion durch. Außerdem löscht er die Passagen dieser Dokumente, die die neue Version nicht mehr hat. Das Einlesen eines geänderten Dokuments ersetzt also seine eigenen Passagen und die von niemand sonst. Alle Passagen eines Dokuments müssen im selben Lauf ankommen. Jeder Lauf schreibt eine Audit-Zeile `ai.index` (Tabelle und Anzahlen, nie Text).

**Retrieve (`ai.retrieve`).** Berechnet das Embedding der Frage mit den Modell-Zugangsdaten oder nimmt einen Vektor. Er findet die `k` nächsten Passagen in der Tabelle nach `cosine`-, `l2`- oder `inner`-Abstand. Er gibt ein Item pro Passage zurück oder ein Item mit einer Liste. Jedes trägt `text`, `score` (höher heißt näher), `source` und `metadata`.

`groups` ist Pflicht, und ein Schritt ohne es lässt sich nicht speichern. Der Schritt filtert in jeder Abfrage immer nach der Spalte mit den Zugriffsgruppen der Passagen. Eine Person bekommt also nie die Passage einer anderen Gruppe, auch mit eingeschalteter Volltextsuche nicht. Ein `groups`-Wert, der bei der Ausführung fehlt, stoppt den Schritt, statt ungefiltert zu suchen. Eine leere Liste liefert nichts. Mit `permission: session` setzt der Schritt stattdessen eine Sitzungsvariable (`groupsSetting`) in derselben schreibgeschützten Transaktion. Die zeilenbasierte Sicherheitsrichtlinie der Tabelle liest sie. Dafür braucht es einen Login, der kein Superuser ist, weil PostgreSQL Richtlinien für Superuser nicht anwendet.

`hybrid: true` sortiert außerdem nach den Wörtern der Frage, mit der Volltextsuche von PostgreSQL (`searchConfig`, Standard `simple`). Er führt beide Listen per Reciprocal Rank zusammen, sodass eine Teilenummer ebenso gefunden wird wie eine ähnliche Idee. Ein **reranker** ordnet die `candidates` nächsten Passagen neu und fügt sein eigenes `rerankScore` hinzu. Das sind Zugangsdaten für ein KI-Modell, dessen Server `/rerank` beantwortet, wie vLLM es für ein Cross-Encoder-Modell tut. Er ändert die Reihenfolge und sonst nichts.

Ein Retrieval-Workflow (Trigger, `ai.retrieve`, Return) ist ein Agent-Tool wie jedes andere. So durchsucht ein Agent Ihre Dokumente ganz ohne neuen Code.

## Testen Sie einen Workflow, bevor eine Änderung live geht

Ein Workflow, der mit einem Modell antwortet, ändert sich, wenn sich sein Prompt, sein Modell oder seine Tools ändern. Ob er die Aufgabe weiter erfüllt, erfahren Sie, indem Sie ihn auf Fälle mit bekannten Antworten laufen lassen. Genau das macht eine Evaluation. Sie führt den Workflow einmal für jeden Fall eines Datensatzes aus und bewertet jede Antwort.

### Der Datensatz

Ein Datensatz ist JSON Lines, das beim Workflow liegt, ein Fall pro Zeile:

```
{"name": "small refund", "input": {"amount": 10}, "checks": [{"type": "contains", "path": "ai.text", "value": "approved"}]}
{"name": "large refund", "input": {"amount": 900}, "expected": {"route": "manager"}}
```

`input` ist das Item, mit dem der Workflow ausgeführt wird. `expected` muss, wenn vorhanden, dem ganzen Antwort-Item entsprechen. `checks` enthalten, was die Antwort sonst noch erfüllen muss. Jeder bekommt ein Bestanden oder Durchgefallen und eine Bewertung von 0 bis 1:

| Prüfung | Was sie fragt |
|---|---|
| `exact` | Der Wert bei `path` ist gleich `value`. |
| `contains` | Der Text bei `path` enthält `value`, oder die Liste enthält ihn. |
| `regex` | Der Text bei `path` passt auf `pattern`. |
| `schema` | Der Wert bei `path` entspricht dem JSON Schema in `schema`. |
| `toolCalls` | Die `toolCalls` eines Agenten enthalten die Namen in `tools` in dieser Reihenfolge, mit erlaubten anderen Aufrufen dazwischen. Mit `"strict": true` enthalten sie genau diese. Ohne `path` findet er die Liste des Agenten. |
| `judge` | Ein Modell bewertet die Antwort bei `path` anhand von `rubric` von 0 bis 10, und die Prüfung besteht ab `min` (0 bis 1, Standard 0.7). |

`path` ist ein Pfad mit Punkten in das Antwort-Item, wie `ai.text` oder `rows.0.name`. Leer ist das ganze Item. Die Bewertung eines Falls ist der Mittelwert seiner Prüfungen, und er besteht, wenn alle bestehen. Die Bewertung eines Laufs ist der Mittelwert seiner Fälle. Ein Fall, dessen Workflow fehlschlägt, zählt als durchgefallen, mit dem Grund.

Speichern Sie einen Datensatz mit `PUT /api/v1/workflows/{workflow}/eval-dataset` (`set_eval_dataset`). Lesen Sie ihn mit `GET` (`get_eval_dataset`) und löschen Sie ihn mit `DELETE` (`delete_eval_dataset`). Ein Datensatz, der sich nicht parsen lässt oder einen Fall ohne etwas zu prüfen enthält, wird mit seiner Zeilennummer abgelehnt. Bis zu 1,000 Fälle.

### Führen Sie ihn aus

**Evals: test a workflow** (`eval.run`) führt einen anderen Workflow des Projekts aus, einmal pro Fall. Dieser Workflow beginnt mit **When another workflow runs this one**. Die Fälle laufen als Sub-Workflows, `parallel` gleichzeitig (Standard 4, bis zu 32). Sie warten in der Datenbank wie die Werkzeuge eines Agenten. So hält eine lange Evaluierung keinen Worker, und ein Neustart verliert nichts. Er nimmt ein Element. Seine Antwort trägt die Bewertung des Laufs, `score`, `passed`, `failed` und `pass`, plus die Prüfungen jedes Falls. `pass` heißt, die Bewertung hat `minScore` erreicht (Standard 0,8). `failBelow` stoppt den Schritt, wenn die Bewertung zu niedrig ist. Der Schritt nimmt den eigenen Datensatz des Workflows oder eigene `cases`.

Eine `judge`-Prüfung braucht Zugangsdaten für ein KI-Modell im **judge**-Slot des Schritts. Ihre Aufrufe werden wie jeder andere Modellaufruf gemessen und budgetiert.

`definition` führt eine Version aus, die nicht gespeichert ist. Die Fälle führen sie aus, und der gespeicherte Workflow bleibt, wie er ist. Der Lauf wird als Kandidat für die Version aufbewahrt, die daraus würde. Wird diese Definition gespeichert, erscheint ihre Bewertung bei der gespeicherten Version.

`POST /api/v1/workflows/{workflow}/evals` (`run_eval`) macht dasselbe ohne einen Workflow, der den Schritt hält. Er führt den Datensatz aus, wartet auf das Ergebnis und antwortet damit. Er nimmt `dataset` für eigene Fälle und `definition` für eine Änderung, die vor dem Speichern bewertet werden soll. Außerdem nimmt er `judge` für die Zugangsdaten, `parallel` und `timeoutSeconds`.

### Was jede Version erzielt hat

Jeder Lauf wird bei der Version aufbewahrt, die er getestet hat, mit den Prüfungen seiner Fälle und der Ausführung, die jede Antwort erzeugt hat. Listen Sie sie mit `GET /api/v1/workflows/{workflow}/evals` (`list_eval_runs`) neueste zuerst auf. Öffnen Sie einen mit `GET /api/v1/evals/{run}` (`get_eval_run`).

Die Versionsliste (`GET .../versions`) trägt die neueste Bewertung jeder Version. Der Editor zeigt sie neben der Version, solange nichts ausgewählt ist. Die Ausführungen einer Evaluation sind als `eval` markiert und bleiben so lange erhalten wie Ausführungen.

### Das Gate auf einer geschützten Instanz

`PUT /api/v1/projects/{project}/eval-gate` (`set_eval_gate`) legt eine Mindestbewertung für das Projekt fest. `requireDataset` lehnt eine Änderung an einem Workflow ohne Datensatz ab. Auf einer geschützten Instanz führt ein Git-Pull dann den Datensatz jedes Workflows aus, den er ändern würde. Er läuft gegen die Version, die der Pull speichern würde, bevor der Pull sie speichert. Eine Bewertung unter dem Gate lehnt diesen Workflow ab und meldet die Bewertung und die bestandenen Fälle. Der Workflow bleibt, wie er war. Eine Bewertung am Gate oder darüber bringt ihn live, während der Datensatz mit dem Workflow kommt. Ein Pull nimmt zuerst eine geänderte `.eval.jsonl`, sodass die mit einer Änderung gekommenen Fälle sie beurteilen. Eine geschützte Instanz bearbeitet Datensätze nicht von Hand, aus demselben Grund, aus dem sie keine Workflows bearbeitet.

Datensätze reisen in Git neben ihren Workflows, als `name--id.eval.jsonl` im selben Ordner. Ein Push schreibt sie und ein Pull übernimmt sie, mit denselben Regeln wie bei den Workflows. Eine Änderung auf einer Seite wird übernommen. Eine Änderung auf beiden Seiten wird gemeldet und in Ruhe gelassen, es sei denn, `force` sagt, welche Seite gewinnt. Ein im Repository gelöschter Datensatz wird hier mit `prune` gelöscht.

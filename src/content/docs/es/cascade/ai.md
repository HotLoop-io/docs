---
title: "Pasos de IA"
description: "Pregunte a un modelo propio o con su clave, o deje que un agente use sus otros workflows como herramientas, sin enviar nada a donde la credencial no diga."
---

:::note[Incluye lo que está por llegar]
Una parte de esta página es más nueva que HotLoop Cascade 1.9.5, así que las [notas de versión](/es/releases/) dicen qué contiene su instalación.
:::

Dos pasos consultan a un modelo de lenguaje. **AI: ask a model** (`ai.chat`) obtiene una respuesta, mientras que **AI: run an agent** (`ai.agent`) trabaja hacia un objetivo. Las herramientas de un agente son sus otros workflows y las herramientas de servidores MCP externos.

El modelo es suyo. Una credencial de tipo **AI model** dice dónde se ejecuta y cuál usar. Nada en Cascade envía un prompt a otro sitio. No hay servicio alojado, ni cuenta con nosotros, ni nada que activar. Usted ejecuta un modelo en un equipo suyo, o usa un servicio alojado con su propia clave. Cada llamada pasa por la política de salida como cualquier otra llamada saliente. Un modelo de su red de planta se permite, por nombre de host o CIDR, en `HOTLOOP_CASCADE_EGRESS_ALLOW`.

## La credencial

| Campo | <span class="sr-only">Detalles</span> |
|---|---|
| Protocolo | `openai` (el predeterminado) habla el protocolo de chat completions de OpenAI, que también sirven Ollama, vLLM, llama.cpp y LM Studio. `anthropic` habla el protocolo de mensajes de Anthropic. |
| URL del servidor | Vacía usa la propia del proveedor (`https://api.openai.com/v1`, `https://api.anthropic.com`). Para un modelo local, su dirección con la ruta de versión, como `http://ollama.plant.lan:11434/v1`. |
| Clave de API | Un secreto, sellado en la bóveda. Vacía para un modelo local. |
| Nombre del modelo | El modelo al que preguntar, como `qwen2.5:1.5b` o `gpt-4.1`. Un paso puede sustituirlo. |

## Preguntar a un modelo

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

La respuesta va bajo `ai` en el elemento, y `into` cambia dónde. Contiene `ai.text`, `ai.model`, `ai.finishReason` y `ai.usage.inputTokens` y `outputTokens`. Con `output: json` se pide al modelo un objeto JSON. Un `schema` hace que los servidores que lo aplican lo ajusten a esa forma, de modo que `ai.json` contiene el objeto analizado. Una respuesta que no es JSON detiene el paso con lo que escribió el modelo.

### Recordar una conversación

`ai.chat` y `ai.agent` aceptan `conversation`, una expresión para el id del chat o del ticket (`{{ item.json.chat }}`). Con ella, el paso carga lo que se dijo bajo esa clave antes del primer turno. Guarda la conversación después del último. Así la respuesta a un segundo mensaje conoce el primero. Sin ella nada cambia.

`memoryTurns` (20 por defecto) es cuántos turnos se conservan palabra por palabra. Más allá, el mismo modelo resume los turnos más antiguos en un resumen corto. Desde entonces el resumen va en las instrucciones. Un turno es un mensaje de una persona y todo lo que sigue, así que ninguna llamada a una herramienta se conserva sin su respuesta.

Las ejecuciones con una misma clave se turnan. Una ejecución retiene la conversación mientras trabaja y la siguiente espera. Un chat o agente en espera se suspende en la base de datos y no retiene ningún worker. Continúa a los pocos segundos de terminar la retención. Una ejecución que falla la suelta de inmediato, y una retención que se pierde caduca a los cinco minutos.

Una conversación se guarda en la base de datos, comprimida, por proyecto. Las políticas de redacción del proyecto y los secretos que abrió la ejecución se eliminan de ella antes de escribirla. `conversationKeep` dice cuánto tiempo después de su último turno se olvida. Vacío sigue el ajuste de retención de la instancia, y si no hay ninguno se conserva.

`GET /api/v1/projects/{project}/conversations` (`list_conversations`) lista las claves. Muestra sus turnos, tamaño y caducidad, y nunca lo que se dijo. `DELETE .../conversations?key=` (`delete_conversation`, con un motivo) borra una, de modo que un cliente puede pedir que se elimine el historial de una persona. Es una acción `execution.delete` y una fila `conversation.deleted` en el registro de auditoría.

### Enviar imágenes y archivos al modelo

`ai.chat` y `ai.agent` aceptan `attachments`. Nombran los adjuntos binarios del elemento que se envían con el prompt, como `[photo]`, o una expresión:

```yaml
    prompt: What does the label on this part say?
    attachments: [photo]
```

Una imagen (PNG, JPEG, GIF o WebP) va como parte de imagen. Es una URL de datos en el protocolo de OpenAI y un bloque de imagen en el de Anthropic. Un PDF va como bloque de documento en el protocolo de Anthropic. En el protocolo de OpenAI va como su texto, leído como lo lee `file.pdfText`. Un archivo de texto, JSON o XML va como texto. Cualquier otra cosa detiene el paso, y el mensaje dice qué se envía a un modelo. `maxAttachmentMB` (20 por defecto) limita los archivos de una petición. Cuando se superan, el paso se detiene antes de enviar nada.

Un mensaje conserva una referencia a cada archivo y nunca sus bytes. Eso vale en una conversación y en los turnos guardados de un agente. Los bytes se leen del almacén de blobs cuando se hace un turno. A una conversación que sobrevive al blob de un archivo se le envía una línea que dice que el archivo ya no se conserva. Un servidor puede rechazar una imagen porque el modelo no ve (un 400 que nombra imágenes o visión). Entonces el paso se detiene y lo dice, en lugar de mostrar las palabras del servidor. Esto se probó con un Ollama real y un modelo de visión pequeño. Las formas de las peticiones se probaron con servidores escritos a partir de la documentación de OpenAI y Anthropic.

### Una GPU que arranca cuando hace falta

`gpu.ensure` arranca, detiene, lee o espera un despliegue de GPU que usted alquila. Funciona con DeepInfra (credencial **DeepInfra**, un id de despliegue) y RunPod (credencial **RunPod**, un id de pod). Un modelo que está apagado cuando nadie lo necesita está encendido cuando lo necesita un workflow.

```yaml
- name: Wake the GPU
  type: gpu.ensure
  version: 1
  params: {operation: ensureWarm, deployment: fkj843kjh8, waitFor: 15m}
  credentials: {gpu: deepinfra-key, model: my-vllm}     # the model slot is the AI model credential that points at it
```

* **ensureWarm** (el predeterminado) toma un arrendamiento sobre el despliegue y mira `/models` en la dirección de la credencial del modelo. Cuando no responde, el paso arranca el despliegue. DeepInfra usa `POST /deploy/{id}/start`, y RunPod usa `POST /v2/pods/{id}/action` con `start`. Luego espera cada 15 segundos hasta que el modelo responde o pasa `waitFor` (20 minutos). La espera es una suspensión, así que un arranque en frío de cinco minutos no retiene ningún worker. Una ejecución que se rinde suelta su arrendamiento.
* **start**, **stop** y **status** hacen justo eso. `status` dice `running`, `starting`, `stopping` o `stopped`, la palabra del propio proveedor, y cuántos arrendamientos hay abiertos.
* **release** devuelve el arrendamiento de la ejecución. Un arrendamiento que nunca se libera caduca tras `leaseFor` (una hora).
* **stop** solo se aplica cuando ninguna ejecución tiene un arrendamiento sobre el despliegue. El despliegue también tiene que estar sin uso durante `idleFor` (10 minutos). En otro caso el paso tiene éxito con `stopped: false` y el motivo, de modo que un workflow nunca detiene una GPU que otro está usando. `start` y `stop` escriben cada uno una fila de auditoría (`gpu.start`, `gpu.stop`).

`docs/examples/gpu-idle-stop.yaml` es un workflow programado. Llama a stop cada diez minutos, lo cual los arrendamientos hacen seguro. Los respaldos y los presupuestos funcionan con él. Ponga un segundo modelo en `fallbacks`, y un workflow que tiene un arrendamiento cubre los minutos en que una GPU se está calentando.

### Lo que cuestan los modelos

Cada llamada a un modelo (un chat, un turno de agente, un embedding, un rerank) es una fila de `ai_usage`. La fila contiene el proyecto, el workflow, la ejecución y el paso. También contiene la credencial y el modelo que respondió, y los tokens que informó el servidor. Prometheus recibe `cascade_ai_tokens_total{project,model,direction}`. Ponga un precio en la credencial **AI model**, en dólares por millón de tokens de entrada y de salida. Entonces el uso también se muestra en dólares, y una credencial sin precio cuenta 0. Las cifras están en Insights, bajo Model use. También están en `GET /api/v1/ai-usage` (`get_ai_usage`), agrupadas por `model`, `project`, `workflow`, `credential` o `day`.

Un proyecto puede tener presupuestos. Se fijan con `PUT /api/v1/projects/{project}/ai-budgets` (`set_ai_budgets`). Se leen con `GET` (`list_ai_budgets`), que también muestra lo que ha usado el periodo y cuándo se reinicia. Cada uno es diario o mensual (UTC), en tokens o dólares, para todo el proyecto o una credencial:

* Un límite **soft** escribe una fila de auditoría `ai.budget.soft` una vez por periodo. También inicia el `alertWorkflow` del presupuesto. Es un workflow del proyecto que empieza con **When another workflow runs this one**. Recibe el presupuesto y el uso como su elemento.
* Un límite **hard** se comprueba antes de cada llamada. `hardAction: stop` hace fallar el paso con el motivo. `park` hace que un paso de chat, agente, recuperación o embedding espere en la base de datos. Continúa cuando el periodo se reinicia. Una llamada ya en curso nunca se corta, y se cuenta cuando termina.

### Cuando el modelo está caído

`ai.chat` y `ai.agent` aceptan `fallbacks`: más credenciales AI model, en orden.

```yaml
    fallbacks: [backup_gpu, hosted]
  credentials:
    model: my-model
    "fallback:backup_gpu": second-vllm
    "fallback:hosted": hosted-key
```

El primer modelo puede ser inalcanzable, tardar demasiado, responder 429 o fallar con un 5xx. Entonces se le pregunta lo mismo al siguiente. Un rechazo que otro modelo solo repetiría detiene el paso, así que un respaldo nunca oculta un error. Eso cubre un 400, un prompt que el modelo no acepta y una dirección que la política de salida cierra. `ai.model` en el elemento nombra el modelo que respondió. Un agente puede pasar a otro modelo entre turnos, porque sus mensajes guardados no pertenecen a ningún protocolo. Los embeddings no tienen respaldo, porque los vectores de dos modelos no pertenecen a una misma tabla.

## Ejecutar un agente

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

Cada herramienta es un workflow del mismo proyecto que empieza con **When another workflow runs this one**. Cuando el modelo pide una herramienta, Cascade ejecuta ese workflow con los argumentos que dio el modelo como un solo elemento. Espera a la ejecución y devuelve al modelo la última salida como resultado de la herramienta. Una herramienta que falla vuelve como un error que el modelo puede leer y al que puede reaccionar. Un nombre que el paso nunca ofreció vuelve igual. Esto se repite hasta que el modelo responde sin pedir otra herramienta. También se detiene al llegar a `maxTurns` (de 1 a 50, 10 por defecto).

Entre turnos la ejecución espera en la base de datos, no en un worker. Una herramienta que tarda una hora no cuesta nada, y un reinicio solo pierde el turno en curso. Cada elemento es su propia conversación. El resultado está en el elemento bajo `ai`: `text`, `turns`, `toolCalls` (los nombres, en orden), `model` y `usage`.

Como una herramienta es un workflow, tiene los permisos de su propio proyecto y sus propias credenciales. También aparece en la lista de ejecuciones como cualquier otra ejecución. Dé a un agente solo las herramientas que daría a una persona en ese turno.

### Una herramienta de workflow que espera a una persona

Una herramienta que envía, paga o escribe puede llevar `approve: true`:

```yaml
    tools:
      - name: send_quote
        description: Emails the quote to the customer.
        workflow: 0197b2a4-....
        approve: true
```

La llamada aparca la ejecución en la base de datos y se pregunta a una persona. La pregunta nombra la herramienta, el workflow y los argumentos exactos que dio el modelo. Un sí inicia el workflow, mientras que un no dice al modelo que una persona lo rechazó, con el comentario. Usa el `approvalIdentity`, los `approvers` y el `approvalTimeout` del paso. La página de aprobación y las filas de auditoría coinciden con las de una herramienta MCP que espera. Añade una fila `agent.tool` que dice qué se decidió y por quién. La fila nombra los argumentos y nunca muestra sus valores. Las herramientas que no necesitan aprobación se ejecutan primero en un turno. Cada llamada retenida se presenta a una persona de una en una. Un reinicio mientras espera una pregunta no pierde nada.

### Responder a una persona mientras el modelo sigue escribiendo

Una persona que espera en una burbuja de chat o una respuesta de voz no puede esperar una respuesta completa. Active **Stream** en el agente e inicie el workflow desde un disparador webhook cuya **Answer** sea `stream`. La petición sigue abierta y quien llama recibe eventos enviados por el servidor mientras avanza la ejecución.

| Evento | Qué lleva |
|---|---|
| `start` | El id de la ejecución. |
| `turn` | Empieza un turno del agente (`item`, `turn`). Descarte el texto que tenga de ese turno, porque un reinicio o un fallback lo envía otra vez. |
| `text` | Un trozo de lo que el modelo está escribiendo (`text`). |
| `tool_start`, `tool_end` | Una herramienta empieza y termina, sea otro workflow o una herramienta MCP. Lleva sus argumentos y lo que devolvió (`name`, `id`, `ok`, `result`). |
| `approval` | Una llamada espera a una persona, con la página donde responder (`url`). El flujo sigue abierto mientras la ejecución espera, hasta el tiempo límite del webhook. |
| `done` | La ejecución terminó y su resultado está en `result`, tal como lo respondería `whenDone`. |
| `error` | La ejecución falló, con el motivo. |
| `timeout` | Pasó el tiempo límite del webhook y la ejecución sigue en marcha. Termina de todos modos. |

El modelo se lee como un flujo de eventos. Eso funciona con el protocolo de OpenAI, que también envían Ollama, vLLM y llama.cpp, y con el de Anthropic. Así las primeras palabras llegan a quien llama mientras el modelo aún escribe. La ejecución se guarda tras cada turno terminado, como siempre, y no se guarda nada por palabra. Un reinicio a mitad de un turno continúa desde el último turno terminado. Una herramienta que ya había terminado no se ejecuta de nuevo. Las llamadas a herramientas siguen siendo sub-workflows, así que son duraderas, y una aprobación sigue dejando la ejecución en espera.

El paso escribe los eventos en la base de datos y el webhook los lee de ella, así que cruzan pods. En una versión dividida, los pods del webhook atienden las peticiones de quienes llaman. Los workers ejecutan los turnos, así que un chat en vivo nunca espera detrás de ejecuciones masivas en cola. Que quien llama cuelgue no cambia nada en la ejecución, que termina con su registro completo. Un proxy delante tiene que dejar pasar los eventos según llegan. La respuesta lleva `X-Accel-Buffering: no`, que nginx respeta. Los eventos de una ejecución se eliminan cuando se elimina la ejecución.

Sin el ajuste, un agente trabaja como siempre.

### Herramientas de un servidor MCP

El ajuste `mcp` del agente añade las herramientas de servidores MCP que ejecuta otra persona, junto a las herramientas de workflow:

```yaml
    mcp:
      - name: plant
        tools: [read_tag, write_setpoint]
        approve: [write_setpoint]
  credentials:
    model: my-model
    "mcp:plant": my-plant-server
```

Un servidor es una credencial del tipo **MCP server**, así que la bóveda de credenciales sella su dirección y su token. Usted elige qué herramientas suyas puede usar el agente. También elige cuáles esperan la aprobación de una persona antes de llamarse. Esas aprobaciones son las mismas que crea un paso **Ask for approval**. Usan la misma página y el mismo registro, y cada llamada es una fila del registro de auditoría. La página de MCP lo tiene todo en "Cascade as an MCP client".

## Busque en sus propios documentos

Cuatro pasos y una tabla forman una búsqueda privada sobre documentos, con el modelo y la base de datos suyos. Nada de esto envía texto a ningún lugar que las credenciales no nombren.

```
trigger -> doc.convert (Office files, scans) or file.pdfText (PDFs with text)
        -> doc.chunk -> ai.embed -> ai.index          (put a document in)
trigger -> ai.retrieve -> ai.chat / ai.agent           (ask a question)
```

**La tabla.** Cada pasaje lleva los grupos que pueden leerlo. Este es el esquema que esperan los pasos, con los nombres de columna que usan por defecto:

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

**Embed (`ai.embed`).** Envía el `input` de cada item a `/embeddings` en el servidor de la credencial del modelo. Ollama, vLLM y llama.cpp lo sirven en la misma URL base que el endpoint de chat. El paso envía lotes de `batchSize` (64 por defecto). Pone el vector en el item bajo `into` (`embedding` por defecto) como `{embedding, model, dimensions, usage}`. Anthropic no tiene endpoint de embeddings, así que el paso se detiene y lo dice. Un texto que el modelo rechaza detiene el paso con el número de su item. Una ejecución larga guarda sus vectores en la base de datos cada pocos segundos. Así, un reintento tras un fallo en el pasaje 300 empieza desde la última petición que funcionó.

**Chunk (`doc.chunk`).** Corta texto o Markdown en pasajes por `heading`, `paragraph` o `size` (con `overlap`), y nunca por dentro de una palabra. Un corte cae primero en una línea en blanco. Luego prueba el final de una frase, una línea y un espacio, en ese orden. Los puntos finales japoneses y chinos cuentan como final de frase. Una secuencia sin ninguna pausa en `maxChars` caracteres, como una URL larga, se corta en un carácter. Cada item tiene `sourceId`, `chunkIndex`, `text`, `titlePath` y `groups`. `groups` es obligatorio, porque un pasaje que ningún grupo puede leer nunca se podría encontrar.

**Convert (`doc.convert`).** Envía un adjunto a un servidor docling-serve y pone el Markdown en el item. La credencial **Document conversion server** guarda la URL del servidor, y una clave de API cuando la tiene. Sirve para Word, Excel, PowerPoint, imágenes y escaneos. Un PDF con texto puede seguir usando `file.pdfText`.

**Index (`ai.index`).** Hace upsert de los pasajes por documento y posición, en una sola transacción. También elimina los pasajes de esos documentos que la nueva versión ya no tiene. Así, leer un documento modificado reemplaza sus propios pasajes y los de nadie más. Todos los pasajes de un documento tienen que llegar en la misma ejecución. Cada ejecución escribe una fila de auditoría `ai.index` (tabla y recuentos, nunca texto).

**Retrieve (`ai.retrieve`).** Calcula el embedding de la pregunta con la credencial del modelo, o toma un vector. Encuentra los `k` pasajes más cercanos de la tabla por distancia `cosine`, `l2` o `inner`. Devuelve un item por pasaje, o un item con una lista. Cada uno lleva `text`, `score` (más alto es más cerca), `source` y `metadata`.

`groups` es obligatorio, y un paso sin él no se guarda. El paso filtra siempre por la columna de grupos de acceso de los pasajes, en cada consulta que hace. Así, una persona nunca recibe el pasaje de otro grupo, ni siquiera con la búsqueda de texto completo activada. Un valor de `groups` ausente cuando el paso se ejecuta lo detiene en lugar de buscar sin filtro. Una lista vacía no devuelve nada. Con `permission: session`, el paso fija en cambio una variable de sesión (`groupsSetting`) en la misma transacción de solo lectura. La política de seguridad por filas de la propia tabla la lee. Eso requiere un login que no sea superusuario, porque PostgreSQL no aplica políticas a los superusuarios.

`hybrid: true` también ordena por las palabras de la pregunta, con la búsqueda de texto completo de PostgreSQL (`searchConfig`, por defecto `simple`). Fusiona las dos listas por rango recíproco, así que se encuentra tanto un número de pieza como una idea parecida. Una credencial **reranker** reordena los `candidates` pasajes más cercanos y añade su propio `rerankScore`. Es una credencial de modelo de IA cuyo servidor responde a `/rerank`, como hace vLLM con un modelo cross-encoder. Cambia el orden y nada más.

Un workflow de recuperación (trigger, `ai.retrieve`, return) es una herramienta de agente como cualquier otra. Así un agente busca en sus documentos sin código nuevo.

## Pruebe un workflow antes de que un cambio entre en producción

Un workflow que responde con un modelo cambia cuando cambian su prompt, su modelo o sus herramientas. La manera de saber que sigue cumpliendo es ejecutarlo con casos de respuesta conocida. Eso hace una evaluación. Ejecuta el workflow una vez por cada caso de un conjunto de datos y puntúa cada respuesta.

### El conjunto de datos

Un conjunto de datos es JSON Lines que se guarda con el workflow, un caso por línea:

```
{"name": "small refund", "input": {"amount": 10}, "checks": [{"type": "contains", "path": "ai.text", "value": "approved"}]}
{"name": "large refund", "input": {"amount": 900}, "expected": {"route": "manager"}}
```

`input` es el item con el que se ejecuta el workflow. `expected`, cuando está, tiene que ser igual a todo el item de respuesta. `checks` contiene lo demás que la respuesta debe cumplir. Cada uno recibe un aprobado o suspenso y una puntuación de 0 a 1:

| Comprobación | Qué pregunta |
|---|---|
| `exact` | El valor en `path` es igual a `value`. |
| `contains` | El texto en `path` contiene `value`, o la lista lo contiene. |
| `regex` | El texto en `path` coincide con `pattern`. |
| `schema` | El valor en `path` se ajusta al JSON Schema de `schema`. |
| `toolCalls` | Los `toolCalls` de un agente contienen los nombres de `tools` en ese orden, con otras llamadas permitidas entre ellos. Con `"strict": true` contienen exactamente esos. Sin `path`, encuentra la lista del agente. |
| `judge` | Un modelo puntúa la respuesta en `path` de 0 a 10 según `rubric`, y la comprobación se aprueba con `min` (0 a 1, por defecto 0.7) o más. |

`path` es una ruta con puntos hacia el item de respuesta, como `ai.text` o `rows.0.name`. Vacío es el item completo. La puntuación de un caso es la media de sus comprobaciones y se aprueba cuando se aprueban todas. La puntuación de una ejecución es la media de sus casos. Un caso cuyo workflow falla cuenta como suspenso, con el motivo.

Guarde un conjunto de datos con `PUT /api/v1/workflows/{workflow}/eval-dataset` (`set_eval_dataset`). Léalo con `GET` (`get_eval_dataset`) y elimínelo con `DELETE` (`delete_eval_dataset`). Un conjunto de datos que no se puede analizar, o que tiene un caso sin nada que comprobar, se rechaza con su número de línea. Hasta 1,000 casos.

### Ejecútelo

**Evals: pruebe un flujo de trabajo** (`eval.run`) ejecuta otro flujo de trabajo del proyecto, una vez por caso. Ese flujo de trabajo empieza con **When another workflow runs this one**. Los casos se ejecutan como subflujos, `parallel` a la vez (4 por defecto, hasta 32). Esperan en la base de datos como las herramientas de un agente. Por eso una eval larga no retiene ningún trabajador, y un reinicio no pierde nada. Toma un elemento, y su respuesta lleva `score`, `passed`, `failed` y `pass` de la ejecución, además de las comprobaciones de cada caso. `pass` significa que la puntuación alcanzó `minScore` (0,8 por defecto). `failBelow` detiene el paso cuando la puntuación se queda corta. El paso toma el conjunto de datos propio del flujo de trabajo, o sus propios `cases`.

Una comprobación `judge` necesita una credencial de modelo de IA en la ranura **judge** del paso. Sus llamadas se miden y se presupuestan como cualquier otra llamada a un modelo.

`definition` ejecuta una versión que no está guardada. Los casos la ejecutan y el workflow guardado se queda como está. La ejecución se conserva como candidata de la versión en la que se convertiría. Cuando esa definición se guarda, su puntuación aparece junto a la versión guardada.

`POST /api/v1/workflows/{workflow}/evals` (`run_eval`) hace lo mismo sin un workflow que contenga el paso. Ejecuta el conjunto de datos, espera el resultado y responde con él. Acepta `dataset` para casos propios y `definition` para un cambio que puntuar antes de guardarlo. También acepta `judge` para la credencial, `parallel` y `timeoutSeconds`.

### Qué puntuó cada versión

Cada ejecución se guarda junto a la versión que probó, con las comprobaciones de sus casos y la ejecución que produjo cada respuesta. Se listan de la más reciente a la más antigua con `GET /api/v1/workflows/{workflow}/evals` (`list_eval_runs`). Se abre una con `GET /api/v1/evals/{run}` (`get_eval_run`).

La lista de versiones (`GET .../versions`) lleva la puntuación más reciente de cada versión. El editor la muestra junto a la versión mientras no haya nada seleccionado. Las ejecuciones de una evaluación se marcan como `eval` y se conservan tanto como las ejecuciones.

### La compuerta en una instancia protegida

`PUT /api/v1/projects/{project}/eval-gate` (`set_eval_gate`) fija una puntuación mínima para el proyecto. `requireDataset` rechaza un cambio a un workflow que no tiene conjunto de datos. En una instancia protegida, un Git pull ejecuta entonces el conjunto de datos de cada workflow que cambiaría. Lo ejecuta contra la versión que el pull guardaría, antes de que el pull la guarde. Una puntuación por debajo de la compuerta rechaza ese workflow e informa de la puntuación y de los casos aprobados. El workflow se queda como estaba. Una puntuación igual o superior a la compuerta lo pone en producción, mientras el conjunto de datos viaja con el workflow. Un pull toma primero un `.eval.jsonl` modificado, de modo que los casos que llegaron con un cambio lo juzgan. Una instancia protegida no edita conjuntos de datos a mano, por la misma razón por la que no edita workflows.

Los conjuntos de datos viajan en Git junto a sus workflows, como `name--id.eval.jsonl` en la misma carpeta. Un push los escribe y un pull los toma, con las mismas reglas que los workflows. Un cambio en un lado se traslada. Un cambio en los dos lados se informa y se deja tal cual, salvo que `force` diga qué lado gana. Un conjunto de datos eliminado en el repositorio se elimina aquí con `prune`.

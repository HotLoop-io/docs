---
title: "AI 步骤"
description: "向您自己运行或持有密钥的模型提问，或让智能体把您的其他工作流当作工具，凭据未指定的地方不会发送任何内容。"
---

:::note[包含即将推出的内容]
本页有一部分比 HotLoop Cascade 1.9.5 更新，所以您安装的版本里有什么，请看[发布说明](/zh-hans/releases/)。
:::

两个步骤会询问语言模型。**AI: ask a model**（`ai.chat`）得到一个回答，而 **AI: run an agent**（`ai.agent`）朝目标工作。智能体的工具是您的其他工作流和外部 MCP 服务器的工具。

模型是您的。**AI model** 类型的凭据说明它在哪里运行以及使用哪一个。Cascade 中没有任何东西会把提示发送到别处。没有托管服务，没有我们这边的账户，也没有需要开启的东西。您在自己拥有的设备上运行模型，或用自己的密钥使用托管服务。每次调用都像其他任何出站调用一样经过出站策略。您工厂网络上的模型，在 `HOTLOOP_CASCADE_EGRESS_ALLOW` 中按主机名或 CIDR 允许。

## 凭据

| 字段 | <span class="sr-only">详情</span> |
|---|---|
| 协议 | `openai`（默认）使用 OpenAI 的 chat completions 协议，Ollama、vLLM、llama.cpp 和 LM Studio 也提供该协议。`anthropic` 使用 Anthropic 的 messages 协议。 |
| 服务器 URL | 留空则使用提供方自己的地址（`https://api.openai.com/v1`、`https://api.anthropic.com`）。对于本地模型，填写带版本路径的地址，例如 `http://ollama.plant.lan:11434/v1`。 |
| API 密钥 | 一个密钥，封存在保险库中。本地模型留空。 |
| 模型名称 | 要询问的模型，例如 `qwen2.5:1.5b` 或 `gpt-4.1`。步骤可以覆盖它。 |

## 询问模型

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

回答放在条目的 `ai` 下，`into` 可更改位置。它包含 `ai.text`、`ai.model`、`ai.finishReason`，以及 `ai.usage.inputTokens` 和 `outputTokens`。使用 `output: json` 时，会要求模型给出 JSON 对象。`schema` 会让强制执行它的服务器遵循该形状，所以 `ai.json` 中是解析后的对象。不是 JSON 的回复会连同模型所写内容一起使步骤停止。

### 记住一段对话

`ai.chat` 和 `ai.agent` 接受 `conversation`，即聊天 id 或工单 id 的表达式（`{{ item.json.chat }}`）。有了它，步骤会在第一轮之前加载该键下已说过的内容，并在最后一轮之后保存对话。所以对第二条消息的回答知道第一条。没有它，什么都不会改变。

`memoryTurns`（默认 20）是逐字保留的轮数。超过之后，同一个模型会把最早的几轮折叠成简短摘要。此后摘要会放进指令中。一轮是一个人的消息及其后的一切，所以不会保留没有回答的工具调用。

同一个键上的运行会轮流进行。运行在工作时持有对话，下一个等待。等待中的聊天或智能体在数据库中挂起，不占用工作进程。持有结束后几秒内它就会继续。失败的运行会立即放手，丢失的持有在五分钟后失效。

对话按项目压缩保存在数据库中。项目的脱敏策略和运行打开过的密钥会在写入之前从中清除。`conversationKeep` 说明在最后一轮之后多久被遗忘。留空则遵循实例的保留设置，没有设置则保留。

`GET /api/v1/projects/{project}/conversations`（`list_conversations`）列出这些键。它显示它们的轮数、大小和过期时间，但从不显示说过的内容。`DELETE .../conversations?key=`（`delete_conversation`，附带理由）清除一个，所以客户可以要求删除某个人的历史。这是一个 `execution.delete` 操作，并在审计日志中留下一行 `conversation.deleted`。

### 向模型发送图像和文件

`ai.chat` 和 `ai.agent` 接受 `attachments`。它们指明随提示一起发送的条目的二进制附件，例如 `[photo]`，或一个表达式：

```yaml
    prompt: What does the label on this part say?
    attachments: [photo]
```

图像（PNG、JPEG、GIF 或 WebP）作为图像部分发送。在 OpenAI 协议中是数据 URL，在 Anthropic 协议中是图像块。PDF 在 Anthropic 协议中作为文档块发送。在 OpenAI 协议中，它作为其文本发送，读取方式与 `file.pdfText` 相同。文本、JSON 或 XML 文件作为文本发送。其他任何内容都会使步骤停止，消息会说明向模型发送的是什么。`maxAttachmentMB`（默认 20）限制一个请求中的文件大小。超过时，步骤会在发送任何内容之前停止。

消息保留对每个文件的引用，从不保留其字节。这在对话中和智能体保存的轮次中都成立。字节在创建轮次时从 blob 存储中读取。比文件的 blob 存活更久的对话会收到一行说明文件已不再保留。服务器可能因模型看不见而拒绝图像（一个提到图像或视觉的 400）。这时步骤会停止并说明这一点，而不是显示服务器的原话。这已用真实的 Ollama 和一个小型视觉模型试过。请求的形状已用根据 OpenAI 和 Anthropic 文档编写的服务器试过。

### 需要时才启动的 GPU

`gpu.ensure` 启动、停止、读取或等待您租用的 GPU 部署。它适用于 DeepInfra（凭据 **DeepInfra**，一个部署 id）和 RunPod（凭据 **RunPod**，一个 pod id）。没人需要时关闭的模型，会在工作流需要时开启。

```yaml
- name: Wake the GPU
  type: gpu.ensure
  version: 1
  params: {operation: ensureWarm, deployment: fkj843kjh8, waitFor: 15m}
  credentials: {gpu: deepinfra-key, model: my-vllm}     # the model slot is the AI model credential that points at it
```

* **ensureWarm**（默认）对部署取得租约，并在模型凭据的地址上查看 `/models`。它没有响应时，步骤会启动部署。DeepInfra 使用 `POST /deploy/{id}/start`，RunPod 使用带 `start` 的 `POST /v2/pods/{id}/action`。然后每 15 秒等待一次，直到模型响应或超过 `waitFor`（20 分钟）。等待是一次挂起，所以五分钟的冷启动不占用工作进程。放弃的运行会释放它的租约。
* **start**、**stop** 和 **status** 就是字面意思。`status` 返回 `running`、`starting`、`stopping` 或 `stopped`，即供应商自己的说法，以及打开的租约数。
* **release** 归还运行的租约。从未释放的租约会在 `leaseFor`（一小时）后失效。
* **stop** 只有在没有运行持有该部署的租约时才会执行。部署还必须闲置 `idleFor`（10 分钟）。否则步骤会成功并返回 `stopped: false` 及原因，所以工作流绝不会停掉另一个工作流正在使用的 GPU。`start` 和 `stop` 各写入一行审计记录（`gpu.start`、`gpu.stop`）。

`docs/examples/gpu-idle-stop.yaml` 是一个按计划运行的工作流。它每十分钟调用一次 stop，租约让这样做很安全。后备模型和预算与它配合使用。在 `fallbacks` 中放入第二个模型，持有租约的工作流就能覆盖 GPU 预热的那几分钟。

### 模型的成本

对模型的每次调用（聊天、智能体轮次、嵌入、重排）都是 `ai_usage` 中的一行。该行包含项目、工作流、运行和步骤。它还包含回答的凭据和模型，以及服务器报告的令牌数。Prometheus 会收到 `cascade_ai_tokens_total{project,model,direction}`。在 **AI model** 凭据上设定价格，单位是每百万输入和输出令牌多少美元。这样用量也会以美元显示，没有价格的凭据按 0 计算。数字在 Insights 的 Model use 下。它们也在 `GET /api/v1/ai-usage`（`get_ai_usage`）中，可按 `model`、`project`、`workflow`、`credential` 或 `day` 分组。

项目可以有预算。用 `PUT /api/v1/projects/{project}/ai-budgets`（`set_ai_budgets`）设置。用 `GET`（`list_ai_budgets`）读取，它还会显示该周期已用量以及何时重置。每个预算按日或按月（UTC）计，单位是令牌或美元，针对整个项目或一个凭据：

* **soft** 限额每个周期写入一次 `ai.budget.soft` 审计行。它还会启动预算的 `alertWorkflow`。这是项目中以 **When another workflow runs this one** 开头的工作流。它以预算和用量作为它的条目。
* **hard** 限额在每次调用之前检查。`hardAction: stop` 会带着原因使步骤失败。`park` 会让聊天、智能体、检索或嵌入步骤在数据库中等待。周期重置时它继续。已发出的调用绝不会被切断，结束时计入。

### 模型停机时

`ai.chat` 和 `ai.agent` 接受 `fallbacks`：更多 AI model 凭据，按顺序排列。

```yaml
    fallbacks: [backup_gpu, hosted]
  credentials:
    model: my-model
    "fallback:backup_gpu": second-vllm
    "fallback:hosted": hosted-key
```

第一个模型可能无法访问、耗时过长、回答 429 或以 5xx 失败。这时会向下一个询问同样的内容。另一个模型也只会重复的拒绝会使步骤停止，所以后备绝不会掩盖错误。这包括 400、模型不接受的提示，以及出站策略关闭的地址。条目上的 `ai.model` 指明回答的模型。智能体可以在轮次之间换到另一个模型，因为它保存的消息不属于任何协议。嵌入没有后备，因为两个模型的向量不属于同一张表。

## 运行智能体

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

每个工具都是同一项目中以 **When another workflow runs this one** 开头的工作流。当模型请求一个工具时，Cascade 以模型给出的参数作为一个条目运行该工作流。它等待运行，并把最后的输出作为工具的结果交还给模型。失败的工具会作为模型能读取并作出反应的错误返回。步骤从未提供的名称也以同样方式返回。这会重复，直到模型不再请求别的工具就给出回答。达到 `maxTurns`（1 到 50，默认 10）时它也会停止。

轮次之间，运行在数据库中等待，而不是在工作进程中。耗时一小时的工具不花任何成本，重启只会丢失进行中的那一轮。每个条目是它自己的对话。结果在条目的 `ai` 下：`text`、`turns`、`toolCalls`（名称，按顺序）、`model` 和 `usage`。

因为工具是工作流，它拥有自己项目的权限和自己的凭据。它也像其他任何运行一样出现在执行列表中。只给智能体您会在那个班次给一个人的工具。

### 等待人的工作流工具

发送、付款或写入的工具可以带 `approve: true`：

```yaml
    tools:
      - name: send_quote
        description: Emails the quote to the customer.
        workflow: 0197b2a4-....
        approve: true
```

这次调用把运行停放在数据库中，并询问一个人。问题会指明工具、工作流和模型给出的确切参数。同意会启动工作流，而拒绝会告诉模型有人拒绝了，并附带评论。它使用步骤的 `approvalIdentity`、`approvers` 和 `approvalTimeout`。审批页面和审计行与等待的 MCP 工具相同。它增加一行 `agent.tool`，说明决定了什么以及由谁决定。该行写出参数的名称，从不显示它们的值。不需要审批的工具在一轮中先运行。每个被挂起的调用一次交给一个人。问题等待期间重启不会丢失任何东西。

### 在模型仍在输出时回答一个人

等待聊天气泡或语音回复的人无法等一个完整的回答。在智能体上设置 **Stream**，并从 **Answer** 为 `stream` 的 webhook 触发器启动工作流。请求保持打开，调用方在运行过程中收到服务器发送的事件。

| 事件 | 它携带什么 |
|---|---|
| `start` | 这次运行的 id。 |
| `turn` | 智能体的一个回合开始（`item`、`turn`）。请丢弃您为该回合保存的文本，因为重启或回退会把它重新发送。 |
| `text` | 模型正在写的内容的一部分（`text`）。 |
| `tool_start`、`tool_end` | 一个工具开始并结束，无论是另一个工作流还是 MCP 工具。它带有参数和返回的内容（`name`、`id`、`ok`、`result`）。 |
| `approval` | 一次调用在等待某个人，附带用于回复的页面（`url`）。运行等待期间，流保持打开，最长到 webhook 的超时。 |
| `done` | 运行结束，结果在 `result` 中，与 `whenDone` 的回答一致。 |
| `error` | 运行失败，并附带原因。 |
| `timeout` | webhook 的超时已过，而运行仍在继续。它依然会完成。 |

模型以事件流的方式读取。这在 OpenAI 协议中可行，Ollama、vLLM 和 llama.cpp 也发送这种协议，在 Anthropic 的协议中同样可行。所以模型还在写的时候，最初的几个字就已经到达调用方。运行在每个完成的回合之后保存，一如既往，不会逐字保存。回合中途重启，会从最后一个完成的回合继续。已经完成的工具不会再次运行。工具调用仍然是子工作流，因此是持久的，审批仍会让运行停住等待。

这个步骤把事件写入数据库，webhook 从中读取，所以它们可以跨 pod 传递。在拆分发布中，webhook 的 pod 负责承接调用方的请求。工作进程运行各个回合，所以实时聊天从不必排在排队的批量运行后面。调用方挂断不会改变运行本身，它会带着完整记录结束。前面的代理必须让事件随到随过。响应带有 `X-Accel-Buffering: no`，nginx 会遵守。运行的事件随运行一起删除。

没有这项设置，智能体的工作方式与以往一样。

### MCP 服务器上的工具

智能体的 `mcp` 设置会把别人运行的 MCP 服务器的工具加进来，放在工作流工具旁边：

```yaml
    mcp:
      - name: plant
        tools: [read_tag, write_setpoint]
        approve: [write_setpoint]
  credentials:
    model: my-model
    "mcp:plant": my-plant-server
```

服务器是 **MCP server** 类型的凭据，所以凭据保险库会封存它的地址和令牌。您选择智能体可以使用它的哪些工具。您还选择其中哪些工具在被调用之前要等待某个人的审批。这些审批与 **Ask for approval** 步骤产生的审批是同一种。它们使用同一个页面和同一条记录，每次调用都是审计日志中的一行。MCP 页面的“Cascade as an MCP client”下有全部内容。

## 在您自己的文档中搜索

四个步骤和一张表就能搭出一个针对文档的私有搜索，模型和数据库都是您自己的。这里没有任何内容会把文本发送到凭据没有指明的地方。

```
trigger -> doc.convert (Office files, scans) or file.pdfText (PDFs with text)
        -> doc.chunk -> ai.embed -> ai.index          (put a document in)
trigger -> ai.retrieve -> ai.chat / ai.agent           (ask a question)
```

**表。**每个段落都带有可以读取它的组。这是这些步骤期望的布局，列名是它们的默认值：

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

**Embed（`ai.embed`）。**把每个条目的 `input` 发送到模型凭据所在服务器的 `/embeddings`。Ollama、vLLM 和 llama.cpp 在与聊天端点相同的基础 URL 上提供它。该步骤按 `batchSize`（默认 64）分批发送。它把向量放在条目的 `into` 下（默认 `embedding`），形式为 `{embedding, model, dimensions, usage}`。Anthropic 没有 embeddings 端点，所以该步骤会停止并说明。模型拒绝的文本会让该步骤停止，并带上它的条目编号。较长的运行每隔几秒就把向量存入数据库。所以第 300 个段落失败后重试，会从最后一个成功的请求开始。

**Chunk（`doc.chunk`）。**按 `heading`、`paragraph` 或 `size`（配合 `overlap`）把文本或 Markdown 切成段落，而且绝不切在单词中间。切点首先落在空行上。然后依次尝试句尾、换行和空格。日文和中文的句号算作句尾。在 `maxChars` 个字符内完全没有断点的一段，比如很长的 URL，会在某个字符处切断。每个条目都有 `sourceId`、`chunkIndex`、`text`、`titlePath` 和 `groups`。`groups` 是必填的，因为没有任何组能读取的段落永远不会被找到。

**Convert（`doc.convert`）。**把附件发送到 docling-serve 服务器，并把 Markdown 放到条目上。**Document conversion server** 凭据保存服务器的 URL，以及它有的话还有一个 API 密钥。它适用于 Word、Excel、PowerPoint、图片和扫描件。带文字的 PDF 可以继续使用 `file.pdfText`。

**Index（`ai.index`）。**按文档和位置，在一个事务中 upsert 这些段落。它还会删除这些文档中新版本不再包含的段落。所以读取一个修改过的文档，只会替换它自己的段落，不会影响别人的。一个文档的全部段落必须在同一次运行中到达。每次运行写入一行 `ai.index` 审计记录（表和数量，绝不包含文本）。

**Retrieve（`ai.retrieve`）。**用模型凭据为问题生成 embedding，或者直接使用一个向量。它在表中找出最近的 `k` 个段落，距离可选 `cosine`、`l2` 或 `inner`。它为每个段落返回一个条目，或返回一个带列表的条目。每个都带有 `text`、`score`（越高越近）、`source` 和 `metadata`。

`groups` 是必填的，缺少它的步骤无法保存。该步骤在它执行的每一次查询中，始终按段落的访问组列过滤。所以即使开启了全文搜索，也没有人会拿到其他组的段落。步骤运行时缺少 `groups` 的值，会让它停止，而不是不加过滤地搜索。空列表什么都不返回。使用 `permission: session` 时，步骤改为在同一个只读事务中设置一个会话变量（`groupsSetting`）。表自己的行级安全策略会读取它。这需要一个不是超级用户的登录，因为 PostgreSQL 不对超级用户应用策略。

`hybrid: true` 还会按问题中的词语排序，使用 PostgreSQL 全文搜索（`searchConfig` 默认为 `simple`）。它用倒数排名融合两个列表，所以零件编号和相近的意思都能找到。**reranker** 凭据会对最近的 `candidates` 个段落重新排序，并加上它自己的 `rerankScore`。它是一种 AI 模型凭据，其服务器应答 `/rerank`，就像 vLLM 对交叉编码器模型那样。它只改变顺序，不改变其他任何东西。

检索工作流（trigger、`ai.retrieve`、return）和其他任何一个工具一样，是智能体的工具。所以智能体无需任何新代码就能搜索您的文档。

## 在更改上线前测试工作流

用模型作答的工作流，会在它的提示词、模型或工具发生变化时改变。要确认它仍然胜任，办法是在答案已知的用例上运行它。评测就是做这件事。它对数据集中的每个用例运行一次工作流，并给每个答案打分。

### 数据集

数据集是与工作流一起保存的 JSON Lines，每行一个用例：

```
{"name": "small refund", "input": {"amount": 10}, "checks": [{"type": "contains", "path": "ai.text", "value": "approved"}]}
{"name": "large refund", "input": {"amount": 900}, "expected": {"route": "manager"}}
```

`input` 是运行工作流时传入的条目。`expected` 如果有，必须等于整个答案条目。`checks` 包含答案还必须满足的其他条件。每一项都得到通过或不通过，以及 0 到 1 的分数：

| 检查 | 它询问什么 |
|---|---|
| `exact` | `path` 处的值等于 `value`。 |
| `contains` | `path` 处的文本包含 `value`，或列表包含它。 |
| `regex` | `path` 处的文本匹配 `pattern`。 |
| `schema` | `path` 处的值符合 `schema` 中的 JSON Schema。 |
| `toolCalls` | 智能体的 `toolCalls` 按该顺序包含 `tools` 中的名称，其间允许出现其他调用。使用 `"strict": true` 时，则恰好只包含这些。不带 `path` 时，它会自己找到智能体的列表。 |
| `judge` | 由一个模型对 `path` 处的答案依据 `rubric` 打 0 到 10 分，分数达到 `min`（0 到 1，默认 0.7）或更高时检查通过。 |

`path` 是指向答案条目的点号路径，例如 `ai.text` 或 `rows.0.name`。为空表示整个条目。一个用例的分数是它各项检查的平均值，全部通过时才算通过。一次运行的分数是它各用例的平均值。工作流失败的用例算作未通过，并附上原因。

用 `PUT /api/v1/workflows/{workflow}/eval-dataset`（`set_eval_dataset`）保存数据集。用 `GET`（`get_eval_dataset`）读取，用 `DELETE`（`delete_eval_dataset`）删除。无法解析的数据集，或包含没有任何检查项的用例的数据集，会被拒绝并附上行号。最多 1,000 个用例。

### 运行它

**Evals: test a workflow**（`eval.run`）会对项目里的另一个工作流，按每个用例各运行一次。那个工作流以 **When another workflow runs this one** 开头。用例作为子工作流运行，每次 `parallel` 个（默认 4，最多 32）。它们像代理的工具一样在数据库里等待，所以一次很长的 eval 不会占用工作进程，重启也不会丢失任何东西。它接收一个条目，它的回答带有这次运行的 `score`、`passed`、`failed` 和 `pass`，以及每个用例的检查结果。`pass` 表示得分达到了 `minScore`（默认 0.8）。得分不足时，`failBelow` 会停止该步骤。该步骤使用工作流自己的数据集，或它自己的 `cases`。

`judge` 检查需要在步骤的 **judge** 槽位中放一个 AI 模型凭据。它的调用与其他模型调用一样计量并纳入预算。

`definition` 运行一个尚未保存的版本。用例运行它，而已保存的工作流保持不变。这次运行会作为它将成为的那个版本的候选保留下来。该定义保存后，它的分数会显示在已保存版本旁边。

`POST /api/v1/workflows/{workflow}/evals`（`run_eval`）做同样的事，不需要一个承载该步骤的工作流。它运行数据集，等待结果并用结果作答。它接受用于自带用例的 `dataset`，以及用于保存前打分的更改的 `definition`。它还接受用于凭据的 `judge`，以及 `parallel` 和 `timeoutSeconds`。

### 每个版本得了多少分

每次运行都与它测试的版本一起保存，包括各用例的检查，以及产生每个答案的执行。用 `GET /api/v1/workflows/{workflow}/evals`（`list_eval_runs`）按从新到旧列出。用 `GET /api/v1/evals/{run}`（`get_eval_run`）打开其中一个。

版本列表（`GET .../versions`）带有每个版本的最新分数。没有选中任何内容时，编辑器会把它显示在版本旁边。评测的执行会标记为 `eval`，保留时间与运行相同。

### 受保护实例上的闸门

`PUT /api/v1/projects/{project}/eval-gate`（`set_eval_gate`）为项目设置最低分数。`requireDataset` 会拒绝对没有数据集的工作流的更改。在受保护实例上，Git pull 随后会运行它将更改的每个工作流的数据集。它针对 pull 将要保存的版本运行，在 pull 保存它之前。分数低于闸门会拒绝该工作流，并报告分数和通过的用例。工作流保持原样。分数达到或高于闸门，就让它上线，同时数据集随工作流一起到来。pull 先取变更过的 `.eval.jsonl`，所以随更改一起到来的用例来评判该更改。受保护实例不手动编辑数据集，原因与它不编辑工作流相同。

数据集在 Git 中与它们的工作流放在一起，在同一文件夹中命名为 `name--id.eval.jsonl`。push 写入它们，pull 取回它们，规则与工作流相同。一侧的更改会被带过去。两侧都有更改时会报告并保持不动，除非 `force` 指明哪一侧胜出。在仓库中删除的数据集，会在这里用 `prune` 删除。

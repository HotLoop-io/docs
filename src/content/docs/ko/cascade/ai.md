---
title: "AI 스텝"
description: "직접 운영하거나 키가 있는 모델에 묻거나, 에이전트가 다른 워크플로를 도구로 쓰게 하세요. 자격 증명이 지정하지 않은 곳으로는 아무것도 보내지 않습니다."
---

:::note[출시 예정 기능도 포함합니다]
이 페이지의 일부는 HotLoop Cascade 1.9.5보다 새로운 내용이므로, 지금 설치하신 버전에 무엇이 들어 있는지는 [릴리스 노트](/ko/releases/)에서 확인하십시오.
:::

두 스텝이 언어 모델에 묻습니다. **AI: ask a model**(`ai.chat`)은 답 하나를 얻고, **AI: run an agent**(`ai.agent`)는 목표를 향해 일합니다. 에이전트의 도구는 다른 워크플로와 외부 MCP 서버의 도구입니다.

모델은 여러분의 것입니다. **AI model** 유형의 자격 증명이 모델이 어디에서 실행되는지, 어느 것을 쓰는지 알려 줍니다. Cascade의 어떤 것도 프롬프트를 다른 곳으로 보내지 않습니다. 호스팅 서비스도, 우리와의 계정도, 켜야 할 것도 없습니다. 직접 가진 장비에서 모델을 실행하거나, 자기 키로 호스팅 서비스를 씁니다. 모든 호출은 다른 모든 송신 호출처럼 송신 정책을 거칩니다. 공장 네트워크의 모델은 `HOTLOOP_CASCADE_EGRESS_ALLOW`에서 호스트 이름이나 CIDR로 허용합니다.

## 자격 증명

| 필드 | <span class="sr-only">세부 정보</span> |
|---|---|
| 프로토콜 | `openai`(기본값)는 OpenAI chat completions 프로토콜을 사용하며, Ollama, vLLM, llama.cpp, LM Studio도 이를 제공합니다. `anthropic`은 Anthropic의 messages 프로토콜을 사용합니다. |
| 서버 URL | 비워 두면 공급자 자체 주소(`https://api.openai.com/v1`, `https://api.anthropic.com`)를 씁니다. 로컬 모델에는 버전 경로가 붙은 주소, 예를 들어 `http://ollama.plant.lan:11434/v1`을 씁니다. |
| API 키 | 금고에 봉인된 시크릿입니다. 로컬 모델은 비워 둡니다. |
| 모델 이름 | 질문할 모델, 예를 들어 `qwen2.5:1.5b` 또는 `gpt-4.1`입니다. 스텝에서 바꿀 수 있습니다. |

## 모델에게 묻기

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

답은 항목의 `ai` 아래에 들어가며, `into`로 위치를 바꿉니다. `ai.text`, `ai.model`, `ai.finishReason`, `ai.usage.inputTokens`와 `outputTokens`가 들어 있습니다. `output: json`이면 모델에 JSON 객체를 요청합니다. `schema`를 주면 이를 강제하는 서버가 그 형태를 지키므로 `ai.json`에는 파싱된 객체가 들어 있습니다. JSON이 아닌 응답은 모델이 쓴 내용과 함께 스텝을 멈춥니다.

### 대화 기억하기

`ai.chat`과 `ai.agent`는 `conversation`을 받으며, 채팅 id나 티켓 id를 나타내는 표현식입니다(`{{ item.json.chat }}`). 이것이 있으면 스텝은 첫 턴 전에 그 키로 오간 내용을 불러오고, 마지막 턴 뒤에 대화를 저장합니다. 그래서 두 번째 메시지에 대한 답은 첫 메시지를 압니다. 없으면 아무것도 바뀌지 않습니다.

`memoryTurns`(기본값 20)는 그대로 유지되는 턴 수입니다. 그보다 오래된 턴은 같은 모델이 짧은 요약으로 접습니다. 그 뒤로는 요약이 지침에 들어갑니다. 턴은 사람의 메시지와 그에 이어지는 모든 것이므로, 답이 없는 도구 호출은 남지 않습니다.

같은 키의 실행은 차례로 실행됩니다. 실행은 작업하는 동안 대화를 붙잡고 있고 다음 실행은 기다립니다. 기다리는 채팅이나 에이전트는 데이터베이스에서 일시 중단되며 워커를 붙잡지 않습니다. 붙잡힘이 끝나면 몇 초 안에 다시 이어집니다. 실패한 실행은 즉시 놓으며, 잃어버린 붙잡힘은 5분 뒤 만료됩니다.

대화는 프로젝트별로 압축되어 데이터베이스에 보관됩니다. 프로젝트의 마스킹 정책과 실행이 연 시크릿은 기록되기 전에 지워집니다. `conversationKeep`은 마지막 턴 뒤 얼마나 지나면 잊는지 정합니다. 비워 두면 인스턴스의 보존 설정을 따르며, 설정이 없으면 보관됩니다.

`GET /api/v1/projects/{project}/conversations`(`list_conversations`)는 키를 나열합니다. 턴, 크기, 만료는 보여 주지만 오간 내용은 절대 보여 주지 않습니다. `DELETE .../conversations?key=`(`delete_conversation`, 사유 포함)는 하나를 지우므로, 고객이 한 사람의 기록을 삭제하게 할 수 있습니다. 이는 `execution.delete` 동작이며 감사 로그에 `conversation.deleted` 행이 남습니다.

### 모델에 이미지와 파일 보내기

`ai.chat`과 `ai.agent`는 `attachments`를 받습니다. 프롬프트와 함께 보낼 항목의 바이너리 첨부 파일을 `[photo]`처럼 지정하거나 표현식으로 지정합니다.

```yaml
    prompt: What does the label on this part say?
    attachments: [photo]
```

이미지(PNG, JPEG, GIF, WebP)는 이미지 파트로 갑니다. OpenAI 프로토콜에서는 데이터 URL이고 Anthropic에서는 이미지 블록입니다. PDF는 Anthropic 프로토콜에서 문서 블록으로 갑니다. OpenAI 프로토콜에서는 `file.pdfText`가 읽는 방식대로 읽은 텍스트로 갑니다. 텍스트, JSON, XML 파일은 텍스트로 갑니다. 그 밖의 것은 스텝을 멈추며, 메시지가 모델에 무엇이 전송되는지 알려 줍니다. `maxAttachmentMB`(기본값 20)는 한 요청의 파일 용량을 제한합니다. 초과하면 스텝은 아무것도 보내기 전에 멈춥니다.

메시지는 각 파일에 대한 참조만 보관하고 바이트는 보관하지 않습니다. 이는 대화와 에이전트의 저장된 턴 모두에 해당합니다. 바이트는 턴이 만들어질 때 blob 저장소에서 읽습니다. 파일의 blob보다 오래 남은 대화에는 파일이 더 이상 보관되지 않는다는 줄이 전송됩니다. 모델이 볼 수 없어서 서버가 이미지를 거부할 수 있습니다(이미지나 비전을 언급하는 400). 그러면 스텝은 서버의 말을 보여 주는 대신 그 사실을 알리고 멈춥니다. 이는 작은 비전 모델을 쓰는 실제 Ollama로 시험했습니다. 요청 형태는 OpenAI와 Anthropic 문서를 바탕으로 작성한 서버로 시험했습니다.

### 필요할 때 시작하는 GPU

`gpu.ensure`는 빌려 쓰는 GPU 배포를 시작, 중지, 조회하거나 기다립니다. DeepInfra(자격 증명 **DeepInfra**, 배포 id)와 RunPod(자격 증명 **RunPod**, 포드 id)에서 동작합니다. 아무도 필요하지 않을 때 꺼져 있는 모델은 워크플로가 필요할 때 켜져 있습니다.

```yaml
- name: Wake the GPU
  type: gpu.ensure
  version: 1
  params: {operation: ensureWarm, deployment: fkj843kjh8, waitFor: 15m}
  credentials: {gpu: deepinfra-key, model: my-vllm}     # the model slot is the AI model credential that points at it
```

* **ensureWarm**(기본값)은 배포에 대한 리스를 잡고 모델 자격 증명의 주소에서 `/models`를 확인합니다. 응답이 없으면 스텝이 배포를 시작합니다. DeepInfra는 `POST /deploy/{id}/start`를, RunPod는 `start`와 함께 `POST /v2/pods/{id}/action`을 사용합니다. 그런 다음 모델이 응답하거나 `waitFor`(20분)가 지날 때까지 15초마다 기다립니다. 대기는 일시 중단이므로 5분의 콜드 스타트도 워커를 붙잡지 않습니다. 포기한 실행은 리스를 놓습니다.
* **start**, **stop**, **status**는 말 그대로 동작합니다. `status`는 공급자 자체의 표현인 `running`, `starting`, `stopping`, `stopped`와 열려 있는 리스 수를 알려 줍니다.
* **release**는 실행의 리스를 돌려줍니다. 해제되지 않은 리스는 `leaseFor`(한 시간) 뒤에 만료됩니다.
* **stop**은 어떤 실행도 배포에 대한 리스를 잡고 있지 않을 때만 수행됩니다. 배포도 `idleFor`(10분) 동안 사용되지 않아야 합니다. 그렇지 않으면 스텝은 `stopped: false`와 사유와 함께 성공하므로, 워크플로가 다른 워크플로가 쓰는 GPU를 멈추는 일은 없습니다. `start`와 `stop`은 각각 감사 행을 남깁니다(`gpu.start`, `gpu.stop`).

`docs/examples/gpu-idle-stop.yaml`은 일정에 따라 실행되는 워크플로입니다. 10분마다 stop을 호출하며, 리스가 이를 안전하게 만듭니다. 폴백과 예산이 함께 동작합니다. `fallbacks`에 두 번째 모델을 넣으면, 리스를 잡은 워크플로가 GPU가 예열되는 몇 분을 메웁니다.

### 모델 비용

모델에 대한 모든 호출(채팅, 에이전트 턴, 임베딩, 리랭크)은 `ai_usage`의 한 행입니다. 행에는 프로젝트, 워크플로, 실행, 스텝이 들어 있습니다. 응답한 자격 증명과 모델, 서버가 보고한 토큰도 들어 있습니다. Prometheus는 `cascade_ai_tokens_total{project,model,direction}`을 받습니다. **AI model** 자격 증명에 입력 및 출력 토큰 100만 개당 달러로 가격을 지정하세요. 그러면 사용량이 달러로도 표시되며, 가격이 없는 자격 증명은 0으로 계산됩니다. 수치는 Insights의 Model use에 있습니다. `GET /api/v1/ai-usage`(`get_ai_usage`)에도 있으며, `model`, `project`, `workflow`, `credential`, `day`별로 묶을 수 있습니다.

프로젝트에는 예산을 둘 수 있습니다. `PUT /api/v1/projects/{project}/ai-budgets`(`set_ai_budgets`)로 설정합니다. `GET`(`list_ai_budgets`)으로 읽으며, 이때 해당 기간의 사용량과 초기화 시점도 보입니다. 각 예산은 일별 또는 월별(UTC)이고, 토큰 또는 달러 단위이며, 프로젝트 전체 또는 자격 증명 하나에 적용됩니다.

* **soft** 한도는 기간마다 한 번 `ai.budget.soft` 감사 행을 남깁니다. 예산의 `alertWorkflow`도 시작합니다. 이는 **When another workflow runs this one**으로 시작하는 프로젝트의 워크플로입니다. 예산과 사용량을 항목으로 받습니다.
* **hard** 한도는 모든 호출 전에 확인합니다. `hardAction: stop`은 사유와 함께 스텝을 실패시킵니다. `park`는 채팅, 에이전트, 검색 또는 임베딩 스텝이 데이터베이스에서 기다리게 합니다. 기간이 초기화되면 이어집니다. 이미 나간 호출은 끊기지 않으며 끝날 때 계산됩니다.

### 모델이 중단되었을 때

`ai.chat`과 `ai.agent`는 `fallbacks`를 받습니다. 순서대로 나열한 추가 AI model 자격 증명입니다.

```yaml
    fallbacks: [backup_gpu, hosted]
  credentials:
    model: my-model
    "fallback:backup_gpu": second-vllm
    "fallback:hosted": hosted-key
```

첫 번째 모델에 닿을 수 없거나 너무 오래 걸리거나 429로 답하거나 5xx로 실패할 수 있습니다. 그러면 다음 모델에 같은 질문을 합니다. 다른 모델도 그대로 반복할 거절은 스텝을 멈추므로, 폴백이 실수를 숨기는 일은 없습니다. 400, 모델이 받지 않는 프롬프트, 송신 정책이 막은 주소가 여기에 해당합니다. 항목의 `ai.model`은 응답한 모델의 이름입니다. 에이전트는 저장된 메시지가 어떤 프로토콜에도 속하지 않으므로 턴 사이에 다른 모델로 옮길 수 있습니다. 임베딩에는 폴백이 없습니다. 두 모델의 벡터는 한 테이블에 속하지 않기 때문입니다.

## 에이전트 실행하기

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

각 도구는 같은 프로젝트에서 **When another workflow runs this one**으로 시작하는 워크플로입니다. 모델이 도구를 요청하면 Cascade는 모델이 준 인수를 항목 하나로 하여 그 워크플로를 실행합니다. 실행을 기다린 다음 마지막 출력을 도구의 결과로 모델에 돌려줍니다. 실패한 도구는 모델이 읽고 대응할 수 있는 오류로 돌아갑니다. 스텝이 제공한 적 없는 이름도 같은 방식으로 돌아갑니다. 모델이 다른 도구를 요청하지 않고 답할 때까지 이것이 반복됩니다. `maxTurns`(1에서 50, 기본값 10)에 도달해도 멈춥니다.

턴 사이에 실행은 워커가 아니라 데이터베이스에서 기다립니다. 한 시간이 걸리는 도구도 비용이 들지 않으며, 재시작으로 잃는 것은 진행 중인 턴뿐입니다. 각 항목은 자신만의 대화입니다. 결과는 항목의 `ai` 아래에 있습니다. `text`, `turns`, `toolCalls`(이름, 순서대로), `model`, `usage`입니다.

도구는 워크플로이므로 자기 프로젝트의 권한과 자기 자격 증명을 가집니다. 다른 실행과 마찬가지로 실행 목록에도 나타납니다. 그 근무 시간에 사람에게 줄 도구만 에이전트에게 주세요.

### 사람을 기다리는 워크플로 도구

보내고, 결제하고, 쓰는 도구에는 `approve: true`를 붙일 수 있습니다.

```yaml
    tools:
      - name: send_quote
        description: Emails the quote to the customer.
        workflow: 0197b2a4-....
        approve: true
```

호출은 실행을 데이터베이스에 보류하고 사람에게 묻습니다. 질문에는 도구, 워크플로, 모델이 준 정확한 인수가 들어 있습니다. 승인하면 워크플로가 시작되고, 거부하면 사람이 거부했다는 사실이 댓글과 함께 모델에 전달됩니다. 스텝의 `approvalIdentity`, `approvers`, `approvalTimeout`을 사용합니다. 승인 페이지와 감사 행은 대기하는 MCP 도구의 것과 같습니다. 무엇이 결정되었고 누가 결정했는지 알려 주는 `agent.tool` 행을 추가합니다. 행에는 인수의 이름만 있고 값은 절대 표시되지 않습니다. 승인이 필요 없는 도구는 턴에서 먼저 실행됩니다. 보류된 호출은 한 번에 한 건씩 사람에게 올라갑니다. 질문이 기다리는 동안 재시작해도 잃는 것은 없습니다.

### 모델이 아직 쓰는 동안 사람에게 답하기

채팅 말풍선이나 음성 응답 앞에서 기다리는 사람은 전체 답을 기다릴 수 없습니다. 에이전트에서 **Stream**을 설정하고, **Answer**가 `stream`인 웹훅 트리거에서 워크플로를 시작하세요. 요청은 열린 채로 유지되고, 호출자는 실행이 진행되는 동안 서버 전송 이벤트를 받습니다.

| 이벤트 | 담고 있는 것 |
|---|---|
| `start` | 실행의 id. |
| `turn` | 에이전트의 턴이 시작됩니다(`item`, `turn`). 재시작이나 폴백이 같은 텍스트를 다시 보내므로, 그 턴 동안 들고 있던 텍스트는 버리십시오. |
| `text` | 모델이 쓰고 있는 내용의 일부(`text`). |
| `tool_start`, `tool_end` | 도구가 시작되고 끝납니다. 다른 워크플로든 MCP 도구든 마찬가지입니다. 인수와 돌아온 결과를 담고 있습니다(`name`, `id`, `ok`, `result`). |
| `approval` | 호출이 사람을 기다리고 있으며, 응답할 페이지(`url`)가 함께 옵니다. 실행이 기다리는 동안 스트림은 열려 있으며, 웹훅의 타임아웃까지입니다. |
| `done` | 실행이 끝났고 결과는 `result`에 있으며, `whenDone`이 응답했을 내용과 같습니다. |
| `error` | 실행이 실패했으며 이유가 함께 옵니다. |
| `timeout` | 웹훅의 타임아웃이 지났지만 실행은 계속 진행 중입니다. 그래도 끝까지 완료됩니다. |

모델은 이벤트 스트림으로 읽습니다. 이것은 Ollama, vLLM, llama.cpp도 보내는 OpenAI 프로토콜에서 동작하고, Anthropic의 프로토콜에서도 동작합니다. 그래서 모델이 아직 쓰는 동안 첫 단어들이 호출한 쪽에 도착합니다. 실행은 늘 그렇듯 턴이 끝날 때마다 저장되며, 단어마다 저장하지는 않습니다. 턴 도중의 재시작은 마지막으로 끝난 턴부터 이어집니다. 이미 끝난 도구는 다시 실행되지 않습니다. 도구 호출은 여전히 하위 워크플로이므로 내구성이 있고, 승인은 여전히 실행을 보류시킵니다.

스텝은 이벤트를 데이터베이스에 쓰고 웹훅이 거기서 읽으므로 이벤트는 파드를 넘나듭니다. 분리된 릴리스에서는 웹훅 파드가 호출한 쪽의 요청을 붙잡고 있습니다. 워커가 턴을 실행하므로, 실시간 채팅은 대기 중인 대량 실행 뒤에서 기다리는 일이 없습니다. 호출한 쪽이 연결을 끊어도 실행에는 변화가 없으며, 기록을 온전히 남긴 채 끝납니다. 앞단의 프록시는 이벤트가 오는 대로 통과시켜야 합니다. 응답에는 nginx가 따르는 `X-Accel-Buffering: no`가 붙습니다. 실행의 이벤트는 실행이 삭제될 때 함께 삭제됩니다.

이 설정이 없으면 에이전트는 늘 하던 대로 동작합니다.

### MCP 서버의 도구

에이전트의 `mcp` 설정은 다른 사람이 운영하는 MCP 서버의 도구를 워크플로 도구 옆에 추가합니다.

```yaml
    mcp:
      - name: plant
        tools: [read_tag, write_setpoint]
        approve: [write_setpoint]
  credentials:
    model: my-model
    "mcp:plant": my-plant-server
```

서버는 **MCP server** 유형의 자격 증명이므로, 자격 증명 보관소가 그 주소와 토큰을 봉인합니다. 에이전트가 쓸 수 있는 서버의 도구는 사용자가 고릅니다. 또 그중 어떤 것이 호출되기 전에 사람의 승인을 기다릴지도 고릅니다. 이 승인은 **Ask for approval** 스텝이 만드는 것과 같습니다. 같은 페이지와 같은 기록을 쓰며, 모든 호출은 감사 로그의 한 행이 됩니다. MCP 페이지의 "Cascade as an MCP client"에 모든 내용이 있습니다.

## 내 문서에서 검색하기

네 개의 스텝과 표 하나로 문서에 대한 비공개 검색이 만들어지며, 모델과 데이터베이스는 모두 사용자의 것입니다. 여기서는 어떤 텍스트도 자격 증명이 지정하지 않은 곳으로 나가지 않습니다.

```
trigger -> doc.convert (Office files, scans) or file.pdfText (PDFs with text)
        -> doc.chunk -> ai.embed -> ai.index          (put a document in)
trigger -> ai.retrieve -> ai.chat / ai.agent           (ask a question)
```

**표.** 모든 구절에는 그것을 읽을 수 있는 그룹이 붙습니다. 스텝이 기대하는 레이아웃이며, 기본값으로 쓰는 열 이름은 다음과 같습니다.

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

**Embed (`ai.embed`).** 각 아이템의 `input`을 모델 자격 증명 서버의 `/embeddings`로 보냅니다. Ollama, vLLM, llama.cpp는 채팅 엔드포인트와 같은 기본 URL에서 이를 제공합니다. 스텝은 `batchSize`(기본값 64) 단위의 배치로 보냅니다. 벡터는 아이템의 `into`(기본값 `embedding`) 아래에 `{embedding, model, dimensions, usage}`로 넣습니다. Anthropic에는 임베딩 엔드포인트가 없으므로 스텝이 멈추고 그 사실을 알립니다. 모델이 거부한 텍스트는 해당 아이템 번호와 함께 스텝을 멈춥니다. 긴 실행은 몇 초마다 벡터를 데이터베이스에 저장해 둡니다. 그래서 300번째 구절에서 실패한 뒤의 재시도는 마지막으로 성공한 요청부터 시작합니다.

**Chunk (`doc.chunk`).** 텍스트나 Markdown을 `heading`, `paragraph`, `size`(`overlap` 포함) 기준으로 구절로 자르며, 단어 안에서는 절대 자르지 않습니다. 자르는 위치는 먼저 빈 줄에 떨어집니다. 그다음 문장의 끝, 줄, 공백을 이 순서로 시도합니다. 일본어와 중국어의 마침표는 문장의 끝으로 셉니다. 긴 URL처럼 `maxChars`자 안에 끊을 곳이 전혀 없는 구간은 글자 단위로 잘립니다. 각 아이템에는 `sourceId`, `chunkIndex`, `text`, `titlePath`, `groups`가 있습니다. `groups`는 필수입니다. 어떤 그룹도 읽을 수 없는 구절은 결코 검색될 수 없기 때문입니다.

**Convert (`doc.convert`).** 첨부 파일을 docling-serve 서버로 보내고 Markdown을 아이템에 넣습니다. **Document conversion server** 자격 증명에는 서버의 URL과, 있다면 API 키가 들어 있습니다. Word, Excel, PowerPoint, 이미지, 스캔본용입니다. 텍스트가 있는 PDF는 계속 `file.pdfText`를 쓸 수 있습니다.

**Index (`ai.index`).** 구절을 문서와 위치 기준으로 한 트랜잭션에서 upsert합니다. 새 버전에 더 이상 없는 그 문서의 구절은 삭제하기도 합니다. 그래서 변경된 문서를 읽으면 그 문서 자신의 구절만 교체되고 다른 문서의 구절은 건드리지 않습니다. 한 문서의 모든 구절은 같은 실행에서 도착해야 합니다. 각 실행은 `ai.index` 감사 행을 하나 씁니다(표와 개수이며 텍스트는 절대 아닙니다).

**Retrieve (`ai.retrieve`).** 모델 자격 증명으로 질문을 임베딩하거나 벡터를 받습니다. 표에서 가장 가까운 `k`개의 구절을 `cosine`, `l2`, `inner` 거리로 찾습니다. 구절마다 아이템 하나를, 또는 목록을 담은 아이템 하나를 반환합니다. 각각에는 `text`, `score`(높을수록 가깝습니다), `source`, `metadata`가 있습니다.

`groups`는 필수이며, 없는 스텝은 저장되지 않습니다. 스텝은 수행하는 모든 쿼리에서 항상 구절의 접근 그룹 열로 필터링합니다. 그래서 전문 검색을 켜도 누구도 다른 그룹의 구절을 받지 못합니다. 스텝이 실행될 때 `groups` 값이 없으면 필터 없이 검색하는 대신 스텝이 멈춥니다. 빈 목록은 아무것도 반환하지 않습니다. `permission: session`에서는 스텝이 대신 같은 읽기 전용 트랜잭션 안에서 세션 변수(`groupsSetting`)를 설정합니다. 표 자체의 행 수준 보안 정책이 그것을 읽습니다. 이를 위해서는 슈퍼유저가 아닌 로그인이 필요하며, PostgreSQL은 슈퍼유저에게 정책을 적용하지 않기 때문입니다.

`hybrid: true`는 질문의 단어로도 순위를 매기며, PostgreSQL 전문 검색을 사용합니다(`searchConfig` 기본값 `simple`). 두 목록을 상호 순위로 병합하므로 부품 번호도 찾고 비슷한 개념도 찾습니다. **reranker** 자격 증명은 가장 가까운 `candidates`개의 구절을 다시 정렬하고 자체 `rerankScore`를 더합니다. 이것은 서버가 `/rerank`에 응답하는 AI 모델 자격 증명이며, vLLM이 cross-encoder 모델에 대해 하는 것과 같습니다. 순서만 바꾸고 다른 것은 바꾸지 않습니다.

검색 워크플로(trigger, `ai.retrieve`, return)는 다른 것과 다를 바 없는 에이전트 도구입니다. 그래서 에이전트는 새 코드 없이 문서를 검색합니다.

## 변경이 라이브되기 전에 워크플로 테스트하기

모델로 답하는 워크플로는 프롬프트, 모델, 도구가 바뀌면 달라집니다. 여전히 제 역할을 하는지 알려면, 답이 알려진 케이스로 실행해 보면 됩니다. 평가(eval)가 그 일을 합니다. 데이터셋의 케이스마다 워크플로를 한 번씩 실행하고 각 답에 점수를 매깁니다.

### 데이터셋

데이터셋은 워크플로와 함께 보관되는 JSON Lines이며, 한 줄에 케이스 하나입니다.

```
{"name": "small refund", "input": {"amount": 10}, "checks": [{"type": "contains", "path": "ai.text", "value": "approved"}]}
{"name": "large refund", "input": {"amount": 900}, "expected": {"route": "manager"}}
```

`input`은 워크플로를 실행할 때 쓰는 아이템입니다. `expected`가 있으면 응답 아이템 전체와 같아야 합니다. `checks`에는 응답이 그 밖에 충족해야 할 조건이 들어 있습니다. 각 항목은 통과 또는 실패와 0에서 1 사이의 점수를 받습니다.

| 검사 | 묻는 내용 |
|---|---|
| `exact` | `path`의 값이 `value`와 같습니다. |
| `contains` | `path`의 텍스트에 `value`가 들어 있거나 목록에 그것이 들어 있습니다. |
| `regex` | `path`의 텍스트가 `pattern`과 일치합니다. |
| `schema` | `path`의 값이 `schema`의 JSON Schema에 맞습니다. |
| `toolCalls` | 에이전트의 `toolCalls`에 `tools`의 이름이 그 순서대로 들어 있으며, 그 사이에 다른 호출이 있어도 됩니다. `"strict": true`이면 정확히 그것들만 들어 있습니다. `path`가 없으면 에이전트의 목록을 스스로 찾습니다. |
| `judge` | 모델이 `path`의 응답을 `rubric`에 따라 0에서 10으로 채점하며, 검사는 `min`(0에서 1, 기본값 0.7) 이상이면 통과합니다. |

`path`는 응답 아이템 안으로 들어가는 점 표기 경로이며, `ai.text`나 `rows.0.name` 같은 것입니다. 비어 있으면 아이템 전체입니다. 케이스의 점수는 그 검사들의 평균이고, 모두 통과해야 통과합니다. 실행의 점수는 케이스들의 평균입니다. 워크플로가 실패한 케이스는 이유와 함께 실패로 계산됩니다.

데이터셋은 `PUT /api/v1/workflows/{workflow}/eval-dataset`(`set_eval_dataset`)로 보관합니다. `GET`(`get_eval_dataset`)으로 읽고 `DELETE`(`delete_eval_dataset`)로 삭제합니다. 파싱되지 않거나 검사할 것이 없는 케이스가 있는 데이터셋은 줄 번호와 함께 거부됩니다. 최대 1,000개 케이스입니다.

### 실행하기

**Evals: test a workflow**(`eval.run`)는 프로젝트의 다른 워크플로를 케이스마다 한 번씩 실행합니다. 그 워크플로는 **When another workflow runs this one**으로 시작합니다. 케이스는 하위 워크플로로 실행되며 `parallel`개씩 동시에 실행됩니다(기본값 4, 최대 32). 케이스는 에이전트의 도구처럼 데이터베이스에서 기다립니다. 그래서 긴 평가도 워커를 붙잡지 않고, 재시작으로 잃는 것도 없습니다. 항목 하나를 받습니다. 응답에는 실행의 점수인 `score`, `passed`, `failed`, `pass`와 각 케이스의 검사 결과가 들어 있습니다. `pass`는 점수가 `minScore`(기본값 0.8)에 도달했다는 뜻입니다. `failBelow`는 점수가 모자랄 때 스텝을 멈춥니다. 스텝은 워크플로 자체의 데이터셋을 쓰거나 자체 `cases`를 씁니다.

`judge` 검사에는 스텝의 **judge** 슬롯에 AI 모델 자격 증명이 필요합니다. 그 호출은 다른 모델 호출과 똑같이 측정되고 예산에 반영됩니다.

`definition`은 저장되지 않은 버전을 실행합니다. 케이스가 그것을 실행하고, 저장된 워크플로는 그대로 남습니다. 이 실행은 그 정의가 될 버전의 후보로 보관됩니다. 그 정의가 저장되면 점수가 저장된 버전 옆에 표시됩니다.

`POST /api/v1/workflows/{workflow}/evals`(`run_eval`)는 스텝을 담은 워크플로 없이 같은 일을 합니다. 데이터셋을 실행하고, 결과를 기다려서 그 결과로 응답합니다. 자체 케이스용 `dataset`과 저장 전에 점수를 매길 변경용 `definition`을 받습니다. 자격 증명용 `judge`, 그리고 `parallel`과 `timeoutSeconds`도 받습니다.

### 각 버전의 점수

모든 실행은 테스트한 버전에 묶여 보관되며, 케이스의 검사와 각 응답을 만든 실행도 함께 남습니다. `GET /api/v1/workflows/{workflow}/evals`(`list_eval_runs`)로 최신순 목록을 봅니다. `GET /api/v1/evals/{run}`(`get_eval_run`)으로 하나를 엽니다.

버전 목록(`GET .../versions`)에는 각 버전의 최신 점수가 들어 있습니다. 아무것도 선택하지 않았을 때 편집기가 그것을 버전 옆에 표시합니다. 평가의 실행에는 `eval` 표시가 붙으며 실행이 보관되는 동안 함께 보관됩니다.

### 보호된 인스턴스의 게이트

`PUT /api/v1/projects/{project}/eval-gate`(`set_eval_gate`)는 프로젝트의 최저 점수를 정합니다. `requireDataset`은 데이터셋이 없는 워크플로에 대한 변경을 거부합니다. 보호된 인스턴스에서는 Git pull이 변경하게 될 모든 워크플로의 데이터셋을 실행합니다. pull이 저장하려는 버전에 대해, pull이 저장하기 전에 실행합니다. 게이트보다 낮은 점수는 그 워크플로를 거부하고 점수와 통과한 케이스를 보고합니다. 워크플로는 원래대로 남습니다. 게이트 이상의 점수는 그것을 라이브로 올리며, 데이터셋은 워크플로와 함께 옵니다. pull은 변경된 `.eval.jsonl`을 먼저 가져오므로, 변경과 함께 온 케이스가 그 변경을 판단합니다. 보호된 인스턴스는 워크플로를 편집하지 않는 것과 같은 이유로 데이터셋을 직접 편집하지 않습니다.

데이터셋은 같은 폴더의 `name--id.eval.jsonl`로 워크플로 옆에서 Git을 통해 이동합니다. push가 그것을 쓰고 pull이 그것을 가져오며, 워크플로와 같은 규칙을 따릅니다. 한쪽의 변경은 그대로 옮겨집니다. 양쪽의 변경은 보고되고, `force`가 어느 쪽이 이기는지 지정하지 않는 한 그대로 둡니다. 저장소에서 삭제된 데이터셋은 `prune`으로 여기서도 삭제됩니다.

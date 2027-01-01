---
title: "AI ステップ"
description: "自分で動かす、またはキーを持つモデルに質問したり、他のワークフローをツールとしてエージェントに使わせたりできます。認証情報が指定しない場所には何も送りません。"
---

:::note[これから出る機能も含みます]
このページの一部は HotLoop Cascade 1.9.5 より新しい内容なので、お使いの環境に何が入っているかは[リリースノート](/ja/releases/)で確認できます。
:::

2 つのステップが言語モデルに質問します。**AI: ask a model**(`ai.chat`)は 1 つの答えを得て、**AI: run an agent**(`ai.agent`)は目標に向かって作業します。エージェントのツールは、ほかのワークフローと外部 MCP サーバーのツールです。

モデルはあなたのものです。**AI model** タイプの認証情報が、どこで動くか、どれを使うかを示します。Cascade の何も、プロンプトをほかの場所に送りません。ホスト型サービスも、私たちとのアカウントも、オンにするものもありません。自分が所有するマシンでモデルを動かすか、自分のキーでホスト型サービスを使います。すべての呼び出しは、ほかの送信呼び出しと同じく送信ポリシーを通ります。工場ネットワーク上のモデルは、`HOTLOOP_CASCADE_EGRESS_ALLOW` でホスト名または CIDR により許可します。

## 認証情報

| フィールド | <span class="sr-only">詳細</span> |
|---|---|
| プロトコル | `openai`(既定)は OpenAI の chat completions プロトコルを使い、Ollama、vLLM、llama.cpp、LM Studio も同じものを提供します。`anthropic` は Anthropic の messages プロトコルを使います。 |
| サーバー URL | 空にするとプロバイダー自身のもの(`https://api.openai.com/v1`、`https://api.anthropic.com`)を使います。ローカルモデルでは、バージョンのパスを含むアドレス、たとえば `http://ollama.plant.lan:11434/v1` にします。 |
| API キー | 金庫に封印されたシークレットです。ローカルモデルでは空にします。 |
| モデル名 | 質問するモデル、たとえば `qwen2.5:1.5b` や `gpt-4.1` です。ステップで上書きできます。 |

## モデルに尋ねる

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

答えは項目の `ai` の下に入り、`into` で場所を変えられます。`ai.text`、`ai.model`、`ai.finishReason`、`ai.usage.inputTokens` と `outputTokens` が入っています。`output: json` では、モデルに JSON オブジェクトを求めます。`schema` を指定すると、それを強制するサーバーはその形を守るので、`ai.json` には解析済みのオブジェクトが入ります。JSON でない応答は、モデルが書いた内容とともにステップを停止します。

### 会話を記憶する

`ai.chat` と `ai.agent` は `conversation` を受け取ります。チャット ID またはチケット ID の式です(`{{ item.json.chat }}`)。これがあると、ステップは最初のターンの前にそのキーで交わされた内容を読み込み、最後のターンのあとに会話を保存します。そのため、2 通目のメッセージへの答えは 1 通目を知っています。なければ何も変わりません。

`memoryTurns`(既定 20)は、そのまま保持されるターン数です。それを超えると、同じモデルが古いターンを短い要約にまとめます。以降、要約は指示の中に入ります。ターンは人のメッセージとそれに続くすべてなので、答えのないツール呼び出しは残りません。

同じキーの実行は順番に行われます。実行は作業中に会話を保持し、次の実行は待ちます。待機中のチャットやエージェントはデータベースで一時停止し、ワーカーを占有しません。保持が終わってから数秒以内に再開します。失敗した実行はすぐに手放し、失われた保持は 5 分後に失効します。

会話は、プロジェクトごとに圧縮してデータベースに保存されます。プロジェクトのマスキングポリシーと、実行が開いたシークレットは、書き込み前に取り除かれます。`conversationKeep` は、最後のターンからどれだけ経つと忘れるかを決めます。空ならインスタンスの保持設定に従い、設定がなければ保持されます。

`GET /api/v1/projects/{project}/conversations`(`list_conversations`)は、キーを一覧します。ターン、サイズ、有効期限は表示しますが、話された内容は決して表示しません。`DELETE .../conversations?key=`(`delete_conversation`、理由付き)は 1 件を消去するので、顧客は個人の履歴を削除できます。これは `execution.delete` のアクションで、監査ログに `conversation.deleted` の行が残ります。

### モデルに画像とファイルを送る

`ai.chat` と `ai.agent` は `attachments` を受け取ります。プロンプトと一緒に送る項目のバイナリ添付を `[photo]` のように指定するか、式で指定します。

```yaml
    prompt: What does the label on this part say?
    attachments: [photo]
```

画像(PNG、JPEG、GIF、WebP)は画像パートとして送られます。OpenAI プロトコルではデータ URL、Anthropic では画像ブロックです。PDF は Anthropic プロトコルではドキュメントブロックとして送られます。OpenAI プロトコルでは、`file.pdfText` が読むのと同じ方法で読んだテキストとして送られます。テキスト、JSON、XML のファイルはテキストとして送られます。それ以外はステップを停止し、メッセージがモデルに何が送られるかを示します。`maxAttachmentMB`(既定 20)は、1 回のリクエストのファイルの合計に上限を設けます。超えた場合、ステップは何かを送る前に停止します。

メッセージは各ファイルへの参照だけを保持し、バイトは決して保持しません。これは会話でも、エージェントの保存されたターンでも同じです。バイトは、ターンが作られるときに blob ストアから読み込まれます。ファイルの blob より長く残った会話には、ファイルがもう保持されていないという行が送られます。モデルが見られないために、サーバーが画像を拒否することがあります(画像またはビジョンに言及する 400)。その場合、ステップはサーバーの言葉を表示する代わりに、そのことを伝えて停止します。これは、小さなビジョンモデルを使う本物の Ollama で試されています。リクエストの形は、OpenAI と Anthropic のドキュメントから書いたサーバーで試されています。

### 必要なときに起動する GPU

`gpu.ensure` は、借りている GPU デプロイを起動、停止、参照、または待機します。DeepInfra(認証情報 **DeepInfra**、デプロイ ID)と RunPod(認証情報 **RunPod**、ポッド ID)で動作します。誰も必要としないときはオフのモデルが、ワークフローが必要とするときにはオンになります。

```yaml
- name: Wake the GPU
  type: gpu.ensure
  version: 1
  params: {operation: ensureWarm, deployment: fkj843kjh8, waitFor: 15m}
  credentials: {gpu: deepinfra-key, model: my-vllm}     # the model slot is the AI model credential that points at it
```

* **ensureWarm**(既定)は、デプロイのリースを取り、モデルの認証情報のアドレスで `/models` を確認します。応答がなければ、ステップがデプロイを起動します。DeepInfra は `POST /deploy/{id}/start` を使い、RunPod は `start` 付きの `POST /v2/pods/{id}/action` を使います。その後、モデルが応答するか `waitFor`(20 分)が過ぎるまで 15 秒ごとに待ちます。待機は一時停止なので、5 分のコールドスタートでもワーカーを占有しません。あきらめた実行はリースを手放します。
* **start**、**stop**、**status** は、その名のとおりに動作します。`status` は、ベンダー自身の表現である `running`、`starting`、`stopping`、`stopped` と、開いているリースの数を返します。
* **release** は、実行のリースを返します。解放されないリースは `leaseFor`(1 時間)後に失効します。
* **stop** は、デプロイのリースを保持する実行がないときだけ通ります。デプロイも `idleFor`(10 分)のあいだ未使用である必要があります。そうでない場合、ステップは `stopped: false` と理由とともに成功するので、ワークフローがほかのワークフローの使う GPU を止めることはありません。`start` と `stop` は、それぞれ監査行を書きます(`gpu.start`、`gpu.stop`)。

`docs/examples/gpu-idle-stop.yaml` は、スケジュールで動くワークフローです。10 分ごとに stop を呼び出し、リースがそれを安全にします。フォールバックと予算も一緒に動作します。`fallbacks` に 2 つ目のモデルを入れると、リースを保持するワークフローが GPU の暖機中の数分を補います。

### モデルのコスト

モデルへのすべての呼び出し(チャット、エージェントのターン、埋め込み、リランク)は、`ai_usage` の 1 行です。行には、プロジェクト、ワークフロー、実行、ステップが入っています。応答した認証情報とモデル、サーバーが報告したトークンも入っています。Prometheus は `cascade_ai_tokens_total{project,model,direction}` を受け取ります。**AI model** 認証情報に、入力と出力の 100 万トークンあたりのドル価格を設定してください。すると使用量がドルでも表示され、価格のない認証情報は 0 として数えられます。数値は Insights の Model use にあります。`GET /api/v1/ai-usage`(`get_ai_usage`)にもあり、`model`、`project`、`workflow`、`credential`、`day` ごとにまとめられます。

プロジェクトには予算を設定できます。`PUT /api/v1/projects/{project}/ai-budgets`(`set_ai_budgets`)で設定します。`GET`(`list_ai_budgets`)で読み取ると、その期間の使用量とリセットの時点も表示されます。各予算は日次または月次(UTC)で、トークンまたはドル単位、プロジェクト全体または 1 つの認証情報が対象です。

* **soft** 制限は、期間ごとに一度 `ai.budget.soft` の監査行を書きます。予算の `alertWorkflow` も開始します。これは **When another workflow runs this one** で始まるプロジェクトのワークフローです。予算と使用量を項目として受け取ります。
* **hard** 制限は、すべての呼び出しの前に確認されます。`hardAction: stop` は、理由とともにステップを失敗させます。`park` は、チャット、エージェント、検索、埋め込みのステップをデータベースで待たせます。期間がリセットされると再開します。すでに出ている呼び出しは切断されず、終了時に計上されます。

### モデルが停止しているとき

`ai.chat` と `ai.agent` は `fallbacks` を受け取ります。順番に並べた追加の AI model 認証情報です。

```yaml
    fallbacks: [backup_gpu, hosted]
  credentials:
    model: my-model
    "fallback:backup_gpu": second-vllm
    "fallback:hosted": hosted-key
```

最初のモデルに到達できない、時間がかかりすぎる、429 を返す、5xx で失敗する場合があります。その場合、次のモデルに同じことを尋ねます。ほかのモデルでも繰り返すだけの拒否はステップを停止するので、フォールバックが間違いを隠すことはありません。400、モデルが受け付けないプロンプト、送信ポリシーが閉じているアドレスがこれに当たります。項目の `ai.model` は、応答したモデルを示します。エージェントは、保存されたメッセージがどのプロトコルにも属さないため、ターンの間に別のモデルへ移れます。埋め込みにはフォールバックがありません。2 つのモデルのベクトルは 1 つのテーブルに属さないからです。

## エージェントを実行する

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

各ツールは、同じプロジェクトで **When another workflow runs this one** から始まるワークフローです。モデルがツールを求めると、Cascade はモデルが渡した引数を 1 つの項目として、そのワークフローを実行します。実行を待ち、最後の出力をツールの結果としてモデルに返します。失敗したツールは、モデルが読んで対応できるエラーとして返ります。ステップが提示したことのない名前も、同じように返ります。モデルがほかのツールを求めずに答えるまで、これが繰り返されます。`maxTurns`(1 から 50、既定 10)に達した場合も停止します。

ターンの間、実行はワーカーではなくデータベースで待ちます。1 時間かかるツールもコストはかからず、再起動で失われるのは進行中のターンだけです。各項目は独自の会話です。結果は項目の `ai` の下にあります。`text`、`turns`、`toolCalls`(名前、順番どおり)、`model`、`usage` です。

ツールはワークフローなので、自分のプロジェクトの権限と自分の認証情報を持ちます。ほかの実行と同じく、実行一覧にも表示されます。そのシフトの人に渡すツールだけを、エージェントに渡してください。

### 人を待つワークフローツール

送信、支払い、書き込みを行うツールには `approve: true` を付けられます。

```yaml
    tools:
      - name: send_quote
        description: Emails the quote to the customer.
        workflow: 0197b2a4-....
        approve: true
```

呼び出しは実行をデータベースに保留し、人に尋ねます。質問には、ツール、ワークフロー、モデルが渡した正確な引数が示されます。承認するとワークフローが開始され、拒否すると、人が断ったことがコメントとともにモデルに伝えられます。ステップの `approvalIdentity`、`approvers`、`approvalTimeout` を使います。承認ページと監査行は、待機する MCP ツールのものと同じです。何が決定され、誰が決定したかを示す `agent.tool` の行を追加します。行には引数の名前があり、値は決して表示されません。承認が不要なツールは、ターンの最初に実行されます。保留された各呼び出しは、1 件ずつ人に提示されます。質問が待機しているあいだに再起動しても、失われるものはありません。

### モデルがまだ書いているあいだに人へ答える

チャットの吹き出しや音声の返答を待つ人は、答え全体を待てません。エージェントで **Stream** を設定し、**Answer** が `stream` の Webhook トリガーからワークフローを開始します。リクエストは開いたままになり、呼び出し元は実行の進行に合わせてサーバー送信イベントを受け取ります。

| イベント | 運ぶもの |
|---|---|
| `start` | 実行のid。 |
| `turn` | エージェントのターンが始まります(`item`、`turn`)。再起動やフォールバックで同じテキストが再送されるため、そのターン用に保持しているテキストは捨ててください。 |
| `text` | モデルが書いている内容の一部(`text`)。 |
| `tool_start`、`tool_end` | ツールが開始して終了します。別のワークフローでもMCPツールでも同じです。引数と戻ってきた内容を持っています(`name`、`id`、`ok`、`result`)。 |
| `approval` | 呼び出しが人を待っていて、回答するページ(`url`)が付きます。実行が待つ間、ストリームは開いたままで、Webhookのタイムアウトまで続きます。 |
| `done` | 実行が終わり、結果は `result` にあります。`whenDone` が返すものと同じです。 |
| `error` | 実行が失敗し、理由が付きます。 |
| `timeout` | Webhookのタイムアウトが過ぎましたが、実行はまだ続いています。それでも最後まで完了します。 |

モデルはイベントストリームとして読み取られます。これはOllama、vLLM、llama.cppも送るOpenAIプロトコルで動作し、Anthropicのプロトコルでも動作します。そのため、モデルがまだ書いている最中に、最初の言葉が呼び出し元に届きます。実行はこれまでどおり、ターンが終わるたびに保存され、単語ごとには何も保存されません。ターンの途中で再起動すると、最後に完了したターンから続きます。完了していたツールは再実行されません。ツール呼び出しはこれまでどおりサブワークフローなので耐久性があり、承認はこれまでどおり実行を保留します。

ステップはイベントをデータベースに書き込み、Webhookがそこから読むため、イベントはPodをまたぎます。分割リリースでは、Webhook Podが呼び出し元のリクエストを保持します。ワーカーがターンを実行するので、ライブチャットが待機中の一括実行の後ろで待たされることはありません。呼び出し元が切断しても実行は変わらず、記録を完全に残したまま終了します。前段のプロキシは、イベントが来るたびに通す必要があります。レスポンスには、nginxが従う `X-Accel-Buffering: no` が付きます。実行のイベントは、その実行が削除されるときに一緒に削除されます。

この設定がなければ、エージェントはこれまでどおり動作します。

### MCPサーバーのツール

エージェントの `mcp` 設定は、他の誰かが運用するMCPサーバーのツールを、ワークフローのツールと並べて追加します。

```yaml
    mcp:
      - name: plant
        tools: [read_tag, write_setpoint]
        approve: [write_setpoint]
  credentials:
    model: my-model
    "mcp:plant": my-plant-server
```

サーバーは **MCP server** タイプの認証情報なので、認証情報の保管庫がそのアドレスとトークンを封印します。エージェントが使えるツールは、あなたが選びます。そのうち呼び出しの前に人の承認を待つものも選びます。この承認は **Ask for approval** ステップが作るものと同じです。同じページと同じ記録を使い、すべての呼び出しが監査ログの1行になります。MCPページの「Cascade as an MCP client」にすべてがあります。

## 自分のドキュメントを検索する

4つのステップと1つのテーブルで、ドキュメントに対するプライベート検索ができます。モデルもデータベースも自分のものです。ここでは、認証情報が指定していない場所へテキストが送られることはありません。

```
trigger -> doc.convert (Office files, scans) or file.pdfText (PDFs with text)
        -> doc.chunk -> ai.embed -> ai.index          (put a document in)
trigger -> ai.retrieve -> ai.chat / ai.agent           (ask a question)
```

**テーブル。** 各パッセージには、それを読めるグループが付きます。ステップが想定するレイアウトで、列名はステップの既定値です。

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

**Embed (`ai.embed`)。** 各アイテムの `input` を、モデル認証情報のサーバーの `/embeddings` に送ります。Ollama、vLLM、llama.cppは、チャットのエンドポイントと同じベースURLで提供します。ステップは `batchSize`(既定値64)ずつのバッチで送ります。ベクトルはアイテムの `into`(既定値 `embedding`)の下に `{embedding, model, dimensions, usage}` として置きます。Anthropicにはembeddingsエンドポイントがないため、ステップは停止してその旨を伝えます。モデルが拒否したテキストは、そのアイテム番号とともにステップを止めます。長い実行は数秒ごとにベクトルをデータベースに保存します。そのため、300番目のパッセージで失敗した後の再試行は、最後に成功したリクエストから始まります。

**Chunk (`doc.chunk`)。** テキストやMarkdownを、`heading`、`paragraph`、`size`(`overlap` 付き)でパッセージに分割し、単語の途中では決して切りません。切り位置はまず空行に落ちます。次に文末、改行、空白の順に試します。日本語と中国語の句点は文末として数えます。長いURLのように `maxChars` 文字の中に区切りがまったくない部分は、文字単位で切られます。各アイテムには `sourceId`、`chunkIndex`、`text`、`titlePath`、`groups` があります。どのグループも読めないパッセージは決して見つからないので、`groups` は必須です。

**Convert (`doc.convert`)。** 添付ファイルをdocling-serveサーバーに送り、Markdownをアイテムに入れます。**Document conversion server** 認証情報には、サーバーのURLと、あればAPIキーが入ります。Word、Excel、PowerPoint、画像、スキャン向けです。テキスト付きのPDFは、引き続き `file.pdfText` を使えます。

**Index (`ai.index`)。** パッセージをドキュメントと位置ごとに、1つのトランザクションでupsertします。新しいバージョンにもうない、そのドキュメントのパッセージは削除もします。そのため、変更されたドキュメントを読み込むと、そのドキュメント自身のパッセージだけが置き換わり、他のものには影響しません。1つのドキュメントのすべてのパッセージは、同じ実行で届く必要があります。各実行は `ai.index` の監査行を1つ書きます(テーブルと件数のみで、テキストは決して含みません)。

**Retrieve (`ai.retrieve`)。** モデル認証情報で質問をembeddingにするか、ベクトルを受け取ります。テーブルから最も近い `k` 個のパッセージを、`cosine`、`l2`、`inner` の距離で見つけます。パッセージごとに1アイテム、またはリストを持つ1アイテムを返します。それぞれに `text`、`score`(高いほど近い)、`source`、`metadata` が付きます。

`groups` は必須で、これがないステップは保存できません。ステップは、行うすべてのクエリで、常にパッセージのアクセスグループ列で絞り込みます。そのため、全文検索をオンにしていても、他のグループのパッセージが誰かに渡ることはありません。ステップの実行時に `groups` の値がなければ、絞り込みなしで検索せず、ステップが停止します。空のリストは何も返しません。`permission: session` では、代わりに同じ読み取り専用トランザクション内でセッション変数(`groupsSetting`)を設定します。テーブル自身の行レベルセキュリティポリシーがそれを読みます。これにはスーパーユーザーではないログインが必要です。PostgreSQLはスーパーユーザーにポリシーを適用しないためです。

`hybrid: true` は、質問の単語でも順位付けします。PostgreSQLの全文検索を使います(`searchConfig` の既定値は `simple`)。2つのリストを逆順位で統合するので、部品番号も、似た内容も見つかります。**reranker** 認証情報は、最も近い `candidates` 個のパッセージを並べ替え、独自の `rerankScore` を加えます。これは、サーバーが `/rerank` に応答するAIモデルの認証情報で、vLLMがクロスエンコーダーモデルに対して行うのと同じです。順序が変わるだけで、ほかは何も変わりません。

検索ワークフロー(trigger、`ai.retrieve`、return)は、ほかと同じエージェントのツールです。そのため、エージェントは新しいコードなしでドキュメントを検索できます。

## 変更が本番に入る前にワークフローをテストする

モデルで回答するワークフローは、プロンプト、モデル、ツールが変わると挙動も変わります。今も役目を果たしているかを知るには、答えが分かっているケースで実行します。evalがそれを行います。データセットのケースごとにワークフローを1回実行し、各回答にスコアを付けます。

### データセット

データセットはワークフローと一緒に保存されるJSON Linesで、1行に1ケースです。

```
{"name": "small refund", "input": {"amount": 10}, "checks": [{"type": "contains", "path": "ai.text", "value": "approved"}]}
{"name": "large refund", "input": {"amount": 900}, "expected": {"route": "manager"}}
```

`input` は、ワークフローを実行するときのアイテムです。`expected` がある場合は、回答アイテム全体と等しくなければなりません。`checks` には、回答がほかに満たすべき条件が入ります。それぞれに合格か不合格と、0から1のスコアが付きます。

| チェック | 確認すること |
|---|---|
| `exact` | `path` の値が `value` に等しい。 |
| `contains` | `path` のテキストが `value` を含む、またはリストがそれを含む。 |
| `regex` | `path` のテキストが `pattern` に一致する。 |
| `schema` | `path` の値が `schema` のJSON Schemaに適合する。 |
| `toolCalls` | エージェントの `toolCalls` が `tools` の名前をその順序で含み、間に他の呼び出しがあってもよい。`"strict": true` なら、ちょうどそれらだけを含む。`path` がなければ、エージェントのリストを自動で見つける。 |
| `judge` | モデルが `path` の回答を `rubric` に基づいて0から10で採点し、`min`(0から1、既定値0.7)以上でチェックが合格する。 |

`path` は回答アイテムへのドット区切りのパスで、`ai.text` や `rows.0.name` のようなものです。空はアイテム全体を意味します。ケースのスコアはそのチェックの平均で、すべて合格したときにケースが合格します。実行のスコアはケースの平均です。ワークフローが失敗したケースは、理由とともに不合格として数えられます。

データセットは `PUT /api/v1/workflows/{workflow}/eval-dataset`(`set_eval_dataset`)で保存します。`GET`(`get_eval_dataset`)で読み、`DELETE`(`delete_eval_dataset`)で削除します。解析できないデータセット、または確認する内容のないケースがあるデータセットは、行番号とともに拒否されます。最大1,000ケースです。

### 実行する

**Evals: test a workflow**(`eval.run`)は、プロジェクトの別のワークフローをケースごとに 1 回実行します。そのワークフローは **When another workflow runs this one** で始まります。ケースはサブワークフローとして `parallel` 件ずつ実行されます(既定 4、最大 32)。ケースはエージェントのツールと同じようにデータベースで待ちます。そのため、長い評価でもワーカーを占有せず、再起動で失われるものもありません。項目を 1 つ受け取ります。応答には、実行のスコアである `score`、`passed`、`failed`、`pass` と、各ケースのチェック結果が含まれます。`pass` は、スコアが `minScore`(既定 0.8)に達したことを意味します。`failBelow` は、スコアが足りないときにステップを停止します。ステップは、ワークフロー自身のデータセットか、独自の `cases` を使います。

`judge` チェックには、ステップの **judge** スロットにAIモデルの認証情報が必要です。その呼び出しも、他のモデル呼び出しと同じように計測され、予算に計上されます。

`definition` は、保存されていないバージョンを実行します。ケースがそれを実行し、保存済みのワークフローはそのままです。実行は、そのバージョンになるものの候補として保持されます。その定義が保存されると、スコアが保存済みバージョンの横に表示されます。

`POST /api/v1/workflows/{workflow}/evals`(`run_eval`)は、ステップを持つワークフローなしで同じことを行います。データセットを実行し、結果を待って、その結果で応答します。独自のケース用に `dataset` を、保存前にスコアを付ける変更用に `definition` を受け取ります。認証情報用の `judge`、そして `parallel` と `timeoutSeconds` も受け取ります。

### 各バージョンのスコア

すべての実行は、テストしたバージョンに紐づけて保持され、ケースのチェックと、各回答を生成した実行も残ります。`GET /api/v1/workflows/{workflow}/evals`(`list_eval_runs`)で新しい順に一覧できます。`GET /api/v1/evals/{run}`(`get_eval_run`)で1件を開きます。

バージョン一覧(`GET .../versions`)には、各バージョンの最新スコアが含まれます。何も選択していないとき、エディターはそれをバージョンの横に表示します。evalの実行には `eval` の印が付き、実行が保持される間は保持されます。

### 保護されたインスタンスのゲート

`PUT /api/v1/projects/{project}/eval-gate`(`set_eval_gate`)は、プロジェクトの最低スコアを設定します。`requireDataset` は、データセットのないワークフローへの変更を拒否します。保護されたインスタンスでは、Git pullが、変更することになるすべてのワークフローのデータセットを実行します。pullが保存しようとするバージョンに対して、pullが保存する前に実行します。ゲートを下回るスコアは、そのワークフローを拒否し、スコアと合格したケースを報告します。ワークフローは元のままです。ゲート以上のスコアなら本番になり、データセットはワークフローとともに届きます。pullは、変更された `.eval.jsonl` を先に取り込むため、変更とともに届いたケースがその変更を判定します。保護されたインスタンスは、ワークフローを編集しないのと同じ理由で、データセットを手で編集しません。

データセットは、同じフォルダーの `name--id.eval.jsonl` として、ワークフローと並んでGitで移動します。pushがそれを書き、pullがそれを取り込み、ワークフローと同じルールに従います。片側の変更は持ち越されます。両側の変更は報告され、`force` がどちらが勝つかを指定しない限りそのままにされます。リポジトリで削除されたデータセットは、`prune` でここでも削除されます。

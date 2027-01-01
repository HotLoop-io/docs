---
title: "Các bước AI"
description: "Hỏi một mô hình bạn tự chạy hoặc có khóa, hoặc để tác tử dùng các quy trình khác của bạn làm công cụ, không gửi gì ra nơi thông tin xác thực không nêu."
---

:::note[Sắp có gì nữa]
Một phần của trang này mới hơn HotLoop Cascade 1.9.5, nên [ghi chú phát hành](/vi/releases/) cho biết bản cài của bạn có gì.
:::

Hai bước hỏi một mô hình ngôn ngữ. **AI: ask a model** (`ai.chat`) nhận một câu trả lời, còn **AI: run an agent** (`ai.agent`) làm việc hướng tới một mục tiêu. Công cụ của tác tử là các quy trình khác của bạn và công cụ của các máy chủ MCP bên ngoài.

Mô hình là của bạn. Thông tin xác thực loại **AI model** cho biết nó chạy ở đâu và dùng mô hình nào. Không thứ gì trong Cascade gửi prompt đi nơi khác. Không có dịch vụ lưu trữ, không có tài khoản với chúng tôi và không có gì để bật. Bạn chạy một mô hình trên máy bạn sở hữu, hoặc dùng dịch vụ lưu trữ bằng khóa của chính bạn. Mỗi lệnh gọi đi qua chính sách egress như mọi lệnh gọi đi ra khác. Mô hình trên mạng nhà máy của bạn được cho phép, theo tên máy chủ hoặc CIDR, trong `HOTLOOP_CASCADE_EGRESS_ALLOW`.

## Thông tin xác thực

| Trường | <span class="sr-only">Chi tiết</span> |
|---|---|
| Giao thức | `openai` (mặc định) nói giao thức chat completions của OpenAI, cũng là thứ Ollama, vLLM, llama.cpp và LM Studio cung cấp. `anthropic` nói giao thức messages của Anthropic. |
| URL máy chủ | Để trống sẽ dùng URL của nhà cung cấp (`https://api.openai.com/v1`, `https://api.anthropic.com`). Với mô hình cục bộ, là địa chỉ của nó kèm đường dẫn phiên bản, như `http://ollama.plant.lan:11434/v1`. |
| Khóa API | Một bí mật, niêm phong trong kho. Để trống với mô hình cục bộ. |
| Tên mô hình | Mô hình để hỏi, như `qwen2.5:1.5b` hoặc `gpt-4.1`. Một bước có thể ghi đè nó. |

## Hỏi một mô hình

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

Câu trả lời nằm dưới `ai` trên mục, và `into` đổi chỗ đó. Nó chứa `ai.text`, `ai.model`, `ai.finishReason` và `ai.usage.inputTokens` và `outputTokens`. Với `output: json`, mô hình được yêu cầu trả về một đối tượng JSON. `schema` khiến các máy chủ có áp dụng nó giữ đúng dạng đó, nên `ai.json` chứa đối tượng đã phân tích. Một câu trả lời không phải JSON sẽ dừng bước cùng với những gì mô hình đã viết.

### Ghi nhớ một cuộc hội thoại

`ai.chat` và `ai.agent` nhận `conversation`, một biểu thức cho id cuộc trò chuyện hoặc id phiếu (`{{ item.json.chat }}`). Có nó, bước nạp những gì đã nói dưới khóa đó trước lượt đầu. Nó lưu cuộc hội thoại sau lượt cuối. Vì vậy câu trả lời cho tin nhắn thứ hai biết tin nhắn thứ nhất. Không có nó thì không gì thay đổi.

`memoryTurns` (mặc định 20) là số lượt được giữ nguyên từng chữ. Quá mức đó, cùng mô hình sẽ gấp các lượt cũ nhất thành một bản tóm tắt ngắn. Từ đó bản tóm tắt nằm trong chỉ dẫn. Một lượt là tin nhắn của một người và mọi thứ theo sau, nên không lệnh gọi công cụ nào được giữ mà thiếu câu trả lời của nó.

Các lần chạy trên cùng một khóa lần lượt đến lượt. Một lần chạy giữ cuộc hội thoại khi nó làm việc và lần sau chờ. Một cuộc trò chuyện hay tác tử đang chờ được tạm dừng trong cơ sở dữ liệu và không giữ worker. Nó tiếp tục trong vài giây sau khi việc giữ kết thúc. Một lần chạy thất bại thả ngay, và một lần giữ bị mất sẽ hết hạn sau năm phút.

Cuộc hội thoại được lưu trong cơ sở dữ liệu, nén, theo từng dự án. Chính sách che dữ liệu của dự án và các bí mật mà lần chạy đã mở được xóa sạch khỏi nó trước khi ghi. `conversationKeep` cho biết sau lượt cuối bao lâu thì nó bị quên. Để trống thì theo cài đặt lưu giữ của instance, và nếu không có thì được giữ.

`GET /api/v1/projects/{project}/conversations` (`list_conversations`) liệt kê các khóa. Nó cho thấy số lượt, kích thước và hạn của chúng, và không bao giờ cho thấy nội dung đã nói. `DELETE .../conversations?key=` (`delete_conversation`, kèm lý do) xóa một cuộc, nên khách hàng có thể yêu cầu xóa lịch sử của một người. Đó là một hành động `execution.delete` và một dòng `conversation.deleted` trong nhật ký kiểm toán.

### Gửi ảnh và tệp cho mô hình

`ai.chat` và `ai.agent` nhận `attachments`. Chúng gọi tên các tệp đính kèm nhị phân của mục để gửi cùng prompt, như `[photo]`, hoặc một biểu thức:

```yaml
    prompt: What does the label on this part say?
    attachments: [photo]
```

Một ảnh (PNG, JPEG, GIF hoặc WebP) đi dưới dạng phần ảnh. Đó là data URL trong giao thức OpenAI và một khối ảnh trong giao thức Anthropic. Một PDF đi dưới dạng khối tài liệu trong giao thức Anthropic. Trong giao thức OpenAI nó đi dưới dạng văn bản của nó, đọc theo cách `file.pdfText` đọc. Tệp văn bản, JSON hoặc XML đi dưới dạng văn bản. Bất kỳ thứ gì khác dừng bước, và thông báo cho biết mô hình được gửi những gì. `maxAttachmentMB` (mặc định 20) giới hạn các tệp trong một yêu cầu. Khi vượt quá, bước dừng trước khi gửi bất cứ thứ gì.

Một tin nhắn giữ tham chiếu tới từng tệp và không bao giờ giữ byte của nó. Điều đó đúng trong một cuộc hội thoại và trong các lượt đã lưu của tác tử. Các byte được đọc từ kho blob khi một lượt được tạo. Cuộc hội thoại sống lâu hơn blob của một tệp được gửi một dòng nói rằng tệp không còn được giữ. Máy chủ có thể từ chối một ảnh vì mô hình không nhìn được (một lỗi 400 nêu ảnh hoặc thị giác). Khi đó bước dừng và nói điều đó, thay vì hiển thị lời của máy chủ. Điều này đã được thử với một Ollama thật và một mô hình thị giác nhỏ. Các dạng yêu cầu đã được thử với các máy chủ viết theo tài liệu của OpenAI và Anthropic.

### GPU khởi động khi cần

`gpu.ensure` khởi động, dừng, đọc hoặc chờ một triển khai GPU bạn thuê. Nó hoạt động với DeepInfra (thông tin xác thực **DeepInfra**, một id triển khai) và RunPod (thông tin xác thực **RunPod**, một id pod). Mô hình tắt khi không ai cần sẽ bật khi một quy trình cần.

```yaml
- name: Wake the GPU
  type: gpu.ensure
  version: 1
  params: {operation: ensureWarm, deployment: fkj843kjh8, waitFor: 15m}
  credentials: {gpu: deepinfra-key, model: my-vllm}     # the model slot is the AI model credential that points at it
```

* **ensureWarm** (mặc định) lấy một lease trên triển khai và xem `/models` ở địa chỉ của thông tin xác thực mô hình. Khi nó không trả lời, bước khởi động triển khai. DeepInfra dùng `POST /deploy/{id}/start`, còn RunPod dùng `POST /v2/pods/{id}/action` với `start`. Sau đó nó chờ mỗi 15 giây cho đến khi mô hình trả lời hoặc `waitFor` (20 phút) trôi qua. Việc chờ là một lần tạm dừng, nên khởi động nguội năm phút không giữ worker. Một lần chạy bỏ cuộc sẽ thả lease của nó.
* **start**, **stop** và **status** làm đúng như tên. `status` cho biết `running`, `starting`, `stopping` hoặc `stopped`, chính từ của nhà cung cấp, và có bao nhiêu lease đang mở.
* **release** trả lại lease của lần chạy. Một lease không bao giờ được thả sẽ hết hạn sau `leaseFor` (một giờ).
* **stop** chỉ thực hiện khi không lần chạy nào giữ lease trên triển khai. Triển khai cũng phải không được dùng trong `idleFor` (10 phút). Nếu không, bước thành công với `stopped: false` và lý do, nên một quy trình không bao giờ dừng GPU mà quy trình khác đang dùng. `start` và `stop` mỗi cái ghi một dòng kiểm toán (`gpu.start`, `gpu.stop`).

`docs/examples/gpu-idle-stop.yaml` là một quy trình chạy theo lịch. Nó gọi stop mỗi mười phút, điều mà các lease làm cho an toàn. Mô hình dự phòng và ngân sách hoạt động cùng với nó. Đặt mô hình thứ hai trong `fallbacks`, và một quy trình giữ lease sẽ lấp những phút GPU đang khởi động.

### Chi phí của các mô hình

Mỗi lệnh gọi tới một mô hình (một cuộc trò chuyện, một lượt tác tử, một embedding, một rerank) là một dòng của `ai_usage`. Dòng chứa dự án, quy trình, lần chạy và bước. Nó cũng chứa thông tin xác thực và mô hình đã trả lời, cùng các token mà máy chủ báo cáo. Prometheus nhận `cascade_ai_tokens_total{project,model,direction}`. Đặt giá trên thông tin xác thực **AI model**, tính bằng đô la trên một triệu token đầu vào và đầu ra. Khi đó mức dùng cũng được hiển thị bằng đô la, và thông tin xác thực không có giá được tính là 0. Các con số nằm ở Insights, dưới Model use. Chúng cũng có trong `GET /api/v1/ai-usage` (`get_ai_usage`), nhóm theo `model`, `project`, `workflow`, `credential` hoặc `day`.

Một dự án có thể có ngân sách. Đặt chúng bằng `PUT /api/v1/projects/{project}/ai-budgets` (`set_ai_budgets`). Đọc chúng bằng `GET` (`list_ai_budgets`), cũng cho thấy kỳ đã dùng bao nhiêu và khi nào đặt lại. Mỗi ngân sách theo ngày hoặc theo tháng (UTC), tính bằng token hoặc đô la, cho cả dự án hoặc một thông tin xác thực:

* Giới hạn **soft** ghi một dòng kiểm toán `ai.budget.soft` mỗi kỳ một lần. Nó cũng khởi động `alertWorkflow` của ngân sách. Đó là một quy trình của dự án bắt đầu bằng **When another workflow runs this one**. Nó nhận ngân sách và mức dùng làm mục của nó.
* Giới hạn **hard** được kiểm tra trước mỗi lệnh gọi. `hardAction: stop` làm bước thất bại kèm lý do. `park` khiến một bước chat, tác tử, truy xuất hoặc embedding chờ trong cơ sở dữ liệu. Nó tiếp tục khi kỳ được đặt lại. Lệnh gọi đã đi ra không bao giờ bị cắt, và được tính khi nó kết thúc.

### Khi mô hình ngừng hoạt động

`ai.chat` và `ai.agent` nhận `fallbacks`: thêm các thông tin xác thực AI model, theo thứ tự.

```yaml
    fallbacks: [backup_gpu, hosted]
  credentials:
    model: my-model
    "fallback:backup_gpu": second-vllm
    "fallback:hosted": hosted-key
```

Mô hình đầu tiên có thể không tới được, mất quá lâu, trả lời 429 hoặc lỗi với 5xx. Khi đó mô hình tiếp theo được hỏi cùng điều đó. Một lời từ chối mà mô hình khác cũng chỉ lặp lại sẽ dừng bước, nên dự phòng không bao giờ che giấu một lỗi. Điều đó gồm lỗi 400, một prompt mô hình không nhận và một địa chỉ mà chính sách egress đóng. `ai.model` trên mục nêu tên mô hình đã trả lời. Một tác tử có thể chuyển sang mô hình khác giữa các lượt, vì các tin nhắn đã lưu của nó không thuộc giao thức nào. Embedding không có dự phòng, vì vector từ hai mô hình không thuộc cùng một bảng.

## Chạy một tác tử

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

Mỗi công cụ là một quy trình trong cùng dự án bắt đầu bằng **When another workflow runs this one**. Khi mô hình yêu cầu một công cụ, Cascade chạy quy trình đó với các đối số mô hình đã đưa làm một mục. Nó chờ lần chạy và trả đầu ra cuối cho mô hình làm kết quả của công cụ. Một công cụ thất bại quay về như một lỗi mà mô hình có thể đọc và phản ứng. Một tên mà bước chưa từng cung cấp cũng quay về theo cách đó. Việc này lặp lại cho đến khi mô hình trả lời mà không yêu cầu thêm công cụ. Nó cũng dừng khi đạt `maxTurns` (1 đến 50, mặc định 10).

Giữa các lượt, lần chạy chờ trong cơ sở dữ liệu, không phải trong worker. Một công cụ mất một giờ không tốn gì, và một lần khởi động lại chỉ mất lượt đang chạy. Mỗi mục là cuộc hội thoại riêng của nó. Kết quả nằm trên mục dưới `ai`: `text`, `turns`, `toolCalls` (các tên, theo thứ tự), `model` và `usage`.

Vì một công cụ là một quy trình, nó có quyền của dự án riêng và thông tin xác thực riêng. Nó cũng hiện trong danh sách các lần thực thi như mọi lần chạy khác. Chỉ đưa cho tác tử những công cụ bạn sẽ đưa cho một người trong ca đó.

### Công cụ quy trình chờ một người

Một công cụ gửi, trả tiền hoặc ghi có thể mang `approve: true`:

```yaml
    tools:
      - name: send_quote
        description: Emails the quote to the customer.
        workflow: 0197b2a4-....
        approve: true
```

Lệnh gọi giữ lần chạy trong cơ sở dữ liệu, và một người được hỏi. Câu hỏi nêu công cụ, quy trình và chính xác các đối số mô hình đã đưa. Đồng ý thì quy trình bắt đầu, còn từ chối thì báo cho mô hình rằng một người đã từ chối, kèm bình luận. Nó dùng `approvalIdentity`, `approvers` và `approvalTimeout` của bước. Trang phê duyệt và các dòng kiểm toán giống với của một công cụ MCP đang chờ. Nó thêm một dòng `agent.tool` cho biết điều đã quyết định và do ai. Dòng nêu tên các đối số và không bao giờ hiển thị giá trị của chúng. Các công cụ không cần phê duyệt chạy trước trong một lượt. Mỗi lệnh gọi bị giữ được đưa cho một người lần lượt từng cái. Khởi động lại khi một câu hỏi đang chờ không mất gì.

### Trả lời một người khi mô hình còn đang viết

Một người chờ trước bong bóng chat hay câu trả lời bằng giọng nói không thể chờ cả câu trả lời. Đặt **Stream** trên tác tử và bắt đầu quy trình từ trình kích hoạt webhook có **Answer** là `stream`. Yêu cầu giữ mở, và bên gọi nhận các sự kiện do máy chủ gửi khi lần chạy diễn ra.

| Sự kiện | Nó mang gì |
|---|---|
| `start` | Id của lần chạy. |
| `turn` | Một lượt của tác tử bắt đầu (`item`, `turn`). Hãy bỏ văn bản bạn đang giữ cho lượt đó, vì khởi động lại hoặc fallback sẽ gửi lại nó. |
| `text` | Một đoạn những gì mô hình đang viết (`text`). |
| `tool_start`, `tool_end` | Một công cụ bắt đầu và kết thúc, dù là một quy trình khác hay công cụ MCP. Nó mang các đối số và những gì trả về (`name`, `id`, `ok`, `result`). |
| `approval` | Một lệnh gọi đang chờ một người, kèm trang để trả lời (`url`). Luồng vẫn mở trong khi lần chạy chờ, tối đa đến thời gian chờ của webhook. |
| `done` | Lần chạy đã xong và kết quả nằm trong `result`, đúng như `whenDone` sẽ trả lời. |
| `error` | Lần chạy thất bại, kèm lý do. |
| `timeout` | Thời gian chờ của webhook đã qua và lần chạy vẫn đang tiếp tục. Nó vẫn hoàn tất. |

Mô hình được đọc như một luồng sự kiện. Cách này hoạt động với giao thức OpenAI, mà Ollama, vLLM và llama.cpp cũng gửi, và với giao thức của Anthropic. Nhờ vậy những từ đầu tiên đến bên gọi khi mô hình vẫn đang viết. Lần chạy được lưu sau mỗi lượt hoàn tất như trước nay, và không có gì được lưu theo từng từ. Khởi động lại giữa một lượt sẽ tiếp tục từ lượt hoàn tất cuối cùng. Công cụ đã xong sẽ không chạy lại. Các lệnh gọi công cụ vẫn là quy trình con nên bền vững, và một phê duyệt vẫn tạm dừng lần chạy.

Bước này ghi các sự kiện vào cơ sở dữ liệu và webhook đọc chúng từ đó, nên chúng đi qua các pod. Trong bản phát hành tách, các pod webhook giữ các yêu cầu của bên gọi. Các worker chạy các lượt, nên một cuộc chat trực tiếp không bao giờ phải chờ sau các lần chạy hàng loạt đang xếp hàng. Bên gọi ngắt kết nối không thay đổi gì ở lần chạy, vốn kết thúc với bản ghi đầy đủ. Proxy đứng trước phải cho các sự kiện đi qua ngay khi chúng đến. Phản hồi mang `X-Accel-Buffering: no`, mà nginx tuân theo. Các sự kiện của một lần chạy mất đi cùng lần chạy.

Không có cài đặt này, tác tử làm việc như mọi khi.

### Công cụ trên máy chủ MCP

Cài đặt `mcp` của tác tử thêm các công cụ của những máy chủ MCP do người khác vận hành, bên cạnh các công cụ quy trình:

```yaml
    mcp:
      - name: plant
        tools: [read_tag, write_setpoint]
        approve: [write_setpoint]
  credentials:
    model: my-model
    "mcp:plant": my-plant-server
```

Máy chủ là một thông tin xác thực kiểu **MCP server**, nên kho thông tin xác thực niêm phong địa chỉ và token của nó. Bạn chọn công cụ nào của nó tác tử được dùng. Bạn cũng chọn công cụ nào phải chờ một người phê duyệt trước khi được gọi. Các phê duyệt đó cũng là những phê duyệt mà bước **Ask for approval** tạo ra. Chúng dùng cùng trang và cùng bản ghi, và mỗi lệnh gọi là một dòng trong nhật ký kiểm toán. Trang MCP có tất cả ở mục "Cascade as an MCP client".

## Tìm kiếm trong tài liệu của chính bạn

Bốn bước và một bảng tạo nên một tìm kiếm riêng tư trên tài liệu, với cả mô hình lẫn cơ sở dữ liệu đều của bạn. Không gì ở đây gửi văn bản tới nơi mà các thông tin xác thực không nêu tên.

```
trigger -> doc.convert (Office files, scans) or file.pdfText (PDFs with text)
        -> doc.chunk -> ai.embed -> ai.index          (put a document in)
trigger -> ai.retrieve -> ai.chat / ai.agent           (ask a question)
```

**Bảng.** Mỗi đoạn mang các nhóm có thể đọc nó. Đây là bố cục các bước mong đợi, với tên cột mà chúng dùng mặc định:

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

**Embed (`ai.embed`).** Gửi `input` của từng item tới `/embeddings` trên máy chủ của thông tin xác thực mô hình. Ollama, vLLM và llama.cpp phục vụ nó ở cùng URL gốc với endpoint chat. Bước này gửi từng lô `batchSize` (mặc định 64). Nó đặt vector lên item dưới `into` (mặc định `embedding`) dưới dạng `{embedding, model, dimensions, usage}`. Anthropic không có endpoint embeddings, nên bước này dừng lại và nói rõ. Một văn bản mà mô hình từ chối sẽ dừng bước kèm số thứ tự item của nó. Một lần chạy dài lưu các vector vào cơ sở dữ liệu vài giây một lần. Vì vậy một lần thử lại sau lỗi ở đoạn thứ 300 bắt đầu từ yêu cầu cuối cùng đã thành công.

**Chunk (`doc.chunk`).** Cắt văn bản hoặc Markdown thành các đoạn theo `heading`, `paragraph` hoặc `size` (với `overlap`), và không bao giờ cắt giữa một từ. Một điểm cắt ưu tiên rơi vào dòng trống. Rồi nó thử cuối câu, một dòng và một khoảng trắng, theo thứ tự đó. Dấu chấm câu tiếng Nhật và tiếng Trung được tính là cuối câu. Một chuỗi không có chỗ ngắt nào trong `maxChars` ký tự, như một URL dài, bị cắt tại một ký tự. Mỗi item có `sourceId`, `chunkIndex`, `text`, `titlePath` và `groups`. `groups` là bắt buộc, vì một đoạn mà không nhóm nào đọc được thì sẽ không bao giờ được tìm thấy.

**Convert (`doc.convert`).** Gửi một tệp đính kèm tới máy chủ docling-serve và đặt Markdown lên item. Thông tin xác thực **Document conversion server** chứa URL của máy chủ, và khóa API nếu có. Nó dành cho Word, Excel, PowerPoint, hình ảnh và bản quét. PDF có văn bản vẫn có thể dùng `file.pdfText`.

**Index (`ai.index`).** Upsert các đoạn theo tài liệu và vị trí, trong một giao dịch. Nó cũng xóa các đoạn của những tài liệu đó mà phiên bản mới không còn nữa. Vì vậy đọc một tài liệu đã thay đổi sẽ thay các đoạn của chính nó và không của ai khác. Mọi đoạn của một tài liệu phải đến trong cùng một lần chạy. Mỗi lần chạy ghi một dòng kiểm toán `ai.index` (bảng và số lượng, không bao giờ là văn bản).

**Retrieve (`ai.retrieve`).** Tạo embedding cho câu hỏi bằng thông tin xác thực mô hình, hoặc nhận một vector. Nó tìm `k` đoạn gần nhất trong bảng theo khoảng cách `cosine`, `l2` hoặc `inner`. Nó trả về một item cho mỗi đoạn, hoặc một item chứa danh sách. Mỗi mục mang `text`, `score` (càng cao càng gần), `source` và `metadata`.

`groups` là bắt buộc, và một bước thiếu nó sẽ không lưu được. Bước này luôn lọc theo cột nhóm truy cập của các đoạn, trong mọi truy vấn nó thực hiện. Vì vậy không ai nhận được đoạn của nhóm khác, kể cả khi bật tìm kiếm toàn văn. Giá trị `groups` bị thiếu khi bước chạy sẽ dừng nó thay vì tìm không lọc. Danh sách rỗng không trả về gì. Với `permission: session`, bước này thay vào đó đặt một biến phiên (`groupsSetting`) trong cùng giao dịch chỉ đọc. Chính sách bảo mật theo hàng của bảng đọc biến đó. Điều này cần một tài khoản đăng nhập không phải superuser, vì PostgreSQL không áp dụng chính sách cho superuser.

`hybrid: true` còn xếp hạng theo các từ của câu hỏi, dùng tìm kiếm toàn văn của PostgreSQL (`searchConfig` mặc định `simple`). Nó gộp hai danh sách theo thứ hạng nghịch đảo, nên tìm được cả mã linh kiện lẫn ý tưởng tương tự. Thông tin xác thực **reranker** sắp xếp lại `candidates` đoạn gần nhất và thêm `rerankScore` riêng của nó. Đó là thông tin xác thực mô hình AI có máy chủ trả lời `/rerank`, như vLLM làm với mô hình cross-encoder. Nó chỉ đổi thứ tự, không đổi gì khác.

Một quy trình truy xuất (trigger, `ai.retrieve`, return) là một công cụ tác tử như mọi công cụ khác. Nhờ vậy tác tử tìm trong tài liệu của bạn mà không cần mã mới.

## Kiểm thử một quy trình trước khi thay đổi đi vào hoạt động

Một quy trình trả lời bằng mô hình sẽ thay đổi khi prompt, mô hình hoặc công cụ của nó thay đổi. Cách để biết nó vẫn làm đúng việc là chạy nó trên các trường hợp đã biết đáp án. Eval làm việc đó. Nó chạy quy trình một lần cho mỗi trường hợp trong một bộ dữ liệu và chấm điểm từng câu trả lời.

### Bộ dữ liệu

Bộ dữ liệu là JSON Lines được lưu cùng quy trình, mỗi dòng một trường hợp:

```
{"name": "small refund", "input": {"amount": 10}, "checks": [{"type": "contains", "path": "ai.text", "value": "approved"}]}
{"name": "large refund", "input": {"amount": 900}, "expected": {"route": "manager"}}
```

`input` là item mà quy trình được chạy với. `expected`, khi có, phải bằng toàn bộ item trả lời. `checks` chứa những điều khác mà câu trả lời phải thỏa mãn. Mỗi mục nhận kết quả đạt hoặc không đạt và một điểm từ 0 đến 1:

| Kiểm tra | Nó hỏi gì |
|---|---|
| `exact` | Giá trị tại `path` bằng `value`. |
| `contains` | Văn bản tại `path` chứa `value`, hoặc danh sách chứa nó. |
| `regex` | Văn bản tại `path` khớp với `pattern`. |
| `schema` | Giá trị tại `path` phù hợp với JSON Schema trong `schema`. |
| `toolCalls` | `toolCalls` của một tác tử chứa các tên trong `tools` theo thứ tự đó, cho phép có lệnh gọi khác xen giữa. Với `"strict": true` thì chứa đúng những tên đó. Không có `path`, nó tự tìm danh sách của tác tử. |
| `judge` | Một mô hình chấm câu trả lời tại `path` theo `rubric` từ 0 đến 10, và kiểm tra đạt khi bằng hoặc vượt `min` (0 đến 1, mặc định 0.7). |

`path` là đường dẫn dạng chấm vào item trả lời, như `ai.text` hoặc `rows.0.name`. Để trống là toàn bộ item. Điểm của một trường hợp là trung bình các kiểm tra của nó và nó đạt khi tất cả đều đạt. Điểm của một lần chạy là trung bình các trường hợp. Trường hợp mà quy trình thất bại được tính là không đạt, kèm lý do.

Lưu bộ dữ liệu bằng `PUT /api/v1/workflows/{workflow}/eval-dataset` (`set_eval_dataset`). Đọc bằng `GET` (`get_eval_dataset`) và xóa bằng `DELETE` (`delete_eval_dataset`). Bộ dữ liệu không phân tích được, hoặc có một trường hợp không có gì để kiểm tra, sẽ bị từ chối kèm số dòng. Tối đa 1,000 trường hợp.

### Chạy nó

**Evals: test a workflow** (`eval.run`) chạy một workflow khác của dự án, một lần cho mỗi trường hợp. Workflow đó bắt đầu bằng **When another workflow runs this one**. Các trường hợp chạy dưới dạng sub-workflow, `parallel` cái một lúc (mặc định 4, tối đa 32). Chúng chờ trong cơ sở dữ liệu như công cụ của một agent. Vì vậy một lần đánh giá dài không giữ worker nào, và khởi động lại không mất gì. Nó nhận một mục, và câu trả lời của nó mang `score`, `passed`, `failed` và `pass` của lần chạy, cùng các kiểm tra của từng trường hợp. `pass` nghĩa là điểm đạt `minScore` (mặc định 0,8). `failBelow` dừng bước khi điểm thiếu. Bước này nhận dataset riêng của workflow, hoặc `cases` của riêng nó.

Kiểm tra `judge` cần một thông tin xác thực mô hình AI trong ô **judge** của bước. Các lệnh gọi của nó được đo và tính ngân sách như mọi lệnh gọi mô hình khác.

`definition` chạy một phiên bản chưa được lưu. Các trường hợp chạy nó và quy trình đã lưu vẫn giữ nguyên. Lần chạy được giữ làm ứng viên cho phiên bản mà nó sẽ trở thành. Khi định nghĩa đó được lưu, điểm của nó hiện cạnh phiên bản đã lưu.

`POST /api/v1/workflows/{workflow}/evals` (`run_eval`) làm điều tương tự mà không cần quy trình chứa bước. Nó chạy bộ dữ liệu, chờ kết quả và trả lời bằng kết quả đó. Nó nhận `dataset` cho các trường hợp riêng và `definition` cho một thay đổi cần chấm điểm trước khi lưu. Nó cũng nhận `judge` cho thông tin xác thực, `parallel` và `timeoutSeconds`.

### Mỗi phiên bản đạt bao nhiêu điểm

Mỗi lần chạy được giữ gắn với phiên bản nó đã kiểm thử, cùng các kiểm tra của từng trường hợp và lần thực thi tạo ra mỗi câu trả lời. Liệt kê chúng từ mới nhất bằng `GET /api/v1/workflows/{workflow}/evals` (`list_eval_runs`). Mở một lần chạy bằng `GET /api/v1/evals/{run}` (`get_eval_run`).

Danh sách phiên bản (`GET .../versions`) mang điểm mới nhất của từng phiên bản. Trình chỉnh sửa hiển thị nó cạnh phiên bản khi chưa chọn gì. Các lần thực thi của một eval được đánh dấu `eval` và được giữ lâu bằng các lần chạy.

### Cổng chặn trên một instance được bảo vệ

`PUT /api/v1/projects/{project}/eval-gate` (`set_eval_gate`) đặt điểm tối thiểu cho dự án. `requireDataset` từ chối thay đổi với quy trình không có bộ dữ liệu. Trên một instance được bảo vệ, Git pull khi đó chạy bộ dữ liệu của mọi quy trình mà nó sẽ thay đổi. Nó chạy trên phiên bản mà pull sẽ lưu, trước khi pull lưu nó. Điểm dưới ngưỡng cổng sẽ từ chối quy trình đó và báo điểm cùng các trường hợp đã đạt. Quy trình vẫn giữ nguyên như cũ. Điểm bằng hoặc trên ngưỡng cho nó hoạt động, trong khi bộ dữ liệu đi cùng quy trình. Pull lấy tệp `.eval.jsonl` đã thay đổi trước, để các trường hợp đi cùng một thay đổi đánh giá chính thay đổi đó. Instance được bảo vệ không sửa bộ dữ liệu bằng tay, vì cùng lý do nó không sửa quy trình.

Bộ dữ liệu đi qua Git cạnh quy trình của chúng, dưới dạng `name--id.eval.jsonl` trong cùng thư mục. Push ghi chúng và pull lấy chúng, với cùng quy tắc như quy trình. Thay đổi ở một phía được chuyển sang. Thay đổi ở cả hai phía được báo cáo và để yên, trừ khi `force` chỉ rõ phía nào thắng. Bộ dữ liệu bị xóa trong kho sẽ bị xóa ở đây bằng `prune`.

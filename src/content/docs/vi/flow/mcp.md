---
title: "MCP theo cả hai chiều"
description: "Tác nhân có thể gọi một luồng như một công cụ, và một luồng có thể gọi công cụ trên mọi máy chủ MCP, chỉ với ba nút và một nút cấu hình."
---

Một agent nói Model Context Protocol có thể gọi một luồng như một công cụ. Một luồng cũng có thể gọi công cụ trên bất kỳ máy chủ MCP nào, kể cả máy chủ của chính HotLoop. Ba nút và một nút cấu hình làm việc đó. `mcp tool` và `mcp result` phục vụ một luồng, còn `mcp client` trên kết nối `hotloop-flow-mcp-server` gọi ra ngoài. Nếu bạn chỉ nối cảm biến với dashboard, bạn có thể bỏ qua toàn bộ phần này. Luồng không dùng nút nào trong số đó thì không bao giờ thực hiện lệnh gọi MCP, và những công cụ duy nhất Flow tự phục vụ là những công cụ đọc và thay đổi các luồng của nó ([bên dưới](#các-công-cụ-riêng-của-flow)).

Giao thức là của Go SDK (`github.com/modelcontextprotocol/go-sdk` v1.8.0, giấy phép cho phép rộng rãi, một số tệp vẫn theo MIT trong lúc dự án hoàn tất việc đổi giấy phép). Dự án MCP duy trì nó. Nó nói bản sửa đổi hiện hành của đặc tả, 2026-07-28, không có bắt tay và mang phiên bản trong mọi yêu cầu. Các bản sửa đổi có bắt tay đến 2025-11-25 chạy trên cùng điểm cuối. Client nhận bản nào mà nó mở đầu, nên không cần cấu hình gì.

## Luồng làm công cụ

Một nút `mcp tool` khai báo một công cụ bằng tên, mô tả cho mô hình đọc nó và một lược đồ đầu vào. Khi luồng đang được triển khai, Flow phục vụ nó tại `/mcp` (dưới gốc quản trị, nếu bạn đã dời nó). Một lần gọi trở thành thông điệp đi ra từ nút. `msg.payload` là các đối số của lần gọi và `msg.topic` là tên công cụ. `msg.mcp` chứa `tool`, `caller` và `callId`. Một nút `mcp result` ở phía sau gửi câu trả lời về, giống như `http response` trả lời `http in`. Mọi thứ ở giữa là một luồng như bao luồng khác.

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

**Lược đồ được kiểm tra trước khi luồng chạy.** Đó là JSON Schema, được đọc theo cách nút `json` đọc. Bản nháp là 2020-12 trừ khi lược đồ nêu bản khác, và `$ref` tới một URL khác là lỗi. Lược đồ không hợp lệ, gốc không phải đối tượng, tên công cụ MCP không cho phép, hoặc hai nút phục vụ cùng một tên đều làm việc triển khai nút đó thất bại. Lần triển khai nêu lý do. Một lần gọi có đối số không khớp được trả lời bằng lỗi công cụ nêu tên trường sai, `arguments.line: value must be one of "L1", "L2", "L3"`. Mô hình có thể sửa và thử lại, còn luồng không bao giờ thấy lần gọi sai đó. Payload đối tượng trả về dưới dạng đối tượng và văn bản JSON của nó, còn văn bản trả về dưới dạng văn bản. Một `mcp result` được nút Catch cấp dữ liệu, hoặc có đánh dấu "The work failed", trả lời bằng lỗi công cụ với chính lời của lỗi. Lần gọi mà không gì trả lời sẽ được báo như vậy sau thời gian chờ trả lời, 30 giây nếu bạn không đặt khác. Lỗi đi tới một nút Catch. Triển khai lại sẽ chờ các lần gọi đang chạy.

**Agent là một bên gọi như mọi bên gọi khác.** `/mcp` nhận cùng các token mà API quản trị nhận, token phiên hoặc token API. Mỗi lần gọi có một bên gọi. Không có token là 401, token Flow không biết là 401, và token thiếu quyền `mcp.call` là 403, tất cả xảy ra trước khi giao thức thấy yêu cầu. Một phiên bản chạy với `HOTLOOP_FLOW_INSECURE` trả lời 403 cho mọi yêu cầu `/mcp`, vì một lần gọi công cụ cần một bên gọi để ghi vào nhật ký kiểm toán. Token cho một agent cũng là một token như mọi token khác:

```yaml
auth:
  tokens:
    - name: agent
      hash: sha256:...          # from: hotloop-flow token -name agent
      permissions: ["mcp.call"]
      rateLimit: {calls: 60, per: 1m}   # optional; no rateLimit, no limit
```

Lần gọi chạy với quyền của danh tính đó, nên mọi bên gọi cần `mcp.call` (hoặc `mcp.*`, hoặc `*`). Hãy đặt một quyền khác vào ô "Extra permission" của công cụ, ví dụ `mcp.line3`. Khi đó bên gọi cần thêm quyền ấy, và thiếu nó thì không thấy công cụ trong danh sách. Hai agent có thể dùng chung một Flow mà thấy các công cụ khác nhau.

**Một token có thể bị giới hạn số lần gọi.** `rateLimit` trên một token API trong `auth.tokens` là `calls` trong một cửa sổ, `per`, và cửa sổ là một phút nếu bạn bỏ qua. Cửa sổ bắt đầu từ lần gọi đầu tiên của token. Lần gọi vượt quá số đó bị từ chối cho tới khi cửa sổ kết thúc, rồi việc đếm bắt đầu lại. Lần gọi bị từ chối không bao giờ tới luồng. Nó được trả lời bằng lỗi công cụ cho biết cần chờ bao nhiêu giây, nên một agent trong vòng lặp được bảo chậm lại bằng những lời mà nó đọc được. Đặc tả không nêu lỗi nào cho việc này, nên Flow dùng lỗi công cụ mà đặc tả đã định nghĩa cho một lần gọi không thể thực hiện. Token không có `rateLimit` không bao giờ bị hạn chế, và token phiên cũng không bị giới hạn vì nó là của một con người. Mỗi token tự đếm riêng và bộ đếm nằm trong bộ nhớ, nên khởi động lại sẽ đếm lại từ đầu. Một lần từ chối là một dòng `mcp.refused` với lý do `rate limit exceeded`, nên một đợt dồn dập cũng hiện trong nhật ký kiểm toán.

**Mọi lần gọi đều nằm trong nhật ký kiểm toán, dưới tên bên gọi.** `mcp.call` được ghi trước khi luồng chạy, kèm công cụ, nút và một id lần gọi. Sau đó là `mcp.result`, với kết quả và số mili giây. `mcp.refused` ghi lại token sai, token thiếu quyền, công cụ nó không gọi được, hoặc đối số không khớp. Bản thân các đối số không bao giờ được ghi. Yêu cầu không có token nào cũng không được ghi, vì đầu bên kia không có ai để gọi tên. `GET /audit?event=mcp.` đọc tất cả, và `?user=token:agent` thu hẹp về một agent.

Hãy thử bằng trình kiểm tra của chính dự án MCP, không cần gì từ Flow:

```bash
npx @modelcontextprotocol/inspector@2.12.0 --cli http://localhost:1880/mcp \
  --transport http --header "Authorization: Bearer $TOKEN" \
  --method tools/call --tool-name line_status --tool-arg line=L3
```

Một bài kiểm thử luồng đặt thông điệp mà một lần gọi sẽ tạo ra vào chỗ nút `mcp tool` đang đứng. `mcp result` trao cho bài kiểm thử điều nó sẽ trả lời dưới dạng `{isError, text, structuredContent}`, nên luồng được kiểm thử mà không cần máy chủ.

## Các công cụ riêng của Flow

Agent cũng cần xem và thay đổi các luồng, nên Flow phục vụ 45 công cụ riêng trên cùng `/mcp`, bên cạnh công cụ của các luồng. Chúng đọc và chúng ghi. Bảy công cụ nói về các luồng, trong bảng dưới đây, còn lại là các tuyến khác của API quản trị. Chúng bao gồm cài đặt, bảng màu nút, nhật ký kiểm toán, chi tiết và khác biệt của các lần triển khai, xuất, các bài kiểm thử luồng, dấu vết thông điệp, các con số của runtime và việc đặt lại yếu tố thứ hai. Chúng cũng bao gồm sơ đồ và thiết bị đo: liệt kê và đọc một sơ đồ, chạy và dừng nó, điều khiển trình gỡ lỗi của nó, đặt một điều khiển trên bảng của nó và bật hoặc tắt việc ghi của một thiết bị đo. Trang MCP có mọi công cụ, tuyến và quyền của nó, cùng vài tuyến không phải công cụ và lý do.

| Công cụ | Chức năng | Quyền |
|---|---|---|
| `list_flows` | mọi tab và luồng con: id, nhãn, đã tắt hay chưa, số nút, và bản sửa đổi | `flows.read` |
| `get_flows` | toàn bộ tập đã triển khai như trình soạn thảo đọc, kèm bản sửa đổi | `flows.read` |
| `get_flow` | một tab hoặc luồng con cùng các nút của nó, theo id | `flows.read` |
| `deploy_flows` | **deploy**: thay toàn bộ tập, kèm bản sửa đổi bạn đã đọc và một ghi chú | `flows.write` |
| `list_deployments` | lịch sử triển khai, mới nhất trước | `flows.read` |
| `rollback_deployment` | **roll back** về một lần triển khai trước đó, như một lần triển khai mới | `flows.write` |
| `inject_node` | **press** một nút inject, kèm thông điệp của riêng bạn | `inject.write` |

Không cái nào là một bản triển khai thứ hai. Mỗi cái chạy trình xử lý riêng của API quản trị cho cùng công việc, dưới danh nghĩa bên gọi mà điểm cuối đã xác thực. Vì vậy một lần triển khai gặp mọi thứ mà một lần triển khai từ trình soạn thảo gặp. Tài liệu phải phân tích được và bản sửa đổi phải là bản hiện hành (bản rỗng sẽ ghi đè). Dây nối bất đồng về thứ đi trên chúng bị từ chối, plugin không được phép bị từ chối, và các bài kiểm thử luồng thất bại từ chối việc triển khai, mỗi thứ bằng lời của chính tuyến. Lịch sử triển khai ghi bên gọi và ghi chú. Nhật ký kiểm toán có dòng `deploy` hoặc `inject` dưới tên bên gọi, bên cạnh các dòng `mcp.call` và `mcp.result` mà mọi lần gọi công cụ để lại. Bên gọi cần `mcp.call` và quyền riêng của công cụ, và công cụ nó không gọi được thì không có trong danh sách của nó. Các công cụ vẫn còn qua một lần triển khai, vốn chỉ bỏ các công cụ của luồng. Một luồng không thể phục vụ tên nào trong số đó.

`deploy_flows` thay thế toàn bộ tập, nên agent đọc `get_flows` trước. Nó gửi tập đã thay đổi trở lại, kèm `rev` mà nó nhận được.

## Gọi công cụ trên các máy chủ khác

Một nút `mcp client` gọi một công cụ khi có thông điệp đến, trên kết nối `hotloop-flow-mcp-server`. Kết nối giữ địa chỉ MCP của máy chủ, một bearer token nếu máy chủ yêu cầu và một thời gian chờ. Công cụ và các đối số của nó là đầu vào có kiểu, nên cả hai có thể lấy từ thông điệp. `msg.payload` là câu trả lời có cấu trúc của công cụ khi có, là văn bản khi mọi thứ nó nói đều là văn bản, và là nội dung nguyên dạng khi là thứ khác. `msg.mcp` có máy chủ, công cụ và toàn bộ câu trả lời. Thao tác còn lại, "List the tools", đưa mọi công cụ của máy chủ vào `msg.payload` cùng mô tả và lược đồ đầu vào của chúng.

Công cụ báo lỗi sẽ nâng một lỗi bằng lời của máy chủ, nên nút Catch thấy đúng điều mô hình sẽ thấy. **Một lần gọi không bao giờ được gửi hai lần.** Công cụ có thể làm thiết bị chuyển động, và kết nối bị rớt không cho biết máy chủ đã chạy nó hay chưa. Lỗi nói rằng kết nối thất bại, và thông điệp tiếp theo kết nối lại. Token chỉ đi tới địa chỉ bạn đã đưa và không đi đâu khác, nên chuyển hướng không được theo và lỗi không bao giờ lặp lại token. Kết nối chỉ tin các gốc chứng chỉ của hệ thống và không tin gì khác.

Với HotLoop, đó là địa chỉ `/mcp` của nó và `mcp-token` từ Secret của bản phát hành. Mọi công cụ trong tài liệu MCP của HotLoop đều ở đó:

```json
{"id": "plant", "type": "mcp client", "z": "t1", "server": "hotloop",
 "tool": "get_plant_status", "toolType": "str", "arguments": "{}", "argumentsType": "json",
 "x": 300, "y": 100, "wires": [["use"]]}
```

HotLoop thấy lần gọi như của một client MCP, theo quy tắc riêng của nó. MCP đọc và ghi qua cùng một cổng như mọi bên khác. Một `write_tag` tới tag đã vũ trang trong phạm vi sẽ đi qua khi các lần ghi riêng của HotLoop được bật. Lần ghi mà HotLoop từ chối, chẳng hạn một tag không ai đánh dấu là có thể ghi, trả về dưới dạng lỗi của nút bằng lời của HotLoop. Để ghi qua cổng của HotLoop từ một luồng mà không dùng MCP, hãy dùng các nút HotLoop ở trên.

## Đã kiểm thử với những gì

**Máy chủ** được kiểm thử bằng chính client của Go SDK trên HTTP thật, ở cả hai thời kỳ. Các bài kiểm thử bao gồm liệt kê, gọi, đối số bị từ chối, một quyền bị từ chối, một token bị từ chối, các dòng kiểm toán và một công cụ biến mất khi nút của nó dừng. Chúng cũng chạy toàn bộ máy chủ quản trị phía trước, với token API và token phiên thật và nhật ký kiểm toán trên đĩa. Inspector CLI 2.12.0 của dự án MCP đã liệt kê các công cụ của một Flow đang chạy và gọi chúng. Flow từ chối nó khi không có token và khi dùng token bịa. Nút `mcp client` được chạy với một HotLoop 4.18.10 thật (ảnh IoT đã công bố). Nó liệt kê cả 27 công cụ, gọi `get_plant_status`, `list_devices` và `get_states`, và dùng các câu trả lời. HotLoop từ chối nó với token sai và không có token, và đưa lỗi riêng cho công cụ không tồn tại và cho lần ghi mà MCP không được phép thực hiện. Một công cụ của Flow do Inspector gọi đã chạy một luồng gọi MCP của HotLoop và trả lời bằng điều nó nói.

Bearer token là lối vào, theo cả hai chiều. HotLoop 4.18.10 nói các bản sửa đổi có bắt tay, nên nút gặp nó theo cách đó. Một máy chủ có bắt tay mà quên phiên, như sau khi khởi động lại, làm lần gọi đầu tiên sau đó thất bại một lần. Lần kế tiếp kết nối lại. Giới hạn tốc độ tính theo từng token API và bắt đầu khi bạn đặt nó. Token không có `rateLimit` bị giới hạn bởi các hàng đợi vốn đã có trần, và bởi kích thước yêu cầu, 4 MiB.

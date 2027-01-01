---
title: "Truy vết thông điệp"
description: "Bấm vào một thông điệp gỡ lỗi để thấy nó đã đi đâu, phát lại trong bản nháp, biến một lần truy vết thành bài kiểm thử và gửi span tới OpenTelemetry."
---

Lúc 2 giờ sáng, một giá trị bị sai và thanh bên gỡ lỗi chỉ cho bạn biết giá trị đó. Nó không cho biết trong chín node mà giá trị đi qua, node nào đã đổi nó, node chậm nhất giữ nó bao lâu, hay lúc vào nó trông thế nào. Cách cũ là rải các node Debug khắp flow, triển khai, chờ sự cố xảy ra lần nữa rồi gỡ chúng ra.

Vì vậy mỗi message đi vào flow đều có một trace. Mỗi message gỡ lỗi trong thanh bên có nút **Trace**. Một lần nhấp sẽ làm sáng trên canvas đường đi của message đó: các node nó đi qua và các dây nó chạy qua sáng lên, mọi thứ nó chưa từng chạm tới thì mờ đi. Mỗi node cho biết nó giữ message trong bao lâu (`8.3 µs`, hoặc `8.3 µs ×3` khi nó xử lý ba phần của message). Bảng Trace bên cạnh liệt kê từng bước nhảy theo thứ tự, kèm message đúng như node đó nhận được. Nhấp vào một hàng là bạn đến ngay node. Bước nhảy bị lỗi có màu đỏ, với lỗi hiển thị bên dưới.

Nó đi theo thông điệp đúng nơi thông điệp thật sự đến:

- **Qua một phép tách.** Một lần đọc thành ba. Cả ba đều nằm trong trace, mỗi cái là một bước nhảy riêng ở mọi node sau phép tách.
- **Qua một phép gộp.** Bước nhảy sau một Join có cha là mọi message mà Join đã nhận, chứ không chỉ message đến sau cùng. Cả ba nhánh cấp dữ liệu cho nó đều sáng.
- **Qua một subflow.** Các node bên trong chạy dưới dạng bản sao có id riêng, nên các bước nhảy được ghi dưới những id đó. Canvas làm sáng instance subflow, vì đó là node trên tab bạn đang xem.
- **Vào một Catch.** Node bị lỗi mang lỗi ngay trên bước nhảy của nó. Catch nhận lỗi là bước nhảy tiếp theo, được đánh dấu là đến bằng một lỗi.

Trace đi cùng message nhưng không nằm trong message. Không flow nào đọc được hay phá được nó bằng `msg = {...}`. Nó không bao giờ hiện trong một node Debug, một bài test hay một payload trên dây.

## Nó không thể phình ra

Việc này chạy ngay trên dây chuyền nó đang theo dõi, nên mọi hướng đều có giới hạn, và các giới hạn nằm dưới `trace:` trong [cấu hình](/vi/flow/configuration/):

| Giới hạn | Mặc định |
|---|---|
| Số vết truy được giữ, mới nhất | 256 |
| Số bước một vết truy giữ, để một vòng lặp không thể tự ghi mãi | 512 |
| Thông điệp lớn nhất mà một bước giữ bản sao | 16 KiB |
| Tất cả cộng lại, đếm gần đúng, cái cũ nhất bị quên trước | 16 MiB |
| Vết truy mới bắt đầu trong một giây | 1,000 |

Message lớn hơn 16 KiB vẫn giữ thời gian và được đánh dấu là quá lớn để hiển thị; không thể phát lại hay biến thành bài test. Vượt quá 1,000 trace mới mỗi giây, phần message còn lại của giây đó không được trace. Nếu không, một cảm biến phát một trăm nghìn lần mỗi giây sẽ phải trả giá cho một trace ở từng message. Message bị bỏ qua, hoặc bị đẩy trace ra khi vẫn đang trên đường, sẽ không có trace trong suốt phần còn lại của hành trình. Bắt đầu một trace mới giữa chừng chỉ làm đầy bộ đệm bằng phần đuôi của những hành trình đã mất phần đầu. Tất cả đều được đếm trên `/metrics`, nên bạn thấy được khi nào nó xảy ra.

Bài thử độ bền: **một triệu thông điệp qua năm nút, 2026-10-18**, trên cùng máy với [các con số ở trên](/vi/flow/overview/#các-con-số). Heap sau một lần GC cưỡng bức, lấy mẫu mỗi một trăm nghìn thông điệp:

| Truy vết | Heap, tại mỗi điểm kiểm tra | Thông điệp mỗi giây |
|---|---|---|
| Tắt truy vết | **1.3 MiB** | 192,596 |
| Truy vết mọi thông điệp (`perSecond: 0`) | **2.7 MiB** | 115,770 |
| Giới hạn mặc định | **4.0 MiB** | 195,199 |

Con số ở cả mười điểm kiểm tra đều giống nhau. Bộ trace giữ 808,448 byte trong 256 trace từ điểm kiểm tra đầu tiên đến điểm cuối cùng, quên 999,744 trong số một triệu trên đường đi và không bao giờ tiến gần giới hạn 16 MiB. Trace mọi message có tốn chi phí: chuỗi này giảm từ 192k mỗi giây xuống 116k. Đó là lý do giới hạn mặc định tồn tại. Ở mức 1,000 trace mỗi giây, chi phí này không đáng kể, và dưới mức đó một trace chiếm khoảng 3 KB. Nếu bạn vẫn muốn mọi message, hãy đặt `perSecond: 0` và đọc hàng đầu tiên của bảng đó trước khi quyết định. Tái hiện bằng:

Nếu heap không còn phẳng, bài kiểm thử sẽ thất bại.

## Phát lại trong bản nháp

Bạn đã tìm ra giá trị sai, nghĩ rằng mình biết cách sửa và đã đổi một node trên canvas. Đừng triển khai chỉ để kiểm chứng. **Replay into draft** lấy message đã khởi động trace và đưa nó vào flow đúng như trên canvas của bạn ngay lúc này, dù đã triển khai hay chưa. Nó cho bạn biết message kết thúc ở đâu, so với nơi nó đã kết thúc lần đầu.

"Kết thúc" nghĩa là những nơi message dừng lại: một node Debug, một MQTT Out, một Switch không khớp điều kiện nào, hoặc một Join vẫn đang chờ. Với mỗi nơi, phần so sánh cho biết nó giống nhau, hoặc thuộc tính nào đã đổi (`payload: "HIGH" -> "CRITICAL"`). Nó cũng cho biết khi bản gốc kết thúc ở đó còn bản phát lại thì không, hoặc ngược lại. Đường đi của bản phát lại sáng lên trên canvas, nên bạn thấy bản nháp đã gửi nó đi đâu. **Back to the original trace** đưa trace đầu tiên trở lại.

Nó chạy giống như một [bài test flow](/vi/flow/tests/), trong một tiến trình con với runtime thật và các node thật. Lý do cũng giống: bản nháp của bạn khởi động mọi node trong đó và không gì trong đó chạm được vào nhà máy. Vì vậy node lẽ ra gọi một dịch vụ web sẽ trả lời bằng không gì cả, và flow có đầu ra phụ thuộc vào một phản hồi sẽ hiện ra như một điểm khác biệt. Đó là kết quả trung thực: nó không bao giờ giả vờ đã nói chuyện với một PLC mà nó chưa từng nói chuyện.

## Vết truy trở thành bài kiểm thử

**Make test** trong bảng Trace soạn một [bài test flow](/vi/flow/tests/#kiểm-thử-từ-trình-soạn-thảo) từ toàn bộ trace. Nó đưa message khởi đầu vào đúng nguồn mà message đã đi vào, và tại mỗi nơi nó kết thúc mà bài test có thể theo dõi, nó kỳ vọng đúng thứ node đó nhận được. Vẫn là hai lần nhấp như tạo test từ một message gỡ lỗi, và tốt hơn cho các flow rắc rối, vì trace nhớ mọi điểm cuối mà message đã đến. Một phép tách ra ba node Debug là ba kỳ vọng, trong khi một message gỡ lỗi chỉ là một.

Khi không làm được, nó nói lý do. Một trace bắt đầu bên trong subflow, từ đầu ra thứ hai của một nguồn, hoặc từ message quá lớn để giữ thì không thể dựng lại theo cách một bài test cần. Message bị Switch loại bỏ không kết thúc ở nơi nào mà bài test theo dõi được, nên nó bị từ chối. Một bài test rỗng sẽ qua mà không kiểm tra gì.

## OpenTelemetry

Trỏ nó tới một bộ thu và mỗi bước sẽ đi ra như một span:

```yaml
trace:
  otlp:
    endpoint: http://collector:4318   # OTLP over HTTP; /v1/traces is added
    headers: {x-api-key: ...}         # if the collector wants one
    serviceName: hotloop-flow
```

Một trace là một trace OpenTelemetry và một bước nhảy là một span. Bước nhảy đã gửi message là cha của nó. Span của một Join có span đầu tiên làm cha và các span còn lại làm link. Mỗi span mang id node, loại node, id message, số message node đã gửi tiếp và cổng ra mà span được đến từ đó. Một lỗi là một span có trạng thái lỗi. **Message ở lại nhà bạn.** Payload là dữ liệu của một nhà máy còn collector là máy chủ của người khác, nên thứ được gửi ra chỉ là hình dạng hành trình và thời gian của nó.

Nó nói OTLP/HTTP với mã hóa JSON mà đặc tả định nghĩa, viết tay trong một tệp. Nhờ vậy không phải kéo SDK OpenTelemetry cùng protobuf và gRPC vào chỉ để làm cùng một lệnh POST. Tệp nhị phân có ngân sách dung lượng và chúng tôi không tiêu nó vào việc đó. Một client viết tay phải được chứng minh theo cách duy nhất có giá trị: đọc lại những gì collector báo là đã nhận. Mọi id span, cha, link, tên, thuộc tính và trạng thái lỗi đều phải khớp. Không có mock nào trong bài test đó. Nếu collector ngừng hoạt động, phần xuất bỏ các span và đếm chúng, còn flow không hề hay biết. `hotloop_flow_otlp_spans_failed_total` vượt quá không là cách bạn biết.

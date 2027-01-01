---
title: "Hai sandbox trong HotLoop Flow"
description: "Nút Function và sandbox WebAssembly được rào lại như thế nào, mỗi bên chạm được gì và plugin chạy thế nào trong sandbox thứ hai."
---

Nút Function chạy trên trình thông dịch JavaScript (xem [Tư thế bảo mật](/vi/flow/security/)). Một lần gọi tốn 11.6 đến 13.7 µs, nhưng nó không phải ranh giới đối với bộ nhớ. Một hàm cấp phát trong vòng lặp làm heap của Go phình ra cho đến khi pod chết, và trình thông dịch JavaScript chỉ có thể làm được một thời gian chờ theo đồng hồ treo tường.

Bộ nhớ tuyến tính của nó có trần cứng, và một guest cấp phát vượt qua sẽ nhận một trap trong khi máy chủ tiếp tục như không. Điều đó tốn 184 đến 196 µs mỗi lần gọi, gấp mười lăm đến mười sáu lần một lần gọi trình thông dịch JavaScript. Đáng trả đúng khi bạn chạy mã mà bạn không hoàn toàn tin, và không thì thôi.

Một luồng chạy guest WASM thông qua một plugin. Plugin là một mô-đun được ký với một bộ mô tả mà trình chỉnh sửa dùng để vẽ hộp thoại của nó, và nó chỉ có quyền truy cập máy chủ khi nó yêu cầu và bạn đồng ý. Bộ nhớ bị giới hạn theo từng nút và thông điệp có thời gian chờ. Guest vượt qua một trong hai sẽ bị trap và đến một nút Catch cùng lý do, mà không kéo theo thứ gì khác. Tất cả nằm trong [Plugin không cần npm](/vi/flow/plugins/), gồm cách tin khóa của nhà phát hành và các lời từ chối nói gì. Node-RED cần npm và cả một bản cài Node.js cho việc này. Flow chạy nó như một tệp được cô lập mà bạn có thể xác minh trước khi nạp.

Một plugin có thể viết bằng Rust, TinyGo, Zig hoặc AssemblyScript thay vì JavaScript. Khi đó phần xử lý tín hiệu mà một luồng OT thực sự cần chạy dưới dạng đã biên dịch, với trần bộ nhớ không thể thương lượng.

ABI của khách gồm ba export, hai trong số đó là móc của bộ cấp phát, và nó nhỏ như vậy là. Mỗi export là bề mặt tấn công và là thêm một điều mà mọi tác giả khách phải làm đúng.

| Export | Chữ ký | Bắt buộc |
|---|---|---|
| `hotloop_flow_process` | `(ptr i32, len i32) -> i64` | có |
| `hotloop_flow_alloc` | `(size i32) -> i32` | có |
| `hotloop_flow_free` | `(ptr i32, size i32)` | không |

Kết quả `i64` đóng gói một độ lệch trong 32 bit cao và một độ dài trong 32 bit thấp. Nó trỏ tới một phản hồi JSON trong bộ nhớ riêng của guest. Mọi thứ đi qua dưới dạng JSON, nên một guest bằng bất kỳ ngôn ngữ nào cũng tạo được nó mà không cần trình biên dịch lược đồ dùng chung.

Các giới hạn nhỏ. Việc này chạy trên phần cứng edge cạnh những luồng thực sự quan trọng, nên một nút cần nhiều hơn phải nói ra:

| Giới hạn | trình thông dịch JavaScript | WASM |
|---|---|---|
| Thời gian chờ mỗi lần gọi | 5 s | 5 s |
| Trần bộ nhớ | không có gì ép buộc được | 16 MiB mỗi nút trừ khi plugin nói khác, tối đa 64 MiB trừ khi bạn nâng `plugins.maxMemoryMiB`, cứng |
| Đầu ra tối đa | 16 MiB | 8 MiB |

Cả hai runtime đều là Go thuần, không có cgo. Kéo vào một phụ thuộc cgo và tệp nhị phân tĩnh cùng ảnh distroless sẽ đi theo nó.

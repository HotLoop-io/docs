---
title: "Flow: đấu nối, xem xét như mã"
description: "Công cụ luồng trực quan cho nhà máy trong một tệp nhị phân Go, mỗi hàng đợi có trần, bản triển khai xem xét được, luồng Node-RED hiện có nạp nguyên vẹn."
---

**Đấu dây cho nhà máy. Xem xét nó như xem xét mã.**

Công cụ luồng của bạn không bao giờ nên là lý do khiến một dây chuyền im lặng. HotLoop Flow là công cụ luồng trực quan viết bằng Go. Bạn đấu nối cảm biến, broker, PLC và cơ sở dữ liệu trên một canvas, và Flow chạy các đường nối đó trong một tệp nhị phân tĩnh. Tệp nhị phân này vừa với một thiết bị giá rẻ. Bộ lập lịch của nó vẫn tiếp tục chạy khi một cảm biến gửi nhanh hơn thứ đọc nó.

## Giải pháp thay thế Node-RED và giải pháp thay thế LabVIEW

### Một giải pháp thay thế Node-RED bạn có thể đưa vào vận hành

Node-RED mọc lan tràn đang tốn kém của bạn. HotLoop đưa chính các kết nối đó vào một hệ thống bạn sở hữu, với 19 driver gốc và HotLoop Glass cho các màn hình. [Dùng thử HotLoop miễn phí](https://hotloop.io/docs/flow/install/).

### HMI Node-RED bạn có thể đưa vào vận hành

Bạn đã xây các luồng. Giờ bạn cần một HMI Node-RED chịu được môi trường sản xuất. HotLoop Glass chính là HMI đó. [Dùng thử HotLoop miễn phí](https://hotloop.io/docs/flow/install/).

### Cùng một việc, trên nhà máy của chính bạn

Bạn muốn công việc của LabVIEW trên sàn nhà máy. HotLoop tương thích với LabVIEW và làm đúng việc đó: kết nối máy, lưu lịch sử và đưa một màn hình lên trình duyệt. [Dùng thử HotLoop miễn phí](https://hotloop.io/docs/flow/install/).

[Giải pháp thay thế Node-RED](https://hotloop.io/node-red-alternative/) giữ nguyên `flows.json` của bạn, còn [giải pháp thay thế LabVIEW](https://hotloop.io/labview-alternative/) bắt đầu từ các VI của bạn trong FlowLab. Cả hai đều đọc nhà máy bạn đang vận hành.

Đây là những gì bạn nhận được trong một đêm tồi tệ:

- **Mỗi hàng đợi có một trần, và Flow đếm mọi thông điệp không vừa.** Một cảm biến nhanh đặt trước một historian chậm sẽ dồn lại, chặn hoặc bỏ theo chính sách bạn chọn. Độ dài hàng đợi, đỉnh cao nhất và số lượng bị bỏ của từng nút hiện trên biểu đồ, nên bạn thấy trước.
- **Khi historian ngừng một giờ, số đọc của bạn chờ trên đĩa.** Đánh dấu một đường nối là bền và, khi nút phía sau ngừng nhận thông điệp, chúng được ghi ra đĩa theo thứ tự. Chúng vẫn còn sau một lệnh `kill -9`. Khi nút còn khỏe, không có gì được ghi. [Lưu rồi chuyển tiếp](/vi/flow/store-and-forward/) đã được kiểm chứng với một InfluxDB thật bị dừng mười phút.
- **Mỗi nút chạy độc lập.** Một goroutine cho mỗi nút, nên một nút Function đang nhai một tải lớn chỉ tốn của bạn một lõi. Trình chỉnh sửa và mọi luồng khác trên thiết bị vẫn tiếp tục chạy.
- **Tệp luồng đọc như mã mà bạn có thể xem xét.** Nó được nạp và lưu từng byte, nên sửa một thuộc tính chỉ là một diff một dòng. Mỗi lần lưu là nguyên tử, với ba bản sao lưu phía sau. Mỗi lần triển khai là [một bản ghi](/vi/flow/deploys/): ai, khi nào, vì sao và các byte chính xác. Hai bản bất kỳ có thể [so sánh từng nút](/vi/flow/deploys/#phần-khác-biệt-đọc-như-một-buổi-review), trong API, trên dòng lệnh và trong `git diff`. Bất kỳ bản nào cũng [khôi phục được](/vi/flow/deploys/#đặt-nó-trở-lại), kể cả thông tin xác thực.
- **Nó khởi động trong trạng thái khóa.** Flow chỉ khởi động khi đã cấu hình xác thực, nên một trình chỉnh sửa mở toang không bao giờ là mặc định. Nút `exec` được giao ở trạng thái tắt, còn các nút tệp bị giới hạn trong thư mục dữ liệu. Thông tin xác thực là AES-256-GCM dưới một khóa Argon2id.

Các luồng Node-RED sẵn có của bạn được nạp nguyên vẹn, nên [nhập vào Flow](/vi/flow/migrating-from-node-red/) cho chúng cùng mức trần, bản triển khai xem xét được và khởi động có khóa. Đấu nối nhà máy, xem xét như mã, và giữ nó chạy qua lúc historian ngừng hoặc khi cảm biến dồn dập.

Bản phát hành hiện tại là `2.23.2`. Image là `ghcr.io/hotloop-io/hotloop-flow:2.23.2` cho amd64 và arm64, kho Helm là `https://hotloop.io/hotloop-flow/`, và [Triển khai Flow](/vi/flow/deploying/) bao gồm Kubernetes, Podman và Quadlet. Nó có 117 loại nút cho thông điệp và 39 cho sơ đồ FlowLab. Dùng tại nhà là miễn phí, cũng như dùng bởi trường học, tổ chức phi lợi nhuận và cơ quan chính phủ. Dùng qua EmberNET, nền tảng triển khai hàng đầu của HotLoop, không bị hạn chế, kể cả dùng cho doanh nghiệp, theo HotLoop Source License Agreement.

## Các con số

Mọi con số bên dưới đều là phép đo tuyệt đối mà bạn có thể lặp lại trên phần cứng của chính mình. Mỗi số chạy ba lần, và khoảng giá trị là thứ được in ra.

| Chỉ số | Kết quả |
|---|---|
| Tệp nhị phân, linux/amd64, tĩnh | **41.7 MB** |
| Image, amd64 | **45.64 MB** |
| Từ lúc khởi động đến khi trả lời yêu cầu đầu tiên | **0.05 s** |
| RSS, khi nhàn rỗi | **16.4 đến 16.7 MiB** |
| RSS, đỉnh dưới tải HTTP bên dưới | **26.4 đến 28.5 MiB** |
| HTTP, luồng năm nút, 8 kết nối | **13.0k đến 15.3k req/s** |
| Độ trễ HTTP p50 / p99 | **0.39 đến 0.41 ms / 1.78 đến 4.03 ms** |
| Engine, chuỗi năm nút, không có I/O | **2.20 đến 3.11 µs mỗi thông điệp**, cấp phát 3.9 KB |

Hàng HTTP đi qua toàn bộ ngăn xếp HTTP, vì đó là thứ mà một máy khách của luồng bạn nhìn thấy. Khi bão hòa, mọi runtime đều xếp hàng và hàng đợi quyết định phần đuôi, nên p99 dao động nhiều hơn p50 giữa các lần chạy.

### Kết quả trên bo mạch ARM64 giá rẻ

Cùng một luồng và cùng các lệnh đã được chạy vào 2026-10-22 trên một bo mạch ARM giá rẻ (8 GB, bốn lõi Cortex-A76) với xung nhịp giới hạn ở 2.0 GHz. Bo mạch chạy ảnh arm64 đã phát hành `2.2.0` dưới dạng pod, một mình trên nút ngoài các dịch vụ của cụm. Mỗi kết quả là ba lần chạy, kèm khoảng giá trị được in ra.

| Chỉ số | Kết quả |
|---|---|
| Từ lúc khởi động đến khi trả lời yêu cầu đầu tiên | **0.10 đến 0.46 s** |
| RSS, khi nhàn rỗi | **88.0 đến 88.3 MiB** |
| RSS, đỉnh dưới tải HTTP | **40.3 đến 40.5 MiB** |
| HTTP, luồng năm nút, 8 kết nối, 30 s | **13.2k đến 13.4k req/s** |
| Độ trễ HTTP p50 / p99 | **0.48 ms / 2.72 đến 2.78 ms** |
| Engine, chuỗi năm nút, không có I/O | **7.74 đến 8.15 µs mỗi thông điệp**, cấp phát 4.0 KB |
| HTTP, cùng lệnh giữ trong 600 s | **11.4k req/s**, p50 0.58 ms, p99 3.00 ms |

Giữ ở tải tối đa trong 600 giây, bo mạch vẫn phục vụ 11.4k yêu cầu mỗi giây. Nó chạm ngưỡng nhiệt mềm trong chưa đầy một phút và giảm xung nhịp từ khoảng phút thứ hai. Phần còn lại nó chạy ở 83 đến 86 C với xung nhịp 1.5 đến 1.7 GHz. [Trang benchmark](/vi/flow/benchmarks/#kết-quả-trên-bo-mạch-arm64-giá-rẻ) có toàn bộ lần chạy trên bo mạch.

[Trang benchmark](/vi/flow/benchmarks/) có phương pháp và các giới hạn đã đo.

Bạn dùng nó ở nhà máy? [Dùng HotLoop trong doanh nghiệp](/vi/business/) nói về giấy phép và cách liên hệ với chúng tôi.

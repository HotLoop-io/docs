---
title: "Thiết bị Shelly"
description: "Thêm Shelly của bất kỳ thế hệ nào bằng địa chỉ. Mọi công tắc, đèn, cửa cuốn, đầu vào, đồng hồ đo và cảm biến đều thành tag, không qua đám mây."
---

Cắm một Shelly và cho HotLoop biết địa chỉ của nó. Mọi công tắc, đèn, cửa cuốn, đầu vào, đồng hồ đo điện và cảm biến mà nó có đều hiện ra như một tag. Không có broker và không có đám mây ở giữa. Bật tắt một rơ-le ở tường và HotLoop biết ngay trong cùng khoảnh khắc.

Mọi thế hệ đều dùng được. Thiết bị Gen2, Gen3 và Gen4 nói chuyện bằng kết nối gốc của HotLoop (một lệnh gọi HTTP và một websocket trực tiếp). Thiết bị Gen1 ban đầu được đọc qua giao diện HTTP riêng của chúng. Điều đó gồm Shelly 1, 1PM, 2.5, Plug S, Dimmer và phần còn lại của dòng đầu tiên.

## Thêm một thiết bị

1. Thêm một thiết bị với giao thức `shelly` và tên máy chủ hoặc địa chỉ IP của Shelly.
2. Nếu bạn đã đặt đăng nhập, hãy đưa `{"password":"..."}` vào tùy chọn của thiết bị. Người dùng là `admin`. Thiết bị Gen2 trở lên trả lời bằng đăng nhập digest riêng, còn thiết bị Gen1 bằng Basic.
3. Các tag tự được thêm ở lần thăm dò tiếp theo. Không có gì được phép ghi cho đến khi một người cho phép.

## Những gì bạn nhận được

| Thành phần | Tag |
|---|---|
| Công tắc (Gen2+) | `switch:0.output`, `.apower`, `.voltage`, `.current`, `.freq`, `.pf`, `.aenergy.total`, `.temperature.tC` |
| Rơ-le (Gen1) | `relay:0.output`, `.overpower` |
| Đồng hồ đo điện | `meter:0.power`, `.total` (Gen1), `pm1:0.apower` và `em:0.total_act_power` (Gen2+), `emeter:0.power` cho EM hoặc 3EM Gen1 |
| Đèn và bộ điều sáng | `light:0.output`, `.brightness` |
| Cửa cuốn hoặc mành | `cover:0.current_pos` (Gen2+), `roller:0.current_pos` (Gen1) |
| Đầu vào | `input:0.state`, và `event_cnt` trên Gen1 |
| Cảm biến | `temperature`, `humidity`, `illuminance`, `smoke`, `flood`, mức pin |
| Bản thân thiết bị | `sys.uptime`, `wifi.rssi` |

Trường nào thiết bị không gửi sẽ không thành tag. Vì vậy một Shelly không có đồng hồ đo điện thì không có tag công suất.

Bộ đếm năng lượng của thiết bị Gen1 (đếm theo watt-phút) được đưa ra bằng Wh như mọi bộ đếm khác.

## Điều khiển

Cho phép ghi một tag và HotLoop gửi lệnh qua Safe writes như mọi lần ghi khác. Điều đó gồm `output` của công tắc hoặc rơ-le, và `output` và `brightness` của đèn. Nó cũng gồm `current_pos` của cửa cuốn và giá trị đặt của bộ điều nhiệt. Giá trị mà thiết bị sẽ từ chối (độ sáng 140) bị từ chối trước khi gửi đi.

## Ngay khoảnh khắc nó xảy ra

Shelly Gen2 trở lên giữ một websocket mở tới HotLoop. Thay đổi ở bất kỳ thành phần nào tới tag ngay lập tức. Một lần nhấn nút ("input:0 double push") nằm trong nhật ký dưới thiết bị. Khi websocket còn sống thì lần thăm dò định kỳ không tốn gì của Shelly. Nếu websocket rớt, HotLoop đọc thiết bị qua HTTP cho đến khi nó trở lại. Vì vậy tag không bao giờ cũ đi vì một lý do không ai thấy.

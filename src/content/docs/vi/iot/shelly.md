---
title: "Thiết bị Shelly"
description: "Thêm Shelly của bất kỳ thế hệ nào bằng địa chỉ. Mọi công tắc, đèn, cửa cuốn, đầu vào, đồng hồ đo và cảm biến đều thành tag, không qua đám mây."
---

Cắm một chiếc Shelly vào và đưa cho HotLoop địa chỉ của nó. Mọi công tắc, đèn, rèm cuốn, đầu vào, đồng hồ đo công suất và cảm biến mà nó có đều hiện ra dưới dạng tag. Không có broker và không có đám mây ở giữa. Bạn gạt một rơ-le ở tường và HotLoop thấy ngay trong cùng khoảnh khắc.

Mọi thế hệ đều dùng được. Thiết bị Gen2, Gen3 và Gen4 nói kết nối gốc của HotLoop, gồm một lệnh gọi HTTP và một websocket trực tiếp. Thiết bị Gen1 ban đầu được đọc qua giao diện HTTP của chính chúng. Điều đó gồm Shelly 1, 1PM, 2.5, Plug S, Dimmer và phần còn lại của dòng đầu tiên.

## Thêm một chiếc Shelly trong ba bước

1. Thêm một thiết bị với giao thức `shelly` và tên máy chủ hoặc địa chỉ IP của Shelly.
2. Nếu bạn đã đặt đăng nhập cho nó, hãy đưa `{"password":"..."}` vào tùy chọn thiết bị. Người dùng là `admin`. Thiết bị Gen2 trở lên được trả lời bằng đăng nhập digest riêng của nó, và thiết bị Gen1 bằng Basic.
3. Các tag tự thêm vào ở lần polling kế tiếp. Không gì được kích hoạt để ghi cho đến khi có người kích hoạt.

## Mỗi thành phần trở thành các tag bạn mong đợi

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

Bộ đếm năng lượng từ thiết bị Gen1, vốn đếm Watt-phút, được đưa ra bằng Wh như mọi bộ đếm khác.

## Kích hoạt một tag và HotLoop gửi lệnh qua Safe writes

Kích hoạt một tag để ghi và HotLoop gửi lệnh qua Safe writes như mọi lệnh ghi khác. Điều đó gồm `output` của công tắc hoặc rơ-le và `output` cùng `brightness` của đèn. Nó gồm `current_pos` của cover và mục tiêu của bộ điều nhiệt. Ghi một giá trị mà thiết bị sẽ từ chối, như độ sáng 140, bị từ chối trước khi đi ra.

## Thay đổi đến tag ngay lúc nó xảy ra

Shelly Gen2 trở lên giữ một websocket mở tới HotLoop. Thay đổi ở bất kỳ thành phần nào tới tag ngay lập tức. Một lần nhấn nút ("input:0 double push") nằm trong nhật ký dưới thiết bị. Khi websocket còn sống thì lần thăm dò định kỳ không tốn gì của Shelly. Nếu websocket rớt, HotLoop đọc thiết bị qua HTTP cho đến khi nó trở lại. Vì vậy tag không bao giờ cũ đi vì một lý do không ai thấy.

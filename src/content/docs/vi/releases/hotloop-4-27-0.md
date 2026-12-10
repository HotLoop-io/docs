---
title: "Ghi chú phát hành: HotLoop core 4.27.0"
description: "HotLoop core 4.27.0 có gì mới, điều gì thay đổi khi nâng cấp và nên đọc gì trước khi đụng vào một nhà máy đang chạy."
sidebar:
  label: "4.27.0"
---

Một ngôi nhà có người ở trong. 4.27.0 thêm các vai trò hộ gia đình (adult, kid và guest). Nó thêm các lệnh gọi mà trợ lý giọng nói thực hiện với tư cách người đã nói. Nó thêm hiện diện, để điện thoại cho biết người của nó đang ở đâu. Các thẻ Glass chọn tag từ một cây tag. Historian InfluxDB được đặt từ chart. Chart nhận các sidecar.

## Có gì thay đổi

- **Vai trò hộ gia đình.** kid điều khiển đèn, quạt và công tắc và đọc các phòng. guest điều khiển đèn. adult làm những gì operator làm và thấy hộ gia đình đang ở đâu.
- **Lệnh gọi với tư cách người đã nói.** Trợ lý giọng nói hành động thay một người với quyền của người đó, và tên họ nằm trong kiểm toán.
- **Hiện diện.** Các thực thể `person` và `zone` đi theo từng điện thoại, cho các quy tắc như "khi Kim về nhà".
- **Cây tag trên các thẻ Glass.** Các thẻ giá trị, đồng hồ đo, điểm đặt và xu hướng liên kết với một tag bằng cách chọn nó.
- **InfluxDB từ chart, và đường dẫn cây làm tag `uns`.**
- **Sidecar trong chart.** `extraContainers`, `extraVolumes` và `shareProcessNamespace`.

## Thay đổi API

Các tuyến mới: `GET /api/presence`, `PUT /api/presence/zones`, `PUT /api/presence/persons` và `POST /api/presence/report`. Các quyền mới: `presence.read`, `presence.report`, `presence.write`, `users.actas` và `values.write.<domain>`. Xem [API HTTP](/vi/iot/api/).

## Nâng cấp từ 4.26.5

Chỉ cần `helm upgrade` bình thường. Không migration, không secret mới, không đổi mặc định nào cho tài khoản hiện có.

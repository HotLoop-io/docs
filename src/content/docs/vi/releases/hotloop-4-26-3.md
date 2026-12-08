---
title: "Ghi chú phát hành: HotLoop core 4.26.3"
description: "HotLoop core 4.26.3 có gì mới, điều gì thay đổi khi nâng cấp và nên đọc gì trước khi đụng vào một nhà máy đang chạy."
sidebar:
  label: "4.26.3"
---

4.26.3 mang theo 4.26.2, 4.26.1 và 4.26.0 cùng mọi thứ trong chúng, vì không bản nào trong ba bản đó lên được `:stable`, và sửa phần thiết lập kiểm thử đã chặn 4.26.2 trước khi nó được phát hành.

## Có gì thay đổi

- **Các tính năng năng lượng, camera, radio, giao thức và historian** của 4.26.0, 4.26.1 và 4.26.2 có mặt ở đây: nhập bản sao lưu nhà thông minh và gói nhà, đồng hồ năng lượng, ghi hình camera, trình hướng dẫn Matter, Thread, Zigbee và Z-Wave, thư viện giao thức được ký với Draft with AI, khám phá bộ chuyển đổi nối tiếp, AWS IoT Core qua TLS hai chiều, và các historian Event Hubs, Fabric và S3.

## Nâng cấp từ 4.25.7

Một `helm upgrade` đơn giản. Các migration từ `0033` đến `0036` chỉ thêm vào. Không có secret mới, không có giá trị mặc định nào bị đổi.

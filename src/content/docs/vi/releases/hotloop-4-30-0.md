---
title: "Ghi chú phát hành: HotLoop core 4.30.0"
description: "HotLoop core 4.30.0 có gì mới, điều gì thay đổi khi nâng cấp và nên đọc gì trước khi đụng vào một nhà máy đang chạy."
sidebar:
  label: "4.30.0"
---

Mang theo bộ lưu lịch sử cũ, đăng nhập Kafka theo đúng cách broker của một nhà máy thực sự muốn, và nói chuyện đúng cách với MQTT Engine của Ignition.

- **Nhập một bộ lưu lịch sử cũ.** Settings, Import history, hoặc `POST /api/import/history`. Nó đọc các bảng lịch sử SQL của Ignition, line protocol của InfluxDB và CSV có chú thích, các giá trị đã ghi của PI Web API, các bản xuất của AVEVA Historian và PI, và mọi CSV, dài hay rộng. Xu hướng chạy tiếp qua chỗ nối, một báo cáo bao trọn cả năm, và không ai phải giữ máy chủ cũ để tra cứu. Giờ không có múi giờ được đọc theo múi giờ bạn đưa ra, vì bản xuất của một bộ lưu lịch sử cũ gần như luôn là giờ địa phương, và lần nhập cho bạn biết giá trị đầu tiên và cuối cùng để đối chiếu với xu hướng cũ. Xem docs/HISTORIAN-IMPORT.md.
- **Kafka đăng nhập như broker của một nhà máy.** Đích lưu lịch sử Kafka giờ nhận chứng chỉ máy khách (TLS hai chiều), Kerberos với mật khẩu hoặc keytab, hoặc token OAuth, và ghi qua một schema registry với Avro, JSON Schema hoặc Protobuf. Bí mật được niêm phong và không bao giờ đọc ngược lại. Một broker từ chối bạn sẽ hiện là ngừng hoạt động bằng chính lời của nó. Xem [Đích lưu lịch sử](/vi/iot/historian-targets/#kafka-api-luồng-sự-kiện).
- **Bộ phát hành edge nói được MQTT Engine.** Các chỉ số có kiểu với đơn vị và phạm vi, các lần ghi của một host đi qua cùng cổng ghi như mọi lần ghi khác, và rebirth được khai báo. Tôi đã chạy nó với MQTT Engine trên Ignition, và những gì một host thấy là những gì một người thấy.
- **Kiểm thử không cần internet.** Bài kiểm thử danh mục giao thức đọc một ảnh chụp phục vụ tại chỗ chứ không phải 26 gói từ hotloop.io, và bài kiểm thử sổ nhật ký phân trang cho tới khi hết.
- **Nâng cấp từ 4.29.0.** Một lệnh `helm upgrade` bình thường. Không di chuyển dữ liệu và không bí mật mới.

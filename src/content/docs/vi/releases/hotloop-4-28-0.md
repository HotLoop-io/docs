---
title: "Ghi chú phát hành: HotLoop core 4.28.0"
description: "HotLoop core 4.28.0 có gì mới, điều gì thay đổi khi nâng cấp và nên đọc gì trước khi đụng vào một nhà máy đang chạy."
sidebar:
  label: "4.28.0"
---

Không gian tên hợp nhất. Trình thiết kế không gian tên của EmberCORE lưu một mô hình của nhà máy (doanh nghiệp, địa điểm, khu vực, dây chuyền và ô) và gửi nó tới mọi HotLoop của tenant. Một nút edge có mô hình sẽ đặt tên cho mỗi thẻ nó đặt theo địa chỉ của thẻ trên cây và mang theo đơn vị và chất lượng của thẻ, nên broker, lịch sử và Glass gọi một điểm bằng cùng một tên. Trình lưu lịch sử InfluxDB ghi địa chỉ đó thành thẻ `uns` bên cạnh `device_id` và `tag_name`.

- **Không có gì để bật.** Một nút không được gửi mô hình sẽ phát hành y như trước. Một mô hình không phân tích được sẽ bị bỏ qua và ghi nhật ký, còn một thông điệp retained rỗng sẽ gỡ mô hình đi.
- **Mô hình đến từ đâu.** EmberCORE phát hành nó dạng retained tại `<tenant>/_uns/model`; nút đăng ký khi kết nối, nên nút khởi động lại nhận ngay mô hình cuối cùng. Các thẻ được đặt theo các ràng buộc mà trình thiết kế lưu, viết dưới dạng bộ lọc `device/tag`.
- **Máy chủ OPC UA khởi động lại gọn gàng.** Nó giải phóng cổng trước khi Stop trả về, nên khởi động lại trên cùng cổng không còn lỗi address already in use.
- **Nâng cấp từ 4.27.1.** Một lệnh `helm upgrade` bình thường. Không di chuyển dữ liệu, không bí mật mới, không đổi API. Xem [Edge publish](/vi/edge/edge-publish/).

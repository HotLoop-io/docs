---
title: "Ghi chú phát hành: HotLoop core 4.25.5"
description: "HotLoop core 4.25.5 có gì mới, điều gì thay đổi khi nâng cấp và nên đọc gì trước khi đụng vào một nhà máy đang chạy."
sidebar:
  label: "4.25.5"
---

Một panel PC mở màn hình Glass của nó trong vài giây ở nhà máy có chín mươi màn hình, một màn hình vừa khít với màn hình hiển thị cùng thanh dưới cùng nguyên vẹn, và một lần khởi động lại không còn phải chờ một client MQTT lạc.

## Có gì thay đổi

- **Panel PC mở màn hình của nó nhanh.** Một nhà máy có chín mươi màn hình tạo ra một danh sách 17 MB mà mọi trang đều đọc để vẽ bộ chuyển màn hình rồi giữ lại cho trường hợp mất kết nối. Danh sách của bộ chuyển giờ không mang thẻ của màn hình nào, nên một bảng đọc màn hình mà nó nêu tên cùng vài kilobyte, và một panel PC không giữ gì cho trường hợp mất kết nối, vì nó không có kết nối nào để mất.
- **Màn hình vừa khít với màn hình hiển thị.** Trên panel PC, trang được co giãn cho vừa bên trong màn hình hiển thị, căn giữa, nên thanh nút ở phía dưới không bao giờ bị cắt, dù ở 1920 nhân 1080 hay kích thước nào khác.
- **Broker tích hợp dừng gọn gàng.** Một client kết nối khi broker đang dừng giờ cũng bị ngắt, nên một lần khởi động lại hay nâng cấp không phải chờ nó.

## Nâng cấp từ 4.25.3

Chỉ cần một `helm upgrade`. Không có migration, không có secret mới, không có giá trị mặc định nào thay đổi.

---
title: "Ghi chú phát hành: HotLoop core 4.32.10"
description: "HotLoop core 4.32.10 có gì mới, điều gì thay đổi khi nâng cấp và nên đọc gì trước khi đụng vào một nhà máy đang chạy."
sidebar:
  label: "4.32.10"
---

Một báo động trên cụm của tenant tới điện thoại. Khi EmberNet đã tạo định danh Flux của bản phát hành, HotLoop chạy đường hầm Flux riêng của EmberNet cạnh ứng dụng, và kênh tin nhắn văn bản gọi hệ thống điện thoại của bạn qua đó, với địa chỉ được điền sẵn. Không có gì phải nối thủ công.

Một bản cài không có định danh Flux khởi động và chạy y như trước, không có đường hầm và không có tin nhắn. Đường hầm chỉ xuất hiện khi có định danh.

Nâng cấp bằng một lệnh `helm upgrade` bình thường. Không di chuyển dữ liệu và không bí mật mới.

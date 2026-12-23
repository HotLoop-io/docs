---
title: "Ghi chú phát hành: HotLoop core 4.31.2"
description: "HotLoop core 4.31.2 có gì mới, điều gì thay đổi khi nâng cấp và nên đọc gì trước khi đụng vào một nhà máy đang chạy."
sidebar:
  label: "4.31.2"
---

Một lần cập nhật không còn bị treo ở chính hook chụp ảnh của nó.

- **Cập nhật hoàn tất.** Job chụp ảnh trước khi nâng cấp không tới được cơ sở dữ liệu qua chính sách mạng của chart, nên nó chờ và giữ lần cập nhật lại. Các chart của Gateway, Edge và IoT giờ cho nó đi qua.
- **Nâng cấp từ 4.31.1.** Một lệnh `helm upgrade` bình thường trên chart bạn đã cài. Không di chuyển dữ liệu và không bí mật mới.

Ghi chú đầy đủ nằm trong README.

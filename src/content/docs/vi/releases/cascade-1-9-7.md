---
title: "Ghi chú phát hành: HotLoop Cascade 1.9.7"
description: "HotLoop Cascade 1.9.7 có gì, điều gì thay đổi khi nâng cấp và nên đọc gì trước khi động vào một nhà máy đang chạy."
sidebar:
  label: "1.9.7"
---

## Đây là gì

1.9.7 là 1.9.6 chạy cả trên arm64. Giờ mọi hộp arm nhận được những gì hộp amd64 đã có. Cascade mở trong bảng điều khiển EmberNET với phiên đăng nhập sẵn có, nên không ai phải nhập mật khẩu hai lần.

## Nâng cấp, và quay lại

Không di chuyển dữ liệu. `helm upgrade` lên 1.9.7, hoặc để `:stable` cuốn các đơn vị Quadlet. Quay lại 1.9.6 là an toàn, vì cơ sở dữ liệu không đổi.

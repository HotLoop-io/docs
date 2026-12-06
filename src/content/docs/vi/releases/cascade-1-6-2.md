---
title: "Ghi chú phát hành: HotLoop Cascade 1.6.2"
description: "HotLoop Cascade 1.6.2 có gì, điều gì thay đổi khi nâng cấp và nên đọc gì trước khi động vào một nhà máy đang chạy."
sidebar:
  label: "1.6.2"
---

## Đây là gì

1.6.2 đặt cho hai thứ trong Cascade những cái tên mà HotLoop dùng ở mọi nơi. Nơi lưu các đăng nhập, khóa và token đã lưu của bạn là Credential vault, trong menu và trên trang của nó. Lớp kiểm tra mà mọi lần ghi vào nhà máy phải đi qua là Safe writes, trong phần trợ giúp của bước ghi HotLoop và trong những gì máy chủ MCP nói với một tác tử. Cả mười bốn ngôn ngữ đều nói như vậy, còn bộ máy, API, định dạng tệp và mọi cài đặt đều như 1.6.1.

## Nâng cấp, và quay lại

Không có migration. Chạy `helm upgrade` lên 1.6.2, hoặc để `:stable` cập nhật các unit Quadlet. Đặt lại 1.6.1 là an toàn, vì không có gì trong cơ sở dữ liệu thay đổi.

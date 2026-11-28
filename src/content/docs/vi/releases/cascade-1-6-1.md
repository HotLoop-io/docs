---
title: "Ghi chú phát hành: HotLoop Cascade 1.6.1"
description: "HotLoop Cascade 1.6.1 có gì, điều gì thay đổi khi nâng cấp và nên đọc gì trước khi động vào một nhà máy đang chạy."
sidebar:
  label: "1.6.1"
---

## Đây là gì

1.6.1 là 1.6.0 chạy được cả trên arm64. Raspberry Pi và mọi máy arm khác giờ nhận được bản phát hành mà máy amd64 đã có. Mã là của 1.6.0, chart chỉ đổi phiên bản, và mọi cài đặt, route, màn hình và công cụ đều là những gì 1.6.0 có, gồm cả phê duyệt, các bước AI, Git, các phiên bản được bảo vệ và các trình kết nối.

## Nâng cấp, và quay lại

Không có migration. Chạy `helm upgrade` lên 1.6.1, hoặc để `:stable` cập nhật các unit Quadlet. Đặt lại 1.6.0 là an toàn, vì không có gì trong cơ sở dữ liệu thay đổi.

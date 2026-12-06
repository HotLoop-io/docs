---
title: "Ghi chú phát hành: HotLoop Cascade 1.6.3"
description: "HotLoop Cascade 1.6.3 có gì, điều gì thay đổi khi nâng cấp và nên đọc gì trước khi động vào một nhà máy đang chạy."
sidebar:
  label: "1.6.3"
---

## Đây là gì

1.6.3 là 1.6.2 trên cả arm64. Raspberry Pi và mọi máy arm khác giờ nhận được bản phát hành mà các máy amd64 đã có, với Credential vault và Safe writes được gọi tên trên mọi màn hình và bằng mọi ngôn ngữ. Mã là của 1.6.2, chart chỉ đổi phiên bản của nó, và mọi cài đặt, tuyến, màn hình và công cụ đều là những gì 1.6.2 có.

## Nâng cấp, và quay lại

Không có migration. Chạy `helm upgrade` lên 1.6.3, hoặc để `:stable` cập nhật các unit Quadlet. Đặt lại 1.6.2 là an toàn, vì không có gì trong cơ sở dữ liệu thay đổi.

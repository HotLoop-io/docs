---
title: "Ghi chú phát hành: HotLoop Cascade 1.7.3"
description: "HotLoop Cascade 1.7.3 có gì, điều gì thay đổi khi nâng cấp và nên đọc gì trước khi động vào một nhà máy đang chạy."
sidebar:
  label: "1.7.3"
---

## Đây là gì

1.7.3 là 1.7.1 trên cả arm64. Raspberry Pi và mọi hộp arm khác giờ nhận bản phát hành mà các hộp amd64 đã có, với Cascade làm máy khách MCP: các bước tác tử dùng công cụ của máy chủ MCP bạn thêm, sự phê duyệt của một người trước các công cụ bạn chọn, và bước MCP: call a tool. Mã là của 1.7.1, chart chỉ đổi phiên bản, và mọi cài đặt, tuyến, màn hình và công cụ đều là của 1.7.1.

## Nâng cấp, và quay lại

Không di chuyển dữ liệu. `helm upgrade` lên 1.7.3, hoặc để `:stable` cuốn các đơn vị Quadlet. Quay lại 1.7.1 là an toàn, vì cơ sở dữ liệu không đổi.

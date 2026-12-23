---
title: "Ghi chú phát hành: HotLoop Cascade 1.8.2"
description: "HotLoop Cascade 1.8.2 có gì, điều gì thay đổi khi nâng cấp và nên đọc gì trước khi động vào một nhà máy đang chạy."
sidebar:
  label: "1.8.2"
---

## Đây là gì

1.8.2 là 1.8.1 trên cả arm64. Raspberry Pi và mọi hộp arm khác giờ nhận bản phát hành mà các hộp amd64 đã có: máy khách MCP đưa ra ML-KEM-1024 với P-384 làm trao đổi hậu lượng tử duy nhất.

## Nâng cấp, và quay lại

Không di chuyển dữ liệu. `helm upgrade` lên 1.8.2, hoặc để `:stable` cuốn các đơn vị Quadlet. Quay lại 1.8.1 là an toàn, vì cơ sở dữ liệu không đổi.

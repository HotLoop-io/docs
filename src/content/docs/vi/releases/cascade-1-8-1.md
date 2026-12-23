---
title: "Ghi chú phát hành: HotLoop Cascade 1.8.1"
description: "HotLoop Cascade 1.8.1 có gì, điều gì thay đổi khi nâng cấp và nên đọc gì trước khi động vào một nhà máy đang chạy."
sidebar:
  label: "1.8.1"
---

## Đây là gì

1.8.1 làm các kết nối của máy khách MCP mạnh hết mức có thể. Khi một workflow gọi một máy chủ MCP khác qua TLS, Cascade giờ đưa ra ML-KEM-1024 với P-384 làm trao đổi khóa hậu lượng tử và bỏ các bản lai nhỏ hơn, nên một máy chủ hoặc đáp ứng trao đổi mạnh nhất hoặc kết nối dùng các đường cong cổ điển. Trang MCP nói điều tương tự.

## Nâng cấp, và quay lại

Không di chuyển dữ liệu. `helm upgrade` lên 1.8.1, hoặc để `:stable` cuốn các đơn vị Quadlet. Quay lại 1.8.0 là an toàn, vì cơ sở dữ liệu không đổi.

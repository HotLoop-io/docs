---
title: "Ghi chú phát hành HotLoop for CODESYS 0.3.13"
description: "Chart bao HotLoop 4.27.1. Volume bản ghi camera gắn vào bộ lưu trữ riêng của nút. Các image có amd64, arm64 và arm/v7."
sidebar:
  label: "0.3.13"
---

## Có gì thay đổi

- Chart bao HotLoop 4.27.1, ba phiên bản phụ sau 0.3.12.

- Năm volume gắn vào local-path mà không cần đặt gì: cơ sở dữ liệu, chứng chỉ OPC UA, hàng đợi chuyển tiếp, các bản sao lưu và các bản ghi camera.

- Image của HotLoop có amd64, arm64 và arm/v7.

HotLoop 4.27.1 đến với nút CODESYS của bạn cùng các bản ghi camera. Chúng gắn vào bộ lưu trữ riêng của nút như bốn volume còn lại, nên không có gì phải chờ một lớp lưu trữ mà chưa ai tạo.

0.3.13 đã được cài trên một cụm thật, bên cạnh một runtime CODESYS thật trong mạng của nút. Provisioner đã tạo thiết bị, cảnh báo và màn hình của nó mà không cần thao tác thủ công. Các biến của PLC đọc tốt, và cả hai pod cùng runtime tự quay lại sau khi bị xóa.

Cài từ hotloop.io/hotloop-codesys/ hoặc từ EmberCORE App Store.

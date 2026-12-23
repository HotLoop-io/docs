---
title: "Ghi chú phát hành HotLoop for CODESYS 0.3.11"
description: "Máy chủ OPC UA, store and forward, broker MQTT và sao lưu đã bật. Một SCADA, một host Sparkplug và một bản sao lưu hằng ngày chạy ngay khi cài."
sidebar:
  label: "0.3.11"
---

## Có gì thay đổi

- Máy chủ OPC UA đã bật. Một SCADA, một HMI hay một historian đọc tag của HotLoop, và dashboard EmberNet đọc tình trạng của hộp. Cần đăng nhập, không có phiên ẩn danh.

- Store and forward đã bật. Cho nó một host Sparkplug và mọi lần đọc được giữ trên đĩa trong lúc host vắng mặt. Chúng được gửi theo thứ tự khi host trở lại.

- Broker MQTT đã bật, sẵn sàng cho các đăng nhập bạn tạo trong HotLoop.

- Sao lưu đã bật: một ảnh chụp mỗi 24 giờ trên volume riêng của chart, giữ 7 bản gần nhất.

- Cài nó từ hotloop.io/hotloop-codesys/ hoặc từ EmberCORE App Store. Nâng cấp từ 0.3.10 giữ nguyên cơ sở dữ liệu của bạn.

Chia sẻ những gì HotLoop đọc với SCADA, host Sparkplug và bản sao lưu hằng ngày của bạn. Không có gì phải đặt. 0.3.11 bật bốn phần mà một nhà máy dùng. Mỗi phần chạy ngay khi bạn cài chart.

Nó được cài trên một cụm thật cạnh một runtime CODESYS thật. Mọi pod khởi động sẵn sàng. Một client đăng nhập vào máy chủ OPC UA và đọc các tag. Broker từ chối một client không đăng nhập và cho một client có đăng nhập xuất bản và nhận. Một bản sao lưu được ghi, và store and forward giữ hàng đợi của nó trên đĩa trong lúc host vắng mặt. Nâng cấp từ 0.3.10 giữ cơ sở dữ liệu và khởi động cả bốn.

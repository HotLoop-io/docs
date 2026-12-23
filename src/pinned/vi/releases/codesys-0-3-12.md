---
title: "Ghi chú phát hành HotLoop for CODESYS 0.3.12"
description: "Chart bao HotLoop 4.24.7. HotLoop chạy trên mạng riêng của node. OPC UA ở cổng 4840 mà không cần đặt gì."
sidebar:
  label: "0.3.12"
---

## Có gì thay đổi

- Chart bao HotLoop 4.24.7. Mỗi tính năng có một tên. Service OPC UA ở cổng 4840.

- HotLoop mặc định chạy trên mạng riêng của node. Nó nghe multicast của publisher OPC UA PubSub trên các card của node.

- Máy chủ OPC UA lắng nghe ở 4850 và Service công bố 4840. Runtime giữ 4840 riêng của nó trên node.

- Các kênh Gotify và Discord đã bật, và pod không còn chờ một secret chưa ai tạo.

Runtime của bạn giữ 4840 riêng của nó trên node. Các client của bạn đọc biến của PLC qua Service của HotLoop ở 4840. HotLoop nghe multicast của publisher trên các card riêng của node.

0.3.12 được cài trên một cụm thật cạnh một runtime CODESYS thật trên mạng của node. Provisioner tạo thiết bị, alarm và màn hình của nó mà không cần thao tác tay. Một client đọc biến của PLC qua Service ở 4840. Broker, sao lưu và store and forward chạy không cần khởi động lại. Máy chủ OPC UA riêng của runtime trả lời trên 4840 của node suốt thời gian đó.

Cài nó từ hotloop.io/hotloop-codesys/ hoặc từ EmberCORE App Store. Đã có broker chạy ở 1883? Hãy đặt thêm `hotloop-edge.broker.port` sang một cổng trống.

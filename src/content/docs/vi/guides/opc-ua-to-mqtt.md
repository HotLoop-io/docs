---
title: "Cổng OPC UA sang MQTT dạng Sparkplug B"
description: "Biến máy chủ OPC UA thành MQTT Sparkplug B và cấp lại dưới dạng OPC UA, bằng cổng đăng ký nhận dữ liệu, không thăm dò. Miễn phí, không cần khóa giấy phép."
sidebar:
  label: "OPC UA sang MQTT"
---

Máy của bạn chạy một máy chủ OPC UA, còn phần còn lại của nhà máy muốn nhận các giá trị đó qua MQTT. HotLoop đăng ký nhận dữ liệu từ máy chủ, phát hành lại từng giá trị dưới dạng Sparkplug B và cấp lại dưới dạng OPC UA.

Hai mươi trình điều khiển gốc đưa OPC UA, Modbus và Sparkplug B vào một không gian tên do bạn sở hữu. Miễn phí, không cần khóa giấy phép. [Thiết lập bản demo miễn phí](https://hotloop.io/free-demo/) trên chính máy chủ OPC UA của bạn.

## Giữ OPC UA PubSub trong cùng một luồng với phần còn lại của nhà máy

OPC UA PubSub nhập vào cùng một luồng với mọi trình điều khiển khác, nên một không gian tên duy nhất mang cả nhà máy. [Thiết lập bản demo miễn phí](https://hotloop.io/free-demo/).

## Trỏ Relay tới máy chủ và đọc nút đầu tiên

Ghi tên máy chủ và các id của nút vào một tệp thiết bị, và Relay sẽ đọc chúng.

```json
{
  "devices": [
    {
      "id": "press-01",
      "name": "Press 1",
      "protocol": "opcua",
      "address": "opc.tcp://press-01.local:4840",
      "enabled": true,
      "pollIntervalMs": 1000
    }
  ],
  "tags": [
    {
      "deviceId": "press-01",
      "name": "Zone1_Temp",
      "address": "ns=2;s=Zone1.Temp",
      "dataType": "float",
      "enabled": true
    }
  ]
}
```

[Cài Relay](/vi/relay/install/) bằng Helm hoặc Podman Quadlet và khai báo broker cùng nhóm của bạn. Các tag sẽ xuất hiện như một nút edge Sparkplug B.

## Để máy chủ đẩy mọi thay đổi thay vì hỏi lại ở mỗi lần quét

Trình điều khiển OPC UA yêu cầu máy chủ gửi giá trị khi nó thay đổi. Máy chủ tự đặt tốc độ mà nó duy trì được, nên không có lần quét nào lặp lại cùng một câu hỏi.

Máy chủ từ chối đăng ký sẽ được đọc theo lô, và thiết bị vẫn tiếp tục chạy. Nếu một đăng ký không gửi gì, trình điều khiển đọc cho đến khi thiết bị kết nối lại. Lần phát hành đầu tiên bị mất không bao giờ để giá trị đặt ở trạng thái bad.

## Kết nối tới máy chủ bảo mật bằng tên người dùng và mật khẩu

Trình điều khiển đã chạy với Ignition 8.3.9 theo cả hai chiều, dùng tên người dùng và mật khẩu qua kênh bảo mật. Chứng chỉ và kho tin cậy của máy chủ bảo mật nằm trong volume dữ liệu của relay và vẫn còn khi pod di chuyển. [Trang giao thức](/vi/iot/protocols/#opc-ua) liệt kê mọi thứ khác mà nó đã chạy cùng.

## Cấp lại các giá trị cho SCADA dưới dạng OPC UA

HotLoop Edge và Gateway tự chạy một [máy chủ OPC UA](/vi/edge/opc-ua-server/) riêng. SCADA đọc được những gì chúng thu thập, kể cả từ các thiết bị chưa bao giờ nói OPC UA. Hãy dùng Gateway làm endpoint OPC UA duy nhất cho cả một dây chuyền.

## Tiếp tục với Modbus, không gian tên hợp nhất và lưu rồi chuyển tiếp

- [Modbus sang MQTT](/vi/guides/modbus-to-mqtt/), dành cho các thiết bị nói Modbus.
- [Một không gian tên hợp nhất trên Sparkplug B](/vi/guides/unified-namespace/).
- [Xuất bản từ edge và lưu rồi chuyển tiếp](/vi/edge/edge-publish/).

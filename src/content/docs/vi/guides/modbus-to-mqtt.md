---
title: "Cổng Modbus TCP và Modbus sang MQTT"
description: "Cổng Modbus TCP cho PLC, biến tần và đồng hồ đo: bốn thứ tự word, đánh số 40001 và Modbus sang MQTT chỉ trong một bước. Miễn phí, không cần khóa giấy phép."
sidebar:
  label: "Modbus sang MQTT"
---

Đồng hồ đo, biến tần hay PLC của bạn nói Modbus, còn hệ thống phía trên muốn nhận các giá trị đó qua MQTT. HotLoop là đường ngắn nhất và vẫn chạy tiếp khi mạng rớt. Chọn một trong ba cách tùy theo thiết bị dùng để làm gì.

| Cách | Dùng khi |
|---|---|
| [Relay](/vi/relay/overview/) | Bạn muốn một thiết bị không màn hình đặt cạnh máy, chỉ thăm dò và chuyển tiếp, không cơ sở dữ liệu, không màn hình. |
| [Gateway, Edge hoặc IoT](/vi/gateway/overview/) | Bạn muốn có màn hình, báo động và historian bên cạnh việc thăm dò, cùng một broker trong cùng tiến trình. |
| [Flow](/vi/flow/overview/) | Bạn muốn tự nối dây, với một phép biến đổi giữa thanh ghi và topic. |

## Cổng Modbus sang MQTT cho dây chuyền bạn đang chạy

Đưa Modbus sang MQTT chỉ một bước và giữ các tag trong một không gian tên do bạn sở hữu. [Thiết lập bản demo miễn phí](https://hotloop.io/free-demo/).

## Cổng Modbus TCP: chọn đúng thứ tự word mà sổ tay của bạn ghi

Các nhà sản xuất không thống nhất với nhau về thanh ghi nào đi trước trong một float32. HotLoop hỗ trợ cả bốn thứ tự word, ABCD, CDAB, BADC và DCBA, với đúng tên mà sổ tay nhà sản xuất in. Đặt mặc định cho thiết bị và ghi đè theo từng tag. Kết quả là giá trị float mà thiết bị đang giữ, ngay từ lần đọc đầu tiên.

[Thử hai thanh ghi của riêng bạn trong bản demo thứ tự word.](https://hotloop.io/integrations/modbus/#wo-title)

## Modbus sang MQTT chỉ trong một bước

HotLoop đọc các thiết bị Modbus TCP và RTU rồi phát hành lên broker MQTT của bạn, dưới dạng topic thường hoặc Sparkplug B. Nó cấp cùng các giá trị đó qua OPC UA. Hãy đặt Relay không màn hình lên bất kỳ thiết bị giá rẻ nào cạnh máy. Các giá trị đọc được xếp vào hàng đợi trên đĩa khi đường lên rớt và phát lại khi nó trở lại. Bạn giữ được dữ liệu và bỏ được đoạn mã keo dán.

[Làm theo từng bước từ Modbus sang MQTT.](https://hotloop.io/modbus-to-mqtt/)

## Cổng PLC cho cả nhà máy

Modbus là "con ngựa thồ" của dữ liệu nhà máy từ năm 1979. HotLoop là một cổng PLC với hai mươi trình điều khiển gốc. Cùng một thiết bị đọc OPC UA, EtherNet/IP, S7comm, MTConnect và nhiều loại khác bên cạnh Modbus. Trình điều khiển Modbus đã được kiểm chứng với các máy chủ Modbus thật qua TCP trên máy thật, kiểm thử ngày 2026-11-17. Mỗi trình điều khiển đều nêu rõ nó đã được kiểm thử với gì. Thêm lịch sử và báo động trong HotLoop Gateway, và một công cụ bao phủ cả site.

[Xem HotLoop Gateway.](https://hotloop.io/gateway/)

## Phát hành Modbus từ Relay chỉ với một tệp thiết bị

Cho relay một broker để phát hành và một id nhóm Sparkplug. Nó đọc một tệp thiết bị, và `protocol` cùng `address` biến thiết bị đó thành thiết bị Modbus.

```json
{
  "devices": [
    {
      "id": "meter-01",
      "name": "Line meter",
      "protocol": "modbus",
      "address": "10.0.1.50:502",
      "enabled": true,
      "pollIntervalMs": 1000
    }
  ],
  "tags": [
    {
      "deviceId": "meter-01",
      "name": "Voltage",
      "address": "holding:100:float32:CDAB",
      "dataType": "float",
      "enabled": true
    }
  ]
}
```

Cài relay bằng [Helm hoặc Podman Quadlet](/vi/relay/install/) rồi trỏ nó tới broker. Mỗi giá trị đọc được sau đó đi ra dưới dạng edge node Sparkplug B, với birth, số thứ tự và death đúng theo đặc tả.

## Ghi địa chỉ thanh ghi đúng như sổ tay in

Lỗi Modbus diễn ra âm thầm. Một float trải trên hai thanh ghi với sai thứ tự word là một con số trông hợp lý nhưng không phải sự thật. Hãy đọc bốn dòng này trước khi tin vào một màn hình.

```
holding:100:float32:CDAB    a float across registers 100-101, word-swapped
holding:40:bit3             bit 3 of register 40
input:12:int16              a signed input register
coil:5                      a single coil
```

- **Thứ tự word.** Hỗ trợ cả bốn thứ tự, `ABCD`, `CDAB`, `BADC` và `DCBA`. Đặt mặc định cho thiết bị bằng `byteOrder` và ghi đè theo từng tag bằng trường thứ tư.
- **Đánh số.** Địa chỉ ở dạng thô, bắt đầu từ số không. Nếu bản vẽ của bạn dùng cách đánh số kiểu 40001, hãy đặt `oneBased: true` và ghi đúng các số trong bản vẽ.
- **Khối.** Các thanh ghi liền kề và gần liền kề được gộp thành một yêu cầu, nên sáu mươi tag chỉ cần một vài lần đọc.

[Trang giao thức](/vi/iot/protocols/#modbus-tcprtu) có toàn bộ tài liệu tham chiếu và nêu rõ trình điều khiển đã chạy với những gì.

## Giữ mọi giá trị đọc được khi đường lên rớt

Relay xếp các giá trị đọc được vào hàng đợi trong một tệp trên đĩa. Khi broker trở lại, hàng đợi được xả theo thứ tự cũ nhất trước, trước khi các giá trị trực tiếp được gửi đi. Mỗi giá trị phát lại đều được đánh dấu `is_historical`, nên host phía trên không bao giờ nhầm một lần phát lại với giá trị hiện tại của tag. Hàng đợi chứa tối đa 64 MiB theo mặc định. Việc chuyển giao là ít nhất một lần, nên hãy chắc rằng bên tiếp nhận chấp nhận được bản trùng sau một sự cố giữa chừng khi phát lại.

## Phát hành từ broker của chính Gateway mà không cần triển khai thêm gì

HotLoop chạy một broker MQTT ngay trong cùng tiến trình, bật sẵn, lắng nghe ở cổng 1883. Thêm thiết bị Modbus vào Gateway và phát hành lên broker đó bằng [xuất bản từ edge](/vi/edge/edge-publish/). Một bản cài nhỏ không có gì cần triển khai thêm. Với nhiều site hoặc fan-out lớn, hãy trỏ nó tới Mosquitto, EMQX hoặc một broker chuyên dụng khác. [Trang broker nhúng](/vi/iot/broker/) cho biết khi nào dùng loại nào.

## Định hình lại giá trị bằng Flow trước khi nó tới topic

Flow có các node đọc và ghi Modbus cùng các node MQTT 5. Nối một node đọc Modbus tới một node MQTT out, đặt giữa chúng một node Function hoặc Change để định hình lại giá trị. [Bắt đầu nhanh](/vi/flow/quick-start/) giúp bạn chạy Flow.

## Tiếp tục với không gian tên hợp nhất, OPC UA và Relay

- [Xây dựng không gian tên hợp nhất trên Sparkplug B](/vi/guides/unified-namespace/) với cùng relay đó.
- [OPC UA sang MQTT](/vi/guides/opc-ua-to-mqtt/), dành cho các thiết bị nói OPC UA.
- [Cài Relay](/vi/relay/install/).

## Câu trả lời cho những câu hỏi người mua hỏi trước tiên

### Cổng Modbus TCP là gì?

Cổng Modbus TCP đọc các thanh ghi từ PLC, biến tần và đồng hồ đo rồi chuyển giá trị cho bất cứ thứ gì cần chúng. HotLoop làm việc đó bằng một trình điều khiển Modbus gốc. Nó cấp các giá trị qua OPC UA, MQTT và Sparkplug B.

### Làm sao đưa Modbus sang MQTT?

HotLoop thăm dò các thiết bị Modbus TCP và RTU rồi phát hành lên một broker MQTT, dưới dạng topic thường hoặc Sparkplug B. Relay không màn hình làm cùng công việc đó trên một thiết bị giá rẻ cạnh máy. Nó xếp các giá trị đọc vào hàng đợi trên đĩa cho đến khi đường lên trở lại.

### HotLoop có phải là cổng PLC cho nhiều thứ hơn Modbus không?

Có. HotLoop đi kèm hai mươi trình điều khiển gốc. Chúng gồm OPC UA, Modbus TCP và RTU, MQTT và Sparkplug B, EtherNet/IP, S7comm, MTConnect, BACnet/IP và SNMP. Mỗi trình điều khiển đều nêu rõ nó đã được kiểm thử với gì.

---
title: "Phần mềm không gian tên hợp nhất"
description: "Xây dựng không gian tên hợp nhất trên MQTT Sparkplug B: Relay phát hành từ máy, broker là trung tâm và Gateway là primary host."
sidebar:
  label: "Không gian tên hợp nhất"
---

Không gian tên hợp nhất là một nơi duy nhất, thường là một broker MQTT, nơi mỗi máy phát hành dữ liệu của mình dưới một tên nhất quán. Bất cứ ai cần một giá trị đều đọc ở đó và không bao giờ phải tới thiết bị. HotLoop cung cấp cho bạn từng vai trò bằng các thành phần đã có sẵn.

| Vai trò | Thành phần HotLoop | Việc nó làm |
|---|---|---|
| Nút edge | [Relay](/vi/relay/overview/) | Thăm dò các máy và phát hành chúng dưới dạng Sparkplug B, với hàng đợi trên đĩa cho lúc gián đoạn. |
| Trung tâm | [Broker nhúng](/vi/iot/broker/), hoặc broker của bạn | Mang không gian tên. |
| Primary host | [Gateway](/vi/gateway/overview/) | Theo dõi birth và death, giữ lịch sử, phát báo động và ghi các giá trị đọc vào cơ sở dữ liệu của bạn. |

## Phần mềm không gian tên hợp nhất, được cấp dữ liệu bởi 20 trình điều khiển gốc

Đừng để dữ liệu nằm rải rác trong các luồng riêng nữa, vì HotLoop ghi tất cả vào một không gian tên do bạn sở hữu. [Thiết lập bản demo miễn phí](https://hotloop.io/free-demo/).

## Primary host MQTT Sparkplug B, làm đúng theo đặc tả

HotLoop làm những điều đặc tả yêu cầu mà hầu hết các tích hợp bỏ qua. Nó phát hành một STATE birth dạng retained kèm will tương ứng, nên các nút edge thấy host rớt mà không phải chờ hết thời gian. Nó theo dõi chuỗi số của từng nút và yêu cầu nút tự công bố lại khi nó bỏ qua một số hoặc khi host kết nối lại. Nó ghép mỗi death với đúng birth, nên một chứng chỉ death cũ không bao giờ làm sập phiên hiện tại.

[Thiết lập bản demo miễn phí và kết nối nút đầu tiên của bạn.](https://hotloop.io/free-demo/)

## Phần mềm không gian tên hợp nhất từ các thành phần đã có sẵn ngay hôm nay

Dữ liệu của mọi máy về cùng một nơi, có tên và trạng thái. HotLoop cung cấp cho bạn từng thành phần. Relay phát hành từ máy và một broker MQTT là trung tâm. Gateway đóng vai trò Sparkplug primary host, giữ lịch sử và báo động. Chạy broker nhúng, hoặc trỏ mọi thứ tới Mosquitto, EMQX hay bất kỳ broker nào khác. Cài bằng Helm hoặc Podman Quadlet.

[Xây dựng không gian tên hợp nhất của bạn, từng bước một.](https://hotloop.io/unified-namespace/)

## Bước 1: chọn broker phù hợp với nhà máy của bạn

Một nhà máy chỉ có vài relay chỉ cần broker nhúng, bật sẵn ở cổng 1883. Các host Sparkplug độc lập, fan-out rất lớn, cầu nối giữa các site hay clustering thì cần Mosquitto, EMQX hoặc một broker chuyên dụng khác. Hãy trỏ Gateway và các relay tới đó. [Trang broker](/vi/iot/broker/) vạch rõ ranh giới.

## Bước 2: đặt một Relay trên mỗi máy và đặt tên cho không gian tên

[Cài relay](/vi/relay/install/), đặt `edgePublish.broker`, một `edgePublish.group` cho nhà máy và một `edgePublish.node` ổn định cho mỗi máy. Tên nhóm và tên nút trở thành phần đầu của mọi topic. Hãy chọn sao cho không gian tên đọc lên đúng như bạn muốn.

Mỗi relay thăm dò bằng chính các trình điều khiển của Gateway, gồm OPC UA, Modbus, EtherNet/IP, S7comm, MTConnect và HTTP. Nó chuyển tiếp từng giá trị dưới dạng nút edge Sparkplug B. Các tệp thiết bị có trong [Modbus sang MQTT](/vi/guides/modbus-to-mqtt/) và [OPC UA sang MQTT](/vi/guides/opc-ua-to-mqtt/).

## Bước 3: biến Gateway thành primary host và đọc không gian tên

Thêm broker làm thiết bị MQTT và đọc không gian tên bằng các địa chỉ `spb:`.

```
spb:Plant|press-line-3||Node/Uptime       a node-level metric
spb:Plant|press-line-3|press-01|Zone1_Temp   a device metric
```

`STATE` birth dạng retained của nó mang một will tương ứng, nên các nút edge thấy host rớt mà không phải chờ hết thời gian. Nó theo dõi số thứ tự luân phiên của từng nút và yêu cầu rebirth khi có số bị thiếu. [Trang giao thức](/vi/iot/protocols/#mqtt-và-sparkplug-b) có chi tiết.

## Giữ không gian tên nguyên vẹn khi mạng rớt

Relay xếp các giá trị đọc vào hàng đợi trên đĩa. Khi broker trở lại, nó phát lại theo đúng thứ tự, mỗi giá trị được đánh dấu `is_historical`, nên không gian tên tự lấp khoảng trống. Hàng đợi chứa tối đa 64 MiB theo mặc định.

## Thêm máy tiếp theo từ Gateway mà không cần tới tận thiết bị

Một tệp thiết bị đẩy từ Gateway được áp dụng trực tiếp trên relay mà không cần khởi động lại. Thêm một thiết bị là thay đổi ở Gateway, không phải một chuyến đến tận thiết bị. [Quản lý đội thiết bị](/vi/gateway/fleet/) nói về cách đăng ký relay và đẩy tệp.

## Câu trả lời cho những câu hỏi người mua hỏi trước tiên

### MQTT Sparkplug B là gì?

Sparkplug B đặt cấu trúc cho topic và payload của MQTT. Birth thông báo một nút có những gì, còn death thông báo nó đã biến mất. Số thứ tự giúp host nhận ra một khoảng thiếu và yêu cầu rebirth. HotLoop cài đặt cả hai phía.

### HotLoop có hoạt động như primary host của Sparkplug B không?

Có. HotLoop hoạt động như một primary host application đầy đủ. Nó phát hành STATE birth dạng retained kèm will tương ứng và theo dõi chuỗi số của từng nút. Nó cũng yêu cầu rebirth và ghép mỗi death với đúng birth.

### HotLoop có phải là phần mềm không gian tên hợp nhất không?

Có. Relay là nút edge Sparkplug B và một broker MQTT là trung tâm. Gateway là primary host, giữ lịch sử và báo động.

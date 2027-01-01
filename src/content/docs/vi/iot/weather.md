---
title: "Thời tiết"
description: "Một trạm thời tiết trên mái là một thực thể, với điểm sương, chỉ số nhiệt và chỉ số rét do gió tính ngay trên hộp, không gọi dịch vụ đám mây nào."
---

Một trạm thời tiết trên mái nhà máy hiện ra như một thứ trên màn hình. HotLoop không gọi điện cho ai để biết trời đang mưa, vì trạm nói vậy. Ecowitt hoặc Tempest báo qua MQTT. Davis hoặc Vaisala báo qua Modbus, và bất cứ thứ gì khác báo qua OPC UA. Số đọc từ bất kỳ cái nào trong số đó đã là một tag. Thực thể thời tiết là các tag của một trạm, mỗi cái trong vai trò của nó. Các vai trò là nhiệt độ, độ ẩm, áp suất, gió, mưa và ánh nắng.

Không dịch vụ thời tiết, không khóa API, không internet. Một site mà uplink đã chết ba tuần trước vẫn hiện nhiệt độ trên mái của chính nó. Để biết mặt trời ở đâu, xem [mặt trời](/vi/iot/sun/). HotLoop tính điều đó từ vĩ độ và kinh độ của site, nên không cần trạm nào cả.

## Dựng một trạm bằng cách nêu tên các tag của nó

Admin dựng thực thể thời tiết theo cách dựng một động cơ (xem [Thực thể](/vi/iot/entities/#thiết-bị-ghép)): bằng cách nêu tên các tag. Trên màn hình Entities, chọn New equipment, rồi Weather. Hoặc dùng API:

```json
POST /api/entities
{
  "domain": "weather",
  "name": "Roof station",
  "bindings": [
    {"role": "temperature", "device_id": "roof", "tag_name": "Temp"},
    {"role": "humidity",    "device_id": "roof", "tag_name": "Humidity"},
    {"role": "wind_speed",  "device_id": "roof", "tag_name": "Wind"},
    {"role": "wind_bearing","device_id": "roof", "tag_name": "Bearing"}
  ]
}
```

Chỉ `temperature` là bắt buộc. Trạm không có thước đo mưa thì không có `rain_rate` và không hiện hàng mưa. Mỗi vai trò nhận một tag số, và không cái nào được ghi. Trạm chỉ đọc và không bao giờ bị ra lệnh, nên không tag nào cần kích hoạt và thực thể không nhận service.

| Vai trò | <span class="sr-only">Chi tiết</span> | Thuộc tính tạo ra |
|---|---|---|
| `temperature` | bắt buộc, là trạng thái | `unit_of_measurement` |
| `humidity` | độ ẩm tương đối, phần trăm | `humidity` |
| `pressure` | áp suất không khí, theo đơn vị của tag | `pressure` |
| `wind_speed` | gió trung bình | `wind_speed` |
| `wind_gust` | cơn gió giật mạnh nhất gần đây | `wind_gust` |
| `wind_bearing` | hướng gió thổi tới, từ 0 đến 360 độ | `wind_bearing` |
| `rain_rate` | hiện đang mưa mạnh đến đâu | `rain_rate` |
| `rain_today` | lượng mưa từ nửa đêm | `rain_today` |
| `solar_radiation` | ánh nắng trên cảm biến, thường tính bằng W/m² | `solar_radiation` |
| `uv_index` | chỉ số UV | `uv_index` |

Mỗi thuộc tính cũng mang `<name>_unit` với đơn vị của tag. Màn hình không bao giờ phải đoán áp suất tính bằng hPa hay inHg.

## Điểm sương, chỉ số nhiệt và gió lạnh được tính ngay trên hộp

Một trạm hiếm khi gửi ba giá trị, nên HotLoop tính chúng từ các số đọc của chính nó:

| Thuộc tính | Từ | Cách tính |
|---|---|---|
| `dew_point` | nhiệt độ, độ ẩm | Công thức Magnus (Sonntag 1990), đối chiếu với các bảng ẩm kế từ 0 đến 30 °C |
| `heat_index` | nhiệt độ, độ ẩm | Hồi quy Rothfusz của Cơ quan Thời tiết Quốc gia Hoa Kỳ (NWS) với hai điều chỉnh đã công bố. Chỉ có từ 80 °F (26,7 °C) trở lên, vì đó là nơi NWS thôi dùng nó |
| `wind_chill` | nhiệt độ, tốc độ gió | Chỉ số NWS năm 2001. Chỉ có ở 50 °F (10 °C) trở xuống với gió trên 3 mph, khoảng mà nó được hiệu chỉnh |

Chúng trả về theo đơn vị của nhiệt độ. Trạm tính bằng độ Fahrenheit nhận điểm sương bằng độ Fahrenheit. HotLoop quy đổi các đơn vị này, và đọc chúng từ đơn vị của tag:

* Nhiệt độ: °C, °F và K.
* Gió: m/s, km/h, mph, knot và ft/s.

Tag nhiệt độ không có đơn vị không được quy đổi bằng cách đoán. `unit_of_measurement` của chính thực thể có thể nói nó là gì, và không có cả hai thì không gì được tính từ nó.

Thiếu chỉ số nhiệt hay gió lạnh không phải là thất bại:

* Dưới 80 °F không có chỉ số nhiệt.
* Trong không khí lặng hoặc ấm không có gió lạnh.

Thẻ không có hàng cho cái nào.

## Số đọc thiếu không bao giờ hiện là số không

Thực thể thời tiết không bao giờ lạc quan, và không bao giờ lấp chỗ trống bằng một con số:

* Cảm biến chưa được gắn thì không có dòng.
* Cảm biến gắn kết mà bây giờ không đọc được được nêu tên trong `unavailable` và bị bỏ khỏi các thuộc tính. Tag của nó có thể xấu, thiết bị của nó có thể ngừng, hoặc chưa có gì đến. Thẻ ghi **Unavailable** ở chỗ số của nó.
* Số đọc không thể là một phép đo được xử lý theo cách tương tự. Độ ẩm trên 105 phần trăm là một trường hợp. Phương vị ngoài 0 đến 360 độ, lượng mưa hay tốc độ gió âm cũng vậy.
* Độ ẩm 101 hoặc 102, mà cảm biến trong sương mù đọc ra, hiện là 100. Số đọc âm nhỏ của pyranometer ban đêm hiện là 0.
* Giá trị tính từ số đọc không khả dụng cũng không khả dụng, và được nêu tên. Không có độ ẩm thì không có `dew_point` và `heat_index`.
* Nếu không đọc được nhiệt độ, trạng thái là `unknown`. Nó là `unavailable` khi thiết bị ngừng. Phần còn lại của thẻ vẫn hiện những gì các cảm biến khác nói.

## Một ô hiện mọi số đọc mà trạm đưa ra

Một trạm thời tiết là một ô trên màn hình Entities. Nó hiện nhiệt độ bằng chữ lớn, rồi một hàng cho mỗi số đọc theo thứ tự cố định:

* Độ ẩm.
* Áp suất.
* Gió và hướng gió.
* Gió giật.
* Lượng mưa tức thời và mưa hôm nay.
* Ánh nắng và chỉ số UV.
* Điểm sương, chỉ số nhiệt và gió lạnh.

Nhiệt độ có đường xu hướng thông thường. Thẻ hiển thị bằng mọi ngôn ngữ mà UI có, và bố cục từ phải sang trái trong tiếng Ả Rập.

## Agent đọc và dựng một trạm qua năm công cụ MCP

Agent dùng các công cụ mà mọi thực thể có, cộng một công cụ liệt kê những gì trạm nhận:

| Công cụ | Làm gì |
|---|---|
| `list_composite_entities` | Đọc những gì `create_entity` có thể tạo, mỗi miền với các vai trò của nó, vai trò nào bắt buộc và vai trò nào do dịch vụ ghi. Thời tiết có mười vai trò, một bắt buộc, và không có dịch vụ |
| `create_entity` | Tạo một trạm từ các tag, như `POST /api/entities`. Cần có lý do và công tắc ghi của MCP như mọi thay đổi |
| `get_states` | Đọc một trạm: trạng thái là nhiệt độ, và đoạn văn bản mà mô hình đọc liệt kê mọi thuộc tính bên cạnh, kể cả `unavailable` |
| `list_entities` | Tìm các trạm bằng `domain: weather` |
| `delete_entity` | Xóa một trạm |

`call_service` trên thực thể thời tiết bị từ chối, vì nó không nhận service.

## Bạn nhận được gì từ một trạm thời tiết

* **Số đọc của chính trạm của bạn.** Thời tiết là những gì trạm của bạn đo, không có dịch vụ dự báo xen vào.
* **Lịch sử là của tag.** Đường xu hướng trên ô là của tag nhiệt độ. Mọi tag khác nằm trong historian như mọi tag.
* **Trạm đến trước dưới dạng tag.** Thêm thiết bị của nó (MQTT, Modbus hoặc OPC UA) rồi gắn các tag.

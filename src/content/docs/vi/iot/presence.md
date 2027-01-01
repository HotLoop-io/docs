---
title: "Hiện diện và hộ gia đình"
description: "Thực thể người và vùng đi theo từng điện thoại, vùng có bán kính, vai trò hộ gia đình và quy tắc như khi Kim về nhà."
---

Người trong hộ gia đình đang ở đâu là điều mà một quy tắc muốn biết. Điện thoại cho biết người của nó ở đâu, và HotLoop tính ra đó là vùng nào. Rồi các thực thể `person.<id>` và `zone.<id>` theo sau, và quy tắc, dashboard và trợ lý giọng nói đọc chúng như mọi trạng thái khác. Hãy thử "khi Kim về nhà", "có ai ở nhà không?" và "ai đang ở trường?".

## Thực thể person và thực thể zone cho biết ai ở đâu

| Thực thể | Trạng thái | Thuộc tính |
|---|---|---|
| `person.kim` | vùng Kim đang ở: `home`, id của vùng khác, `not_home`, hoặc `unknown` cho đến khi điện thoại của cô ấy báo cáo một lần | `friendly_name`, `zone_name`, `since`, `last_report`, `gps_accuracy`, `battery`, `source`, `user` |
| `zone.home` | có bao nhiêu người trong đó | `persons` (các id của họ), `radius` |

Cả hai đều không nhận service. Không ai bị di chuyển bằng một lệnh gọi, và báo cáo của điện thoại là thứ duy nhất làm một người di chuyển.

**Tọa độ không phải thuộc tính.** Mọi vai trò đọc thực thể sẽ đọc được vị trí của ai đó chính xác đến từng mét. `GET /api/presence` trả về chúng và cần `presence.read`, mà adult và admin có. Kid hay guest thì không.

## Vùng là hình tròn, và hình tròn nhỏ nhất thắng

`home` có ngay khi site có vị trí. Đặt nó bằng `HOTLOOP_SITE_LATITUDE` và `HOTLOOP_SITE_LONGITUDE`. Đó là vòng tròn 100 m tại điểm đó. Vẽ lại nó, và thêm trường học, văn phòng và căn nhà gỗ, bằng `PUT /api/presence/zones` ([HTTP API](/vi/iot/api/#hiện-diện)). Một vùng gồm một tâm và bán kính từ 10 m đến 100 km. Nơi các vùng chồng lên nhau, một vị trí thuộc vùng nhỏ nhất chứa nó. Vì vậy một tòa nhà trong khuôn viên là tòa nhà đó.

## Điện thoại báo một vị trí hoặc một vùng

`POST /api/presence/report` nhận một trong hai:

* **Một vị trí**: `latitude`, `longitude` và `accuracyM`. HotLoop tính ra vùng.
* **Một vùng**: `zone` là id vùng hoặc `not_home`. Dành cho điện thoại mà geofence của chính nó đã quyết định. Shortcut trên iPhone hoặc một tự động hóa Android chạy khi đến và đi thực hiện việc đó.

Nó cũng nhận `battery` và `source`, đều tùy chọn. Một điểm định vị tệ hơn 200 m không nói được người đó nằm phía nào của ranh giới vùng. Nó được giữ làm điểm cuối cùng và không làm ai di chuyển. Nó trả lời `202` với `zoneChanged: false`. Điện thoại báo cho người mà tài khoản của nó được liên kết, và chỉ admin mới báo cho người khác.

`since` là lúc người đó vào vùng mà họ đang ở. Nhờ vậy "ở nhà từ 17:40" vẫn đúng với điện thoại báo cáo cứ vài phút một lần.

## Thiết lập hộ gia đình chỉ bằng một lệnh gọi

`PUT /api/presence/persons` tạo những người đó, và mỗi người có thể được liên kết với tài khoản HotLoop họ đăng nhập. Hai người không dùng chung một tài khoản. Vai trò của tài khoản quyết định họ làm được gì ([Xác thực và người dùng](/vi/iot/authentication/#vai-trò-hộ-gia-đình)), và liên kết quyết định điện thoại nào báo cho họ.

## Một người là một thực thể, nên mọi trigger state đọc được một người

| Khi | Trình kích hoạt |
|---|---|
| Kim về nhà | trạng thái của `person.kim` thành `home` |
| Kim rời đi | trạng thái của `person.kim` từ `home` |
| không ai ở nhà | trạng thái của `zone.home` thành `0` |
| có người đến | trạng thái của `zone.home` từ `0` |
| Ben đến trường | trạng thái của `person.ben` thành `school` |

## Mọi thay đổi vùng đều nằm trong logbook và historian

Mọi thay đổi vùng của một người là một thay đổi trạng thái. Nó nằm trong logbook ("person Kim changed to home (was not_home)") và trong historian. Trợ lý giọng nói đọc lại nó thành dòng thời gian bằng lời. Bản thân các báo cáo không được lưu ngoài cái cuối cùng.

## HotLoop giữ dữ liệu hiện diện ở đâu, và điện thoại tới đó bằng cách nào

Người, vùng và các vị trí cuối được giữ trong cài đặt của cơ sở dữ liệu. Gateway và một tiến trình agent bên cạnh thấy cùng một hộ gia đình. Gateway nhận các báo cáo, và mọi tiến trình đọc lại mỗi ba giây.

Dùng từ xa chỉ qua mesh EmberNET. Điện thoại xa nhà tới HotLoop qua danh tính mesh riêng của nó, và không có cổng nào mở ở nhà.

---
title: "Hiện diện và hộ gia đình"
description: "Thực thể người và vùng đi theo từng điện thoại, vùng có bán kính, vai trò hộ gia đình và quy tắc như khi Kim về nhà."
---

Những người trong hộ gia đình đang ở đâu. Điện thoại cho biết người của nó đang ở đâu, HotLoop xác định đó là vùng nào, và các thực thể `person.<id>` và `zone.<id>` đi theo. Một quy tắc, một bảng điều khiển và trợ lý giọng nói đọc chúng như mọi trạng thái khác. Hãy thử "khi Kim về nhà", "có ai ở nhà không?" và "ai đang ở trường?".

## Có những gì

| Thực thể | Trạng thái | Thuộc tính |
|---|---|---|
| `person.kim` | vùng Kim đang ở: `home`, id của vùng khác, `not_home`, hoặc `unknown` cho đến khi điện thoại của cô ấy báo cáo một lần | `friendly_name`, `zone_name`, `since`, `last_report`, `gps_accuracy`, `battery`, `source`, `user` |
| `zone.home` | có bao nhiêu người trong đó | `persons` (các id của họ), `radius` |

Không thực thể nào nhận dịch vụ. Không ai bị di chuyển bởi một lệnh gọi. Báo cáo của điện thoại là thứ duy nhất làm một người di chuyển. **Tọa độ không phải là thuộc tính.** Mọi vai trò đọc thực thể sẽ đọc được ai đó đang ở đâu đến từng mét. Tọa độ nằm trong `GET /api/presence`. Tuyến này cần `presence.read`. adult và admin có quyền này. kid hoặc guest thì không.

## Vùng

`home` tồn tại ngay khi địa điểm có vị trí. Đặt nó bằng `HOTLOOP_SITE_LATITUDE` và `HOTLOOP_SITE_LONGITUDE`. Đó là một vòng tròn 100 m quanh điểm ấy. Vẽ lại nó, và thêm trường học, văn phòng và nhà nghỉ, bằng `PUT /api/presence/zones` ([API HTTP](/vi/iot/api/#hiện-diện)). Một vùng là một tâm và bán kính từ 10 m đến 100 km. Nơi các vùng chồng nhau, một vị trí thuộc vùng nhỏ nhất chứa nó. Nên một tòa nhà trong khuôn viên là tòa nhà đó.

## Điện thoại gửi gì

`POST /api/presence/report` kèm một trong hai thứ:

- **một vị trí**: `latitude`, `longitude` và `accuracyM`. HotLoop xác định vùng.
- **một vùng**: `zone` là id của một vùng hoặc `not_home`. Cách này dành cho điện thoại mà geofence của chính nó đã quyết định. Một Phím tắt trên iPhone hoặc một tự động hóa trên Android chạy khi đến và khi rời đi sẽ làm việc đó.

và tùy chọn `battery` và `source`. Một lần đo kém hơn 200 m có thể rơi về hai phía của ranh giới một vùng. Nó được giữ làm lần đo cuối và không làm ai di chuyển. Nó trả về `202` với `zoneChanged: false`. Điện thoại báo cáo cho người mà tài khoản của nó được liên kết; chỉ admin mới báo cáo cho người khác.

`since` là lúc người đó vào vùng mà họ đang ở. Nhờ vậy "ở nhà từ 17:40" vẫn đúng với điện thoại báo cáo cứ vài phút một lần.

## Thiết lập một hộ gia đình

`PUT /api/presence/persons` tạo ra những người trong hộ gia đình. Mỗi người có thể được liên kết với tài khoản HotLoop họ đăng nhập. Hai người không thể dùng chung một tài khoản. Vai trò của tài khoản quyết định họ được làm gì ([Xác thực và người dùng](/vi/iot/authentication/#vai-trò-hộ-gia-đình)); liên kết quyết định điện thoại nào báo cáo thay họ.

## Quy tắc

Một người là một thực thể, nên mọi trình kích hoạt đọc một trạng thái đều đọc được một người.

| Khi | Trình kích hoạt |
|---|---|
| Kim về nhà | trạng thái của `person.kim` thành `home` |
| Kim rời đi | trạng thái của `person.kim` từ `home` |
| không ai ở nhà | trạng thái của `zone.home` thành `0` |
| có người đến | trạng thái của `zone.home` từ `0` |
| Ben đến trường | trạng thái của `person.ben` thành `school` |

## Lịch sử

Mỗi lần vùng của một người thay đổi là một thay đổi trạng thái. Nó nằm trong nhật ký ("person Kim changed to home (was not_home)") và trong historian. Trợ lý giọng nói đọc lại nó như một dòng thời gian bằng giọng nói. Bản thân các báo cáo không được lưu quá báo cáo cuối cùng.

## Nó nằm ở đâu

Người, vùng và các vị trí cuối được lưu trong cài đặt của cơ sở dữ liệu. Nhờ vậy Gateway và một tiến trình tác tử bên cạnh thấy cùng một hộ gia đình. Gateway nhận các báo cáo; mỗi tiến trình đọc lại sau mỗi ba giây.

Việc dùng từ xa chỉ qua mạng lưới EmberNet. Một điện thoại ở xa nhà tới HotLoop bằng danh tính mesh riêng của nó. Không có cổng nào mở trên ngôi nhà.

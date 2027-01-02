---
title: "Nhập bản sao lưu Home Assistant"
description: "Tải bản sao lưu lên, đọc kế hoạch, xác nhận. Tự động hóa, script và cảnh thành quy tắc và script của HotLoop, và mỗi thiết bị khớp với một thực thể."
---

Bạn đã xây tự động hóa, script và cảnh bằng cả một ngôi nhà, và chúng chuyển sang mà không phải dựng lại. Tải bản sao lưu mà Home Assistant đã tạo, đọc xem HotLoop sẽ làm gì với nó, và xác nhận. Tự động hóa, script và cảnh của bạn đến dưới dạng quy tắc và script của HotLoop. Mọi thiết bị mà Home Assistant biết được khớp với thực thể mà HotLoop đã có cho nó.

Việc nhập là đọc một tệp, nên không gì trong bản sao lưu được chạy. HotLoop chỉ giữ vài tệp cấu hình nó cần. Nó bỏ qua cơ sở dữ liệu recorder và media khi tệp chạy ngang qua.

## Nhập bản sao lưu và xác nhận kế hoạch trong năm bước

1. Trong Home Assistant, tạo một bản sao lưu (Settings, System, Backups) và tải tệp `.tar`. Bản sao lưu có mật khẩu vẫn dùng được, nên hãy để mật khẩu sẵn.
2. Không cần làm gì trước. Bản sao lưu cho biết Home Assistant đã kết nối đến các thiết bị của nó như thế nào, và việc nhập tạo các kết nối giống như vậy (xem "Các thiết bị mà Home Assistant đã kết nối" bên dưới). Các thiết bị vào qua một cầu nối, hoặc mà không driver HotLoop nào nói được, được liệt kê kèm cách đưa chúng vào ([Khám phá MQTT](/vi/iot/mqtt-discovery/), [Thiết bị Shelly](/vi/iot/shelly/), [Camera ONVIF](/vi/iot/onvif/)).
3. Trong HotLoop, mở Automation rules hoặc Procedures và chọn Import from Home Assistant. Chọn tệp `.tar`, và nhập mật khẩu của nó nếu có. Qua API đó là `POST /api/import/home-assistant` với tệp `.tar` làm nội dung yêu cầu ([HTTP API](/vi/iot/api/)). Chưa có gì được tạo. Bạn nhận một kế hoạch và một token.
4. Đọc kế hoạch. Mỗi quy tắc, script và cảnh cho biết điều gì sẽ xảy ra với nó. Mỗi mục có thể được tạo đều có một ô, đã được đánh dấu.
5. Bỏ chọn những gì bạn muốn bỏ ra và xác nhận. Qua API đó là `POST /api/import/home-assistant/{token}`, với `skip` cho việc tương tự.

Sau lần nhập đầu tiên, các thiết bị sau broker MQTT tự thông báo. Nhập cùng bản sao lưu lần thứ hai, và mọi quy tắc đang chờ chúng sẽ sẵn sàng. Bạn có thể nhập lại bất cứ khi nào thêm thiết bị. Lần nhập thứ hai thay những gì lần đầu đã tạo và để yên mọi thứ mà ai đó đã viết tay.

## Các thiết bị Home Assistant từng kết nối cũng chuyển sang

Home Assistant giữ trong bản sao lưu mọi tích hợp nó đã thiết lập (`.storage/core.config_entries`). Nó giữ địa chỉ và thông tin đăng nhập nó đã dùng. Với những cái HotLoop có trình điều khiển, kế hoạch liệt kê một kết nối cần tạo, và xác nhận sẽ tạo nó:

| Tích hợp Home Assistant | Trong HotLoop |
|---|---|
| MQTT | Broker, đúng như HotLoop lắng nghe để khám phá ([Khám phá MQTT](/vi/iot/mqtt-discovery/)), với id `ha-<host>` (dấu chấm thành dấu gạch ngang), cùng thông tin đăng nhập và tiền tố khám phá, TLS nếu Home Assistant đã dùng, và mỗi thiết bị nó công bố được tự tạo |
| Shelly | Một thiết bị `shelly` ở cùng địa chỉ, kèm mật khẩu nếu nó có ([Thiết bị Shelly](/vi/iot/shelly/)) |
| ONVIF | Một thiết bị `onvif` ở cùng địa chỉ, kèm tên người dùng và mật khẩu ([Camera ONVIF](/vi/iot/onvif/)) |

Mọi thông tin đăng nhập được niêm phong bằng khóa bí mật của HotLoop trước khi lưu. Nó không hiện trong kế hoạch hay câu trả lời API nào, và không bao giờ được ghi vào nhật ký. HotLoop không có khóa bí mật sẽ không tạo kết nối mang thông tin đăng nhập. Kế hoạch nói vậy, và nói cần đặt gì (`HOTLOOP_SECRET_KEY_FILE`). Kết nối mà HotLoop đã có, tới cùng broker hoặc cùng địa chỉ, được để nguyên. Các kết nối được tạo trước, trước các quy tắc.

Thiết bị sau một broker chỉ được HotLoop biết khi chúng tự thông báo. Điều đó xảy ra sau khi kết nối được tạo, và đó là lý do lần nhập thứ hai làm các quy tắc đang chờ sẵn sàng. Nó khớp từng thực thể theo `unique_id` mà Home Assistant đã cho nó, mà thiết bị thông báo lại. Một Shelly hay camera trở thành một thiết bị, và tag của nó xuất hiện ở lần polling đầu tiên. Quy tắc theo dõi một thực thể của chúng được khớp với thực thể HotLoop có cùng entity id. Kế hoạch liệt kê mọi thực thể nó không khớp được, kèm việc cần làm.

Các tích hợp mà HotLoop không có driver (giao thức riêng của ESPHome, Hue, Zigbee, Z-Wave và Matter không có cầu nối) được liệt kê như trước, kèm cách đưa chúng vào.

## Mọi thiết bị được khớp theo unique_id trước

Sổ đăng ký của Home Assistant cho mỗi thực thể một `unique_id`. Thiết bị tự thông báo lên broker của HotLoop mang cùng cái đó. HotLoop khớp theo nó trước, và theo cùng `entity_id` sau. Quy tắc từng theo dõi `light.kitchen` trong Home Assistant theo dõi bất cứ thứ gì HotLoop gọi đèn đó bây giờ.

Thực thể không khớp được liệt kê kèm việc cần làm. Bạn có thể:

* Đưa thiết bị vào qua MQTT.
* Thêm Shelly hoặc camera theo địa chỉ.
* Với thiết bị Zigbee, Z-Wave, Matter hay Thread, cho nó tham gia qua cầu nối MQTT của nó. Các cầu nối là Zigbee2MQTT, Z-Wave JS UI và một cầu nối Matter.

## Quy tắc, script, cảnh và khu vực chuyển sang, cùng trigger và hành động của chúng

| Trong bản sao lưu | Trong HotLoop |
|---|---|
| `automations.yaml` | Một quy tắc, id `ha_<id>`, mô tả bắt đầu bằng "Imported from Home Assistant" |
| `scripts.yaml` | Một script cùng id |
| `scenes.yaml` | Một script, `scene_<name>`, đặt mỗi thực thể về giá trị cảnh đã ghi. Quy tắc bật cảnh sẽ gọi nó |
| Registry khu vực | Một khu vực trên cây thiết bị, và các thiết bị Home Assistant đã đặt trong đó được đặt vào đó |
| Registry thực thể và thiết bị | Việc ghép khớp, và khu vực mà một hành động "tắt đèn bếp" mở rộng ra |

Các trigger chuyển sang:

* State, với `from`, `to` và `for`.
* Trigger state trên một thuộc tính (`attribute`, với `from` và `to`).
* Numeric state, với một ngưỡng, như một lần vượt qua.
* Giờ đồng hồ, và time pattern (giờ và phút).
* Sun, với độ lệch.
* Một người đến hoặc rời một vùng.
* Home Assistant khởi động, một topic MQTT và một webhook.

Các điều kiện chuyển sang là state, numeric state, giờ trong ngày và ngày trong tuần, và template. Các `and`, `or` và `not` của chúng cũng chuyển sang.

Các hành động chuyển sang:

* Một service call trên các thực thể, hoặc trên các thực thể của một khu vực thuộc domain đó.
* Một lệnh gọi qua `homeassistant.turn_on`, `turn_off` và `toggle`.
* `script.turn_on`, và gọi một script theo tên.
* `scene.turn_on`.
* Delay.
* Một điều kiện giữa chuỗi.
* `choose`, và `if`.
* `repeat` với số lần.
* `wait_template` với timeout của nó.
* `stop`.

Lệnh gọi cần một service mà thực thể của HotLoop thuộc domain đó có.

## Tên và dữ liệu là của HotLoop, nên mọi lệnh gọi được dịch chính xác

Home Assistant và HotLoop viết một số service và dữ liệu của chúng khác nhau. Mọi lệnh gọi được dịch trước khi thực hiện, chính xác:

* `cover.open_cover` là `cover.open`.
* `cover.set_cover_position` là `cover.set_position`.
* Các service của van theo cùng mẫu.
* Độ sáng của đèn là 0 đến 100 của HotLoop. Nó lấy từ `brightness_pct` nguyên như vậy, và từ `brightness` (0 đến 255) được quy đổi và làm tròn.

Dữ liệu mà service của HotLoop không có trường sẽ khiến quy tắc bị từ chối, vì nó thay đổi điều đèn làm. Ví dụ là màu, nhiệt độ màu và transition. Cảnh là nơi duy nhất chúng bị bỏ qua thay vì từ chối. Cảnh vẫn đặt độ sáng và bật hay tắt. `notes` của kế hoạch cho biết những màu nào nó không đặt.

## Khu vực rơi vào cây thiết bị

Mỗi khu vực trong bản sao lưu trở thành một khu vực trên cây thiết bị của HotLoop. Các thiết bị Home Assistant có trong đó được đặt vào khi chúng đã có trong HotLoop. Home pack ([Home pack](/vi/iot/home-pack/)) dựng một dashboard cho từng khu vực. Khu vực mà HotLoop đã có với tên đó được nối vào, không bị nhân đôi. Thiết bị mà ai đó đã đặt, hoặc theo một thiết bị ai đó đã đặt, giữ nguyên chỗ. Khu vực chưa có gì bên trong vẫn được tạo, và kế hoạch nói vậy. Hãy nhập lại khi các thiết bị đã vào.

## Template chuyển sang dưới dạng biểu thức

HotLoop tính một điều kiện hoặc giá trị viết dưới dạng một `{{ expression }}` khi quy tắc chạy. Nó dùng ngôn ngữ biểu thức riêng. Trình nhập đọc:

* `states('light.kitchen')` và `is_state('light.kitchen', 'on')`, với một danh sách trạng thái.
* `has_value(...)`, `state_attr(...)`, `is_state_attr(...)` và `states.light.kitchen.state`.
* `now()` với `.hour`, `.minute`, `.day`, `.month`, `.year`, `.weekday()` và `.isoweekday()`.
* `trigger.entity_id`, `trigger.to_state.state` và `trigger.from_state.state`.
* `and`, `or`, `not`, so sánh, `in`, `not in`, `is none`, số học, `~` và `x if y else z`.
* Các bộ lọc `float` (với mặc định), `int`, `round`, `abs`, `lower`, `upper`, `string` và `length`.

Mọi thực thể trong template đều được nêu tên rõ ràng. Khi đó kế hoạch có thể nói mỗi cái trở thành thực thể HotLoop nào. Giá trị trong service call là cả một template được tính khi bước chạy. Ví dụ là `brightness: "{{ states('sensor.lux') | int }}"`.

## Choose, if và repeat trở thành các script nhỏ

Chuỗi của HotLoop chạy từ trên xuống dưới, nên một nhánh được dựng từ những gì nó có. Các điều kiện được tính một lần, tại bước, theo thứ tự Home Assistant tính chúng. Mỗi nhánh trở thành một script nhỏ riêng, `<rule>_b1`, `<rule>_b2`. Bước gọi từng cái và chờ nó, chỉ nhánh được chọn được bảo chạy. Nhánh làm đổi thứ mà điều kiện sau đó đọc không thể chọn nhánh thứ hai. Các script được tạo cùng quy tắc và mang dấu của lần nhập. Lần nhập kế tiếp thay chúng cùng mọi thứ khác.

Một `repeat` có số lần được viết ra bấy nhiêu lần, tối đa 20.

## Đến và rời một vùng

Đến một vùng là trạng thái của người đó thành vùng ấy. Rời là nó đổi khỏi vùng ([Hiện diện và Hộ gia đình](/vi/iot/presence/)). Người trong HotLoop nằm ở vùng nhỏ nhất chứa điện thoại. Người bước vào vùng nằm trong vùng khác vì vậy đã rời vùng lớn hơn theo cách đọc đó. Kế hoạch nói vậy. Vùng mà HotLoop chưa có làm quy tắc phải chờ.

## Những gì nó không đoán

Một điều HotLoop không nói chính xác được sẽ làm cả mục bị từ chối, và kế hoạch nêu tên nó. Quy tắc ra lệnh cho thiết bị sẽ chạy và làm sai nếu nó đến với một nửa số bước. Nó cũng làm điều tương tự với trigger kích hoạt trên thứ khác với thứ nó từng kích hoạt. Điều đó tệ hơn là không đến.

Những điều này là `unsupported`, với lý do trong kế hoạch:

* Template không phải một biểu thức.
* Template dùng hàm, bộ lọc hoặc biến ngoài danh sách ở trên.
* Một `condition` hay `stop` (trừ cái làm lần chạy thất bại) bên trong `choose` hoặc `if`. Home Assistant kết thúc cả lần chạy ở đó, và một nhánh là script chỉ kết thúc chính nó.
* `repeat` với `while`, `until` hoặc `for_each`.
* `repeat` với `count` dạng template, số lần ngoài 1 đến 20, hoặc `repeat.index`.
* `choose` hoặc `if` lồng vượt quá giới hạn độ sâu script.
* `parallel` và `wait_for_trigger`.
* Một `wait_template` không có timeout.
* Trigger thuộc tính có thời gian giữ.
* Trigger device, event, calendar và template.
* Đích device và label.
* Bất kỳ khóa nào trên trigger hay điều kiện mà trình nhập không đọc. Khóa như `weekday` làm đổi ý nghĩa của trigger.

Ba trạng thái nữa:

* **waiting**: nó chuyển được, nhưng nêu tên một thực thể HotLoop chưa có. Thêm thiết bị và nhập lại.
* **exists**: HotLoop có quy tắc hoặc script với id đó mà lần nhập không tạo. Nó là của bạn và giữ nguyên.
* **ready**: chính xác, mọi thực thể đã tìm thấy. Xác nhận sẽ tạo nó.

Quy tắc đến ở trạng thái được kích hoạt trừ khi Home Assistant đã tắt nó. Một vài điều khác biệt mà không dừng việc nhập, và kế hoạch nói vậy trong `notes`:

* Trigger state không có `attribute` theo trạng thái, không theo thuộc tính.
* Lịch chạy theo phút.
* Webhook nằm ở `/api/webhook/<id>` của HotLoop.

## Bản sao lưu được bảo vệ mở bằng mật khẩu bạn gửi

Bản sao lưu tạo với mật khẩu được mã hóa, và HotLoop đọc nó bằng mật khẩu đó. Nó đọc SecureTar phiên bản 1, 2 và 3, tức mọi bản sao lưu Home Assistant từng ghi. Gửi mật khẩu cùng tệp. Hộp thoại có trường cho nó, và qua API đó là header `X-Backup-Password`. Mật khẩu mở tệp và không được giữ ở đâu cả. Mật khẩu sai bị từ chối đích danh, trước khi đọc bất cứ gì.

## Quyền: việc nhập là của admin

Tạo quy tắc là `automations.write` và tạo script là `scripts.write`. Việc nhập cần cả hai, nên nó là của admin. Mọi quy tắc và script đi vào qua cùng các kiểm tra như cái mà một người lưu. Quy tắc được biên dịch trước, và những gì nó ghi đi qua cổng ghi như quy tắc khác.

Kế hoạch được giữ 30 phút, cho người đã tải lên, và dùng một lần.

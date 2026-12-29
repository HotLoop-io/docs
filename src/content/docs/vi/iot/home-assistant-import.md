---
title: "Nhập bản sao lưu Home Assistant"
description: "Tải bản sao lưu lên, đọc kế hoạch, xác nhận. Tự động hóa, script và cảnh thành quy tắc và script của HotLoop, và mỗi thiết bị khớp với một thực thể."
---

Mang ngôi nhà bạn đã xây sang. Tải lên bản sao lưu mà Home Assistant đã tạo, đọc xem HotLoop sẽ làm gì với nó, và xác nhận. Các quy tắc tự động hóa, script và cảnh của bạn sang thành quy tắc và script của HotLoop. Mọi thiết bị mà Home Assistant biết được khớp với thực thể mà HotLoop đã có cho nó.

Đây là việc đọc một tệp. Không có gì trong bản sao lưu được chạy. HotLoop chỉ giữ vài tệp cấu hình cần thiết. Cơ sở dữ liệu recorder và phương tiện trong bản sao lưu bị bỏ qua khi tệp chạy qua.

## Cách thực hiện

1. Trong Home Assistant, tạo một bản sao lưu (Cài đặt, Hệ thống, Sao lưu) và tải tệp `.tar` về. Bản sao lưu có mật khẩu vẫn được: hãy giữ mật khẩu sẵn bên mình.
2. Không cần làm gì trước. Bản sao lưu cho biết Home Assistant đã kết nối đến các thiết bị của nó như thế nào, và việc nhập tạo các kết nối giống như vậy (xem "Các thiết bị mà Home Assistant đã kết nối" bên dưới). Các thiết bị vào qua một cầu nối, hoặc mà không driver HotLoop nào nói được, được liệt kê kèm cách đưa chúng vào ([Khám phá MQTT](/vi/iot/mqtt-discovery/), [Thiết bị Shelly](/vi/iot/shelly/), [Camera ONVIF](/vi/iot/onvif/)).
3. Trong HotLoop, mở Automation rules hoặc Procedures và chọn Import from Home Assistant. Chọn tệp `.tar` và nhập mật khẩu của nó nếu có. Qua API, đó là `POST /api/import/home-assistant` với `.tar` làm phần thân yêu cầu ([API HTTP](/vi/iot/api/)). Không có gì được tạo. Bạn nhận được một kế hoạch và một token.
4. Đọc kế hoạch. Mỗi quy tắc, script và cảnh cho biết điều gì sẽ xảy ra với nó. Mỗi mục có thể được tạo đều có một ô, đã được đánh dấu.
5. Bỏ chọn bất cứ thứ gì bạn muốn để ngoài rồi xác nhận. Qua API, đó là `POST /api/import/home-assistant/{token}`, với `skip` cho cùng mục đích.

Sau lần nhập đầu tiên, các thiết bị phía sau broker MQTT tự công bố, nên hãy nhập cùng bản sao lưu đó lần thứ hai: mọi quy tắc từng chờ chúng đều ra ở trạng thái sẵn sàng. Bạn có thể nhập lại mỗi khi thêm một thiết bị. Lần nhập thứ hai thay thế những gì lần đầu đã tạo và để yên mọi thứ mà ai đó đã viết bằng tay.

## Các thiết bị mà Home Assistant đã kết nối

Home Assistant giữ trong bản sao lưu mọi tích hợp mà nó đã thiết lập (`.storage/core.config_entries`), cùng địa chỉ và thông tin đăng nhập nó đã dùng. Với những tích hợp mà HotLoop có driver, kế hoạch liệt kê một kết nối cần tạo, và xác nhận sẽ tạo nó:

| Tích hợp Home Assistant | Trong HotLoop |
|---|---|
| MQTT | Broker, đúng như HotLoop lắng nghe để khám phá ([Khám phá MQTT](/vi/iot/mqtt-discovery/)), với id `ha-<host>` (dấu chấm thành dấu gạch ngang), cùng thông tin đăng nhập và tiền tố khám phá, TLS nếu Home Assistant đã dùng, và mỗi thiết bị nó công bố được tự tạo |
| Shelly | Một thiết bị `shelly` ở cùng địa chỉ, kèm mật khẩu nếu nó có ([Thiết bị Shelly](/vi/iot/shelly/)) |
| ONVIF | Một thiết bị `onvif` ở cùng địa chỉ, kèm tên người dùng và mật khẩu ([Camera ONVIF](/vi/iot/onvif/)) |

Mọi thông tin đăng nhập được niêm phong bằng khóa bí mật của HotLoop trước khi lưu, không hiện trong kế hoạch hay phản hồi API nào, và không bao giờ được ghi vào nhật ký. Một HotLoop không có khóa bí mật sẽ không tạo kết nối mang thông tin đăng nhập: kế hoạch nói rõ điều đó và cần đặt gì (`HOTLOOP_SECRET_KEY_FILE`). Một kết nối mà HotLoop đã có, đến cùng broker hoặc cùng địa chỉ, được giữ nguyên. Các kết nối được tạo trước, trước các quy tắc.

HotLoop chỉ biết các thiết bị phía sau một broker khi chúng công bố, việc này xảy ra sau khi kết nối được tạo. Đó là lý do lần nhập thứ hai làm cho các quy tắc đang chờ trở nên sẵn sàng: nó ghép từng thực thể theo `unique_id` mà Home Assistant đã gán cho nó, và thiết bị công bố lại mã đó. Một Shelly hoặc một camera trở thành thiết bị và các thẻ của nó xuất hiện ở lần thăm dò đầu tiên. Một quy tắc theo dõi một trong các thực thể của chúng được ghép với thực thể HotLoop có cùng id thực thể, và kế hoạch liệt kê mọi thực thể không ghép được, kèm việc cần làm.

Các tích hợp mà HotLoop không có driver (giao thức riêng của ESPHome, Hue, Zigbee, Z-Wave và Matter không có cầu nối) được liệt kê như trước, kèm cách đưa chúng vào.

## Cách một thiết bị được khớp

Sổ đăng ký của Home Assistant cấp cho mỗi thực thể một `unique_id`. Thiết bị tự thông báo với broker của HotLoop mang cùng giá trị đó. Nên HotLoop khớp theo nó trước, rồi theo `entity_id` giống nhau. Một quy tắc từng theo dõi `light.kitchen` trong Home Assistant sẽ theo dõi cái mà HotLoop gọi chiếc đèn đó bây giờ.

Một thực thể không khớp được liệt kê kèm việc cần làm. Đưa thiết bị vào qua MQTT, hoặc thêm Shelly hay camera bằng địa chỉ. Với thiết bị Zigbee, Z-Wave, Matter hay Thread, hãy dùng cầu MQTT của nó. Đó là Zigbee2MQTT, Z-Wave JS UI hoặc một cầu Matter.

## Những gì được chuyển sang

| Trong bản sao lưu | Trong HotLoop |
|---|---|
| `automations.yaml` | Một quy tắc, id `ha_<id>`, mô tả bắt đầu bằng "Imported from Home Assistant" |
| `scripts.yaml` | Một script cùng id |
| `scenes.yaml` | Một script, `scene_<name>`, đặt mỗi thực thể về giá trị cảnh đã ghi. Quy tắc bật cảnh sẽ gọi nó |
| Registry khu vực | Một khu vực trên cây thiết bị, và các thiết bị Home Assistant đã đặt trong đó được đặt vào đó |
| Registry thực thể và thiết bị | Việc ghép khớp, và khu vực mà một hành động "tắt đèn bếp" mở rộng ra |

Trigger: trạng thái (với `from`, `to` và `for`), trạng thái số (một ngưỡng, như một lần vượt qua), giờ đồng hồ. Cũng có mẫu thời gian (giờ và phút), mặt trời có độ lệch, Home Assistant khởi động, chủ đề MQTT và webhook.

Điều kiện: trạng thái, trạng thái số, giờ trong ngày và ngày trong tuần, mẫu, và `and`, `or` và `not` của chúng.

Hành động: một lệnh gọi dịch vụ trên các thực thể, hoặc trên các thực thể của một khu vực thuộc miền đó. Các lệnh gọi `homeassistant.turn_on`, `turn_off` và `toggle` cũng dùng được. Gọi một script theo tên cũng dùng được. `script.turn_on` và `scene.turn_on` cũng vậy. Độ trễ và một điều kiện ở giữa chuỗi cũng dùng được. Lệnh gọi cần một dịch vụ mà thực thể HotLoop thuộc miền đó có.

## Tên và dữ liệu là của HotLoop

Home Assistant và HotLoop viết một số dịch vụ và dữ liệu của chúng khác nhau. Mỗi lệnh gọi được dịch trước khi thực hiện, chính xác. `cover.open_cover` là `cover.open`. `cover.set_cover_position` là `cover.set_position`. Các dịch vụ van cũng vậy. Độ sáng của đèn là thang 0 đến 100 của HotLoop. Nó lấy từ `brightness_pct` nguyên trạng và từ `brightness` (0 đến 255) được quy đổi và làm tròn. Dữ liệu mà dịch vụ của HotLoop không có trường (một màu, một nhiệt độ màu, một chuyển tiếp) khiến quy tắc bị từ chối. Chúng thay đổi điều đèn làm. Cảnh là nơi duy nhất chúng được bỏ ra thay vào đó. Cảnh vẫn đặt độ sáng và bật hoặc tắt. `notes` của kế hoạch cho biết những màu nào nó không đặt.

## Khu vực

Mỗi khu vực trong bản sao lưu trở thành một khu vực trên cây thiết bị của HotLoop. Các thiết bị Home Assistant đã đặt trong đó được đặt vào đó khi chúng đã vào HotLoop. Gói nhà ([Gói nhà](/vi/iot/home-pack/)) dựng một bảng điều khiển cho từng khu vực. Khu vực HotLoop đã có với tên đó được gộp vào, không nhân đôi. Thiết bị đã có người đặt, hoặc đi theo thiết bị có người đặt, ở nguyên chỗ cũ. Khu vực chưa có gì vẫn được tạo, và kế hoạch cho biết điều đó. Hãy nhập lại khi các thiết bị đã có.

## Mẫu

Một điều kiện hoặc giá trị được viết thành một `{{ expression }}` duy nhất được tính khi quy tắc chạy. Nó dùng ngôn ngữ biểu thức của HotLoop. Trình nhập đọc những gì:

- `states('light.kitchen')` và `is_state('light.kitchen', 'on')`, kèm danh sách trạng thái. Cũng có `has_value(...)`, `state_attr(...)`, `is_state_attr(...)` và `states.light.kitchen.state`
- `now()` với `.hour`, `.minute`, `.day`, `.month`, `.year`, `.weekday()` và `.isoweekday()`
- `trigger.entity_id`, `trigger.to_state.state` và `trigger.from_state.state`
- `and`, `or`, `not`, phép so sánh, `in`, `not in`, `is none`, số học, `~` và `x if y else z`
- các bộ lọc `float` (với giá trị mặc định), `int`, `round`, `abs`, `lower`, `upper`, `string` và `length`

Mọi thực thể trong một mẫu đều được nêu tên rõ ràng. Kế hoạch có thể cho biết mỗi thực thể đã thành thực thể HotLoop nào. Một giá trị trong lệnh gọi dịch vụ có thể là cả một mẫu (`brightness: "{{ states('sensor.lux') | int }}"`). Nó được tính khi bước chạy.

## Choose, if và repeat

Chuỗi của HotLoop chạy từ trên xuống dưới, nên một nhánh được dựng từ những gì nó có. Các điều kiện được tính một lần, tại bước, theo thứ tự Home Assistant tính chúng. Mỗi nhánh trở thành một script nhỏ riêng, `<rule>_b1`, `<rule>_b2`. Bước gọi từng cái và chờ nó. Chỉ nhánh được chọn được bảo chạy. Một nhánh thay đổi điều mà một điều kiện sau đọc không thể chọn nhánh thứ hai. Các script được tạo cùng quy tắc và mang dấu của lần nhập. Lần nhập kế tiếp thay thế chúng cùng mọi thứ khác.

Một `repeat` có số lần được viết ra bấy nhiêu lần, tối đa 20.

## Vùng

Đến một vùng là trạng thái của người đó trở thành vùng ấy. Rời đi là nó đổi khỏi vùng ấy ([Hiện diện và hộ gia đình](/vi/iot/presence/)). Người trong HotLoop ở trong vùng nhỏ nhất chứa chiếc điện thoại. Một người bước vào vùng nằm trong một vùng khác đã rời vùng lớn hơn theo cách đọc đó. Kế hoạch cho biết điều này. Một vùng HotLoop chưa có khiến quy tắc phải chờ.

## Những gì nó không đoán

Một điều HotLoop không thể diễn đạt chính xác sẽ khiến cả mục bị từ chối, và kế hoạch nêu rõ điều đó. Một quy tắc điều khiển thiết bị có thể đến chỉ với một nửa số bước. Nó có thể đến với trigger kích hoạt theo thứ khác với trước. Nó sẽ chạy và làm sai, còn tệ hơn là không đến.

Vì vậy những mục sau là `unsupported`, kèm lý do trong kế hoạch. Mẫu Jinja không phải một biểu thức thì không được hỗ trợ. `choose` và `if` đến dưới dạng script hỗ trợ nhánh. Một `repeat` với `count` nguyên từ 1 đến 20 được viết ra bấy nhiêu lần. `repeat` với `while`, `until` hoặc `for_each` không được hỗ trợ. Số lần dạng mẫu, số lần ngoài 1 đến 20, và `repeat.index` cũng không được hỗ trợ. `choose` hoặc `if` lồng quá giới hạn độ sâu script bị từ chối. Một `condition` đơn, hoặc một `stop` không làm lần chạy thất bại, bên trong một nhánh bị từ chối. `parallel` và `wait_for_trigger` không được hỗ trợ. `wait_template` không có thời hạn chờ không được hỗ trợ. Trigger thuộc tính bị loại, trigger thiết bị, vùng, sự kiện, lịch và mẫu cũng vậy. Đích là thiết bị và nhãn cũng bị loại. Bất kỳ khóa nào trên trigger hay điều kiện mà bộ nhập không đọc đều bị loại. Một khóa như `weekday` đổi ý nghĩa của trigger.

Ba trạng thái nữa:

- **waiting**: nó chuyển đổi được, nhưng nêu một thực thể HotLoop chưa có. Thêm thiết bị rồi nhập lại.
- **exists**: HotLoop có một quy tắc hoặc script với id đó mà một lần nhập không tạo. Nó là của bạn và được giữ nguyên.
- **ready**: chính xác, mọi thực thể đều tìm thấy. Xác nhận sẽ tạo nó.

Một quy tắc đến ở trạng thái bật, trừ khi Home Assistant đã tắt nó. Một vài điều khác biệt mà không dừng việc nhập, và kế hoạch ghi trong `notes`. Trigger trạng thái của HotLoop theo trạng thái, không theo thuộc tính. Lịch chạy đúng phút. Webhook nằm ở `/api/webhook/<id>` của HotLoop.

## Bản sao lưu có bảo vệ

Bản sao lưu tạo bằng mật khẩu được mã hóa. HotLoop đọc nó bằng mật khẩu đó. Nó đọc SecureTar phiên bản 1, 2 và 3, tức mọi bản sao lưu Home Assistant từng ghi. Gửi mật khẩu cùng tệp. Hộp thoại có một ô cho nó. Qua API là header `X-Backup-Password`. Mật khẩu mở tệp và không được lưu ở đâu cả. Mật khẩu sai bị từ chối đích danh, trước khi đọc bất cứ thứ gì.

## Quyền

Tạo quy tắc cần `automations.write` và tạo script cần `scripts.write`. Việc nhập cần cả hai, nên là việc của quản trị viên. Mọi quy tắc và script đi qua cùng các kiểm tra như thứ một người lưu. Quy tắc được biên dịch trước. Những gì nó ghi đi qua cổng ghi như mọi quy tắc khác.

Kế hoạch được giữ 30 phút, cho người đã tải lên, và dùng một lần.

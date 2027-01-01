---
title: "Blueprint cho quy tắc"
description: "Viết một quy tắc một lần, chừa chỗ trống, rồi điền cho từng máy bơm. Mỗi quy tắc giữ phiên bản blueprint của nó, nên một lần sửa không đổi 40 quy tắc."
---

Blueprint là một quy tắc viết một lần với các chỗ trống. "Khi *động cơ này* chạy lâu hơn *chừng này*, hãy báo, và dừng nó nếu *tôi yêu cầu*." Người biết quy tắc nên làm gì viết nó một lần. Mọi người còn lại điền vào chỗ trống, theo từng máy bơm, từng bồn và từng dây chuyền. Đầu kia họ nhận được một tự động hóa bình thường.

Cách thay thế là thứ mà nhà máy nào cũng đã có: bốn mươi máy bơm với cùng một quy tắc được sao chép vào từng cái. Ngày ai đó tìm ra lỗi, nó được sửa trên ba mươi bảy cái. Bản sao sẽ lệch dần, còn blueprint với bốn mươi bộ đầu vào thì không.

Thứ được tạo ra là một quy tắc bình thường. Nó nằm trên màn hình Automations cạnh những quy tắc viết tay, và cùng bộ máy đó kích hoạt nó. Mọi lệnh ghi nó thực hiện đều đi qua Safe writes với tư cách `automation:<id>`, có kiểm toán, cả những lần từ chối. Không có runtime blueprint và không có cửa hông. Có một biểu mẫu, và có một quy tắc.

## Quy tắc giữ phiên bản blueprint mà nó được tạo từ đó, nên máy bơm 7 không bao giờ đổi vào thứ Tư

**Một quy tắc giữ phiên bản blueprint mà nó được tạo ra từ đó.**

Sửa một blueprint thì phiên bản của nó tăng, nhưng không quy tắc nào được tạo từ nó thay đổi. Quy tắc trên máy bơm 7 vốn đúng hôm thứ Ba không lặng lẽ thành một quy tắc khác. Ai đó đã sửa blueprint của nó vào thứ Tư. Người sửa đang nghĩ về máy bơm 12, còn máy bơm 7 là cái làm ngập tầng hầm.

Chuyển một quy tắc sang phiên bản mới là một **nâng cấp**, và nâng cấp là việc do con người yêu cầu:

1. Màn hình Automations nói điều đó ngay trên quy tắc: *From blueprint Motor running too long, version 1*, và *version 2 available*.
2. **Review upgrade** cho thấy chính xác cái gì đổi, từng phần, trước và sau. Nó cũng cho thấy quy tắc sẽ làm gì nếu kích hoạt ngay bây giờ. Mọi lệnh ghi đều được đưa qua các kiểm tra của cổng, và chưa có gì đổi.
3. **Upgrade** áp đúng những gì đã được xem xét. Nếu blueprint lại tiến tiếp trong lúc đó, hoặc ai khác đã nâng cấp quy tắc, việc nâng cấp bị từ chối. Bạn xem lại. Cái bạn đã xem xét là cái được áp vào, hoặc không có gì cả.

Việc nâng cấp được ghi lại kèm người thực hiện: *automation upgraded from blueprint pump_watch version 1 to 2*.

Nếu ai đó đã sửa quy tắc bằng tay từ khi nó được tạo, phần xem xét cho thấy chỉnh sửa đó sẽ bị thay thế. Thay đổi của không ai biến mất mà chưa hiện trên màn hình trước.

## Blueprint là đầu vào cộng một mẫu

```json
{
  "id": "pump_watch",
  "name": "Pump start watch",
  "description": "Says when a pump starts, with the limit it runs to.",
  "inputs": [
    {"name": "pump", "label": "Pump", "type": "entity", "domain": ["switch"], "required": true},
    {"name": "limit", "label": "Limit", "type": "number", "min": 0, "max": 100, "step": 5, "unit": "%", "required": true}
  ],
  "template": {
    "triggers": [{"type": "state", "entityId": {"!input": "pump"}, "to": "on"}],
    "condition": "float(states['sensor.tank_level']) < ${limit}",
    "actions": [
      {"type": "log_event", "params": {"message": "${pump} started, running to ${limit}%"}}
    ],
    "mode": "skip"
  }
}
```

* **`id`** là chữ thường, chữ số và dấu gạch dưới, bắt đầu bằng một chữ cái.
* **`inputs`** là các chỗ trống, có kiểu. Chúng là cùng các trường như mọi nơi khác trong HotLoop:
  * `number` với `min`, `max`, `step` và `unit`.
  * `text` với `max_length` và `pattern`.
  * `boolean`.
  * `select` với `options`.
  * `entity` với các `domain` mà nó nhận.
  * `duration` (giây, hoặc `90s`, `1h30m`).
  * `alarm` và `tag`.

  Mỗi cái có thể là `required` hoặc có `default`.
* **`template`** là quy tắc, trong ngôn ngữ tự động hóa ([Tự động hóa](/vi/iot/automations/)). Nó chứa `description`, `triggers`, `condition`, `actions`, `mode`, `minIntervalSec` và `maxRuntimeSec`. Nó không chứa `id`, `name` hay `enabled`, vì những thứ đó thuộc về từng quy tắc được tạo từ nó.

### Mỗi chỗ trống trở thành giá trị của đầu vào, kèm kiểu của nó

**`{"!input": "pump"}`** làm giá trị được thay bằng giá trị của đầu vào, kèm kiểu của nó. Một entity_id rơi vào `entityId` dạng chuỗi, và một duration rơi vào `forSec` dạng số. Đầu vào tùy chọn mà không ai điền là `null`.

**`${pump}`** bên trong một chuỗi cũng được thay, và cách thay tùy vào vị trí:

* Trong một biểu thức nó vào dưới dạng **literal**. Điều đó gồm những nơi này:
  * `condition` của quy tắc.
  * `expression` của một hành động.
  * Một giá trị trong `dataExpressions`, `argExpressions`, `fieldExpressions` hoặc `paramExpressions`.
  * Bất cứ gì giữa `{{` và `}}` trong thông điệp.

  Chuỗi được đặt trong dấu nháy, số là số, và `true`, `false` và `nil` giữ nguyên. Điều kiện ở trên, với ngưỡng 40, là `float(states['sensor.tank_level']) < 40`.
* Ở bất cứ nơi nào khác nó là văn bản thuần: `switch.pump_1 started, running to 40%`.

**`${counter.domain}`** là domain của một đầu vào entity. Dùng nó cho tên service phải khớp với loại thực thể nào được chọn. `"${counter.domain}.reset"` là `counter.reset` cho bộ đếm của PLC và `input_counter.reset` cho helper bộ đếm.

Việc đặt trong dấu nháy đó chính là toàn bộ lý do một đầu vào text an toàn khi dùng trong biểu thức. Gõ `' || true || '` vào đầu vào text và điều kiện so sánh với đúng chuỗi đó, y như đã gõ. Nó không bao giờ trở thành một phần của biểu thức. Đầu vào text cũng hoàn toàn không thể chứa `{{`. Mọi thông điệp mà quy tắc gửi đều chạy phần giữa `{{` và `}}` như biểu thức khi gửi. Giá trị ai đó gõ vào biểu mẫu không bao giờ thành một biểu thức.

### HotLoop kiểm tra blueprint khi nó được lưu, không phải khi ai đó thử nó

* Mỗi chỗ trống nêu tên một đầu vào, và `.domain` chỉ theo sau đầu vào entity.
* Mỗi đầu vào được dùng ở đâu đó. Đầu vào mà mẫu bỏ qua là một trường biểu mẫu chẳng làm gì, và ai đó sẽ mất cả buổi chiều vì nó.
* Khi điền giá trị mẫu của từng kiểu đầu vào (hoặc mặc định của nó), mẫu tạo ra một quy tắc biên dịch được. Đầu vào text trở thành URL cần một `pattern` nói rõ điều đó, nếu không kiểm tra URL sẽ từ chối giá trị mẫu. Pattern là `https?://\S+`.

## Điền biểu mẫu, kiểm tra trước, rồi tạo quy tắc

Trên màn hình **Blueprints**, **Use** mở biểu mẫu: id và tên của quy tắc, và mỗi đầu vào là một điều khiển phù hợp. Đó là một số với khoảng của nó, một danh sách hoặc bộ chọn thực thể. Rồi bạn có hai nút:

* **Check first** trả lời quy tắc nó sẽ tạo và quy tắc đó sẽ làm gì nếu kích hoạt ngay bây giờ. Nó đánh giá điều kiện và đưa mọi lệnh ghi và service call qua các kiểm tra của chính Safe writes với tư cách `automation:<id>`. Nó hiện lần từ chối đầu tiên bằng lời của cổng. Không có gì được lưu, ghi hay kiểm toán.
* **Make the rule** tạo nó, được kích hoạt trừ khi bạn bỏ chọn. Nó hiện trên màn hình Automations, nói rõ nó đến từ đâu.

Mọi đầu vào được kiểm tra trước và **không bao giờ bị dời đi cho vừa**. 150 cho đầu vào có tối đa 100 bị từ chối, không lặng lẽ thành 100. `"12"` cho một số bị từ chối, không được phân tích. Mọi đầu vào sai được báo cùng lúc, nên biểu mẫu quay lại với cả danh sách. Giá trị mà chính quy tắc từ chối thì bị từ chối bằng lời của quy tắc. Ví dụ là một duration hai ngày cho một lần giữ tối đa một ngày. Không có gì được tạo cho đến khi tất cả đều đúng.

Việc tạo quy tắc **không bao giờ thay thế một quy tắc khác**. Id đã bị chiếm, bởi quy tắc viết tay hay bởi blueprint, bị từ chối.

Qua API đó là `POST /api/blueprints/{id}/instantiate`, với `?dry_run=true` để kiểm tra. Xem [HTTP API](/vi/iot/api/#blueprint).

## Năm blueprint đi kèm sẵn trong hộp

Chúng đi kèm trong binary. Chúng chỉ đọc. **Copy** tạo một bản của riêng bạn với id mới, bắt đầu ở phiên bản 1, để sửa tùy ý.

| Blueprint | Đầu vào | Quy tắc làm gì |
|---|---|---|
| `motor_running_too_long` | một động cơ, được chạy bao lâu (mặc định một giờ), có dừng nó hay không | Khi động cơ ở trạng thái `running` liên tục trong khoảng thời gian đó, ghi một cảnh báo. Nếu được yêu cầu, dừng nó bằng `motor.stop`. |
| `tank_high_level_stop_pump` | một cảm biến mức, giới hạn, máy bơm (một động cơ) | Khi mức bằng hoặc vượt giới hạn, chất lượng số đọc tốt và máy bơm chưa dừng, dừng máy bơm và ghi lại. |
| `alarm_to_notify` | một báo động, trạng thái cần xử lý (mặc định `unack-active`), một URL webhook | Khi báo động chuyển sang trạng thái đó, gửi POST `{"text": "Alarm temp-hi is unack-active"}` đến URL. |
| `device_silent_cycle_its_port` | cảm biến trực tuyến của một thiết bị, nó được im lặng bao lâu (mặc định 5 phút), thiết bị UniFi và tag chu kỳ nguồn của cổng, chờ bao lâu sau đó (mặc định 3 phút), một báo động, khoảng cách tối thiểu giữa các lần chạy (mặc định một giờ) | Khi thiết bị đã tắt đủ lâu, nó tắt rồi bật nguồn cổng switch của thiết bị một lần qua Safe writes, chờ thiết bị trở lại, và nếu không thì phát báo động. Driver từ chối chu kỳ thứ hai của cùng một cổng trong vòng 15 phút và không bao giờ chu kỳ nguồn cổng đang mang mạng. Đã kiểm chứng trên một access point thật gắn vào một switch thật, xem [UniFi Network](/vi/iot/unifi/). |
| `shift_schedule_counter_reset` | một trình trợ giúp lịch, một bộ đếm (của PLC hoặc phụ trợ) | Khi lịch bật, đặt lại bộ đếm và ghi lại. |

Hãy đọc các ghi chú này trước khi dựa vào chúng:

* **`tank_high_level_stop_pump` là một tiện ích, không phải interlock.** Một lần ngắt bảo vệ con người hay nhà máy thuộc về PLC, đấu dây cứng ở nơi cần. Nó không thuộc về bất cứ thứ gì chạy trên mạng. Cái này giúp ai đó khỏi phải canh mực nước, và nó không thay công tắc mức cao.
* Nó không hành động dựa trên lần đọc mà nó không tin được. Mực nước có chất lượng xấu không dừng gì, vì dừng dựa trên một con số rác vẫn là một lần dừng.
* **`shift_schedule_counter_reset` kích hoạt khi lịch bật.** Hai khối lịch tiếp giáp là một khoảng bật liền. Hãy cho mỗi ca một khối riêng, như 06:00 đến 13:59 và 14:00 đến 21:59. Khi đó lịch tắt giữa chúng trong một phút. Nếu không, chỉ ca đầu của chuỗi đặt lại bộ đếm.
* **`alarm_to_notify`** dành cho phòng chat hoặc hệ thống ticket. Để gọi điện thoại, có giới hạn tốc độ, thử lại và liên kết xác nhận, hãy dùng các thông báo mà chính HotLoop gửi ([Thông báo báo động](/vi/iot/notifications/)).

## Operator tạo quy tắc từ blueprint, và kỹ sư viết blueprint

| <span class="sr-only">Chi tiết</span> | người xem | vận hành viên | quản trị viên |
|---|---|---|---|
| Xem blueprint (`blueprints.read`) | có | có | có |
| Tạo quy tắc từ một blueprint, nâng cấp một quy tắc (`blueprints.apply`) | không | có | có |
| Viết, sửa, sao chép, xóa một blueprint (`blueprints.write`) | không | không | có |

Operator tạo được quy tắc vì blueprint là nơi một kỹ sư đã quyết định quy tắc làm gì. Chọn máy bơm nào nó theo dõi chính là quyết định mà operator đưa ra cả ngày. Phần nguy hiểm, quy tắc ra lệnh gì, đã được quyết định khi blueprint được viết, bởi người có `blueprints.write`. Xóa hay sửa tay quy tắc sau đó vẫn là `automations.write`, admin.

Xóa blueprint mà bất kỳ quy tắc nào được tạo từ nó bị từ chối, và lời từ chối nêu tên các quy tắc. Hãy xóa chúng trước. Blueprint tích hợp sẵn không sửa hay xóa được.

## Agent xem trước, rồi mới tạo quy tắc

Agent có `list_blueprints`, `preview_blueprint` và `instantiate_blueprint`. Nó cũng có `upgrade_blueprint_automation`, `create_blueprint`, `update_blueprint` và `delete_blueprint`. Nó tìm đúng blueprint, tìm ra các đầu vào, cho thấy quy tắc sẽ làm gì, và tạo nó. Nó đi qua route mà màn hình dùng, với cùng các kiểm tra đầu vào. Tên agent được ghi bên cạnh trong logbook.

Quy tắc là mệnh lệnh thường trực ra lệnh cho thiết bị mỗi lần trigger của nó kích hoạt, nên xem trước đi đầu tiên. Mọi lệnh ghi mà quy tắc thực hiện sau đó đều gặp Safe writes. Xem [Truy cập của agent](/vi/iot/mcp/#blueprint).

## Blueprint và quy tắc của chúng được lưu ở đâu

* **Blueprint** do nhà máy viết nằm trong bảng `blueprints`. Các blueprint tích hợp sẵn nằm trong binary và không bao giờ được lưu.
* **Quy tắc được tạo từ một blueprint** là một hàng trong `automations` như mọi hàng khác. Nó mang `blueprint_id`, `blueprint_version` và `blueprint_inputs`, cho biết nó đến từ đâu. `GET /api/automations` có chúng dưới dạng `blueprintId`, `blueprintVersion` và `blueprintInputs`.
* **Mọi thay đổi** nằm trong nhật ký hệ thống và logbook, kèm người thực hiện:
  * *blueprint created*.
  * *blueprint saved, now version 2*.
  * *automation made from blueprint motor_running_too_long version 1*.
  * *automation upgraded from blueprint pump_watch version 1 to 2*.
  * *blueprint deleted*.
* **Bản sao lưu** mang cả blueprint lẫn phiên bản được ghim của từng quy tắc, nên nhà máy được khôi phục đưa ra đúng các nâng cấp như trước. Bản sao lưu từ trước khi có blueprint khôi phục mọi quy tắc như viết tay.
* Quy tắc mà blueprint của nó đã mất vẫn chạy đúng như hiện tại. Ví dụ là một blueprint tích hợp sẵn mà bản phát hành sau đã bỏ. Chỉ là không có gì để nâng cấp lên.

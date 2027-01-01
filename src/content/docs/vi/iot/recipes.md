---
title: "Công thức điểm đặt"
description: "Các giá trị đặt của một loại sản phẩm được áp dụng trong một lượt: kiểm tra toàn bộ, từ chối toàn bộ, ghi theo thứ tự và đọc lại từ thiết bị."
---

Nhà máy nào cũng có đâu đó một tờ giấy ép plastic với các con số cho loại A: nhiệt độ các vùng, tốc độ dây chuyền và khe khuôn. Operator gõ chúng vào từng cái một. Nhà máy nào cũng có câu chuyện về đêm một trong số đó bị nhập sai. Chuyển sang chai 500 ml và hạ chế độ ban đêm cũng vậy.

Công thức giữ các con số đó trong HotLoop và gửi chúng đi cùng nhau. Chúng được kiểm tra trọn vẹn trước và gửi theo thứ tự. Từng giá trị sau đó được đọc lại từ thiết bị, và mỗi cái đều nằm trong bản ghi. Mỗi công thức cũng là một thực thể, `scene.<id>`. Nó được xây cho thiết bị có thể làm hại người. Đó là lý do phần lớn trang này nói về chuyện gì xảy ra khi có gì đó hỏng.

## Công thức là một tập giá trị, theo thứ tự, với một kiểm tra cho mỗi giá trị

```json
{
  "id": "grade_a",
  "name": "Grade A",
  "description": "The 2pm run. Die at 210, line at whatever the order says.",
  "equipment_id": 7,
  "apply_permission": "recipes.apply",
  "params": [
    {"name": "speed", "label": "Line speed", "type": "number", "min": 0, "max": 400, "step": 10, "unit": "rpm", "required": true}
  ],
  "precondition": "states['input_boolean.line_ready'] == 'on'",
  "targets": [
    {"entity_id": "loop.line_02_die_tic", "service": "set_mode", "data": {"mode": "auto"}},
    {"entity_id": "loop.line_02_die_tic", "service": "set_setpoint", "data": {"value": 210}},
    {"entity_id": "number.line_02_speed", "service": "set_value", "data_expressions": {"value": "vars.speed"}},
    {"entity_id": "switch.line_02_heater", "service": "turn_on"},
    {"entity_id": "input_select.product", "service": "select_option", "data": {"option": "Grade A"}}
  ],
  "verify_sec": 10
}
```

* **`id`** là chữ thường, chữ số và dấu gạch dưới, bắt đầu bằng một chữ cái. Nó là object id của thực thể, `scene.grade_a`, và không bao giờ đổi.
* **`equipment_id`** là nút của cây thiết bị mà công thức thuộc về, để tìm nó. Màn hình Recipes nhóm theo nó. Bỏ trống cho công thức của cả nhà máy.
* **`params`** là những gì một lần áp dụng nhận. Chúng là cùng các trường có kiểu mà script có. Các kiểu là `number` với `min`, `max`, `step` và `unit`, rồi `text`, `boolean`, `select`, `entity`, `duration`, `alarm` và `tag`. Một target đọc một trường dưới dạng `vars.<name>` trong một mục `data_expressions`.
* **`precondition`** là một biểu thức trong ngôn ngữ tự động hóa phải đúng thì công thức mới bắt đầu. Bỏ trống thì không có.
* **`targets`** là các giá trị, **theo thứ tự chúng đi ra**. Mỗi cái là một thực thể, service đặt nó, và dữ liệu của service đó. Dữ liệu là một giá trị (`data`) hoặc được tính từ các tham số (`data_expressions`). Bạn có thể có tối đa 200.
* **`verify_sec`** là thời gian mỗi giá trị đã ghi có để xuất hiện trong một lần đọc từ thiết bị. Nó chạy từ 1 đến 600, và mặc định là 10.

### Target đặt một giá trị, không bao giờ là một hành động

Công thức **đặt giá trị**. Nó nhận các service để thiết bị lại giữ một giá trị:

| Miền | Dịch vụ |
|---|---|
| `switch`, `input_boolean` | `turn_on`, `turn_off` |
| `number`, `input_number`, `input_counter` | `set_value` |
| `text`, `input_text` | `set_value` |
| `select`, `input_select` | `select_option` |
| `valve` | `set_position` |
| `motor` | `set_speed` |
| `loop` | `set_setpoint`, `set_mode` |

Nhấn nút, khởi động động cơ, đặt lại bộ đếm và dừng van bị từ chối khi bạn lưu. Đó là hành động, không phải giá trị, và chúng thuộc về một [script](/vi/iot/scripts/). "Apply grade A" sẽ nhấn nút đặt lại mỗi lần ai đó áp dụng nó. Không ai có ý đó với một công thức, và ngày nó xảy ra giữa một đợt sản xuất là ngày bạn biết. Toggle cũng bị từ chối, vì công thức gạt công tắc sẽ làm điều ngược lại cứ mỗi lần thứ hai.

HotLoop kiểm tra thêm ba điều khi bạn lưu:

* Thực thể của target phải tồn tại.
* Các biểu thức của nó phải biên dịch được.
* Cùng một thực thể không thể được đặt hai lần bởi cùng một service. Hai giá trị cho một cài đặt sẽ để người thắng cho một thứ tự mà không ai đọc.

Chế độ của vòng điều khiển và setpoint của nó là hai cài đặt, và cả hai đều đặt được. Hãy đặt chế độ trước, vì setpoint cho auto vô nghĩa với vòng điều khiển đang để ở manual.

## Áp dụng công thức từ màn hình, một ô, một quy tắc, một script hoặc một agent

Bạn áp dụng nó từ bất kỳ nơi nào trong số này, và mỗi nơi đều làm đúng như sau:

* Màn hình Recipes.
* Ô của công thức trên màn hình Entities.
* Bước `apply_recipe` của quy tắc hoặc script.
* `apply_recipe` của MCP.
* `POST /api/services/scene/turn_on`.

### 1. Kiểm tra toàn bộ, từ chối toàn bộ

Trước khi bất kỳ giá trị nào đi đâu, HotLoop kiểm tra tất cả những điều này:

* Các tham số được kiểm tra với trường của chúng. **Giá trị không bao giờ bị dời đi cho vừa.** Con số đi tới nhà máy chính là con số ai đó đã nhập, hoặc không có gì đi:
  * 450 ở trường có tối đa 400 bị từ chối, không bị cắt còn 400.
  * `"250"` cho một số bị từ chối, không được phân tích.
  * 255 ở bước 10 bị từ chối, không được làm tròn.
* Quyền riêng của công thức, khi nó nêu một quyền (bên dưới), và các công tắc ghi MCP, cho một agent.
* Điều kiện tiên quyết, được đánh giá với nhà máy như hiện tại.
* Mọi biểu thức dữ liệu. Biểu thức nào thất bại sẽ làm công thức bị từ chối, vì target không bao giờ được gửi mà thiếu giá trị nó lẽ ra phải có.
* Không gì khác trong tiến trình này đang ghi vào một trong các thực thể của nó (xem Chồng lấn bên dưới).
* **Mọi target, với cùng các kiểm tra của Safe writes mà lệnh ghi của nó sẽ gặp, mà không ghi hay kiểm toán gì.** Các kiểm tra là:
  * Ghi đang bật.
  * Tag ghi được.
  * Giá trị nằm trong khoảng của tag.
      * Thực thể được bật và nhận giá trị. Điều đó gồm bước, các lựa chọn của nó và vòng điều khiển ở manual cho đầu ra của nó.
  * Thiết bị đã kết nối.

**Nếu bất cứ gì thất bại, cả công thức bị từ chối và không gì được ghi.** Bạn không bao giờ nhận mười target đầu rồi mới bị từ chối. Bạn nhận mọi lý do, không chỉ lý do đầu tiên, để operator sửa một công thức bốn mươi target trong một lần. Mỗi target nói nó là gì: `would_write`, `refused` với lời của cổng, hoặc `not_sent`.

### 2. Ghi theo thứ tự, dưới một call id, và không bao giờ hoàn tác

Sau đó các target đi ra theo thứ tự, mỗi cái qua Safe writes, và không có cửa hông. Mỗi lệnh ghi mang **call id** của lần áp dụng. Bạn tìm cả lần áp dụng bằng `GET /api/writes?call=<id>`, trong dấu vết kiểm toán cạnh mọi lệnh ghi khác.

Một kiểm tra có thể qua mà lệnh ghi vẫn thất bại ngay sau đó. PLC có thể trả lời lệnh ghi bằng ngoại lệ. Cáp có thể bị đá ra, hoặc ai đó có thể gỡ kích hoạt tag giữa lúc kiểm tra và lệnh ghi. **Target đầu tiên không đi qua sẽ dừng lần áp dụng.** Những cái sau nó không được gửi, và ghi `skipped`.

**Không gì đã ghi bị hoàn tác.** Điều này là có chủ ý và theo quy tắc mà mọi lệnh ghi của HotLoop tuân theo, vì hoàn tác chính nó là một lệnh ghi:

* Nó được thực hiện mà không ai yêu cầu.
* Nó rơi lên thiết bị đã di chuyển.
* Nó rơi vào lúc có gì đó vừa chứng minh nhà máy không hành xử như mong đợi.

Đó là cách một công thức áp dụng dở dang biến thành một dây chuyền hoàn toàn rối. Quyết định làm gì là việc của operator. Operator nhận đúng thông tin để làm điều đó:

```text
PARTIAL v3: 2 of 5 written before one failed, nothing undone
  1. set_mode loop.line_02_die_tic: written, verified
  2. set_setpoint loop.line_02_die_tic: written, verified
  3. set_value number.line_02_speed: failed: the device answered the write with an exception
  4. turn_on switch.line_02_heater: skipped
  5. select_option input_select.product: skipped
```

Mỗi target kết thúc ở một trong bốn trạng thái:

* `written`.
* `failed`: nó đã đi ra và thiết bị nói không, hoặc không nói gì, nên không biết nó có tác dụng không.
* `not_sent`: cổng từ chối nó vào phút chót.
* `skipped`.

Lần áp dụng là `applied` khi mọi target đã được ghi. Nó là `partial` khi một số được ghi, và `failed` khi cái đầu tiên không được ghi.

Màn hình Recipes khi đó đưa ra **Apply the remaining targets**. Đó là một lần áp dụng mới cho các target chưa được ghi, với cùng phiên bản và tham số. Nó lại được kiểm tra trọn vẹn trước và được kiểm toán dưới call id riêng. Cha của nó là `application:<id>`, nên hai cái được tìm cùng nhau. Nó không bao giờ tự động. Ai đó xem chuyện gì đã xảy ra, sửa thứ đã làm nó dừng, và nhấn nút.

### 3. Đọc lại, vì đã ghi không có nghĩa là đã nhận

PLC có thể nhận một lệnh ghi và logic của chính nó ghi đè ở lần quét tiếp theo. Thanh ghi có tỷ lệ có thể nhận 12,34 và giữ 12,3. Vì vậy sau lệnh ghi cuối cùng, HotLoop đọc lại từng giá trị đã ghi:

* Với target trên thiết bị, nó chỉ chấp nhận số đọc **được lấy sau lệnh ghi**. Bộ đệm nhớ những gì thiết bị nói trước đó không xác nhận được gì.
* Nó đọc từ trạng thái của thực thể. Với van, động cơ và vòng điều khiển nó đọc thuộc tính mà service đặt, tức là một trong các thuộc tính này:
  * `current_position`, `speed`, `setpoint` hoặc `mode`.
* Một số khớp trong phạm vi một phần triệu của chính nó. Thanh ghi float trả lại 0,1 thành 0,10000000149, đó là cùng một setpoint. Mọi thứ khác phải khớp đúng.

Mỗi target đã ghi là **`verified`** khi đọc lại được. Nó là **`unconfirmed`** nếu chưa được trong `verify_sec`, và dòng nói thay vào đó đã đọc được gì:

```text
  3. set_value number.line_02_speed: written, unconfirmed (not confirmed within 10s: read back 240, not 250)
```

Unconfirmed hiện màu **hổ phách**, không bao giờ màu xanh, trên màn hình Recipes. Đó là cảnh báo trong logbook và nhật ký hệ thống. Nó không phải thất bại, vì giá trị đã đi ra, thiết bị đã nhận, và lần áp dụng vẫn là `applied`. Đó là một cờ bảo hãy đi xem, vì thiết bị chưa hiện giá trị. Helper giữ giá trị riêng của nó, nên target helper được xác minh thẳng từ nó.

Câu trả lời trở về khi đọc lại xong, nên áp dụng một công thức mất tối đa `verify_sec`.

## Hai công thức không bao giờ ghi vào cùng một setpoint cùng lúc

Hai công thức xen kẽ các lệnh ghi vào cùng một setpoint để nó ở bất cứ giá trị nào đến sau, mà không phải công thức của ai. Vì vậy trong lúc một lần áp dụng đang ghi và đọc lại, nó giữ mọi thực thể nó nhắm tới. Lần áp dụng khác nhắm tới bất kỳ thực thể nào trong đó bị từ chối với `409`. Lời từ chối nói công thức nào đang cản, nên hãy chờ nó, rồi áp dụng.

Việc giữ nằm trong tiến trình. Lần áp dụng từ Gateway và một lần từ tiến trình `--mcp-stdio` cạnh nó không chặn nhau. Hãy chạy một bên ghi, hoặc giữ công thức của agent và của operator trên các thiết bị khác nhau.

## Mỗi thay đổi với những gì công thức ghi là một phiên bản mới, và phiên bản không bao giờ đổi

Tên, mô tả, nút thiết bị và quyền của công thức là của công thức, và đổi tại chỗ. **Những gì nó ghi là một phiên bản, và phiên bản không bao giờ bị đổi.** Lưu target, tham số, điều kiện tiên quyết hay `verify_sec` khác sẽ lưu phiên bản kế tiếp và biến nó thành phiên bản hiện tại. Phiên bản 3 mãi mãi đúng như ngày nó được lưu. Mỗi lần áp dụng ghi lại phiên bản và các tham số nó đã chạy. Những gì đã đi ra nhà máy thứ Ba tuần trước luôn có câu trả lời.

* Chỉ đổi tên, hoặc chỉ đổi ghi chú, không tạo phiên bản.
* Lần lưu vào phiên bản mà người khác đã thay thế bị từ chối với `409`. Thay đổi của họ không bao giờ bị lặng lẽ vứt đi. Trình soạn thảo gửi phiên bản nó đang sửa.
* Bạn có thể áp dụng phiên bản cũ hơn bằng cách chọn nó trong ngăn áp dụng hoặc gửi `"version": 2`. Lần áp dụng nói đó là phiên bản 2.
* Ngăn Versions cho thấy mọi phiên bản với người lưu và ghi chú của họ. Nó cũng cho thấy cái gì đổi so với phiên bản trước, từng target một.

Xóa công thức xóa các phiên bản của nó. Các lần áp dụng của nó được giữ, vì chúng là những gì đã gửi tới nhà máy và lịch sử đó tồn tại lâu hơn công thức.

## Chụp một dây chuyền đang chạy thay vì gõ bốn mươi target

Không ai viết tay công thức bốn mươi target khi dây chuyền đã đang chạy loại A. **Capture** lấy các thực thể bạn chọn và soạn thảo một công thức. Bản nháp đặt từng cái về đúng giá trị nó đang giữ ngay bây giờ, theo thứ tự bạn đã chọn:

* Giá trị của một số.
* Bật hoặc tắt của một công tắc.
* Lựa chọn của một select.
* Vị trí của một van.
* Tốc độ của một động cơ.
* Chế độ của một vòng điều khiển, rồi setpoint của nó.

Bạn đặt tên cho bản nháp, tỉa bớt, biến các số đổi theo từng đơn hàng thành tham số, và lưu.

Thực thể có giá trị không rõ, hoặc không đáng tin, bị **từ chối, không được chụp**. Điều đó gồm số đọc có chất lượng khác good, `unknown`, `unavailable` và thực thể bị vô hiệu hóa. Công thức dựng từ số đọc xấu ghi số đọc xấu trở lại nhà máy mỗi lần ai đó áp dụng nó.

## Operator áp dụng công thức, kỹ sư viết chúng

Operator áp dụng công thức (`recipes.apply`), admin viết chúng (`recipes.write`), và mọi người đọc chúng (`recipes.read`). Nạp loại A là việc operator có mặt để làm. Quyết định loại A là gì là quyết định của kỹ sư.

Công thức có thể nêu một quyền hẹp hơn của riêng nó, như `"apply_permission": "recipes.apply.night_setback"`. Khi đó việc áp dụng cũng cần quyền đó, và vai trò operator không có nó. Hãy thêm nó vào danh sách quyền của từng người được phép áp dụng công thức đó:

```json
["recipes.read", "recipes.apply", "recipes.apply.night_setback"]
```

`recipes.apply.*` cấp quyền của mọi công thức, và admin giữ mọi thứ.

Người dùng không có quyền bị từ chối, và **lời từ chối nằm trong bản ghi**. Nó nằm trong lịch sử của công thức kèm tên họ, như mọi lần áp dụng khác. Thực thể scene hoạt động theo cùng cách.

Agent không giữ quyền của người dùng nào, nên **agent không bao giờ áp dụng công thức nêu quyền riêng**. Nó có thể đọc công thức và hỏi liệu nó có áp dụng được không, và câu trả lời nói vì sao không.

## Điều kiện tiên quyết chặn những con số đúng vào khoảnh khắc sai

```json
"precondition": "states['input_boolean.line_ready'] == 'on' and float(states['sensor.line_02_die_temp']) < 250"
```

Điều kiện tiên quyết nằm trong ngôn ngữ tự động hóa. Khi ai đó nhấn Apply, HotLoop đánh giá nó:

* Với nhà máy như vào đúng lúc đó.
* Với các tham số là `vars`.

Sai thì công thức bị từ chối và nói vậy. Điều kiện tiên quyết bảo vệ khỏi việc áp dụng con số đúng vào lúc sai, và nó không phải interlock. Interlock nằm trong PLC, nơi nó vẫn hoạt động khi mạng không hoạt động.

## Áp dụng công thức từ một quy tắc, một script hoặc một agent

Quy tắc hoặc script áp dụng một công thức bằng bước `apply_recipe` (xem [Tự động hóa](/vi/iot/automations/)):

```json
{"type": "apply_recipe", "params": {"recipeId": "grade_a", "params": {"speed": 250}}}
```

Nó áp dụng công thức với tư cách quy tắc, `automation:<id>`, hoặc script, `script:<id>`, với nguồn của lần chạy đó trên mọi lệnh ghi. Cha của lần áp dụng là lần chạy. Bước này thất bại trừ khi mọi target đã được ghi. Giá trị unconfirmed không làm nó thất bại, và vết ghi `NOT confirmed by read-back`. Lần chạy thử của script cũng kiểm tra công thức.

Qua MCP, ba công cụ đảm nhận việc này:

* `list_recipes` cho thấy mọi công thức với target và tham số của nó.
* `validate_recipe` hỏi liệu một công thức có áp dụng được ngay bây giờ không.
* `apply_recipe` áp dụng nó, với lý do **bắt buộc**.

Lệnh ghi của agent mang nguồn `mcp`, nên cổng áp dụng cho mọi lệnh. Khi ghi bị tắt (`HOTLOOP_ALLOW_WRITES`), `apply_recipe` bị từ chối trước khi kiểm tra bất cứ gì. Xem [Truy cập của agent](/vi/iot/mcp/#công-thức).

## Mỗi công thức là một thực thể bạn có thể xem, áp dụng và dùng làm trigger

Mỗi công thức là một thực thể `scene`. Trạng thái của nó là thời điểm lần áp dụng gần nhất đã ghi gì đó, hoặc `unknown` trước lần đầu. Thuộc tính của nó nói lần áp dụng mới nhất diễn ra thế nào:

* `last_result`, `last_version`, `last_applied_by` và `last_application`.
* `unconfirmed`, khi chừng đó giá trị của một lần áp dụng không đọc lại được.

Ô của nó có nút Apply, và `scene.turn_on` áp dụng nó, với `params` và `version` trong dữ liệu. Quy tắc có thể có trigger trên trạng thái của nó, chuyển một lần cho mỗi lần áp dụng có ghi gì đó. Xóa công thức làm thực thể của nó thành mồ côi, như xóa script.

## Bản ghi giữ mọi lần áp dụng, cả những lần bị từ chối

Mỗi lần áp dụng, kể cả bị từ chối, là một hàng của `recipe_applications`. Hàng đó giữ công thức, phiên bản và các tham số. Nó giữ ai áp dụng, từ đâu và vì sao. Nó cũng giữ call id, mỗi target ra sao và liệu có đọc lại không.

Hàng được mở trước lệnh ghi đầu tiên và khép sau khi đọc lại. Lần áp dụng mà tiến trình chết giữa chừng vì thế vẫn nói rằng nó đã bắt đầu. Lần khởi động kế tiếp của Gateway đánh dấu nó là `failed`, `interrupted by restart`, trỏ tới call id của nó trong nhật ký kiểm toán lệnh ghi. Không gì chạy tiếp nó.

Mỗi lần áp dụng là một dòng trong nhật ký hệ thống dưới scene. Nó cũng là một mục trong [logbook](/vi/iot/logbook/), loại `recipe`, cạnh các lệnh ghi nó đã thực hiện. Lịch sử của công thức giữ 5000 lần áp dụng mới nhất.

## Mọi tiến trình đều thấy mọi thay đổi

Mọi thay đổi của công thức và mọi lần áp dụng được thông báo tới mọi tiến trình trên cơ sở dữ liệu. Công thức được lưu trên một pod là công thức mà pod kia áp dụng. Lần áp dụng do một tiến trình `--mcp-stdio` thực hiện làm đổi thực thể scene của Gateway.

## Công thức, phiên bản và lần áp dụng quay lại cùng mọi bản sao lưu

Công thức, mọi phiên bản và mọi lần áp dụng nằm trong bản sao lưu, và quay lại đúng như cũ. Lần áp dụng mà bản sao lưu bắt gặp giữa chừng quay lại là `applying`. Nó được đánh dấu `failed` ở lần khởi động đầu, như sự cố. Xem [Sao lưu và khôi phục](/vi/iot/backup/).

## Mọi route công thức trong một bảng

[API HTTP](/vi/iot/api/#công-thức) có mọi tuyến. Tóm tắt:

| <span class="sr-only">Chi tiết</span> | <span class="sr-only">Chi tiết</span> |
|---|---|
| `GET /api/recipes` | mọi công thức, nội dung hiện tại và lần áp dụng gần nhất |
| `POST /api/recipes` | tạo một công thức, là phiên bản 1 |
| `POST /api/recipes/capture` | một bản nháp từ giá trị các thực thể đang giữ |
| `PUT /api/recipes/{id}` | lưu; nội dung mới là phiên bản mới |
| `GET /api/recipes/{id}/versions` | mọi phiên bản, như đã lưu |
| `POST /api/recipes/{id}/validate` | bây giờ nó có áp dụng được không? không có gì được ghi |
| `POST /api/recipes/{id}/apply` | áp dụng: `200` đã áp dụng, `409` bị từ chối, `502` một phần hoặc thất bại |
| `GET /api/recipes/{id}/applications` | mọi lần áp dụng, kể cả những lần bị từ chối |

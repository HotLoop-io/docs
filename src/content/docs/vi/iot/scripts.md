---
title: "Script quy trình"
description: "Viết một chu trình một lần, đặt tên và chạy từ quy tắc, màn hình hoặc MCP. Lần chạy thử đi qua cổng kiểm soát ghi thật trước khi có gì chuyển động."
---

Nhà máy nào cũng có vài quy trình chạy y hệt nhau mỗi lần. Chu trình CIP, xả dây chuyền và chuyển sang sản phẩm B là ba trong số đó. Ngày một tự động hóa thứ tư nhận bản sao mà chỉ ba cái nhận bản sửa là ngày bạn bị cắn. Vì vậy bạn viết quy trình một lần, đặt tên cho nó, và mọi thứ cần nó gọi nó bằng tên đó:

* Operator, từ màn hình Scripts.
* Quy tắc, bằng bước `call_script`.
* Agent, bằng `run_script`.
* Bất cứ thứ gì, qua `POST /api/services/script/turn_on`.

Script nói ngôn ngữ tự động hóa và chạy trên cùng bộ chạy chuỗi mà các hành động của quy tắc chạy. Mọi lệnh ghi nó thực hiện đều đi qua Safe writes. Nó không có cửa hông, và chưa bao giờ có.

## Script là một chuỗi có tên với các đầu vào có kiểu

```json
{
  "id": "cip_cycle",
  "name": "CIP cycle",
  "description": "Caustic wash, rinse, done. Tank must be empty.",
  "fields": [
    {"name": "minutes", "label": "Wash time", "type": "number", "min": 5, "max": 60, "step": 5, "unit": "min", "required": true},
    {"name": "circuit", "type": "select", "options": ["tank_1", "tank_2"], "default": "tank_1"}
  ],
  "sequence": [
    {"type": "condition", "params": {"expression": "float(states['sensor.cip_tank_level']) < 5"}},
    {"type": "call_service", "params": {"entityId": "switch.cip_pump", "service": "switch.turn_on"}},
    {"type": "delay", "params": {"seconds": 5}},
    {"type": "wait", "params": {"expression": "float(states['sensor.cip_return_temp']) > 70", "timeoutSec": 900}},
    {"type": "log_event", "params": {"message": "CIP on {{ vars.circuit }} for {{ vars.minutes }} minutes"}},
    {"type": "call_service", "params": {"entityId": "switch.cip_pump", "service": "switch.turn_off"}}
  ],
  "mode": "skip",
  "maxRuntimeSec": 1800
}
```

* **`id`** là chữ thường, chữ số và dấu gạch dưới, bắt đầu bằng một chữ cái. Nó cũng là object id của thực thể, nên cái này là `script.cip_cycle`, và không bao giờ đổi.
* **`fields`** là những gì một lần chạy nhận. Chúng là các đầu vào có kiểu giống nhau ở mọi nơi trong HotLoop:
  * `number` với `min`, `max`, `step` và `unit`.
  * `text` với `max_length` và `pattern`.
  * `boolean`.
  * `select` với `options`.
  * `entity` với các `domain` mà nó nhận.
  * `duration` (giây, hoặc `90s`, `1h30m`).
  * `alarm` và `tag`.

  Mỗi trường có thể là `required` hoặc có `default`. Giá trị mặc định mà chính trường của nó sẽ từ chối bị từ chối khi bạn lưu. Một bước đọc trường dưới dạng `vars.<name>`.
* **`sequence`** là toàn bộ ngôn ngữ tự động hóa, và [Tự động hóa](/vi/iot/automations/) có mọi bước. Các loại bước là:
  * `call_service`, `write_tag`, `condition`, `wait` và `stop`.
  * `call_script`, `set_variable`, `delay`, `log_event` và những bước còn lại.
* **`mode`** và **`maxRuntimeSec`** ở bên dưới.

Script được biên dịch khi lưu, như một quy tắc. Tất cả những điều sau bị từ chối khi lưu:

* Một bước không giải mã được.
* Một biểu thức không biên dịch được.
* Một lần chờ dài hơn mức một lần chạy chịu được.
* Một trường vô nghĩa.

Bạn biết điều đó trong trình soạn thảo, không phải lúc 3 giờ sáng khi máy bơm đang nửa chừng một lượt rửa.

## Trường được kiểm tra và không bao giờ bị sửa, nên giá trị là cái mà ai đó đã nhập

Trước khi bước đầu tiên chạy, HotLoop kiểm tra những gì lần chạy được đưa với các trường. Mọi giá trị phải là cái mà trường của nó nhận, và mọi giá trị bắt buộc phải có mặt. Trường mà script không có là lỗi, không phải thứ bị lặng lẽ bỏ qua.

**Giá trị không bao giờ bị dời đi cho vừa.** Những trường hợp này bị từ chối, không được sửa:

* 70 phút ở trường có tối đa 60 bị từ chối, không bị cắt còn 60.
* `"12"` cho một số bị từ chối, không được phân tích.
* 12,5 ở bước 5 bị từ chối, không được làm tròn.

Giá trị tiếp tục đi ra lệnh cho thiết bị chính là cái mà ai đó đã nhập, hoặc không có gì chạy cả. Lần chạy bị từ chối không để lại lần chạy nào, vì không có gì bắt đầu.

## Chạy script từ màn hình, một ô, API, một quy tắc hoặc một agent

| Từ | Cách | Cần |
|---|---|---|
| Màn hình Scripts | **Chạy** trên thẻ của nó, điền biểu mẫu | `scripts.run` |
| Thực thể của nó | **Chạy** trên ô của nó, hoặc `POST /api/services/script/turn_on` với các trường làm dữ liệu | `scripts.run` |
| API | `POST /api/scripts/{id}/run` với `{"fields": {...}, "reason": "..."}` | `scripts.run` |
| Một quy tắc | một bước `call_script` | quyền của chính quy tắc |
| Một tác nhân | `run_script` qua MCP | ghi qua MCP đang bật |

Operator chạy script và admin viết chúng. Chạy chu trình CIP là lý do nút đó tồn tại. Quyết định chu trình CIP mở những van nào là quyết định của kỹ sư, và vẫn là như vậy.

Lần chạy trả lời ngay khi nó bắt đầu, kèm id của nó. Yêu cầu `wait` thì nó trả lời khi kết thúc. Câu trả lời mang kết quả và dấu vết của mọi bước. **Stop** hủy mọi lần chạy của script ngay tại chỗ nó đang ở, ở mọi tiến trình, kể cả một lần chờ hay delay. Dùng `POST /api/scripts/{id}/stop` hoặc `script.turn_off`. Những gì một bước đã ghi vẫn được ghi. Hoàn tác cũng là một lệnh ghi, thực hiện mà không ai yêu cầu, lên thiết bị đã di chuyển. Đó là quyết định của operator, không phải của chúng tôi.

## Mọi lệnh ghi đều đi qua cổng

Script chạy với tên **`script:<id>`**. Mọi lệnh ghi, mọi service call và mọi dòng nhật ký của nó đều mang tên đó làm người thực hiện. Mọi lệnh ghi được kiểm toán theo tên đó trong `GET /api/writes`, dù bị từ chối hay không. **Nguồn** là người bắt đầu lần chạy: `ui` từ màn hình, `automation` từ quy tắc, `mcp` từ agent.

Điều đó quan trọng vì cổng quyết định theo nguồn, nên script mà agent khởi động ghi dưới tên `mcp`. Khi `HOTLOOP_ALLOW_WRITES` tắt, mọi lệnh ghi của nó bị từ chối. `write_tag` của chính agent cũng sẽ bị từ chối. `run_script` và `script.turn_on` của agent từ chối ngay từ đầu trong trường hợp đó. Chúng không chạy script mà mọi lệnh ghi đều sẽ bị bật lại.

Lần chạy ghi lại ai yêu cầu (`actor`), bằng cách nào (`source`) và cái gì gọi nó (`parent`: `automation_run:812`, `script_run:77`). Bạn có thể lần từ một lệnh ghi ngược về quy tắc, script và con người hay agent đứng sau.

## Kiểm tra script với nhà máy thật trước khi chạy

Dùng `POST /api/scripts/{id}/run?dry_run=true`, **Check first** trong ngăn chạy, hoặc `run_script` với `dryRun`. Các trường được kiểm tra theo cùng cách. Rồi mọi bước được duyệt qua với nhà máy đúng như ngay lúc này:

* Mọi `write_tag` và `call_service` được đưa qua các kiểm tra của chính Safe writes. Đó là cùng mã mà lệnh ghi thật chạy. Vì vậy lần chạy thử không thể nói có với thứ mà lệnh ghi thật sẽ từ chối. Không có gì được ghi và không có gì được kiểm toán.
* `condition` được đánh giá ngay bây giờ, và điều kiện sai kết thúc lượt duyệt ở nơi nó sẽ kết thúc lần chạy.
* `set_variable` được gán, nên các bước sau nó thấy những gì chúng sẽ thấy.
* `call_script` duyệt script mà nó gọi, với các bước được đánh số dưới lời gọi (`3.1`, `3.2`).
* `wait`, `delay` và bất cứ gì không ghi vào thiết bị là `not_checked`. Ví dụ là một thông điệp, một lệnh gọi HTTP và một báo động được nâng lên. Lần chạy thử không chờ mười lăm phút để cho bạn biết bồn sẽ đọc gì lúc đó.

Lệnh ghi đầu tiên bị từ chối kết thúc lượt duyệt, vì nó sẽ kết thúc lần chạy. Câu trả lời nói bằng lời của cổng: `step 2 (call_service): cip/pump: this tag is not marked writable`.

Lần chạy thử sạch là lời khuyên, không phải lời hứa. Thiết bị có thể rớt và ai đó có thể gỡ kích hoạt một tag. Một lần chờ cho nhà máy mọi thời gian nó cần để đổi ý giữa lần kiểm tra của bạn và bước đó.

## Chế độ chạy quyết định lần chạy thứ hai làm gì

Chế độ nói lần chạy đã yêu cầu gì khi một lần chạy khác của cùng script đang diễn ra. Nó dùng cùng những từ mà quy tắc dùng, với một điểm khác.

| Chế độ | Lần chạy thứ hai |
|---|---|
| `skip` | bị từ chối, `409`, và một lần chạy `skipped` trong lịch sử nói rõ lý do. **Mặc định**, và là câu trả lời đúng cho mọi thứ điều khiển thiết bị |
| `queue` | chờ đến lượt và bắt đầu khi lần chạy phía trước kết thúc. Chỉ sâu một lượt: lần thứ ba bị từ chối |
| `restart` | hủy lần đang chạy ngay tại chỗ, rồi bắt đầu sau khi nó đã dừng. Hai lần chạy không bao giờ chồng lên nhau |
| `parallel` | chạy song song |

Hàng đợi của quy tắc lặng lẽ bỏ lần chạy chờ cũ hơn, còn hàng đợi của script từ chối lần mới hơn một cách rõ ràng. Quy tắc được kích hoạt bởi trigger không quan tâm. Ai đó, hoặc thứ gì đó, yêu cầu một script và có thể đang chờ câu trả lời. "Lần chạy của bạn lặng lẽ không bao giờ xảy ra" không phải là câu trả lời.

Bước `call_script` chờ một script đang bận sẽ thất bại (`script busy`). Bước không chờ ghi chú điều đó trong vết và đi tiếp. Tất cả những gì nó định làm là khởi động script.

`maxRuntimeSec` giới hạn một lần chạy, và bằng năm phút khi nó là không. Lần chạy hết mức đó là `timed_out`. Điều đó đúng giữa các bước và giữa chừng một lần chờ.

## Script gọi script dừng trước khi thành vòng lặp

Bước `call_script` chạy một script từ quy tắc hoặc từ script khác. Với `wait`, bước lấy kết quả của script làm kết quả của mình. Script là một phần của lần chạy đã gọi nó. Hủy bên gọi, hoặc để nó hết thời gian, thì script nó đang chờ cũng dừng. Không có `wait`, script được khởi động và để tự kết thúc.

Hai giới hạn giữ script khỏi vòng lặp:

* **Script sẽ gọi chính nó bị từ chối khi lưu**, trực tiếp hay qua bất kỳ chuỗi script nào khác. Lời từ chối ghi `script b would call itself: b calls a calls b`. Việc sửa khép một vòng lặp cũng vậy.
* **Sâu năm cấp, lúc chạy.** Script thứ sáu trong một chuỗi làm hỏng bước lẽ ra gọi nó, và cả chuỗi. Vòng lặp có thể lọt qua khi lưu nếu hai tiến trình lưu hai nửa của nó cùng lúc. Lần chạy sẽ bắt được. Script đã đang chạy trong chuỗi của chính nó bị từ chối, không chạy lần hai.

## Mỗi script là một thực thể bạn có thể xem, chạy và dùng làm trigger

Mỗi script là một thực thể, `script.<id>`, platform `script`. Trạng thái của nó là `on` khi một lần chạy của nó đang diễn ra, ở bất kỳ tiến trình nào, và `off` khi không có lần nào. Thuộc tính của nó mang `mode`, `fields` và số lần chạy đang diễn ra (`current`). Chúng cũng cho biết lần khởi động gần nhất và nó kết thúc ra sao.

Thực thể nằm trên màn hình Entities với nút **Run**, trong `list_entities` qua MCP và trong `/api/states`. Quy tắc có thể có trigger state trên nó: "khi chu trình CIP tắt, ghi lại mẻ". Xóa một script làm thực thể của nó thành mồ côi, như xóa định nghĩa báo động. Admin xóa thực thể mồ côi khi không còn gì tham chiếu tới nó.

## Lịch sử chạy cho biết ai chạy gì và kết thúc ra sao

Mỗi lần chạy là một hàng trong `script_runs`. Hàng đó giữ ai chạy và bằng cách nào, và các trường nó được đưa sau khi đã kiểm tra. Nó giữ dấu vết của mọi bước, với đầu vào đã được giải quyết chứ không phải mẫu. Nó cũng giữ lần chạy kết thúc ra sao và vì sao.

Bạn đọc nó qua `GET /api/scripts/{id}/runs` và ngăn chạy. [Logbook](/vi/iot/logbook/) hiện các lần chạy script với loại `script`. Nó tìm chúng theo thực thể của script hoặc bất cứ gì một lần chạy đã ghi. Lịch sử giữ 500 lần chạy mới nhất của mỗi script, cùng giới hạn mà các lần chạy tự động hóa có.

Hàng của lần chạy được mở trước bước đầu tiên và khép sau bước cuối. Khi tiến trình dừng, nó hủy mọi lần chạy đang diễn ra ngay tại chỗ và ghi `cancelled: interrupted by restart`. Sự cố có thể cắt ngang một lần chạy mà không còn ai để khép hàng của nó. Gateway đánh dấu lần chạy đó theo cách tương tự ở lần khởi động sau.

**Không gì chạy tiếp một lần chạy.** Tiếp tục từ bước bốn của chu trình CIP một giờ sau, không ai yêu cầu, còn tệ hơn nói rằng nó đã dừng. Nhà máy đã đi tiếp.

## Nhiều hơn một tiến trình chạy script, và tất cả đều đồng thuận

Gateway và một tiến trình `--mcp-stdio` cạnh nó (hoặc hai pod giữa đợt rollout) đều chạy script. Trạng thái của lần chạy nằm trong cơ sở dữ liệu, và mọi tiến trình lắng nghe thay đổi trên `hotloop_script`. Vì vậy:

* Script khởi động ở một tiến trình hiện `on` trong thực thể của mọi tiến trình.
* Script được lưu trên một pod là script trên pod kia. Các lần chạy của nó ở đó bị hủy nếu các bước của nó đã đổi.
* **Stop** dừng mọi lần chạy của nó, ở mọi tiến trình.

Chế độ chạy được giữ theo từng tiến trình. Hai tiến trình có thể mỗi bên khởi động một lần chạy của script `skip` cùng một khoảnh khắc. Khi trình hỗ trợ của agent và màn hình của operator chạy cùng một quy trình trong cùng một giây, đội của bạn quyết định chuyện gì xảy ra. Không khóa nào của chúng tôi giải quyết điều đó.

## Script và các lần chạy của chúng quay lại cùng mọi bản sao lưu

`scripts` và `script_runs` nằm trong mọi bản sao lưu và quay lại khi khôi phục, cùng lịch sử. Lần chạy mà bản sao lưu bắt gặp giữa chừng quay lại là `running`. Nó được đánh dấu `interrupted by restart` ở lần khởi động đầu, như mọi lần chạy khác. Xem [Sao lưu và khôi phục](/vi/iot/backup/).

## Quyền cho mọi route script, theo vai trò

Mọi tuyến, quyền của nó và các câu trả lời của nó nằm trong [API HTTP](/vi/iot/api/#script).

| Quyền | người xem | vận hành viên | quản trị viên |
|---|---|---|---|
| `scripts.read`: liệt kê chúng, các lần chạy của chúng | có | có | có |
| `scripts.run`: chạy, chạy thử, dừng, `script.turn_on`/`turn_off` | không | có | có |
| `scripts.write`: tạo, sửa, xóa | không | không | có |

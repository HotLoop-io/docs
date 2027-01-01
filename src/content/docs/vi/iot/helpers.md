---
title: "Trợ thủ"
description: "Những giá trị thuộc về người trong nhà máy, như mục tiêu mẻ hay ca nào đang làm: công tắc, số, lựa chọn, văn bản, bộ đếm, bộ hẹn giờ và lịch."
---

Một phần những gì nhà máy vận hành không bao giờ nằm trong thanh ghi:

* "Dây chuyền 2 đang chuyển đổi sản phẩm."
* "Mục tiêu mẻ hôm nay là 1.250 kg."
* "Ca B đang làm."
* "Mười hai chi tiết bị loại từ lần đặt lại cuối."
* "Đợt xả còn chín phút."

Những giá trị này do con người trong nhà máy nắm, và quy tắc và màn hình vẫn cần chúng. Helper là một giá trị do con người trong nhà máy nắm, và HotLoop có bảy loại.

Helper là một thực thể như mọi thực thể khác, với `entity_id`, trạng thái, thuộc tính và service. Nó nằm trên cây thiết bị, và xuất hiện ở:

* `/api/states`.
* Màn hình Entities.
* `list_entities` qua MCP.
* Trigger state của một tự động hóa.

Điểm khác là nơi giá trị của nó nằm. HotLoop giữ nó trong cơ sở dữ liệu, và **không service nào của helper ghi tag**.

## Bảy loại helper bao gồm công tắc, số, lựa chọn, văn bản, bộ đếm, bộ hẹn giờ và lịch

| Miền | Trạng thái | Tùy chọn | Dịch vụ |
|---|---|---|---|
| `input_boolean` | `on` / `off` | `initial` (true/false), `restore` | `turn_on`, `turn_off`, `toggle` |
| `input_number` | con số, `"1250"` | `min`, `max` (cả hai bắt buộc), `step` (mặc định 1), `mode` (`slider` hoặc `box`), `initial`, `restore` và một `unit_of_measurement` | `set_value {value}`, `increment`, `decrement` |
| `input_select` | lựa chọn | `choices` (bắt buộc, tối đa 100), `initial`, `restore` | `select_option {option}`, `select_next {cycle}`, `select_previous {cycle}` |
| `input_text` | văn bản | `max_length` (mặc định và giới hạn trên 255), `pattern`, `initial`, `restore` | `set_value {value}` |
| `input_counter` | một số nguyên | `initial` (mặc định 0), `step` (mặc định 1), `min`, `max`, `restore` | `increment`, `decrement`, `reset`, `set_value {value}` |
| `timer` | `idle` / `active` / `paused` | `duration_sec` (bắt buộc, từ 1 giây đến 7 ngày), `restore` | `start {duration}`, `pause`, `cancel`, `finish` |
| `schedule` | `on` / `off` | `schedule` (bắt buộc) | không có: nó chạy theo đồng hồ |

Bộ đếm là `input_counter`, không phải `counter`. `counter` đã là thực thể tổng hợp của PLC mà lệnh đặt lại ghi vào tag, và nó giữ nguyên như vậy.

HotLoop kiểm tra mọi tùy chọn khi helper được lưu, và kiểm tra `initial` với tất cả những tùy chọn còn lại. Một `input_number` từ 0 đến 100 mà bắt đầu ở 150 bị từ chối, không bị cho bắt đầu ở 100. Tùy chọn mà domain không nhận là lỗi, không phải cài đặt bị lặng lẽ bỏ qua. Các tùy chọn của helper (`initial`, `restore`, `choices`, `duration_sec`, `mode`, `schedule`) bị từ chối ở mọi domain khác vì cùng lý do.

## Admin tạo một helper chỉ trong một bước

Admin tạo helper (`entities.write`). Dùng **New helper** trên màn hình Entities, hoặc API:

```
POST /api/helpers
{"name": "Batch target", "domain": "input_number", "unit_of_measurement": "kg",
 "options": {"min": 0, "max": 5000, "step": 50, "initial": 1000}}
```

`entity_id` được tạo từ tên (`input_number.batch_target`) trừ khi bạn đưa một cái. Còn hai route nữa:

* `PUT /api/helpers/{entity_id}` đổi tên, biểu tượng, đơn vị hoặc tùy chọn của nó.
* `DELETE /api/helpers/{entity_id}` xóa nó cùng giá trị của nó.

Toàn bộ API nằm ở [HTTP API](/vi/iot/api/#trợ-thủ).

Thay đổi tùy chọn khiến giá trị hiện tại của helper nằm ngoài chúng bị từ chối. Điều đó gồm việc thu hẹp khoảng quá giá trị và gỡ lựa chọn đang được chọn. Hãy đặt giá trị trước, hoặc chọn tùy chọn có chứa nó. Giá trị không bao giờ bị dời đi cho vừa.

## Operator đặt helper, và helper không ghi tag nào

Ai có `helpers.write` thì đặt được helper. Operator có quyền đó, vì vận hành bộ chọn ca và đếm phế phẩm là vận hành chứ không phải cấu hình. Viewer thì không. Nó không phải `values.write`, vì helper không ghi tag.

Đặt một helper là một service call của thực thể, cùng lệnh gọi mà mọi thực thể khác nhận:

```
POST /api/services/input_counter/increment   {"entity_id": "input_counter.scrap", "reason": "short shot"}
POST /api/services/timer/start               {"entity_id": "timer.purge", "duration": "0:15:00"}
```

Phản hồi cho biết helper bây giờ là gì: `{"call_id": "...", "state": "13", "writes": []}`. `?dry_run=true` cũng dùng được. Nó trả lời bằng đúng lời mà cuộc gọi thật sẽ trả lời, mà không đổi gì.

Helper có ô riêng trên màn hình Entities. Mỗi thay đổi được xác nhận trước, kèm lý do, như mọi lệnh khác. Ô đó mang các điều khiển cho ai có `helpers.write`.

Từ MCP không có công cụ mới:

* `list_entities` tìm helper.
* `get_states` đọc chúng.
* `call_service` đặt chúng.

Agent chỉ đổi được helper khi `HOTLOOP_ALLOW_WRITES` bật, cùng công tắc mà lệnh ghi tag cần. Helper không di chuyển thiết bị, nhưng quy tắc tác động lên nó. Agent gạt công tắc chuyển đổi sản phẩm là agent khởi động bất cứ gì quy tắc chuyển đổi làm.

## Giá trị mà helper không nhận thì bị từ chối, không bao giờ bị cắt cho vừa

Giá trị bị từ chối không đổi gì. Những trường hợp sau bị từ chối:

* Một số ngoài `min`..`max`, hoặc lệch khỏi `step` của nó (tính từ `min`).
* Một `increment` vượt `max`, hoặc một `decrement` vượt `min`. Chúng bị từ chối và không dừng ở giới hạn, vì "dừng ở giới hạn" là giá trị không ai yêu cầu.
* Một lựa chọn không nằm trong các lựa chọn, và `select_next` quá lựa chọn cuối khi `cycle: false`.
* Văn bản dài hơn `max_length`, hoặc không khớp `pattern`. Toàn bộ văn bản phải khớp.
* Bộ đếm không phải số nguyên, hoặc vượt `min` hay `max` của bộ đếm.
* Bộ hẹn giờ bị tạm dừng khi nó không chạy, hoặc bị hủy hay hoàn tất khi nó nhàn rỗi.
* Bộ hẹn giờ khởi động cho ít hơn một giây hoặc nhiều hơn bảy ngày.
* Helper bị vô hiệu hóa, người gọi không có `helpers.write`, và agent khi ghi MCP bị tắt.

Mỗi lần từ chối là một cảnh báo trong nhật ký hệ thống (`GET /api/events`) gắn với helper. Nó nói ai yêu cầu và vì sao bị từ chối, đúng như một lần xác nhận báo động bị từ chối. Sai sót ngay trong yêu cầu là lỗi của người gọi, và nó trả lời 400 và không ghi gì. Ví dụ là trường mà service không nhận và `"50"` ở chỗ cần một số.

## Mỗi thay đổi đều được ghi lại: ai, gì và vì sao

Mỗi thay đổi là một dòng trong nhật ký hệ thống gắn với helper. Dòng đó nói ai thực hiện thay đổi, từ gì sang gì, và call id. Nó cũng nói thay đổi đến từ đâu và lý do, nếu có.

```
otto   input_counter.increment: 12 -> 13; reason: short shot
system timer finished: active -> idle, due at 2026-09-27T21:10:00Z
```

Dòng được ghi trong cùng giao dịch với giá trị. Không bao giờ có thay đổi mà không có dòng, hoặc dòng mà không có thay đổi.

Thay đổi trạng thái cũng là một dòng trong [logbook](/vi/iot/logbook/). Nó được ghi trong cùng giao dịch, với cùng người thực hiện, nguồn và call id. Tiến trình thực hiện thay đổi sẽ ghi nó, dù là tiến trình nào. Vì vậy thay đổi của agent qua `--mcp-stdio` cũng được ghi, và ghi một lần. Các dòng của helper không bao giờ bị giới hạn tốc độ, vì mỗi dòng là ai đó đang quyết định điều gì. Cuộc gọi không đổi gì thì có trong nhật ký hệ thống nhưng không có trong logbook. Một số được đặt đúng giá trị nó đang có là một ví dụ.

## Helper giữ giá trị qua khởi động lại

Gateway quay lại với ca vẫn là B và bộ đếm vẫn là 13. Đặt `restore: false` cho helper cần bắt đầu mới mỗi lần, như bộ đếm "từ lần khởi động lại cuối". Gateway đặt nó về giá trị ban đầu khi khởi động, và nói vậy trong nhật ký.

Chỉ chính Gateway làm việc đó. Tiến trình `--mcp-stdio` mà agent khởi động cạnh một Gateway đang chạy giữ cùng các helper và nghe mọi thay đổi. Nó không bao giờ đặt lại gì, vì đặt lại giá trị của nhà máy mỗi khi có agent kết nối là vô lý.

## Bộ hẹn giờ chạy theo đồng hồ treo tường, nên khởi động lại không kéo dài nó

Bộ hẹn giờ khởi động cho mười phút sẽ kết thúc mười phút sau, bất kể chuyện gì xảy ra giữa chừng. Lần khởi động lại mất hai phút để lại cho nó tám phút còn phải chạy. Bộ hẹn giờ đang tạm dừng vẫn tạm dừng, với thời gian còn lại của nó, qua bao nhiêu lần khởi động lại cũng vậy, và `start` làm nó chạy tiếp.

Bộ hẹn giờ hết hạn **khi không có HotLoop nào chạy** được đặt về `idle` khi HotLoop khởi động lại. `finished_late_at` được đặt là lúc nó đến hạn, và một cảnh báo được ghi vào nhật ký. **Không gì kích hoạt cho nó.** Quy tắc chờ bộ hẹn giờ đó chuyển sang idle sẽ không chạy. Lần nhìn đầu tiên của bộ máy vào nó sau khi khởi động là đường cơ sở chứ không phải thay đổi. Dù nó đang đo gì, một đợt xả hay một đợt ủ, nó đã xảy ra từ lâu hoặc chưa bao giờ xảy ra. Làm bây giờ, muộn và không ai yêu cầu, còn tệ hơn nói rằng nó đã bị lỡ. Hãy tìm `finished_late_at` và quyết định.

Bộ hẹn giờ không phải là interlock. Nó chạy theo đồng hồ của một tiến trình, qua cơ sở dữ liệu và mạng, chính xác đến giây và thường đến mili giây. Bất cứ gì phải dừng đúng giờ thuộc về PLC.

## Lịch bật trong các khối của nó và tắt ngoài chúng

```json
{"schedule": {
  "mon": [{"from": "06:00", "to": "14:00", "data": {"crew": "A"}},
          {"from": "14:00", "to": "22:00", "data": {"crew": "B"}}],
  "fri": [{"from": "22:00", "to": "06:00", "data": {"crew": "C"}}]
}}
```

* Các ngày là `mon` đến `sun`. Giờ là `HH:MM` hoặc `HH:MM:SS`, và `24:00` là cuối ngày.
* Khối có `to` sớm hơn `from` chạy qua nửa đêm. 22:00 đến 06:00 của thứ Sáu là bật đến 06:00 thứ Bảy.
* Các khối tiếp giáp nhau là một khoảng bật liền. Các khối chồng lên nhau bị từ chối, vì khối nào có dữ liệu được áp dụng sẽ là một phỏng đoán.
* Khi một khối đang bật, `data` của nó nằm trong thuộc tính của thực thể (`crew: "B"`). `next_event` luôn cho biết lúc nào lịch đổi tiếp theo.
* Lịch được đọc theo đồng hồ treo tường trong múi giờ của site (`HOTLOOP_SITE_TIMEZONE`). Ca bắt đầu lúc 06:00 vẫn bắt đầu lúc 06:00 vào cả ngày đổi giờ. Vào đêm đồng hồ chỉnh tới, giờ không xảy ra thì không bật. Vào đêm chỉnh lùi, giờ xảy ra hai lần thì bật cả hai lần.

## Mọi tiến trình giữ helper đều đồng thuận

HotLoop thông báo mọi thay đổi bằng Postgres `NOTIFY`, và mọi tiến trình giữ helper đều lắng nghe. Helper được đặt ở một tiến trình hiện giá trị mới ở mọi tiến trình khác trong một vòng đi về. Helper được tạo hay xóa ở một tiến trình xuất hiện hoặc biến mất ở các tiến trình khác. Thay đổi qua `PUT /api/helpers/{entity_id}` được nhận theo cùng cách. Thay đổi qua `PUT /api/entities/{entity_id}` đến các tiến trình khác ở lần đồng bộ sổ đăng ký kế tiếp, như mọi thực thể.

Mọi lệnh ghi đều có điều kiện theo phiên bản của hàng. Hai tiến trình cùng đếm một bộ đếm cùng lúc không bao giờ mất một lần đếm. Đúng một trong hai kết thúc bộ hẹn giờ mà cả hai cùng giữ.

## Helper quay lại cùng mọi bản sao lưu

Helper nằm trong mọi bản sao lưu. Cấu hình của chúng nằm cùng thực thể, và giá trị của chúng nằm trong `helper_state`, kể cả các phiên bản. Một nhà máy được khôi phục quay lại với ca, các mục tiêu và số đếm nó đã có. Bộ hẹn giờ đang chạy vẫn đang chạy theo đồng hồ treo tường. Nếu nó hết hạn trong lúc đó, nó quay lại ở trạng thái idle và được đánh dấu trễ, như ở trên.

## Quy tắc tác động lên helper và đặt chúng

```json
{"triggers": [{"type": "state", "entityId": "input_boolean.changeover", "to": "on"}],
 "actions": [{"type": "call_service", "params": {"entityId": "number.line_2_speed_sp",
   "service": "number.set_value", "data": {"value": 0}}}]}
```

Lệnh ghi tag của quy tắc đi qua Safe writes như mọi lệnh ghi khác, với quy tắc là người thực hiện. `states['input_select.shift'] == 'B'` dùng được trong một điều kiện. Quy tắc cũng có thể đặt helper bằng `call_service`, theo cùng cách nó đặt một công tắc.

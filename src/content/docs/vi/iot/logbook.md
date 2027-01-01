---
title: "Nhật ký"
description: "Thay đổi trạng thái, thao tác ghi, báo động, lần chạy quy tắc và thay đổi cấu hình trên một dòng thời gian, cho cả nhà máy, một khu vực hay một thực thể."
---

Khi có chuyện không ổn, câu hỏi đầu tiên là "ngay trước đó đã xảy ra gì?". Câu trả lời từng nằm ở năm nơi:

* Nhật ký kiểm toán lệnh ghi.
* Lịch sử báo động.
* Các lần chạy tự động hóa.
* Nhật ký hệ thống.
* Trí nhớ của không ai về những gì thiết bị đã làm.

Logbook gộp năm nơi đó vào một danh sách, để bạn đọc một dòng thời gian của nhà máy, mới nhất trước:

* Máy bơm đã bật.
* Ai đó ghi 180 vào setpoint của vùng 1.
* Báo động nhiệt độ cao được nâng lên và được xác nhận.
* Tự động hóa làm nguội đã chạy.
* Một thiết bị được cấu hình lại.

Đọc nó cho cả nhà máy, một vị trí trên cây thiết bị cùng mọi thứ bên dưới, hoặc một thực thể. Bạn có nó theo bốn cách:

* Tab Logbook.
* Một mục trong ngăn của mỗi thực thể.
* `GET /api/logbook` (xem [HTTP API](/vi/iot/api/#nhật-ký-sự-kiện)).
* Công cụ MCP `get_logbook` (xem [Truy cập của agent](/vi/iot/mcp/)).

## Một danh sách thay cho năm nơi bạn từng phải kiểm tra

| Loại | Từ | Một dòng cho biết |
|---|---|---|
| `state` | `entity_state_log` | trạng thái của một thực thể đã thay đổi: `changed to on (was off)` |
| `write` | `write_audit` | một thao tác ghi vào tag, đã ghi, bị từ chối hoặc thất bại, do ai và qua cổng nào |
| `alarm` | `alarm_events` | một báo động được kích hoạt, xác nhận, xóa, hoãn, kèm ghi chú đã nêu |
| `automation` | `automation_runs` | một quy tắc đã chạy, kết thúc thế nào, cái gì đã khởi động nó |
| `event` | `events` | thay đổi cấu hình, tóm tắt các lệnh gọi dịch vụ và lý do được nêu cho các thao tác ghi, cùng những gì một bảng điều khiển UniFi báo ngay lúc nó xảy ra, được xếp dưới công tắc mạng hoặc điểm truy cập mà nó nói tới (công tắc mất liên lạc là một cảnh báo) |
| `script` | `script_runs` | một [tập lệnh](/vi/iot/scripts/) đã chạy, kết thúc thế nào, ai đã khởi động và cái gì đã gọi nó |
| `recipe` | `recipe_applications` | một [công thức](/vi/iot/recipes/) đã được áp dụng hoặc bị từ chối: phiên bản nào, do ai, bao nhiêu đích đã nhận giá trị và được đọc lại |

Chỉ `state` là mới. Các loại khác được đọc ở nơi chúng vốn nằm, lúc truy vấn, và được gộp lại. Không gì được ghi hai lần, nên không gì có thể mâu thuẫn với vết mà nó đến từ đó. Mỗi vết giữ thời hạn lưu giữ riêng (bên dưới).

Logbook lấy hai thứ từ nhật ký hệ thống:

* Danh mục `config`.
* Các dòng riêng của danh mục `write`. Đó là bản tóm tắt của một service call, một service call của báo động và lý do được đưa ra cho một lệnh ghi.

Nó bỏ những dòng nói rằng một lệnh ghi an toàn đã được ghi hoặc bị từ chối. Nhật ký kiểm toán lệnh ghi đã giữ chúng, nếu không mọi lệnh ghi sẽ hiện hai lần.

### Cái gì bị loại ra, để dễ tìm những dòng bạn muốn

**Số đọc dạng số.** Cảm biến, số, vòng điều khiển hay bộ đếm PLC đổi ở mỗi lần polling, và historian đã giữ từng lần đọc. Ghi lại chúng lần nữa sẽ chôn những dòng ai cũng muốn dưới một triệu dòng mỗi ngày, nên hãy vẽ xu hướng cho chúng.

**Nút bấm.** Trạng thái của nút bấm là thời điểm lần nhấn cuối, và mỗi lần nhấn đã là một lệnh ghi trong nhật ký kiểm toán. Nút bấm cũng đặt lại về unknown ở mỗi lần khởi động lại, sẽ là một dòng cho mỗi nút mỗi lần khởi động lại mà không nói gì.

**Trạng thái của thực thể báo động.** Lịch sử riêng của báo động nằm trong logbook dưới dạng dòng `alarm`. Chúng mang nhiều hơn: giá trị, ghi chú và ai đã xác nhận.

Mọi thứ khác đều được ghi: cảm biến nhị phân, công tắc, văn bản, select, động cơ, van, helper và script khi chúng đến.

**Helper được ghi theo người đã đổi chúng.** Thay đổi của helper được ghi vào logbook trong cùng giao dịch với giá trị. Tiến trình thực hiện thay đổi ghi nó, kèm ai làm, từ đâu và dưới call id nào. Nó không bao giờ bị giới hạn tốc độ. Bộ ghi để yên helper vì hai lý do:

* Nó chỉ chạy trong Gateway, nên thay đổi của agent qua `--mcp-stdio` sẽ bị bỏ sót.
* Mọi tiến trình giữ helper đều thấy thay đổi, nên mỗi cái sẽ ghi nó.

Lịch là ngoại lệ, vì không ai đặt nó và đồng hồ làm nó chuyển. Bộ ghi ghi nó như mọi thực thể khác.

## Tiếp điểm nảy trở thành một dòng, không phải ba mươi sáu nghìn dòng mỗi giờ

Tiếp điểm nảy ở 10 Hz là một sự kiện: nó rung, chừng này lần. Đó không phải ba mươi sáu nghìn dòng mỗi giờ. Mỗi thực thể được mười thay đổi đi thẳng qua, rồi cứ hai giây một lần. Thay đổi vượt mức đó không được ghi, mà được đếm vào dòng kế tiếp của thực thể:

```
changed to closed (was open); 14 changes before this not logged, it was changing faster than the logbook records
```

Số đếm là chính xác, vì các dòng cộng với số đếm của chúng là mọi thay đổi mà thực thể đã thực hiện. Khi rung dừng, trạng thái cuối của thực thể luôn được ghi trong vòng hai giây. Logbook không bao giờ kết thúc ở một trạng thái mà thiết bị đã rời bỏ. `/api/diagnostics` hiện số bị nén kể từ lúc khởi động là `suppressed` dưới `logbook`.

## Khởi động lại giữ `last_changed`, nên không gì trông như vừa mới đổi

Trạng thái của thực thể được tính từ tag trực tiếp và không bao giờ được lưu. Trước logbook, mỗi lần khởi động lại làm mọi thực thể trông như vừa mới đổi. Giờ logbook giữ trạng thái mới nhất của mọi thực thể được theo dõi và lúc nó đổi lần cuối (`entity_last_state`). Bộ máy thực thể đọc nó khi khởi động. Thực thể có trạng thái trở về như cũ giữ `last_changed` của nó.

Một lần khởi động lại trông như thế này từ bên trong. Thiết bị chưa kết nối, nên các thực thể của nó thành unavailable, rồi unknown, rồi hiện số đọc của chúng. Những bước đó là tiến trình đang bắt kịp chứ không phải nhà máy đang đổi, nên logbook chờ chúng qua đi. Trạng thái thật sự đã đổi trong lúc Gateway ngừng nhận `last_changed` mới. Nó cũng nhận một dòng nói nó từng là gì.

Vì lý do đó, logbook giữ lại một thay đổi sang unavailable hoặc unknown. Nó giữ lại trong phút đầu tiên sau khi khởi động. Thiết bị vẫn còn ngừng sau đó sẽ được ghi lúc ấy, với thời điểm nó lần đầu được thấy là ngừng.

## Thu hẹp danh sách theo vị trí, thực thể, con người, loại hoặc thời gian

* **Where:** một nút của cây thiết bị và mọi thứ bên dưới. HotLoop biến một vị trí thành mọi tên mà các vết biết nó:
  * Các thực thể ở đó, theo vị trí của chính chúng, nếu không thì của thiết bị, cùng quy tắc mà màn hình Entities dùng.
  * Các thiết bị ở đó và mọi tag trên chúng.
  * Các báo động trên những tag đó.
  * Các tự động hóa có trigger trên bất kỳ thứ nào trong số đó.
  * Chính nút đó, cho các thay đổi cấu hình của nó.
  * Một lần chạy tự động hóa cũng ở một vị trí nếu nó đã ghi vào đó trong lúc chạy, bất kể cái gì đã kích hoạt nó.
* **Sự kiện UniFi:** sự kiện của bảng điều khiển UniFi được tìm theo mạng, không phải theo bất cứ gì con người đặt trên cây. Chúng thuộc về switch mà một thiết bị đã liên kết treo vào và mọi switch giữa nó và gateway. Vì vậy switch rơi hiện dưới mọi dây chuyền nó cấp. Bảng điều khiển đặt trên cây tìm thấy sự kiện về mọi thứ nó đã tiếp nhận. Xem [UniFi Network](/vi/iot/unifi/#sự-kiện).
* **Entity:** tương tự, cho một thực thể. Nó tìm:
  * Các thay đổi trạng thái của nó.
  * Các lệnh ghi vào nó và tag của nó.
  * Các báo động của nó.
  * Các quy tắc mà nó kích hoạt hoặc đã ghi vào nó.
  * Các thay đổi cấu hình của nó hoặc tag của nó.
  * Thực thể đã bị xóa sau đó vẫn được tìm thấy bằng tên nó từng có.
* **Who:** một phần của người thực hiện, không phân biệt hoa thường. Ví dụ:
  * `alice`.
  * `automation:cooldown`, là các lần chạy của quy tắc và mọi lệnh ghi nó thực hiện.
  * `mcp:`, là mọi thứ mà bất kỳ agent nào đã làm.
  * Thay đổi trạng thái do thiết bị tự thực hiện không có người thực hiện.
* **Kinds:** bất kỳ loại nào trong bảng ở trên.
* **When:** `from` và `to`.

Phân trang dùng con trỏ: thời gian, loại và id của dòng cuối. Một trang không bao giờ bị lệch bởi các dòng được thêm vào sau trang trước nó.

Màn hình cập nhật trực tiếp. Khi có người đang xem, luồng trực tiếp nhìn các vết mỗi giây một lần. Nó gửi một sự kiện `logbook` nêu tên các loại có gì mới. Màn hình sau đó yêu cầu lại trang của nó. Luồng theo dõi các bảng chứ không phải tiến trình này. Vì vậy lệnh ghi mà agent thực hiện qua `--mcp-stdio` vẫn hiện ra, từ tiến trình khác.

## Đặt thời gian logbook giữ các dòng: mặc định 90 ngày

`entity_state_log` được phân vùng theo tháng, ở cả hai chế độ lịch sử. Nó là bảng PostgreSQL phân vùng thuần dù `tag_history` có là hypertable hay không. Một tháng bị bỏ nguyên khối khi mọi dòng trong đó cũ hơn `HOTLOOP_LOGBOOK_RETENTION_DAYS`. Mặc định là **90**. Bỏ một tháng là tức thì, còn xóa từng hàng của nó thì không. Đó là lý do bảng được phân vùng. Vì vậy một dòng được giữ từ 90 ngày đến 90 ngày cộng một tháng. `0` giữ mọi thứ, và Gateway nói điều đó khi khởi động, vì khi đó bảng lớn lên cho đến khi volume đầy.

Phần bảo trì riêng của logbook làm việc này, một lần khi khởi động và hằng ngày sau đó. Nó tạo phân vùng của tháng trước và ba tháng sau từ trước. Nhờ vậy một dòng luôn có chỗ để rơi vào. Dòng của tháng chưa có phân vùng rơi vào phân vùng mặc định. Phần bảo trì chuyển những dòng đó vào tháng của chúng khi tạo phân vùng ấy. Điều đó xảy ra sau khi khôi phục (xem [Sao lưu và khôi phục](/vi/iot/backup/)). Nó xóa chúng khi chúng qua thời hạn lưu giữ.

Các dấu vết khác giữ những gì chúng vẫn luôn giữ:

| Dấu vết | Được giữ |
|---|---|
| `write_audit` | mọi thứ, cho đến khi ai đó cắt bớt |
| `alarm_events` | mọi thứ, cho đến khi ai đó cắt bớt |
| `automation_runs` | 500 lần chạy mới nhất của mỗi tự động hóa |
| `events` | 100.000 dòng mới nhất |

Trên nhà máy bận rộn, lệnh ghi và báo động đi xa về quá khứ hơn thay đổi trạng thái. Các lần chạy tự động hóa và thay đổi cấu hình đi ít xa hơn. Logbook hiện những gì các vết có.

## Một tiến trình ghi, nên không thay đổi nào được ghi hai lần

Gateway ghi. Trình hỗ trợ của agent có thể chạy cạnh nó như tiến trình thứ hai khởi động bằng `--mcp-stdio`. Tiến trình đó đọc logbook và đường cơ sở của nó, nên những gì nó nói về `last_changed` khớp với của Gateway. Nó không ghi gì và không bảo trì gì, vì hai bộ ghi sẽ ghi mọi thay đổi hai lần.

Bộ ghi là một hook trên bộ máy thực thể chỉ xếp hàng. Mỗi giây một lần, một worker lấy những gì đã xếp hàng:

* Nó biến hàng đợi thành các dòng và áp dụng giới hạn tốc độ.
* Nó ghi chúng bằng một `COPY` và một upsert các trạng thái mới nhất, trong một giao dịch.

Hàng đợi chứa 50.000 thay đổi, và vượt mức đó thì những cái cũ nhất bị bỏ và được đếm. Cơ sở dữ liệu đang ngừng giữ các dòng trong hàng đợi đến cùng giới hạn. Chúng được ghi vào khi nó quay lại.

`/api/diagnostics` hiện tất cả dưới `logbook`:

```json
{"recording":true,"retentionDays":90,"queued":0,"dropped":0,"written":212,"suppressed":36,"writeErrors":0}
```

Đọc các con số như sau:

* `dropped` lớn hơn không nghĩa là logbook đang thiếu thay đổi.
* `queued` cứ tăng mãi nghĩa là cơ sở dữ liệu không theo kịp.
* `lastError` cho biết vì sao lần ghi cuối thất bại.

## Cả hai bảng logbook đều vào mọi bản sao lưu

`entity_last_state` đứng sau các bảng thực thể, và `entity_state_log` đứng ngay trước `tag_history`. Xem [Sao lưu và khôi phục](/vi/iot/backup/).

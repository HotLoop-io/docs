---
title: "HMI hiệu năng cao và HMI web"
description: "Phần mềm HMI hiệu năng cao và HMI web trong trình duyệt. HotLoop Glass chạy trên bảng điều khiển, tường và điện thoại. Miễn phí, không khóa giấy phép."
sidebar:
  label: "Glass"
---

Một nhà máy có một màn hình cho mỗi trạm cuối cùng sẽ có bốn mươi màn hình mà không ai sửa được nếu không có kỹ sư. HotLoop Glass thay chúng bằng các trang thẻ mà một người ngay tại xưởng dựng một lần. Đồng hồ đo, xu hướng, danh sách thực thể, một nút khởi động máy bơm, một sơ đồ mặt bằng có nhiệt độ nằm đúng chỗ các khu vực. Dựng bao nhiêu tùy nhà máy cần. Giao từng trang cho các vai trò cần nó, hoặc cho đúng một màn hình nó sống trên đó. Board cũ chỉ là một trong số đó.

Glass có trong HotLoop IoT, Edge và Gateway, còn Relay không có giao diện và không có màn hình Glass. Chế độ bảng điều khiển Glass được xây hoàn toàn từ trang này, nên phần còn lại của trang đọc như nó vốn đọc.

## HMI hiệu năng cao, xây dựng cho ISA-101

Màn hình rối làm người vận hành chậm lại. HotLoop Glass mang đến màn hình vận hành hiệu năng cao theo ISA-101, vẫn bình tĩnh khi dây chuyền bận rộn. [Trao đổi với một kỹ sư](https://hotloop.io/talk-to-an-engineer/).

## HMI ISA-101 mà người vận hành đọc được trong một cái nhìn

HMI ISA-101 là cách giữ cho bức tranh gọn gàng. HotLoop Glass theo cách làm đó để đội của bạn thấy trạng thái dây chuyền, không phải một bức tường màu sắc. [Dùng thử HotLoop miễn phí](/vi/iot/install/).

## HMI web và phần mềm HMI nền web trong trình duyệt

Đừng xây một client riêng cho từng trạm nữa. HotLoop Glass là HMI web và phần mềm HMI nền web mà bạn mở trong trình duyệt. [Dùng thử HotLoop miễn phí](/vi/iot/install/).

## HMI di động và HMI trên trình duyệt ngay trên thiết bị bạn đang có

HMI di động và HMI trên trình duyệt nghĩa là cùng một màn hình trên điện thoại, máy tính bảng hay bảng điều khiển. HotLoop Glass là màn hình đó, và là phần mềm HMI đáp ứng: một bố cục co giãn từ PC bảng điều khiển đến điện thoại. [Tải HotLoop](/vi/iot/install/) và mở Glass trên điện thoại của bạn.

## Vì sao màn hình Glass không bao giờ ra lệnh cho nhà máy và không bao giờ cần bố cục cho điện thoại

**Một thẻ không ra lệnh gì cả.** Câu hỏi thiết kế đầu tiên cho mọi trang nút bấm là trang đó có phải cách thứ hai để vận hành nhà máy không. Không phải. Một thẻ nêu một tag, một thực thể, một script hoặc một công thức, và trình duyệt làm với nó đúng như mọi màn hình khác. Nút ghi gửi tới `POST /api/write`. Điều khiển của một thực thể gọi `POST /api/services`. Nút script mở hộp chạy của màn hình Scripts, và thẻ công thức mở ngăn áp dụng của màn hình Recipes. Mỗi thứ đó có quyền riêng và gặp Safe writes, nên màn hình Glass cũng không thể là đường vòng. `dashboards.write` bảo vệ việc ai quyết định các nút là gì. Đó là quyết định của kỹ sư, và chỉ quản trị viên được làm, vì cùng lý do viết một script cũng vậy.

Vì thế một màn hình Glass do quản trị viên lưu không làm gì cho đến khi một người vận hành bấm thứ gì đó. Lượt bấm làm đúng điều mà bấm nó trên bất kỳ màn hình nào khác làm, cho tới tận dòng kiểm toán.

**Bố cục là một dòng chảy, không phải tọa độ.** Các thẻ xếp theo thứ tự đọc. Mỗi thẻ nói nó rộng bao nhiêu trên mười hai cột và cao bao nhiêu hàng, và không biết gì về nơi nó sẽ rơi xuống. Bạn có mười hai cột trên PC bảng điều khiển, sáu trên laptop có cửa sổ khác bên cạnh, hai trên máy tính bảng và một trên điện thoại. Bố cục theo vị trí pixel chỉ đúng trên đúng một màn hình. Chế độ bảng điều khiển Glass phải đúng trên bất kỳ màn hình nào máy có.

Nên không ai phải dựng phiên bản điện thoại, vì không có phiên bản đó.

**Lần lưu nêu tên phiên bản.** Hai người sửa một màn hình Glass xảy ra vào lúc giao ca. Một lần lưu mang `version` mà nó được mở ở đó. Bản cũ bị từ chối bằng `409` cho biết ai đến trước. Không có điều đó, người bấm Save thứ hai xóa mất buổi chiều của người đầu, và cả hai đều không thấy.

## Mô hình đằng sau mọi màn hình Glass

```json
{
  "id": "line-2",
  "name": "Line 2",
  "description": "The extruder, for the floor.",
  "kind": "cards",
  "roles": ["operator", "admin"],
  "homeFor": ["operator"],
  "screens": ["line-2-panel"],
  "position": 1,
  "version": 3,
  "cards": [
    {"id": "temp", "type": "gauge", "title": "Zone 1", "w": 3, "h": 3,
     "config": {"tag": "press-01/Zone1_Temp"}},
    {"id": "go", "type": "button", "w": 3, "h": 1,
     "config": {"tag": "line-02/Speed", "value": 250, "label": "Run at 250", "confirm": true}}
  ]
}
```

- **`id`** là chữ thường, chữ số, dấu gạch ngang và dấu gạch dưới, bắt đầu bằng chữ cái. Nó nằm trong địa chỉ và không bao giờ đổi, và `wall` là của bảng treo tường. - **`kind`** là `cards`, hoặc `wall` cho bảng treo tường. - **`roles`** là các vai trò được cấp màn hình Glass. Để trống nghĩa là mọi vai trò. Ai có `dashboards.write` thấy mọi màn hình Glass bất kể nó nói gì, vì họ cần sửa màn hình mà không ai khác mở được. Vai trò không được cấp một màn hình sẽ nhận `404` cho nó theo tên. Người chỉ xem không thể biết gì tồn tại bằng cách hỏi. - **`homeFor`** là các vai trò mà nó mở ra khi họ đến mà không có địa chỉ yêu cầu gì. Một vai trò có tối đa một màn hình, và màn hình Glass phải được cấp cho các vai trò mà nó là trang chủ. - **`screens`** là các màn hình vật lý mà nó dành cho. Một tên màn hình thuộc về một màn hình Glass. - **`position`** sắp xếp bộ chuyển, và màn hình mới đứng cuối. - **`cards`** theo thứ tự đọc, tối đa 60 cho mỗi màn hình Glass và 2 MB cho tất cả. - **`version`** tăng một sau mỗi lần lưu.

Một thẻ có `id`, duy nhất trong màn hình Glass của nó và do trang tạo ra. Nó có `type`, một `title` tùy chọn, `w` (1 đến 12) và `h` (1 đến 8). `config` của nó phụ thuộc vào loại. Bỏ `w` và `h` thì dùng mặc định của loại. Config được kiểm tra nghiêm ngặt. Khóa mà loại đó không có là lỗi, và cái được lưu có đủ mọi mặc định. Thẻ nêu một tag, thực thể, script hoặc công thức không tồn tại sẽ bị từ chối khi lưu màn hình Glass. Nút trên tag không được đánh dấu là ghi được, hoặc có số nằm ngoài phạm vi của tag, cũng vậy. Cổng ghi sẽ từ chối mọi lượt bấm, và người dựng nó cần nghe điều đó, không phải người bấm.

## Các thẻ

| Loại | Là gì | Cấu hình | Kích thước mặc định |
|---|---|---|---|
| `status` | Thiết bị đang chạy, tag đang báo, báo động, historian, thời gian hoạt động: dải trạng thái của Board | không | 12 x 1 |
| `gauge` | Một tag thành mặt đồng hồ của Board, có dải đo và các giới hạn báo động | `tag` | 3 x 3 |
| `value` | Một tag thành số lớn, tô màu theo trạng thái báo động | `tag`, `decimals` | 3 x 2 |
| `trend` | Tối đa sáu tag trong khoảng từ 15 phút đến một tuần | `tags`, `minutes`, `labels` | 6 x 3 |
| `entities` | Các thực thể bạn chọn, thành ô riêng với điều khiển riêng | `entities` (tối đa 30) | 6 x 3 |
| `alarms` | Danh sách báo động, có nút Xác nhận cho ai được phép | `outstanding`, `limit`, `devices`, `equipment` | 6 x 3 |
| `button` | Ghi một giá trị vào một tag, sau khi hỏi | `tag`, `value`, `label`, `confirm` | 3 x 1 |
| `script` | Chạy một script qua hộp xác nhận của màn hình Script | `script`, `label` | 3 x 1 |
| `recipe` | Chọn một trong tối đa tám công thức và mở ngăn áp dụng của nó | `recipes` | 4 x 2 |
| `markdown` | Văn bản: tiêu đề, danh sách, chữ đậm, chữ nghiêng, mã, liên kết http(s) | `text` | 4 x 2 |
| `camera` | Ảnh chụp tự làm mới, hoặc luồng JPEG chuyển động | `url`, `stream`, `refreshSec` | 6 x 4 |
| `map` | Sơ đồ mặt bằng có đặt các tag trực tiếp lên đó | `image`, `markers` | 6 x 5 |
| `setpoint` | Một số nhập cho một tag, có giới hạn, đơn vị và xác nhận, kèm giá trị thiết bị báo lại | `tag`, `label`, `min`, `max`, `step`, `unit`, `decimals`, `confirm` | 3 x 3 |
| `machine` | Một máy trong một ô: trạng thái, công đoạn, thời gian trong chu kỳ, hai đến bốn giá trị đọc và một xu hướng nhỏ, và một lần chạm mở màn hình của nó | `running`, `fault`, `online`, `stage`, `clock`, `readings`, `trend`, `screen` | 3 x 3 |
| `bits` | Các bit cảnh báo hoặc trạng thái dưới dạng lưới gọn các ô có tên | `bits`, `tone` | 4 x 2 |
| `symbols` | Hình ảnh một cỗ máy hoặc một quy trình: các ký hiệu đặt theo điểm ảnh trên một nền, nối bằng đường ống, vẽ từ các tag của chúng | `image`, `width`, `height`, `symbols`, `pipes`, `view` | 8 x 5 |

Đây là những điều đáng biết về các thẻ không hiển nhiên:

- **`button`** gửi `value` với đúng kiểu mà nó được lưu. Một số là số, `true` là boolean và một chuỗi là văn bản. `1` và `1.0` là hai lần ghi khác nhau trên PLC và cổng ghi quyết định theo kiểu JSON, nên thẻ không bao giờ biến cái này thành cái kia. `confirm` bật sẵn trừ khi bị tắt, và khi đó thẻ hỏi "việc này ra lệnh cho thiết bị thật" kèm giá trị hiện tại và một lý do được ghi vào nhật ký kiểm toán (`Glass screen <id> / <card>` nếu để trống). Tắt nó là quyết định của kỹ sư cho bảng điều khiển mà việc giữ nút chính là mục đích. "Confirm before writing" của màn hình Settings bật nó lại. - **`alarms`** liệt kê báo động của cả nhà máy trừ khi bạn chỉ nó tới nơi khác. `devices` là danh sách id thiết bị. `equipment` là danh sách id nút thiết bị từ `GET /api/equipment`. Một nút có thể ở bất kỳ cấp nào: một địa điểm, một khu vực, một dây chuyền hoặc một cell. Một nút đại diện cho mọi thiết bị đặt tại hoặc dưới nó, nên trang của một khu vực hiện báo động của khu vực đó và không của ai khác. Với cả hai, một báo động được liệt kê khi nó thuộc một trong hai. Bỏ chúng đi, hoặc để trống, thì thẻ là cả nhà máy, đúng như mọi thẻ được lưu trước các trường này. Giới hạn đếm phần còn lại sau bộ lọc, và `outstanding` vẫn bỏ những gì đã trở lại bình thường và đã xác nhận. Một thẻ giới hạn vào nơi không có báo động nói "ở đây", để không ai đọc nó là nhà máy yên tĩnh. Một thẻ có thiết bị đã bị xóa sẽ nói điều đó thay vì hiện danh sách trống. Thiết bị được lưu dưới dạng id của nút, nên đổi tên hay di chuyển một nút không bao giờ làm hỏng thẻ. HotLoop từ chối màn hình Glass khi lưu nếu một thiết bị hoặc một nút không tồn tại. Trong trình dựng bạn gõ đường dẫn (`Plant 2 / Scrubbers / Kettle 3`) và nó giữ id. Thẻ này đọc cây thiết bị, nên một vai trò cần `equipment.read`, thứ mà người vận hành và người chỉ xem có.

```json { "id": "kettle-alarms", "type": "alarms", "title": "Scrubber alarms", "w": 6, "h": 3, "config": { "outstanding": true, "limit": 10, "equipment": [14], "devices": ["oven-1"] } } ```

- **`trend`** draws the window you asked for, ending now, and not only the span the readings happened to cover. `minutes: 480` is an axis of the last eight hours, with a tick on each round hour in the time zone of whoever is looking. A tag that has not moved is a flat line at its last good reading. That is what a stopped mill or a closed valve looks like. The historian keeps a reading only when a value moves past its deadband, so a window can hold one reading, or none. Nothing on the line is made up. What the tag held when the window began is its last good reading before it (`GET /api/history` says so with `carry=true`). The line is that value from the start of the window to the first reading inside it. After the last reading, it is held to the last time the tag was heard from and never past now. There is no line before the first reading anybody has. A tag whose last reading before the window was bad has no carry at all, because what it held is not known. A stretch of bad readings is a gap, the same as it always was. One reading on its own is a line to now, or a dot if there is nowhere to draw it to.

The legend names each line by the tag's own name, the same name the number card shows, without the device in front. Two lines with the same name from different devices keep their full ids, so you can tell them apart. `labels` is an optional object from a tag in `tags` to the text you want instead, 1 to 80 characters. HotLoop refuses a label for a tag that is not plotted. The hover tooltip always has the full id next to the label.

```json { "id": "mills", "type": "trend", "title": "Mill temperatures", "w": 6, "h": 3, "config": { "tags": ["plant-5-temperatures/Large Sand Mill Temperature", "plant-5-temperatures/Small Sand Mill Temperature"], "minutes": 480, "labels": { "plant-5-temperatures/Large Sand Mill Temperature": "Large mill" } } } ```

- **`camera`** tải địa chỉ trong trình duyệt chứ không phải trên máy chủ. Mọi vai trò mở màn hình Glass đều đọc được config của một thẻ. Vì vậy HotLoop từ chối địa chỉ có đăng nhập hoặc token trong đó khi lưu màn hình Glass. Hãy dùng địa chỉ trên mạng nhà máy không cần gì, hoặc một proxy thêm thông tin đăng nhập. Ảnh tĩnh được tải lại mỗi `refreshSec` giây với tham số query `_hl`, để trình duyệt không bao giờ hiện mãi ảnh đầu tiên. - **`map`** là một bức ảnh có các điểm đánh dấu. Bức ảnh là địa chỉ http(s), hoặc ảnh tải lên trong thẻ (png, jpeg, webp hoặc gif, tối đa 500 KB, lưu trong thẻ). Các điểm đánh dấu là tag, đặt theo phần trăm chiều rộng và chiều cao của ảnh, nên chúng nằm nguyên chỗ đã đặt ở mọi kích thước. Đó là sơ đồ mặt bằng chứ không phải bản đồ đường phố. Bản đồ ô cần máy chủ ô trên internet, và PC bảng điều khiển của nhà máy thường không tới được. - **`setpoint`** dành cho một con số ai đó gõ vào, như nhiệt độ, tốc độ hay mức. Trường này biết đơn vị của tag (hoặc `unit` của thẻ) và giới hạn của nó. Giới hạn là `min` và `max` đi cùng nhau, hoặc chính phạm vi của tag khi thẻ không đưa ra. Một thẻ chỉ có thể thu hẹp phạm vi của tag và không bao giờ mở rộng. Safe writes từ chối giá trị ngoài phạm vi của tag dù thẻ nói gì. HotLoop từ chối thẻ đưa ra nhiều hơn khi lưu màn hình Glass. Nó cũng từ chối thẻ trên tag chứa văn bản hoặc công tắc, và `button` lo những trường hợp đó. Ngoài giới hạn, lệch `step` hoặc không phải số, ô nhập nói điều đó ngay dưới trường và **Set** vẫn tắt. ****Set** hỏi trước, kèm giá trị hiện tại và lý do cho nhật ký kiểm toán. Nó chỉ bỏ câu hỏi khi thẻ được dựng với `confirm` tắt và Settings không ghi đè. Sau đó nó đi qua `POST /api/write`, với cùng công tắc ghi chính, cờ ghi được, quyền vai trò và dòng kiểm toán như mọi lần ghi khác. Thẻ chờ số đọc của thiết bị hiện giá trị. Nó theo dõi thêm hai giây nữa và nói thiết bị đang giữ gì: - "Đọc lại 70 C từ thiết bị: đó là giá trị đã gửi". - "Thiết bị nhận 70 C rồi đổi thành 60 C", khi PLC nhận lệnh ghi rồi kéo nó về giới hạn của chính nó. - "Thiết bị báo 60 C, không phải 70 C", khi số đọc không bao giờ hiện nó.

Dòng "trong thiết bị lúc này" luôn là số đọc trực tiếp. Nó cũng cho thấy một chương trình PLC ghi đè giá trị về sau. Khi thiết bị không có số đọc tốt, vì PLC tắt hoặc không liên lạc được, trường và Set bị tắt. Thẻ nói thiết bị không trả lời. Một lệnh ghi lúc đó chỉ bị từ chối. - **`symbols`** là hình ảnh một cỗ máy. `width` và `height` là kích thước riêng của trang tính bằng pixel (800 nhân 450 nếu bỏ trống). `image` là nền tùy chọn, địa chỉ http(s) hoặc ảnh tải lên trong thẻ, giống `map`. `symbols` là danh sách các thứ đặt theo pixel từ góc trên bên trái: `{"id": "p1", "type": "pump", "x": 120, "y": 300, "tag": "plc/bPumpRun"}`. Trang được vẽ như một bức ảnh co giãn, nên mọi ký hiệu giữ nguyên vị trí ở mọi kích thước thẻ và trên điện thoại. Các loại là: - `pump`, `motor` và `fan`, quay khi tag đang bật. - `valve`, mở hoặc đóng. - `tank`, đầy trong khoảng `min` đến `max`, hoặc phạm vi của tag, hoặc 0 đến 100. - `heater` và `lamp`, sáng khi bật. - `pipe`, nơi thứ bên trong chuyển động khi tag tùy chọn của nó bật. - `readout`, con số, với `unit` và `decimals`. - `label`, văn bản cố định.

`invert` đọc tag theo chiều ngược lại. `tone` của một đèn (`ok`, `warn`, `bad` hoặc `info`) là màu nó sáng lên. Đèn chạy màu xanh và đèn lỗi màu đỏ, và tag chỉ cho biết khi nào nó sáng.

Bất kỳ ký hiệu nào cũng có thể mang hai quy tắc đọc một tag. `show` làm nó chỉ hiện khi quy tắc đúng (`"show": {"tag": "plc/bDoorOpen", "op": "off"}`). Khi quy tắc không đúng, ký hiệu không được vẽ. Trình dựng hiện nó mờ đi để vẫn chọn được. `colors` là tối đa bốn quy tắc, mỗi quy tắc có một `tone` (`ok`, `warn`, `bad` hoặc `info`). Quy tắc đầu tiên đúng sẽ tô ký hiệu theo tông đó, bất kể tag riêng của nó nói gì. Khi không quy tắc nào đúng, nó được vẽ như cũ. Một quy tắc gồm `tag`, một `op` và, với các phép so sánh cần đến, một `value`. Các op là `on` (tag khác 0, mặc định), `off`, `eq`, `ne`, `gt`, `ge`, `lt` và `le`. Một quy tắc có tag không có số đọc tốt thì không đúng và không ẩn gì, nên mất kết nối không bao giờ làm ký hiệu biến mất. Một quy tắc cũng có thể kết hợp các quy tắc. `{"all": [...]}` đúng khi mọi quy tắc đều đúng, và `{"any": [...]}` đúng khi một quy tắc đúng, như AND và OR của PLC. Chúng lồng tối đa ba cấp và tám phần, và không có tag riêng. Một tag bị mất làm `all` không đúng, còn `any` đúng nhờ các phần khác. Một đèn có thể mang quy tắc `lit` thay cho tag của nó. Hãy dùng nó cho đèn sáng theo một phép so sánh hay một tổ hợp (`"lit": {"tag": "plc/Mode", "op": "eq", "value": 3}`), và khi đó nó không cần tag. Tag của các quy tắc là tag mà màn hình nêu tên, nên tệp màn hình liệt kê chúng và chuyển chúng cùng phần còn lại.

Một ký hiệu nói trạng thái của nó bằng lời chứ không chỉ bằng màu, với chú thích và tiêu đề. Nó được vẽ màu đỏ hoặc ấm khi tag của nó đang báo động hoặc đã trở về từ báo động. Nó mờ đi kèm "không có số đọc" khi tag không có số đọc tốt. Chuyển động dừng khi người dùng đã yêu cầu hệ thống của họ giảm chuyển động. HotLoop vẽ các ký hiệu cho HotLoop, và không cái nào là mượn. Ký hiệu có tag sẽ mở tag đó khi nhấp, như một chiếc ghim trên sơ đồ mặt bằng. Nó không ra lệnh gì, nên hãy đặt cạnh nó một thẻ `setpoint` hoặc `button` cho việc đó. Trong trình dựng bạn di chuyển ký hiệu bằng con trỏ hoặc phím mũi tên (Shift di chuyển mười pixel), hoặc nhập số pixel của nó.

**Ký hiệu quy trình và đường ống.** Thẻ symbols cũng là một P&ID. Ngoài các loại trên, nó đặt `controlvalve`, `checkvalve`, `compressor`, `heatexchanger`, `filter`, `vessel`, `flowmeter`, `instrument`, `junction`, `source` và `sink`. Một `instrument` là bong bóng ISA: `label` của nó là các chữ cái, và nó hiện số của tag. Một ký hiệu có `rot` (`90`, `180` hoặc `270`) để xoay một phần tư vòng quanh tâm. Văn bản không xoay. Hầu hết ký hiệu có điểm nối. Máy bơm có `in` và `out`. Bể có `top`, `bottom`, `left-1` đến `left-3` và `right-1` đến `right-3`. Van có `w` và `e`. Một đường ống nối hai điểm trong số đó:

  ```json
  "pipes": [
    { "id": "tank-out", "from": { "symbol": "tank-1", "port": "bottom" },
      "to": { "symbol": "p1", "port": "in" }, "medium": "water", "tag": "plc/Flow" }
  ]
  ```

  Chỉ những gì được nối mới được lưu. Trang tự tính lộ trình ở bất cứ nơi nào nó vẽ đường ống. Nó dùng góc vuông, chừa khoảng trống quanh mỗi ký hiệu và ít góc cua nhất có thể. Một đường ống rời ký hiệu theo hướng điểm nối của nó quay tới. Di chuyển một ký hiệu và các đường ống của nó tự định tuyến lại khi nó di chuyển, trong trình dựng và trong tệp đã lưu. Một chữ T là ký hiệu `junction` có ba đường ống trên đó (các điểm `n`, `e`, `s` và `w` của nó đều ở tâm). Trong trình dựng, thả một đường ống lên đường ống khác sẽ tách đường ống đó bằng một junction giúp bạn.

`medium` là một trong `process` (mặc định), `water`, `wastewater`, `fuel`, `oil`, `air`, `steam`, `gas`, `chemical`, `coolant`, `hydraulic`, `vacuum`, `nitrogen`, `power` hoặc `signal`. Mỗi loại có màu riêng. Signal và power còn có kiểu nét riêng, nên chỉ riêng màu không bao giờ phân biệt hai đường ống. `tag` (với `invert`) cho biết khi nào môi chất đang chuyển động trong ống, từ `from` đến `to`. `flow` nói điều đó bằng một quy tắc, cùng loại quy tắc mà `show` và `colors` của ký hiệu dùng. Đường ống không có cái nào được vẽ đầy và đứng yên. `label` dài tối đa 24 ký tự dọc theo đường ống. Một đường ống giữ một tag hoặc một quy tắc, không phải cả hai, và một trang chứa tối đa 120 ký hiệu và 240 đường ống.

**Thanh công cụ.** Mỗi thẻ symbols có một thanh công cụ ở góc trên bên phải, khi xem và khi dựng. Nó có phóng to, thu nhỏ, vừa trang, bản đồ nhỏ và chế độ hiệu năng cao. Thu phóng cũng là Ctrl và con lăn, hoặc `+`, `-` và `0` trên trang. Con lăn thường vẫn cuộn màn hình Glass. Kéo trang để di chuyển. Khi đã phóng to, bản đồ nhỏ hiện cả trang với một khung ở chỗ bạn đang đứng. Bấm hoặc kéo trên đó để đi tới đó.

Chế độ hiệu năng cao là trang xám theo ISA-101. Nó vẽ thiết bị xám và đường ống xám. Đang chạy hoặc đang mở thì được tô đậm hơn thay vì màu xanh. Môi chất của đường ống hiện bằng một mã ngắn bên cạnh (W cho nước, S cho hơi, SIG cho tín hiệu). Màu chỉ xuất hiện ở những gì đang báo động hoặc được tô bởi một quy tắc. `view` đặt là `hp` làm trang mở ở chế độ đó. Thanh công cụ chuyển qua lại cho ai đang xem, và không có gì được lưu từ đó. Dòng chảy chỉ có hoạt ảnh khi người dùng chưa yêu cầu hệ thống của họ giảm chuyển động. - **`machine`** là một cỗ máy trên một thẻ, nên bốn mươi cỗ máy là bốn mươi ô chứ không phải bốn trăm thẻ. Tiêu đề thẻ là tên cỗ máy. Trạng thái của nó là trạng thái đầu tiên khớp, theo thứ tự này. Nó là **fault** khi quy tắc `fault` đúng, và **offline** khi một quy tắc `online` được đưa ra không đúng. Nó là **running** khi quy tắc `running` đúng hoặc, nếu không có quy tắc `running`, khi giai đoạn lớn hơn không. Nếu không thì nó là **idle**. Một cỗ máy chưa ai nghe tin gì là idle, được vẽ bình thản chứ không như lỗi. Một tag không có số đọc tốt không bao giờ làm cỗ máy thành fault hay offline. Quy tắc là các quy tắc ký hiệu: `tag`, `op`, `value`, và `all` hoặc `any` của chúng. Nhờ đó chính quy tắc làm đèn sáng cũng cho biết một cỗ máy đang chạy.

`stage` là một tag, và `names` ánh xạ số giai đoạn, dạng văn bản, sang tên của nó. Ví dụ là `{"tag": "dryer-5/stage", "names": {"1": "Freeze"}}`. Một số không có tên được đọc là "Giai đoạn 3" theo ngôn ngữ của người dùng, và số không đọc là không có giai đoạn. `clock` là thời gian trong chu kỳ, từ các tag `hours`, `minutes` và `seconds` (bất kỳ cái nào), và hiện dạng `3:25` khi chu kỳ đang chạy. Thanh ghi của cỗ máy đang nghỉ giữ chu kỳ cuối của nó, nên nó không hiện gì.

`readings` là tối đa sáu con số. Mỗi số có một `tag`, một `label` (không bao giờ là tên tag thô) và `unit` và `decimals` tùy chọn. Nếu không thì dùng đơn vị của chính tag. `invalid` liệt kê các giá trị thiết bị gửi cho "không có cảm biến", như 2519 mà một cặp nhiệt điện đọc hở gửi trên một số PLC. `min` và `max` cho phạm vi đáng tin, nên một số đọc ngoài hai giới hạn đó hiện dạng gạch ngang. Số đọc không tốt cũng vậy, và một giá trị đánh dấu không bao giờ được đọc như nhiệt độ.

`trend` là một đường nhỏ của một tag dưới các số đọc. Nó nhận `tag` và `minutes` (5 đến 10080, 60 nếu bỏ trống). `screen` là id của màn hình Glass mà một lần chạm sẽ mở. HotLoop không tra nó khi lưu màn hình, vì màn hình được lưu theo thứ tự bất kỳ. Màn hình bị thiếu, hoặc không được cấp cho người này, làm ô mất liên kết. Trên màn hình treo tường (bên dưới), một ô không phải là liên kết.

Một ô không ra lệnh gì, nên nó không nêu tag ghi. Cỡ chữ của nó được tính theo chiều rộng của chính ô và, trên màn hình treo tường, cả chiều cao. Nhờ vậy một ô đọc giống nhau trên điện thoại và trên TV. Đây là một thẻ cỗ máy hoàn chỉnh:

```json
{
  "id": "d5", "type": "machine", "title": "Dryer 5", "w": 3, "h": 3,
  "config": {
    "running": { "tag": "dryer-5/cycle_running" },
    "fault": { "tag": "dryer-5/fault" },
    "stage": { "tag": "dryer-5/stage", "names": { "1": "Freeze", "2": "Dry" } },
    "clock": { "hours": "dryer-5/cycle_02", "minutes": "dryer-5/cycle_01" },
    "readings": [
      { "tag": "dryer-5/ice_bank_01", "label": "Ice bank 1", "unit": "°F", "decimals": 0, "invalid": [2519] },
      { "tag": "dryer-5/chamber_vac", "label": "Vacuum", "decimals": 2 }
    ],
    "screen": "dryer-5"
  }
}
```

- **`bits`** là một từ báo động hoặc trạng thái dưới dạng các bit có tên, tối đa 64. Mỗi mục có một `tag` và một `label`. Label là tên đầy đủ của nó, cũng là tooltip của ô và là thứ trình đọc màn hình nói. Một `short` tùy chọn dài tối đa sáu ký tự là thứ ô hiện ra, hoặc số thứ tự của nó nếu bỏ trống. Một ô sáng khi tag của nó bật, theo `tone` của thẻ: `bad` (mặc định), `warn`, `ok` hoặc `info`. Ô nói "on" hoặc "off" bằng lời chứ không chỉ bằng màu. `invert` đọc một bit theo chiều ngược lại. Một bit không có số đọc tốt thì mờ với viền nét đứt, và nó không sáng cũng không phải lỗi. Dưới lưới, thẻ cho biết bao nhiêu bit đang bật và nêu tên ba bit đầu. - **Một con số không bao giờ bị cắt.** Thẻ `value` chỉnh cỡ số theo chiều rộng của thẻ. Nhờ đó `-1234.56` và `12345` đọc trọn vẹn trong thẻ hẹp, và đơn vị được tính vào chiều rộng. - **`markdown`** được dựng thành các nút DOM và không bao giờ thành HTML, nên không gì gõ vào đó có thể thành markup hay script. Liên kết là `[text](https://...)` hoặc `[text](screen:dryer-5)`. Liên kết thứ hai mở một màn hình Glass khác trong HotLoop, và id sau `screen:` là id màn hình. Nó chỉ là liên kết nơi người này được cấp màn hình đó, và không phải trên màn hình treo tường. Ở mọi nơi khác nó chỉ hiện chữ của nó. - **`gauge`, `value`, `map`, `setpoint`** hiện "không còn trên gateway này" nếu tag của chúng bị xóa sau khi lưu màn hình Glass. Bạn không bao giờ thấy một mặt đồng hồ không bao giờ nhúc nhích.

## Thẻ bảng điều khiển

Một thẻ `panel` là cả một màn hình vận hành được vẽ đúng như kỹ sư đã bố trí. Các phần tử được đặt trong một khung (văn bản, nút, công tắc, ô nhập, thanh, hình ảnh, các khung khác), mỗi phần tử có màu, văn bản và khả năng hiển thị đi theo nhà máy. Bấm, nhả và nhập đều làm được việc. Đó là thứ mà một dự án Perspective được đưa sang ([Nhập Perspective](/vi/iot/perspective-import/)), và nó vẫn là một thẻ. Tệp màn hình mang nó, các vai trò mở được màn hình Glass đều thấy nó, và một thẻ tự nó không ra lệnh gì. Mọi lần ghi mà một nút thực hiện là một `POST /api/write` dưới danh nghĩa người đã bấm, và nó gặp cùng cổng ghi.

Cấu hình giữ nguyên văn bản mà con người đã viết, nên một tệp màn hình đọc giống như màn hình mà nó đến từ đó:

* `width`, `height`: khung mà các phần tử được đặt vào, co giãn theo màn hình. * `root`: một khung. Một khung đặt các phần tử con của nó theo phân số (`mode` percent, `pos` x, y, w, h từ 0 đến 1) hoặc theo pixel (`fixed`). Các loại phần tử là `box`, `text`, `button`, `toggle`, `input`, `number`, `image`, `bar`, `alarms`, `alarmlog`, `view`, `spark`, `flow` và `alarmbanner`. * `props`: phần tử hiện gì (`text`, `enabled` và `style`, cùng nhiều thứ khác). Style là danh sách cho phép các thuộc tính CSS, trong đó không có địa chỉ. * `bind`: một thuộc tính và biểu thức điều khiển nó, ví dụ `"style.backgroundColor": "if(tag(\"[edge]M1/Sts_Run\"), \"#D7E5DC\", \"#E1E5E7\")"`. Ngôn ngữ biểu thức có `tag`, `if`, `isGood`, `getBit`, `numberFormat`, `toStr`, `replace`, `now`, `dateExtract`, `dateFormat`, `upper`, `isAuthorized` và vài hàm nữa. Nó có các toán tử `+ - * / % = != < <= > >= && || !`. Nó đọc `{view.params.x}`, `{view.custom.x}`, `{page.props.path}` và `{session.props.auth.user.userName}`. Một tag không có số đọc tốt là giá trị xấu, và `isGood` phân biệt được điều đó. * `on`: một sự kiện (`action`, `press`, `release`, `cancel`, `leave`, `startup`, `shutdown`) và trình xử lý. Trình xử lý là một Python nhỏ với phép gán, `if`, `for`, `def`, lời gọi, danh sách, từ điển, slice, cùng các toán tử số học và bit. Nó đọc và ghi tag, mở và đóng popup, điều hướng, kiểm tra cấp bảo mật của người dùng và truy vấn báo động. Trình xử lý gọi bất cứ thứ gì khác thì không lưu được. * `params`, `custom`: các tham số của bảng điều khiển và giá trị riêng của nó, mỗi cái có một biểu thức giữ cho nó luôn mới. Faceplate lấy tham số từ bất cứ thứ gì đã mở nó. * `path`, `route`, `hidden`, `popup`, `docks`: địa chỉ mà bảng điều khiển là một trang ở đó, việc bộ chuyển có liệt kê nó không, cách một popup mở ra, cách các bảng khác mở nó và các bảng được vẽ dọc phía trên và phía dưới của nó. * `spark`: một xu hướng nhỏ của một tag từ lịch sử, kết thúc ở số đọc mà trang đang giữ lúc này. Nó nhận `props.tag` hoặc một liên kết trên `tag`, cùng `minutes`, `step`, `min`, `max`, `threshold`, `color`, `unit` và `format`. * `flow`: một đường chạy chuyển động khi liên kết `active` của nó đúng (`direction` 1 hoặc -1, `thickness`, `color`). Nó đứng yên khi liên kết sai, và đứng yên với người yêu cầu thiết bị của họ giảm chuyển động. * `alarmbanner`: báo động tệ nhất đang tồn tại, kèm mức ưu tiên bằng số và hình dạng chứ không chỉ màu, số lượng ở mỗi mức ưu tiên, và Acknowledge cho ai có `alarms.ack`. `readOnly: true` bỏ nút đi, dành cho bảng treo tường. * `themes`: các thuộc tính tùy chỉnh CSS mà style của bảng đọc dưới dạng `var(--name)`, một bộ cho `light` và một bộ cho `dark`, được áp dụng khi người dùng đổi giao diện. Bảng chỉ có một bộ sẽ vẽ nó ở cả hai. * `phone`: `path` của bảng mà màn hình rộng dưới 700 pixel vẽ thay vào, bố trí cho điện thoại ở kích thước tự nhiên. * `tags`: mỗi nhà cung cấp tag là thiết bị nào. `[edge]A/B` là tag `A/B` trên thiết bị mà `tags.edge` nêu tên, nên chuyển một bảng sang PLC khác chỉ là một mục (`remap.devices`).

Khi lưu, mọi thứ được phân tích và mọi vấn đề được nêu theo từng phần tử. Một màn hình bảng điều khiển có thể nặng 4 MiB, kể cả hình ảnh bên trong.

## Bảng treo tường giữ mọi đồng hồ bạn đã ghim

Bảng treo tường là màn hình Glass `wall`, loại `wall`. Nó luôn có đó và không xóa được, và nó không có thẻ nào. Các đồng hồ của nó là những tag được ghim trên màn hình Board, giữ trong cài đặt riêng của board nơi chúng vốn ở. `GET` và `PUT /api/board`, địa chỉ `#board`, bộ chọn ghim và thao tác kéo để sắp xếp đều không đổi.

Là một màn hình Glass, nó có bộ chuyển và các phân công. Nó là nút pill đầu tiên trên mọi màn hình Glass, và Board cũng có thanh đó. Nó có thể được cấp cho một số vai trò, làm trang chủ của một vai trò, và thuộc về một màn hình vật lý. Một chiếc TV trên tường mở `/?screen=wall-tv` và nhận Board không có tiêu đề và thẻ tab.

## Vai trò và màn hình

**Theo vai trò.** `roles` quyết định ai được cấp một màn hình Glass, và `homeFor` quyết định một vai trò đáp xuống đâu. Một người vận hành có trang chủ là `line-2` mở HotLoop ở Line 2. Với một đoạn URL trong địa chỉ (`#alarms`), trang mở ở nơi địa chỉ nói.

**Theo màn hình.** Một màn hình là một thiết bị hiển thị vật lý. Mở HotLoop ở `/?screen=<name>` và nó hiện màn hình Glass có `screens` mang tên đó. Nó không có tiêu đề, không có tab và có vùng chạm lớn hơn. Không ai đi ngang qua một PC bảng điều khiển cần lối thoát khỏi trang. Một tên mà không màn hình Glass nào có sẽ báo như vậy và không bao giờ hiện thứ khác.

**Màn hình treo tường vừa với màn hình của nó.** Trên một màn hình mở theo cách này, các thẻ chia nhau toàn bộ chiều cao của màn hình, nên một bảng dựng cho TV 1920 x 1080 vẫn là bảng đó trên TV 3840 x 2160, không cần cuộn: các hàng là những phần bằng nhau của màn hình, `h` của một thẻ cho biết nó chiếm bao nhiêu phần, và cỡ chữ trong ô máy, lưới bit và thẻ số được tính từ thẻ, nên một thẻ dễ đọc ở cuối phòng như thẻ bên cạnh. Đặt thẻ cảnh báo đầu tiên thì nó nằm trên cùng. Thêm `&theme=dark` vào địa chỉ (`/?screen=wall-tv&theme=dark`) để có màn hình tối với độ tương phản cao; màn hình ghi nhớ nó, nên địa chỉ chỉ cần một lần, và `&theme=light` đặt lại. Không có gì trên màn hình treo tường là liên kết hay nút, nên một ô ở đó không mở màn hình khác.

**Bảng điều khiển đăng nhập cho người, không cho chính nó.** Khi chưa ai đăng nhập, nó hiện một trường duy nhất "PIN hoặc thẻ". Người vận hành gõ PIN hoặc quét thẻ của họ, và bảng mở màn hình Glass. Đầu đọc keyboard-wedge gõ mã thẻ vào trường. Tên của họ và nút **Sign out** nằm ở góc, vì tiêu đề lẽ ra hiển thị chúng đã không còn. Mọi lần ghi mà một nút trên màn hình Glass đó thực hiện đều đi qua Safe writes dưới danh nghĩa người đó. Nhật ký kiểm toán và Logbook nêu tên họ: "olga đã ghi 250 vào line-02/Speed", không phải "panel-3". Sau mười lăm phút không ai chạm vào màn hình (một cài đặt), bảng đăng xuất họ và quay về trường nhập. Lần ghi gửi sau đó bị từ chối. Quản trị viên cấp cho mỗi người một mã trong **Settings, Users**. Thẻ là gì, mã được lưu thế nào và nó không làm gì có trong [Xác thực và người dùng](/vi/iot/authentication/#bảng-kiosk-mã-pin-hoặc-thẻ-và-tự-đăng-xuất-khi-nhàn-rỗi).

Trên máy tính của riêng bạn, không điều nào trong số này áp dụng. Bạn đăng nhập bằng mật khẩu, lần ghi của một nút đi thẳng qua cổng ghi và ghi tên bạn, và không có đăng xuất khi nhàn rỗi. Một bảng điều khiển đăng nhập bằng tài khoản vận hành cố định, như cách bảng phải chạy trước khi có PIN, vẫn chạy và vẫn ghi dưới tài khoản đó. Đừng cấp cho bảng dùng chung một đăng nhập như vậy.

Đó là chế độ bảng điều khiển Glass. Nó là một màn hình Glass có `screens` được đặt, trên một máy mở địa chỉ đó, với những người ở đó đăng nhập bằng PIN hoặc thẻ.

**Bảng điều khiển gõ được mà không cần bàn phím.** Trình duyệt trên PC bảng điều khiển là Firefox ở chế độ kiosk trên Linux, và nó không vẽ bàn phím của riêng nó. Màn hình cảm ứng không cắm gì không nhập được PIN hay setpoint. Vì vậy khi bạn chạm vào một trường, HotLoop vẽ một bàn phím dọc phía dưới màn hình:

- một **PIN pad** ở màn hình đăng nhập, hiện ngay khi bảng yêu cầu PIN (mã sai sẽ đưa nó trở lại). PIN hiện dưới dạng chấm, và mọi chữ số, kể cả số không ở đầu, được giữ đúng như đã gõ - một **number pad** cho setpoint, ô số và mọi trường nhận số, có phím dấu ở nơi cho phép số âm và dấu thập phân ở nơi cho phép phân số. Nó giữ số trong min và max của trường. Chữ số nào đẩy nó vượt quá mức tối đa bị từ chối và pad nói giới hạn là bao nhiêu. Enter trên một số ngoài phạm vi vẫn để pad mở và nói như vậy. Phím đầu tiên sau khi pad mở trên một số sẽ thay số đó, nên một setpoint là chạm, gõ, Enter - một **bàn phím** cho văn bản, với chữ cái của ngôn ngữ trang. Tiếng Đức, Pháp, Tây Ban Nha, Ý, Na Uy, Việt, Bulgaria và Hy Lạp có bàn phím riêng. Nó thêm một trang số và ký hiệu cho tên tag và địa chỉ, Shift và giữ Backspace

Pad không bao giờ che trường đang gõ. Hộp thoại hoặc màn hình đăng nhập co lại vào khoảng trống phía trên nó. Trang cuộn trường ra khỏi vùng che. Bảng điều khiển, vốn không cuộn, được nâng lên vừa đủ. Enter làm đúng điều Enter làm trên bàn phím (hộp thoại bấm nút chính của nó, biểu mẫu gửi đi), rồi đóng pad. Escape, phím ẩn và chạm ra ngoài cũng vậy, và chạm vào trường sẽ đưa nó trở lại. Bàn phím vật lý vẫn chạy như mọi khi khi pad đang hiện, và pad theo những gì nó gõ.

Pad hiện trên mọi bảng điều khiển và trên mọi màn hình cảm ứng không có chuột. Trên điện thoại hoặc máy tính bảng, nó dành cho số và PIN, vì bàn phím của chính điện thoại tốt hơn cho văn bản. Trên máy tính có chuột nó không xuất hiện. Nó bật sẵn trừ khi bạn tắt, **theo từng màn hình**. **Settings, On-screen keyboard** chọn Automatic, Always (chuột cũng gọi nó lên) hoặc Off cho màn hình trước mặt bạn. Địa chỉ của một bảng điều khiển có thể nói thẳng, và đó là cách phân biệt từng bảng với bảng kế: `/?screen=press&keys=off`, hoặc `keys=always`. Địa chỉ thắng lựa chọn đã lưu. Một trường không bao giờ được có pad mang `data-osk="off"`, và `data-osk="pin"` hoặc `data-osk="number"` chọn pad cho trường mà trang vẽ.

Bàn phím có chữ cái cho các bảng chữ Latin, Cyrillic và Hy Lạp. Trên bảng điều khiển bằng tiếng Ả Rập, Hindi, Nhật, Hàn hoặc Trung, các phím vẫn là phím Latin. Người viết bằng chữ đó dùng bàn phím vật lý. Số và PIN giống nhau ở mọi ngôn ngữ.

## Dựng màn hình Glass trong trình duyệt, không cần sửa tệp

Ai có `dashboards.write` (quản trị viên) thấy **Sửa** trên một màn hình Glass và **Màn hình Glass mới** trên thanh. Khi đang sửa:

- các thẻ bất động, nên nắm một nút để di chuyển nó không thể bấm nó - kéo một thẻ lên thẻ khác để đặt nó ở đó, hoặc dùng mũi tên trên thanh công cụ của nó, điều điện thoại cần vì màn hình cảm ứng không bắt đầu kéo - kéo góc để đổi kích thước, chiều rộng khớp vào một cột trong mười hai và chiều cao vào một hàng - bánh răng sửa thẻ, nút sao chép nhân đôi nó và dấu chéo xóa nó - **Settings** là tên, nó được cấp cho ai, nó mở đầu tiên cho ai, các màn hình vật lý của nó và vị trí của nó trong bộ chuyển

Không có gì được lưu cho đến khi **Save**, và **Discard** bỏ các thay đổi. Mã `409` khi lưu nghĩa là có người lưu trước, và trang đề nghị tải bản của họ.

**Export** (cạnh Edit) lưu màn hình Glass đang hiện thành một tệp. **Import** (trên thanh cạnh New Glass screen, cho ai có `dashboards.write`) nạp một tệp vào bản cài này. Một màn hình là dữ liệu của khách hàng, nên nó di chuyển giữa các bản cài mà không ai phải dựng lại. Xem [Tệp màn hình](/vi/iot/screen-file/).

## Bố cục: mười hai cột gập xuống còn một

| Chiều rộng | Cột | Một thẻ có `w` chiếm |
|---|---|---|
| Trên 1100 px | 12 | `w` |
| 700 đến 1100 px | 6 | một nửa `w`, làm tròn lên |
| 480 đến 700 px | 2 | một, hoặc cả hai khi `w` trên 4 |
| Dưới 480 px | 1 | tất cả |

Các hàng cao 76 px với khoảng cách 16 px trên bố cục rộng. Trên điện thoại, một thẻ cao bằng nội dung của nó, với mức sàn lấy từ số hàng, nên không gì bị cắt. Bộ chuyển cuộn ngang bên trong chính nó, còn trang thì không bao giờ.

## Trên điện thoại

Web UI cài được lên điện thoại và mở được khi không có kết nối. Đó là cùng một trang với manifest, biểu tượng và service worker, do chính HotLoop phục vụ. Không có gì để dựng và không có gì để cài trên máy chủ.

**Cài đặt.** Trên Android, menu của Chrome có **Install app**. Trên iPhone, bảng Share của Safari có **Add to Home Screen**. Nó mở toàn màn hình với tên nhà máy, và trên Android nhấn giữ biểu tượng của nó sẽ cho Alarms và Glass. Trình duyệt chỉ cài một trang và chạy service worker qua **https**, hoặc trên `localhost`. Trên địa chỉ `http://` thường của nhà máy, HotLoop mở trong tab đúng như mọi khi. Nó không cài được ở đó và không chạy ngoại tuyến. Hãy đặt một chứng chỉ phía trước nó cho điện thoại, trong ingress hoặc reverse proxy bạn đã có. Khi trình duyệt không chịu cài, trình duyệt cho bạn biết vì sao trong công cụ nhà phát triển của Chrome, ở Application, Manifest.

**Nó giữ gì.** Chính trang đó, và câu trả lời gần nhất cho các lần đọc mà một người xem: danh sách báo động, các màn hình Glass, số đọc và trạng thái thực thể, thiết bị và tag, trạng thái, cây thiết bị và board. Khi trang đang mở và có kết nối, nó hỏi những thứ đó mỗi phút một lần để luôn có gì đó để mở ra. Nó dừng khi điện thoại nằm trong túi. Mở nó khi không có kết nối và trang vẫn tải. Danh sách báo động và các màn hình Glass hiện những gì điện thoại thấy lần cuối. Một thanh ở dưới cùng nói như vậy, kèm thời gian:

```
Offline. This is what this phone last saw as of 10/22/2026, 05:42:23. Nothing you
do here is sent until the connection is back.
```

Khi có lại kết nối, trong vài giây, thanh biến mất, màn hình làm mới từ các câu trả lời trực tiếp và nguồn cấp trực tiếp kết nối lại.

**Ngoại tuyến và chưa từng đăng nhập.** Điện thoại có ứng dụng nhưng chưa đăng nhập thì không có gì để hiện khi không có kết nối. Nó chưa từng đăng nhập, hoặc đã đăng xuất, việc đó làm trống những gì nó giữ. Vì vậy nó hiện màn hình đăng nhập và nói lý do: HotLoop không trả lời từ đây, và nó vẫn tiếp tục thử. Ngay khi HotLoop trả lời, trang tự tải lại vào màn hình đăng nhập thật. Nó không bao giờ hiện một ứng dụng trống rỗng.

**Nó không bao giờ làm gì.** Một trang ngoại tuyến không gửi thứ gì làm thay đổi bất cứ điều gì. HotLoop từ chối một lần ghi trước khi nó rời trang, dù đó là giá trị cho một tag, một script, một công thức hay một lần xác nhận. Nó nói lý do:

```
You are offline, so nothing was sent. Everything here is as of 10/22/2026, 05:42:23.
Try again when the connection is back.
```

Service worker không trả lời, không giữ và không xếp hàng một lần ghi, và nó không có đồng bộ nền. Chỉ một người đang nhìn câu trả lời trực tiếp mới gửi lệnh tới thiết bị. Một nút bấm khi không có kết nối không nằm chờ đâu đó để đi ra sau. Xác nhận từ thông báo là chuyện riêng và cần mạng theo cùng cách, vì ứng dụng ntfy bấm nút của chính nó.

**Nó không giữ gì.** Luồng trực tiếp, xu hướng và lịch sử, logbook, cài đặt, người dùng, chính sách leo thang và mọi thứ về thông báo. Một số quá lớn và khác nhau mỗi lần nên không đáng giữ. Một số chứa những thứ, như topic ntfy và tài khoản của mọi người, không thuộc về bộ nhớ đệm của điện thoại. Các màn hình đó cần HotLoop trả lời.

**Trên điện thoại.** Những gì nó giữ nằm trong cache storage của trình duyệt trên điện thoại đó, tối đa 200 câu trả lời, cái cũ nhất bị bỏ trước. **Đăng xuất làm trống nó**, và phiên hết hạn hoặc bị thu hồi cũng vậy (lần `401` đầu tiên làm trống nó). Chỉ phiên đã đăng nhập mới được giữ, nên điện thoại ngoại tuyến không bao giờ mở ra dữ liệu của người khác. Phiên bản HotLoop mới có cache trang riêng, và cái cũ bị xóa. Trang được tải trực tiếp bất cứ khi nào có kết nối, nên phiên bản mới hay nhà máy được đổi tên hiện ra ở lần mở kế tiếp.

**Nó được kiểm thử ở đâu.** Chính Chrome được hỏi manifest có phân tích được không và trang có cài được không. Các kiểm tra là không có lỗi manifest, không có lỗi khả năng cài đặt, và biểu tượng là PNG thật đúng kích thước manifest nói. Cùng bài kiểm thử đó sau đó rút máy chủ đi, cho cả trang lẫn worker, và tải lại. Trang mở ra, và danh sách báo động cùng một màn hình Glass hiện những gì đã giữ. Một lần ghi vào tag và một lần Acknowledge đều bị từ chối. Sau khi kết nối trở lại, báo động vẫn chưa được xác nhận và nhật ký ghi trống. Đăng xuất làm trống những gì đã giữ. Bài kiểm thử thứ hai buộc mã nguồn của worker theo quy tắc trên. Chạy trên bare metal (2026-11-17), gồm cài trên điện thoại thật, Safari trên iPhone, và Wi-Fi của một nhà máy thật bị rớt.

## Quyền: ai cũng đọc, quản trị viên dựng, quyền của chính người bấm quyết định một lần ghi

| Quyền | Người xem | Vận hành viên | Quản trị viên |
|---|---|---|---|
| `dashboards.read` | có | có | có |
| `dashboards.write` | không | không | có |

Đọc là của mọi vai trò, lọc theo `roles`, và ghi là của quản trị viên. Một thẻ làm được gì khi bấm là quyền của chính người bấm. Người chỉ xem thấy nút ghi bị vô hiệu, và máy chủ sẽ từ chối nếu họ vượt qua được chỗ đó.

## API để đọc, lưu và xóa màn hình Glass

| Phương thức | Route | Quyền |
|---|---|---|
| `GET` | `/api/dashboards` | `dashboards.read` |
| `POST` | `/api/dashboards` | `dashboards.write` |
| `GET` | `/api/dashboards/{id}` | `dashboards.read` |
| `PUT` | `/api/dashboards/{id}` | `dashboards.write` |
| `DELETE` | `/api/dashboards/{id}` | `dashboards.write` |
| `GET` | `/api/dashboards/{id}/export` | `dashboards.read` |
| `POST` | `/api/dashboards/import` | `dashboards.write` |

Tài liệu tham chiếu với phần thân và lỗi nằm trong [HTTP API](/vi/iot/api/#glass). Mọi lần tạo, lưu và xóa đều được ghi lại là sự kiện `config` trên chủ đề `dashboard:<id>`. Logbook cho biết ai đã đổi những gì một bảng điều khiển hiện.

Bảng là `dashboards`, được thêm trong migration 0023 cho PostgreSQL, TimescaleDB và SQLite. Nó chỉ thêm vào ([Migration chỉ thêm vào](/vi/iot/migrations/)). Ứng dụng tạo dòng của bảng treo tường khi được hỏi lần đầu, còn migration thì không. Vì vậy cơ sở dữ liệu khôi phục từ bản sao lưu trước các màn hình Glass sẽ có lại nó.

## Những gì Glass nhường cho công cụ khác

- **Bố cục chính xác đến pixel.** Cố ý, như trên. Nếu HMI của một cỗ máy cần một điều khiển ở vị trí cố định, đó là màn hình dựng riêng cho cỗ máy ấy. - **Hiển thị theo từng thẻ.** Một màn hình Glass được cấp cho các vai trò, còn một thẻ thì không. Hai nhóm người xem với các thẻ khác nhau là hai màn hình Glass. - **Bản đồ ô.** Xem thẻ `map`. - **Màn hình Glass trong Relay.** Nó không có giao diện.

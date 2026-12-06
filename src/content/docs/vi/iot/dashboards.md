---
title: "HMI hiệu năng cao và HMI web"
description: "Phần mềm HMI hiệu năng cao và HMI web trong trình duyệt. HotLoop Glass chạy trên bảng điều khiển, tường và điện thoại. Miễn phí, không khóa giấy phép."
sidebar:
  label: "Glass"
---

HotLoop Glass là nơi các màn hình của nhà máy nằm, và một màn hình Glass là một trang thẻ do ai đó dựng nên. Đồng hồ đo, xu hướng, danh sách thực thể, một nút khởi động máy bơm, một sơ đồ mặt bằng với nhiệt độ đặt đúng chỗ các khu vực. Nhà máy cần bao nhiêu thì dựng bấy nhiêu, giao mỗi bảng cho các vai trò cần nó hoặc cho đúng một màn hình nơi nó nằm, và Board cũ chỉ là một trong số đó.

It is in HotLoop IoT, Edge and Gateway. The Edge Relay has no UI and no Glass screens. Glass panel mode is built out of this page and nothing else, which is the reason the rest of it is the way it is.

## HMI hiệu năng cao, xây dựng cho ISA-101

Màn hình rối làm người vận hành chậm lại. HotLoop Glass mang đến màn hình vận hành hiệu năng cao theo ISA-101, vẫn bình tĩnh khi dây chuyền bận rộn. [Trao đổi với một kỹ sư](https://hotloop.io/talk-to-an-engineer/).

## HMI ISA-101 mà người vận hành đọc được trong một cái nhìn

HMI ISA-101 là cách giữ cho bức tranh gọn gàng. HotLoop Glass theo cách làm đó để đội của bạn thấy trạng thái dây chuyền, không phải một bức tường màu sắc. [Dùng thử HotLoop miễn phí](/vi/iot/install/).

## HMI web và phần mềm HMI nền web trong trình duyệt

Đừng xây một client riêng cho từng trạm nữa. HotLoop Glass là HMI web và phần mềm HMI nền web mà bạn mở trong trình duyệt. [Dùng thử HotLoop miễn phí](/vi/iot/install/).

## HMI di động và HMI trên trình duyệt ngay trên thiết bị bạn đang có

HMI di động và HMI trên trình duyệt nghĩa là cùng một màn hình trên điện thoại, máy tính bảng hay bảng điều khiển. HotLoop Glass là màn hình đó, và là phần mềm HMI đáp ứng: một bố cục co giãn từ PC bảng điều khiển đến điện thoại. [Tải HotLoop](/vi/iot/install/) và mở Glass trên điện thoại của bạn.

## Vì sao được dựng như vậy

**A card commands nothing.** The first design question for any page of buttons is whether the page is a second way to run the plant. It isn't. A card names a tag, an entity, a script or a recipe, and the browser does what every other screen does with them. A write button posts to `POST /api/write`. An entity's controls call `POST /api/services`. A script button opens the Scripts screen's run prompt and a recipe card opens the Recipes screen's apply drawer. Every one of those has its own permission and meets Safe writes, so a Glass screen can't be a way round either. What `dashboards.write` guards is who decides what the buttons are, which is an engineer's call and is admin-only for the same reason writing a script is.

Hệ quả: một màn hình Glass do quản trị viên lưu sẽ không làm gì cho đến khi một vận hành viên bấm vào đó, và điều xảy ra khi bấm đúng bằng điều xảy ra khi bấm ở bất kỳ màn hình nào khác, đến cả dòng trong nhật ký kiểm toán.

**A layout is a flow, not coordinates.** Cards go in reading order. Each says how wide it is out of twelve columns and how tall in rows, and knows nothing about where it lands. Twelve columns on a panel PC, six on a laptop with another window beside it, two on a tablet, one on a phone. A layout of pixel positions is right on exactly the screen it was drawn on, and Glass panel mode has to be right on whichever screen the machine has.

Hệ quả: không ai phải dựng phiên bản cho điện thoại. Không có phiên bản đó.

**Lưu phải nêu rõ phiên bản.** Hai người cùng sửa một màn hình Glass là chuyện xảy ra lúc giao ca. Một lần lưu mang theo `version` mà nó đã mở, và lần lưu cũ bị từ chối bằng `409` cho biết ai đã lưu trước. Nếu không, người bấm Lưu thứ hai sẽ xóa mất công việc cả buổi chiều của người thứ nhất mà cả hai đều không thấy.

## Mô hình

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

- **`id`** gồm chữ thường, chữ số, dấu gạch nối và dấu gạch dưới, bắt đầu bằng một chữ cái. Nó nằm trong địa chỉ và không bao giờ đổi. `wall` là id của bảng treo tường.
- **`kind`** là `cards`, hoặc `wall` cho bảng treo tường.
- **`roles`** là các vai trò được cấp màn hình Glass này. Để trống nghĩa là mọi vai trò. Ai có `dashboards.write` thấy mọi màn hình Glass bất kể giá trị này, vì họ phải sửa được cái mà không ai khác mở được. Vai trò không được cấp mà yêu cầu bảng theo tên sẽ nhận `404`, nên người xem không thể biết những gì tồn tại bằng cách hỏi.
- **`homeFor`** là các vai trò mà nó mở ra đầu tiên khi họ vào mà không có địa chỉ yêu cầu gì. Mỗi vai trò có nhiều nhất một màn hình Glass, và màn hình Glass đó phải được cấp cho các vai trò coi nó là trang chủ.
- **`screens`** là các màn hình vật lý mà nó dành cho. Một tên màn hình chỉ thuộc về một màn hình Glass.
- **`position`** sắp thứ tự thanh chuyển. Bảng mới nằm cuối.
- **`cards`** theo thứ tự đọc, tối đa 60 thẻ mỗi màn hình Glass, tổng cộng 2 MB.
- **`version`** tăng thêm một sau mỗi lần lưu.

Một thẻ gồm `id` (duy nhất trong màn hình Glass, do trang tạo), `type`, `title` tùy chọn, `w` (1 đến 12) và `h` (1 đến 8), cùng một `config` tùy theo loại. Bỏ `w` và `h` thì dùng giá trị mặc định của loại. Config được kiểm tra nghiêm ngặt: một khóa mà loại thẻ không có là lỗi, và nội dung lưu lại có đủ mọi giá trị mặc định. Thẻ nêu tên một tag, thực thể, script hoặc công thức không tồn tại sẽ bị từ chối khi lưu màn hình Glass. Nút trên tag chưa được đánh dấu là ghi được, hoặc nút có số nằm ngoài dải của tag, cũng bị từ chối: cổng sẽ từ chối mọi lần bấm, và người dựng màn hình Glass cần nghe điều đó, không phải người bấm.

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
| `symbols` | Hình ảnh một cỗ máy hoặc một quy trình: các ký hiệu đặt theo điểm ảnh trên một nền, nối bằng đường ống, vẽ từ các tag của chúng | `image`, `width`, `height`, `symbols`, `pipes`, `view` | 8 x 5 |

Những điều đáng biết về các thẻ không hiển nhiên:

- **`button`** gửi `value` đúng kiểu mà nó đã được lưu. Một số là số, `true` là boolean, một chuỗi là văn bản. Trên PLC, `1` và `1.0` là hai lần ghi khác nhau và cổng quyết định theo kiểu JSON, nên thẻ không biến cái này thành cái kia. `confirm` bật sẵn trừ khi bị tắt, và khi bật nó hỏi “thao tác này ra lệnh cho thiết bị thật” kèm giá trị hiện tại và một lý do sẽ vào nhật ký kiểm toán (`Glass screen <id> / <card>` nếu để trống). Tắt nó dành cho bảng điều khiển mà việc giữ nút chính là mục đích; đó là quyết định của kỹ sư, và mục “Xác nhận trước khi ghi” của màn hình Cài đặt sẽ bật lại nó.
- **`alarms`** liệt kê báo động của cả nhà máy trừ khi bạn chỉ nó vào chỗ khác. `devices` là danh sách id thiết bị. `equipment` là danh sách id nút thiết bị từ `GET /api/equipment`, ở bất kỳ cấp nào (một địa điểm, một khu, một dây chuyền, một cell), và một nút đại diện cho mọi thiết bị đặt tại hoặc dưới nó, nên trang của một khu có thể hiện báo động của khu đó và không của ai khác. Khi có cả hai, một báo động được liệt kê nếu nó thuộc một trong hai. Bỏ trống hoặc để rỗng thì thẻ là toàn nhà máy, đúng như mọi thẻ lưu trước khi có các trường này. Giới hạn đếm phần còn lại sau khi lọc, và `outstanding` vẫn loại những báo động đã trở về bình thường và đã được xác nhận. Một thẻ giới hạn vào nơi không có báo động sẽ ghi “ở đây” để không ai đọc nhầm thành nhà máy yên tĩnh, và một thẻ có thiết bị đã bị xóa sẽ nói điều đó thay vì hiện danh sách trống. Thiết bị được lưu bằng id của nút, nên đổi tên hay di chuyển nút không làm hỏng thẻ. Màn hình Glass bị từ chối khi lưu nếu một thiết bị hoặc nút không có. Trong trình dựng, bạn gõ đường dẫn (`Plant 2 / Scrubbers / Kettle 3`) và nó giữ lại id. Thẻ này đọc cây thiết bị, nên vai trò cần `equipment.read` (vận hành viên và người xem có quyền này).

  ```json
  {
    "id": "kettle-alarms", "type": "alarms", "title": "Scrubber alarms", "w": 6, "h": 3,
    "config": { "outstanding": true, "limit": 10, "equipment": [14], "devices": ["oven-1"] }
  }
  ```
- **`trend`** vẽ đúng khoảng bạn yêu cầu, kết thúc ở hiện tại, chứ không chỉ khoảng mà các số đọc tình cờ phủ tới. `minutes: 480` là một trục của tám giờ gần nhất với một vạch ở mỗi giờ tròn, theo múi giờ của người đang xem. Một tag không đổi là một đường phẳng ở số đọc tốt cuối cùng, vì máy nghiền dừng hay van đóng trông đúng như vậy, và historian chỉ giữ một số đọc khi giá trị vượt qua vùng chết, nên trong khoảng có thể chỉ có một số đọc, hoặc không có. Không có gì trên đường là bịa ra. Giá trị mà tag giữ khi khoảng bắt đầu là số đọc tốt cuối cùng trước đó (`GET /api/history` cho biết điều này bằng `carry=true`), và đường là giá trị đó từ đầu khoảng đến số đọc đầu tiên trong khoảng. Sau số đọc cuối cùng, nó được giữ đến lần cuối cùng nghe tin từ tag, không bao giờ quá hiện tại. Không có đường trước số đọc đầu tiên mà bất kỳ ai có, và một tag mà số đọc cuối trước khoảng là xấu thì hoàn toàn không có giá trị mang sang, vì không biết nó đã giữ gì. Một đoạn số đọc xấu là một khoảng trống, như xưa nay. Một số đọc đơn lẻ là một đường kéo đến hiện tại, hoặc một chấm nếu không có chỗ để vẽ tới.

  Chú giải gọi mỗi đường bằng tên riêng của tag, cùng tên mà thẻ số hiển thị, không kèm thiết bị phía trước. Hai đường cùng tên từ các thiết bị khác nhau giữ id đầy đủ để bạn phân biệt được. `labels` là một đối tượng tùy chọn từ một tag trong `tags` sang văn bản bạn muốn dùng thay, dài 1 đến 80 ký tự, và nhãn cho một tag không được vẽ sẽ bị từ chối. Chú thích khi rê chuột luôn có id đầy đủ bên cạnh nhãn.

  ```json
  {
    "id": "mills", "type": "trend", "title": "Mill temperatures", "w": 6, "h": 3,
    "config": {
      "tags": ["plant-5-temperatures/Large Sand Mill Temperature", "plant-5-temperatures/Small Sand Mill Temperature"],
      "minutes": 480,
      "labels": { "plant-5-temperatures/Large Sand Mill Temperature": "Large mill" }
    }
  }
  ```
- **`camera`** tải địa chỉ trong trình duyệt, không phải trên máy chủ. Config của thẻ mọi vai trò mở màn hình Glass đều đọc được, nên địa chỉ có chứa thông tin đăng nhập hoặc token sẽ bị từ chối khi lưu màn hình Glass. Hãy dùng một địa chỉ trong mạng nhà máy không cần đăng nhập, hoặc một proxy thêm đăng nhập. Ảnh tĩnh được lấy lại mỗi `refreshSec` giây với tham số truy vấn `_hl` để trình duyệt không hiện mãi tấm đầu tiên.
- **`map`** là một hình ảnh và các điểm đánh dấu. Hình là một địa chỉ http(s) hoặc một tệp tải lên thẻ (png, jpeg, webp hoặc gif, tối đa 500 KB, lưu trong thẻ). Các điểm đánh dấu là tag, đặt theo phần trăm chiều rộng và chiều cao của hình nên ở nguyên chỗ đã đặt ở mọi kích thước. Đây là sơ đồ mặt bằng, không phải bản đồ đường phố: bản đồ ô cần máy chủ ô trên internet, và PC bảng điều khiển của nhà máy thường không tới được.
- **`setpoint`** is for a number somebody types: a temperature, a speed, a   level. The field knows the tag's unit (or the card's `unit`) and its limits:   `min` and `max` together, or the tag's own range when the card gives none. A   card can only narrow the tag's range, never widen it, because Safe writes   refuses a value outside the tag's range whatever a card says; a card that   offers more is refused when the Glass screen is saved, and so is a card on a tag   that holds text or a switch (use a `button` for those). Outside the limits, off   the `step`, or not a number, the entry says so under the field and **Set** stays   off. **Set** asks first, with the current value and a reason for the audit   trail, unless the card was built with `confirm` off and Settings does not   override it, then it goes through `POST /api/write`: the master write switch,   the tag's writable flag, the role's permission and the audit row are the same as   for every other write. The card then waits for the device's reading to show the   value and watches it for two seconds more, and says what the device holds:   "Read back 70 C from the device: it is the value sent"; or, if the PLC took the   write and brought it back to its own limit, "The device took 70 C and then   changed it to 60 C"; or, if the reading never showed it, "The device reports   60 C, not 70 C". The "in the device now" line is the live reading all the time,   so it also shows a PLC program overwriting the value later. While the device has no good reading (a PLC that is   off or unreachable) the field and Set are off and the card says the device is not   answering, because a write could only be refused.
- **`symbols`** là hình ảnh một cỗ máy. `width` và `height` là kích thước riêng của trang tính bằng điểm ảnh (800 x 450 nếu bỏ qua), `image` là nền tùy chọn (một địa chỉ http(s), hoặc một hình tải lên thẻ, giống như `map`), và `symbols` là danh sách các thứ đặt theo điểm ảnh từ góc trên bên trái: `{"id": "p1", "type": "pump", "x": 120, "y": 300, "tag": "plc/bPumpRun"}`. Trang được vẽ như một hình duy nhất được co giãn, nên mỗi ký hiệu giữ nguyên vị trí ở mọi kích thước thẻ và trên điện thoại. Các loại là `pump`, `motor` và `fan` (quay khi tag bật), `valve` (mở hoặc đóng), `tank` (đầy giữa `min` và `max`, hoặc dải của tag, hoặc 0 đến 100), `heater` và `lamp` (sáng khi bật), `pipe` (thứ bên trong chuyển động khi tag tùy chọn của nó bật), `readout` (con số, kèm `unit` và `decimals`) và `label` (văn bản cố định). `invert` đọc tag theo chiều ngược lại, và `tone` của một đèn (`ok`, `warn`, `bad` hoặc `info`) là màu nó sáng lên: đèn chạy màu xanh lá và đèn lỗi màu đỏ, và tag chỉ cho biết khi nào nó sáng. Mọi ký hiệu có thể mang hai quy tắc đọc một tag. `show` làm nó chỉ hiện khi quy tắc đúng (`"show": {"tag": "plc/bDoorOpen", "op": "off"}`): khi quy tắc không đúng, ký hiệu không được vẽ, và trình dựng hiển thị nó mờ đi để vẫn chọn được. `colors` là tối đa bốn quy tắc, mỗi quy tắc có một `tone` (`ok`, `warn`, `bad` hoặc `info`): quy tắc đúng đầu tiên tô ký hiệu bằng tông đó, bất kể tag riêng của nó nói gì, và khi không quy tắc nào đúng thì nó được vẽ như trước. Một quy tắc gồm `tag`, một `op` và, với các phép so sánh cần đến, một `value`: `on` (tag khác 0, mặc định), `off`, `eq`, `ne`, `gt`, `ge`, `lt` và `le`. Một quy tắc mà tag không có số đọc tốt thì không đúng và không ẩn gì, nên mất kết nối không bao giờ làm một ký hiệu biến mất. Một quy tắc có thể thay vào đó kết hợp các quy tắc: `{"all": [...]}` đúng khi mọi quy tắc đều đúng và `{"any": [...]}` khi một quy tắc đúng (AND và OR của PLC), sâu tối đa ba tầng và tám phần, và không có tag riêng. Một tag bị mất làm `all` không đúng, còn `any` đúng nhờ các quy tắc còn lại. Một đèn cũng có thể mang quy tắc `lit` thay cho tag của nó, cho một đèn sáng theo một phép so sánh hoặc một tổ hợp (`"lit": {"tag": "plc/Mode", "op": "eq", "value": 3}`); khi đó nó không cần tag. Các tag của quy tắc là những tag mà màn hình nêu tên, nên một tệp màn hình liệt kê chúng và di chuyển chúng cùng phần còn lại. Một ký hiệu nói trạng thái của nó bằng lời chứ không chỉ bằng màu (một chú thích và một tiêu đề), được vẽ màu đỏ hoặc ấm khi tag của nó đang báo động hoặc vừa hết báo động, và mờ đi kèm "no reading" khi tag không có số đọc tốt. Chuyển động dừng khi người dùng đã yêu cầu hệ thống của họ giảm chuyển động. Các ký hiệu do HotLoop vẽ cho HotLoop; không cái nào là đi mượn. Một ký hiệu có tag sẽ mở tag đó khi được bấm, như một chiếc ghim trên sơ đồ mặt bằng. Nó không ra lệnh gì: hãy đặt một thẻ `setpoint` hoặc `button` bên cạnh để làm việc đó. Trong trình dựng, một ký hiệu được nhấc lên và di chuyển bằng con trỏ, hoặc bằng phím mũi tên (Shift di chuyển mười điểm ảnh), hoặc nhập số điểm ảnh của nó.

  **Ký hiệu quy trình và đường ống.** Một thẻ symbols cũng là một P&ID. Ngoài các loại ở trên, nó đặt `controlvalve`, `checkvalve`, `compressor`, `heatexchanger`, `filter`, `vessel`, `flowmeter`, `instrument` (một bong bóng ISA: `label` của nó là các chữ cái, và nó hiển thị số của tag), `junction`, `source` và `sink`. Một ký hiệu có `rot` (`90`, `180` hoặc `270`) để xoay từng phần tư vòng quanh tâm của nó; văn bản không xoay. Hầu hết ký hiệu có điểm kết nối: `in` và `out` của một cái bơm, `top`, `bottom`, từ `left-1` đến `left-3` và từ `right-1` đến `right-3` của một bồn chứa, `w` và `e` của một cái van, v.v. Một đường ống nối hai điểm trong số đó:

  ```json
  "pipes": [
    { "id": "tank-out", "from": { "symbol": "tank-1", "port": "bottom" },
      "to": { "symbol": "p1", "port": "in" }, "medium": "water", "tag": "plc/Flow" }
  ]
  ```

  Chỉ những gì được nối mới được lưu. Trang tính ra tuyến đường ở bất cứ nơi nào nó vẽ đường ống: góc vuông, vòng quanh mọi ký hiệu trên trang với khoảng hở, càng ít chỗ gấp khúc càng tốt, và một đường ống rời một ký hiệu sẽ đi ra theo hướng điểm kết nối của nó quay về. Di chuyển một ký hiệu và các đường ống của nó dò lại đường trong khi nó di chuyển, trong trình dựng và trong tệp đã lưu. Chữ T là một ký hiệu `junction` với ba đường ống nối vào (các điểm `n`, `e`, `s` và `w` của nó đều ở tâm), và trong trình dựng, thả một đường ống lên một đường ống khác sẽ chia đường ống đó bằng một chỗ nối cho bạn. `medium` là một trong `process` (mặc định), `water`, `wastewater`, `fuel`, `oil`, `air`, `steam`, `gas`, `chemical`, `coolant`, `hydraulic`, `vacuum`, `nitrogen`, `power` hoặc `signal`. Mỗi loại có màu riêng, và signal cùng power còn có kiểu nét riêng, nên một đường ống không bao giờ chỉ được phân biệt bằng màu. `tag` (cùng `invert`) cho biết khi nào môi chất chuyển động trong ống, từ `from` đến `to`, và `flow` nói điều đó bằng một quy tắc, chính những quy tắc mà `show` và `colors` của một ký hiệu dùng. Một đường ống không có cái nào được vẽ đầy và đứng yên. `label` dài tối đa 24 ký tự dọc theo ống. Một đường ống giữ một tag hoặc một quy tắc, không phải cả hai. Một trang chứa tối đa 120 ký hiệu và 240 đường ống.

  **Thanh công cụ.** Mỗi thẻ symbols, khi được xem và khi được dựng, có một thanh công cụ ở góc trên bên phải: phóng to, thu nhỏ, vừa trang, bản đồ nhỏ và chế độ xem hiệu năng cao. Thu phóng cũng là Ctrl và con lăn (con lăn thường vẫn cuộn màn hình Glass), `+`, `-` và `0` trên trang; kéo trang để di chuyển nó. Khi đã phóng to, bản đồ nhỏ hiển thị toàn bộ trang với một khung ở nơi bạn đang xem, và bấm hoặc kéo trên đó đưa bạn tới đó. Chế độ xem hiệu năng cao là trang xám theo ISA-101: thiết bị xám và đường ống xám, phần tô đậm hơn cho đang chạy hoặc đang mở thay vì màu xanh lá, môi chất của ống thành một mã ngắn bên cạnh (W cho nước, S cho hơi, SIG cho tín hiệu), và chỉ có màu ở những gì đang báo động hoặc được tô bởi một quy tắc. `view` đặt thành `hp` làm một trang mở trong chế độ đó; thanh công cụ chuyển qua lại cho bất kỳ ai đang xem, và điều đó không lưu gì cả. Dòng chảy chỉ được làm động khi người dùng không yêu cầu hệ thống của họ giảm chuyển động.
- **`markdown`** được dựng thành các nút DOM và không bao giờ thành HTML, nên không gì gõ vào đó có thể thành mã đánh dấu hay script.
- **`gauge`, `value`, `map`, `setpoint`** hiện “không còn trên gateway này” nếu tag của chúng bị xóa sau khi màn hình Glass được lưu, thay vì một mặt đồng hồ không bao giờ nhúc nhích.

## The panel card

A `panel` card is a whole operator screen drawn the way an engineer laid it out: elements placed in a box (text, buttons, toggles, entries, bars, pictures, other boxes), each with the colors, text and visibility that follow the plant, and presses, releases and entries that do things. It is what a Perspective project comes across as ([Perspective import](/vi/iot/perspective-import/)), and it is still a card: a screen file carries it, the roles that may open the Glass screen see it, and a card commands nothing of its own. Every write a button makes is a `POST /api/write` as the person who pressed it, and meets the same gate.

The config keeps the text people wrote, so a screen file reads like the screen it came from:

* `width`, `height`: the box the elements are placed in, scaled to the screen.
* `root`: a box. A box places its children by fraction (`mode` percent, `pos` x, y,   w, h from 0 to 1) or by pixel (`fixed`). Element types: `box`, `text`, `button`,   `toggle`, `input`, `number`, `image`, `bar`, `alarms`, `alarmlog`, `view`, `spark`,   `flow`, `alarmbanner`.
* `props`: what the element shows (`text`, `enabled`, `style`, and so on). A style is   an allowlist of CSS properties with no address in it.
* `bind`: a property and the expression that drives it, for example   `"style.backgroundColor": "if(tag(\"[edge]M1/Sts_Run\"), \"#D7E5DC\", \"#E1E5E7\")"`.   The language has `tag`, `if`, `isGood`, `getBit`, `numberFormat`, `toStr`,   `replace`, `now`, `dateExtract`, `dateFormat`, `upper`, `isAuthorized` and a few   more, the operators `+ - * / % = != < <= > >= && || !`, and `{view.params.x}`,   `{view.custom.x}`, `{page.props.path}` and `{session.props.auth.user.userName}`   references. A tag with no good reading is a bad value, and `isGood` tells it apart.
* `on`: an event (`action`, `press`, `release`, `cancel`, `leave`, `startup`,   `shutdown`) and the handler, a small Python: assignment, `if`, `for`, `def`,   calls, lists, dicts, slices, the arithmetic and bit operators. It reads and writes   tags, opens and closes popups, navigates, checks the person's security levels and   queries alarms. A handler that calls anything else cannot be saved.
* `params`, `custom`: the panel's parameters and its own values, each with an   expression that keeps it current. A faceplate takes its parameters from whatever   opened it.
* `path`, `route`, `hidden`, `popup`, `docks`: how the others open it, the address it   is a page at, whether the switcher lists it, how a popup opens, and the panels   drawn along its top and bottom.
* `spark`: a small trend of one tag from the history (`props.tag` or a binding on   `tag`, `minutes`, `step`, `min`, `max`, `threshold`, `color`, `unit`, `format`), ending   at the reading the page holds now. `flow`: a track that moves while its `active`   binding is true (`direction` 1 or -1, `thickness`, `color`), still when it is not,   and still for a person who asks their device for less motion. `alarmbanner`: the   worst alarm standing, its priority by number and shape as well as color, the count   at each priority, and Acknowledge for whoever holds `alarms.ack` (`readOnly: true`   leaves the button off, for a wall board).
* `themes`: the CSS custom properties a panel's styles read as `var(--name)`, one set   for `light` and one for `dark`, applied as the person switches theme. A panel with   one set draws it in both. `phone`: the `path` of the panel a screen under 700   pixels wide draws in its place, laid out for a phone at its natural size.
* `tags`: which device each tag provider is. `[edge]A/B` is the tag `A/B` on the   device `tags.edge` names, so moving a panel to another PLC is one entry   (`remap.devices`).

Saving parses everything and names every problem by element. A panel screen can be 4 MiB with its pictures inside.

## Bảng treo tường

Bảng treo tường là màn hình Glass `wall`, kind `wall`. Nó luôn có đó, không thể xóa và không có thẻ: các đồng hồ của nó là những tag được ghim trên màn hình Board, giữ trong cài đặt riêng của board như từ trước đến nay. `GET` và `PUT /api/board`, địa chỉ `#board`, bộ chọn ghim và thao tác kéo để sắp xếp đều giữ nguyên.

Điều nó nhận được khi là một màn hình Glass là thanh chuyển (nó là viên thuốc đầu tiên trên mọi màn hình Glass và Board cũng có thanh này) và việc gán: nó có thể được cấp cho một số vai trò, làm trang chủ của một vai trò, và là của một màn hình vật lý. Một chiếc TV trên tường mở `/?screen=wall-tv` và nhận Board không có tiêu đề trang và các tab.

## Vai trò và màn hình

**Theo vai trò.** `roles` quyết định ai được cấp một màn hình Glass. `homeFor` quyết định vai trò đáp xuống đâu. Một vận hành viên có trang chủ là `line-2` mở HotLoop ra là thấy Dây chuyền 2. Nếu địa chỉ có một phần đoạn URL (`#alarms`), trang mở ở nơi địa chỉ chỉ.

**Theo màn hình.** Một màn hình là một thiết bị hiển thị vật lý. Mở HotLoop ở `/?screen=<name>` thì nó hiện màn hình Glass có `screens` mang tên đó, không có tiêu đề trang, không có tab và vùng chạm lớn hơn, vì người đi ngang qua PC màn hình Glass không cần một lối thoát khỏi trang. Một tên mà không bảng nào có sẽ nói thẳng điều đó thay vì hiện một thứ khác.

**A panel signs people in, not itself.** With nobody signed in it shows a single "PIN or badge" field. An operator types their PIN, or scans their badge (a keyboard-wedge reader types it into the field), and the panel opens the Glass screen. Their name and a **Sign out** button sit in the corner, since the header that would show them is gone. Every write a button on that Glass screen makes goes through Safe writes as that person, and the audit trail and the Logbook name them: "olga wrote 250 to line-02/Speed", not "panel-3". After fifteen minutes of nobody touching the screen (a setting) the panel signs them out and goes back to the field, and a write sent after that is refused. An admin gives each person a code under **Settings, Users**. The whole of it, what a badge is, how the code is stored and what it does not do, is in [Authentication and users](/vi/iot/authentication/#bảng-kiosk-mã-pin-hoặc-thẻ-và-tự-đăng-xuất-khi-nhàn-rỗi).

Trên máy tính của chính bạn, không điều nào trong số này áp dụng: bạn đăng nhập bằng mật khẩu, lệnh ghi của nút đi thẳng qua cổng và ghi tên bạn, và không có đăng xuất khi nhàn rỗi. Một bảng đăng nhập bằng tài khoản vận hành viên dùng chung, cách mà bảng buộc phải chạy trước khi có PIN, vẫn hoạt động và vẫn ghi dưới tài khoản đó. Đừng cấp cho bảng dùng chung một đăng nhập như vậy.

This is what Glass panel mode is: a Glass screen with `screens` set, on a machine that opens that address, with the people at it signing in by PIN or badge.

## Dựng bảng

Ai có `dashboards.write` (quản trị viên) thấy **Sửa** trên một màn hình Glass và **Màn hình Glass mới** trên thanh. Khi đang sửa:

- các thẻ bị vô hiệu, nên nắm một nút để di chuyển nó không thể bấm nó;
- kéo một thẻ lên thẻ khác để đặt nó vào đó, hoặc dùng các mũi tên trên thanh công cụ của thẻ, thứ mà điện thoại dùng, vì màn hình cảm ứng không bắt đầu thao tác kéo;
- kéo góc để đổi kích thước: chiều rộng bám vào một cột trong mười hai, chiều cao bám vào một hàng;
- bánh răng sửa thẻ, nút sao chép nhân bản nó, dấu chéo xóa nó;
- **Cài đặt** là tên, được cấp cho ai, mở ra đầu tiên cho ai, các màn hình vật lý của nó và vị trí của nó trên thanh chuyển.

Không có gì được lưu cho đến khi bấm **Lưu**. **Hủy bỏ** bỏ các thay đổi. `409` khi lưu nghĩa là ai đó đã lưu trước: trang đề nghị tải bản của họ.

**Xuất** (cạnh Sửa) lưu màn hình Glass đang hiện thành một tệp, và **Nhập** (trên thanh cạnh Màn hình Glass mới, cho ai có `dashboards.write`) tải một tệp vào bản cài đặt này, nên một màn hình là dữ liệu của khách hàng và di chuyển giữa các bản cài đặt mà không ai phải dựng lại. Xem [Tệp màn hình](/vi/iot/screen-file/).

## Bố cục

| Chiều rộng | Cột | Một thẻ có `w` chiếm |
|---|---|---|
| Trên 1100 px | 12 | `w` |
| 700 đến 1100 px | 6 | một nửa `w`, làm tròn lên |
| 480 đến 700 px | 2 | một, hoặc cả hai khi `w` trên 4 |
| Dưới 480 px | 1 | tất cả |

Hàng cao 76 px với khoảng cách 16 px ở các bố cục rộng. Trên điện thoại, thẻ cao bằng nội dung của nó với mức sàn từ số hàng, nên không gì bị cắt. Thanh chuyển cuộn ngang bên trong chính nó và trang không bao giờ cuộn ngang.

## Trên điện thoại

Giao diện web có thể cài lên điện thoại và mở được khi không có kết nối. Đó là cùng một trang kèm tệp manifest, biểu tượng và một service worker, do chính HotLoop phục vụ, nên không có gì phải dựng và không có gì phải cài trên máy chủ.

**Cài đặt.** Trên Android, menu của Chrome có **Cài đặt ứng dụng**. Trên iPhone, bảng Chia sẻ của Safari có **Thêm vào Màn hình chính**. Nó mở toàn màn hình, với tên nhà máy, và trên Android nhấn giữ biểu tượng sẽ có Báo động và Glass. Trình duyệt chỉ cài một trang và chạy một service worker qua **https**, hoặc trên `localhost`. Trên địa chỉ `http://` thường của nhà máy, HotLoop vẫn mở trong một tab như trước nay, nhưng không thể cài và sẽ không chạy ngoại tuyến. Hãy đặt một chứng chỉ phía trước cho điện thoại (ingress hoặc reverse proxy bạn đã có). Trình duyệt cho bạn biết vì sao nó không cài: công cụ phát triển của Chrome, Application, Manifest.

**Nó giữ gì.** Chính trang đó, và câu trả lời gần nhất cho các lần đọc mà người dùng xem: danh sách báo động, các màn hình Glass, số đọc và trạng thái thực thể, thiết bị và tag, trạng thái, cây thiết bị và board. Khi trang đang mở và có kết nối, nó hỏi những thứ đó mỗi phút một lần để có gì đó mà mở ra, và không hỏi khi điện thoại nằm trong túi. Mở khi không có kết nối thì trang vẫn tải, danh sách báo động và các màn hình Glass hiện những gì điện thoại thấy lần cuối, và một thanh ở dưới cùng nói điều đó, kèm thời gian:

```
Offline. This is what this phone last saw as of 10/22/2026, 05:42:23. Nothing you
do here is sent until the connection is back.
```

Khi có lại kết nối, trong vài giây, thanh biến mất, màn hình làm mới từ các câu trả lời trực tiếp và nguồn cấp trực tiếp kết nối lại.

**Ngoại tuyến và chưa bao giờ đăng nhập.** Một điện thoại có ứng dụng nhưng chưa đăng nhập (chưa từng, hoặc đã đăng xuất, việc này làm trống những gì nó giữ) không có gì để hiện khi không có kết nối, nên nó hiện màn hình đăng nhập và nói rõ lý do: HotLoop không trả lời từ đây, và nó cứ thử lại. Ngay khi HotLoop trả lời, trang tự tải lại vào màn hình đăng nhập thật. Nó không bao giờ hiện một ứng dụng trống rỗng.

**Nó không bao giờ làm gì.** Không gì làm thay đổi điều gì được gửi đi từ một trang ngoại tuyến. Một lệnh ghi, dù là một giá trị vào tag, một script, một công thức hay một lần xác nhận, đều bị từ chối trước khi rời khỏi trang, kèm lý do:

```
You are offline, so nothing was sent. Everything here is as of 10/22/2026, 05:42:23.
Try again when the connection is back.
```

Service worker không trả lời, không giữ và không xếp hàng một lệnh ghi nào, và trong đó không có đồng bộ nền. Một lệnh cho thiết bị chỉ được gửi bởi một người đang nhìn một câu trả lời trực tiếp, và một nút bấm khi không có kết nối không nằm đợi ở đâu đó để gửi đi sau. Xác nhận từ một thông báo là chuyện khác và cũng cần mạng như vậy: ứng dụng ntfy tự bấm nút của nó.

**Nó không giữ gì.** Nguồn cấp trực tiếp, xu hướng và lịch sử, Nhật ký, cài đặt, người dùng, chính sách leo thang và mọi thứ về thông báo. Một số thì quá lớn và khác nhau mỗi lần nên không đáng giữ, một số chứa những thứ (chủ đề ntfy của người dùng, tài khoản) không nên nằm trong bộ nhớ đệm của điện thoại, nên các màn hình này cần HotLoop trả lời.

**Trên điện thoại.** Những gì được giữ nằm trong bộ nhớ đệm của trình duyệt trên điện thoại đó, tối đa 200 câu trả lời, cái cũ nhất bị bỏ trước. **Đăng xuất làm trống nó**, và một phiên đã hết hạn hoặc bị thu hồi cũng vậy (mã `401` đầu tiên làm trống). Chỉ phiên đã đăng nhập mới được giữ, nên một điện thoại ngoại tuyến không bao giờ mở ra dữ liệu của người khác. Một phiên bản HotLoop mới có bộ nhớ đệm trang riêng và cái cũ bị xóa; trang được lấy trực tiếp mỗi khi có kết nối, nên phiên bản mới hay tên nhà máy đã đổi sẽ hiện ở lần mở tiếp theo.

Cùng bài kiểm tra này gỡ máy chủ đi, cho cả trang lẫn worker, rồi tải lại: trang mở ra, danh sách báo động và một màn hình Glass hiện những gì đã giữ, một lệnh ghi vào tag và một lần Xác nhận đều bị từ chối, báo động vẫn chưa được xác nhận và nhật ký kiểm toán ghi vẫn trống sau khi có lại kết nối, và đăng xuất làm trống những gì đã giữ. Chạy trên máy thật không ảo hóa (2026-11-17), gồm cả cài lên một điện thoại thật, Safari trên iPhone, và Wi-Fi nhà máy thật bị rớt.

## Quyền

| Quyền | Người xem | Vận hành viên | Quản trị viên |
|---|---|---|---|
| `dashboards.read` | có | có | có |
| `dashboards.write` | không | không | có |

Đọc là của mọi vai trò, lọc theo `roles`. Ghi là của quản trị viên. Điều một thẻ làm được khi bị bấm là quyền của chính người bấm: người xem thấy nút ghi bị vô hiệu, và máy chủ sẽ từ chối nếu họ vượt qua được.

## API

| Phương thức | Route | Quyền |
|---|---|---|
| `GET` | `/api/dashboards` | `dashboards.read` |
| `POST` | `/api/dashboards` | `dashboards.write` |
| `GET` | `/api/dashboards/{id}` | `dashboards.read` |
| `PUT` | `/api/dashboards/{id}` | `dashboards.write` |
| `DELETE` | `/api/dashboards/{id}` | `dashboards.write` |
| `GET` | `/api/dashboards/{id}/export` | `dashboards.read` |
| `POST` | `/api/dashboards/import` | `dashboards.write` |

Tài liệu tham chiếu có nội dung và lỗi nằm ở [HTTP API](/vi/iot/api/#glass). Mỗi lần tạo, lưu và xóa đều được ghi lại thành sự kiện `config` trên chủ thể `dashboard:<id>`, nên Nhật ký cho biết ai đã đổi điều một bảng điều khiển hiện.

Bảng dữ liệu là `dashboards`, thêm trong migration 0023 cho PostgreSQL, TimescaleDB và SQLite. Nó chỉ thêm ([Migration chỉ thêm](/vi/iot/migrations/)). Dòng của bảng treo tường do ứng dụng tạo khi lần đầu được hỏi, không phải do migration, nên một cơ sở dữ liệu khôi phục từ bản sao lưu lấy trước khi có màn hình Glass sẽ có lại nó.

## Điều không có ở đây

- **Bố cục chính xác đến điểm ảnh.** Cố ý như vậy, như đã nói ở trên. Nếu HMI của một cỗ máy thật sự cần một điều khiển ở vị trí cố định, đó là một màn hình dựng cho cỗ máy ấy, và không phải việc của tính năng này.
- **Hiển thị theo từng thẻ.** Một màn hình Glass được cấp cho các vai trò; một thẻ thì không. Hai nhóm người xem với các thẻ khác nhau là hai màn hình Glass.
- **Bản đồ ô.** Xem thẻ `map`.
- **Màn hình Glass trong Edge Relay.** Nó không có giao diện.

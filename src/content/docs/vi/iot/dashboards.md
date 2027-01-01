---
title: "HMI hiệu năng cao và HMI web"
description: "Phần mềm HMI hiệu năng cao và HMI web trong trình duyệt. HotLoop Glass chạy trên bảng điều khiển, tường và điện thoại. Miễn phí, không khóa giấy phép."
sidebar:
  label: "Glass"
---

HotLoop Glass là nơi các màn hình của nhà máy nằm, và một màn hình Glass là một trang thẻ do ai đó dựng nên. Đồng hồ đo, xu hướng, danh sách thực thể, một nút khởi động máy bơm, một sơ đồ mặt bằng với nhiệt độ đặt đúng chỗ các khu vực. Nhà máy cần bao nhiêu thì dựng bấy nhiêu, giao mỗi bảng cho các vai trò cần nó hoặc cho đúng một màn hình nơi nó nằm, và Board cũ chỉ là một trong số đó.

Có trong HotLoop IoT, Edge và Gateway. Relay không có giao diện và không có màn hình Glass. Chế độ bảng điều khiển Glass được dựng hoàn toàn từ trang này và không từ gì khác, và đó là lý do phần còn lại của trang có hình dạng như hiện nay.

## HMI hiệu năng cao, xây dựng cho ISA-101

Màn hình rối làm người vận hành chậm lại. HotLoop Glass mang đến màn hình vận hành hiệu năng cao theo ISA-101, vẫn bình tĩnh khi dây chuyền bận rộn. [Trao đổi với một kỹ sư](https://hotloop.io/talk-to-an-engineer/).

## HMI ISA-101 mà người vận hành đọc được trong một cái nhìn

HMI ISA-101 là cách giữ cho bức tranh gọn gàng. HotLoop Glass theo cách làm đó để đội của bạn thấy trạng thái dây chuyền, không phải một bức tường màu sắc. [Dùng thử HotLoop miễn phí](/vi/iot/install/).

## HMI web và phần mềm HMI nền web trong trình duyệt

Đừng xây một client riêng cho từng trạm nữa. HotLoop Glass là HMI web và phần mềm HMI nền web mà bạn mở trong trình duyệt. [Dùng thử HotLoop miễn phí](/vi/iot/install/).

## HMI di động và HMI trên trình duyệt ngay trên thiết bị bạn đang có

HMI di động và HMI trên trình duyệt nghĩa là cùng một màn hình trên điện thoại, máy tính bảng hay bảng điều khiển. HotLoop Glass là màn hình đó, và là phần mềm HMI đáp ứng: một bố cục co giãn từ PC bảng điều khiển đến điện thoại. [Tải HotLoop](/vi/iot/install/) và mở Glass trên điện thoại của bạn.

## Vì sao được dựng như vậy

**Một thẻ không ra lệnh gì cả.** Câu hỏi thiết kế đầu tiên cho bất kỳ trang nút bấm nào là trang đó có phải một cách thứ hai để điều khiển nhà máy không. Không phải. Một thẻ gọi tên một tag, một thực thể, một script hoặc một công thức, và trình duyệt làm với chúng đúng như mọi màn hình khác. Một nút ghi gửi tới `POST /api/write`. Các điều khiển của một thực thể gọi `POST /api/services`. Một nút script mở lời nhắc chạy của màn hình Scripts và một thẻ công thức mở ngăn áp dụng của màn hình Recipes. Mỗi thứ đó có quyền riêng và đi qua Safe writes, nên một màn hình Glass cũng không thể là đường vòng. Điều `dashboards.write` bảo vệ là ai quyết định các nút là gì, đó là quyết định của kỹ sư và chỉ dành cho quản trị viên, vì cùng lý do với việc viết một script.

Hệ quả: một màn hình Glass do quản trị viên lưu sẽ không làm gì cho đến khi một vận hành viên bấm vào đó, và điều xảy ra khi bấm đúng bằng điều xảy ra khi bấm ở bất kỳ màn hình nào khác, đến cả dòng trong nhật ký kiểm toán.

**Bố cục là một dòng chảy, không phải tọa độ.** Các thẻ được xếp theo thứ tự đọc. Mỗi thẻ cho biết nó rộng bao nhiêu trên mười hai cột và cao bao nhiêu hàng, và không biết mình sẽ rơi vào đâu. Mười hai cột trên PC bảng điều khiển, sáu cột trên laptop có cửa sổ khác bên cạnh, hai cột trên máy tính bảng, một cột trên điện thoại. Một bố cục theo vị trí điểm ảnh chỉ đúng trên đúng màn hình mà nó được vẽ, còn chế độ bảng điều khiển Glass phải đúng trên bất kỳ màn hình nào mà máy có.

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
| `machine` | Một máy trong một ô: trạng thái, công đoạn, thời gian trong chu kỳ, hai đến bốn giá trị đọc và một xu hướng nhỏ, và một lần chạm mở màn hình của nó | `running`, `fault`, `online`, `stage`, `clock`, `readings`, `trend`, `screen` | 3 x 3 |
| `bits` | Các bit cảnh báo hoặc trạng thái dưới dạng lưới gọn các ô có tên | `bits`, `tone` | 4 x 2 |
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
- **`setpoint`** dành cho một con số mà ai đó gõ vào: nhiệt độ, tốc độ, mức. Ô nhập biết đơn vị của tag (hoặc `unit` của thẻ) và các giới hạn của nó: `min` và `max` cùng nhau, hoặc phạm vi của chính tag khi thẻ không đưa ra. Một thẻ chỉ có thể thu hẹp phạm vi của tag, không bao giờ mở rộng, vì Safe writes từ chối giá trị ngoài phạm vi của tag dù thẻ nói gì; một thẻ cho phép nhiều hơn sẽ bị từ chối khi lưu màn hình Glass, và một thẻ trên tag chứa văn bản hoặc công tắc cũng vậy (dùng `button` cho những tag đó). Khi ngoài giới hạn, lệch khỏi `step`, hoặc không phải số, ô nhập báo như vậy bên dưới và **Set** vẫn tắt. **Set** hỏi trước, kèm giá trị hiện tại và một lý do cho nhật ký kiểm toán, trừ khi thẻ được tạo với `confirm` tắt và Cài đặt không ghi đè, rồi đi qua `POST /api/write`: công tắc ghi tổng, cờ ghi được của tag, quyền của vai trò và dòng kiểm toán giống như mọi lệnh ghi khác. Sau đó thẻ chờ số đọc của thiết bị hiện giá trị đó và theo dõi thêm hai giây, rồi nói thiết bị đang giữ gì: "Đọc lại 70 C từ thiết bị: đó là giá trị đã gửi"; hoặc, nếu PLC nhận lệnh ghi rồi đưa về giới hạn của chính nó, "Thiết bị đã nhận 70 C rồi đổi thành 60 C"; hoặc, nếu số đọc không bao giờ hiện giá trị, "Thiết bị báo 60 C, không phải 70 C". Dòng "trong thiết bị lúc này" luôn là số đọc trực tiếp, nên nó cũng cho thấy một chương trình PLC ghi đè giá trị về sau. Khi thiết bị không có số đọc tốt (PLC đang tắt hoặc không liên lạc được), ô nhập và Set tắt và thẻ nói thiết bị không trả lời, vì một lệnh ghi chỉ có thể bị từ chối.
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
- **`machine`** là một máy trên một thẻ, nên một nhà máy bốn mươi máy là bốn mươi ô chứ không phải bốn trăm thẻ. Tiêu đề thẻ là tên máy. Trạng thái của nó là trạng thái đầu tiên đúng trong **fault** (quy tắc `fault` đúng), **offline** (có quy tắc `online` và nó không đúng), **running** (quy tắc `running` đúng, hoặc nếu không có quy tắc `running` thì công đoạn lớn hơn 0) và **idle**, theo thứ tự đó. Một máy chưa ai nhận được tin gì là nhàn rỗi, được vẽ nhẹ nhàng chứ không như một lỗi: một thẻ không có giá trị đọc tốt không bao giờ khiến máy bị lỗi hay ngoại tuyến. Các quy tắc là quy tắc biểu tượng (`tag`, `op`, `value`, và `all` hoặc `any` của chúng), nên chính quy tắc làm sáng một đèn cũng cho biết một máy đang chạy.

  `stage` là một thẻ và `names` là số công đoạn dưới dạng văn bản ánh xạ tới tên của nó (`{"tag": "dryer-5/stage", "names": {"1": "Freeze"}}`); một số không có tên được đọc là "Công đoạn 3" theo ngôn ngữ của người dùng, và số không được đọc là không có công đoạn. `clock` là thời gian trong chu kỳ từ một thẻ `hours`, `minutes` và `seconds` (bất kỳ thẻ nào trong số đó), hiển thị như `3:25` khi một chu kỳ đang chạy (các thanh ghi của một máy đang nhàn rỗi giữ chu kỳ cuối của nó, nên nó không hiển thị gì). `readings` là tối đa sáu con số, mỗi số có `tag`, `label` (không bao giờ là tên thẻ thô), `unit` tùy chọn (nếu không thì dùng đơn vị của chính thẻ) và `decimals`. `invalid` liệt kê các giá trị mà một thiết bị gửi cho "không có cảm biến" (một cặp nhiệt điện đọc hở mạch gửi 2519 trên một số PLC), còn `min` và `max` là khoảng đáng tin: một giá trị đọc nằm ngoài một trong hai sẽ hiển thị dấu gạch, và giá trị không có kết quả đọc tốt cũng vậy, nên một giá trị canh gác không bao giờ bị đọc thành nhiệt độ. `trend` là một đường nhỏ của một thẻ (`tag`, `minutes` từ 5 đến 10080, 60 nếu bỏ qua) bên dưới các giá trị đọc. `screen` là id của màn hình Glass mà một lần chạm mở ra. Nó không được tra cứu khi lưu màn hình, vì các màn hình được lưu theo thứ tự bất kỳ: một màn hình không có đó, hoặc không được cung cấp cho người này, khiến ô không có liên kết. Trên màn hình treo tường (bên dưới), một ô không phải là liên kết.

  Một ô không ra lệnh gì, nên nó không nêu tên thẻ ghi nào. Cỡ chữ của nó được tính từ chính chiều rộng của ô (và trên màn hình treo tường, cả chiều cao), nên một ô đọc giống nhau trên điện thoại và trên TV. Đây là một thẻ máy hoàn chỉnh:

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

- **`bits`** là một từ cảnh báo hoặc trạng thái dưới dạng các bit có tên: tối đa 64 bits, mỗi bit có `tag`, `label` (tên đầy đủ, là chú thích của ô và là điều trình đọc màn hình nói) và `short` tùy chọn tối đa sáu ký tự mà ô hiển thị (số của nó nếu bỏ qua). Một ô sáng khi thẻ của nó bật, theo `tone` của thẻ (`bad` là mặc định, `warn`, `ok` hoặc `info`), và nói "on" hoặc "off" bằng chữ ngoài màu sắc. `invert` đọc một bit theo chiều ngược lại. Một bit không có kết quả đọc tốt được làm mờ với viền nét đứt, không sáng và không phải lỗi. Bên dưới lưới có ghi bao nhiêu bit đang bật và nêu tên ba bit đầu.
- **Một con số không bao giờ bị cắt.** Thẻ `value` định cỡ con số theo chiều rộng của thẻ, nên `-1234.56` và `12345` đọc được đầy đủ trong một thẻ hẹp; đơn vị được tính vào chiều rộng.
- **`markdown`** được dựng thành các nút DOM và không bao giờ thành HTML, nên không gì gõ vào đó có thể trở thành mã đánh dấu hay script. Một liên kết là `[text](https://...)` hoặc `[text](screen:dryer-5)`, mở một màn hình Glass khác trong HotLoop (id sau `screen:` là id màn hình). Nó chỉ là liên kết ở nơi người này được cung cấp màn hình đó và trang không phải màn hình treo tường; ở nơi khác nó hiển thị như chính chữ của nó.
- **`gauge`, `value`, `map`, `setpoint`** hiện “không còn trên gateway này” nếu tag của chúng bị xóa sau khi màn hình Glass được lưu, thay vì một mặt đồng hồ không bao giờ nhúc nhích.

## Thẻ bảng điều khiển

Một thẻ `panel` là cả một màn hình vận hành được vẽ đúng như kỹ sư đã bố trí: các phần tử đặt trong một khung (văn bản, nút, công tắc, ô nhập, thanh, hình ảnh, các khung khác), mỗi phần tử có màu, văn bản và độ hiển thị đi theo nhà máy, cùng các thao tác nhấn, nhả và nhập làm nên việc. Đó là dạng một dự án Perspective được đưa sang ([Nhập Perspective](/vi/iot/perspective-import/)), và nó vẫn là một thẻ: tệp màn hình mang nó, các vai trò được mở màn hình Glass đều thấy nó, và một thẻ không tự ra lệnh gì. Mọi lệnh ghi mà một nút thực hiện là một `POST /api/write` với tư cách người đã bấm, và đi qua cùng một cổng.

Cấu hình giữ nguyên văn bản mà con người đã viết, nên một tệp màn hình đọc giống như màn hình mà nó đến từ đó:

* `width`, `height`: khung mà các phần tử được đặt vào, co giãn theo màn hình.
* `root`: một khung. Một khung đặt các phần tử con theo tỉ lệ (`mode` percent, `pos` x, y, w, h từ 0 đến 1) hoặc theo điểm ảnh (`fixed`). Các loại phần tử: `box`, `text`, `button`, `toggle`, `input`, `number`, `image`, `bar`, `alarms`, `alarmlog`, `view`, `spark`, `flow`, `alarmbanner`.
* `props`: những gì phần tử hiển thị (`text`, `enabled`, `style`, v.v.). Một style là danh sách cho phép các thuộc tính CSS, không có địa chỉ trong đó.
* `bind`: một thuộc tính và biểu thức điều khiển nó, ví dụ `"style.backgroundColor": "if(tag(\"[edge]M1/Sts_Run\"), \"#D7E5DC\", \"#E1E5E7\")"`. Ngôn ngữ này có `tag`, `if`, `isGood`, `getBit`, `numberFormat`, `toStr`, `replace`, `now`, `dateExtract`, `dateFormat`, `upper`, `isAuthorized` và vài hàm nữa, các toán tử `+ - * / % = != < <= > >= && || !`, và các tham chiếu `{view.params.x}`, `{view.custom.x}`, `{page.props.path}` và `{session.props.auth.user.userName}`. Một tag không có số đọc tốt là giá trị xấu, và `isGood` phân biệt được điều đó.
* `on`: một sự kiện (`action`, `press`, `release`, `cancel`, `leave`, `startup`, `shutdown`) và trình xử lý, một đoạn Python nhỏ: gán, `if`, `for`, `def`, lời gọi, danh sách, từ điển, lát cắt, các toán tử số học và bit. Nó đọc và ghi tag, mở và đóng cửa sổ bật lên, điều hướng, kiểm tra mức bảo mật của người dùng và truy vấn cảnh báo. Một trình xử lý gọi bất kỳ thứ gì khác thì không lưu được.
* `params`, `custom`: các tham số của bảng điều khiển và giá trị riêng của nó, mỗi cái có một biểu thức giữ cho nó luôn mới. Một faceplate nhận tham số từ bất cứ thứ gì đã mở nó.
* `path`, `route`, `hidden`, `popup`, `docks`: cách các màn hình khác mở nó, địa chỉ của nó khi là một trang, có được liệt kê trong bộ chuyển hay không, cách một cửa sổ bật lên mở ra, và các bảng điều khiển vẽ dọc theo mép trên và mép dưới.
* `spark`: một xu hướng nhỏ của một tag lấy từ lịch sử (`props.tag` hoặc một liên kết trên `tag`, `minutes`, `step`, `min`, `max`, `threshold`, `color`, `unit`, `format`), kết thúc ở số đọc mà trang đang giữ lúc này. `flow`: một đường chạy chuyển động khi liên kết `active` của nó là true (`direction` 1 hoặc -1, `thickness`, `color`), đứng yên khi không, và đứng yên với người đã yêu cầu thiết bị giảm chuyển động. `alarmbanner`: cảnh báo nặng nhất đang đứng, mức ưu tiên của nó bằng số và hình dạng chứ không chỉ màu, số lượng ở mỗi mức ưu tiên, và Acknowledge cho ai giữ `alarms.ack` (`readOnly: true` bỏ nút đi, dùng cho bảng treo tường).
* `themes`: các thuộc tính tùy chỉnh CSS mà style của bảng điều khiển đọc dưới dạng `var(--name)`, một bộ cho `light` và một bộ cho `dark`, áp dụng khi người dùng chuyển giao diện. Một bảng điều khiển chỉ có một bộ thì vẽ bằng bộ đó ở cả hai giao diện. `phone`: `path` của bảng điều khiển mà một màn hình rộng dưới 700 điểm ảnh vẽ thay cho nó, bố trí cho điện thoại ở kích thước tự nhiên.
* `tags`: mỗi nhà cung cấp tag là thiết bị nào. `[edge]A/B` là tag `A/B` trên thiết bị mà `tags.edge` nêu tên, nên chuyển một bảng điều khiển sang PLC khác chỉ là một mục (`remap.devices`).

Khi lưu, mọi thứ được phân tích và mọi vấn đề được nêu theo từng phần tử. Một màn hình bảng điều khiển có thể nặng 4 MiB, kể cả hình ảnh bên trong.

## Bảng treo tường

Bảng treo tường là màn hình Glass `wall`, kind `wall`. Nó luôn có đó, không thể xóa và không có thẻ: các đồng hồ của nó là những tag được ghim trên màn hình Board, giữ trong cài đặt riêng của board như từ trước đến nay. `GET` và `PUT /api/board`, địa chỉ `#board`, bộ chọn ghim và thao tác kéo để sắp xếp đều giữ nguyên.

Điều nó nhận được khi là một màn hình Glass là thanh chuyển (nó là viên thuốc đầu tiên trên mọi màn hình Glass và Board cũng có thanh này) và việc gán: nó có thể được cấp cho một số vai trò, làm trang chủ của một vai trò, và là của một màn hình vật lý. Một chiếc TV trên tường mở `/?screen=wall-tv` và nhận Board không có tiêu đề trang và các tab.

## Vai trò và màn hình

**Theo vai trò.** `roles` quyết định ai được cấp một màn hình Glass. `homeFor` quyết định vai trò đáp xuống đâu. Một vận hành viên có trang chủ là `line-2` mở HotLoop ra là thấy Dây chuyền 2. Nếu địa chỉ có một phần đoạn URL (`#alarms`), trang mở ở nơi địa chỉ chỉ.

**Theo màn hình.** Một màn hình là một thiết bị hiển thị vật lý. Mở HotLoop ở `/?screen=<name>` thì nó hiện màn hình Glass có `screens` mang tên đó, không có tiêu đề trang, không có tab và vùng chạm lớn hơn, vì người đi ngang qua PC màn hình Glass không cần một lối thoát khỏi trang. Một tên mà không bảng nào có sẽ nói thẳng điều đó thay vì hiện một thứ khác.

**Màn hình treo tường vừa với màn hình của nó.** Trên một màn hình mở theo cách này, các thẻ chia nhau toàn bộ chiều cao của màn hình, nên một bảng dựng cho TV 1920 x 1080 vẫn là bảng đó trên TV 3840 x 2160, không cần cuộn: các hàng là những phần bằng nhau của màn hình, `h` của một thẻ cho biết nó chiếm bao nhiêu phần, và cỡ chữ trong ô máy, lưới bit và thẻ số được tính từ thẻ, nên một thẻ dễ đọc ở cuối phòng như thẻ bên cạnh. Đặt thẻ cảnh báo đầu tiên thì nó nằm trên cùng. Thêm `&theme=dark` vào địa chỉ (`/?screen=wall-tv&theme=dark`) để có màn hình tối với độ tương phản cao; màn hình ghi nhớ nó, nên địa chỉ chỉ cần một lần, và `&theme=light` đặt lại. Không có gì trên màn hình treo tường là liên kết hay nút, nên một ô ở đó không mở màn hình khác.

**Một bảng điều khiển đăng nhập cho con người, không đăng nhập cho chính nó.** Khi chưa ai đăng nhập, nó hiện một ô duy nhất "PIN hoặc thẻ". Người vận hành gõ PIN, hoặc quét thẻ (đầu đọc kiểu keyboard wedge gõ vào ô đó), và bảng điều khiển mở màn hình Glass. Tên của họ và nút **Sign out** nằm ở góc, vì phần đầu trang vốn hiển thị chúng không còn. Mọi lệnh ghi mà một nút trên màn hình Glass đó thực hiện đều đi qua Safe writes với tư cách người đó, và nhật ký kiểm toán cùng Logbook ghi tên họ: "olga wrote 250 to line-02/Speed", không phải "panel-3". Sau mười lăm phút không ai chạm vào màn hình (một cài đặt), bảng điều khiển đăng xuất họ và quay lại ô nhập, và lệnh ghi gửi sau đó bị từ chối. Quản trị viên cấp cho mỗi người một mã trong **Settings, Users**. Toàn bộ, thẻ là gì, mã được lưu thế nào và nó không làm gì, nằm trong [Xác thực và người dùng](/vi/iot/authentication/#bảng-kiosk-mã-pin-hoặc-thẻ-và-tự-đăng-xuất-khi-nhàn-rỗi).

Trên máy tính của chính bạn, không điều nào trong số này áp dụng: bạn đăng nhập bằng mật khẩu, lệnh ghi của nút đi thẳng qua cổng và ghi tên bạn, và không có đăng xuất khi nhàn rỗi. Một bảng đăng nhập bằng tài khoản vận hành viên dùng chung, cách mà bảng buộc phải chạy trước khi có PIN, vẫn hoạt động và vẫn ghi dưới tài khoản đó. Đừng cấp cho bảng dùng chung một đăng nhập như vậy.

Đó là chế độ bảng điều khiển Glass: một màn hình Glass có đặt `screens`, trên một máy mở địa chỉ đó, với những người trước nó đăng nhập bằng PIN hoặc thẻ.

## Xây dựng một màn hình

Ai có `dashboards.write` (quản trị viên) thấy **Sửa** trên một màn hình Glass và **Màn hình Glass mới** trên thanh. Khi đang sửa:

- các thẻ bị vô hiệu, nên nắm một nút để di chuyển nó không thể bấm nó;
- kéo một thẻ lên thẻ khác để đặt nó vào đó, hoặc dùng các mũi tên trên thanh công cụ của thẻ, thứ mà điện thoại dùng, vì màn hình cảm ứng không bắt đầu thao tác kéo;
- kéo góc để đổi kích thước: chiều rộng bám vào một cột trong mười hai, chiều cao bám vào một hàng;
- bánh răng sửa thẻ, nút sao chép nhân bản nó, dấu chéo xóa nó;
- **Cài đặt** là tên, được cấp cho ai, mở ra đầu tiên cho ai, các màn hình vật lý của nó và vị trí của nó trên thanh chuyển.

Không có gì được lưu cho đến khi bấm **Lưu**. **Hủy bỏ** bỏ các thay đổi. `409` khi lưu nghĩa là ai đó đã lưu trước: trang đề nghị tải bản của họ.

**Xuất** (cạnh Sửa) lưu màn hình Glass đang hiện thành một tệp, và **Nhập** (trên thanh cạnh Màn hình Glass mới, cho ai có `dashboards.write`) tải một tệp vào bản cài đặt này, nên một màn hình là dữ liệu của khách hàng và di chuyển giữa các bản cài đặt mà không ai phải dựng lại. Xem [Tệp màn hình](/vi/iot/screen-file/).

## Bố trí các thẻ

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

## Đặt ai được mở và thay đổi màn hình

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
- **Màn hình Glass trong Relay.** Nó không có giao diện.

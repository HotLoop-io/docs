---
title: "Cây nhà máy"
description: "Một cây ISA-95 từ doanh nghiệp tới thiết bị, cùng với nhãn, để quy tắc và tác tử nói về cái bơm chứ không phải thanh ghi 40001."
---

Một nhà máy vốn đã tự tổ chức, và mọi SCADA, MES và historian của nó đều dùng ISA-95. Các cấp là doanh nghiệp, site, khu vực, dây chuyền, cell, đơn vị và thiết bị. HotLoop dùng đúng một cây đó, không phải danh sách riêng cho tầng, danh sách khác cho khu vực và danh sách thứ ba cho thiết bị. Xem [Thực thể](/vi/iot/entities/) để biết những gì treo trên nó.

## Bảy cấp bao từ cả công ty xuống một động cơ

| Cấp | Thường là gì |
|---|---|
| `enterprise` | Công ty |
| `site` | Một nhà máy |
| `area` | Một bộ phận hoặc một tòa nhà: Đóng gói, Tiện ích, Khu bồn chứa |
| `line` | Một dây chuyền sản xuất |
| `cell` | Một ô làm việc trên dây chuyền, hoặc một ô quy trình trong nhà máy sản xuất theo mẻ |
| `unit` | Một đơn vị sản xuất: một lò phản ứng, một máy làm lạnh, một lò nung |
| `equipment` | Một máy hoặc một phần của máy: một cái bơm, một skid, một động cơ |

Nút con luôn thấp cấp hơn nút cha, nên một site không bao giờ nằm dưới một dây chuyền. Nó có thể bỏ qua cấp. Một đơn vị nằm thẳng dưới khu vực là ổn. Một dây chuyền nằm thẳng dưới site trong nhà máy không có khu vực cũng vậy. Ngoại lệ duy nhất là `equipment` trong `equipment`, vì một skid chứa các máy bơm và một máy bơm chứa một động cơ. ISA-95 ngừng đặt tên cấp từ rất lâu trước khi nhà máy ngừng lồng các thứ vào nhau. Một nút có thể nằm ở gốc ở bất kỳ cấp nào, và đa số nhà máy bắt đầu ở `site`.

Hai nút anh em cùng cấp và cùng tên là cùng một nơi, nên cây từ chối nút thứ hai.

Một nút không bao giờ trở thành tổ tiên của chính nó, nên việc chuyển nút xuống dưới chính nó hoặc bất cứ thứ gì bên dưới nó bị từ chối. Cách duy nhất để tạo vòng lặp là sửa bảng `equipment` bằng tay. Nếu ai đó làm vậy, không gì duyệt cây bị treo. Sửa một nút trong vòng lặp bị từ chối. Thông báo nêu tên các nút và bảo bạn đặt `parent_id` của một nút trong đó thành NULL.

## Văn bản site, area và line vẫn dùng được, và luôn khớp với cây

Mọi thiết bị có các trường văn bản tự do `site`, `area` và `line` từ trước khi có cây. Chúng không đi đâu cả. Trình soạn thiết bị của 4.15 ghi chúng. `list_devices` và `describe_device` đọc chúng, và mọi agent và script ai đó viết dựa trên chúng cũng vậy. Vì vậy HotLoop giữ văn bản và cây khớp nhau, theo cả hai chiều, trong cùng giao dịch với thay đổi.

**Lưu một thiết bị có văn bản mà không có `equipmentId`** sẽ tìm site, area và line mà văn bản nêu tên, hoặc tạo chúng. Mỗi cái nằm dưới cái trước, và thiết bị rơi vào cái sâu nhất. Hai thiết bị có cùng văn bản rơi vào cùng nút, và không bao giờ có gì bị nhân đôi. Văn bản bạn gửi chính là văn bản được lưu, y nguyên. Client không biết gì về cây nhận lại đúng những gì nó vẫn luôn nhận, cộng thêm một `equipmentId` mà nó có thể bỏ qua.

**Lưu một thiết bị có `equipmentId` làm nó di chuyển** thì văn bản lấy từ đường dẫn của nút. Bất cứ văn bản nào đi kèm đều bị thay. Đặt một thiết bị vào một cell dưới `Plant A / Packing / Line 2`. Văn bản của nó trở thành `Plant A`, `Packing` và `Line 2`.

Hai chi tiết giúp điều này an toàn với các client không biết về cây:

* Văn bản vẫn nói đúng điều mà nút hiện tại của thiết bị nói thì giữ thiết bị ở nguyên chỗ. Văn bản chỉ có ba cột. Vì vậy thiết bị nằm trên một cell hay máy dưới dây chuyền của nó chỉ có thể nói tên dây chuyền. Lưu nó với cùng văn bản đó không đẩy nó lên dây chuyền.
* Client có thể đọc một thiết bị và gửi lại toàn bộ, gồm cả `equipmentId`, với văn bản đã sửa. Nó nhận được phần sửa văn bản. `equipmentId` mà nó gửi lại là cái thiết bị đã có, nên đó không phải một lần di chuyển. Văn bản quyết định.

Site được tìm thấy ở bất cứ đâu, không chỉ ở gốc. Đặt `Plant A` dưới một doanh nghiệp không làm thiết bị kế tiếp nói `Plant A` tạo ra cái thứ hai.

**Đổi tên hoặc di chuyển một nút** sẽ ghi lại văn bản của mọi thiết bị tại nút đó hoặc bên dưới nó, trong cùng giao dịch. Nếu bất kỳ phần nào thất bại, không có gì xảy ra. Giữ cả hai khớp nhau là để tránh một cây nói một đằng và văn bản thiết bị nói một nẻo. Phản hồi và nhật ký hệ thống liệt kê mọi thiết bị có văn bản đã đổi.

### Nâng cấp dựng cây từ văn bản bạn đã có

Nâng cấp dựng cây từ văn bản mà mọi thiết bị hiện có đã mang:

* Một site cho mỗi tên site khác nhau.
* Một area cho mỗi area khác nhau dưới site của nó.
* Một line cho mỗi line khác nhau dưới area của nó.
* Mỗi thiết bị trên nút sâu nhất mà văn bản của nó nêu tên.

Thiết bị có area mà không có site nhận một area ở gốc. Thiết bị có line mà không có area nhận một line nằm thẳng dưới site của nó. Văn bản chỉ toàn dấu cách không nêu tên gì.

Nâng cấp dùng văn bản đúng như đã lưu, gồm cả dấu cách và chữ hoa thường. Tên trong cây là thứ mà văn bản được ghi lại từ đó về sau. Cắt dấu cách khi nâng cấp sẽ lặng lẽ đổi tên mọi thiết bị có dấu cách thừa. Văn bản của không thiết bị nào thay đổi khi nâng cấp. Mọi thiết bị mà nâng cấp đã đặt chỗ, khi lưu lại mà không đụng gì, vẫn ở nguyên chỗ và không làm cây lớn thêm.

## Nút có bất cứ thứ gì bên dưới thì không xóa được

**Nút có bất cứ thứ gì bên dưới bị từ chối**, dù là nút con hay thiết bị đặt trên nó. Hãy chuyển chúng đi trước. Lời từ chối nêu tên thứ đang cản.

Phương án khác là chuyển các nút con lên nút cha của nút bị xóa. Việc đó di chuyển mọi thiết bị bên dưới và ghi lại văn bản của chúng, dưới một nút mà không ai đụng tới. Nó cũng có thể đặt một dây chuyền thẳng dưới một site mà không có area ở giữa, và không ai vẽ cái cây đó. Còn bỏ đặt các thiết bị thì để văn bản của chúng nêu tên một nơi không còn tồn tại. Lần lưu kế tiếp của bất kỳ cái nào sẽ lặng lẽ tạo lại nút. Cả hai đều là bất ngờ, còn lời từ chối nói phải chuyển gì thì không.

Thực thể đặt trên nút bị xóa mất vị trí và quay về theo thiết bị của chúng.

## Thực thể cũng nằm trên cây, nên tag có thể ở trong lò nung trong khi PLC của nó ở Utilities

Mỗi phản hồi thực thể mang thêm ba trường:

| Trường | Ý nghĩa |
|---|---|
| `equipment_id` | Nơi bản thân thực thể được đặt, hoặc null khi nó cứ đi theo nơi thiết bị của nó đi |
| `area_id` | `area` gần nhất tại nút riêng của thực thể hoặc phía trên nó, hoặc nút của thiết bị khi nó không có. Mọi thứ nhóm theo khu vực đều đọc trường này. Null khi không có khu vực nào phía trên |
| `labels` | Các label_id của thực thể |

Vị trí riêng của thực thể thắng vị trí của thiết bị. Điều đó quan trọng với thiết bị là cả một PLC. Tag nhiệt độ của nó thuộc về lò nung, và tag máy làm lạnh thuộc về Utilities. Đặt thực thể bằng `PUT /api/entities/{entity_id}`:

```json
{ "equipment_id": 42, "labels": ["critical"] }
```

`"equipment_id": null` quay về theo thiết bị, và `labels` thay thế toàn bộ tập. Cả hai cần `entities.write`, như mọi trường khác của sổ đăng ký.

## Nhãn gắn cho thiết bị và thực thể những cái tên mà đội bạn đã dùng

Nhãn là một tag theo nghĩa thường ngày, như `critical`, `line 1 utilities` hay `calibrate quarterly`. Thiết bị và thực thể mang số nhãn tùy ý.

Nhãn có `label_id` và `name`. HotLoop tạo `label_id` từ tên lần đầu, bằng chữ thường, chữ số và dấu gạch dưới. Trùng thì thêm `_2`, rồi `_3`. Nó không bao giờ đổi, vì tự động hóa và màn hình tham chiếu tới nó. Tên thì đổi lúc nào cũng được. Bạn cũng có thể tự chọn `label_id` khi tạo.

Xóa một nhãn sẽ gỡ nó khỏi mọi thứ đang mang nó.

Nhãn của thiết bị được đặt bằng `PUT /api/devices/{id}/labels`, không phải qua `POST /api/devices`. Mọi client lưu thiết bị hiện nay gửi cả thiết bị mà không có nhãn. Nó sẽ xóa sạch nhãn ở mỗi lần lưu.

## Mọi route thiết bị và nhãn, kèm quyền của nó

Các endpoint thiết bị và nhãn dùng tên trường snake_case, như các endpoint thực thể. Cây là sổ đăng ký khu vực của mô hình thực thể, được định hình cho cùng các bên tiêu thụ. Trường mới của thiết bị là `equipmentId`, camelCase, như phần còn lại của API thiết bị.

| Endpoint | Quyền | Ý nghĩa |
|---|---|---|
| `GET /api/equipment` | `equipment.read` | Mọi nút, kèm `path` gồm các tên từ gốc. Bộ lọc: `?level=` |
| `GET /api/equipment/{id}` | `equipment.read` | `{"equipment", "children", "devices", "entities"}`: nút đó, các nút nằm thẳng bên dưới và những gì đặt thẳng trên nó |
| `POST /api/equipment` | `equipment.write` | `{"parent_id", "level", "name", "description"}` |
| `PUT /api/equipment/{id}` | `equipment.write` | Bất kỳ trường nào trong `name`, `description`, `level`, `parent_id` (null cho gốc). Trả về `{"equipment", "devices_rewritten"}` |
| `DELETE /api/equipment/{id}` | `equipment.write` | Bị từ chối với 409 khi còn bất kỳ thứ gì bên dưới |
| `GET /api/labels` | `equipment.read` | Mọi nhãn |
| `GET /api/labels/{label_id}` | `equipment.read` | `{"label", "devices", "entities"}` mang nhãn đó |
| `POST /api/labels` | `equipment.write` | `{"label_id"?, "name", "color", "icon", "description"}` |
| `PUT /api/labels/{label_id}` | `equipment.write` | Tên, màu, biểu tượng, mô tả. Không bao giờ đổi label_id |
| `DELETE /api/labels/{label_id}` | `equipment.write` | Gỡ nó khỏi mọi thứ |
| `PUT /api/devices/{id}/labels` | `equipment.write` | `{"labels": [...]}`, toàn bộ tập |
| `POST /api/devices` | `devices.write` | Có thêm `equipmentId` tùy chọn, như trên |
| `GET /api/devices/{id}` | `devices.read` | Có thêm `labels` bên cạnh `device` và `tags` |

Hai quyền điều khiển các route:

* Mọi vai trò có `equipment.read`, vì site và area của thiết bị vốn đã cho viewer biết mọi thứ ở đâu.
* Chỉ admin có `equipment.write`, vì đổi tên hay di chuyển một nút là cấu hình. Nó ghi lại site, area và line của mọi thiết bị bên dưới.

Mọi thay đổi đều vào nhật ký hệ thống, danh mục `config`, chủ thể `equipment:<id>` hoặc `label:<label_id>`.

## Agent MCP thấy cùng văn bản như mọi khi, cộng thêm cây

`list_devices` và `describe_device` trả lời từ văn bản như mọi khi, và đầu ra của chúng không đổi. Bạn có thể sắp xếp lại cây quanh một thiết bị mà không làm đổi gì agent nhìn thấy. Đặt một doanh nghiệp phía trên site của nó, một cell phía dưới dây chuyền của nó, hay thêm một nhãn. Khi cây thật sự đổi văn bản, như đổi tên, agent thấy văn bản mới. Giống như ai đó đã gõ nó vào thiết bị.

`list_entities` là nơi agent thấy cây. Nó lọc theo một nút và mọi thứ bên dưới, và cho vị trí của từng thực thể. Xem [Truy cập của agent](/vi/iot/mcp/#thực-thể).

## Bản sao lưu mang theo cây, và bản sao lưu cũ vẫn khôi phục được

`equipment`, `labels`, `entity_labels` và `device_labels` nằm trong bản sao lưu, cả các cột `equipment_id` mới. `equipment` tham chiếu chính nó (`parent_id`), điều mà khôi phục không sắp thứ tự được. Sau khi một nút di chuyển, nút cha rất dễ được lưu sau nút con. Ràng buộc là `DEFERRABLE INITIALLY DEFERRED`, nên nó được kiểm tra khi khôi phục commit, khi mọi hàng đã vào. Điều tương tự đúng với bất cứ gì khác ghi lại cây bằng nhiều hơn một câu lệnh.

Bản sao lưu chụp trước phiên bản này vẫn khôi phục được, dù các tệp `devices` và `entities` của nó ít hơn một cột. Cột mới luôn được thêm vào cuối, nên khôi phục nạp chúng vào các cột đầu tiên của bảng. Cột mới nhận giá trị mặc định. Sau đó khôi phục đặt mọi thiết bị đã khôi phục lên cây theo văn bản của chúng, như nâng cấp sẽ làm.

## Dựng cây trên màn hình Plant

Màn hình Plant hiện cây ở bên cạnh, với một thẻ cho nút được chọn. Thẻ giữ đường dẫn của nó, các thiết bị trên nó, các thực thể đặt trên nó và những gì bên dưới. Admin có thể:

* Thêm một nút ở gốc hoặc dưới nút đang chọn.
* Đổi tên một nút, đổi cấp, di chuyển hoặc xóa nó.
* Đặt một thiết bị lên một nút hoặc chuyển một thiết bị ra khỏi nút.
* Đặt nhãn cho một thiết bị.

Danh sách cấp chỉ đưa ra các cấp mà quy tắc cho phép, cả với nút cha lẫn với các nút con đã có bên dưới. Việc di chuyển chỉ đưa ra các nút cha mà nút cấp đó đặt vào được. Nó không bao giờ đưa ra chính nút đó hay bất cứ thứ gì bên dưới nó. Máy chủ kiểm tra lại tất cả. Lời từ chối, như xóa khi còn thứ gì bên dưới, được hiện đúng như máy chủ viết. Di chuyển thiết bị là chính lần lưu mà trình soạn thiết bị thực hiện, với `equipmentId`. Văn bản theo cây như mô tả ở trên.

Nhãn được quản lý ở cuối màn hình. Mỗi nhãn có tên, màu và mô tả, và `label_id` được chọn một lần rồi cố định. Thực thể nhận vị trí và nhãn từ ngăn của chúng trên màn hình Entities.

Mọi người khác thấy cùng màn hình đó mà không có gì để nhấn.

---
title: "Nhập từ Perspective"
description: "Đưa HotLoop một dự án Ignition Perspective. Mỗi view thành một màn hình Glass với bố cục, liên kết, nút bấm, faceplate và kiểm tra vai trò."
---

:::note[Sắp có gì nữa]
Một phần của trang này mới hơn HotLoop core 4.33.1, nên [ghi chú phát hành](/vi/releases/) cho biết bản cài của bạn có gì.
:::

Operator của bạn đã điều hành dây chuyền từ một dự án Ignition Perspective. Đưa dự án cho HotLoop và mọi view chuyển sang thành màn hình Glass. Nó giữ bố cục, các thành phần, cùng màu sắc và văn bản theo nhà máy. Nó giữ các nút ghi, faceplate và popup, điều hướng trang và kiểm tra vai trò. Dây chuyền chạy từ HotLoop Edge, Gateway hoặc IoT. Các màn hình cũ là dữ liệu của khách hàng, được nhập vào và không bao giờ là một phần của sản phẩm.

## Đưa dự án cho HotLoop: chạy thử trước, rồi mới nhập

Lấy một bản sao lưu gateway (tệp `.gwbk` do Ignition ghi) hoặc xuất dự án từ Designer (một tệp `.zip`). Việc nhập là một lệnh gọi API và một công cụ MCP, không phải một màn hình. Nó tạo hàng chục màn hình cùng lúc.

```sh
curl -X POST -H "Authorization: Bearer $TOKEN" --data-binary @gateway.gwbk \
  'https://gateway/api/dashboards/import/perspective?provider=edge:plc-1&dryRun=true'
```

`provider` cho biết mỗi nhà cung cấp tag của Ignition là thiết bị HotLoop nào. Ví dụ `[edge]Motor1/Sts_Run` là tag `Motor1/Sts_Run` trên thiết bị `plc-1`. Hãy chạy với `dryRun=true` trước. Báo cáo nói mọi thứ và không lưu gì. Rồi chạy không có nó. Nó kiểm tra mọi màn hình và mọi tag trước khi lưu màn hình đầu tiên. Lần nhập có bất kỳ vấn đề nào sẽ không lưu gì. Route là [`POST /api/dashboards/import/perspective`](/vi/iot/api/). Agent có `perspective_import` ([Truy cập của agent](/vi/iot/mcp/)), vốn là chạy thử trừ khi nó nói khác.

Việc nhập cần hai thứ từ bản cài. Thứ nhất là các tag mà màn hình đọc và ghi, được nhập vào thiết bị trước. Các tag của dự án đến cùng việc nhập tag của thiết bị. Thứ hai là một thiết bị cho mỗi provider. Mọi tag không có sẽ được liệt kê trong báo cáo.

## View, binding, handler và popup chuyển sang như cũ

| Perspective | Trong HotLoop |
|---|---|
| Một view | Một màn hình Glass với một thẻ **panel** ([HotLoop Glass](/vi/iot/dashboards/)) |
| Một trang và địa chỉ của nó | `route` của panel; điều hướng tìm trang theo nó |
| Dock trên và dưới dùng chung (đầu trang, thanh điều hướng) | `docks`, vẽ trên mọi trang |
| Vùng chứa tọa độ, theo phần trăm và cố định | Hộp đặt các phần tử con theo tỷ lệ hoặc theo pixel |
| Nhãn, nút, công tắc bật tắt, ô văn bản, nhập số, hình ảnh, thanh tiến trình | Cùng các phần tử, tạo kiểu như trước |
| Trạng thái báo động và bảng nhật ký | Danh sách báo động trực tiếp và lịch sử báo động |
| Một view nhúng | Một panel vẽ bên trong panel, với các tham số của nó |
| Liên kết biểu thức và liên kết thuộc tính | Ngôn ngữ biểu thức mà panel đánh giá trực tiếp: `tag()`, `if()`, `isGood()`, `getBit()`, `numberFormat()`, `isAuthorized()` và phần còn lại |
| Phép biến đổi script trên một liên kết | Cùng script đó, chạy trên giá trị được liên kết |
| Bộ xử lý sự kiện (nhấn, nhả, thay đổi, khởi động) | Cùng Python đó, chạy trong trình duyệt |
| `system.tag.readBlocking`, `writeBlocking`, `writeAsync` | Đọc và ghi tag qua `POST /api/write`, kèm tên người dùng |
| `system.perspective.openPopup`, `closePopup`, `navigate` | Một faceplate mở với các tham số của nó, đóng lại, và trang đổi |
| `system.perspective.isAuthorized` | Kiểm tra các mức bảo mật mà người đó nắm giữ |
| `system.alarm.queryStatus`, `system.date.*`, `time.sleep`, `invokeAsynchronous` | Giống nhau |
| Một hình ảnh trong thư mục hình ảnh của gateway | Bên trong panel (hình quá lớn so với màn hình được thu nhỏ, và báo cáo nói rõ) |

Một faceplate phục vụ mọi động cơ trên một dây chuyền là một panel. Nó mở với tham số của từng động cơ, như trước đây.

## Báo cáo nêu tên mọi view và phần tử không chuyển sang được

Không có gì bị bỏ lặng lẽ. Báo cáo liệt kê, kèm view và phần tử:

* mọi thành phần không có tương đương (ví dụ một `ia.display.gauge`),
* mọi thuộc tính và kiểu mà panel không đặt,
* mọi handler gọi thứ mà Glass không chạy (`system.net.httpGet`, `system.db.runQuery`, `system.perspective.login`), theo tên,
* mọi liên kết hoặc phép biến đổi không đọc được,
* mọi hình ảnh đã được thu nhỏ cho vừa,
* mọi nhà cung cấp tag không có thiết bị, và mọi tag không có ở đây.

Nó cũng nói những gì đã chuyển sang. Đó là phần tử theo loại, binding và handler. Nó liệt kê các mức bảo mật mà dự án kiểm tra và bao nhiêu nơi kiểm tra từng mức. Nó liệt kê những tag mà màn hình ghi.

## Việc nhập kích hoạt đúng những tag mà nút của bạn ghi

Tag Ignition là đọc và ghi trừ khi nói khác. HotLoop nhập tag của thiết bị ở chế độ chỉ đọc, vì không nên kích hoạt vài nghìn điểm cùng lúc. Việc nhập tìm các tag mà màn hình ghi bằng cách chạy mọi handler với các tham số mà nơi mở nó đưa. Faceplate động cơ dựng `devicePath/OCmd_Start` từ đường dẫn nó được mở với, nên không handler nào nêu thẳng tên nó. Việc nhập đánh dấu đúng những tag đó là ghi được. Câu trả lời liệt kê chúng là `armed`. Điểm trên thiết bị được phát hiện mà chưa ai chấp nhận thì không được kích hoạt; hãy chấp nhận thiết bị trước. Tag mà Ignition đánh dấu Read_Only vẫn chỉ đọc.

Mọi lệnh ghi vẫn gặp cổng ghi, khoảng của tag, vai trò và dấu vết kiểm toán. Một nút không bao giờ là đường vòng qua chúng.

## Mức bảo mật

`isAuthorized` của Ignition kiểm tra các mức bảo mật của một người. HotLoop có cùng thứ đó ([Xác thực và người dùng](/vi/iot/authentication/)). Một người giữ các mức có tên, như đường dẫn `Authenticated/Roles/Maintenance`. Người giữ một mức cũng đáp ứng các mức phía trên nó trên đường dẫn.

Việc nhập đọc những gì guard của mỗi handler yêu cầu. Tag mà handler chỉ ghi cho người được ủy quyền nhận các mức đó làm `writeLevels`. Khi đó máy chủ từ chối lệnh ghi vào nó từ bất kỳ ai không giữ mức nào trong số đó. Điều đó đúng bất kể màn hình hay client nào gửi lệnh ghi. Kỹ thuật viên bảo trì nhận đúng các lệnh ghi của bảo trì. Operator nhận các lệnh ghi mà không guard nào đứng trước. Admin giữ mọi mức. Báo cáo liệt kê chúng là `levelled`. Cấp cho một người các mức của họ trong Settings, Users, hoặc bằng `securityLevels` qua API. Các tên là những tên mà dự án đã dùng.

## Những gì việc nhập để lại

* Người dùng và vai trò của gateway: báo cáo đếm các mức đang dùng. Người được tạo trong HotLoop và Vord.
* Script của gateway (thư viện dự án): một bộ xử lý gọi một script sẽ được liệt kê.
* Cửa sổ Vision và tag máy khách.
* Pipeline báo động và hồ sơ thông báo: HotLoop có quản lý báo động và thông báo riêng, được thiết lập trên màn hình của chúng.
* Lịch sử tag: đưa sang bằng [nhập lịch sử](/vi/iot/api/), từ historian SQL của Ignition hoặc từ một bản xuất của nó.

## Giới hạn: một bản sao lưu, một màn hình và một panel có thể lớn đến đâu

Bản sao lưu gateway tối đa 64 MB. Màn hình chứa một panel tối đa 4 MiB kể cả hình ảnh bên trong. Một hình ảnh tối đa 2 MiB, được thu nhỏ cho vừa khi lớn hơn. Một panel có tối đa 6.000 phần tử, lồng tối đa 12 cấp. Một handler chạy tối đa 200.000 bước.

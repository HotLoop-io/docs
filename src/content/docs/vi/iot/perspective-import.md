---
title: "Nhập từ Perspective"
description: "Đưa HotLoop một dự án Ignition Perspective. Mỗi view thành một màn hình Glass với bố cục, liên kết, nút bấm, faceplate và kiểm tra vai trò."
---

Người vận hành của bạn đã chạy dây chuyền từ một dự án Ignition Perspective. Đưa dự án cho HotLoop và mỗi view sang thành một màn hình Glass. Nó giữ nguyên bố cục, thành phần, và màu sắc cùng chữ đi theo nhà máy. Nó giữ các nút ghi, faceplate và cửa sổ bật lên, việc chuyển trang và các kiểm tra vai trò. Dây chuyền chạy từ HotLoop Edge, Gateway hoặc IoT. Các màn hình cũ là dữ liệu của khách hàng, được nhập vào và không bao giờ là một phần của sản phẩm.

## Cách dùng

Lấy một bản sao lưu gateway (tệp `.gwbk` do Ignition ghi) hoặc xuất dự án từ Designer (một tệp `.zip`). Việc nhập là một lệnh gọi API và một công cụ MCP, không phải một màn hình. Nó tạo hàng chục màn hình cùng lúc.

```sh
curl -X POST -H "Authorization: Bearer $TOKEN" --data-binary @gateway.gwbk \
  'https://gateway/api/dashboards/import/perspective?provider=edge:plc-1&dryRun=true'
```

`provider` cho biết mỗi nhà cung cấp tag của Ignition là thiết bị HotLoop nào. Ví dụ, `[edge]Motor1/Sts_Run` là tag `Motor1/Sts_Run` trên thiết bị `plc-1`. Chạy nó với `dryRun=true` trước. Báo cáo nói mọi thứ và không lưu gì. Sau đó chạy không có tùy chọn đó. Nó kiểm tra mọi màn hình và mọi tag trước khi lưu màn hình đầu tiên. Một lần nhập có bất kỳ vấn đề nào thì không lưu gì. Đường dẫn là [`POST /api/dashboards/import/perspective`](/vi/iot/api/). Một tác nhân có `perspective_import` ([Truy cập cho tác nhân](/vi/iot/mcp/)), là chạy thử trừ khi nói khác.

Việc nhập cần hai thứ từ bản cài. Thứ nhất, các tag mà màn hình đọc và ghi, được nhập vào thiết bị trước. Tag của dự án đi cùng việc nhập tag của thiết bị. Thứ hai, một thiết bị cho mỗi nhà cung cấp. Tag không có ở đó được liệt kê, từng cái, trong báo cáo.

## Những gì được chuyển sang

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

## Báo cáo

Không có gì bị bỏ lặng lẽ. Báo cáo liệt kê, kèm view và phần tử:

* mọi thành phần không có tương đương (ví dụ một `ia.display.gauge`),
* mọi thuộc tính và kiểu mà panel không đặt,
* mọi bộ xử lý gọi thứ mà Glass không chạy (`system.net.httpGet`, `system.db.runQuery`, `system.perspective.login`), theo tên,
* mọi liên kết hoặc phép biến đổi không đọc được,
* mọi hình ảnh đã được thu nhỏ cho vừa,
* mọi nhà cung cấp tag không có thiết bị, và mọi tag không có ở đây.

Nó cũng cho biết những gì đã sang. Đó là phần tử theo loại, liên kết và bộ xử lý. Nó liệt kê các mức bảo mật mà dự án kiểm tra và mỗi mức được kiểm tra ở bao nhiêu chỗ. Nó liệt kê những tag mà màn hình ghi.

## Các tag mà nút bấm ghi

Tag của Ignition có thể đọc và ghi trừ khi nói khác. HotLoop nhập tag của thiết bị ở chế độ chỉ đọc, vì vài nghìn điểm không nên được cho phép ghi cùng lúc. Việc nhập tìm ra các tag mà màn hình ghi bằng cách chạy mọi bộ xử lý với các tham số mà nơi mở nó đưa vào. Faceplate động cơ dựng `devicePath/OCmd_Start` từ đường dẫn nó được mở bằng, nên không bộ xử lý nào nêu thẳng tên. Việc nhập đánh dấu đúng những tag đó là ghi được. Câu trả lời liệt kê chúng là `armed`. Một điểm trên thiết bị được phát hiện mà chưa ai chấp nhận thì không được cho phép ghi; hãy chấp nhận thiết bị trước. Tag mà Ignition đánh dấu Read_Only vẫn chỉ đọc.

Mọi lần ghi vẫn gặp cổng ghi, dải giá trị của tag, vai trò và nhật ký kiểm toán. Một nút bấm không phải là cách đi vòng qua chúng.

## Mức bảo mật

`isAuthorized` của Ignition kiểm tra các mức bảo mật của một người. HotLoop có điều tương tự ([Xác thực và người dùng](/vi/iot/authentication/)). Một người nắm các mức có tên, như đường dẫn `Authenticated/Roles/Maintenance`. Người nắm một mức cũng đáp ứng các mức phía trên nó trên đường dẫn.

Việc nhập đọc những gì chốt chặn của mỗi bộ xử lý yêu cầu. Một tag mà bộ xử lý chỉ ghi cho người được ủy quyền sẽ nhận các mức đó làm `writeLevels`. Máy chủ sau đó từ chối việc ghi vào nó từ bất kỳ ai không nắm mức nào. Điều đó đúng dù lần ghi đến từ màn hình hay máy khách nào. Một kỹ thuật viên bảo trì nhận đúng các lần ghi bảo trì. Người vận hành nhận các lần ghi không có chốt chặn nào đứng trước. Quản trị viên nắm mọi mức. Báo cáo liệt kê chúng là `levelled`. Gán cho một người các mức của họ trong Settings, Users, hoặc `securityLevels` qua API. Tên là những tên mà dự án đã dùng.

## Những gì việc nhập để lại

* Người dùng và vai trò của gateway: báo cáo đếm các mức đang dùng. Người được tạo trong HotLoop và Vord.
* Script của gateway (thư viện dự án): một bộ xử lý gọi một script sẽ được liệt kê.
* Cửa sổ Vision và tag máy khách.
* Pipeline báo động và hồ sơ thông báo: HotLoop có quản lý báo động và thông báo riêng, thiết lập trên các màn hình của chúng.
* Lịch sử thẻ: đưa nó sang bằng việc nhập lịch sử (HISTORIAN-IMPORT.md), từ bộ lưu lịch sử SQL của Ignition hoặc từ một bản xuất của nó.

## Giới hạn

Một bản sao lưu gateway tối đa 64 MB. Một màn hình chứa panel tối đa 4 MiB gồm cả hình ảnh bên trong. Một hình ảnh tối đa 2 MiB, được thu nhỏ cho vừa khi lớn hơn. Một panel có tối đa 6.000 phần tử, lồng sâu tối đa 12 cấp. Một bộ xử lý chạy tối đa 200.000 bước.

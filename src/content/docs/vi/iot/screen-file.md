---
title: "Tệp màn hình"
description: "Xuất một màn hình Glass ra tệp và nhập vào bản cài đặt khác, với mọi tag, thiết bị và script mà nó nêu được liệt kê và có ánh xạ cho các tên khác nhau."
---

Màn hình thuộc về khách hàng, và nó di chuyển dưới dạng một tệp. Xuất màn hình Glass từ một bản cài và nhập vào bản khác. Không gì về nó nằm trong mã của HotLoop: không phải bố cục, không phải tên tag, không phải văn bản. Cùng một tệp chạy trong HotLoop IoT, Edge và Gateway, vì chúng chạy một bộ màn hình Glass ([HotLoop Glass](/vi/iot/dashboards/)).

Relay không có UI và không có màn hình. Các màn hình Glass của Flow là một phần của các flow của nó, vốn có Import và Export riêng. Với HotLoop for CODESYS, màn hình là của Edge.

## Xuất từ màn hình Glass, nhập ở thanh công cụ

Trên màn hình Glass, **Export** (cạnh Edit) lưu `<id>.hotloop-screen.json`. **Import**, trong thanh cạnh New Glass screen, đọc một tệp. Nó cho bạn biết tệp cần gì và ở đây thiếu gì. Bạn ánh xạ từng tag, thiết bị, thực thể, script hay công thức còn thiếu tới một cái đang có. Sau đó nó kiểm tra lại và lưu.

Việc nhập cần `dashboards.write`, nên nó là của admin. Việc xuất cần `dashboards.read`, và màn hình Glass phải là cái được đưa ra cho bạn.

Qua API, dùng [`GET /api/dashboards/{id}/export`](/vi/iot/api/#get-apidashboardsidexport) và [`POST /api/dashboards/import`](/vi/iot/api/#post-apidashboardsimport). Đó là những gì màn hình gọi. Việc nhập không bao giờ lưu thứ mà việc dựng cùng màn hình Glass đó sẽ từ chối.

Các màn hình đi kèm HotLoop cũng có dưới dạng tệp màn hình: xem SCREEN-TEMPLATES.md.

## Tệp là JSON thuần, tối đa 4 MiB, với mọi thứ màn hình cần

Tệp là JSON UTF-8, tối đa 4 MiB.

```json
{
  "format": "hotloop-screen",
  "formatVersion": 1,
  "exported": { "product": "edge", "version": "4.22.1", "at": "2026-11-19T16:00:00Z" },
  "screen": {
    "id": "line-2",
    "name": "Line 2",
    "kind": "cards",
    "roles": ["operator", "admin"],
    "homeFor": ["operator"],
    "screens": ["line-2-panel"],
    "position": 1,
    "cards": [
      { "id": "temp", "type": "gauge", "title": "Zone 1", "w": 3, "h": 3, "config": { "tag": "press-01/Zone1_Temp" } }
    ]
  },
  "requires": {
    "tags": [ { "key": "press-01/Zone1_Temp", "dataType": "float", "unit": "C", "writable": false } ],
    "entities": [], "scripts": [], "recipes": [], "devices": [], "equipment": []
  }
}
```

**`format` và `formatVersion`.** `format` luôn là `hotloop-screen`, và `formatVersion` là một số nguyên từ 1. HotLoop đọc phiên bản của chính nó và cũ hơn. Nó từ chối phiên bản mới hơn và nói tệp là phiên bản nào và nó đọc phiên bản nào. Trường được thêm vào tệp là phiên bản mới, vì trình đọc từ chối trường nó không biết và trường bị bỏ lặng lẽ còn tệ hơn từ chối. Đây là phiên bản 1.

**`exported`.** Nó cho biết sản phẩm và phiên bản nào đã ghi tệp, và khi nào. Nó dành cho người đọc tệp. Không gì được quyết định từ nó. Các loại thẻ quyết định HotLoop có hiển thị được màn hình không, và loại thẻ không biết bị từ chối theo tên.

**`screen`.** Đó là màn hình Glass như API màn hình Glass giữ, không kèm sổ sách riêng của bản cài. Sổ sách đó là `version`, `updatedBy`, `createdAt` và `updatedAt`. `description` được bỏ khi trống.

Các thẻ theo thứ tự đọc. Mỗi thẻ có kích thước (`w` trên 12 cột, `h` theo hàng) và `config` của nó, đúng như [HotLoop Glass](/vi/iot/dashboards/#các-thẻ) mô tả từng loại.

Bố cục là một dòng các thẻ, không bao giờ là tọa độ pixel. Thẻ ký hiệu đặt các ký hiệu của nó theo pixel trên trang riêng, trong config của nó. Các đường ống của nó nằm trong config cạnh chúng. Một đường ống ghi cái gì nối điểm kết nối nào của ký hiệu nào, trong môi chất nào, và tag mà nó chảy theo. Đường đi không bao giờ nằm trong tệp. Trang tính lại nó ở bất cứ nơi nào màn hình mở, nên P&ID trở lại được vẽ như khi nó đi.

**Tài nguyên nằm bên trong.** Sơ đồ mặt bằng trên thẻ bản đồ và nền của thẻ ký hiệu là data URL PNG base64. Chúng nằm trong `config` của thẻ. Một tệp là cả màn hình, nên gửi nó là gửi cả hình. Giới hạn là của màn hình Glass: 700 KB mỗi hình và 2 MiB mỗi màn hình.

**Liên kết giữa các màn hình.** Thẻ `machine`, với `screen` của nó, và liên kết markdown dạng `[text](screen:dryer-5)` nêu tên một màn hình Glass khác theo id. Chúng không nằm trong `requires`, và việc nhập không kiểm tra chúng. Các màn hình của một nhà máy được nhập theo thứ tự bất kỳ. Nơi màn hình thiếu hoặc không được đưa cho người đó, ô và liên kết hiện dưới dạng văn bản thường. Tệp màn hình giữ id như đã viết. Hãy nhập các màn hình mà một ô mở với cùng id.

**`requires`.** Nó liệt kê màn hình cần gì từ bản cài nó đáp xuống, tính từ các thẻ:

* Mọi tag mà màn hình đọc. Mỗi cái đi kèm kiểu và đơn vị nó có nơi được xuất. Nó cũng cho biết nút hay setpoint có ghi vào nó không.
* Các id thực thể, script, công thức, thiết bị và thiết bị nhà máy mà các thẻ nêu tên.

Nó dành cho người và công cụ muốn xem trước khi nhập. Việc nhập tính lại từ các thẻ và không bao giờ tin khối này. Nơi kiểu của tag trong tệp khác với tag nó đáp xuống, đó là một cảnh báo.

**Bảng treo tường không được xuất.** Nó là các đồng hồ được ghim của một bản cài, không phải bố cục. Xuất nó là `400`, và tệp có `kind` là `wall` bị từ chối.

**Phân công.** `roles`, `homeFor`, `screens` và `position` nằm trong tệp, để màn hình trở lại như khi đi. Đó cũng là phần gắn chặt nhất với một bản cài. Tên bảng thuộc về một màn hình Glass trên bản cài, và một vai trò có một trang chủ. Việc nhập áp dụng chúng. Nó nói vậy (`assignment`) khi bản cài này đã giao tên màn hình đó hoặc trang chủ của vai trò đó cho màn hình Glass khác. **Skip the assignments** bỏ `screens` và `homeFor` và giữ `roles`.

## Việc nhập qua năm kiểm tra trước khi lưu bất cứ gì

Không gì được lưu cho đến khi mọi kiểm tra qua:

1. **Tệp.** Nó là JSON, với `format` đúng và phiên bản mà bản build này đọc. Nó không có trường mà bản build này không biết, và loại của nó là `cards`.
2. **Thay đổi của bạn với nó.** Bạn có thể cho nó id hoặc tên mới, bỏ qua các phân công, và đặt **bản đồ ánh xạ**. Bản đồ có các phần này:

* `tags` ánh xạ nguyên khóa sang nguyên khóa. Khóa cũ là tag như tệp nêu tên, hoặc như nó đọc được khi thiết bị đã chuyển.
* `devices` ánh xạ id sang id. Nó cũng chuyển phần thiết bị của mọi tag mà bản đồ `tags` không nêu. Vì vậy chuyển màn hình từ PLC này sang PLC khác chỉ là một mục.
* `entities`, `scripts`, `recipes` và `equipment` ánh xạ id từng cái một. Id là những con số chỉ có nghĩa nơi chúng được tạo.

Chữ chú giải của xu hướng di chuyển cùng tag của nó. Mục bản đồ mà không thẻ nào dùng là một cảnh báo. Ánh xạ không làm gì là cách một màn hình kết thúc với việc chỉ vào thứ cũ.

3. **Quy tắc riêng của màn hình Glass.** Chúng phủ id, tên, config của từng thẻ, kích thước và giới hạn byte. Chúng được kiểm tra ở dạng được lưu.
4. **Mọi thứ các thẻ nêu tên, tất cả.** Mỗi tag, thực thể, script, công thức, thiết bị và id thiết bị nhà máy còn thiếu đều được liệt kê, không chỉ cái đầu. Một lượt cho biết cần ánh xạ gì. Nút hoặc setpoint trên tag không ghi được là `writable`. Giá trị nút hoặc giới hạn setpoint ngoài khoảng của tag là `screen`. Vai trò không tồn tại cũng là `screen`.
5. **Id và các phân công.** Id đã bị chiếm là `exists`, trừ khi bạn yêu cầu **replace**. Replace lưu đè lên màn hình Glass đó ở phiên bản nó có bây giờ. Vì vậy lần lưu được thực hiện trong khi bạn đang xem là `409`, không phải ghi đè.

Lần chạy thử làm tất cả những điều này và không lưu gì. Việc nhập được ghi là sự kiện `config` trên màn hình Glass. Sự kiện nói ai đã nhập, từ sản phẩm và phiên bản nào, và bao nhiêu thẻ.

## Chuyển màn hình từ bản cài này sang bản cài khác trong bốn bước

1. Xuất trên bản cài đầu tiên.
2. Trên bản thứ hai, đảm bảo các thiết bị và tag mà màn hình đọc đã tồn tại. Chúng mang địa chỉ thuộc về nhà máy, nên tệp màn hình không mang chúng.
3. Nhập. Nếu tên tag khác, ánh xạ chúng trong hộp thoại, hoặc ánh xạ thiết bị nếu chỉ thiết bị khác.
4. Màn hình mở trên bản cài thứ hai đúng như trên bản đầu.

## Dự án Perspective đến dưới dạng panel

Cả một dự án Ignition Perspective đến dưới dạng panel, nhiều màn hình cùng lúc. Nó dùng [việc nhập riêng của nó](/vi/iot/perspective-import/) chứ không phải tệp màn hình. Panel xuất và nhập dưới dạng tệp màn hình như mọi thẻ khác.

## Một visualization CODESYS đến theo cách tương tự

Cùng việc nhập đó đọc một visualization CODESYS, bản xuất gốc của IDE, và tạo màn hình từ nó. Nó nói những gì đã bỏ: [Nhập màn hình CODESYS](/vi/iot/codesys-screen-import/).

## Phiên bản 1 bỏ thiết bị, tag, bảng treo tường và chữ ký

Phiên bản 1 bỏ các thiết bị và tag mà màn hình đọc. Địa chỉ của chúng là của nhà máy chứ không phải của màn hình. Nó cũng bỏ bảng treo tường, nhiều màn hình trong một tệp, và chữ ký trên tệp. Tệp là JSON thuần, nên hãy đọc nó trước khi nhập tệp bạn được gửi.

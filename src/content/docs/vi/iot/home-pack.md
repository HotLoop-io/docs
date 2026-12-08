---
title: "Gói nhà"
description: "Một lệnh gọi tạo màn hình Home và một màn hình cho mỗi phòng từ các thực thể và khu vực của bạn. Chạy lại và các chỉnh sửa của bạn vẫn còn."
---

Một ngôi nhà bắt đầu với các màn hình đã dựng sẵn. Một lệnh gọi đọc các thực thể bạn có và các phòng chúng ở. Nó dựng một màn hình Home và một màn hình cho mỗi phòng.

```
POST /api/home/dashboards?dry_run=true     what it would build, nothing changes
POST /api/home/dashboards                  build it
```

Nó cần `dashboards.write`, nên là việc của quản trị viên ([API HTTP](/vi/iot/api/)).

## Những gì bạn nhận được

**Home** (`home`) chứa thanh trạng thái và các báo động còn mở. Nó có một nút cho mỗi script có id bắt đầu bằng `scene_`, tối đa mười hai, theo tên. Các cảnh đến từ lần nhập Home Assistant ([Nhập bản sao lưu Home Assistant](/vi/iot/home-assistant-import/)). Chúng cũng đến từ một script bạn đặt tên như vậy. Nút là của chính script. Nó hỏi những gì script hỏi và đi qua cổng ghi như mọi lần chạy.

**Một màn hình cho mỗi phòng** (`home_kitchen`): phòng là một khu vực trên cây thiết bị. Một thực thể thuộc khu vực gần nhất ở cấp của nó hoặc cao hơn. Các thẻ của nó:

| Thẻ | Chứa |
|---|---|
| Đèn | đèn |
| Công tắc | công tắc, quạt, giá trị logic đầu vào, máy tạo ẩm |
| Cửa, khóa và mành | khóa, mành, van, cửa gara |
| Khí hậu | điều hòa và máy nước nóng |
| Cảm biến | cảm biến nhị phân và cảm biến |
| Điều khiển | nút, lựa chọn, số |
| Thêm | mọi thứ khác mà màn hình phòng có thể hiển thị |

Một thẻ chứa mười hai thực thể, và phòng có nhiều hơn sẽ có thêm một thẻ, "Đèn (13 đến 24)". Thực thể bị ẩn, bị tắt và mồ côi được bỏ ra ngoài. Script, quy tắc, cảnh, bản cập nhật và sự kiện cũng vậy, vì đó không phải những thứ trong một phòng.

**Home energy** (`home_energy`), khi ngôi nhà có đồng hồ năng lượng ([Năng lượng](/vi/iot/energy/#một-ngôi-nhà-điện-mặt-trời-một-pin-và-từng-thiết-bị)). Một thẻ cho mỗi thứ ngôi nhà có, và không có thẻ cho thứ nó không có:

| Thẻ | Nội dung |
|---|---|
| Từ lưới điện hôm nay | lượng các đồng hồ lưới đã dùng và chi phí |
| Mặt trời hôm nay | lượng các tấm pin đã tạo ra |
| Pin hôm nay | lượng nạp vào pin và lượng xả ra |
| Gas, nước và nhiệt hôm nay | các đồng hồ còn lại, kèm chi phí |
| Mỗi thiết bị hôm nay đã dùng gì | một dòng cho mỗi đồng hồ thiết bị |

Các cảm biến năng lượng không thuộc phòng nào nằm trên màn hình này, không phải ở Other.

**Cameras** (`home_cameras`), khi một camera được đặt để ghi hình ([Camera ONVIF](/vi/iot/onvif/#ghi-hình-vào-nút)). Nó chứa một hình ảnh của mỗi camera đang kết nối. Hình ảnh lấy từ route ảnh chụp của chính nút này và làm mới mỗi năm giây. Nó cũng chứa một thẻ Motion và một thẻ People với cảm biến của từng camera. Màn hình cho thấy ai đang được nhìn thấy lúc này và một quy tắc có thể chạy theo đó. Camera nằm trong một phòng cũng có cảm biến trên màn hình của phòng đó.

**Khác** (`home_other`): thực thể không thuộc khu vực nào. Đặt một thiết bị vào phòng rồi chạy lại gói.

## Cảnh

Một cảnh là diện mạo của ngôi nhà ở một thời điểm, được lưu để có thể đặt lại. Ví dụ: Chúc ngủ ngon, Xem phim, Tôi về nhà.

```
POST /api/scenes/capture
{"name":"Good night","entities":["light.hall","light.porch","lock.front","cover.bedroom_blinds"]}
```

Việc đó tạo script `scene_good_night`, đặt từng thứ trong số đó về đúng trạng thái hiện giờ. Đèn trở lại bật với độ sáng của chúng, hoặc tắt. Công tắc, quạt ở tốc độ của chúng và khóa cũng trở lại. Mái che và van trở lại mở, đóng hoặc ở một vị trí ([API HTTP](/vi/iot/api/)). Lần chạy tiếp theo của gói đặt nút của nó lên màn hình Home. Nói tên nó sẽ chạy nó. Nó là một script như mọi script khác. Mỗi lần ghi nó thực hiện đều đi qua cổng ghi dưới tên `script:scene_good_night`.

Một cảnh được lưu trọn vẹn hoặc không lưu. Một trạng thái không rõ, một lần đọc xấu, một cảm biến: việc chụp bị từ chối và nói rõ là cái nào. Nó không bao giờ tạo ra một cảnh chạy mà lặng lẽ thiếu thứ gì. Chụp lại cùng tên sẽ thay cảnh bằng trạng thái hiện tại của ngôi nhà. Script mang id đó do người viết tay thì không bao giờ bị thay.

## Chạy lại

Mỗi màn hình mà gói dựng có phần mô tả bắt đầu bằng "Home pack". Lần chạy thứ hai dựng lại chúng, nên một chiếc đèn mới sẽ xuất hiện. Nó giữ nguyên các vai trò, vai trò nhà, tên màn hình và vị trí mà ai đó đã đặt cho màn hình. Một màn hình Glass cùng id do ai đó tạo thủ công được giữ nguyên. Câu trả lời ghi `skip` cùng lý do.

Một phòng không còn gì bên trong sẽ không bị gỡ. Hãy xóa màn hình của nó ở trang màn hình Glass nếu bạn muốn bỏ nó.

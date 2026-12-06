---
title: "Gói nhà"
description: "Một lệnh gọi tạo màn hình Home và một màn hình cho mỗi phòng từ các thực thể và khu vực của bạn. Chạy lại và các chỉnh sửa của bạn vẫn còn."
sidebar:
  badge:
    text: Next release
    variant: caution
---

:::caution[Có trong bản phát hành tiếp theo]
HotLoop core 4.25.7 là bản phát hành mới nhất và chưa có những gì trang này mô tả. Một bản cài 4.25.7 sẽ không khớp với trang này.
:::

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

**Khác** (`home_other`): thực thể không thuộc khu vực nào. Đặt một thiết bị vào phòng rồi chạy lại gói.

## Chạy lại

Mỗi màn hình mà gói dựng có phần mô tả bắt đầu bằng "Home pack". Lần chạy thứ hai dựng lại chúng, nên một chiếc đèn mới sẽ xuất hiện. Nó giữ nguyên các vai trò, vai trò nhà, tên màn hình và vị trí mà ai đó đã đặt cho màn hình. Một màn hình Glass cùng id do ai đó tạo thủ công được giữ nguyên. Câu trả lời ghi `skip` cùng lý do.

Một phòng không còn gì bên trong sẽ không bị gỡ. Hãy xóa màn hình của nó ở trang màn hình Glass nếu bạn muốn bỏ nó.

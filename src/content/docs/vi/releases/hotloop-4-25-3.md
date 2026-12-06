---
title: "Ghi chú phát hành: HotLoop core 4.25.3"
description: "HotLoop core 4.25.3 có gì mới, điều gì thay đổi khi nâng cấp và nên đọc gì trước khi đụng vào một nhà máy đang chạy."
sidebar:
  label: "4.25.3"
---

Màn hình Entities mở nhanh trong một nhà máy mười một nghìn điểm, và bản phát hành này mang theo mọi thứ mà 4.25.2 đã thay đổi: một nhà máy có chín mươi màn hình Glass tìm được bất kỳ màn hình nào chỉ với hai thao tác, các nút trên mọi thanh luôn đầy đủ ở mọi ngôn ngữ, báo động đọc được trên điện thoại, phần đầu trang chào người đã đăng nhập, và cổng switch mà HotLoop đã tắt thì vẫn tắt.

## Có gì thay đổi

- **Màn hình Entities mở nhanh trong nhà máy lớn.** Trước đây mỗi ô phải duyệt mọi thực thể trong nhà máy để tìm các báo động đang theo dõi nó. Giờ các báo động chỉ được tìm một lần, nên màn hình mở trong khoảng hai phần ba thời gian trước đây ở nhà máy mười một nghìn điểm.
- **Thanh màn hình Glass chứa được bao nhiêu màn hình cũng được.** Các màn hình nằm trên một hàng cuộn được, màn hình đang mở luôn trong tầm nhìn, và **All screens** mở ra ô tìm kiếm tìm màn hình ngay khi bạn gõ. Import và New Glass screen nằm trên một dòng ở mọi độ rộng và ở cả mười bốn ngôn ngữ, và trên điện thoại hàng này nhường chỗ cho ô tìm kiếm. Thanh của The Board hoạt động tương tự.
- **Thanh trên cùng không bao giờ che phần bên dưới.** Ở nơi thanh trên cùng xuống dòng để chứa các từ dài, trang bên dưới bám theo chiều cao thực của nó, nên mọi nút bên dưới vẫn trong tầm với trên cả máy tính bảng lẫn máy tính để bàn.
- **Báo động đọc được trên điện thoại.** Trên màn hình hẹp, biểu ngữ báo động đặt báo động trên một hàng riêng, còn số đếm và Acknowledge nằm bên dưới, nên nội dung báo động luôn hiện ra.
- **Màn hình đã nhập biết ai đã đăng nhập.** Một màn hình Perspective hiển thị người đã đăng nhập, hoặc kiểm tra vai trò của họ, sẽ đọc người đã đăng nhập vào HotLoop.
- **Worker ngoại tuyến luôn nhẹ.** Nó giữ một câu trả lời đã thăm dò mỗi ba mươi giây một lần thay vì ở mỗi lần thăm dò, nên một màn hình Glass mở suốt ngày chỉ tốn một phần nhỏ của một nhân trên thiết bị hiển thị nó.
- **Thao tác ghi vào cổng UniFi được xác nhận.** Khi HotLoop tắt hoặc bật một cổng switch, nó đọc lại giá trị mà console đã chốt và gửi lại thay đổi cho đến khi giữ được, hoặc báo rằng nó không giữ được.

## Nâng cấp từ 4.25.1

Chỉ cần một `helm upgrade`. Không có migration, không có secret mới, không có giá trị mặc định nào thay đổi.

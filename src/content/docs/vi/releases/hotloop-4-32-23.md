---
title: "Ghi chú phát hành: HotLoop core 4.32.23"
description: "HotLoop core 4.32.23 có gì mới, điều gì thay đổi khi nâng cấp và nên đọc gì trước khi đụng vào một nhà máy đang chạy."
sidebar:
  label: "4.32.23"
---

Một máy đang nghỉ không còn làm màn hình Glass của bạn đầy thẻ trống, và mọi relay bạn trỏ về Gateway đều xuất hiện mà không cần thiết lập gì. Màn hình vừa khít. Thẻ Glass cao đúng bằng nội dung và xếp sát nhau, nên một thẻ thấp không bao giờ để lại khoảng trống cạnh một thẻ cao. Chỗ trống tự gập lại. Một nhóm trống hoặc lưới bit tắt hết trở thành một dòng mở ra bằng một cú nhấp, nên bạn đọc trang chứ không phải đọc những chỗ trống. Quản lý đội thiết bị đã bật. Quản lý đội thiết bị được bật trong Gateway và lắng nghe trên broker mà Gateway vốn đã chạy, nên mọi relay bạn trỏ về đó đều xuất hiện mà không cần thiết lập gì. Nhập Perspective hiển thị giá trị trực tiếp. Việc nhập đọc các liên kết Tag và tag trong ngoặc nhọn trong biểu thức, nên màn hình từ bản sao lưu gateway hiển thị giá trị trực tiếp. Số Modbus khớp với bản vẽ của bạn. Khi bật địa chỉ tính từ một, 40021 đọc thanh ghi 20, nên các số trong bản vẽ của bạn dùng được đúng như đã viết.

Chạy một lệnh `helm upgrade` đơn giản, và mọi thiết lập cùng mọi giá trị đọc đều được giữ nguyên.

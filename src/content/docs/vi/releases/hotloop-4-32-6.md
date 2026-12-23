---
title: "Ghi chú phát hành: HotLoop core 4.32.6"
description: "HotLoop core 4.32.6 có gì mới, điều gì thay đổi khi nâng cấp và nên đọc gì trước khi đụng vào một nhà máy đang chạy."
sidebar:
  label: "4.32.6"
---

HotLoop đọc một trạm biến áp. Trình điều khiển IEC 61850 mới đưa rơ le và máy cắt của một trạm biến áp vào HotLoop qua MMS, và một IED phần mềm đi kèm để bạn thử mà không cần trạm biến áp. HotLoop TV giờ chạy trên Roku cũng như Android TV, vẽ theo kiểu gốc từ cùng một lần ghép nối, cùng danh sách phát và cùng nguồn trực tiếp. Settings có thẻ Wall TVs, nơi quản trị viên nhập mã mà TV hiển thị, đặt tên, chọn các màn hình Glass của nó, và xem, đổi tên, hủy ghép nối mọi TV đã ghép.

Các sự kiện của bảng điều khiển giờ luôn tới sổ nhật ký, theo đúng thứ tự, ghi dưới switch mà một máy khách đã tham gia, kể cả khi cơ sở dữ liệu đang bận. Đóng một ngăn kéo hay một lời nhắc không còn làm trang xê dịch. Nâng cấp bằng một lệnh `helm upgrade` bình thường. Không di chuyển dữ liệu và không bí mật mới.

4.32.5 đã được gắn tag nhưng chưa bao giờ được dựng, nên bản phát hành này mang mọi thứ nó định mang.

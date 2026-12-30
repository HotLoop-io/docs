---
title: "Ghi chú phát hành: HotLoop core 4.34.0"
description: "HotLoop core 4.34.0 có gì mới, điều gì thay đổi khi nâng cấp và nên đọc gì trước khi đụng vào một nhà máy đang chạy."
sidebar:
  label: "4.34.0"
---

Glass tự vẽ bàn phím trên màn hình, bàn phím số và bàn phím PIN khi bạn chạm, bằng cả 14 ngôn ngữ, nên bảng chạy Firefox ở chế độ kiosk không cần bàn phím riêng. Phần Cài đặt có thẻ Bàn phím với Tự động, Luôn luôn hoặc Tắt cho màn hình trước mặt bạn, và địa chỉ của bảng như `/?screen=press&keys=off` đặt riêng cho bảng đó. Bàn phím vẫn hiện trong lúc nhấn chậm, nên cú nhấp rơi đúng chỗ bạn nhắm. Trình điều khiển S7 phục vụ tag mới trên kết nối đang chạy, ghi theo khối, ghi từng bit chỉ đổi đúng bit đó và byte thô, trong khi mọi lần đọc và ghi của Gateway vẫn chạy cùng đoạn mã như trước. Flow gửi các lệnh ghi qua cùng cổng ghi và nhật ký kiểm toán như Gateway, vì cổng đó nay nằm trong driverkit. Ứng dụng điện thoại ngang bằng ứng dụng web. Nay có màn hình Vision, ô máy, lưới bit, TV treo tường, broker MQTT, đích historian, chứng chỉ OPC UA, leo thang cảnh báo, blueprint, giao thức, địa điểm, sự kiện và người dùng. Một cảnh báo phát sinh trên các tag của camera nay mang kèm ảnh chụp của camera đó.

Chạy một lệnh `helm upgrade` đơn giản, và mọi cài đặt cùng mọi số đọc đều được giữ nguyên. Không có di chuyển dữ liệu mới.

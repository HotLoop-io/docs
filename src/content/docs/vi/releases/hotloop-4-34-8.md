---
title: "Ghi chú phát hành: HotLoop core 4.34.8"
description: "HotLoop core 4.34.8 có gì mới, điều gì thay đổi khi nâng cấp và nên đọc gì trước khi đụng vào một nhà máy đang chạy."
sidebar:
  label: "4.34.8"
---

Đường hầm Flux chạy bên cạnh HotLoop giữ chứng chỉ hậu lượng tử qua mọi lần khởi động lại. Giờ nó chạy từ một volume nhỏ riêng. Chứng chỉ ML-DSA được cấp cho nó ở lại cùng nó khi pod được tạo lại. Nhờ vậy mọi liên kết đều ký bằng khóa hậu lượng tử.

Đích historian có cơ sở dữ liệu nhận kết nối mà im lặng giữ tối đa ba lần thử chờ. Nó ở trạng thái Down và nói lý do. Trước đây một hộp nhà máy thêm một lần gần như mỗi phút suốt thời gian sự cố.

Danh sách báo động đọc bằng ngôn ngữ đơn giản. Bạn thấy "đang báo động, chưa xác nhận" và "đã xóa, chưa xác nhận", không phải từ của máy chủ.

HotLoop thêm trình điều khiển máy in Bambu Lab qua MQTT cục bộ của chính máy in. Nó kiểm tra máy in với CA của Bambu. Mọi trạng thái, nhiệt độ, công việc và khe AMS là tag. Năm tag điều khiển chỉ bật khi cần. Công việc, sợi nhựa và thông báo của máy in hiện dạng văn bản trên mọi thẻ Glass. Một khe AMS nói bằng lời bên trong có gì.

Chạy một lệnh `helm upgrade` đơn giản, và mọi cài đặt cùng mọi số đọc đều được giữ nguyên. Không có di chuyển dữ liệu mới.

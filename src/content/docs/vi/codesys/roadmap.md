---
title: "Lộ trình của HotLoop for CODESYS"
description: "Những gì HotLoop for CODESYS cung cấp hôm nay, từ chart và provisioner đến các lần chạy trên phần cứng thật, và việc tiếp theo."
sidebar:
  label: "Lộ trình"
editUrl: false
---

Những gì HotLoop for CODESYS cung cấp hôm nay và việc tiếp theo. [Hiện trạng](/vi/codesys/where-it-stands/) có bằng chứng.

## Có sẵn hôm nay

- Một chart bao quanh HotLoop Edge với mặc định cho runtime trên một nút: SQLite, một replica, các dung sai giữ cả hai pod khi mất mặt phẳng điều khiển.
- Một provisioner áp hồ sơ và giữ cho nó đúng, với một bản sửa đổi bảo vệ những gì một người đã thay đổi.
- Một hồ sơ mang danh sách thiết bị thuộc bất kỳ giao thức nào HotLoop nói được, để một listener quay lại đã được cấu hình mà không cần PLC.
- Thiết bị, tag, cảnh báo và màn hình được tạo không cần thao tác tay, với runtime CODESYS Control for Linux SL 4.22.0.0 trong một container.
- Phục hồi sau khi runtime khởi động lại không cần can thiệp, khoảng 88 giây.
- Một lần đăng nhập có chữ ký từ bảng điều khiển EmberCORE, cùng các trường hợp bị từ chối.
- HotLoop 4.22.0, bản phát hành mà chart bao bọc.
- Chart được xuất bản tại `https://hotloop.io/hotloop-codesys/`, mới nhất là 0.3.8.
- Ảnh provisioner công khai, nên kéo về được mà không cần đăng nhập, 0.3.3.
- Ảnh provisioner đa kiến trúc, amd64 và arm64, từ 0.3.3 và chart 0.3.8.
- Hai listener OPC UA PubSub trên một cổng UDP, với HotLoop 4.22.0 và chart 0.3.7.
- [Ghi chú phát hành](/vi/releases/codesys-0-3-10/) cho mọi chart, từ 0.3.0 đến 0.3.10.
- Đã chạy trên phần cứng không có hệ điều hành (2026-11-17), gồm một lần cài từ trang App Store thật như nhân viên vẫn làm, k3s v1.35.7, một nút thật sự mất liên kết với mặt phẳng điều khiển mà các pod vẫn được giữ, một lần tải xuống từ IDE CODESYS trong khi runtime vẫn chạy, một runtime trên mạng riêng của máy chủ bên cạnh pod HotLoop trên một nút, và một runtime bật quản lý người dùng với endpoint OPC UA được bảo vệ bằng chứng chỉ.

## Tiếp theo

- **Nhiều hơn một màn hình trong một profile.** Một profile sẽ mang nhiều màn hình, mỗi màn hình được tạo mà không cần bước thủ công.

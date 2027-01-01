---
title: "Đọc, ghi và chuyển tệp trong một thư mục"
description: "Đọc, ghi, liệt kê và chuyển tệp, tạo CSV hoặc Excel và đọc PDF, tất cả trong một thư mục bạn chọn và bật sẵn theo mặc định."
---

Để một quy trình xử lý tệp trong một thư mục do bạn chọn. Các bước về tệp làm việc trong `HOTLOOP_CASCADE_FILES_DIR` và không ra khỏi đó, nên không có gì bên ngoài thư mục bị đụng tới. Chúng đọc, ghi, liệt kê, chuyển và xóa tệp, tạo tệp CSV hoặc Excel, và đọc Excel hoặc văn bản của một PDF. Một trigger chạy khi có tệp xuất hiện. Các bước này được bật sẵn: khi không nêu tên nào, chúng làm việc trong `files/` bên trong thư mục dữ liệu. Chart cấp cho chúng một volume riêng gắn tại `/files`. Đặt biến thành `off` để tắt chúng.

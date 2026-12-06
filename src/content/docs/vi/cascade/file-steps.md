---
title: "Các bước xử lý tệp"
description: "Các bước đọc, ghi, liệt kê và di chuyển tệp, tạo CSV hoặc Excel, đọc PDF, tất cả giới hạn trong một thư mục và tắt cho đến khi bạn đặt."
---

:::note[Bao gồm cả những gì sắp có]
Trang này cũng nói về một vài điểm mới hơn HotLoop Cascade 1.6.3, bản phát hành mới nhất. Một phần có thể chưa có trong bản bạn đã cài. [Ghi chú phát hành](/vi/releases/) cho biết có gì thay đổi.
:::

Các bước tệp (đọc, ghi, liệt kê, di chuyển, xóa, tạo tệp CSV hoặc Excel, đọc Excel hoặc văn bản của PDF, và trigger cho một tệp vừa xuất hiện) làm việc trong một thư mục duy nhất, `HOTLOOP_CASCADE_FILES_DIR`, và không với tới được gì bên ngoài. Chúng được bật: nếu không chỉ định thư mục nào, chúng làm việc trong `files/` bên trong thư mục dữ liệu, và chart cấp cho chúng một volume riêng gắn tại `/files`. Đặt biến này là `off` để tắt chúng.

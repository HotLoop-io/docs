---
title: "Mọi lệnh ghi Modbus đều để lại bản ghi"
description: "Mọi lệnh ghi Modbus của một flow đi qua cổng ghi: công tắc chính, cờ cho phép ghi, kiểm tra phạm vi và một dòng kiểm toán trước khi giá trị được gửi."
---

:::note[Bao gồm những gì sắp tới]
Trang này cũng đề cập một vài điều mới hơn HotLoop Flow 2.23.2, bản phát hành mới nhất. Một số phần có thể chưa có trong bản bạn đã cài. [Ghi chú phát hành](/vi/releases/) cho biết điều gì đã thay đổi.
:::

Mọi lần ghi Modbus và Siemens S7 mà một luồng thực hiện đều đi qua cổng ghi mà HotLoop Gateway dùng. Không giá trị nào tới thiết bị của bạn mà không có bản ghi. Cổng kiểm tra công tắc chính, rồi cờ cho phép ghi và phạm vi của mục tiêu. Nó ghi một dòng kiểm toán trước khi giá trị được gửi, hoàn tất sau đó và ghi nhận một lần từ chối là từ chối. Một yêu cầu ghi là một dòng kiểm toán, dù mang bao nhiêu thanh ghi. Dòng đó nêu tên thiết bị: unit với Modbus, rack và slot với S7. Nó nêu mục tiêu, như `holding:100:float32` hoặc `DB2.DBW50`, và giá trị hoặc danh sách. Nó cũng nêu luồng và nút đã yêu cầu.

Một đích được kích hoạt lần đầu một flow ghi vào nó, nên mọi flow từng ghi trước đó vẫn tiếp tục ghi. Cơ sở dữ liệu trạng thái giữ hai bảng: `write_tag`, lưu công tắc và giới hạn của từng đích, và `write_audit`. Trong `write_tag`, đặt `writable` về 0 để tắt một đích. Đặt `has_range`, `min_value` và `max_value` để từ chối một số nằm ngoài giới hạn. Công tắc chính là `writes.enabled`, bật theo mặc định. Write through HotLoop trên một nút ghi vẫn gửi giá trị qua cổng riêng của HotLoop.

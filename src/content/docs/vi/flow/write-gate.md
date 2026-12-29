---
title: "Mọi lệnh ghi Modbus đều để lại bản ghi"
description: "Mọi lệnh ghi Modbus của một flow đi qua cổng ghi: công tắc chính, cờ cho phép ghi, kiểm tra phạm vi và một dòng kiểm toán trước khi giá trị được gửi."
---

Mọi lệnh ghi Modbus của một flow đi qua cổng ghi mà HotLoop Gateway dùng. Không giá trị nào đến được thiết bị của bạn mà thiếu bản ghi. Cổng kiểm tra công tắc chính, rồi đến cờ cho phép ghi và phạm vi của đích. Cổng viết một dòng kiểm toán trước khi giá trị được gửi, hoàn tất nó sau đó và ghi nhận một lần từ chối là từ chối. Một yêu cầu ghi là một dòng kiểm toán, dù nó mang bao nhiêu thanh ghi. Dòng ghi tên thiết bị và unit, đích (như `holding:100:float32`) và giá trị hoặc danh sách. Dòng cũng ghi tên flow và nút đã yêu cầu.

Một đích được kích hoạt lần đầu một flow ghi vào nó, nên mọi flow từng ghi trước đó vẫn tiếp tục ghi. Cơ sở dữ liệu trạng thái giữ hai bảng: `write_tag`, lưu công tắc và giới hạn của từng đích, và `write_audit`. Trong `write_tag`, đặt `writable` về 0 để tắt một đích. Đặt `has_range`, `min_value` và `max_value` để từ chối một số nằm ngoài giới hạn. Công tắc chính là `writes.enabled`, bật theo mặc định. Write through HotLoop trên một nút ghi vẫn gửi giá trị qua cổng riêng của HotLoop.

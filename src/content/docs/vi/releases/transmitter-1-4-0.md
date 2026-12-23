---
title: "Ghi chú phát hành: HotLoop Transmitter 1.4.0"
description: "Xem mỗi tác vụ của mỗi runtime CODESYS chạy mất bao lâu, từ một khối trong chương trình. Hiện tại, trung bình, dài nhất và jitter, hiển thị trong EmberCORE."
---

## Có gì mới

- FB_HLTX_TaskInfo đọc thống kê của chính tác vụ vào các biến thông thường, những con số mà bộ giám sát tác vụ CODESYS hiển thị.

- Đặt tên thể hiện là `HLTX_Task<name>` và HotLoop for CODESYS giữ nó mà không đổi hồ sơ.

- EmberCORE liệt kê từng tác vụ trong thời gian quét của runtime: chu kỳ hiện tại, trung bình và dài nhất, cùng jitter.

- Dự án trên 1.3.0 hoạt động như trước. Khối chỉ có khi bạn khai báo.

Giờ bạn thấy mỗi tác vụ của mỗi runtime CODESYS chạy mất bao lâu mà không cần phiên trace. Một khối đưa thống kê tác vụ của chính runtime vào các biến thông thường, và HotLoop cùng EmberCORE đọc chúng. Dự án trên 1.3.0 gửi cùng các byte như trước.

Cài `.library` mới, hoặc mở `.package` bằng CODESYS Installer. Đổi phiên bản thư viện trong Library Manager của dự án thành 1.4.0.0 rồi biên dịch. HotLoop Alarms 1.0.0.0 đi kèm, không đổi.

Tải `.library`, `.compiled-library` hoặc `.package` của Transmitter. Thêm `.library` hoặc `.compiled-library` của HotLoop Alarms. Cả hai đều ở [hotloop.io/hotloop-transmitter/1.4.0/](https://hotloop.io/hotloop-transmitter/1.4.0/HotLoopTransmitter-1.4.0.library). Kiểm tra các tệp bằng `SHA256SUMS` trong cùng thư mục. [Trang cài đặt](https://hotloop.io/docs/transmitter/install/) có phần còn lại.

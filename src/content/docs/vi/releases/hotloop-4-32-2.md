---
title: "Ghi chú phát hành: HotLoop core 4.32.2"
description: "HotLoop core 4.32.2 có gì mới, điều gì thay đổi khi nâng cấp và nên đọc gì trước khi đụng vào một nhà máy đang chạy."
sidebar:
  label: "4.32.2"
---

Mọi màn hình Glass đều có bàn phím. Đây là bản phát hành đầu tiên có nó; các số phiên bản 4.32.0 và 4.32.1 chưa bao giờ được phát hành.

- **Nhảy tới đâu cũng được.** Ctrl+K mở bảng chọn màn hình, / nhảy tới ô tìm kiếm của màn hình bạn đang xem, và ? liệt kê mọi phím bằng ngôn ngữ của bạn.
- **Escape thả ra.** Nó đóng hộp thoại, ngăn kéo hoặc bộ chọn trên cùng và trả tiêu điểm về chỗ bạn vừa đứng.
- **Dựng bằng phím.** Đặt tiêu điểm vào một thẻ rồi di chuyển, nhân bản, xóa, sao chép, dán, hoàn tác, làm lại và lưu mà không cần chuột.
- **Liên kết không gian tên lấp đầy cây.** Một liên kết viết từ chủ đề của broker có nút edge ở đầu giờ đặt thẻ vào cả publisher lẫn historian.
- **Ignition rebirth.** Một Gateway là máy chủ Sparkplug sẽ yêu cầu các nút của nó rebirth khi kết nối, và `docs/EDGE-VS-IGNITION-EDGE.md` đặt Edge cạnh Ignition Edge từng tính năng một.
- **Một ứng dụng HotLoop cho Android.** Glass, báo động được đẩy tới và xác nhận được, xu hướng, Flow và Cascade trong một ứng dụng gốc cho điện thoại và máy tính bảng.
- **HotLoop TV trên Samsung và LG.** Được đóng gói cho Tizen và webOS với logo HotLoop trên mọi màn hình.
- **Standby khởi động từ bản sao lưu mới nhất.** Một lần bàn giao theo kế hoạch yêu cầu sao lưu trước rồi khởi động standby từ bản đó, giữ nguyên dữ liệu cũ, và một pod khởi động lại không bao giờ khôi phục đè lên những gì nó đang giữ.
- **Dán một tệp.** Ctrl+V đưa một tệp vào ô nhập tệp đang hiển thị.
- **Nâng cấp từ 4.31.3.** Một lệnh `helm upgrade` bình thường trên chart bạn đã cài. Không di chuyển dữ liệu và không bí mật mới.

Ghi chú đầy đủ nằm trong README.

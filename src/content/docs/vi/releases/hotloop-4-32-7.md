---
title: "Ghi chú phát hành: HotLoop core 4.32.7"
description: "HotLoop core 4.32.7 có gì mới, điều gì thay đổi khi nâng cấp và nên đọc gì trước khi đụng vào một nhà máy đang chạy."
sidebar:
  label: "4.32.7"
---

Một địa điểm mất đường lên vẫn giữ mọi giá trị đọc, và giờ lịch sử của Gateway cũng giữ chúng. Khi một Edge kết nối lại và gửi những gì nó đã lưu, Gateway ghi từng giá trị vào đúng thời điểm nó được đo, nên xu hướng qua một lần mất kết nối là một đường liền mạch. Giá trị trực tiếp vẫn là điều địa điểm đang đọc lúc này.

Một trạm từ xa chạy HotLoop Edge từ systemd ngay trên hộp, nên nó vẫn đọc và ghi nhật ký mà không cần đường lên nào cả. Đơn vị trạm mới mở các cổng nối tiếp và USB của hộp và bật ghi, và trình cài đặt của nó thiết lập các bí mật từ ảnh đã có sẵn trên đĩa. Các tệp thẻ dựng sẵn đưa vào bộ sạc năng lượng mặt trời Victron và shunt pin qua VE.Direct, đã quy đổi sẵn sang vôn và ampe. Mười sáu báo động và bốn báo cáo định kỳ cũng nạp từ tệp, nên bạn chỉ cần chỉnh các ngưỡng báo động trên màn hình Alarms cho khớp với dàn pin của bạn.

Nâng cấp bằng một lệnh `helm upgrade` bình thường. Không di chuyển dữ liệu và không bí mật mới.

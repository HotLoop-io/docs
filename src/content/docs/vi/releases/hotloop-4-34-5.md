---
title: "Ghi chú phát hành: HotLoop core 4.34.5"
description: "HotLoop core 4.34.5 có gì mới, điều gì thay đổi khi nâng cấp và nên đọc gì trước khi đụng vào một nhà máy đang chạy."
sidebar:
  label: "4.34.5"
---

Sau khi mất điện, màn hình nhà máy của bạn hiện "HotLoop đang khởi động" và cho biết nó đang chờ gì. Trước đây, một lỗi trình duyệt nằm đó hàng phút. Trang trở thành màn hình thật ngay khi HotLoop phản hồi, và sau hai phút nó nêu tên bước chậm. Nó nói đủ 14 ngôn ngữ của giao diện.

Nhật ký của bạn vẫn nhẹ trên một thiết bị lớn. Luồng trực tiếp chỉ đọc những dòng được ghi kể từ lần xem trước. Mỗi tháng của nhật ký có một chỉ mục theo thời gian. Luồng chờ khi một lần xem kéo dài. Với một tháng có 39 triệu dòng, lần xem giảm từ 4 giây xuống 12 mili giây. Một thiết bị cứ vài giây lại rớt mạng không còn ghi một dòng cho mỗi lần chuyển giữa không xác định và không khả dụng, nên nhật ký của bạn giữ lại những gì đã xảy ra ở nhà máy.

Ba tệp màn hình có sẵn để nhập: một dây chuyền vận hành, một máy bảo trì và mức dùng theo container. Nhà máy bắt đầu từ một bố cục đã chạy được rồi chỉnh lại.

Một cơ sở dữ liệu historian nhận kết nối rồi ngừng phản hồi giờ hiện Down sau thời gian chờ ghi. Đích cho biết lý do và thử lại bằng kết nối mới, trong khi trước đây nó nằm im ở Starting không một lời. Các số đọc chờ trong hàng đợi và đi ngay khi cơ sở dữ liệu phản hồi.

Chạy một lệnh `helm upgrade` đơn giản, và mọi cài đặt cùng mọi số đọc đều được giữ nguyên. Không có di chuyển dữ liệu mới.

---
title: "Ghi chú phát hành: HotLoop core 4.32.14"
description: "HotLoop core 4.32.14 có gì mới, điều gì thay đổi khi nâng cấp và nên đọc gì trước khi đụng vào một nhà máy đang chạy."
sidebar:
  label: "4.32.14"
---

Đây là bản phát hành đầu tiên có các thay đổi từ 4.32.11 đến 4.32.13: những số phiên bản đó chưa từng được công bố. Một Edge vẫn giữ máy chạy khi đường lên của nó trục trặc. Khi broker ngừng, không với tới được, từ chối cổng hoặc nuốt mất kết nối, Edge khởi động trong vài giây thay vì nửa phút, phục vụ màn hình, cảnh báo và máy chủ OPC UA của nó, và giữ mọi giá trị đọc cho đến khi đường lên nhận chúng. Khi một broker trả lời và từ chối Edge, Settings hiển thị "uplink refused" kèm lý do, và Edge vẫn tiếp tục chạy.

Nâng cấp chạy đến nơi đến chốn. Nâng cấp Gateway từ 4.18.10, 4.18.11 hoặc 4.22.1 không còn chờ một volume snapshot mà các bản đó chưa từng có. Mọi lần ghi OPC UA đều nằm trong nhật ký kiểm tra ghi, kể cả những lần mà người xem hoặc thẻ chỉ đọc từ chối. Màn hình Sites phản hồi trong sáu giây ngay cả khi đường truyền của nhà máy đã chết, và một relay không với tới được hiển thị là reachable false trong danh sách đội thiết bị.

Bảng điều khiển kiosk đăng xuất một người không còn xóa mã PIN của người kế tiếp. Việc ghép đôi Matter thử lại khi bộ điều khiển báo một lần thử thất bại.

Nâng cấp bằng một lệnh `helm upgrade` bình thường. Không di chuyển dữ liệu và không bí mật mới.

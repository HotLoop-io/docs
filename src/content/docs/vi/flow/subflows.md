---
title: "Luồng con: dựng một nút một lần, dùng lại mãi"
description: "Gói một nhóm nút thành một nút dùng lại được với thuộc tính riêng, và xem luồng con chia sẻ gì với luồng bao quanh nó."
---

Gói một nhóm nút một lần và dùng lại ở mọi nơi, mỗi bản được thiết lập riêng. Mỗi bản có bản sao riêng của các nút trong mẫu, ngữ cảnh luồng riêng và các thuộc tính đã phân giải riêng. Cùng một mẫu hiển thị `4.2 bar` ở một bản và `4.2 kPa` ở bản kế tiếp. Điều này được kiểm chứng từ đầu đến cuối qua một lần triển khai thật, chứ không chỉ khẳng định trong một bài kiểm thử đơn vị.

Việc mở rộng tạo ra một **đồ thị riêng** thay vì viết lại các luồng đã phân tích. Riêng quyết định thiết kế đó giữ nguyên tệp luồng, nên vòng đọc ghi giống hệt từng byte vẫn đúng. Đồ thị được mở rộng là một đồ thị bình thường. Bộ lập lịch, định tuyến Catch, số liệu và sự kiện trạng thái đều hoạt động trong một luồng con mà không có trường hợp đặc biệt.

Lồng nhau vẫn hoạt động. Một lỗi không ai bắt trong một luồng con sẽ đi ra đến nút Catch của tab gọi nó. Không lỗi nào biến mất. Một nút cấu hình khai báo trong mẫu được **dùng chung** bởi mọi bản thay vì bị sao chép. Một broker MQTT trong luồng con nghĩa là tác giả muốn một kết nối. Sao chép nó sẽ mở một kết nối cho mỗi bản, tới thứ gần như chắc chắn đang đếm chúng.

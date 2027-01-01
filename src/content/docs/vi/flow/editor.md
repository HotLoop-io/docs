---
title: "Trình soạn thảo của HotLoop Flow"
description: "Trình soạn thảo Flow ở giao diện sáng và tối: canvas, bước xem xét trước khi triển khai, một thông điệp được truy vết và đăng nhập."
---

Xem toàn bộ dây chuyền của bạn trên một màn hình. Trình chỉnh sửa theo hệ thống của bạn, sáng hoặc tối, và mỗi hình bên dưới được hiện ở cả hai, hình sáng trước. Mỗi hình đến từ `web/shots/screenshots.sh`, chạy tệp nhị phân thật và một trình duyệt thật. Các hình được chụp lại khi trình chỉnh sửa thay đổi, nên chúng khớp với thứ bạn đang chạy. Nhà máy trên canvas là một dây chuyền lò nướng với hai lần triển khai phía sau.

## Đấu dây, chạy, theo dõi

![Trình soạn thảo trên một dây chuyền lò: canvas, lịch sử triển khai và các bảng gỡ lỗi và runtime](/synced/flow/docs/screenshots/editor.png)
![Cũng vậy, ở giao diện tối](/synced/flow/docs/screenshots/editor-dark.png)

Canvas là thứ đang chạy. Bảng gỡ lỗi bên dưới in ra những gì các nút gỡ lỗi của bạn thấy. Bảng Runtime bên cạnh đếm những gì vào và ra khỏi mỗi nút và hiện một thanh cho độ đầy của từng hàng đợi. Khi một dây chuyền hoạt động bất thường, bạn đọc nó ngay trên màn hình thay vì lục tìm trong nhật ký.

## Xem xét trước khi nó đến dây chuyền

![Bảng xem xét liệt kê một nút đã đổi, có ô ghi chú, bên cạnh canvas với nút đó được khoanh viền](/synced/flow/docs/screenshots/review.png)
![Cũng vậy, ở giao diện tối](/synced/flow/docs/screenshots/review-dark.png)

Deploy mở một bản xem xét thay vì triển khai. Nó vẽ thay đổi lên canvas, viết ra bằng lời và xin bạn một ghi chú. Ghi chú nằm trong lịch sử bên cạnh tên bạn, nên người nhận cuộc gọi lúc 2 giờ sáng có thể thấy điều gì đã thay đổi và vì sao.

## Theo một thông điệp dọc các đường nối

![Một thông điệp được truy vết sáng lên khắp canvas cùng thời gian mỗi nút dành cho nó, và bảng gỡ lỗi bên dưới](/synced/flow/docs/screenshots/debug.png)
![Cũng vậy, ở giao diện tối](/synced/flow/docs/screenshots/debug-dark.png)

Bấm Trace trên một dòng gỡ lỗi và đường đi của thông điệp đó sáng lên trên canvas, từng chặng một. Bạn thấy mỗi nút đã làm gì với nó và mất bao lâu. Biến nó thành một bài kiểm thử, hoặc phát lại vào bản nháp, ngay từ cùng một bảng.

## Đăng nhập một lần, qua thẻ hoặc bảng điều khiển

![Thẻ đăng nhập](/synced/flow/docs/screenshots/signin.png)
![Cũng vậy, ở giao diện tối](/synced/flow/docs/screenshots/signin-dark.png)

![Thông báo mà một runtime hiển thị khi bảng điều khiển đăng nhập cho mọi người và trang này được mở bằng cách khác](/synced/flow/docs/screenshots/dashboard-signin.png)
![Cũng vậy, ở giao diện tối](/synced/flow/docs/screenshots/dashboard-signin-dark.png)

Flow khởi động trong trạng thái khóa, nên thứ đầu tiên ai cũng thấy là màn hình đăng nhập. Khi bảng điều khiển EmberCORE đăng nhập cho mọi người, một runtime mở theo cách khác sẽ chỉ về bảng điều khiển. Nó không hỏi mật khẩu thứ hai.

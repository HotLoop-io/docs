---
title: "Hiện trạng của Cascade"
description: "Cascade đã phát hành: có gì bên trong và image cùng chart nằm ở đâu, cùng mọi phiên bản đã phát hành."
---

Cascade 1.9.7 là bản phát hành hôm nay, cho amd64 và arm64, còn 1.9.6, 1.9.5, 1.9.4, 1.9.2, 1.8.2, 1.8.1, 1.8.0, 1.7.3, 1.7.1, 1.6.3, 1.6.2, 1.6.1, 1.6.0, 1.5.1, 1.5.0, 1.4.2, 1.4.1, 1.4.0, 1.3.1, 1.3.0, 1.2.1, 1.2.0, 1.1.1, 1.1.0, 1.0.2, 1.0.1 và 1.0.0 là hai mươi bảy bản trước đó. Đây là những gì mỗi bước đã thêm.

- **1.0.0** là bản đầu tiên có công việc về danh tính và quản trị, từng phần được thử với máy chủ thật mà nó giao tiếp: SAML, LDAP và Active Directory, SCIM, vai trò tùy chỉnh, bí mật bên ngoài, truyền log, biến, thư mục, phân tích, chú thích lần thực thi, chính sách che dữ liệu, và kho blob S3 và Azure. Nó cũng có trình chỉnh sửa mới, nên mỗi thứ đó đều có màn hình.
- **1.0.1** giữ bạn đăng nhập qua một sự cố ngắn của cơ sở dữ liệu. Cascade bảo hãy thử lại và giữ phiên.
- **1.0.2** cho phép một quy trình ký và xác minh bằng khóa HMAC được giữ như một thông tin xác thực. Nó cũng cho phép một biểu mẫu công khai trên website khác gọi webhook từ trình duyệt.
- **1.1.0** thêm máy chủ MCP và các màn hình mà trình chỉnh sửa còn thiếu: thông tin xác thực, dự án, người dùng, nhật ký kiểm toán, cài đặt và tài khoản của bạn. Đăng nhập giờ là trang riêng của trình chỉnh sửa.
- **1.2.0** trao cho máy chủ MCP bốn công cụ cuối cùng.
- **1.3.0** đưa trình chỉnh sửa sang tiếng Anh và mười ba ngôn ngữ khác.
- **1.4.0** chờ cơ sở dữ liệu khi khởi động, giữ các lần chạy đã xong lâu tùy bạn nói và dọn tệp của chúng. Nó có thể giới hạn tần suất một khóa API gọi, và nó sao lưu và khôi phục.
- **1.4.2** cho trang đăng nhập một diện mạo gọn gàng hơn.
- **1.5.0** cho phép chủ sở hữu xóa một người, từ Users, API và máy chủ MCP.
- **1.6.0** thêm các phê duyệt bạn trả lời từ điện thoại, các bước AI dùng mô hình của riêng bạn, quản lý mã nguồn Git với các instance được bảo vệ, và các trình kết nối là tệp.
- **1.6.2** đặt tên Credential vault và Safe writes trên mọi màn hình và bằng mọi ngôn ngữ.
- **1.7.1** biến Cascade thành một máy khách MCP. Một bước tác tử có thể gọi các công cụ của máy chủ MCP bạn thêm, và một bước gọi một công cụ duy nhất.
- **1.8.0** trao cho trình chỉnh sửa một bàn phím thực thụ. Ctrl+K đi đến bất cứ đâu, ? liệt kê mọi phím bằng ngôn ngữ của bạn, và Escape đóng thứ đang ở trên cùng. Các bước sao chép, dán, nhân đôi, hoàn tác, làm lại và dịch chuyển nhẹ bằng phím.
- **1.8.1** khiến máy khách MCP đưa ra ML-KEM-1024 làm phép trao đổi hậu lượng tử duy nhất của nó.
- **1.9.2** hoàn thiện AI riêng tư. Một tác tử trả lời khi mô hình vẫn đang viết, và các bài đánh giá chấm điểm một quy trình trước khi thay đổi được đưa vào hoạt động. Bạn tìm trong tài liệu của riêng mình bằng bộ lọc quyền và giữ bộ nhớ hội thoại. Một mô hình thị giác nhận ảnh và tệp. Mức dùng và ngân sách của mô hình, một mô hình dự phòng và một GPU khởi động và dừng cùng công việc đều có đủ. Một lần đăng nhập trong lúc cơ sở dữ liệu gặp sự cố sẽ trả lời hãy thử lại sau giây lát.
- **1.9.5** làm cho image giữ dữ liệu của nó trong `/data`, nên một volume gắn ở đó chạy ngay. Một bản cài đặt có cơ sở dữ liệu ở thư mục cũ vẫn tiếp tục đọc nó.
- **1.9.6** mở Cascade bên trong bảng điều khiển EmberNET với bạn đã đăng nhập sẵn.

Mỗi bản 1.1.1, 1.2.1, 1.3.1, 1.5.1, 1.6.1, 1.6.3, 1.7.3, 1.8.2, 1.9.4 và 1.9.7 thêm image arm64 vào bản ngay trước nó trong danh sách này. Không có gì di chuyển giữa 1.0.0 và 1.5.1. 1.6.0 thêm ba bảng, 1.7.1 không thêm, 1.8.0 không thêm bảng nào, và 1.9.2 thêm chín.

Việc tiếp theo của Cascade nằm trong <a href="/vi/cascade/roadmap/">lộ trình</a>.

Kho mã là riêng tư. Image và chart là công khai và kéo về không cần đăng nhập. Image là `ghcr.io/hotloop-io/hotloop-cascade`, với các thẻ `1.9.7`, `1.8`, `1`, `latest` và `stable`, cho amd64 và arm64.

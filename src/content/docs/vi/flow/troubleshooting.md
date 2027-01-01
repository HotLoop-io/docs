---
title: "Sửa lỗi Flow từ chối khởi động trong một dòng"
description: "Đọc từng lần Flow từ chối khởi động, ý nghĩa của nó và cách sửa trong một dòng."
---

Ngoài các lỗi cấu hình đơn giản như gõ sai YAML hay sai cổng, Flow từ chối khởi động vì năm lý do. Mỗi lần từ chối đều bảo vệ nhà máy. Mỗi lần in ra cách sửa thay vì một stack trace. Ai đang nhìn chằm chằm vào một CrashLoopBackOff sẽ đọc câu trả lời trong nhật ký.

| Từ chối | Cách sửa |
|---|---|
| Xác thực bị tắt | Hãy cấu hình một người dùng. Hoặc, nếu mạng thực sự bị cô lập và bạn đã quyết định chịu trách nhiệm, đặt `HOTLOOP_FLOW_INSECURE=true` trong môi trường. Chỉ `auth.enabled: false` trong tệp là chưa đủ. (Đến 2.0.4, biến này không làm gì và bạn vẫn nhận lỗi từ chối này. Đã sửa ở 2.0.5.) |
| Xác thực được bật nhưng không có người dùng | Đặt `auth.users`, hoặc `HOTLOOP_FLOW_ADMIN_USER` và `HOTLOOP_FLOW_ADMIN_PASSWORD_HASH`. |
| Một `passwordHash` không phải bcrypt | Chạy `hotloop-flow hash-password`. Kiểm tra này có để mật khẩu dạng văn bản thuần không bao giờ lọt vào ConfigMap một cách vô tình. |
| Không có bí mật thông tin xác thực | Đặt `HOTLOOP_FLOW_CREDENTIAL_SECRET`. Hoặc `HOTLOOP_FLOW_ALLOW_PLAINTEXT_CREDENTIALS=true` nếu thể hiện này không giữ bí mật nào cả. |
| `discovery` hoặc `exec` được bật với danh sách cho phép trống | Liệt kê những gì được phép, hoặc tắt tính năng đó. Danh sách cho phép trống mà được đọc theo hướng dễ dãi chính là cách một khả năng hẹp biến thành shell. |

Một nút hỏng không bao giờ chặn Flow khởi động. Một luồng chỉ có một nút hỏng vẫn chạy mọi nút khác và ghi lại lỗi. Chạy 40 trên 41 nút và nói rõ điều đó còn hơn dừng cả một dây chuyền chỉ vì một lỗi gõ trong một hộp thoại. Danh sách cho phép exec nêu một thứ chưa có trong `PATH` sẽ cảnh báo khi khởi động. Nó được phân giải lại khi một luồng dùng đến, vì một volume được gắn có thể đưa nó vào sau khi khởi động.

Nếu không phân tích được tệp luồng, Flow thử các bản sao lưu từ mới nhất. Nó giữ tệp hỏng bên cạnh dưới tên `.corrupt` và ghi chính xác bản sao lưu nào nó đã quay về. Nếu không bản nào phân tích được, nó dừng ở đó. Nó không bao giờ khởi động rỗng mà trông như khỏe mạnh trong khi mọi luồng của bạn đã mất. Một lần triển khai ghi tệp luồng *trước khi* dừng runtime cũ. Nếu lưu thất bại, các luồng trước đó vẫn tiếp tục chạy. Thứ tự đó là có chủ ý, và một bài kiểm thử sẽ thất bại nếu ai đó đảo nó.

---
title: "Lộ trình của Flow"
description: "Những gì Flow cung cấp hôm nay, từ lịch sử và hoàn tác đến dự phòng nóng và FlowLab, và việc tiếp theo."
---

Flow nối dây nhà máy và để bạn rà soát nó như mã. Mỗi lần triển khai đều được so sánh, kiểm thử và cách hoàn tác một cú nhấp. Khi có chuyện xảy ra lúc 3 giờ sáng, bạn thấy chính xác thông điệp đi đường nào và trông ra sao ở mỗi chặng. Nó chạy trong một tệp nhị phân tĩnh đủ nhỏ cho một chiếc bo mạch, và đọc `flows.json` hiện có của bạn mà không sửa gì.

Mọi thứ trong mục Có sẵn hôm nay đã có trong Flow từ hôm nay. Tiếp theo cho biết từng mục sẽ làm gì khi đến.

## Có sẵn hôm nay

- **Lịch sử, so sánh và hoàn tác.** Mỗi lần triển khai là một bản ghi bạn có thể so sánh và trả lại, với MFA và nhật ký kiểm toán từ bản phát hành đầu tiên.
- **Kiểm thử luồng ngay cạnh luồng.** Một luồng đi kèm các bài kiểm thử chứng minh nó, và mỗi lần triển khai đều chạy chúng.
- **Truy vết thông điệp và phát lại.** Nhấp vào một thông điệp gỡ lỗi, xem nó đã đi đâu và trông ra sao ở mỗi chặng, rồi phát lại vào một bản nháp.
- **Trạng thái bền.** Dây bền sống sót sau kill, kho ngữ cảnh bằng SQLite không cgo và số liệu đo trên bo mạch ARM giá rẻ thật: bộ nhớ, thời gian khởi động và thông lượng bền vững.
- **Sàn nhà máy.** Phiên làm việc với thiết bị đo qua socket thô và cổng nối tiếp, nút phân tích, sơ đồ con, phát lại một lần chạy đã xong, `postgres out` bền và đẩy tới trạm, gửi một tệp luồng đến mọi bản cài Flow mà một tenant chạy trong EmberNet.
- **Plugin không cần npm.** Plugin đã ký chỉ được nạp khi đã ký.
- **Dây định kiểu và truy cập cho tác tử.** Luồng làm công cụ cho tác tử, với MCP hai chiều.
- **Trình soạn thảo được viết lại.** Một trình soạn thảo mới bằng Astro và FlowLab cho sơ đồ, bàn thử nghiệm và bộ ghi dữ liệu.
- **Dự phòng nóng.** Hoạt động và dự phòng trên một hợp đồng thuê có số rào chắn, nên bản dự phòng giữ các lần ghi cho đến khi tiếp quản và thiết bị không bao giờ nghe lệnh từ hai bên ghi.
- **Luồng hiện có, không đổi.** Tệp `flows.json` được nạp và lưu từng byte một.

## Tiếp theo

- **Số liệu bo mạch ARM giá rẻ nhỏ hơn.** Bộ nhớ, thời gian khởi động, thông lượng và số lần ghi mỗi giờ trên thẻ SD, công bố cạnh kết quả của bo mạch đầu tiên.
- **Thu thập dữ liệu của NI.** Máy khách thu thập dữ liệu chạy với máy chủ của chính NI và một thiết bị.
- **Một ngày trên bo mạch ARM giá rẻ.** Một lần chạy kéo dài một ngày trên bo mạch ARM giá rẻ, công bố cùng số liệu.

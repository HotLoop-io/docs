---
title: "Lộ trình của Cascade"
description: "Những gì Cascade cung cấp hôm nay, từ danh tính và phê duyệt đến Git và bước AI, và việc tiếp theo."
---

Cascade là tự động hóa quy trình cho nhà máy, trong một tệp nhị phân. Mọi thứ ở đây đều miễn phí, không có bậc trả phí và không có kiểm tra giấy phép nào trong mã. Mọi thứ trong mục Có sẵn hôm nay đã có trong Cascade từ hôm nay. Tiếp theo cho biết từng mục sẽ làm gì khi đến.

## Có sẵn hôm nay

- **Động cơ.** Các lần thực thi bền, hàng đợi Postgres và worker, biểu thức, bước Code trong lồng riêng, kho thông tin xác thực với OAuth2, webhook, lịch và trình kích hoạt MQTT.
- **Danh tính và quản trị.** Người dùng bắt buộc MFA, OIDC, SAML, LDAP và Active Directory, SCIM, vai trò tùy chỉnh, dự án và RBAC, kiểm toán, lịch sử phiên bản, bí mật bên ngoài, truyền nhật ký, biến, thư mục, thống kê và chính sách che giấu lần thực thi.
- **Trình soạn thảo bằng 14 ngôn ngữ.** Tiếng Anh, Tây Ban Nha, Pháp, Ý, Đức, Na Uy Bokmål, Bulgaria, Hy Lạp, Hàn, Nhật, Việt, Hindi, Trung giản thể và Ả Rập, trong đó tiếng Ả Rập viết từ phải sang trái. Ngày, số và khoảng thời gian theo ngôn ngữ.
- **Máy chủ MCP.** Một tác tử điều khiển Cascade từ bên ngoài, với công cụ cho các màn hình của trình soạn thảo và để xóa một người.
- **Biểu mẫu có người phê duyệt.** Bước Ask for approval dừng một lần chạy và hỏi một người trên điện thoại, rồi tiếp tục từ Đã duyệt hoặc Bị từ chối cùng với ai đã trả lời, khi nào và họ nói gì.
- **Git, môi trường và phiên bản được bảo vệ.** Quy trình của một dự án nằm trong kho Git, mỗi quy trình một tệp. Push và pull từ màn hình, API hoặc MCP, và phiên bản được bảo vệ chỉ nhận quy trình từ Git.
- **Trình kết nối dưới dạng tệp.** Mô tả bất kỳ API web nào trong một tệp và mỗi lệnh gọi trở thành một bước, kèm công cụ để viết, thử, xuất bản và cài đặt một cái.
- **Bước AI.** Ask a model và Run an agent, trên mô hình của riêng bạn, chạy cục bộ hoặc được lưu trữ với khóa của bạn.
- **Quy mô.** Vai trò webhook, giới hạn đồng thời cho mỗi quy trình và nhiều bản chính trên một cơ sở dữ liệu kích hoạt mỗi khung lịch đúng một lần.
- **Trình soạn thảo mới.** Viết lại bằng Astro với các đảo Svelte, nhúng vào một tệp nhị phân duy nhất, dùng màu của HotLoop và chế độ sáng hoặc tối của hệ thống bạn.

## Tiếp theo

- **Trình dựng quy trình trên mô hình của riêng bạn.** Mô tả một quy trình bằng lời đơn giản và để mô hình của bạn dựng nó, không có gì được lưu trữ hộ.

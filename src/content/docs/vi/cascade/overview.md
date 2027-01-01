---
title: "Cascade: tác vụ sống sót qua khởi động lại"
description: "Cho nhà máy kết nối với mọi thứ khác bằng quy trình có điểm kiểm tra, nơi mỗi lần thử lại là một dòng trong cơ sở dữ liệu, trong một tệp Go tĩnh."
---

Cascade giúp nhà máy nói chuyện với mọi thứ khác, và giữ cuộc trò chuyện đó khi một liên kết đứt. Một báo động, một webhook, một lịch chạy, một dòng mới hay một đợt MQTT dồn dập trở thành một lô phần tử. Các phần tử đi qua những bước gọi hệ thống thật bằng thông tin xác thực thật. Nếu thiết bị khởi động lại hoặc một worker chết giữa chừng, worker khác tiếp quản ở bước chưa xong kế tiếp. Mỗi bước đã xong đều có điểm kiểm tra, nên tác vụ tiếp tục trong vòng một phút. Một bước bị cắt ngang sẽ chạy lại với cùng khóa idempotency. Nếu một API ngừng hoạt động, bước có chính sách thử lại sẽ chờ rồi thử lại. Mỗi lần thử lại là một dòng trong cơ sở dữ liệu, nên nó sống sót qua lần khởi động lại.

Đó là một tệp nhị phân Go tĩnh. Chạy nó trên SQLite ở một thiết bị giá rẻ, hoặc trên Postgres với số worker k3s tùy ý. Postgres cũng là hàng đợi, nên cụm nhà máy không có Redis nào phải vận hành.

## Những gì Cascade giữ an toàn và mở

Cascade giữ nhà máy luôn kết nối với mọi thứ khác, và bốn lựa chọn giữ cho việc đó an toàn với thiết bị và đội ngũ của bạn.

**Thiết bị của bạn chỉ chuyển động qua Safe writes.** Cascade đọc và đăng ký, còn mọi thứ làm dịch chuyển một van hay đổi một điểm đặt đều đi qua Safe writes của HotLoop. Nhờ vậy, kiểm toán của cổng thấy mọi lần ghi, dù quy trình nào bắt đầu nó. Nhật ký kiểm toán của bạn vẫn trung thực vì không quy trình nào có cửa sau vào PLC.

**Biểu thức luôn nhỏ, an toàn và hữu hạn.** Biểu thức trường dùng expr, cùng ngôn ngữ nhỏ mà các tự động hóa của HotLoop dùng. Nó luôn kết thúc và không chạm vào hệ điều hành, mạng hay hệ thống tệp, nên expr an toàn ở mọi trường. JavaScript chỉ nằm ở đúng một nơi. Bước Code chạy nó trong một tiến trình riêng, bị cô lập, không có bí mật, không có mạng và không có hệ thống tệp. Giữ JavaScript ngoài mọi trường khác cũng giữ việc thực thi mã từ xa ngoài các trường đó.

**Mọi tính năng đến với tất cả mọi người.** SSO, MFA bắt buộc, RBAC, kiểm toán, lịch sử phiên bản, khóa API có phạm vi và worker HA đến với tất cả mọi người. Không có kiểm tra giấy phép nào trong mã, nên sau này sẽ không có gì bị thu hồi.

**Cascade chạy không cần đám mây.** Không có máy chủ cấp phép và không phụ thuộc đám mây. Những kết nối duy nhất rời khỏi thiết bị là các lệnh gọi từ bước của bạn và endpoint OTLP mà bạn nêu. Mọi lệnh gọi của một bước đều đi qua một chính sách đầu ra. Không có gì được gửi đi đâu cho đến khi bạn nêu tên.

## Đưa Cascade vào làm việc tại nhà máy của bạn

Mỗi bước đã xong đều có điểm kiểm tra, nên một tác vụ tiếp tục từ chỗ nó dừng sau sự cố. [Chạy Cascade](/vi/cascade/running/), chạy nó [bằng Podman Quadlet](/vi/cascade/quadlet/) hoặc đọc [lộ trình của Cascade](/vi/cascade/roadmap/). Bạn dùng nó ở nhà máy? [Dùng HotLoop trong doanh nghiệp](/vi/business/) nói về giấy phép và cách liên hệ với chúng tôi.

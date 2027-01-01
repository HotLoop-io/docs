---
title: "HotLoop Edge: HMI biên chạy khi mất WAN"
description: "Đặt HMI biên cạnh máy với HotLoop Glass, máy chủ OPC UA và xuất bản Sparkplug B, và giữ mọi số đọc khi WAN bị ngắt."
sidebar:
  label: "Tổng quan"
---

:::note[Edge có từ phiên bản 4.18.10]
Tải ảnh `ghcr.io/hotloop-io/hotloop-edge:{{hotloop}}`, được build cho amd64, arm64 và arm/v7, hoặc chart `hotloop-edge` từ `https://hotloop.io/hotloop`. Ảnh nặng khoảng 68 MB trên amd64 và 64 MB trên arm, và cả hai đều tải không cần đăng nhập. Các unit Quadlet nằm trong thư mục `edge/` của [Podman Quadlet](/vi/install/quadlet/), và [trang cài đặt](/vi/edge/install/) hướng dẫn từng cách. Gateway đã xuất bản Sparkplug lên phía trên từ biên kể từ 4.5.0. Từ 4.18.10, Edge làm cùng việc đó trong ảnh nhỏ riêng của nó.
:::

Sự cố WAN không bao giờ được làm tắt màn hình bên máy của bạn, và với Edge thì không. Edge là một hộp gắn cạnh dây chuyền. Nó đọc máy và chạy các quy tắc của bạn ngay tại chỗ, nên dây chuyền luôn hiển thị. Khi liên kết trở lại, nó báo cho phần còn lại của nhà máy những gì nó đã thấy. Mọi thao tác ghi đều qua cùng cổng ghi như phần còn lại của HotLoop.

Nó có mọi thứ [IoT](/vi/iot/overview/) có, cộng thêm hai thứ quan trọng ở biên.

## Đặt HMI biên trước mặt người vận hành

Bạn cần một màn hình cạnh máy, và nó phải luôn chạy. HotLoop Glass là HMI biên trong trình duyệt, trên bất kỳ hộp giá rẻ nào cạnh máy. Đây là phần mềm HMI cho panel PC với chế độ kiosk HMI. Bạn gắn một màn hình vào một màn hình vật lý, và chế độ panel mở nó toàn khung. Dùng nó cạnh Ignition Edge, hoặc chọn nó làm giải pháp thay thế Ignition Edge ở những nơi không cần giấy phép. [Cài HotLoop Edge trên hộp của bạn](/vi/edge/install/).

## Giữ mọi số đọc khi WAN bị ngắt

- **[Xuất bản Sparkplug và lưu rồi chuyển tiếp](/vi/edge/edge-publish/).** Edge xuất bản mọi thứ nó đọc lên phía trên dưới dạng nút biên Sparkplug B. Khi liên kết đứt, Edge đệm xuống đĩa và phát lại theo thứ tự ngay khi liên kết trở lại. Historian phía trên nhận được khoảng gián đoạn đã được lấp đầy chứ không phải một lỗ hổng, miễn là gián đoạn nằm vừa trong hàng đợi. Hàng đợi mặc định 64 MiB, khoảng 248.000 số đọc. Điều đó bao phủ khoảng 41 phút ở 100 số đọc mỗi giây và khoảng hai phút ở 2000. Vượt quá, số đọc cũ nhất đi trước và từng số đều được đếm, còn `edgePublish.queueMaxBytes` nâng giới hạn. Số đọc nằm trong bộ nhớ cho đến khi broker xác nhận và xuống đĩa khi broker dừng. Một bài kiểm tra cắt liên kết khi đang chịu tải, giết tiến trình giữa lúc gián đoạn và đếm từng số đọc. Khi liên kết còn sống, một lần tắt đột ngột tốn nhiều nhất khoảng một lượt thăm dò số đọc.
- **[Máy chủ OPC UA](/vi/edge/opc-ua-server/).** Máy chủ được bảo mật. Một client ghi vào tag có thể ghi qua Ghi an toàn, với cùng cơ chế vũ trang và kiểm toán như mọi thao tác ghi khác. SCADA bạn đã có thấy mọi tag mà không cần driver mới. Ignition 8.3.9 đã đọc nó từ đầu đến cuối. Nó bật từ lần khởi động đầu tiên, trên cổng 4840.

Màn hình và logic cục bộ tiếp tục chạy khi đường lên bị ngắt. Một bài kiểm tra khởi động tệp nhị phân thật trước một liên kết nuốt mọi thứ để chứng minh điều đó. Một hộp khởi động lại trong lúc WAN gián đoạn sẽ lên cùng màn hình và cảnh báo của nó. Trước 4.18.10, nó rơi vào vòng lặp sập, không có màn hình và cảnh báo, cho đến khi WAN trở lại. HotLoop Glass là nơi các màn hình sống, và nó nằm trong [IoT](/vi/iot/dashboards/). Một bảng điều khiển dùng chung đăng nhập mọi người bằng PIN hoặc thẻ, nên mỗi thao tác ghi đều có tên. Nó đăng xuất họ khi để không. Glass vẽ các ký hiệu quy trình nối bằng đường ống, với mặt điều khiển động cơ và van bên cạnh. Chế độ xem hiệu năng cao là trang xám ISA-101 dành cho người vận hành.

## Dùng Edge tại máy và Gateway giữa các địa điểm

Edge bao phủ một hộp cạnh một dây chuyền. Quản lý đội thiết bị, tổng hợp nhiều địa điểm và báo cáo theo lịch thuộc về [Gateway](/vi/gateway/overview/). Chúng không nằm trong tệp nhị phân Edge.

## Chọn cơ sở dữ liệu phù hợp với hộp

Edge chạy trên SQLite, PostgreSQL hoặc TimescaleDB từ cùng một tệp nhị phân. Chart và các unit Quadlet dùng TimescaleDB mặc định và giữ 90 ngày lịch sử nếu bạn không đổi. Trong chart đó là `database.type`, và `HOTLOOP_DB_TYPE=sqlite` đưa hộp về một tệp không có container cơ sở dữ liệu. [Dòng sản phẩm](/vi/products/) có bảng.

## Cài Edge và giữ dây chuyền luôn hiển thị

[Trang cài đặt Edge](/vi/edge/install/) có Helm và Podman Quadlet, kèm các lệnh. Nâng một địa điểm lên sản phẩm lớn hơn giữ nguyên mọi thiết bị, tag, thực thể, tự động hóa, cảnh báo, người dùng và từng giờ lịch sử. [Dòng sản phẩm](/vi/products/) có các bước. Cài Edge ngay, và lần mất WAN tiếp theo sẽ thấy màn hình, cảnh báo và lịch sử của bạn đã chạy sẵn trên hộp.

Dùng nó ở nhà máy? [Dùng HotLoop trong doanh nghiệp](/vi/business/) nói về giấy phép và cách liên hệ với chúng tôi.

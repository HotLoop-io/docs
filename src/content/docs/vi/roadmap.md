---
title: "Lộ trình HotLoop"
description: "Những gì HotLoop core cung cấp hôm nay và việc tiếp theo: trình điều khiển, màn hình Glass, Edge, quản lý đội thiết bị và OPC UA PubSub."
---

HotLoop core gồm IoT, Edge, Gateway và Edge Relay: một mã nguồn, một phiên bản, một bản phát hành cho cả bốn. Mọi thứ trong mục Có sẵn hôm nay đã nằm trong hộp từ hôm nay. Tiếp theo cho biết từng mục sẽ làm gì khi đến.

Các dòng khác có lộ trình riêng: <a href="/vi/flow/roadmap/">Flow</a>, <a href="/vi/cascade/roadmap/">Cascade</a>, <a href="/vi/codesys/roadmap/">HotLoop for CODESYS</a> và <a href="/vi/transmitter/roadmap/">Transmitter</a>. <a href="/vi/products/">Dòng sản phẩm</a> xếp cả tám cạnh nhau.

## Có sẵn hôm nay

- **Mười chín trình điều khiển gốc trong một chương trình.** OPC UA, Modbus TCP/RTU, MQTT và Sparkplug B, EtherNet/IP, S7comm, MTConnect, HTTP và REST, UniFi Network, SNMP, BACnet/IP, CODESYS, OPC UA PubSub, Shelly, Firmata, ONVIF, UniFi Protect, UniFi Access, giao thức văn bản và nối tiếp và Box health. Không cần cài plugin và không phải mua gói trình điều khiển.
- **Cây nhà máy với một thực thể cho mỗi tag.** Một cây ISA-95, id không bao giờ đổi, và động cơ, van, vòng PID dựng từ chính các tag cấu thành chúng, để quy tắc, màn hình và tác tử đọc như nhà máy.
- **Bộ trợ giúp, script, công thức điểm đặt, bản mẫu quy tắc và nhật ký.** Quy tắc biên dịch khi lưu, chuỗi có tên, một lần đổi sản phẩm áp dụng thành một bước đã kiểm tra và đọc lại, một dòng thời gian cho mọi việc đã xảy ra và mặt trời tính ngay trên hộp.
- **Màn hình Glass cho bảng điều khiển, tường và điện thoại.** Màn hình theo vai trò, ký hiệu quy trình nối bằng đường ống, chế độ xem hiệu năng cao, đăng nhập bằng PIN hoặc thẻ trên bảng dùng chung, màn hình CODESYS nhập thành màn hình Glass và tệp màn hình chuyển giữa các bản cài.
- **Tích hợp có hướng dẫn và khám phá.** Thiết bị ESPHome, Zigbee2MQTT, Tasmota và Shelly trên MQTT, và thiết bị tự giới thiệu qua mDNS, SSDP và DHCP. Mọi thứ đến ở chế độ chỉ đọc cho đến khi bạn kích hoạt.
- **Năng lượng, thời tiết và gọi báo động.** Đồng hồ đọc thành điện năng với biểu giá và phí nhu cầu, một trạm trên mái là một thực thể và báo động ISA-18.2 gọi đến điện thoại.
- **UniFi, đọc và ra lệnh.** Network, Protect, Access và nguồn. Máy khách nhận diện bằng MAC, giám sát OT báo động khi có bất kỳ thứ gì mới, chu kỳ cấp nguồn cổng có thời gian nghỉ và đường lên được bảo vệ, và bản mẫu tự phục hồi chạy chu kỳ cổng của thiết bị im lặng một lần rồi báo động.
- **Đích của historian.** Lịch sử ghi vào cơ sở dữ liệu của riêng bạn hoặc đẩy ra thành luồng sự kiện Kafka.
- **OPC UA PubSub.** Đăng ký và xuất bản qua UADP, với thông điệp được ký và mã hóa, và đi qua cả bộ định tuyến multicast.
- **Tương thích với Ignition.** OPC UA đọc hai chiều với Ignition 8.3.9 qua kênh bảo mật.
- **Edge.** Một máy chủ OPC UA cho SCADA bạn đang có, và xuất bản Sparkplug với lưu rồi chuyển tiếp giữ nhà máy chạy khi đường lên mất.
- **Edge Relay và quản lý đội thiết bị.** Một bộ chuyển tiếp nhỏ không cơ sở dữ liệu, không màn hình, và một Gateway theo dõi, ra lệnh cho mọi relay đã đăng ký.
- **Truy cập cho tác tử.** Hơn 170 công cụ để tác tử đọc nhà máy và chỉ chạm vào những gì bạn đã kích hoạt, qua Safe writes.
- **Safe updates và Safe writes.** Hộp theo `:stable` và tự quay lại khi bản cập nhật không khởi động được, còn mọi lần ghi đi qua một cổng duy nhất có dấu vết kiểm toán.

## Tiếp theo

- **Khóa xoay vòng cho OPC UA PubSub.** Một Security Key Service, để khóa PubSub đã ký và mã hóa xoay vòng thay vì đứng yên.
- **PubSub với Siemens và Beckhoff.** Trường mảng và cấu trúc trong những gì HotLoop xuất bản, yêu cầu khám phá được gửi và trả lời, và các lần chạy với thiết bị xuất bản của Siemens và Beckhoff.
- **Công tắc trên màn hình cài đặt.** Bật hoặc tắt máy chủ OPC UA, lưu rồi chuyển tiếp, broker MQTT và sao lưu từ Cài đặt, xem từng thứ có đang chạy không và giữ lựa chọn qua mọi lần khởi động lại và nâng cấp, bằng cả 14 ngôn ngữ.
- **OPC UA với nhiều máy chủ hơn.** KEPServerEX, WinCC, Siemens và Beckhoff, mỗi lần chạy đều được công bố.
- **Báo cáo ở nơi bạn đọc.** Gửi qua các nhà cung cấp thư thật, vào Excel và Google Sheets, và trên trình duyệt điện thoại.

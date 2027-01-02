---
title: "HotLoop IoT: nền tự động hóa cho một hộp"
description: "Chạy thực thể, tự động hóa, màn hình Glass, báo động, MQTT discovery và trình điều khiển gốc trên một hộp. HotLoop IoT chạy trên SQLite hoặc Postgres."
sidebar:
  label: "Tổng quan"
---

:::note[IoT đã ra mắt, lần đầu trong 4.18.10]
Image là `ghcr.io/hotloop-io/hotloop-iot:{{hotloop}}`. Nó được dựng cho amd64, arm64 và arm/v7, khoảng 63 MB trên amd64 và 58 MB trên hộp giá rẻ. Chart là `hotloop-iot` từ `https://hotloop.io/hotloop`. Cả hai đều tải về không cần đăng nhập. Các unit Quadlet nằm trong thư mục `iot/` của [Podman Quadlet](/vi/install/quadlet/). [Cài đặt nó](/vi/iot/install/). Các trang trong mục này cho biết mỗi tính năng đã được chạy thử với những gì. Trang nào theo `main` chứ không theo bản phát hành thì cũng nói rõ như vậy.
:::

Bạn muốn giữ mọi lần đọc, nâng mọi báo động và không để gì di chuyển ngoài ý muốn, trên một hộp nhỏ. IoT là nền mà Edge và Gateway được xây trên đó. Nó mang thực thể, quy tắc, báo động và một cổng ghi duy nhất mà không gì vòng qua được. Đây là image nhỏ nhất trong ba sản phẩm đầy đủ. Hãy chọn IoT cho board ARM giá rẻ, một chiếc NUC trong tủ, ổ cắm và cảm biến thông minh, hoặc một PLC.

[Edge](/vi/edge/overview/) là IoT cộng lớp máy, và [Gateway](/vi/gateway/overview/) là Edge cộng lớp site. Sản phẩm lớn hơn không bao giờ lấy đi gì của IoT, nên mọi thứ trên các trang này đều có ở cả hai.

## Mọi thứ bạn có trong IoT

- **Thực thể và cây nhà máy.** Mỗi tag có một thực thể với id không bao giờ đổi, treo trên một cây ISA-95. [Thực thể](/vi/iot/entities/), [cây nhà máy](/vi/iot/equipment/).
- **Tự động hóa, bản mẫu quy tắc, script và công thức điểm đặt.** Các quy tắc được biên dịch khi bạn lưu, các chuỗi có tên và bộ giá trị đặt đi qua cổng ghi. [Tự động hóa](/vi/iot/automations/), [bản mẫu quy tắc](/vi/iot/blueprints/), [script](/vi/iot/scripts/), [công thức điểm đặt](/vi/iot/recipes/).
- **Trợ thủ, nhật ký và mặt trời.** Những giá trị thuộc về người của bạn, một dòng thời gian cho mọi thứ đã xảy ra và giờ mặt trời mọc được tính ngay trên hộp. [Trợ thủ](/vi/iot/helpers/), [nhật ký](/vi/iot/logbook/), [mặt trời](/vi/iot/sun/).
- **Glass, thông báo và truy cập cho agent.** Màn hình Glass được dựng theo vai trò và báo động gọi điện thoại. Một agent đọc nhà máy và chỉ chạm vào những gì bạn đã kích hoạt. [HotLoop Glass](/vi/iot/dashboards/), [thông báo](/vi/iot/notifications/), [truy cập của agent](/vi/iot/mcp/).
- **Mọi trình điều khiển gốc (gồm runtime CODESYS theo tên ký hiệu và OPC UA PubSub trên UADP), MQTT có khám phá và một broker nhúng.** [Trình điều khiển gốc](/vi/iot/protocols/), [broker](/vi/iot/broker/), [khám phá MQTT](/vi/iot/mqtt-discovery/), [khám phá mạng](/vi/iot/network-discovery/).
- **Thiết bị cắm là chạy, và nhập từ những gì bạn đang dùng.** Thiết bị nối tiếp và thiết bị văn bản, board Arduino, camera ONVIF và thiết bị Shelly trở thành tag mà không qua đám mây. Bản sao lưu Home Assistant và một dự án Ignition Perspective chuyển sang thành quy tắc, script và màn hình Glass. Báo động riêng của PLC CODESYS rơi vào danh sách báo động. [Thiết bị nối tiếp và văn bản](/vi/iot/serial-protocols/), [Arduino](/vi/iot/firmata/), [camera ONVIF](/vi/iot/onvif/), [Shelly](/vi/iot/shelly/), [home pack](/vi/iot/home-pack/), [nhập Home Assistant](/vi/iot/home-assistant-import/), [nhập Perspective](/vi/iot/perspective-import/), [báo động CODESYS](/vi/iot/codesys-alarms/).
- **UniFi, chỉ đọc cho đến khi bạn kích hoạt một lệnh,** và **lịch sử ghi vào cơ sở dữ liệu của riêng bạn hoặc broker Kafka.** UniFi đọc mạng. Vài điểm là lệnh (đèn LED định vị, khởi động lại, tắt bật nguồn PoE, bật hoặc tắt mạng không dây, chặn client) không làm gì cho đến khi ai đó đánh dấu tag đó là ghi được. [UniFi](/vi/iot/unifi/), [đích historian](/vi/iot/historian-targets/).
- **Thời tiết, năng lượng, màn hình mang đi được và mười ba ngôn ngữ nữa.** Trạm trên mái là một thực thể. Đồng hồ đo là một tag đọc theo điện năng đã dùng, lưu theo khoảng 15 phút kèm biểu giá và phí nhu cầu. Màn hình Glass xuất ra tệp và nhập vào bản cài khác. Một hình ảnh hóa CODESYS nhập thành một màn hình. Giao diện web nói tiếng Anh và thêm mười ba ngôn ngữ. [Năng lượng](/vi/iot/energy/), [thời tiết](/vi/iot/weather/), [tệp màn hình](/vi/iot/screen-file/), [nhập màn hình CODESYS](/vi/iot/codesys-screen-import/), [ngôn ngữ](/vi/iot/languages/).
- **Người dùng, sao lưu và các lần di chuyển chỉ thêm vào.** [Xác thực](/vi/iot/authentication/), [sao lưu](/vi/iot/backup/), [di chuyển](/vi/iot/migrations/) và [HTTP API](/vi/iot/api/).

[Cổng ghi](/vi/gateway/write-gate/) là một trang cần đọc trước khi một nhà máy thật nhìn thấy bất cứ thứ gì trong số này. Nó áp dụng cho mọi sản phẩm.

## IoT giữ nhỏ gọn: lớp máy và lớp site nằm ở Edge và Gateway

Edge và Gateway mang máy chủ OPC UA và xuất bản Sparkplug với store and forward. Chúng cũng mang fleet, nhiều site và báo cáo theo lịch. Không cái nào bị tắt trong IoT, vì không cái nào có trong binary. Không biến môi trường nào và không ngày xui nào bật được chúng. API vẫn giữ mọi route, và route cho thứ IoT không có sẽ trả lời `404` và nêu tên sản phẩm có nó.

## Chọn SQLite hay PostgreSQL cho hộp của bạn

IoT chạy trên SQLite hoặc PostgreSQL. Chart và các unit Quadlet chạy PostgreSQL 17 theo mặc định, giữ 30 ngày lịch sử. `HOTLOOP_DB_TYPE=sqlite` đặt tất cả lên một tệp, không cần container cơ sở dữ liệu nào. Trong chart đó là `database.type`, và yêu cầu chart IoT dùng `timescaledb` sẽ làm cài đặt thất bại. Chuyển sang cơ sở dữ liệu khác là một lần sao lưu và khôi phục. [Danh mục sản phẩm](/vi/products/) có bảng, và [Sao lưu](/vi/iot/backup/) có phần khôi phục.

## Cài đặt bằng Helm hoặc Podman Quadlet

Hai cách này giống phần còn lại của dòng sản phẩm. [Trang cài đặt IoT](/vi/iot/install/) có lệnh cho cả hai. Các hộp theo `:stable` và tự cập nhật, và [trang đó](/vi/install/auto-update/) nói điều gì xảy ra khi một lần cập nhật không khởi động được.

[Thiết lập bản demo miễn phí](https://hotloop.io/free-demo/) và đọc thiết bị đầu tiên của bạn ngay trong giờ đó.

Dùng nó ở nhà máy? [Dùng HotLoop trong doanh nghiệp](/vi/business/) nói về giấy phép và cách liên hệ với chúng tôi.

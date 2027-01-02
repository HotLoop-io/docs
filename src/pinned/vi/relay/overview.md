---
title: "HotLoop Relay: lấp khoảng mất liên kết"
description: "Thăm dò máy từ một thiết bị nhỏ, chuyển tiếp mọi số đo qua Sparkplug B và xếp hàng vào đĩa khi đường lên rớt, không cần cơ sở dữ liệu."
sidebar:
  label: "Tổng quan"
---

Một đường uplink rớt lúc 3 giờ sáng không bao giờ được để lại lỗ hổng trong lịch sử của bạn. HotLoop Relay là nút không giao diện bù lại chỗ đó. Nó nằm trên một hộp giá rẻ hoặc một PC công nghiệp nhỏ cạnh máy móc. Nó poll chúng bằng chính các trình điều khiển của Gateway. Sau đó nó chuyển tiếp mọi số đọc qua Sparkplug B tới một Gateway có cơ sở dữ liệu thật. Khi uplink chết, Relay xếp hàng xuống đĩa và phát lại khi liên kết trở lại. Historian phía trên nhận lại phần sự cố đã được bù, miễn là sự cố nằm vừa trong hàng đợi. Hàng đợi mặc định giới hạn 64 MiB. Relay không liên kết cơ sở dữ liệu, máy chủ web, engine tự động hóa hay sổ đăng ký thực thể nào. Một bài kiểm thử kiểm tra các phụ thuộc của tệp nhị phân.

Bản phát hành hiện tại là {{hotloop}}. Image là `ghcr.io/hotloop-io/hotloop-relay:{{hotloop}}`, dựng cho amd64, arm64 và arm/v7, khoảng 20 MB và kéo về không cần đăng nhập. Một hộp ARM 32 bit giá rẻ hoặc bản cài Debian 32 bit là nơi một Relay thường nằm. Chart là `hotloop-relay` từ `https://hotloop.io/hotloop`. 4.16.0 là bản đầu tiên xuất bản nó, và arm/v7 đến cùng 4.18.10.

Relay dùng chung số phiên bản với Gateway. Một bản phát hành từ chối ra mắt nếu cả hai chart không mang phiên bản của tag. Đơn vị Quadlet cũng phải theo `:stable`. Vì vậy Relay nhận phiên bản mới ở mỗi lần phát hành, dù mã của nó có đổi hay không. Bạn chỉ hỏi về một số phiên bản, và một chart Relay không bao giờ trỏ tới image mà không ai đã đẩy lên. [Cài HotLoop Relay](/vi/relay/install/).

Đang nâng cấp một Relay? [Nâng cấp từ 4.18.10](/vi/gateway/upgrading/#quadlet-và-relay) có phần của Relay.

## Relay chỉ liên kết những gì nó cần để thăm dò và chuyển tiếp

Relay là một tệp nhị phân riêng, và nó không phải một Gateway nhỏ hơn bị tắt bớt tùy chọn. Nó không bao giờ liên kết cơ sở dữ liệu, giao diện web cùng xác thực của nó, engine tự động hóa, sổ đăng ký thực thể hay MCP. Mỗi bản dựng đều được kiểm tra, nên không gói nào trong số đó lọt vào qua một gói dùng chung. Không có chế độ Relay nào ẩn trong Gateway. Một chế độ là một công tắc, và một biến môi trường sai trên hộp không ai trông có thể gạt công tắc. Một gói chưa từng được liên kết thì không thể bật lên.

Lệnh ghi, màn hình và câu trả lời của agent đều cần một người đã đăng nhập để gán hành động cho họ. Relay không có người dùng, nên nó đọc và chuyển tiếp, và đó là toàn bộ công việc.

Cấu hình đến từ một tệp JSON trên thiết bị, chứa các thiết bị và tag. Gateway cũng có thể đẩy một tệp thiết bị qua kết nối broker mà Relay vốn đã mở ra ngoài. Lần đẩy đó được áp dụng trực tiếp. Relay không bao giờ lắng nghe cấu hình mới từ mạng.

## Thăm dò, chuyển tiếp và sống sót từ một thiết bị nhỏ

- **Poll** bằng chính engine của Gateway. Nghĩa là cùng các worker và cùng cơ chế kết nối lại và back-off. Nó cũng có nghĩa là cả hai mươi mốt trình điều khiển của Gateway, từ OPC UA và Modbus đến BACnet/IP, CODESYS, SNMP và họ UniFi. Từ 4.18.10 nó cũng lắng nghe các MQTT broker bạn nêu trong tệp thiết bị. Nó đọc những gì tự công bố ở đó (ESPHome, Zigbee2MQTT, Tasmota, Shelly). Không gì nó phát hiện ra có thể được kích hoạt, vì Relay hoàn toàn không có đường ghi. Từ 4.17.0 nó cũng poll một bảng điều khiển UniFi, chỉ đọc. Nó đọc các tag mà tệp thiết bị của nó khai báo và chỉ số lượng client theo từng mạng, không giám sát OT. Lỗi trình điều khiển được sửa ở Gateway cũng được sửa ở đây.
- **Chuyển tiếp** như một nút biên Sparkplug B. Birth, số thứ tự và death tuân theo đặc tả, nên một lần kết nối lại thông báo nút đúng một lần.
- **Sống sót khi liên kết chết.** Các số đo xếp hàng vào một tệp duy nhất trên đĩa. Khi broker trở lại, hàng đợi được xả trước khi bất kỳ số đo trực tiếp nào đi ra, cũ nhất trước. Mỗi số đo phát lại mang `is_historical`, nên host phía trên không bao giờ nhầm một lần phát lại với giá trị hiện tại của tag. Việc giao là ít nhất một lần, nên thứ tiêu thụ nó chịu được một bản trùng sau sự cố giữa chừng khi phát lại.
- **Định cỡ hàng đợi theo gián đoạn của bạn.** Giới hạn mặc định là 64 MiB, khoảng 248.000 số đo, tức khoảng hai phút ở 2.000 số đo mỗi giây. Hãy định cỡ từ tốc độ của chính bạn. Một số đo chiếm khoảng 240 byte với tên tag ngắn, đo trên cùng hàng đợi trong Edge 4.21.1. Vượt giới hạn, các số đo cũ nhất bị bỏ và được đếm. Đặt `0` để không giới hạn, và một gián đoạn đủ dài sẽ đầy volume. [Cài đặt](/vi/relay/install/) nói cách đặt.
- **Trả lời hai endpoint chỉ đọc** trên cổng 8081, để hệ thống giám sát thấy hộp mà không cần đăng nhập. `/healthz` cho biết tiến trình đang chạy. `/status` cho số thiết bị theo trạng thái kết nối, số tag, độ sâu hàng đợi và các giao thức được biên dịch sẵn. Nó cũng cho kết nối broker, phiên bản, digest của image và chế độ cập nhật. Nó nói tệp thiết bị nào đang chạy và tệp nào bị từ chối. Chúng không trả giá trị tag, địa chỉ hay cấu hình. Cả hai đều không xác thực. Không có cơ sở dữ liệu người dùng để treo một đăng nhập, và một token dùng chung không thêm bảo vệ thật. Hãy giữ chúng sau cùng vành đai với hộp.
- **Nhận lệnh từ một Gateway.** Đăng ký một Relay trong quản lý đội thiết bị của Gateway, qua API hoặc MCP. Gateway theo dõi nó từ các birth và death. Nó có thể gửi rebirth, khởi động lại, một tệp thiết bị mới, hoặc sự chấp thuận cho một bản cập nhật đang giữ. Tệp thiết bị được đẩy áp dụng trực tiếp, không cần khởi động lại. Khởi động lại là một lệnh riêng. Nó làm rớt phiên broker của Relay và mọi phiên thiết bị nó giữ. Một hộp chạy hàng tháng không nên bị như vậy chỉ để đổi cấu hình.

## Ai được ra lệnh cho nó

Gateway kiểm tra quyền ở API của nó, nơi `fleet.rebirth` bao gồm rebirth. `fleet.restart`, `fleet.update` và `fleet.config` bao gồm khởi động lại, chấp thuận cập nhật và đẩy cấu hình, và tất cả chỉ dành cho quản trị viên. Sau đó lệnh đi qua broker. Ai publish được vào topic NCMD Sparkplug của Relay đều làm được đúng những gì Gateway làm. Điều này cũng đúng với ai publish được vào `hotloop/edge-relay-config/#`.

Vì vậy hãy khóa chặt broker. ACL của nó chỉ cho phép thông tin xác thực của chính Gateway xuất bản NCMD và chủ đề cấu hình. Hãy bật TLS trên broker trước khi đẩy một tệp thiết bị có mật khẩu bên trong. Lần đẩy được xuất bản dạng retained, nên bất kỳ ai đăng ký được chủ đề đó đều đọc được mọi thông tin xác thực trong tệp.

## Đã chạy thử với broker thật và thiết bị thật

Relay đã được chạy từ đầu đến cuối với một broker Mosquitto thật. Một số đo đi qua toàn bộ tệp nhị phân và tới một bên đăng ký MQTT thường dưới dạng Sparkplug B NDATA có giá trị đúng. Lệnh đội thiết bị và đẩy cấu hình đã chạy với một broker thật, gồm cả một lần đẩy được giữ retained ngay cả trước khi Relay khởi động.

Việc áp dụng trực tiếp đã chạy với thiết bị Modbus TCP và OPC UA thật. Một lần đẩy thêm một thiết bị, gỡ một thiết bị, đổi một thiết bị khác và để yên thiết bị thứ tư. Thiết bị không đổi không thấy NDEATH và không mất phiên. Một thay đổi áp dụng khi broker bị cắt sẽ xả toàn bộ hàng đợi sau đó, kể cả khi số đo dồn lại.

Các bản cập nhật cũng đã được chạy thử. Gồm rollback của unit Quadlet và chế độ giữ tùy chọn. Một bản cập nhật thật được giữ lại trong khi Relay chạy không bị đụng tới, rồi được nhận khi chấp thuận. Trên Podman 4.9, unit tự đặt `--sdnotify=healthy`, nên một bản cập nhật chết không bao giờ báo là thành công.

Tệp nhị phân này đã chạy trên bare metal (2026-11-17). Các trình điều khiển OPC UA, Modbus, EtherNet/IP và S7comm là cùng mã mà Gateway chạy.

[Cài HotLoop Relay](/vi/relay/install/) bên cạnh máy móc của bạn, và lần mất uplink kế tiếp để lại một bản ghi đã được bù chứ không phải lỗ hổng. Chạy nó tại nhà máy? [Dùng HotLoop trong doanh nghiệp](/vi/business/) nói về cấp phép và cách liên hệ chúng tôi.

## Dùng Relay miễn phí theo HotLoop Source License

Relay theo HotLoop Source License Agreement 1.0, như mọi sản phẩm HotLoop. Theo HotLoop Source License Agreement 1.0, nó miễn phí để dùng và có mã nguồn sẵn có. Mỗi phiên bản chuyển sang AGPL-3.0 trở lên bốn năm sau khi phát hành. Dùng tại nhà là miễn phí, cũng như việc trường học, tổ chức phi lợi nhuận và cơ quan nhà nước dùng cho hoạt động của chính họ. [Trang giấy phép](/vi/license/) có nội dung đầy đủ.

---
title: "Broker MQTT tích hợp sẵn"
description: "Một broker chạy trong cùng tiến trình, để một thiết bị nhỏ có thể là toàn bộ bản cài đặt, với các listener, tài khoản và các cài đặt bật nó lên."
---

:::note[Bao gồm cả những gì sắp có]
Trang này cũng nói về một vài điều mới hơn HotLoop core 4.33.1, bản phát hành mới nhất. Một số phần có thể chưa có trong bản bạn đã cài. [Ghi chú phát hành](/vi/releases/) cho biết điều gì đã thay đổi.
:::

Một bản cài nhỏ không nên cần thêm một thiết bị chỉ để chạy MQTT. Vì vậy, từ 4.11.0 HotLoop chạy broker MQTT riêng ngay trong cùng tiến trình. Nó bật sẵn theo mặc định (`HOTLOOP_BROKER_ENABLED`), cả trong tệp thực thi lẫn Helm chart. Nó lắng nghe ở :1883.

Service của các Helm chart luôn công bố 1883, và 8883 khi bật TLS. Các cổng là `broker.service.port` và `broker.tls.service.port`, cả hai đều trỏ tới các cổng có tên của container. Nút của bạn đã chạy một broker trên 1883? Hãy đặt `broker.port` để pod lắng nghe ở cổng khác. Vẫn truy cập được tại `<release>-broker:1883`.

Nếu một broker khác đang giữ cổng, broker nhúng sẽ ở trạng thái chờ và ghi điều đó vào nhật ký. HotLoop vẫn khởi động. Hãy đặt `HOTLOOP_BROKER_LISTEN_ADDR` sang một địa chỉ trống, hoặc tắt nó. Một cổng do bạn chọn mà không thể gắn vào thì vẫn là lỗi. Một hệ thống đã chạy Mosquitto hoặc EMQX không có gì để trỏ cái này tới. Một broker thứ hai cạnh broker sẵn có không phải là giá trị mặc định an toàn để tự bịa ra.

## Vì sao HotLoop tự chạy một broker

Xuất bản từ edge và quản lý đội thiết bị đều kết nối ra ngoài tới một broker MQTT qua `BrokerAddress`. Xuất bản từ edge là Gateway đóng vai nút edge Sparkplug, còn quản lý đội thiết bị theo dõi các relay đã đăng ký. Cả hai chưa bao giờ tự chạy broker, và điều đó ổn khi hệ thống đã có sẵn một cái. Đó có thể là một instance Mosquitto sẵn có, hoặc một cái chạy cạnh HotLoop vì lý do khác. Nhưng nó không ổn nếu là lựa chọn duy nhất. HotLoop tồn tại để giảm các bộ phận chuyển động mà một nhà máy phụ thuộc vào. Thêm một hạ tầng nữa chỉ để làm trung tâm Sparkplug cho một Gateway là đưa một bộ phận chuyển động trở lại bằng cửa sau.

Với `HOTLOOP_BROKER_ENABLED=true`, chính tiến trình đó lắng nghe các kết nối MQTT trên địa chỉ riêng. Hãy trỏ xuất bản từ edge, quản lý đội thiết bị hoặc `HOTLOOP_EDGE_PUBLISH_BROKER` của relay bên ngoài tới `localhost:1883`. Trong cluster, dùng địa chỉ Service của chính Gateway.

## Chọn broker nhúng hay broker chuyên dụng

**Hãy dùng nó** cho một Gateway, vài relay và lưu lượng mà broker nhúng xử lý nổi. Nó dùng chung tiến trình với historian, bộ máy báo động và API HTTP. Đó là trường hợp phổ biến mà cả dự án này nhắm tới: một nhà máy, một thiết bị, hạ tầng tối thiểu.

**Hãy dùng broker chuyên dụng** khi bạn cần quy mô thật sự. Điều đó nghĩa là nhiều ứng dụng host Sparkplug độc lập, fan-out rất lớn, cầu nối giữa các site, clustering hoặc mở rộng theo chiều ngang. Nó cũng nghĩa là các công cụ vận hành riêng của một broker: chỉ số chi tiết, ACL động, hệ sinh thái plugin. Hãy chạy Mosquitto, EMQX hoặc một broker chuyên dụng khác. Trỏ `EdgePublishConfig` và `FleetConfig` của chính Gateway tới đó, như mọi triển khai khác. Broker nhúng dành cho những triển khai mà nếu không thì sẽ không có broker nào cả.

## Đăng nhập và phạm vi mỗi đăng nhập được truy cập

Có ba loại đăng nhập được vào, và chúng không ngang nhau.

**Các đăng nhập tạo trong HotLoop** (Settings, MQTT, hoặc `/api/broker/logins` trong [API HTTP](/vi/iot/api/)) mang theo các quy tắc: những topic mà đăng nhập được phép phát hành và những topic nó được phép đăng ký. `%u` trong một quy tắc là tên của chính đăng nhập đó, còn `%p` là tiền tố discovery. Chúng bắt đầu từ một profile và bạn chỉnh sửa được sau đó:

| Hồ sơ | Xuất bản | Đăng ký | Dành cho |
|---|---|---|---|
| `shelly` | `%u/#`, `shellies/announce` | `%u/#`, `shellies/command`, `%p/status` | Shelly Gen2 trở lên, đăng nhập đặt theo tiền tố topic MQTT của nó |
| `esphome` | `%u/#`, `%p/+/%u/+/config`, `esphome/discover/%u` | `%u/#`, `%p/status`, `esphome/discover` | một nút ESPHome, đăng nhập đặt theo tên nút |
| `tasmota` | `tele/%u/#`, `stat/%u/#`, `tasmota/discovery/+/config`, `tasmota/discovery/+/sensors` | `cmnd/%u/#`, `cmnd/tasmotas/#` | một thiết bị Tasmota, đăng nhập đặt theo topic của nó |
| `zigbee2mqtt` | `%u/#`, `%p/#` | `%u/#`, `%p/status` | một cầu nối Zigbee2MQTT, đăng nhập đặt theo topic gốc của nó |
| `integration` | không có gì | `#` | một bảng điều khiển, một historian, bạn với MQTT Explorer |
| `full` | `#` | `#` | bất cứ thứ gì, toàn bộ nhà máy |

Đặt tên đăng nhập của một Shelly theo tiền tố topic của nó thì nó tự thông báo và báo cáo dưới tên chính mình. Nó không thể phát hành lên `cmnd/boiler/POWER`. Nó không thể thông báo một thiết bị dưới tên người khác. Nó không thể đăng ký `#` để đọc cả nhà máy. Broker kiểm tra mọi lần phát hành, mọi lần đăng ký và mọi thông điệp gửi đi, nên một ký tự đại diện khôn khéo cũng không thể kéo giãn một quy tắc. Nó còn kiểm tra last will khi client kết nối. Thư viện broker phát hành will mà không hỏi ai. Vì vậy một đăng nhập có will trỏ tới nơi nó không được phát hành sẽ không vào được. Nếu không, một ổ cắm rẻ tiền sẽ để lại một `ON` retained trên nồi hơi rồi tự rút phích cắm của mình.

Thay đổi đối với một đăng nhập có hiệu lực từ gói tin kế tiếp của client đó. Thu hẹp nó thì thiết bị đang kết nối mất các topic ngay lập tức. Xóa nó thì client đang còn bám vào không làm được gì và không thể kết nối lại. Mật khẩu là băm bcrypt trong `broker_logins`, có mặt trong mọi bản sao lưu, và API không bao giờ trả về cả hai.

Zigbee2MQTT là trường hợp ngoại lệ. Một cầu nối thông báo mọi thiết bị trên sóng vô tuyến của nó, nên profile của nó phát hành ở bất cứ đâu dưới tiền tố. Đó là việc của cầu nối, và cũng là lý do màn hình Discovered cho thấy ai đã thông báo gì.

**`HOTLOOP_BROKER_USERS`** là danh sách cũ gồm các cặp `user:password`. Chỉ dấu hai chấm đầu tiên là dấu tách, nên mật khẩu có thể chứa một dấu hai chấm. Mỗi cặp làm được mọi thứ, trên mọi topic, y hệt 4.16 và 4.17. Không ai muốn nâng cấp vào một nhà máy mà lưu lượng Sparkplug đột nhiên bị chặn bởi một ACL họ chưa từng viết. Nó cũng biến mỗi đăng nhập đó thành chìa khóa của cả nhà máy. Hãy chuyển thiết bị sang các đăng nhập tạo trong HotLoop. Giữ các đăng nhập theo biến môi trường cho những thứ cần toàn quyền: đội thiết bị, relay, bộ phát hành edge. HotLoop kiểm tra chúng trong thời gian không đổi và từ chối tên người dùng có mật khẩu sai.

**Ẩn danh** cho phép bất kỳ ai tới được cổng làm mọi thứ. Thiết lập của nó là `HOTLOOP_BROKER_ALLOW_ANONYMOUS`, mặc định `false`. Bạn bật nó theo từng triển khai, cho một mạng LAN tin cậy hoặc một bàn thử nghiệm. HotLoop không bao giờ tự quyết định là ổn, và màn hình Discovered báo bằng màu đỏ khi nó đang bật. Nó không nới lỏng gì với client gửi tên người dùng: mật khẩu sai vẫn là mật khẩu sai.

Broker không có `HOTLOOP_BROKER_USERS` và tắt ẩn danh vẫn khởi động bình thường. Cho đến khi ai đó tạo một đăng nhập trong HotLoop, thứ duy nhất có thể kết nối là HotLoop.

Các broker khác áp dụng ACL riêng của chúng, cùng ranh giới mà [quản lý đội thiết bị](/vi/gateway/fleet/) vạch ra. Trên Mosquitto hoặc EMQX, [MQTT discovery](/vi/iot/mqtt-discovery/) có một ACL cho đăng nhập của chính HotLoop.

## Khám phá thiết bị trên broker bằng đăng nhập riêng của HotLoop

Khi bật broker, HotLoop lắng nghe trên đó các thiết bị tự thông báo (xem [MQTT discovery](/vi/iot/mqtt-discovery/)). Broker ghi lại đăng nhập và client nào đã phát hành từng cấu hình discovery, và màn hình Discovered hiển thị điều đó. Một thiết bị được chấp nhận từ một đăng nhập nhưng lại được thông báo bởi đăng nhập khác sẽ bị giữ lại chờ con người xem. Nhật ký có một cảnh báo: "Kitchen re-announced by login garage-node; it was accepted from kitchen-node". Hoặc ai đó đã chuyển thiết bị sang một đăng nhập mới, hoặc một đăng nhập đang giả làm một thiết bị không phải của nó. Con người quyết định là trường hợp nào.

Client riêng của HotLoop trên broker này là bộ lắng nghe discovery và các trình điều khiển của thiết bị được phát hiện. Nó đăng nhập bằng một đăng nhập mà broker tạo ra ở mỗi lần khởi động và chỉ giữ trong bộ nhớ. Nó làm được mọi thứ. Không có gì để cấu hình cho nó, không có gì trên đĩa và không có gì trong bản sao lưu. Sau mỗi lần khởi động lại, nó là một đăng nhập khác.

## Mã hóa các kết nối tới broker bằng TLS

Bộ lắng nghe TCP không mã hóa (`HOTLOOP_BROKER_LISTEN_ADDR`, mặc định `:1883`) luôn có sẵn khi broker được bật. Đặt `HOTLOOP_BROKER_TLS_ENABLED=true` để thêm một bộ lắng nghe thứ hai, độc lập. Trỏ `HOTLOOP_BROKER_TLS_CERT_FILE` và `HOTLOOP_BROKER_TLS_KEY_FILE` tới chứng chỉ và khóa của nó. Bộ lắng nghe là `HOTLOOP_BROKER_TLS_LISTEN_ADDR`, mặc định `:8883`. Cả hai bộ lắng nghe chạy cùng lúc khi bật TLS, và không có gì đóng bộ lắng nghe không mã hóa. Để chỉ cho phép TLS, hãy ép ở tầng mạng, bằng NetworkPolicy hoặc quy tắc tường lửa. Chart cũng để phần mở mạng rộng hơn cho `networkPolicy.ingress` theo cách tương tự.

Một broker chỉ chấp nhận thông tin xác thực ở dạng văn bản thuần có cùng vấn đề với một kênh SMTP làm như vậy. Ở đây vấn đề trực tiếp hơn, vì chính tiến trình này là bên hỏi mật khẩu. Bộ lắng nghe TLS là một socket thứ hai, tách riêng. Mosquitto, EMQX và hầu hết các broker MQTT dùng cùng cấu trúc là một cổng văn bản thuần đặt cạnh một cổng TLS. Cấu trúc này phù hợp với MQTT, vốn không có cơ chế nâng cấp trong cùng kết nối nào được triển khai rộng rãi.

HotLoop không tự tạo chứng chỉ nào, dù tự ký hay loại khác, vì không thứ gì phía sau sẽ tin một chứng chỉ do nó tự bịa ra. Bạn cung cấp một chứng chỉ thật, từ CA nội bộ, `cert-manager` hoặc bất kỳ nguồn nào khác.

## Tắt và bật broker mà không cần khởi động lại

Quản trị viên tắt hoặc bật lại broker trong Settings, Built-in services. `save_settings` của MCP làm điều tương tự với `ui.brokerEnabled`, true hoặc false. Tắt thì đóng cổng MQTT và ngắt mọi client. Các thiết bị đến qua broker sẽ đọc là bad, kèm thông báo broker của chúng không chạy ở đây. Bật thì mở lại cổng với một đăng nhập nội bộ mới. Discovery lắng nghe lại và các thiết bị đó kết nối lại, không cần khởi động lại. Các đăng nhập tạo trong HotLoop được giữ nguyên. Lựa chọn được lưu trong cơ sở dữ liệu và ưu tiên hơn `HOTLOOP_BROKER_ENABLED`. Nó còn nguyên qua khởi động lại và nâng cấp. Biến này chỉ là mặc định cho bản cài chưa từng chọn. Mục này cho biết broker có đang chạy không. Khi đã bật mà không chạy, nó nêu lý do, chẳng hạn một broker khác trên thiết bị đang giữ cổng. Mọi thay đổi đều nằm trong nhật ký hệ thống kèm người thực hiện.

## Các thiết lập điều khiển broker

| Biến | Mặc định | <span class="sr-only">Chi tiết</span> |
|---|---|---|
| `HOTLOOP_BROKER_ENABLED` | `true` | Bật trong binary và chart; `false` tắt broker. Lựa chọn trong Cài đặt được ưu tiên |
| `HOTLOOP_BROKER_LISTEN_ADDR` | `:1883` | Listener TCP không mã hóa |
| `HOTLOOP_BROKER_TLS_ENABLED` | `false` | Thêm listener TLS thứ hai, độc lập |
| `HOTLOOP_BROKER_TLS_LISTEN_ADDR` | `:8883` | Chỉ dùng khi bật TLS |
| `HOTLOOP_BROKER_TLS_CERT_FILE` / `_KEY_FILE` | n/a | Bắt buộc khi bật TLS |
| `HOTLOOP_BROKER_ALLOW_ANONYMOUS` | `false` | Lựa chọn bật riêng cho từng hệ thống; đừng bao giờ đặt nó làm mặc định |
| `HOTLOOP_BROKER_USERS` | không có | `user:password,user2:password2`. Mỗi cái có thể làm mọi thứ; xem ở trên. Đăng nhập có quy tắc được tạo trong HotLoop |
| `HOTLOOP_BROKER_DISCOVERY` | `true` | Lắng nghe các thiết bị tự thông báo; xem [khám phá MQTT](/vi/iot/mqtt-discovery/) |
| `HOTLOOP_BROKER_DISCOVERY_PREFIX` | `homeassistant` | Tiền tố topic mà các thông báo đến dưới đó |

## Đã chạy với những gì

HotLoop đã được chạy với thiết bị thật và máy chủ thật, và trên phần cứng thật vào 2026-11-17.

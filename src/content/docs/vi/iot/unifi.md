---
title: "Mạng UniFi"
description: "Switch, cổng, PoE, dự phòng WAN và client từ bảng điều khiển UniFi dưới dạng tag thông thường, có màn hình, sự kiện và lệnh luôn tắt cho đến khi kích hoạt."
---

:::note[Sắp có gì nữa]
Trang này còn nói về một vài thứ mới hơn HotLoop core 4.33.1, bản phát hành mới nhất. Một số phần có thể chưa có trong bản bạn đã cài. [Ghi chú phát hành](/vi/releases/) cho biết cái gì đã thay đổi.
:::

Mạng của nhà máy cũng là thiết bị. Khi một PLC im lặng, câu hỏi đầu tiên là lỗi nằm ở PLC hay ở cổng switch của nó. Cho đến nay, câu trả lời nằm trong ứng dụng UniFi trên điện thoại của ai đó. Vì vậy HotLoop đọc thẳng bảng điều khiển UniFi. Mọi switch, mọi cổng, mức tiêu thụ PoE, các đường WAN và tình trạng của site đều đến dưới dạng tag bình thường. Nhờ đó báo động, xu hướng, thực thể, tự động hóa, OPC UA và MCP đều chạy trên chúng mà không cần biết UniFi tồn tại.

Trang này nói về trình điều khiển và phần giám sát OT chạy trên nó, cùng các màn hình, luồng sự kiện và những lệnh đầu tiên (U1 đến U5 trên [lộ trình](/vi/roadmap/)). **HotLoop đọc mạng, và chỉ thay đổi mạng khi có người đã kích hoạt một tag cho việc đó.** Mọi tag đều được tạo ở chế độ chỉ đọc. Vài điểm là lệnh (bên dưới, "Lệnh") đi qua Safe writes như mọi tag. Không có lệnh nào được gửi cho đến khi ai đó đánh dấu tag ấy là ghi được. Chính bảng điều khiển sẽ từ chối tài khoản View Only khi cần ghi. Với mọi thứ trừ lệnh, tài khoản HotLoop dùng có thể chỉ là View Only.

## Thêm bảng điều khiển UniFi của bạn

Một thiết bị HotLoop là **một site trên một bảng điều khiển**. Cloud Gateway và Express phía sau nó là hai bảng điều khiển, tức là hai thiết bị với hai tài khoản đăng nhập, vì mỗi bảng điều khiển có tài khoản cục bộ riêng.

1. **Tạo một tài khoản cục bộ trên bảng điều khiển.** Settings, Admins & Users, Add Admin, đánh dấu **Restrict to Local Access Only**, vai trò **View Only**. Tài khoản đám mây của Ubiquiti chỉ đăng nhập được từ ứng dụng. Nó đòi MFA, và bảng điều khiển trả 403 cho một script. Tài khoản của chúng tôi tên là `hotloop-ro`.
2. **Thêm thiết bị.** Dùng giao thức `unifi` và URL của bảng điều khiển làm địa chỉ. Với bảng điều khiển chạy UniFi OS (Cloud Gateway, Dream Machine, UniFi OS Server) đó là `https://host`, còn với Network Application tự lưu trữ đó là `https://host:8443`. Chu kỳ polling 15 s là hợp lý. Trình điều khiển không bao giờ đọc một bảng điều khiển thường xuyên hơn một lần mỗi 10 s, dù bạn đặt giá trị nào.
3. **Lưu khi chưa có dấu vân tay.** Lần kết nối đầu tiên sẽ thất bại và cho bạn dấu vân tay của chứng chỉ mà bảng điều khiển đưa ra. Hãy kiểm tra đúng là bảng điều khiển của bạn: nó hiển thị chứng chỉ của mình, và bạn cũng có thể tự tính dấu vân tay. Cho `openssl s_client -connect host:443` đi qua `openssl x509 -pubkey -noout`, rồi `openssl pkey -pubin -outform der`, rồi `sha256sum`. Dán kết quả vào `certFingerprint` và lưu.
4. Các tag tự được tạo ở lần thăm dò kế tiếp. Xem bên dưới.

HotLoop chỉ lưu một thiết bị UniFi khi có khóa để mã hóa mật khẩu. Khóa đó là `HOTLOOP_SECRET_KEY_FILE`, do chart tự thiết lập. Xem [Sao lưu và khôi phục](/vi/iot/backup/#thông-tin-xác-thực-thiết-bị-và-khóa-bí-mật).

| Tùy chọn | Mặc định | Công dụng |
|---|---|---|
| `site` | `default` | Tên ngắn của site, tên xuất hiện trong URL của bảng điều khiển. `default` là site đầu tiên của mọi bảng điều khiển |
| `username`, `password` | bắt buộc | Tài khoản cục bộ. Mật khẩu chỉ ghi được qua API và được mã hóa trong cơ sở dữ liệu |
| `certFingerprint` | không có | SHA-256 của khóa công khai trong chứng chỉ của bảng điều khiển, dạng hex. Dấu hai chấm, khoảng trắng và chữ hoa đều được |
| `caFile` | không có | Tin cậy một CA thay vì ghim, dùng cho bảng điều khiển có chứng chỉ thật |
| `insecureSkipVerify` | `false` | Tin mọi chứng chỉ. Dành cho bàn thử nghiệm, không bao giờ dùng cho nhà máy |
| `clientTimeoutSec` | `90` | Sau lần cuối bảng điều khiển thấy một client, bao lâu thì client đó vẫn được tính là có trên mạng. Tối thiểu 30. Xem [client](#client-mạng-ot-và-nơi-plc-được-cắm-vào) |

### Vì sao chứng chỉ được ghim

Bảng điều khiển xuất xưởng với chứng chỉ tự ký, và cách làm lười là bỏ qua bước xác minh. Cách đó chấp nhận được khi đọc một đồng hồ đo, nhưng không chấp nhận được với một tài khoản nhìn thấy toàn bộ mạng nhà máy và, từ các PR ghi trở đi, còn có thể tắt bật cổng. Một bảng điều khiển đã ghim mà đưa ra chứng chỉ khác sẽ bị từ chối ngay trong bắt tay TLS, **trước khi tên người dùng hay mật khẩu được gửi đi**. Lỗi nêu tên cả hai dấu vân tay. Bản ghim nằm trên khóa công khai, nên bảng điều khiển cấp lại chứng chỉ với cùng khóa vẫn chạy bình thường.

Không có chuyện "trust on first use" âm thầm. Tin một chứng chỉ chỉ có ý nghĩa khi có người đang nhìn vào nó, nên việc đó diễn ra đúng lúc ấy.

## Đăng nhập: một lần, và không đăng nhập lại trừ khi bắt buộc

Đăng nhập ở mỗi lần kiểm tra đã khiến Cloud Gateway của chính chúng tôi trả lời 429 và khóa tài khoản. Hai lần. Vì vậy:

- **Một phiên cho mỗi bảng điều khiển trong mỗi tiến trình.** Mọi lần thăm dò, và mọi site trên bảng điều khiển, dùng chung một lần đăng nhập. Hai thiết bị cho hai site trên cùng một bảng điều khiển với cùng một tài khoản là một phiên.
- **Chỉ đăng nhập lại khi bảng điều khiển báo phiên đã mất** (401). Mỗi lần chỉ một bên gọi làm việc đó, và **không bao giờ quá một lần mỗi phút**. Nếu một phiên chết hai lần trong một phút, thiết bị sẽ đọc lỗi cho đến hết phút. Đó là sự đánh đổi chúng tôi muốn.
- **Đăng nhập bị từ chối thì không thử lại.** Sai mật khẩu, tài khoản đám mây hoặc bị khóa 429 sẽ chờ ít nhất năm phút, và lâu hơn nếu `Retry-After` của bảng điều khiển yêu cầu. Lỗi của thiết bị cho biết là trường hợp nào. Tắt rồi bật lại thiết bị không mua thêm được lần thử nào, vì tiến trình nhớ điều đó.
- Nó đăng xuất khi thiết bị cuối cùng dùng một bảng điều khiển dừng lại, nên khởi động lại không bao giờ chồng chất phiên.
- **Trình hỗ trợ `--mcp-stdio` không bao giờ đăng nhập.** Nó chạy cạnh Gateway, nơi đã giữ phiên, và lần đăng nhập thứ hai từ cùng máy chính là thứ gây ra 429. Các thiết bị UniFi của nó ở trạng thái ngừng tại đó trong khi chúng chạy trong Gateway.

## Mọi switch, cổng và đường WAN đều đến dưới dạng tag

Trình điều khiển tạo mọi tag, và tag chỉ đọc cho đến khi có người kích hoạt. Tag được đặt tên theo địa chỉ MAC và số cổng, không bao giờ theo tên hiển thị, nên đổi tên trong ứng dụng UniFi không làm hỏng gì. Ở đây `<mac>` là MAC của thiết bị viết thường, không có dấu phân cách, còn `<nn>` là số cổng hai chữ số.

| Tag | Kiểu | Ý nghĩa |
|---|---|---|
| `d.<mac>.state` | văn bản | `connected`, `disconnected`, `pending`, `upgrading`, `provisioning`, `heartbeat_missed`, `adopting`, ... |
| `d.<mac>.online` | bool, connectivity | Đã kết nối với bảng điều khiển |
| `d.<mac>.uptime_s` | int, s | Thời gian hoạt động |
| `d.<mac>.cpu_pct`, `.mem_pct` | float, % | CPU và bộ nhớ |
| `d.<mac>.temp_c` | float, °C | Nhiệt độ, trên các thiết bị có cảm biến |
| `d.<mac>.clients` | int | Số client kết nối qua thiết bị |
| `d.<mac>.fw` | văn bản | Phiên bản firmware |
| `d.<mac>.wan<N>.up` | bool, connectivity | WAN N **đang hoạt động** theo kiểm tra tình trạng của chính gateway (`last_wan_interfaces`, rồi `last_wan_status`). Không phải `up` của khối WAN, vốn nghĩa là đã cấu hình. Bảng điều khiển không cung cấp cái nào thì đọc ở trạng thái xấu, không bao giờ là up |
| `d.<mac>.wan<N>.latency_ms` | float, ms | Độ trễ của nó, chỉ tốt khi WAN còn hoạt động |
| `d.<mac>.wan<N>.rx_bps`, `.tx_bps` | float, bit/s | Lưu lượng WAN đang tải lúc này, tải xuống và tải lên, lấy từ `rx_bytes-r` và `tx_bytes-r` của chính gateway trên khối WAN. Chỉ tốt khi WAN còn hoạt động. Màn hình Tổng quan vẽ một đường theo dõi cho từng chỉ số |
| `d.<mac>.wan<N>.availability_pct` | float, % | Độ sẵn sàng theo các bộ giám sát của chính gateway trong cửa sổ của nó (một ngày), khi nó báo cáo |
| `d.<mac>.wan.active` | văn bản | WAN nào đang mang lưu lượng: WAN của uplink nếu còn hoạt động, nếu không thì WAN hoạt động đầu tiên, `none` nếu không có cái nào |
| `d.<mac>.wan.failover` | bool, problem | Lưu lượng đi qua WAN khác ngoài WAN đầu tiên: nhà máy đang chạy bằng đường dự phòng |
| `p.<mac>.<nn>.up` | bool, connectivity | Liên kết của cổng |
| `p.<mac>.<nn>.enabled` | bool | Cổng đang bật. Có thể ghi: `false` tắt cổng (xem Lệnh) |
| `p.<mac>.<nn>.speed_mbps` | int, Mbit/s | Tốc độ liên kết; 0, bình thường, trên cổng không có liên kết |
| `p.<mac>.<nn>.rx_bps`, `.tx_bps` | float, bit/s | Lưu lượng |
| `p.<mac>.<nn>.errors` | int | Lỗi nhận cộng lỗi gửi |
| `p.<mac>.<nn>.poe_w` | float, W, power | Công suất PoE, trên các cổng có thể cấp PoE |
| `p.<mac>.<nn>.poe_mode` | văn bản | `auto`, `off`, `pasv24`, `passthrough` |
| `site.<subsystem>.status` | văn bản | Tình trạng của site: `wan`, `www`, `lan`, `wlan`, `vpn` |
| `site.www.latency_ms` | float, ms | Độ trễ internet, khi được báo cáo |
| `site.network_version` | văn bản | Phiên bản Network mà bảng điều khiển đang chạy |
| `site.events_live` | bool, connectivity | Websocket sự kiện của bảng điều khiển đã kết nối. 0 nghĩa là HotLoop chỉ thăm dò, tốn tốc độ chứ không tốn gì khác |
| `site.last_event` | văn bản | Sự kiện mới nhất mà bảng điều khiển báo cáo về site, bằng lời của chính nó |
| `d.<mac>.last_event` | văn bản | Sự kiện mới nhất về thiết bị đó. Để trống cho đến khi có sự kiện đầu tiên |

Loại thiết bị được chuyển sang các thực thể, nên liên kết trở thành cảm biến kết nối và mức tiêu thụ PoE trở thành cảm biến công suất. Không ai phải cấu hình gì.

**Tag tự thêm vào và không bao giờ tự biến mất.** Một switch được tiếp nhận vào tuần sau sẽ hiện thành tag ở lần polling kế tiếp, trong cùng phiên, không cần khởi động lại. Switch bị rút điện đọc `online` 0 và các cổng của nó chuyển sang chất lượng xấu. Báo động trên nó nói rõ điều đó thay vì biến mất cùng nó. Xóa tag của nó là quyết định của con người. Tag ai đó đã tắt thì vẫn tắt: trình điều khiển không có quyền quyết định.

Chỉ thiết bị đã được tiếp nhận mới có tag. Một switch ai đó cắm vào mà chưa ai tiếp nhận thì chưa thuộc mạng của nhà máy. Điểm nào bảng điều khiển không báo sẽ đọc là xấu, không bao giờ là số không bịa ra. Switch không báo mức tiêu thụ PoE thì các tag `poe_w` của nó đọc là xấu.

Relay cũng có thể thăm dò bảng điều khiển. Nó đọc các tag mà tệp thiết bị của nó khai báo và không thêm tag nào, vì không có nơi để lưu.

## Kích hoạt một lệnh trước khi HotLoop gửi đi

Tám loại điểm là lệnh. Mỗi loại được tạo ở chế độ chỉ đọc như mọi tag khác, và không làm gì cho đến khi có người đánh dấu là ghi được. Tài khoản HotLoop đăng nhập phải là Administrator cục bộ cho những lệnh này. Với View Only, bảng điều khiển trả HTTP 403 và HotLoop báo đúng như vậy. Không có gì thay đổi.

| Tag | Ghi | Bảng điều khiển làm gì |
|---|---|---|
| `d.<mac>.locate` | `true` hoặc `false` | Nhấp nháy đèn LED của thiết bị cho đến khi tắt. Đọc lại điều bảng điều khiển báo. |
| `d.<mac>.restart` | `true` | Khởi động lại thiết bị vào lần tới nó báo về. `false` không làm gì. Đọc 0. |
| `p.<mac>.<nn>.power_cycle` | `true` | Tắt rồi bật PoE của cổng. `false` không làm gì. Đọc 0. |
| `p.<mac>.<nn>.poe_mode` | `auto`, `off`, `pasv24` hoặc `passthrough` | Đặt chế độ PoE của cổng. Các cài đặt cổng khác của switch được đọc trước và gửi lại cùng thay đổi, nên không mất cài đặt nào. `off` bị từ chối trên một cổng đang mang mạng, giống như một chu kỳ cấp điện. |
| `p.<mac>.<nn>.enabled` | `false` hoặc `true` | Tắt cổng, hoặc bật lại. Một cổng đang mang mạng (đường lên, hoặc cổng mà thiết bị khác treo vào) không bao giờ bị tắt, giống như với việc cấp nguồn lại. Bật lại sẽ gỡ những gì bảng điều khiển đã thêm, nên một cổng trước đó không có cài đặt sẽ trở lại không có cài đặt, còn tên hay cài đặt khác mà ai đó đã đặt cho cổng vẫn được giữ. |
| `n.<network>.unknown_port_enabled` | `false` hoặc `true` | `false` tắt cổng switch của thiết bị có dây lạ mới nhất trên mạng OT, nên người lạ cắm vào switch SCADA bị cắt khỏi mạng chứ không chỉ bị đặt tên. Lệnh bị từ chối khi người lạ không ở một mình trên cổng, khi nó nằm trên cổng đang mang mạng, và khi thiết bị không có dây. `true` bật lại mọi cổng đã tắt theo cách này. Đọc là 1 khi không có cổng nào bị tắt. |
| `w.<id>.enabled` | `true` hoặc `false` | Bật hoặc tắt một mạng không dây. Chỉ trường đó được gửi đi, nên mật khẩu wifi và mọi cài đặt khác được giữ nguyên. `<id>` là mã của mạng trong bảng điều khiển, đổi tên không làm nó thay đổi. |
| `c.<mac>.blocked` | `true` hoặc `false` | Chặn một client đang được theo dõi khỏi mạng, hoặc cho nó vào lại. Điểm này tồn tại cho client mà bảng điều khiển đã từng thấy. |

Nó không có locate, không có chế độ PoE và không có tắt cổng, và các thao tác với client chỉ gồm cấp quyền cho khách. Một lần cập nhật Wifi Broadcast thay thế cả mạng, và API cần một khóa, tức là một thông tin xác thực thứ hai. Vì vậy HotLoop gửi tất cả những việc này qua chính các lệnh của bảng điều khiển. Nó dùng một phiên và một lần đăng nhập cho mọi thứ, giống như giao diện web.

**Cách tắt một cổng.** Trạng thái cổng "Disabled" của chính bảng điều khiển là một port override với `port_security_enabled` bật. Danh sách địa chỉ MAC được phép để trống (`port_security_mac_address`), nên không thiết bị nào đi qua được. Sau đó bảng điều khiển tự ghi `forward: "disabled"` và `tagged_vlan_mgmt: "block_all"`, và bảng cổng đọc `enabled` là false. Một port override chỉ có `forward: "disabled"` sẽ được lưu lại thành `all`. Bảng điều khiển không có sẵn profile cổng Disabled để trỏ một cổng vào, vì `rest/portconf` trống. Đó là lý do bản 10.6 trông như không làm được. Đây cũng là hình dạng mà nhà cung cấp Terraform cho UniFi đang được duy trì đã chọn (<https://github.com/ubiquiti-community/terraform-provider-unifi/pull/470>). Gỡ override ra thì cổng bật lại.

Tắt bật nguồn có thể gây hại cho nhà máy, vì một tự động hóa cứ hai phút lại tắt bật một PLC sẽ làm cháy nguồn của nó. Vì vậy có hai quy tắc, bất kể ai yêu cầu. Một cổng được tắt bật nhiều nhất một lần trong 15 phút. Thời điểm của lần tắt bật cuối được giữ trong cơ sở dữ liệu, nên khởi động lại không làm quên nó. HotLoop từ chối một lần tắt bật mà nó không kiểm tra được thời điểm. Cổng mang mạng thì không bao giờ bị tắt bật. Đó là uplink, và mọi cổng mà thiết bị khác treo vào, theo đúng sơ đồ topo của bảng điều khiển. Cổng cấp nguồn cho đường dự phòng 5G là một trong số đó. Lời từ chối nói rõ là quy tắc nào. Lệnh mà chính bảng điều khiển từ chối thì không tiêu hao thời gian chờ.

## Client, mạng OT và nơi PLC được cắm vào

Hai việc, cả hai đều chỉ đọc.

**Nó cắm ở đâu.** Một PLC im lặng và câu hỏi đầu tiên là lỗi ở PLC hay ở cổng switch. Hãy liên kết một lần thiết bị HotLoop với client của nó trên mạng. Ngăn thông tin của nó sẽ ghi "trên USW Lite 8 PoE cổng 5, liên kết mất" trước khi ai đó kịp mở ứng dụng UniFi. Liên kết này cũng cho client các tag trên thiết bị của bảng điều khiển. Nhờ vậy trạng thái cổng có xu hướng và báo động ngay cạnh các giá trị Modbus đã dừng.

**Có gì trên mạng SCADA.** Đánh dấu một mạng là OT và chấp nhận những gì thuộc về nó. Bất cứ thứ gì khác xuất hiện trên đó sẽ bật báo động gọi tên nó. Ai đó cắm laptop vào switch SCADA lúc 2 giờ sáng, bạn biết ngay lúc 2 giờ sáng.

### Không có gì được xác định theo IP

Tóm lại:

- **Một client chính là MAC của nó.** Khi liên kết, HotLoop đề xuất client theo IP, vì đó là điều bạn biết về PLC của mình. Một người xác nhận một lần, và từ đó MAC là khóa. Tag IP cho biết đó là ý kiến của bảng điều khiển.
- **Online không có nghĩa là "có trong danh sách".** Một client là online khi bảng điều khiển thấy nó trong vòng `clientTimeoutSec` (90 s). Client có dây **còn** cần liên kết trên cổng switch của nó. Cổng là nửa nhanh hơn. Rút cáp ra và cổng đọc là mất ở lần đọc kế tiếp, trong khi danh sách vẫn đang bắt kịp.

### Liên kết một thiết bị

Mở ngăn thông tin của một thiết bị. Nếu bảng điều khiển UniFi mà HotLoop đọc liệt kê một client ở IP của thiết bị, mục Network sẽ đề xuất nó. Quản trị viên bấm **Link**. Thiết bị đặt địa chỉ theo tên không có IP để dựa vào, nên hãy liên kết theo MAC. Bạn cũng có thể liên kết qua API, `PUT /api/devices/{id}/network`, xem [HTTP API](/vi/iot/api/#put-apidevicesidnetwork).

Client của một thiết bị đã liên kết có tag và một báo động, **"PLC-07 ngoài mạng"**, mức ưu tiên 1. Báo động có độ trễ kích hoạt 120 s, nên PLC đang khởi động lại không làm ai bị gọi.

### Mạng OT và danh sách đã biết

Đánh dấu một mạng là OT (`PUT /api/unifi/{id}/networks/{network}` với `{"ot": true}`). Sau đó chấp nhận những gì đang có trên mạng, tất cả cùng lúc (`POST .../accept-all`) hoặc từng thiết bị. Việc đánh dấu tạo báo động **"Thiết bị lạ trên SCADA"**, ưu tiên 1, trên `n.<network>.unknown`. `n.<network>.unknown_last` nêu tên người lạ mới nhất. Nó cho MAC, tên riêng, IP và cổng switch hoặc SSID mà nó đi vào.

Bạn có thể **theo dõi** một thiết bị đã biết (`"watch": true`). Nó có cùng tag và cùng báo động ngoài mạng như thiết bị đã liên kết. Thiết bị có dây được theo dõi thuộc về cổng switch mà nó cắm vào lúc được chấp nhận. Một báo động thứ hai, **"PLC-07 trên cổng khác"**, bật lên khi nó xuất hiện ở bất kỳ nơi nào khác. Đó có thể là cổng khác, switch khác, hoặc sóng không dây. Ai đó đã chuyển cáp, hoặc ai đó đang ở tủ rack. Chuyển có chủ ý? Hãy chấp nhận lại nguyên trạng, với `{"watch": true, "rehome": true}`, và cổng đó trở thành nhà của nó. Bảng điều khiển chưa xếp vị trí cho thiết bị được chấp nhận trong những giây đầu trên mạng. Nó lấy nhà từ cổng đầu tiên mà bảng điều khiển đặt nó vào. PLC thì được theo dõi. Laptop bảo trì được phép nhưng lúc đến lúc đi thì hãy để ở trạng thái đã biết và không theo dõi. Nếu không, mỗi lần nó rời đi sẽ gọi ai đó.

Các báo động là định nghĩa báo động bình thường. Bạn có thể hoãn, xác nhận, gửi tới Discord, sửa độ trễ. Gỡ theo dõi, liên kết hoặc dấu OT đi, HotLoop gỡ luôn báo động nó đã tạo cho chúng. Tag không còn ai đọc thì không bao giờ giữ báo động mở. Báo động quản trị viên tự viết tay thì không bao giờ bị đụng tới.

Bản ghi thuộc về HotLoop, nằm trong cơ sở dữ liệu riêng của nó (`unifi_networks`, `unifi_known`, `unifi_links`, đều nằm trong bản sao lưu), không bao giờ nằm trong bảng điều khiển. Thay đổi đến trình điều khiển đang chạy ở lần đọc kế tiếp, trong phiên nó đang có. Nó không khởi động lại thiết bị. Khởi động lại sẽ đăng xuất, và hạn mức một lần đăng nhập mỗi phút sẽ giữ nó ở ngoài một phút.

### Các tag

| Tag | Kiểu | Ý nghĩa |
|---|---|---|
| `n.<network>.clients` | int | Số client trên mạng lúc này, online theo phép thử ở trên. Mọi mạng LAN đều có một tag này |
| `n.<network>.unknown` | int | Trên mạng OT: các client online không có trong danh sách đã biết |
| `n.<network>.unknown_last` | văn bản | Client mới nhất trong số đó, bằng lời. Để trống khi không có |
| `n.<network>.unknown_port_enabled` | bool | Trên mạng OT: 1 khi không có cổng nào bị tắt vì thiết bị lạ. Có thể ghi (xem Lệnh) |
| `c.<mac>.online` | bool, connectivity | Client được theo dõi hoặc đã liên kết đang trên mạng |
| `c.<mac>.ip` | văn bản | IP của nó, như bảng điều khiển thấy lần cuối |
| `c.<mac>.sw_mac`, `.sw_port` | văn bản, int | Switch và cổng mà client có dây đang cắm. Được giữ lại sau khi rút cáp: nó *đã ở* đâu mới là điều quan trọng |
| `c.<mac>.port_up` | bool, connectivity | Liên kết của cổng đó. Xấu khi chính switch đã rớt khỏi bảng điều khiển, vì khi đó không ai biết |
| `c.<mac>.last_seen_s` | int, s | Số giây kể từ lần cuối bảng điều khiển thấy nó |
| `c.<mac>.home` | text | Switch và cổng mà nó thuộc về: nơi nó ở khi được chấp nhận là được theo dõi (hoặc được chấp nhận lại với `"rehome": true`) |
| `c.<mac>.moved` | bool, problem | Nó có mặt trên mạng từ bất kỳ cổng nào khác ngoài nhà của nó, hoặc qua sóng khi nó thuộc về một sợi dây. Rời khỏi mạng không phải là di chuyển: đó là việc của cảnh báo ngoại tuyến |

`<network>` là ID của mạng trong bảng điều khiển, nên đổi tên SCADA trong ứng dụng không làm hỏng gì. Một mạng đã đánh dấu OT mà bảng điều khiển sau đó xóa sẽ đọc ở trạng thái xấu kèm lý do đó, không bao giờ là số không âm thầm. Một client mà bảng điều khiển chưa từng thấy đọc `online` bằng 0 và phần còn lại ở trạng thái xấu, và nói rõ như vậy.

Chỉ client được theo dõi hoặc đã liên kết mới có tag `c.*`, nên mạng khách với 300 điện thoại ra vào không tạo ra 300 bộ tag.

### Đọc mà không hỏi bảng điều khiển

`GET /api/unifi/{id}/networks`, `/clients` và `/known`, ngăn thông tin và công cụ MCP `find_network_client` đều đọc lần đọc gần nhất của trình điều khiển. Không cái nào tự gửi yêu cầu, nên không bao giờ chạm vào bảng điều khiển. Màn hình để mở, hay một agent hỏi liên tục trong vòng lặp, không tốn gì của bảng điều khiển và không thể gây ra 429. Mặt kia: trình hỗ trợ `--mcp-stdio`, vốn không bao giờ đăng nhập, sẽ báo rằng tiến trình của nó không có lần đọc bảng điều khiển nào.

## Màn hình cho mạng

Tab UniFi có sáu chế độ xem và một bộ chọn bảng điều khiển. Mọi thứ trên đó là lần đọc gần nhất của trình điều khiển từ bảng điều khiển. Để mở không tốn gì của bảng điều khiển và không thể gây ra 429. Nó hỏi lại HotLoop mỗi vài giây và chỉ vẽ lại khi có gì đó thay đổi. Một bản đồ ai đó đã cuộn tới góc sẽ ở yên chỗ họ đặt.

- **Overview.** Mỗi bảng điều khiển có một thẻ, và thẻ của gateway mở đầu bằng dải WAN, mỗi WAN một đoạn. Đoạn màu xanh khi phép kiểm tra sức khỏe của chính gateway báo WAN còn sống, và màu đỏ khi không. Đoạn đang mang lưu lượng có viền. Khi site chạy bằng đường dự phòng, cả dải chuyển sang màu hổ phách và cho biết đường nào, từ khi nào. "Từ khi nào" đó là lúc HotLoop lần đầu đọc thấy như vậy, không phải lúc gateway chuyển. HotLoop khởi động khi site đã ở trên 5G sẽ nói đúng như vậy từ lúc khởi động. Chúng tôi không in giờ mà chúng tôi không có. Bên dưới bạn thấy thiết bị online, client có dây và không dây, và client theo từng mạng. Bạn cũng thấy các thiết bị bảng điều khiển đã mất và các sự kiện mới nhất. WAN mà bảng điều khiển không nói gì thì màu xám và ghi "no liveness reported", không bao giờ màu xanh. Mỗi WAN báo độ trễ có một đường xu hướng cạnh con số. Đó là cùng đường mà các ô thực thể vẽ, từ bộ đệm riêng của HotLoop cho tag đó. Mỗi WAN đang sống cũng có download và upload, mỗi cái một đường xu hướng riêng. Chúng lấy từ bộ đếm của chính gateway, tính bằng Mbit/s hoặc Gbit/s. Quản trị viên thấy **Create the usual alarms** ở cuối thẻ, xem [các báo động khởi đầu](#các-cảnh-báo-khởi-đầu).
- **Map.** Bản đồ chạy từ trái sang phải bắt đầu từ gateway và được bố trí giống nhau mọi lần. Đó là một cây gọn, không có mô phỏng vật lý, nên một lần đọc vẽ một bức tranh và bảng treo tường đứng yên. Các sợi cáp là `downlink_table` của chính bảng điều khiển: switch này cắm vào switch kia chỉ vì bảng điều khiển nói vậy. Thiết bị mà không gì liệt kê là cắm vào đâu thì đứng riêng và ghi "no uplink listed". HotLoop không treo nó vào gateway theo phỏng đoán. Phỏng đoán sẽ sai về việc mạng của PLC đi đâu. Client có dây nằm trên switch và cổng mà bảng điều khiển học được. Client không dây nằm trên AP và SSID của chúng, đếm trong một chip trên thẻ. Bấm vào một thiết bị và mọi thứ không nằm phía sau nó sẽ mờ đi. Bảng bên liệt kê những gì nằm phía sau, client của nó và các dòng trên cây Plant mà nó cấp cho. Đó là các thiết bị HotLoop được liên kết với một client bên dưới, mỗi thiết bị kèm đường dẫn thiết bị mà nó thuộc về. Bản đồ phóng to và di chuyển được. Chụm hai ngón, kéo một ngón, hoặc ctrl-scroll. Thao tác chụm trên trackpad phóng quanh con trỏ, và các nút cộng, trừ và Fit cũng dùng được. Phóng từ toàn bản đồ lên đến tám lần. Đó là SVG thuần nên luôn sắc nét ở mọi tỷ lệ. Vị trí bạn đặt giữ nguyên khi màn hình làm mới. Thao tác kéo kết thúc trên một thiết bị sẽ không chọn nó. **Plant overlay** đặt các thiết bị HotLoop đã liên kết với client vào một khung nét đứt cho mỗi dòng của cây Plant. Khung nằm bên phải mạng và mang đường dẫn của dòng. Mỗi thiết bị có một sợi cáp tới cổng switch mà nó cắm vào. Nó cũng cho biết mạng nói gì về thiết bị (lên, xuống hay không thấy) và HotLoop nói gì. Thiết bị đã liên kết nhưng không thuộc dòng nào nằm trong khung "Not on the Plant tree". Nó vẫn giữ sau khi bạn bật. Hai bảng điều khiển là một bức tranh. Thiết bị của bảng điều khiển khác mà HotLoop đọc được vẽ ở đây với cây con riêng, nét đứt và ghi "separate console". Bảng điều khiển này liệt kê nó như một client có dây. Bản đồ xuất ra SVG cho hồ sơ của site.
- **Devices.** Đó là một bảng, và bạn bấm vào thiết bị để xem mặt trước của nó. Mặt trước vẽ các cổng như bảng điều khiển phía trước. Switch nhỏ có một hàng, còn 24 và 48 cổng có hai hàng, cổng lẻ ở trên cổng chẵn. Xanh là có liên kết, xám là không. Đỏ là cổng đã từng lên rồi xuống, và HotLoop nhớ nó đã lên từ lúc bắt đầu theo dõi. Nét đứt là cổng bị tắt. Biểu tượng tia sét PoE đánh dấu PoE, với số watt trong tooltip và chi tiết của cổng, và một mũi tên đánh dấu uplink. Bấm một cổng để xem ai đang ở trên nó và cái gì đang cắm vào. Bạn cũng thấy chế độ PoE, số watt và lưu lượng, kèm đường xu hướng của những gì nó nhận và gửi. Thiết bị mà bảng điều khiển đã mất thì không hiện số và không có liên kết cổng, vì điều nó nói lần cuối không còn hiện hành.
- **Clients.** Tìm theo tên, MAC hoặc IP, và mỗi client cho thấy nó ở đâu và bảng điều khiển thấy nó lần cuối khi nào. Trên mạng OT nó cho biết đã biết hay lạ, và cho biết thiết bị HotLoop được liên kết với nó. Quản trị viên chấp nhận một client lạ ngay từ dòng.
- **Networks.** Có công tắc OT cho từng mạng và "accept all as they are", những thứ thay đổi bản ghi của HotLoop, không phải bảng điều khiển.
- **WiFi.** Các SSID, mỗi SSID có đang phát hay không, thuộc mạng nào và có bao nhiêu client. Nếu bảng điều khiển không cho tài khoản thấy các mạng không dây của nó, màn hình sẽ nói điều đó thay vì khẳng định là không có mạng nào.

Các route phía sau là `GET /api/unifi/consoles`, `.../overview`, `.../topology`, `.../devices`, `.../wifi` và `.../events`, được ghi trong [HTTP API](/vi/iot/api/).

### Các cảnh báo khởi đầu

Đây là các báo động mà nhà máy muốn có trên mạng của mình trước khi ai phải nghĩ tới. HotLoop tạo chúng từ những gì bảng điều khiển đang có. **Create the usual alarms** trên Overview (hoặc `POST /api/unifi/{id}/starter-alarms`, xem [HTTP API](/vi/iot/api/)) tạo ra:

| Cảnh báo | Trên | Mức ưu tiên | Độ trễ kích hoạt |
|---|---|---|---|
| một thiết bị offline | `d.<mac>.online`, cho mọi switch, AP và gateway đã adopt | 2 | 60 giây, để khởi động lại firmware không gọi ai |
| một uplink down | `p.<mac>.<nn>.up` trên cổng mà mỗi thiết bị cắm vào phía trên của nó | 1 | 10 giây |
| gateway trên WAN dự phòng | `d.<mac>.wan.failover`, cho gateway có hai WAN trở lên | 2 | 30 giây |
| một cổng PoE vượt giới hạn | `p.<mac>.<nn>.poe_w`, chỉ khi bạn đưa ra giới hạn tính bằng watt | 3 | 30 giây |

Chúng là định nghĩa báo động bình thường, nên bạn có thể hoãn, xác nhận, sửa hoặc xóa, và gửi tới Discord. Bấm lại sau khi tiếp nhận thêm thiết bị chỉ thêm phần thiết bị mới. Tag đã có báo động, tạo bằng tay hoặc từ lần bấm trước, được để yên. Báo động PoE lấy ngưỡng do bạn đưa, không phải do HotLoop chọn. Không bảng điều khiển nào chúng tôi đọc cho biết ngân sách của một cổng là bao nhiêu, và con số đoán sẽ thành con số người ta tin. Nút này không tạo "Unknown device on an OT network" hay "a watched client off the network". HotLoop tạo các tag đó khi một mạng được đặt là OT hoặc một thiết bị được theo dõi hoặc liên kết.

## Sự kiện

Websocket sự kiện của bảng điều khiển dùng chung phiên với mọi lệnh gọi khác. Đường dẫn của nó là `/proxy/network/wss/s/<site>/events` trên UniFi OS và `/wss/s/<site>/events` trên ứng dụng tự lưu trữ. Nó không bao giờ tự đăng nhập. Bắt tay bị từ chối với 401 đi qua cùng hạn mức đăng nhập như một lần đọc. HotLoop chờ hết đợt từ chối đăng nhập thay vì thử lại.

**Polling vẫn là sự thật.** Một sự kiện không bao giờ ghi tag, và nó làm những việc sau:

1. Nó vào **logbook** ngay khi đến, kèm câu của chính bộ điều khiển ("Switch[...] was disconnected") và khóa của nó. Switch bị rơi hiện trên dòng thời gian ngay khi xảy ra, không phải khi lần polling sau nhận ra. Nó được ghi dưới switch, access point hoặc gateway mà sự kiện nói tới, không phải dưới thiết bị của chính bảng điều khiển. Bảng điều khiển là cái máy chạy bộ điều khiển, không phải thứ bị rơi. Sự kiện chỉ nêu tên một client được ghi dưới switch hoặc AP mà lần đọc gần nhất đặt nó vào. Bảng điều khiển cho biết ai vào, không cho biết ở đâu. Nếu client mới, nó chờ tối đa ba mươi giây cho lần đọc mà sự kiện vừa yêu cầu. Nếu lần đọc đó không bao giờ có client, sự kiện được ghi dưới bảng điều khiển. Bộ lọc Where của logbook tìm một sự kiện từ phía nhà máy. Bắt đầu từ một thiết bị HotLoop đã liên kết với client của nó, hoặc từ switch mà bảng điều khiển đặt client đó vào. Bạn cũng có thể bắt đầu từ mọi switch giữa đó và gateway theo downlink table của chính bảng điều khiển. Một switch bị rơi nằm trên dòng thời gian của mọi dòng nó cấp cho và không nằm trên dòng nào nó không cấp. Yêu cầu chính bảng điều khiển vẫn hoạt động như mọi khi. Nhật ký hệ thống theo `subject` bằng id của bảng điều khiển trả về mọi sự kiện của bảng điều khiển đó, kể cả các sự kiện theo từng switch. Logbook cũng vậy, khi bảng điều khiển nằm trong số thiết bị thuộc phạm vi.
2. Nó vào nhật ký mà Overview hiển thị và vào `site.last_event` và `d.<mac>.last_event`. Tự động hóa có thể kích hoạt theo một trong hai.
3. Nó yêu cầu lần đọc kế tiếp ngay. Mức sàn của lần đọc là mười giây, và một sự kiện rút xuống năm. Nhờ vậy tag và thực thể bắt kịp trong lần polling tới, không phải chậm tới mười giây. WiFi bận rộn gửi một sự kiện cho mỗi điện thoại đi ngang. Bảng điều khiển không bị đọc cho từng cái.

Bộ điều khiển gắn cờ các sự kiện có nghĩa là có gì đó sai (`is_negative`), và đó là cảnh báo trong logbook. Switch mất liên lạc là một trường hợp, còn client ngắt kết nối thì không. Mọi thứ còn lại là thông tin, kể cả những khóa HotLoop chưa từng thấy.

**Websocket chết chỉ tốn tốc độ, không bao giờ tốn độ đúng.** Nó kết nối lại với backoff từ hai giây đến một phút, và nó gửi ping. Luồng không trả lời gì trong 90 giây là luồng chết, bất kể mạng nói gì, nên HotLoop đóng và mở lại. Khi nó đang ngừng, `site.events_live` đọc 0 và Overview ghi "polling only" kèm lý do. Polling vẫn chạy đúng như trước.
## Ổ cắm của PDU SmartPower

Một SmartPower PDU được tiếp nhận vào Network Application như mọi thiết bị. `outlet_table` của nó tạo các tag cho ổ cắm, trong cùng thiết bị. Một ổ cắm là `o.<mac>.<nn>.…`:

| Tag | Ghi | Nó là gì |
|---|---|---|
| `o.<mac>.<nn>.on` | `true` hoặc `false` | Rơ-le của ổ cắm. Ghi vào nó sẽ chuyển ổ cắm: toàn bộ mảng `outlet_overrides` của PDU được đọc trước và gửi lại cùng một thay đổi (PUT của console thay thế cả mảng, nên nếu không tên của một ổ cắm sẽ bị mất). |
| `o.<mac>.<nn>.cycle` | `true` | Tắt ổ cắm, chờ năm giây, rồi bật lại. Ổ cắm luôn được bật lại, kể cả khi yêu cầu bị hủy giữa chừng. Tối đa một lần trong 15 phút, cùng khoảng nghỉ mà chu kỳ cấp điện của một cổng có, được giữ theo cùng cách. Đọc ra 0. |
| `o.<mac>.<nn>.power_w`, `.current_a`, `.voltage_v`, `.pf` | | Những gì ổ cắm đo được. |
| `d.<mac>.pdu_power_w` | | Tổng mức tiêu thụ của PDU, đưa vào phần việc về năng lượng. |

Một ổ cắm có thể là một cỗ máy. Vì vậy ở đây không có gì bật tắt ổ cắm trừ khi có người đã kích hoạt tag đó, và mọi lệnh ghi đều đi qua cổng ghi. Chu trình riêng của ổ cắm (tự phục hồi của PDU, `cycle_enabled`) không bị đụng tới. Các bài kiểm thử PDU chạy với bảng điều khiển có giữ trạng thái và nhận PUT. Bảng điều khiển chỉ biết bảng ổ cắm của PDU từ chính gói inform của thiết bị, nên các bài kiểm thử cung cấp nó theo cách đó.

## UniFi Protect

Một thiết bị riêng với giao thức `unifi-protect`, vì Protect có API và khóa riêng. Xem [Native drivers](/vi/iot/protocols/#unifi-protect) để biết tag, sự kiện và lệnh ghi. Integration API là API mà bảng điều khiển có tài liệu (`/proxy/protect/integration/v1`, khóa trong header `X-API-KEY`). Bạn tạo khóa ở trang Integrations của bảng điều khiển. Bạn có thể thu hồi riêng khóa này, và việc đó không đụng tới tài khoản đăng nhập Network. Chứng chỉ được ghim như với thiết bị Network. Chuyển động camera cần websocket sự kiện: khi nó ngừng, chuyển động camera đọc là xấu và `site.events_live` đọc 0. Trạng thái riêng của các cảm biến nằm trên bản ghi REST và vẫn tốt.

## UniFi Access

Đó là một thiết bị riêng, giao thức `unifi-access`, với API token và cổng 12445 (xem [Native drivers](/vi/iot/protocols/#unifi-access)). Mở khóa là một lệnh ghi như mọi lệnh ghi khác. Một người kích hoạt `door.<id>.unlock`, và Safe writes cùng nhật ký kiểm toán áp dụng, dù từ màn hình, tự động hóa hay MCP.

## Nó đã được chạy thử với những gì

Trình điều khiển UniFi và các màn hình đã được chạy với UniFi Network Application và bảng điều khiển UniFi OS thật, chỉ đọc bằng tài khoản View Only, và trên phần cứng thật vào 2026-11-17: lần đăng nhập và phiên duy nhất của nó, các tag thiết bị, cổng, PoE, WAN và client, luồng sự kiện trực tiếp, và các màn hình xây dựng trên chúng.

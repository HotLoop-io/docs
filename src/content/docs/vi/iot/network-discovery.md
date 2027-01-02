---
title: "Phát hiện mạng"
description: "HotLoop lắng nghe bằng mDNS, SSDP và DHCP rồi hiển thị những gì có trên mạng nhà máy, và không gửi gì trừ khi bạn chỉ định một mạng để thăm dò."
---

Thiết bị ai đó cắm vào rồi quên là thứ cắn bạn lúc ba giờ sáng. HotLoop lắng nghe mạng nhà máy và cho bạn biết có gì trên đó:

* Nút ESPHome ngoài sân.
* Chiếc Shelly trên máy nén.
* Máy chủ OPC UA ở dây chuyền 3.
* Hộp UPnP mà không ai nhớ.
* Thứ vừa xin một địa chỉ.

Mỗi cái hiện ở Devices, Discovered, dưới các thiết bị đã tự thông báo qua MQTT ([MQTT discovery](/vi/iot/mqtt-discovery/)). Nó đi kèm thông tin nó là gì và HotLoop nói chuyện với nó ra sao.

Rồi một người quyết định. Không gì nghe được trên mạng tự được thêm vào, và không gì bao giờ được kích hoạt.

## Nghe, đừng quét: HotLoop không gửi gì cho đến khi bạn liệt kê một mạng

Trên mạng OT bạn đọc, bạn không quét. Quét cổng đã làm sập hơn một PLC đã trả lời một gói mà nó không ngờ tới. "Chỉ là khám phá thôi" chẳng an ủi được lúc ba giờ sáng. Vì vậy theo mặc định HotLoop không gửi gì cả:

* **mDNS** (bật): thiết bị thông báo dịch vụ của chúng khi khởi động. Mọi câu trả lời cho câu hỏi của bất kỳ ai đều được multicast tới cả phân đoạn. Điện thoại mở một ứng dụng hay laptop tìm máy in sẽ hỏi, và HotLoop nghe lỏm.
* **SSDP** (bật): thiết bị UPnP multicast `NOTIFY ssdp:alive` khi tham gia và vài phút một lần sau đó. HotLoop cũng nghe lỏm những cái này.
* **DHCP** (tắt, xem bên dưới): thiết bị tham gia mạng phát broadcast một yêu cầu địa chỉ. Yêu cầu mang MAC của nó và thường cả tên.

Hỏi là **probing**. Việc triển khai bật nó theo từng mạng, và một nút không bao giờ làm việc đó:

| Biến | Mặc định | <span class="sr-only">Chi tiết</span> |
|---|---|---|
| `HOTLOOP_NETDISC_MDNS` | `true` | lắng nghe mDNS |
| `HOTLOOP_NETDISC_SSDP` | `true` | lắng nghe SSDP |
| `HOTLOOP_NETDISC_DHCP` | `false` | lắng nghe các yêu cầu DHCP trên UDP 67 |
| `HOTLOOP_NETDISC_PROBE_NETWORKS` | trống | các mạng được bật thăm dò, dưới dạng CIDR: `10.20.0.0/24,192.168.7.0/24` |
| `HOTLOOP_NETDISC_PROBE_INTERVAL` | `15m` | tần suất chạy thăm dò ở đó |

Trên một mạng đã liệt kê, một probe làm bốn việc:

* Nó gửi câu hỏi mDNS cho mọi loại dịch vụ, gồm cả các loại mà HotLoop có tên.
* Nó hỏi lại về từng loại đã xuất hiện.
* Nó gửi một `M-SEARCH` SSDP.
* Nó đọc mô tả của từng thiết bị UPnP (tên, hãng và model) từ chính thiết bị.

Trên mọi mạng khác nó không gửi gì, và nút Probe now bị từ chối khi chưa liệt kê mạng nào. Hãy liệt kê đúng những mạng bạn muốn. Một /8 là 16 triệu địa chỉ, và HotLoop sẽ hỏi trên đó nếu bạn bảo nó làm.

## Nó biết giao tiếp với những gì

| Nghe thấy | Đó là | Khi chấp nhận |
|---|---|---|
| mDNS `_opcua-tcp._tcp` | một máy chủ OPC UA (OPC 10000-12 Phụ lục C: endpoint là địa chỉ và cổng của SRV cộng với `path` của TXT) | tạo một thiết bị OPC UA tại endpoint đó, ban đầu ẩn danh và không bảo mật, không có tag. Duyệt nó bằng Discover tags và đặt bảo mật trước khi nó mang bất cứ thứ gì quan trọng |
| mDNS `_shelly._tcp`, hoặc `_http._tcp` có `gen` | một Shelly, Gen2 trở lên (các `gen`, `app` và `ver` trong TXT của nó) | tạo một thiết bị HTTP đọc `http://<it>/rpc/Shelly.GetStatus`, lệnh gọi trạng thái riêng của Shelly, chỉ đọc, không có tag. Discover tags liệt kê mọi giá trị. Shelly bật đăng nhập cần xác thực digest, thứ mà trình điều khiển HTTP không làm |
| mDNS `_esphomelib._tcp` | một nút ESPHome (TXT của nó: `friendly_name`, `version`, `mac`, `platform`, `board`, `network`) | ghi nhận là đã biết và không tạo gì. HotLoop đọc ESPHome qua MQTT: hãy cho nút một khối `mqtt:` trỏ tới broker của HotLoop thì nó tự thông báo, và thẻ sẽ nói điều đó (khớp theo MAC) |
| mDNS `_mqtt._tcp` | một broker MQTT | ghi nhận. Thêm nó trong Settings, MQTT để nghe những gì được thông báo trên đó |
| mDNS `_http._tcp`, mọi thứ khác | một trang web, hoặc một dịch vụ mà HotLoop không có từ để gọi | ghi nhận |
| SSDP | một thiết bị UPnP, theo uuid của nó: các loại thiết bị, `SERVER` và, khi bật thăm dò, mô tả của nó | ghi nhận |
| DHCP | một thiết bị xin địa chỉ: MAC, tên máy, lớp nhà cung cấp | ghi nhận |
| tìm kiếm UDP trên cổng 48899 (khi bật thăm dò) | một máy chủ nối tiếp: USR IoT USR-W610 (từ khóa `www.usr.cn`, trả lời bằng IP, MAC, MID và phiên bản, theo Search in LAN trong sổ tay USR-W610) hoặc một mô-đun Hi-Flying như Elfin EW11 (`HF-A11ASSISTHREAD`, trả lời `ip,mac,model`, như cách tính năng khám phá của các dự án khác dùng) | ghi nhận nó và không tạo thiết bị: HotLoop không thể biết đường nối tiếp của bộ chuyển đổi đang nối với gì. Thẻ cho biết cách thêm thiết bị (giao thức `serialdef`, địa chỉ `tcp://` hoặc `rfc2217://` và định nghĩa của thiết bị, xem [Thiết bị nối tiếp và văn bản](/vi/iot/serial-protocols/)) |

"Ghi lại" vẫn đáng một cú nhấp. Trên mạng nhà máy, mọi hộp nên là hộp mà ai đó biết. Một phát hiện được chấp nhận là một quyết định có tên và thời điểm. Thứ lạ kế tiếp sẽ nổi bật.

Một thẻ cho biết khi nào hai phát hiện là cùng một hộp. Ví dụ là MAC mDNS của nút ESPHome và thông báo MQTT của nó. Ví dụ khác là một yêu cầu DHCP và một host mDNS trên cùng địa chỉ.

Chấp nhận không kích hoạt gì. Thiết bị mà việc chấp nhận tạo ra không có tag cho đến khi ai đó chọn. Mọi điểm trên nó chỉ đọc cho đến khi ai đó kích hoạt trong trình soạn tag. Việc kích hoạt đi qua cùng Safe writes như mọi thứ khác. Địa chỉ trong đề xuất đến từ thông báo của chính thiết bị. Hộp thoại chấp nhận hiển thị nó, để bạn kiểm tra đúng là hộp bạn nghĩ.

**Ignore** ẩn một phát hiện và giữ nó ẩn khi nghe lại. **Un-ignore** đưa nó trở lại.

## Mọi gói đều không đáng tin, nên mọi chuỗi đều được làm sạch

Ai đưa được một gói lên phân đoạn mạng cũng có thể tự xưng là bất cứ gì. Vì vậy HotLoop coi tất cả là không đáng tin:

* Mọi chuỗi bị cắt ngắn và bị bỏ ký tự điều khiển. Màn hình đặt nó lên trang dưới dạng văn bản, không bao giờ là HTML.
* Mô tả UPnP chỉ được đọc từ địa chỉ mà thông báo đến từ đó. Nó chỉ được đọc trên mạng probe, không bao giờ qua chuyển hướng, và không bao giờ quá 64 KiB. Một `NOTIFY` giả trỏ `LOCATION` vào trang web của PLC, hoặc vào chính HotLoop, sẽ không lấy được gì.
* Mỗi trình lắng nghe nhận 500 datagram mỗi giây và bỏ và đếm phần còn lại.
* Bản ghi giữ 1.024 phát hiện. Những cái mới vượt mức đó bị bỏ và được đếm cho đến khi ai đó xử lý bớt, và màn hình nói vậy.
* Câu hỏi trên dây là câu hỏi của ai đó, không phải thông báo. Những câu trả lời đã biết mà nó mang là niềm tin của bên hỏi, và không làm gì từ chúng.

## HotLoop phải nằm trên phân đoạn nhà máy mới nghe được gì

Multicast và broadcast không đi qua router, NAT hay mạng container. HotLoop nghe phân đoạn nó đang ở, và không gì khác:

* **Hộp trên mạng nhà máy** (binary, hoặc Podman với `--network host`) nghe tất cả.
* **Kubernetes với mạng pod** không nghe gì từ nhà máy. Màn hình Discovered hiện các giao diện mà nó đang lắng nghe, đó là cách bạn biết. Cho pod `hostNetwork: true`, hoặc một giao diện thứ hai trên phân đoạn nhà máy, và nó nghe được nhà máy. Giao diện thứ hai là Multus với macvlan. Chart không làm cả hai giúp bạn. Đặt pod lên mạng của host là quyết định về node chứ không phải mặc định.

mDNS (5353) và SSDP (1900) là cổng thường trên 1024, nên không cần đặc quyền. HotLoop dùng chung chúng với bất cứ gì đang giữ, kể cả avahi-daemon trên host.

## DHCP cần hai thứ mà container không có theo mặc định

Lắng nghe DHCP là khả thi, và nó tắt theo mặc định vì cần hai thứ:

1. **Broadcast của nhà máy.** Yêu cầu DHCP đi tới 255.255.255.255, nên HotLoop phải ở trên phân đoạn. Nghĩa là mạng host hoặc một giao diện trên đó, như ở trên.
2. **Cổng UDP 67**, thấp hơn 1024. Image của HotLoop chạy với uid 65532. Hoặc cấp cho binary `CAP_NET_BIND_SERVICE` bằng `setcap cap_net_bind_service=+ep /hotloop`. Hoặc đặt `net.ipv4.ip_unprivileged_port_start` của host là 67 hoặc thấp hơn. Trong Kubernetes, thêm `NET_BIND_SERVICE` vào capability của container không root không tự làm nó có hiệu lực. Capability của tệp hoặc sysctl mới làm được.

HotLoop không bao giờ cần raw socket hay container đặc quyền. Một socket UDP thường ở cổng 67 nhận các broadcast. Nó không bao giờ trả lời, không bao giờ đề nghị địa chỉ và không bao giờ gửi một byte. Nó dùng chung cổng, nên máy chủ DHCP trên cùng host cũng dùng chung sẽ vẫn chạy. Máy chủ giữ riêng cổng làm trình lắng nghe của HotLoop thất bại. Màn hình nói vì sao, và máy chủ không bị đụng tới.

Lắng nghe DHCP không thấy các lần gia hạn, vốn đi unicast tới máy chủ. HotLoop nghe thiết bị khi nó tham gia, và không phải mỗi giờ sau đó.

## Nhiều replica dùng chung một trình lắng nghe

Chỉ replica giữ khóa khám phá mạng mới lắng nghe và probe. Các replica khác thử lại mỗi 30 giây, nên một cái sẽ tiếp quản nếu bên giữ khóa đi mất. Hai bên cùng probe sẽ hỏi mỗi thiết bị hai lần.

## Bản sao lưu giữ ai đã chấp nhận hay bỏ qua cái gì

`net_finds` và `net_finds_adapters` nằm trong mọi bản sao lưu, và các serial server có bảng riêng. Cả hai giữ những gì đã nghe, và ai chấp nhận hay bỏ qua cái gì. Các quyết định là phần mà mạng sẽ không nói lại.

## Khám phá đã chạy trên mạng thật với các bên thông báo thật

Khám phá đã chạy trên mạng thật với các bên thông báo thật. Các bên thông báo là nút ESPHome, Shelly và OPC UA, một máy chủ media UPnP và các client DHCP. Nó cũng đã chạy trên bare metal, ngày 2026-11-17.

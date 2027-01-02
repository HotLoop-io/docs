---
title: "Gateway PLC, historian PLC và historian MQTT"
description: "Giữ mọi số đo với historian PLC và MQTT trong một thiết bị, cùng quản lý báo động ISA-18.2 và cổng PLC với hai mươi mốt trình điều khiển gốc."
sidebar:
  label: "Tổng quan"
---

:::note[{{hotloop}} đã ra mắt]
Bốn sản phẩm ra từ một tag: [IoT](/vi/iot/overview/), [Edge](/vi/edge/overview/), Gateway và [Relay](/vi/relay/overview/), mỗi sản phẩm có image và chart riêng. Cả bốn được build cho amd64 và arm64 ở {{hotloop}}. Ba sản phẩm nhỏ còn được build cho arm/v7. Gateway giữ `ghcr.io/hotloop-io/hotloop:{{hotloop}}` và chart `hotloop` từ `https://hotloop.io/hotloop`, và cả hai đều tải về không cần đăng nhập. [Cài Gateway](/vi/gateway/install/).

Nâng cấp giữ nguyên dữ liệu của bạn, và con đường phụ thuộc vào điểm bạn xuất phát. Từ 4.18.11 đó là một lệnh `helm upgrade`, và agent có thể ghi sau đó, nên hãy đọc hai điều thay đổi. Từ 4.17.0 đó là một lệnh `helm upgrade` thông thường. Bỏ `--reuse-values`, vì một vài giá trị mặc định đã đổi. Từ 4.16.0 hoặc 4.3.1 bạn đi qua 4.17.0 trước. [Hãy đọc trang nâng cấp trước](/vi/gateway/upgrading/) và bạn biết ngay tại đây điều mà một lần triển khai bị kẹt sẽ cho bạn biết.
:::

Một historian, một máy chủ báo động, một bộ máy quy tắc và một đống mã kết nối là bốn hệ thống với bốn nhịp khác nhau, và bạn mất cả đêm để tìm xem cái nào đã dừng. HotLoop Gateway thay tất cả bằng một chart. Nó thăm dò PLC và máy chủ bằng giao thức của chính chúng và giữ mọi số đo cùng chất lượng trong một historian. Nó phát báo động ISA-18.2 gọi điện thoại của bạn, chạy tự động hóa trên toàn bộ dữ liệu và trao cả nhà máy cho các agent qua MCP. Một điểm lắp đặt chỉ chạy Gateway và cơ sở dữ liệu của nó, không gì khác.

Gateway cũng có thể ra lệnh cho thiết bị, nên mọi giá trị gửi tới một thiết bị đều đi qua [một cổng ghi](/vi/gateway/write-gate/). Mọi tag ở chế độ chỉ đọc cho đến khi có người kích hoạt. Giá trị ngoài khoảng bị từ chối thay vì bị cắt. Mọi lần thử đều được kiểm toán trước khi chạm tới dây, kể cả bị từ chối.

Nó được viết bằng Go từ đầu, là một tệp nhị phân tĩnh trên nền distroless, không có sidecar và không có trình thông dịch. Nó chạy bằng người dùng không phải root, đã bỏ mọi capability, trên hệ thống tệp gốc chỉ đọc.

## Giữ lịch sử PLC cạnh máy bằng phần mềm historian công nghiệp

Lịch sử nên nằm cạnh PLC, nên phần mềm historian công nghiệp bên trong Gateway lưu mọi số đo cùng chất lượng của nó. Bạn không cần khóa bản quyền và không cần máy chủ riêng, và cờ chất lượng cho biết nên tin giá trị nào. [Cài HotLoop miễn phí và bắt đầu ghi](/vi/iot/install/).

## Ghi mọi chủ đề MQTT và mọi sự kiện báo động trong cùng một thiết bị

Historian MQTT lưu mọi chủ đề. Quản lý báo động ISA-18.2 giữ mọi sự kiện trong bản ghi, nên việc quản lý báo động không còn nằm trong bảng tính. Phần mềm quản lý báo động công nghiệp giữ bản ghi đó là một phần của cùng thiết bị. [Tải HotLoop](/vi/iot/install/) và bắt đầu ghi.

## Bắt đầu với trang phù hợp với công việc của bạn

Các trang này đúng với {{hotloop}} và với mọi bản phát hành lùi về 4.16.0:

- [Cài đặt](/vi/gateway/install/) bao gồm Helm từ chart đã công bố hoặc Podman Quadlet trên một thiết bị. Nó cũng bao gồm khóa cần sao lưu và vài giá trị cần đặt trước khi một nhà máy thật nhìn thấy nó.
- [Nâng cấp](/vi/gateway/upgrading/) là quy trình giữ nguyên dữ liệu từ 4.17.0, 4.16.0 hoặc 4.3.1. Nó liệt kê mọi thay đổi API mà một script sẽ vấp phải.
- [Cổng ghi](/vi/gateway/write-gate/) liệt kê mọi bước kiểm tra giữa một yêu cầu và một cỗ máy, theo thứ tự mã chạy chúng, và mỗi lần từ chối trả lời gì.
- [Trình điều khiển gốc](/vi/iot/protocols/) liệt kê cả hai mươi mốt trình điều khiển, và tám giao thức nữa đi vào qua chế độ gateway.
- [Tự động hóa](/vi/iot/automations/) bao gồm trình kích hoạt, điều kiện và hành động. Nó cũng giải thích vì sao một quy tắc được biên dịch khi bạn lưu chứ không phải khi nó kích hoạt lúc 3 giờ sáng.
- [Truy cập cho tác tử](/vi/iot/mcp/) là Gateway làm máy chủ và máy khách MCP, và cách một Gateway đọc mọi địa điểm.

Mới trong 4.19.4, không có trong 4.18.11:

- Agent ghi qua cùng cổng với màn hình (MCP bật ở mọi sản phẩm, và điểm cuối luôn có token).
- Giá trị ghi vào một tag có tỉ lệ đi vào thanh ghi đúng như bạn định.
- Runtime CODESYS được đọc theo tên trong Symbol Configuration của nó.
- Luồng sự kiện Kafka tham gia vào các đích của historian.
- OPC UA PubSub qua UADP đăng ký và xuất bản, và `hostNetwork` là một thiết lập của chart.

4.19.5 là bản build đa kiến trúc của nó. 4.19.8 thêm một bản sửa Logbook và bộ chọn tag tìm trong toàn nhà máy. [Ghi chú phát hành](/vi/releases/hotloop-4-19-4/) nói mỗi bản mang lại gì và tốn gì.

Mới trong 4.18.11, không có trong 4.18.10: cơ sở dữ liệu là PostgreSQL 17 với lần nâng cấp tự chạy. SNMP và BACnet/IP đi vào qua một luồng tích hợp. Bạn cũng có đăng nhập kiosk có khóa, leo thang báo động và giao diện cài được lên điện thoại. [Ghi chú phát hành](/vi/releases/hotloop-4-18-11/) nói mỗi bản mang lại gì và tốn gì.

Mới trong 4.18.10, không có trong 4.17.0: dòng bốn sản phẩm và quyền chọn cơ sở dữ liệu. Bạn cũng có MQTT, phát hiện mạng, đích của historian và thiết bị tự cập nhật. [Ghi chú phát hành](/vi/releases/hotloop-4-18-10/) nói mỗi bản mang lại gì.

Mới trong 4.17.0, không có trong 4.16.0:

- [Công thức](/vi/iot/recipes/), [Script](/vi/iot/scripts/), [Blueprint](/vi/iot/blueprints/), [Trợ thủ](/vi/iot/helpers/), [Nhật ký](/vi/iot/logbook/) và [UniFi Network](/vi/iot/unifi/). [Ghi chú phát hành](/vi/releases/hotloop-4-17-0/) nói rõ mỗi thay đổi mang lại gì.

## Mọi số đo, báo động và thực thể đều giữ nguyên ý nghĩa

**Historian.** Gateway dùng TimescaleDB theo mặc định (trên PostgreSQL 17 từ 4.18.11), và PostgreSQL thường hoặc tệp SQLite cũng dùng được, vì [cơ sở dữ liệu là một thiết lập](/vi/releases/hotloop-4-18-10/). Bảng lịch sử là hypertable khi có tiện ích mở rộng và được phân vùng theo khoảng gốc khi không có, nên PostgreSQL thường chạy được thay vì lỗi. Đặt vùng chết cho mỗi tag. Một cảm biến dao động ở bit cuối cùng sẽ ghi một hàng mỗi lần quét, và một nghìn tag đọc mỗi giây là khoảng 86 triệu hàng mỗi ngày.

**Báo động.** Gateway theo ISA-18.2, gồm cả trạng thái mà hầu hết hệ thống tự chế bỏ sót: `rtn-unack`, một báo động tự hết trước khi ai kịp thấy. Đã xác nhận và đã trở về bình thường là hai trục riêng. Lần kích hoạt thoáng qua lúc 03:00 vẫn còn trong danh sách khi ca sáng bước vào, thay vì biến mất không ai thấy. Vùng chết bất đối xứng và độ trễ bật tắt giữ cho một giá trị sát ngưỡng không làm danh sách nhấp nháy thành nhiễu mà không ai đọc. Tạm hoãn tối đa 24 giờ, vì tạm hoãn không có hồi kết là một sự ức chế mà không ai ghi lại.

**Chất lượng.** Mỗi số đo mang nhãn tốt, không chắc hoặc xấu, và xấu nghĩa là giá trị không biết, không bao giờ là không. Báo động giữ nguyên trạng thái khi gặp số đo xấu thay vì đánh giá nó, nên một thiết bị đo chết hiện ra là thiết bị đo chết chứ không phải nhiễu loạn quy trình. Xu hướng và báo cáo chỉ tổng hợp các số đo tốt và đếm phần đã bỏ ra. Một khoảng thời gian không có số đo tốt nào thì không có giá trị nào cả. Không là một số đo (van đóng, lưu lượng bằng không), và số này không ai đo.

**Thực thể.** Bạn làm việc với bơm cấp, không phải thanh ghi 40001. Mỗi tag có một thực thể miễn phí. Một động cơ, van hay vòng PID là một thực thể dựng từ các tag thực sự tạo nên nó, và tất cả treo trên một cây nhà máy ISA-95. Quy tắc, màn hình và agent đọc như nhà máy chứ không phải như bản đồ thanh ghi. Động cơ đang chạy khi tiếp điểm chạy của nó nói vậy, không bao giờ vì chúng tôi bảo nó khởi động.

**Gửi cảnh báo.** Gateway gửi qua ntfy, Gotify, Discord, webhook và email. Bấm Xác nhận trên điện thoại và báo động được xác nhận trong Gateway, qua một liên kết đã ký, có hạn và chỉ dùng được một lần. Bot Discord đã được thử với một bản thay thế áp dụng giao thức được ghi tài liệu của Discord.

## Vận hành nhà máy từ những màn hình nói đúng sự thật

**Board** là màn hình được để trên tường. Các tag được ghim là đồng hồ với giới hạn báo động vẽ đúng chỗ chúng thực sự rơi trên cung, và một phút lịch sử gần nhất bên dưới. Bố cục được lưu cùng nhà máy chứ không lưu trong trình duyệt, nên PC bảng điều khiển ngoài xưởng và laptop ở văn phòng hiện cùng một bảng.

**Thực thể** là nhà máy như mọi người vẫn nói, mỗi thứ nằm dưới vị trí của nó trên cây. Chất lượng được vẽ trước giá trị. Một số đo xấu hiện giá trị tốt cuối cùng của nó bằng màu xám và gạch chéo, nên không thứ gì bạn không thể tin lại trông như thứ bạn tin được. Một người vận hành tin vào con số cũ là cách một bể bị tràn. **Nhà máy** là trình soạn thảo cây.

**Tổng quan, Thiết bị, Tag, Xu hướng, Báo động, Tự động hóa và Giao thức** là các màn hình làm việc. 4.17.0 thêm bốn màn hình: **Nhật ký** là dòng thời gian, **Script** chạy các chuỗi có tên với một biểu mẫu cho các trường của chúng, **Công thức điểm đặt** áp một bộ giá trị đặt và cho thấy chính xác những gì đã gửi đi (giá trị không đọc ngược lại được hiện màu hổ phách, không bao giờ màu xanh), và **Blueprint quy tắc** biến một quy tắc có chỗ trống thành quy tắc thật, với **Kiểm tra trước** cho thấy nó sẽ làm gì trước khi nó tồn tại. Từ 4.18.10, **Thiết bị** cũng liệt kê những gì khám phá tìm thấy, chỉ đọc cho đến khi quản trị viên chấp nhận. **Địa điểm** đọc xuyên nhiều nhà máy, và một địa điểm không phản hồi được hiện là không truy cập được, kèm lý do, và bị loại khỏi phần tổng hợp. Tính một nhà máy không với tới được là không có báo động nào chính là cách một trụ sở quyết định mọi thứ vẫn ổn vào đêm tệ nhất trong năm.

**Thiết lập** cho thấy Gateway thực sự đang chạy với gì: mọi thiết lập, giá trị hiệu lực của nó và nó đến từ cơ sở dữ liệu, biến môi trường hay mặc định. Khi nó làm điều bạn không ngờ, đây là nơi bạn tìm ra lý do. Các công tắc an toàn ở đó chỉ đọc, vì quyền kiểm soát chính về việc tiến trình này có được ra lệnh cho thiết bị hay không nằm ngoài phiên trình duyệt phát ra các lệnh ghi.

## Bắt đầu nhỏ và lớn lên tới Gateway mà không phải làm lại

HotLoop là một cơ sở mã phát hành thành bốn sản phẩm, tất cả ra cùng nhau từ một tag: IoT, Edge, Gateway và Relay. Gateway là đỉnh của dòng sản phẩm. Nó có mọi thứ của IoT và Edge, cộng quản lý đội thiết bị, tổng hợp nhiều điểm và báo cáo theo lịch. Tính năng phân chia các sản phẩm, nhưng giao thức thì không bao giờ. Mọi sản phẩm nói mọi giao thức chúng tôi có, nên không ai phải mua bậc cao hơn để đọc PLC trên bàn thử của mình. Cài Gateway và một chart thay thế historian, máy chủ báo động, bộ máy quy tắc và mã kết nối. [Dòng sản phẩm](/vi/products/) nói mỗi sản phẩm có gì.

Cả bốn có thể cài ngay hôm nay, tất cả ở {{hotloop}}. Relay có image và chart riêng, khoảng 20 MB so với 70 MB của Gateway, không có cơ sở dữ liệu và không có giao diện. Quản lý đội thiết bị của Gateway theo dõi và ra lệnh cho mọi Relay đã đăng ký qua API và MCP (`/api/fleet`).

Dùng ở nhà máy? [Dùng HotLoop trong doanh nghiệp](/vi/business/) nói về giấy phép và cách liên hệ với chúng tôi.

## Xem mỗi bản phát hành đã mang lại gì

Mỗi bản phát hành có ghi chú riêng, và ghi chú gom chi tiết vào một chỗ.

- [4.25.0](/vi/releases/hotloop-4-25-0/): một dự án Ignition Perspective được đưa sang thành Glass điều hành dây chuyền, các mức bảo mật quyết định ai được cho thiết bị nào ghi, máy chủ OPC UA nhận lệnh ghi qua Safe writes, bản sao lưu được khôi phục trên Gateway đang chạy và khóa OPC UA PubSub tự xoay. Bản build này chỉ có amd64, và 4.25.1 là bước nhỏ build các image arm.
- [4.24.6](/vi/releases/hotloop-4-24-6/): mỗi tính năng có một tên duy nhất trong menu, trên các màn hình và trong văn bản trợ giúp, bằng cả mười bốn ngôn ngữ. Bản dựng này chỉ dành cho amd64, và 4.24.7 là bước nhỏ dựng các image arm.
- [4.24.0](/vi/releases/hotloop-4-24-0/): màn hình là P&ID, với bồn chứa, bơm và van nối bằng các đường ống tự dò đường đi theo góc vuông, mang một môi chất và dò lại đường khi một ký hiệu được di chuyển; báo động riêng của một PLC CODESYS hiện trong danh sách báo động và một lần xác nhận được gửi về PLC; một lần chạy script luôn kết thúc, và volume dữ liệu của máy luôn đọc được. Bản dựng này chỉ dành cho amd64, và phiên bản tiếp theo là bước nhỏ dựng các image arm.
- [4.23.6](/vi/releases/hotloop-4-23-6/): UniFi Protect, Access và ổ cắm của PDU, một thiết bị Shelly, bảo mật và siêu dữ liệu của OPC UA PubSub, một thiết bị Modbus im lặng bị đọc lỗi ở mọi điểm, và các tính năng đã hoàn thiện bật từ lần khởi động đầu tiên, với các kênh báo động và edge publisher chờ một đích trong Cài đặt. Nó mang cả thay đổi của 4.23.4 và 4.23.5, vì cả hai chưa từng được phát hành. Bản dựng này chỉ dành cho amd64, và phiên bản tiếp theo là bước nhỏ dựng các image arm.
- [4.23.3](/vi/releases/hotloop-4-23-3/): mọi ký hiệu trên mọi màn hình đều có thể được hiển thị và tô màu bằng một quy tắc trên một tag, và một màn hình WebVisu giữ việc ẩn và màu báo động của nó khi được chuyển sang. Bản dựng này chỉ dành cho amd64.
- [4.23.2](/vi/releases/hotloop-4-23-2/): một hình hiển thị CODESYS được nhập thành màn hình, máy báo cáo tình trạng của chính nó lên bảng điều khiển EmberNET qua một tài khoản chỉ đọc được và không làm gì khác, và một đồng hồ điện có thể mang phí công suất cực đại. Bản dựng này chỉ dành cho amd64, và phiên bản tiếp theo là bước nhỏ dựng các image arm.
- [4.23.1](/vi/releases/hotloop-4-23-1/): trạm thời tiết và đồng hồ đo điện, giao diện web thêm mười ba ngôn ngữ, bảng điều khiển xuất ra tệp và nhập vào bản cài khác, và những lệnh đầu tiên tới một bảng điều khiển UniFi. 4.23.0 đã được gắn tag và chưa bao giờ được công bố, nên bản phát hành này mang những gì ghi chú của nó liệt kê. Bản build này chỉ có amd64.
- [4.22.1](/vi/releases/hotloop-4-22-1/): bản build đa kiến trúc của 4.22.0, không đổi gì ở sản phẩm.
- [4.22.0](/vi/releases/hotloop-4-22-0/): trang bảng điều khiển lấp đầy màn hình từ mép này sang mép kia ở mọi kích thước, màn hình Báo động nhập tệp Export Alarms của CODESYS, và các thiết bị OPC UA PubSub trên cùng địa chỉ và cổng dùng chung một socket. Bản build này chỉ có amd64, và 4.22.1 là bản nhỏ build các image arm.
- [4.21.1](/vi/releases/hotloop-4-21-1/): bản build đa kiến trúc của 4.21.0, không đổi gì ở sản phẩm.
- [4.21.0](/vi/releases/hotloop-4-21-0/): một máy khách có thể đăng nhập vào máy chủ OPC UA bằng chứng chỉ X.509 mà quản trị viên đã gắn cho một người dùng (tắt cho đến khi đặt `HOTLOOP_OPCUA_SERVER_ALLOW_X509=true`), mật khẩu OPC UA dài 65 đến 72 byte đăng nhập được, và các chính sách bảo mật lỗi thời `Basic128Rsa15` và `Basic256` tắt theo mặc định, cả khi nâng cấp (`HOTLOOP_OPCUA_SERVER_ALLOW_DEPRECATED_POLICIES=true` bật lại cho máy khách cũ). Phần nhập báo động của CODESYS đọc một báo động Outside range thành lo và hi. Một migration, 0027, chỉ thêm một bảng.
- [4.20.2](/vi/releases/hotloop-4-20-2/): một thiết bị EtherNet/IP có từ hai tag trở lên trong một lô không còn làm vòng thăm dò bị panic, và `version` in ra phiên bản mà không cần cấu hình. Bản phát hành lõi đầu tiên theo EmberNET Source License 1.0.
- [4.20.1](/vi/releases/hotloop-4-20-1/): bản build đa kiến trúc của 4.20.0, không đổi gì ở sản phẩm.
- [4.20.0](/vi/releases/hotloop-4-20-0/): giao diện web mới là trang tại `/` và giao diện cũ không còn, với cùng các màn hình và điều khiển, màu sắc của HotLoop, các màn hình xếp nhóm thành Vận hành, Nhà máy, Xây dựng và Hệ thống, và một thanh năm mục trên điện thoại. MCP có thể thay đổi mọi thứ nó đọc được: 128 công cụ, sáu mươi bốn công cụ thay đổi cấu hình và ba mươi bảy công cụ cho chức năng riêng của quản trị viên, mỗi công cụ là một tuyến của API chạy qua trình xử lý riêng với quyền của tuyến đó, một lý do bắt buộc và tác tử trong dòng kiểm toán, sau `allowMcpWrites`. Bản build này chỉ có amd64, và bản phát hành kế tiếp build các image arm.
- [4.19.11](/vi/releases/hotloop-4-19-11/): thẻ bảng điều khiển cho giá trị đặt và trang ký hiệu, lệnh ghi vào tag CODESYS hoặc OPC UA được đọc ngược lại từ PLC, thiết bị CODESYS đọc mỗi giây một lần, báo động nhập từ dự án CODESYS, các màn hình UniFi vẽ đường vết trước con số bên cạnh, và đích Kafka hoặc Redpanda cho biết vì sao broker từ chối ghi. Bản build này chỉ có amd64, và bản phát hành kế tiếp là bản nhỏ build các image arm.
- [4.19.10](/vi/releases/hotloop-4-19-10/): bản build đa kiến trúc của 4.19.8, không đổi gì ở sản phẩm. Không có 4.19.9.
- [4.19.8](/vi/releases/hotloop-4-19-8/): nút Mục cũ hơn của Nhật ký giữ nguyên trang của nó, và mọi bộ chọn tag tìm trong toàn bộ nhà máy. Nó mang cả thay đổi của 4.19.6 và 4.19.7, vì cả hai chưa từng được công bố.
- [4.19.5](/vi/releases/hotloop-4-19-5/): bản build đa kiến trúc của 4.19.4, không có gì khác.
- [4.19.4](/vi/releases/hotloop-4-19-4/): tác tử ghi và token trên mọi điểm cuối MCP, lệnh ghi có hệ số quy đổi đến đúng chỗ, CODESYS theo tên ký hiệu, luồng sự kiện Kafka, OPC UA PubSub qua UADP và `hostNetwork`. Không có 4.19.0 đến 4.19.3, và ghi chú nói vì sao.
- [4.18.11](/vi/releases/hotloop-4-18-11/): PostgreSQL 17 với bản nâng cấp tự chạy (hãy đọc bản này trước khi nâng cấp một nhà máy đang chạy), SNMP và BACnet/IP qua một luồng tích hợp duy nhất, đăng nhập kiosk có khóa tài khoản, nâng cấp mức báo động và giao diện cài được lên điện thoại.
- [4.18.10](/vi/releases/hotloop-4-18-10/): dòng sản phẩm bốn thành phần, lựa chọn cơ sở dữ liệu, MQTT và khám phá mạng, các đích của Historian, và những máy tự cập nhật. Không có 4.18.0 đến 4.18.9, và ghi chú nói vì sao.
- [4.17.0](/vi/releases/hotloop-4-17-0/): công thức, script, blueprint, trợ thủ, nhật ký và UniFi Network, chỉ đọc.

## Dùng Gateway miễn phí theo HotLoop Source License

HotLoop Gateway theo HotLoop Source License Agreement 1.0, như mọi sản phẩm HotLoop. Theo HotLoop Source License Agreement 1.0, nó miễn phí để dùng và có mã nguồn sẵn có. Mỗi phiên bản chuyển sang AGPL-3.0 trở lên bốn năm sau khi phát hành. Dùng tại nhà là miễn phí, cũng như việc trường học, tổ chức phi lợi nhuận và cơ quan nhà nước dùng cho hoạt động của chính họ. Không có khóa giấy phép và không có gì được mở khóa khi chạy. [Trang Giấy phép](/vi/license/) có toàn văn, và [Dùng HotLoop trong doanh nghiệp](/vi/business/) nói về hai cách chạy nó ở nơi làm việc.

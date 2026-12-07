---
title: "Gateway PLC, historian PLC và historian MQTT"
description: "Historian PLC và historian MQTT trong một hộp, kèm quản lý cảnh báo ISA-18.2 và gateway PLC. Mười chín driver gốc. Miễn phí sử dụng."
sidebar:
  label: "Tổng quan"
---

:::note[{{hotloop}} đã ra mắt]
Bốn sản phẩm từ một tag: [IoT](/vi/iot/overview/), [Edge](/vi/edge/overview/), Gateway và [Edge Relay](/vi/edge-relay/overview/), mỗi sản phẩm có image và chart riêng. Cả bốn đều được build cho amd64 và arm64 trong {{hotloop}}, và ba sản phẩm nhỏ còn build cho cả arm/v7. Gateway giữ nguyên `ghcr.io/hotloop-io/hotloop:{{hotloop}}` và chart `hotloop` từ `https://hotloop.io/hotloop`, cả hai đều tải về mà không cần đăng nhập. [Cài đặt](/vi/gateway/install/). Đang dùng 4.18.11? Đó là một lệnh `helm upgrade`, và sau đó các tác tử có thể ghi, nên hãy đọc hai thay đổi này. Đang dùng 4.17.0? Đó là một lệnh `helm upgrade` thông thường, nhưng không dùng `--reuse-values`, và vài giá trị mặc định đã đổi. Đang dùng 4.16.0 hoặc 4.3.1? Bạn đi qua 4.17.0 trước. Dù thế nào, hãy [đọc phần nâng cấp trước](/vi/gateway/upgrading/). Biết điều này ở đây vẫn hơn là biết qua một lần triển khai bị kẹt.
:::

HotLoop Gateway đọc nhà máy của bạn. Nó thăm dò PLC và máy chủ bằng giao thức riêng của chúng, lưu từng giá trị đọc cùng chất lượng vào một Historian, phát báo động ISA-18.2 có thể gọi vào điện thoại, chạy tự động hóa trên toàn bộ dữ liệu và đưa cả nhà máy cho các tác tử qua MCP. Một địa điểm chỉ chạy một chart, gồm Gateway và cơ sở dữ liệu của nó, thay vì một Historian, một máy chủ báo động, một bộ máy quy tắc và một đống keo dán, mỗi thứ hỏng theo lịch riêng.

Nó cũng có thể ra lệnh cho thiết bị, nên mọi giá trị đi tới một thiết bị đều qua [một cổng ghi duy nhất](/vi/gateway/write-gate/). Tính năng ghi được giao ở trạng thái tắt, mọi tag chỉ đọc cho đến khi có người bật, giá trị ngoài phạm vi bị từ chối chứ không bị cắt, và mọi lần thử đều được ghi kiểm toán trước khi chạm tới dây, kể cả các lần bị từ chối.

Nó được viết bằng Go, từ đầu: một tệp nhị phân tĩnh trên nền distroless, không sidecar, không trình thông dịch, chạy bằng người dùng không phải root với mọi capability đã bỏ, trên hệ thống tệp gốc chỉ đọc.

## Historian PLC và phần mềm historian công nghiệp, ngay cạnh máy

Lịch sử nên nằm cạnh PLC. Phần mềm historian công nghiệp trong Gateway lưu từng lần đọc. Không khóa giấy phép, không máy chủ riêng. Đó là phần mềm historian PLC giữ nguyên chất lượng của từng giá trị. [Dùng thử HotLoop miễn phí](/vi/iot/install/).

## Historian MQTT và quản lý cảnh báo ISA-18.2 trong cùng một hộp

Historian MQTT lưu từng topic. Quản lý cảnh báo ISA-18.2 giữ mọi sự kiện trong nhật ký, nên việc quản lý cảnh báo không còn nằm trong bảng tính. Phần mềm quản lý cảnh báo công nghiệp giữ nhật ký là một phần của cùng hộp đó. [Tải HotLoop](/vi/iot/install/) và bắt đầu ghi.

## Bắt đầu từ đâu

Phần nền tảng, trong {{hotloop}} và mọi bản phát hành về tới 4.16.0:

- [Cài đặt](/vi/gateway/install/) là Helm từ chart đã công bố hoặc Podman Quadlet trên một máy, khóa cần sao lưu và vài giá trị cần đặt trước khi một nhà máy thật nhìn thấy nó.
- [Nâng cấp](/vi/gateway/upgrading/) là quy trình giữ nguyên dữ liệu của bạn, từ 4.17.0, 4.16.0 hoặc 4.3.1, cùng mọi thay đổi API mà một script sẽ vấp phải.
- [Cổng ghi](/vi/gateway/write-gate/) là mọi bước kiểm tra giữa một yêu cầu và một cỗ máy, theo đúng thứ tự mã chạy chúng, và mỗi lần từ chối trả lời ra sao.
- [Trình điều khiển gốc](/vi/iot/protocols/) liệt kê cả mười chín trình điều khiển, cùng tám giao thức khác đi vào qua chế độ gateway.
- [Tự động hóa](/vi/iot/automations/) nói về trình kích hoạt, điều kiện và hành động, và vì sao một quy tắc được biên dịch lúc bạn lưu chứ không phải lúc nó kích hoạt vào 3 giờ sáng.
- [Truy cập cho tác tử](/vi/iot/mcp/) là Gateway làm máy chủ và máy khách MCP, và cách một Gateway đọc mọi địa điểm.

Mới trong 4.19.4, không có trong 4.18.11: tác tử ghi qua cùng một cổng với màn hình (MCP bật trong mọi sản phẩm và điểm cuối luôn có token), giá trị ghi vào tag có hệ số quy đổi đi vào thanh ghi đúng như bạn muốn, runtime CODESYS được đọc theo tên trong Symbol Configuration, luồng sự kiện Kafka được thêm vào các đích của Historian, OPC UA PubSub qua UADP đăng ký và xuất bản, và `hostNetwork` là một thiết lập của chart. 4.19.5 là bản build đa kiến trúc của nó, và 4.19.8 thêm một bản sửa cho Nhật ký và bộ chọn tag tìm trong toàn bộ nhà máy. [Ghi chú phát hành](/vi/releases/hotloop-4-19-4/) nói rõ mỗi thay đổi mang lại gì và tốn gì.

Mới trong 4.18.11, không có trong 4.18.10: cơ sở dữ liệu là PostgreSQL 17 với bản nâng cấp tự chạy, SNMP và BACnet/IP qua một luồng tích hợp duy nhất, đăng nhập kiosk có khóa tài khoản, nâng cấp mức báo động và giao diện cài được lên điện thoại. [Ghi chú phát hành](/vi/releases/hotloop-4-18-11/) nói rõ mỗi thay đổi mang lại gì và tốn gì.

Mới trong 4.18.10, không có trong 4.17.0: dòng sản phẩm bốn thành phần, lựa chọn cơ sở dữ liệu, MQTT và khám phá mạng, các đích của Historian, và những máy tự cập nhật. [Ghi chú phát hành](/vi/releases/hotloop-4-18-10/) nói rõ mỗi thay đổi mang lại gì.

Mới trong 4.17.0, không có trong 4.16.0:

- [Công thức](/vi/iot/recipes/), [Script](/vi/iot/scripts/), [Blueprint](/vi/iot/blueprints/), [Trợ thủ](/vi/iot/helpers/), [Nhật ký](/vi/iot/logbook/) và [UniFi Network](/vi/iot/unifi/). [Ghi chú phát hành](/vi/releases/hotloop-4-17-0/) nói rõ mỗi thay đổi mang lại gì.

## Nó làm gì với dữ liệu

**Historian.** Mặc định là TimescaleDB (trên PostgreSQL 17 từ 4.18.11), và PostgreSQL thường hoặc một tệp SQLite cũng chạy được, vì [cơ sở dữ liệu là một thiết lập](/vi/releases/hotloop-4-18-10/). Bảng lịch sử là hypertable khi có tiện ích mở rộng và được phân vùng theo khoảng nguyên bản khi không có, nên PostgreSQL thường vẫn chạy thay vì lỗi. Hãy đặt vùng chết cho từng tag. Không có nó, một cảm biến dao động ở bit cuối sẽ ghi một dòng mỗi lần quét mãi mãi, và một nghìn tag đọc mỗi giây là khoảng 86 triệu dòng mỗi ngày.

**Báo động.** ISA-18.2, gồm cả trạng thái mà hầu hết hệ thống tự chế bỏ sót: `rtn-unack`, một báo động tự trở về bình thường trước khi ai kịp thấy. Đã xác nhận và đã trở về bình thường là hai trục tách biệt, nên lần nhảy thoáng qua lúc 03:00 vẫn nằm trong danh sách khi ca sáng bước vào, thay vì biến mất mà không ai hay biết. Vùng chết bất đối xứng cùng độ trễ bật và tắt ngăn một giá trị sát ngưỡng làm danh sách nhấp nháy thành thứ nhiễu không ai đọc. Hoãn tối đa 24 giờ, vì hoãn không có hạn là sự chặn mà không ai ghi lại.

**Chất lượng.** Mỗi giá trị đọc mang nhãn tốt, không chắc chắn hoặc xấu, và xấu nghĩa là giá trị không xác định. Nó không bao giờ có nghĩa là không. Báo động giữ nguyên trạng thái khi gặp giá trị xấu thay vì đánh giá nó, nên một thiết bị đo chết hiện ra là thiết bị đo chết chứ không phải sự cố quy trình. Xu hướng và báo cáo chỉ tổng hợp các giá trị tốt, đếm những gì đã loại ra và không đưa giá trị nào cho một giai đoạn không có giá trị tốt. Không là một giá trị đọc (van đóng, lưu lượng bằng không), và chuyện đó không ai lấy mất.

**Thực thể.** Bơm cấp, chứ không phải thanh ghi 40001. Mỗi tag có sẵn một thực thể, một động cơ, van hay vòng PID là một thực thể dựng từ chính các tag cấu thành nó, và tất cả treo trên một cây nhà máy ISA-95. Quy tắc, màn hình và tác tử đọc như nhà máy chứ không như bản đồ thanh ghi. Động cơ đang chạy khi tiếp điểm chạy của nó báo thế, chứ không phải vì ta đã bảo nó khởi động.

**Thông báo.** ntfy, Gotify, Discord, webhook và email. Bấm Xác nhận trên điện thoại và báo động được xác nhận trong Gateway, bằng một liên kết có chữ ký, có hạn và chỉ dùng được một lần. Bot Discord đã được kiểm thử với một bản thay thế áp dụng đúng giao thức Discord đã công bố.

## Các màn hình

**Bảng** là màn hình hay được để trên tường. Các tag được ghim là đồng hồ với giới hạn báo động vẽ đúng chỗ chúng rơi trên cung, và một phút lịch sử gần nhất bên dưới. Bố cục được lưu cùng nhà máy chứ không lưu trong trình duyệt, nên máy tính bảng điều khiển ở xưởng và laptop ở văn phòng hiện cùng một bảng.

**Thực thể** là nhà máy theo cách mọi người nói về nó, mỗi thứ nằm dưới vị trí của nó trên cây. Chất lượng được vẽ trước giá trị: giá trị đọc xấu hiện giá trị tốt gần nhất bằng màu xám và gạch chéo, và thứ bạn không thể tin thì không bao giờ trông như thứ bạn có thể tin. Người vận hành tin một con số cũ là cách một bồn chứa bị tràn. **Nhà máy** là trình soạn thảo cây.

**Tổng quan, Thiết bị, Tag, Xu hướng, Báo động, Tự động hóa và Giao thức** là các màn hình làm việc. 4.17.0 thêm bốn màn hình: **Nhật ký** là dòng thời gian, **Script** chạy các chuỗi có tên với một biểu mẫu cho các trường của chúng, **Công thức điểm đặt** áp một bộ giá trị đặt và cho thấy chính xác những gì đã gửi đi (giá trị không đọc ngược lại được hiện màu hổ phách, không bao giờ màu xanh), và **Blueprint quy tắc** biến một quy tắc có chỗ trống thành quy tắc thật, với **Kiểm tra trước** cho thấy nó sẽ làm gì trước khi nó tồn tại. Từ 4.18.10, **Thiết bị** cũng liệt kê những gì khám phá tìm thấy, chỉ đọc cho đến khi quản trị viên chấp nhận. **Địa điểm** đọc xuyên nhiều nhà máy, và một địa điểm không phản hồi được hiện là không truy cập được, kèm lý do, và bị loại khỏi phần tổng hợp. Tính một nhà máy không với tới được là không có báo động nào chính là cách một trụ sở quyết định mọi thứ vẫn ổn vào đêm tệ nhất trong năm.

**Cài đặt** là những gì Gateway thực sự đang chạy: từng thiết lập, giá trị hiệu lực của nó, và nó đến từ cơ sở dữ liệu, biến môi trường hay giá trị mặc định. Khi nó làm điều bạn không ngờ, đây là nơi bạn biết lý do. Các công tắc an toàn ở đó chỉ đọc vì quyền kiểm soát chính về việc tiến trình này có được ra lệnh cho thiết bị hay không không nên nằm sau chính phiên trình duyệt phát ra các lệnh ghi.

## Vị trí trong dòng sản phẩm

HotLoop là một mã nguồn được giao thành bốn sản phẩm, tất cả phát hành cùng nhau từ một tag: IoT, Edge, Gateway và Edge Relay. Gateway là đỉnh của dòng này: mọi thứ trong IoT và Edge, cộng với quản lý đội thiết bị, tổng hợp nhiều địa điểm và báo cáo theo lịch. Tính năng phân chia các sản phẩm. Giao thức thì không bao giờ: mọi sản phẩm nói mọi giao thức chúng tôi có, để không ai phải mua bậc cao hơn chỉ để đọc PLC trên bàn thử của mình. [Dòng sản phẩm](/vi/products/) cho biết mỗi sản phẩm có gì.

Cả bốn đều cài đặt được ngay hôm nay, tất cả là {{hotloop}}. Relay có image và chart riêng, khoảng 15 MB so với 37 MB của Gateway, không có cơ sở dữ liệu và không có giao diện. Phần quản lý đội thiết bị của Gateway theo dõi và ra lệnh cho mọi relay đã đăng ký từ màn hình Đội thiết bị, và mọi điều khiển cũng có trên API (`/api/fleet`).

Dùng ở nhà máy? [Dùng HotLoop trong doanh nghiệp](/vi/business/) nói về giấy phép và cách liên hệ với chúng tôi.

## Mỗi bản phát hành đã thay đổi gì

Mỗi bản phát hành có ghi chú riêng, và chi tiết nằm trong ghi chú, nên chúng ở một nơi chứ không phải hai.

- [4.25.0](/vi/releases/hotloop-4-25-0/): một dự án Ignition Perspective được đưa vào dưới dạng Glass điều khiển dây chuyền, các mức bảo mật quyết định ai được thực hiện lần ghi thiết bị nào, máy chủ OPC UA nhận ghi qua Safe writes, một bản sao lưu được khôi phục trên Gateway đang chạy và các khóa OPC UA PubSub tự xoay vòng. Bản dựng này chỉ dành cho amd64, và 4.25.1 là bước nhỏ dựng các image arm.
- [4.24.6](/vi/releases/hotloop-4-24-6/): mỗi tính năng có một tên duy nhất trong menu, trên các màn hình và trong văn bản trợ giúp, bằng cả mười bốn ngôn ngữ. Bản dựng này chỉ dành cho amd64, và 4.24.7 là bước nhỏ dựng các image arm.
- [4.24.0](/vi/releases/hotloop-4-24-0/): màn hình là P&ID, với bồn chứa, bơm và van nối bằng các đường ống tự dò đường đi theo góc vuông, mang một môi chất và dò lại đường khi một ký hiệu được di chuyển; báo động riêng của một PLC CODESYS hiện trong danh sách báo động và một lần xác nhận được gửi về PLC; một lần chạy script luôn kết thúc, và volume dữ liệu của máy luôn đọc được. Bản dựng này chỉ dành cho amd64, và phiên bản tiếp theo là bước nhỏ dựng các image arm.
- [4.23.6](/vi/releases/hotloop-4-23-6/): UniFi Protect, Access và ổ cắm của PDU, một thiết bị Shelly, bảo mật và siêu dữ liệu của OPC UA PubSub, một thiết bị Modbus im lặng bị đọc lỗi ở mọi điểm, và các tính năng đã hoàn thiện bật từ lần khởi động đầu tiên, với các kênh báo động và edge publisher chờ một đích trong Cài đặt. Nó mang cả thay đổi của 4.23.4 và 4.23.5, vì cả hai chưa từng được phát hành. Bản dựng này chỉ dành cho amd64, và phiên bản tiếp theo là bước nhỏ dựng các image arm.
- [4.23.3](/vi/releases/hotloop-4-23-3/): mọi ký hiệu trên mọi màn hình đều có thể được hiển thị và tô màu bằng một quy tắc trên một tag, và một màn hình WebVisu giữ việc ẩn và màu báo động của nó khi được chuyển sang. Bản dựng này chỉ dành cho amd64.
- [4.23.2](/vi/releases/hotloop-4-23-2/): một hình hiển thị CODESYS được nhập thành màn hình, máy báo cáo tình trạng của chính nó lên bảng điều khiển EmberNet qua một tài khoản chỉ đọc được và không làm gì khác, và một đồng hồ điện có thể mang phí công suất cực đại. Bản dựng này chỉ dành cho amd64, và phiên bản tiếp theo là bước nhỏ dựng các image arm.
- [4.23.1](/vi/releases/hotloop-4-23-1/): trạm thời tiết và đồng hồ đo điện, giao diện web thêm mười ba ngôn ngữ, bảng điều khiển xuất ra tệp và nhập vào bản cài khác, và những lệnh đầu tiên tới một bảng điều khiển UniFi. 4.23.0 đã được gắn tag và chưa bao giờ được công bố, nên bản phát hành này mang những gì ghi chú của nó liệt kê. Bản build này chỉ có amd64.
- [4.22.1](/vi/releases/hotloop-4-22-1/): bản build đa kiến trúc của 4.22.0, không đổi gì ở sản phẩm.
- [4.22.0](/vi/releases/hotloop-4-22-0/): trang bảng điều khiển lấp đầy màn hình từ mép này sang mép kia ở mọi kích thước, màn hình Báo động nhập tệp Export Alarms của CODESYS, và các thiết bị OPC UA PubSub trên cùng địa chỉ và cổng dùng chung một socket. Bản build này chỉ có amd64, và 4.22.1 là bản nhỏ build các image arm.
- [4.21.1](/vi/releases/hotloop-4-21-1/): bản build đa kiến trúc của 4.21.0, không đổi gì ở sản phẩm.
- [4.21.0](/vi/releases/hotloop-4-21-0/): một máy khách có thể đăng nhập vào máy chủ OPC UA bằng chứng chỉ X.509 mà quản trị viên đã gắn cho một người dùng (tắt cho đến khi đặt `HOTLOOP_OPCUA_SERVER_ALLOW_X509=true`), mật khẩu OPC UA dài 65 đến 72 byte đăng nhập được, và các chính sách bảo mật lỗi thời `Basic128Rsa15` và `Basic256` tắt theo mặc định, cả khi nâng cấp (`HOTLOOP_OPCUA_SERVER_ALLOW_DEPRECATED_POLICIES=true` bật lại cho máy khách cũ). Phần nhập báo động của CODESYS đọc một báo động Outside range thành lo và hi. Một migration, 0027, chỉ thêm một bảng.
- [4.20.2](/vi/releases/hotloop-4-20-2/): một thiết bị EtherNet/IP có từ hai tag trở lên trong một lô không còn làm vòng thăm dò bị panic, và `version` in ra phiên bản mà không cần cấu hình. Bản phát hành lõi đầu tiên theo EmberNet Source License 1.0.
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

## Giấy phép

HotLoop Gateway theo HotLoop Source License Agreement 1.0, như mọi sản phẩm HotLoop. Nó miễn phí để dùng và có mã nguồn mở cho xem, không phải mã nguồn mở theo OSI, và mỗi phiên bản chuyển sang AGPL-3.0 trở lên bốn năm sau khi phát hành. Dùng tại nhà là miễn phí, cũng như việc trường học, tổ chức phi lợi nhuận và cơ quan nhà nước dùng cho hoạt động của chính họ. Không có khóa giấy phép và không có gì được mở khóa khi chạy. [Trang Giấy phép](/vi/license/) có toàn văn, và [Dùng HotLoop trong doanh nghiệp](/vi/business/) nói về hai cách chạy nó ở nơi làm việc.

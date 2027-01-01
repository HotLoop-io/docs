---
title: "Tích hợp có hướng dẫn"
description: "Trỏ HotLoop tới thiết bị bạn biết địa chỉ, xem thực tế trên đó có gì và giữ lại các điểm cần. Hỗ trợ SNMP, BACnet/IP, OPC UA, chỉ đọc."
---

Bạn biết địa chỉ của một thiết bị và muốn các số đọc của nó trên màn hình Glass chiều nay. Một tích hợp đưa bạn tới đó. Bạn trỏ HotLoop tới thiết bị, trả lời vài câu hỏi và xem trên nó có gì. Rồi bạn giữ những điểm muốn, và tích hợp tạo thiết bị cùng các tag của nó. Thực thể theo sau từ các tag như với mọi tag. Các điểm mới có trên API thực thể, trong tự động hóa và trên màn hình Glass một phút sau.

Có ba cách để một thiết bị vào HotLoop, và chúng được thiết kế để đứng cạnh nhau:

| <span class="sr-only">Chi tiết</span> | Ai bắt đầu | Cần gì |
|---|---|---|
| [Phát hiện qua MQTT](/vi/iot/mqtt-discovery/) | Thiết bị, bằng cách tự thông báo trên một broker | Một publisher nói một trong các định dạng |
| [Phát hiện mạng](/vi/iot/network-discovery/) | Mạng, bằng cách được lắng nghe | Không cần gì từ thiết bị; nó cho bạn biết đã nghe thấy gì và HotLoop có thể giao tiếp với thiết bị như thế nào |
| **Tích hợp** (trang này) | Bạn, với một địa chỉ | Một thiết bị trả lời theo giao thức của chính nó |

Tích hợp không bao giờ ghi vào thiết bị trong lúc thiết lập. Không gì nó tạo ra được kích hoạt. Điểm được tìm thấy là điểm mà chưa ai quyết định có thể ra lệnh. Vì vậy mọi tag mà một lần thiết lập tạo ra đều chỉ đọc cho đến khi có người kích hoạt. Bạn kích hoạt từng tag một trong trình soạn tag, như với tag từ bất kỳ nguồn nào. Khi một người đã kích hoạt một tag, nó được ghi qua Safe writes như mọi tag.

## Bốn tích hợp đi kèm, mỗi cái đã được chứng minh với một máy chủ thật

| Tích hợp | Giao thức | Đã kiểm chứng với |
|---|---|---|
| Máy chủ OPC UA (`opcua`) | [OPC UA](/vi/iot/protocols/#opc-ua) | Một máy chủ OPC UA thật |
| Thiết bị SNMP (`snmp`) | [SNMP](/vi/iot/protocols/#snmp) | Một agent SNMP thật, v1, v2c và v3 |
| Thiết bị BACnet/IP (`bacnet`) | [BACnet/IP](/vi/iot/protocols/#bacnetip) | Một BACnet stack độc lập |
| PLC CODESYS (`codesys`) | [CODESYS](/vi/iot/protocols/#codesys) | CODESYS Control for Linux SL 4.22.0.0, chạy hai chương trình PLC thật, một chương trình lớn hơn nhiều |

Sẽ có thêm tích hợp trên khung này khi chúng được chứng minh với một máy chủ thật.

## Gửi số đọc của HotLoop ra ngoài thay vì đưa thiết bị vào

Tích hợp đưa một thiết bị vào. Để gửi số đọc và sự kiện của HotLoop ra một broker Kafka, xem [luồng sự kiện API Kafka](/vi/iot/historian-targets/#kafka-api-luồng-sự-kiện) trong các đích historian. Nó phủ Apache Kafka và Redpanda với TLS, SASL, chứng chỉ client, Kerberos và OAuth. Nó thêm schema registry nếu bạn chạy một cái, với số đọc ở một topic và nhật ký hệ thống ở topic khác.

Để gửi chúng dưới dạng OPC UA PubSub (UADP qua UDP), hoặc đọc của một bên xuất bản, xem [OPC UA PubSub](/vi/iot/protocols/#opc-ua-pubsub-uadp). Đọc một cái là một thiết bị với giao thức `opcua-pubsub`. Nó không có luồng thiết lập, vì datagram mang vị trí trường chứ không có tên.

## SNMP

Dùng nó cho switch, UPS, PDU, đồng hồ đo điện, hoặc bất cứ thứ gì chạy một agent SNMP. Các câu hỏi theo phiên bản, và không có community mặc định:

* Phiên bản 2c hỏi một community.
* Phiên bản 3 hỏi một người dùng và chỉ những passphrase mà mức bảo mật của nó cần.

Probe duyệt nhóm system, các bảng giao diện, tài nguyên host, bảng tải và các đầu ra extend của agent SNMP. Đó là các đối tượng HotLoop đặt tên được. Probe hiển thị từng cái với những gì agent nói nó đang giữ ngay bây giờ. Nó **gợi ý** những cái mà người trỏ vào thiết bị mới muốn:

* Tên, vị trí và thời gian hoạt động của thiết bị, hiển thị bằng giây chứ không phải phần trăm giây của agent.
* Trạng thái hoạt động và số lỗi của mỗi giao diện.
* Bộ đếm byte của mỗi giao diện, loại 64 bit nếu agent có.
* Các trung bình tải.
* Bất kỳ dòng extend nào.

Ghi chú của probe nói có bao nhiêu điểm được gợi ý là bộ đếm, vì bộ đếm trên biểu đồ cần một tốc độ.

Mọi thứ khác agent có vẫn đọc được. Hãy thiết lập bằng tay dưới dạng tag có địa chỉ là OID. [Trình điều khiển SNMP](/vi/iot/protocols/#snmp) nói tag trở thành gì và đối tượng thiếu thì sao. Nó cũng nói vì sao community v2c sai trông như thiết bị chết.

Thiết lập chỉ đọc. Tag bạn kích hoạt được ghi bằng SNMP SET, qua Safe writes: xem [trình điều khiển SNMP](/vi/iot/protocols/#snmp).

## BACnet/IP

Dùng nó cho bộ điều khiển tự động hóa tòa nhà, đồng hồ đo, bộ điều nhiệt, hoặc bất cứ thứ gì trên mạng IP nói BACnet. Các câu hỏi là:

* Địa chỉ của thiết bị.
* Device instance, nếu bạn biết. Khi đó HotLoop từ chối thiết bị khác trả lời ở địa chỉ đó.
* Gửi từ card mạng nào, nếu máy có hai.

Probe hỏi thiết bị nó là ai và đọc danh sách đối tượng của nó. Sau đó nó đọc:

* Mọi đối tượng analog, binary và multi-state nó tìm thấy.
* Các giá trị integer, large analog, accumulator và character string.

Với mỗi cái nó đọc tên, mô tả, đơn vị, giá trị hiện tại và các cờ trạng thái. Nó hiển thị từng cái với những gì vừa đọc, và gợi ý một trăm cái đầu. Đơn vị chuyển sang dưới dạng nhãn và, nếu chúng mang nghĩa đó, một loại thiết bị. Vì vậy đầu vào `degrees-celsius` là nhiệt độ `°C`.

Ghi chú của probe nói có bao nhiêu đối tượng báo lỗi và bao nhiêu đối tượng ngừng dịch vụ. Đối tượng có lỗi đọc là xấu cho đến khi thiết bị xóa lỗi. Đối tượng ngừng dịch vụ đọc là không chắc, vì giá trị của nó là cái được ghi vào nó. Mô tả của đối tượng multi-state liệt kê các trạng thái của nó, và mẫu của nó hiển thị cả trạng thái lẫn con số.

Thiết lập chỉ đọc. Tag bạn kích hoạt được ghi bằng WriteProperty, qua Safe writes, ở mức ưu tiên mà địa chỉ của nó nêu. HotLoop không với tới thiết bị sau router BACnet. Xem [trình điều khiển BACnet/IP](/vi/iot/protocols/#bacnetip) để biết cái gì được phủ và cái gì không.

## CODESYS

Dùng nó cho PLC chạy runtime CODESYS Control. Các câu hỏi là của OPC UA. Đó là địa chỉ, bảo mật, và tên người dùng cùng mật khẩu nếu quản lý người dùng của PLC đang bật. Ba câu nữa là tùy chọn:

* Phần của ứng dụng cần liệt kê.
* Tên PLC và ứng dụng.
* Liệt kê bao nhiêu phần tử của một mảng.

Probe kết nối tới máy chủ OPC UA của runtime và tìm PLC cùng ứng dụng của nó. Nó liệt kê các biến mà ứng dụng xuất ra (Symbol Configuration của nó) theo tên mà lập trình viên đã viết. Mỗi biến đi kèm kiểu và việc có ghi được không. Nó gợi ý các biến của riêng ứng dụng chứ không phải các phần tử của buffer. Ghi chú của nó nói có bao nhiêu mảng được liệt kê một phần. PLC không xuất gì được hướng dẫn cách xuất.

Thiết bị CODESYS được đọc mỗi giây một lần. Đó là tần suất trình điều khiển yêu cầu máy chủ OPC UA của runtime xem từng biến. Vì vậy màn hình chậm hơn PLC khoảng một giây và không hơn. Mặc định của chính runtime là năm giây, và thế là chậm cho một màn hình. Máy bơm khởi động và trang báo điều đó năm giây sau. Hãy đổi chu kỳ polling của thiết bị, hoặc `samplingIntervalMs` của nó, để yêu cầu nhiều hơn. Mức sàn mà mọi thiết bị bị giữ theo và OperationLimits của máy chủ vẫn áp dụng.

Thêm `"dashboard": true` vào yêu cầu thiết lập, và các điểm bạn giữ cũng nhận một màn hình Glass. Nó được đặt tên theo thiết bị và có:

* Một tiêu đề.
* Xu hướng của các số đang chuyển động.
* Các báo động của thiết bị.
* Một thẻ giá trị cho mỗi điểm, dưới tiêu đề cho danh sách biến của nó. Đó là màn hình đầu tiên dựng từ chương trình như hiện có, và được sửa như mọi màn hình Glass. Không gì trên nó ra lệnh, và mọi tag vẫn chỉ đọc cho đến khi được kích hoạt.

PLC có runtime khởi động lại hay chương trình mới tải xuống sẽ được nhận lại tự động. Xem [trình điều khiển CODESYS](/vi/iot/protocols/#codesys).

## Ba lệnh gọi đưa bạn từ một địa chỉ tới một thiết bị có tag

Hai lệnh gọi đầu không lưu gì.

1. **Hỏi.** `GET /api/integrations` liệt kê mọi tích hợp và câu hỏi của chúng. Mỗi câu hỏi có một loại (`text`, `number`, `bool`, `choice` hoặc `secret`), một mặc định, và có bắt buộc hay không. Khi nó chỉ quan trọng sau một câu trả lời khác, nó có `showWhen`. Màn hình được vẽ từ đó và không gì khác, vì vậy tích hợp mới không cần màn hình mới.
2. **Xem.** `POST /api/integrations/{id}/probe` nhận các câu trả lời và kiểm tra chúng. Nó kết nối tới thiết bị thật bằng trình điều khiển riêng của tích hợp và báo nó là gì và nó có gì. Báo cáo chứa một tên gợi ý, những gì thiết bị nói về chính nó, và các ghi chú đáng đọc. Nó cũng chứa mọi điểm tìm thấy dưới dạng bản ghi kiểu tag với một `sample` của những gì nó đọc. Bạn có thể so sánh nó với con số trên màn hình của chính máy.
3. **Giữ.** `POST /api/integrations/{id}/setup` nhận các câu trả lời đó và tên các điểm cần giữ.
   * Không nêu tên nào thì giữ những cái được đánh dấu `suggested`.
   * Nó tạo thiết bị và các tag của nó rồi nạp lại runtime, nên thiết bị được bật và đang polling.
   * Tích hợp có thể bày ra một màn hình Glass đầu tiên (CODESYS) làm điều đó khi yêu cầu có `"dashboard": true`. Khi đó nó trả lời bằng id của màn hình Glass.

Thiết lập nhìn lại thiết bị thay vì tin vào probe. Ý niệm của client về những gì nó tìm thấy một phút trước chỉ là một lời khẳng định. Các điểm được kiểm tra với thiết bị đúng như lúc thiết bị được tạo. Tên không có trên đó là `400`, không phải điểm bị bỏ qua, vì ai đó đã yêu cầu nó theo tên.

Thiết lập thất bại giữa chừng, khi thiết bị đã lưu mà tag thì chưa, sẽ gỡ thiết bị nó vừa tạo. Thiết bị đã tồn tại bị từ chối với `400` và không bao giờ bị ghi đè. Để thêm điểm vào thiết bị bạn đã có, dùng Browse và Import của nó.

## Các câu trả lời được kiểm tra trước khi thử bất cứ điều gì

Khung kiểm tra mọi câu trả lời với câu hỏi của nó trước khi tích hợp thấy, và báo mọi vấn đề cùng lúc. Một biểu mẫu được sửa một lần, không phải một lần cho mỗi lỗi:

* Câu hỏi bắt buộc bị bỏ trống là "X is required".
* Số phải là số nguyên trong khoảng của câu hỏi.
* Lựa chọn phải là một trong các lựa chọn.
* Bool phải là bool.
* Câu trả lời cho câu hỏi mà tích hợp không hỏi bị từ chối, không bị bỏ qua. Một `pasword` gõ sai bị lặng lẽ bỏ đi là thiết bị không đăng nhập được mà không có gợi ý vì sao.
* Secret không thể là placeholder `[redacted]` mà API hiện thay cho giá trị đã lưu. Gửi nó trở lại sẽ lưu placeholder làm mật khẩu.
* Câu hỏi không hiển thị (`showWhen`) bị bỏ qua và không bắt buộc.

Thông tin xác thực được giữ như của thiết bị. Chúng được niêm phong khi lưu nếu HotLoop có khóa niêm phong, và bị ẩn khỏi mọi phản hồi API và mọi lỗi. Probe không bao giờ lưu những gì nó được đưa.

## Thiết bị không trả lời nhận thông điệp của chính trình điều khiển

Câu trả lời là `502` kèm điều đã sai, và nó ghi "could not reach the device: ..." khi không kết nối được gì, và "connected, but could not list its points: ..." khi đã kết nối rồi không trả lời. Đó là câu trả lời của thiết bị để đọc, không phải lỗi của HotLoop và không phải yêu cầu sai. Cổng đóng, community sai hay firewall đều kết thúc ở đây, và thông điệp là của chính trình điều khiển.

## Ai được probe và thiết lập

Mỗi sản phẩm mang hai quyền:

* `devices.write` cho probe và thiết lập, vốn vươn qua mạng từ hộp HotLoop. Lưu một thiết bị cũng cần nó.
* `devices.read` cho việc liệt kê.

Các route nằm trong [HTTP API](/vi/iot/api/#tích-hợp).

## Thêm tích hợp cho giao thức bạn chứng minh được với máy chủ thật

Tích hợp là một kiểu Go với ba phương thức và một lệnh gọi `Register` trong `init` của nó:

* `Info()` nói nó là gì: id, tên, giao thức của trình điều khiển, cách hỏi địa chỉ, và các câu hỏi.
* `Configure()` biến các câu trả lời đã kiểm tra thành một địa chỉ và khối cấu hình riêng của trình điều khiển. Nó từ chối những gì một câu hỏi không diễn đạt được.
* `Discover()` tiếp cận thiết bị thật và báo cáo những gì có trên đó.

Khi khởi động, khung từ chối tích hợp không thể là một mục trong danh mục. Đó là các trường hợp:

* Một id trùng.
* Một giao thức mà mô hình không khai báo.
* Một câu hỏi không có nhãn.
* Một lựa chọn không có các lựa chọn.
* Một mặc định không phải câu trả lời hợp lệ.
* Một `showWhen` nêu câu hỏi không tồn tại.

Một bài kiểm thử cũng giữ mọi tích hợp theo một giao thức có trình điều khiển được biên dịch sẵn.

Nơi không có máy chủ thật để chạy, không có tích hợp. [Lộ trình](/vi/roadmap/) cho biết những cái nào đang chờ phần cứng.

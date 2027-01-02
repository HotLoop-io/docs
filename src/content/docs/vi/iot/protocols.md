---
title: "Driver gốc cho gateway PLC"
description: "Cổng PLC với hai mươi mốt trình điều khiển gốc: cổng OPC UA, cổng Modbus TCP, MQTT Sparkplug B, cổng EtherNet/IP, S7comm, MTConnect và HTTP."
---

:::note[Sắp có gì nữa]
Một phần của trang này mới hơn HotLoop core 4.33.1, nên [ghi chú phát hành](/vi/releases/) cho biết bản cài của bạn có gì.
:::

Kết nối thiết bị bạn đang chạy, và biết trước khi bắt đầu chính xác gateway nói được gì và mỗi trình điều khiển đã được kiểm chứng đến đâu. Trang này cũng nói phải làm gì với mọi thứ còn lại. Hãy đọc nó trước, và tin nó khi có gì bất đồng với nó.

Danh sách giao thức gốc đến từ các trình điều khiển được biên dịch vào binary. `/api/protocols`, màn hình Protocols và công cụ MCP `describe_protocol` đều đọc cùng một registry, nên danh mục không thể quảng cáo giao thức mà binary không có.

## Phần mềm gateway EtherNet/IP cho sàn nhà máy

Đưa các tag EtherNet/IP vào cùng không gian tên với Modbus, OPC UA và MQTT. [Thiết lập bản demo miễn phí](https://hotloop.io/free-demo/).

## HotLoop có phải gateway PLC cho nhiều hơn Modbus không?

Có. HotLoop đi kèm hai mươi mốt trình điều khiển gốc, gồm OPC UA, Modbus TCP và RTU, MQTT và Sparkplug B, EtherNet/IP, S7comm, MTConnect, BACnet/IP và SNMP. Mỗi trình điều khiển liệt kê những gì nó đã được kiểm thử. Là một cổng PLC, nó là cổng Modbus TCP, cổng OPC UA, cổng MQTT Sparkplug B và cổng Siemens S7 trong một chương trình.

## Trình điều khiển gốc

HotLoop nói gốc hai mươi mốt giao thức, tất cả được biên dịch vào một tệp nhị phân. Đó là OPC UA, Modbus TCP/RTU, EtherNet/IP, S7comm, MTConnect, BACnet/IP và IEC 61850. Còn có MQTT và Sparkplug B, OPC UA PubSub, HTTP và REST, và SNMP. UniFi Network, UniFi Protect, UniFi Access, Shelly, Firmata, ONVIF và Bambu Lab cũng có ở đó. CODESYS, Box health và các giao thức văn bản và nối tiếp cũng vậy. Một trình điều khiển bao trùm mọi giao thức mà một định nghĩa mô tả (xem [Thiết bị giao thức văn bản và nối tiếp](/vi/iot/serial-protocols/)). Bạn không cài plugin nào và không mua gói trình điều khiển nào. Tám giao thức nữa (PROFINET, EtherCAT, HART, DNP3, FINS, MELSEC/SLMP, CANopen và FANUC FOCAS) đi vào qua [chế độ gateway](#mọi-thứ-còn-lại-chế-độ-gateway).

## Mỗi driver đã được chạy với những gì

Mọi driver đã được chạy với giao thức thật, và các driver cốt lõi đã được chạy trên phần cứng thật (2026-11-17). Kafka được xuất ra dưới dạng luồng sự kiện.

Mỗi nhà cung cấp có mặc định riêng: máy chủ OPC UA đưa ra chứng chỉ và chính sách token nào, bộ điều khiển BACnet đưa gì vào danh sách đối tượng, thiết bị SNMP phục vụ những MIB nào, PLC đánh số dữ liệu ra sao. Một thiết bị mới ở một nhà máy mới vẫn là công việc nghiệm thu, nên hãy so một giá trị đã biết trên probe của tích hợp với màn hình của chính thiết bị trước khi tin vào một màn hình.

## Giao thức gốc

### OPC UA

Hãy ưu tiên giao thức này khi thiết bị cho phép chọn. Nó duyệt được, được bảo mật đúng cách và hỗ trợ subscribe.

Trình điều khiển **subscribe thay vì polling**. Máy chủ gửi một giá trị khi nó thay đổi, với tốc độ nó chịu được. Client không còn hỏi cùng một câu ở mỗi lần quét mà không biết có gì chuyển động hay không. Nếu máy chủ từ chối một subscription, trình điều khiển chuyển sang đọc theo lô thay vì làm thiết bị thất bại.

Nó cũng chuyển sang đó khi một subscription không đưa gì cả. Máy chủ gửi giá trị hiện tại của mọi nút ở lần publish đầu tiên và không gửi lại cho đến khi nó đổi. Vì vậy lần publish đầu bị mất nghĩa là một setpoint đọc xấu suốt phiên. Nếu mười chu kỳ publish trôi qua (ít nhất năm giây) mà không có giá trị từ subscription, trình điều khiển ghi một cảnh báo và xóa subscription. Sau đó nó đọc các tag ở mỗi lần polling cho đến khi thiết bị kết nối lại. Thư viện client OPC UA mà trình điều khiển này xây dựng trên đó có thể bắt đầu vòng lặp publish ở trạng thái tạm dừng trên host đang quá tải và không bao giờ gửi yêu cầu publish; đó là trường hợp mà cơ chế này tồn tại.

Nó cũng chuyển sang đó khi subscription dừng sau khi đã có giá trị đến. Thư viện giữ keep-alive cho riêng nó, nên vòng lặp publish đã dừng trông giống hệt một nhà máy mà không gì thay đổi. Sau khi subscription yên lặng mười chu kỳ publish (ít nhất ba mươi giây), trình điều khiển đọc mọi nút một lần và so với những gì subscription đã đưa lần cuối. Nếu bất kỳ nút nào khác về giá trị hoặc chất lượng, máy chủ đang giữ thứ mà lẽ ra nó đã gửi. Khi đó trình điều khiển ghi cảnh báo, xóa subscription và đọc ở mỗi lần polling cho đến khi thiết bị kết nối lại. Nếu chúng khớp, nó tiếp tục, và kiểm tra lại sau cùng khoảng yên lặng đó. Subscription yên lặng mà khỏe mạnh tốn một lần đọc theo lô mỗi ba mươi giây.

**Hãy địa chỉ hóa các node bằng namespace URI.** Điều này quan trọng hơn vẻ ngoài của nó:

```
nsu=http://opcua.edge.server;s=Zone1_Temperature    good
ns=3;s=Zone1_Temperature                            works until it doesn't
```

*Chỉ số* namespace được gán theo thứ tự máy chủ tình cờ nạp các namespace. Thêm một namespace, nâng cấp firmware, và chỉ số 3 lặng lẽ trở thành thứ khác, mọi giá trị đọc khi đó đều sai mà không có lỗi nào ở đâu cả. URI là một phần của mô hình và không đổi. `Browse` trả về dạng URI chính vì lý do này.

Một chuỗi trơn không được chấp nhận làm địa chỉ. Đọc như `ns=0;s=Temperature`, một lỗi gõ sẽ được phân tích gọn gàng thành một node không tồn tại và tag sẽ đọc bad mãi mãi. Cần một dạng tường minh để lỗi hiện ra ngay khi bạn lưu.

**Discover tags khai báo mỗi tag theo kiểu mà máy chủ nói node đang giữ**: Boolean là `bool`, các kiểu số nguyên giữ nguyên độ rộng (`int16`, `uint16`, `int32`, `uint32`, `int64`, `uint64`; SByte và Byte lên cỡ kế tiếp), Float và Double là `float`, còn String, DateTime, LocalizedText và các kiểu khác mà trình điều khiển đọc dưới dạng văn bản là `string`. Một kiểu mà máy chủ không nói ra, hoặc không có tên nào tốt hơn (kiểu liệt kê, cấu trúc), vẫn là `float`. Trước công việc Ignition bên dưới, mọi tag được phát hiện đều là `float`. Trình điều khiển vẫn đọc được văn bản của node String, nhưng tag nói là float, và máy chủ OPC UA của chính Gateway phát hành tag theo kiểu đã khai báo, nên client của máy chủ đó nhận `Bad_TypeMismatch`. Ignition hiển thị `System_Status` của Emberburn đúng như vậy. Các tag nhập trước bản sửa giữ nguyên kiểu: hãy tự đổi tag văn bản sang `string`.

Cấu hình: các tùy chọn bảo mật, danh tính và chứng chỉ được mô tả ở [OPC UA: bảo mật và thông tin xác thực](#opc-ua-bảo-mật-và-thông-tin-xác-thực). Những tùy chọn còn lại là `subscribe`, `publishIntervalMs`, `samplingIntervalMs`, `queueSize`, `sessionTimeoutMs`, `browseMaxNodes`, `browseRoot` và `browseServerNodes`. Tên tùy chọn mà trình điều khiển không biết là một lỗi liệt kê những tên nó biết. Nó không bao giờ là cài đặt bị lặng lẽ bỏ qua, vì lỗi gõ trong `securityMode` nếu không sẽ kết nối mà không có bảo mật nào và trông giống hệt một thiết bị đang hoạt động.

**Discover tags bỏ qua đối tượng `Server` của chính máy chủ** (`i=2253`: trạng thái, khả năng, chẩn đoán, mảng namespace và cấu hình). Mọi máy chủ OPC UA đều có đối tượng này, và nó có thể là hàng trăm biến lẫn với biến của nhà máy. Đặt `browseServerNodes` thành `true` trên thiết bị để lấy lại chúng, hoặc đặt `browseRoot` thành `i=2253` để chủ động nhìn vào bên trong; một lần duyệt bắt đầu từ đó vẫn đi hết.

### OPC UA: bảo mật và thông tin xác thực

Cho đến 4.15.0, trình điều khiển chỉ tạo kết nối ẩn danh, không bảo mật, và thất bại với mọi máy chủ tuân theo đặc tả. Nó không bao giờ hỏi máy chủ những chính sách token danh tính nào được đưa ra, nên gửi id chính sách token rỗng, thứ mà máy chủ tuân thủ từ chối. Điều đó gồm cả máy chủ OPC UA của chính HotLoop. Giờ trình điều khiển khám phá các endpoint của máy chủ, chọn một cái khớp thiết bị, và lặp lại id chính sách mà endpoint đó liệt kê.

#### Tùy chọn thiết bị

| Tùy chọn | Mặc định | Công dụng |
|---|---|---|
| `securityMode` | `None` | `None`, `Sign` hoặc `SignAndEncrypt`. Nếu bỏ trống khi có `securityPolicy` khác `None`, giá trị là `SignAndEncrypt`. |
| `securityPolicy` | chính sách tốt nhất máy chủ đưa ra cho chế độ đó | `None`, `Basic256Sha256`, `Aes128_Sha256_RsaOaep` hoặc `Aes256_Sha256_RsaPss`. `Basic128Rsa15` và `Basic256` bị từ chối. |
| `username`, `password` | ẩn danh | Xác thực bằng tên người dùng. |
| `userCertificate`, `userPrivateKey` | không có | Xác thực người dùng X.509: phiên đăng nhập là người mà máy chủ ánh xạ với chứng chỉ này, không cần mật khẩu. Cả hai ở dạng PEM, đặt cùng nhau. Khóa là RSA (thư viện OPC UA chỉ ký bằng RSA; khóa EC bị từ chối kèm lý do đó) và là một secret như mật khẩu: được niêm phong khi lưu, bị che trong mọi phản hồi API, không bao giờ ghi vào log. Chứng chỉ là của người dùng, không phải chứng chỉ ứng dụng client trong `certFile`. Nếu `username` cũng được đặt thì chứng chỉ được dùng. Với máy chủ của chính HotLoop, chứng chỉ phải được gắn cho một người dùng trước ([Máy chủ OPC UA](/vi/edge/opc-ua-server/#chứng-chỉ-người-dùng-x509)). |
| `allowInsecureCredentials` | `false` | Cho phép gửi mật khẩu qua kênh không bảo mật (`securityMode` là `None`), hoặc khi không có gì mã hóa nó. |
| `certFile`, `keyFile` | được tạo | Chứng chỉ ứng dụng của client này và khóa RSA của nó, cho chế độ bảo mật. Đặt cả hai hoặc không đặt cái nào. |
| `pkiDir` | `HOTLOOP_OPCUA_CLIENT_PKI_DIR` (`/data/opcua-client-pki`) | Nơi chứa chứng chỉ được tạo và các kho `trusted/` và `rejected/`. |
| `serverCertThumbprints` | không có | Dấu vân tay SHA-1 (40 chữ số hex) hoặc SHA-256 (64) của các chứng chỉ máy chủ được tin tưởng mà không cần tệp trong `trusted/`. Dấu hai chấm và khoảng trắng bị bỏ qua. |
| `insecureSkipVerify` | `false` | Chấp nhận mọi chứng chỉ máy chủ. |

Một thiết bị không đặt cái nào trong số này vẫn như trước nay: ẩn danh, qua kênh không bảo mật.

#### Cách trình điều khiển chọn endpoint

Trình điều khiển hỏi máy chủ các endpoint của nó qua kênh không bảo mật. Đặc tả yêu cầu máy chủ cho phép điều đó để khám phá, và nó không mang gì bí mật, vì danh sách endpoint vốn công khai. Nó giữ các endpoint có chế độ và chính sách bảo mật khớp thiết bị, và trong số đó là chính sách token cho danh tính của thiết bị (ẩn danh, hoặc tên người dùng khi đặt `username`). Token danh tính mà nó gửi sau đó mang id chính sách mà endpoint đó liệt kê; nó không bao giờ gửi cái rỗng.

- **Nó không bao giờ chọn `Basic128Rsa15` hay `Basic256`.** Cả hai đều bị OPC Foundation đánh dấu lỗi thời. Điều này đúng cả khi một trong hai có mức bảo mật cao nhất trong danh sách, cách máy chủ xếp hạng chúng, lẫn khi nó là thứ duy nhất máy chủ đưa ra, và khi đó kết nối thất bại với lỗi nói rõ như vậy. Không thể cấu hình thiết bị để dùng một trong hai, và một chính sách token mã hóa mật khẩu bằng chúng cũng bị từ chối. Máy chủ của chính HotLoop đưa ra cả hai bên cạnh các chính sách hiện đại và không thể tắt, nên điều này được thực hiện trên một máy chủ thật, và các bài kiểm tra xác nhận URI của cả hai chính sách không xuất hiện trong những gì trình điều khiển gửi.
- **Khi thiết bị không nêu chính sách, nó ưu tiên `Basic256Sha256`, rồi `Aes128_Sha256_RsaOaep`, rồi `Aes256_Sha256_RsaPss`**, bất kể máy chủ cho chúng mức bảo mật nào. Thứ tự dựa vào mức độ phổ biến của từng cái, không phải độ mạnh. Một số máy chủ không mở được kênh với `Aes256_Sha256_RsaPss` và đóng kết nối mà không nói lý do, nên nó chỉ được dùng khi thiết bị nêu tên nó.
- **Nếu không có gì khớp, lỗi liệt kê những gì máy chủ thực sự đưa ra**, kèm chính sách và id chính sách token của từng endpoint, để có thể sửa cấu hình chỉ từ thông báo.

#### Chứng chỉ riêng của client

Mọi chế độ bảo mật đều cần một chứng chỉ ứng dụng. Nếu thiết bị nêu `certFile` và `keyFile`, chúng được dùng nguyên trạng, sau các kiểm tra (RSA, ít nhất 2048 bit, chưa hết hạn). Nếu không, một chứng chỉ tự ký được tạo ở lần dùng đầu và giữ trong thư mục PKI: RSA-2048, năm năm, URI ứng dụng `urn:hotloop:client:<host name>` trong subject alternative names, khóa ở chế độ `0600`, chứng chỉ ở `0644` và các thư mục ở `0750`. Bố cục phản chiếu bố cục của máy chủ OPC UA:

```
own/cert.pem, own/key.pem   this client's certificate
trusted/                    server certificates an operator has approved
rejected/                   server certificates the driver turned away
```

Nó không được tạo lại ở lần khởi động thông thường, nên một máy chủ đã được bảo tin tưởng nó sẽ không phải được bảo lại. Nó chỉ được thay, kèm cảnh báo rằng mọi máy chủ phải chấp thuận chứng chỉ mới, nếu không đọc được, không phải RSA từ 2048 bit trở lên, hoặc còn dưới 30 ngày. Các thiết bị khởi động cùng lúc dùng chung một chứng chỉ thay vì mỗi thiết bị tự ghi một cái.

Thư mục phải ghi được và bền vững. Trong Helm chart, đó là `opcuaClient.persistence.enabled` (mặc định tắt, vì nó thêm một volume vào bản cài đặt hiện có); trên relay, đó là volume `/data` sẵn có. Nếu không có thư mục ghi được, một thiết bị bảo mật báo lỗi nêu tên biến cần đặt, thay vì kết nối bằng chứng chỉ sẽ mất ở lần khởi động lại kế tiếp.

**Máy chủ** cũng phải tin tưởng chứng chỉ này, và đó là cài đặt của chính máy chủ. Với máy chủ của chính HotLoop, đó là cùng một thao tác: chứng chỉ của trình điều khiển xuất hiện trong thư mục `rejected/` của máy chủ sau lần thử bị từ chối đầu tiên, và chuyển nó sang `trusted/` là chấp thuận. Khi máy chủ đóng kết nối trong lúc kênh bảo mật đang mở, cách nhiều máy chủ từ chối chứng chỉ mà chúng không tin, lỗi nêu tên tệp chứng chỉ và dấu vân tay của client này để người vận hành biết cần tìm gì trên máy chủ.

#### Chấp thuận chứng chỉ của máy chủ

Với chế độ bảo mật, hoặc với mật khẩu cần được mã hóa bằng khóa của máy chủ, **trình điều khiển không chấp nhận bất kỳ chứng chỉ nào máy chủ đưa ra.** Nó chỉ tin chứng chỉ nếu chứng chỉ được ghim trong `serverCertThumbprints` của thiết bị hoặc đúng là chứng chỉ trong `trusted/`. Bất cứ thứ gì khác được ghi vào `rejected/<thumbprint>.der` và kết nối thất bại, trước khi bất kỳ thông tin xác thực nào được gửi, với một thông báo như sau:

```
opcua: the server at opc.tcp://plc-01:4840 presented a certificate that is not
trusted (subject "CN=PLC01", SHA-1 thumbprint 5A6DB35A..., expires 2031-09-18).
It has been saved to /data/opcua-client-pki/rejected/5A6DB35A....der. To approve
it, first check that the thumbprint matches the one the server shows, then move
that file into /data/opcua-client-pki/trusted (the next connection attempt picks
it up; no restart is needed). Alternatively pin it by adding the thumbprint to
this device's serverCertThumbprints. Until then this device will not connect
```

Hãy kiểm tra dấu vân tay với màn hình của chính máy chủ trước khi chấp thuận: phép so sánh đó là toàn bộ quyết định tin cậy. Sau đó `mv` tệp vào `trusted/` (cả tệp PEM và DER đều được đọc), và thiết bị sẽ kết nối ở lần thử kế tiếp, nằm trong khoảng thời gian kết nối lại của runtime. Một vài chi tiết:

- Sự tin cậy dựa trên đúng chứng chỉ đó, không dựa trên chuỗi. Một máy chủ có chứng chỉ do CA cấp được chấp thuận bằng cách đặt chính chứng chỉ của máy chủ đó vào `trusted/`, giống chứng chỉ tự ký. Tin tưởng một CA không được hỗ trợ.
- Một chứng chỉ đã hết hạn nhưng đã được người vận hành chấp thuận vẫn được tin, kèm một cảnh báo trong log ở mỗi lần kết nối. Từ chối thứ mà người vận hành đã chấp thuận chỉ đẩy họ về phía `insecureSkipVerify`.
- Một tệp trong `trusted/` không phải là chứng chỉ sẽ bị bỏ qua và được báo cáo, và không làm các máy chủ đã chấp thuận khác không truy cập được.
- `rejected/` chứa tối đa 256 tệp, nên một máy chủ đưa ra chứng chỉ khác ở mỗi kết nối không thể làm đầy đĩa. Quá mức đó kết nối vẫn bị từ chối, và thông báo nói rằng tệp không được giữ lại và cách vẫn chấp thuận chứng chỉ.
- `insecureSkipVerify` tắt việc kiểm tra. Khi đó một bên nằm trên đường truyền có thể mạo danh máy chủ và đọc những gì gửi tới nó, kể cả mật khẩu. Mặc định nó tắt và cảnh báo, kèm dấu vân tay của chứng chỉ, ở mỗi lần kết nối.

Một thiết bị ẩn danh trên kênh không bảo mật không cần gì trong số này, vì không có gì được ký hay mã hóa bằng khóa của máy chủ.

#### Thông tin xác thực

Mật khẩu bị từ chối, trước khi gửi, trừ khi kênh được bảo mật và có thứ gì đó mã hóa mật khẩu. Trình điều khiển quyết định như sau, dựa trên những gì máy chủ đưa ra cho endpoint đã khớp:

| Kênh | Chính sách token tên người dùng của máy chủ | Kết quả |
|---|---|---|
| `SignAndEncrypt` | mã hóa mật khẩu (trường hợp thường gặp) | kết nối |
| `SignAndEncrypt` | không mã hóa | kết nối: kênh được mã hóa mang nó, và log ghi nhận điều đó |
| `Sign` | mã hóa mật khẩu | kết nối |
| `Sign` | không mã hóa | **bị từ chối** trừ khi có `allowInsecureCredentials`. `Sign` xác thực thông điệp nhưng không che giấu chúng. |
| `None` | mã hóa mật khẩu | **bị từ chối** trừ khi có `allowInsecureCredentials`. Trên kênh không bảo mật, khóa dùng để mã hóa mật khẩu đến từ một phản hồi mà không gì xác thực, nên bất kỳ ai sửa được lưu lượng đều có thể khôi phục mật khẩu. Khi chọn bật, nó kết nối kèm cảnh báo. |
| `None` | không mã hóa | **bị từ chối** trừ khi có `allowInsecureCredentials` |

**Tên người dùng qua `securityMode` `None` bị từ chối ngay cả khi chính sách token của máy chủ mã hóa mật khẩu.** Mã hóa mà kẻ tấn công chọn được khóa thì không bảo vệ trước kẻ tấn công đó, và trên kênh không bảo mật, chứng chỉ dùng để mã hóa mật khẩu được lấy từ phản hồi của máy chủ cho `CreateSession`, thứ mà không gì xác thực (bài kiểm tra bên dưới thay một chứng chỉ khác vào và khôi phục mật khẩu). Lỗi nêu điều này và chỉ cách sửa, `securityMode` `SignAndEncrypt`. Phiên ẩn danh không bị ảnh hưởng.

`allowInsecureCredentials` là công tắc duy nhất cho phép mật khẩu được gửi đi theo những điều kiện đó. Mặc định nó tắt và cảnh báo ở mỗi lần kết nối khi chính nó là thứ cho phép kết nối. Khi chính sách token mã hóa mật khẩu, nó thay đổi những gì một kẻ nghe lén đọc được, không thay đổi những gì một bên can thiệp vào lưu lượng đọc được: xem [những gì đi qua mạng](#những-gì-đi-qua-mạng). Ngay cả khi có nó, chứng chỉ của máy chủ vẫn phải được chấp thuận trước khi mật khẩu được mã hóa bằng chứng chỉ đó.

Mật khẩu là một secret ở mọi nơi trình điều khiển và API xử lý nó:

- **Phản hồi API.** Nó được thay bằng `[redacted]` trong mọi phản hồi trả về một thiết bị (`GET /api/devices`, `GET /api/devices/{id}` và phản hồi của lệnh lưu), nên một viewer, người có `devices.read`, không đọc được. Từ 4.15.1 điều này đúng cho mọi vai trò, kể cả admin, và cho thông tin xác thực của mọi giao thức, không chỉ giao thức này. Lưu lại một thiết bị với giá trị giữ chỗ thì giữ nguyên mật khẩu đã lưu; một giá trị mới thay thế nó; một chuỗi rỗng xóa nó; giá trị giữ chỗ cho một thiết bị không có mật khẩu bị từ chối thay vì được lưu. Bỏ trống trường giờ giữ nguyên nó (ở 4.15.0 thì xóa). Các quy tắc đầy đủ nằm ở [Xác thực và người dùng](/vi/iot/authentication/#thông-tin-xác-thực-của-thiết-bị-chỉ-ghi). Trình soạn thiết bị trên giao diện web hiển thị cấu hình đúng như API trả về và lưu đúng những gì nó hiển thị, điều mà cách này xử lý, nên sửa một thiết bị không làm mất mật khẩu của nó. (Các bài kiểm tra thực hiện điều đó qua API, không qua trình duyệt.)
- **Log và lỗi.** Cả các dòng log của trình điều khiển lẫn bất kỳ lỗi nào nó trả về đều không chứa mật khẩu: các thông báo được tạo từ mã trạng thái và các cài đặt không bí mật của thiết bị. Các bài kiểm tra thu log của tiến trình, log của máy chủ và các lỗi, rồi tìm mật khẩu trong tất cả chúng.
- **Công cụ và tài nguyên MCP, luồng sự kiện trực tiếp, log hệ thống.** Không cái nào trả về cấu hình của thiết bị (mỗi cái mô tả một thiết bị qua một tập trường cố định), và các bài kiểm tra gọi mọi công cụ và tài nguyên, mở luồng và đọc log hệ thống khi có một mật khẩu được cấu hình, và không tìm thấy nó ở đâu.
- **Cơ sở dữ liệu và bản sao lưu.** Mật khẩu được lưu trong cột `config` của thiết bị như của các trình điều khiển khác. Đến 4.16.0 nó ở dạng rõ và bản sao lưu chứa nó. Từ 4.17.0 nó được mã hóa bằng một khóa giữ bên ngoài cơ sở dữ liệu (xem "Mã hóa khi lưu" bên dưới), nên một bản dump hay bản sao lưu chỉ chứa văn bản mã hóa. Dù thế nào, hãy xem [Sao lưu và khôi phục](/vi/iot/backup/#bảo-vệ-các-tệp-sao-lưu) và bảo vệ cơ sở dữ liệu cùng volume sao lưu cho phù hợp.
- **Relay.** Một tệp thiết bị cũng mang mật khẩu. Trong Helm chart, hãy đặt tệp thiết bị có thông tin xác thực vào một Secret và nêu tên nó trong `devicesSecret`; các thiết bị đặt trực tiếp trong values của chart sẽ nằm trong một ConfigMap. Một tệp thiết bị được đẩy qua fleet config push được phát hành, retained, lên một topic MQTT, nên broker phải có TLS và giới hạn ai được đọc topic đó.

Một mật khẩu sai là một lỗi rõ ràng, chỉ trong một lần thử, không treo và không thử lại bên trong trình điều khiển:

```
opcua: authentication rejected: the server at opc.tcp://plc-01:4840 rejected the
user name and password for "svc-hotloop" (StatusBadUserAccessDenied). ...
```

Sau đó runtime chờ **mười phút** (dao động từ năm đến mười) trước lần thử kế tiếp, thay vì leo qua cơ chế backoff kết nối lại thông thường (`HOTLOOP_RECONNECT_MAX`, mặc định 60 giây). Hai điều khiến một lần đăng nhập bị từ chối tốn kém hơn khi lặp lại so với một sự cố mạng. Một máy chủ khóa tài khoản sau vài lần thất bại biến mọi lần thử lại nhanh thành sự cố cho bất kỳ ai khác dùng tài khoản đó. Và mỗi lần đăng nhập bị từ chối có thể để lại trên máy chủ một **phiên đã được tạo nhưng chưa bao giờ được kích hoạt**, tính vào giới hạn phiên của nó cho đến khi hết thời gian chờ (thư viện yêu cầu hai mươi phút; `sessionTimeoutMs` thay đổi giá trị này): với máy chủ của chính HotLoop, một thiết bị sai mật khẩu thử lại mỗi vài giây đã làm đầy giới hạn mặc định hai mươi phiên, sau đó máy chủ từ chối mọi client khác bằng `BadTooManySessions`. Một bộ điều khiển có bảng phiên nhỏ còn dễ bị ảnh hưởng hơn thế. Thiết bị không ngừng thử lại, nên một máy chủ được sửa mật khẩu ở phía nó sẽ phục hồi trong vòng mười phút mà không ai phải đụng tới HotLoop; sửa mật khẩu trên thiết bị, hoặc tắt rồi bật lại, sẽ khởi động một worker mới và nó thử ngay.

#### Những gì đi qua mạng

Đã đo, không phải suy luận: các bài kiểm tra đặt một proxy ghi lại giữa trình điều khiển và một máy chủ rồi tìm từng byte theo cả hai chiều. Việc tìm kiếm thấy những byte biết chắc là có ở đó (danh sách endpoint của máy chủ, gửi ở dạng rõ), điều cho thấy proxy đã ghi lại cuộc trò chuyện.

| Cấu hình | Mật khẩu | Tên người dùng | Node id và giá trị của tag |
|---|---|---|---|
| `SignAndEncrypt` | không nhìn thấy | không nhìn thấy | không nhìn thấy |
| `Sign` | không nhìn thấy (chính sách token mã hóa nó) | **đọc được** | **đọc được** |
| `None`, tên người dùng, chính sách token của máy chủ mã hóa (cần `allowInsecureCredentials`) | không nhìn thấy | **đọc được** | **đọc được** |
| `None`, ẩn danh | không áp dụng | không áp dụng | **đọc được** |
| một máy chủ đưa ra mật khẩu không mã hóa, kèm `allowInsecureCredentials` | **đọc được** | **đọc được** | tùy theo chế độ |

Hàng cuối được kiểm tra với một máy chủ không thực sự đưa ra điều đó: một bên đứng trước một máy chủ thật viết lại danh sách endpoint của nó để nói rằng mật khẩu không được mã hóa, trên kênh mà việc khám phá dùng và không gì xác thực. Đó cũng là cách các bài kiểm tra cho thấy việc từ chối: không có lựa chọn bật, trình điều khiển từ chối, chỉ mở kết nối khám phá, và không có thông tin xác thực nào trên đường truyền. Danh sách endpoint chính là thứ một bên nằm trên đường có thể viết lại, đó là lý do quy tắc của trình điều khiển được áp dụng cho những gì nó được báo, chứ không để máy chủ tự thực thi.

Một kênh không bảo mật có mật khẩu có một giới hạn mà bảng không cho thấy, và một bài kiểm tra cho thấy nó; đó là lý do trình điều khiển từ chối tổ hợp này nếu không có lựa chọn bật. Mật khẩu được mã hóa bằng chứng chỉ của máy chủ, giữ nó khỏi kẻ nghe lén, và trình điều khiển sẽ không gửi cho đến khi chứng chỉ đó được chấp thuận. Nhưng chứng chỉ mà thư viện OPC UA dùng để mã hóa là chứng chỉ trong phản hồi của máy chủ khi phiên được tạo, và trên kênh không bảo mật phản hồi đó không được xác thực. Một bên có thể sửa lưu lượng đặt chứng chỉ của chính nó vào đó, và mật khẩu khi ấy được mã hóa bằng khóa của bên đó: bài kiểm tra làm đúng như vậy, giải mã mật khẩu bằng khóa đã thay và lấy lại được nó. **Qua `Sign` hay `SignAndEncrypt`, cùng bên đó không làm được**, vì phản hồi được bảo vệ bằng những khóa nó không có. Không có `allowInsecureCredentials`, trình điều khiển từ chối gửi mật khẩu hoàn toàn, và bài kiểm tra cho thấy cùng bên đó khi ấy không lấy được gì; khi có nó, trình điều khiển cảnh báo ở mỗi lần kết nối. Hãy dùng `SignAndEncrypt` ở bất cứ nơi nào máy chủ cung cấp; một kênh không bảo mật có mật khẩu, đã được chọn bật, chỉ bảo vệ khỏi kẻ nghe lén và không hơn.

#### Kết nối lại

Cơ chế kết nối lại riêng của thư viện OPC UA bị tắt, và runtime tự kết nối lại. Thư viện, khi mất phiên, mở một phiên mới với thông tin xác thực đã được cấp và, khi máy chủ từ chối chúng, thử lại ngay lập tức không có độ trễ: đã đo được khoảng hai mươi lần đăng nhập bị từ chối trong mười hai giây, với một máy chủ đã bị đổi mật khẩu. Đó là cách một tài khoản bị khóa với tất cả những ai dùng chung. Giờ khi mất phiên, `Poll` báo lỗi, worker của runtime đóng trình điều khiển và mở một cái mới, cái mới phát hiện các endpoint, kiểm tra chứng chỉ của máy chủ và đăng nhập lại, với backoff có dao động của runtime và khoảng chờ mười phút sau một lỗi xác thực. Việc khởi động lại máy chủ được vượt qua theo cùng cách: thiết bị đọc giá trị mới sau khi khởi động lại, đã đăng nhập lại, điều mà các bài kiểm tra xác nhận bằng cách đếm số lần đăng nhập của máy chủ và đổi giá trị sau khi khởi động lại.

Một thiết bị không có tag nào thì không có gì để đọc, và cho đến 4.15.2 điều đó nghĩa là lần poll của nó không gửi gì cả. Máy chủ đóng phiên nhàn rỗi sau thời gian chờ của phiên, thiết bị vẫn nói là đã kết nối vì không ai hỏi máy chủ điều gì, và mọi lần duyệt đều thất bại với `BadSessionIDInvalid` cho đến khi tiến trình được khởi động lại. Đó là mọi thiết bị ngay vào lúc có người thêm nó và bấm Discover tags. Ignition đã bắt được lỗi này. Giờ một thiết bị không có tag đọc trạng thái của máy chủ ở mỗi lần poll, giữ phiên sống và nhận ra khi nó chết, và một lần duyệt thấy phiên đã mất sẽ báo cáo để runtime kết nối lại.

Một tag chưa thay đổi từ trước khi phiên bắt đầu giờ đọc giá trị hiện tại với chất lượng tốt. Trước đây, số đọc giữ chỗ được báo trong lúc chờ giá trị đầu tiên mới hơn nhãn thời gian nguồn của chính giá trị đó, và runtime giữ số đọc mới nhất rồi bỏ giá trị, nên một tag ổn định đọc là bad cho đến lần nó đổi kế tiếp.

#### Đã kiểm thử gì và chưa kiểm thử gì

OPC UA đã được chạy với Ignition 8.3.9 và với các máy chủ OPC UA độc lập, với đăng nhập ẩn danh và bằng tên người dùng cùng mật khẩu qua `None`, `Sign` và `SignAndEncrypt`, và trên máy vật lý vào 2026-11-17. Mỗi máy chủ trong sản xuất có thói quen riêng về những chính sách nó đưa ra và cách nó từ chối một chứng chỉ, nên hãy coi lần kết nối đầu tiên tới máy chủ của một nhà cung cấp mới là công việc nghiệm thu.

Cần biết:

- Giờ mỗi lần kết nối đều hỏi máy chủ các endpoint của nó trước, và một thiết bị không có tùy chọn bảo mật cần một endpoint không bảo mật liệt kê một chính sách token ẩn danh có id. Một máy chủ chấp nhận phiên ẩn danh mà không liệt kê chính sách đó sẽ bị từ chối, với một lỗi liệt kê những gì nó đưa ra.
- Xác thực người dùng bằng chứng chỉ X.509 và issued-token không được triển khai cho trình điều khiển. `certFile` của một thiết bị là chứng chỉ ứng dụng của nó.
- Sự tin cậy dựa trên đúng chứng chỉ. Tin tưởng một tổ chức cấp chứng chỉ và thu hồi chứng chỉ không được hỗ trợ.
- Các chính sách bảo mật đường cong elliptic không được hỗ trợ, và các máy chủ từ chối khám phá trên kênh không bảo mật cũng không.
- Một đường mạng bị đứt mà không đầu nào thấy nó đóng sẽ để thiết bị ở lại các giá trị cuối cùng cho đến khi hệ điều hành bỏ kết nối.
- Một số máy chủ không mở được kênh với `Aes256_Sha256_RsaPss`.
- Máy chủ của chính HotLoop chấp nhận mật khẩu tối đa 72 byte. Máy chủ khác có thể có giới hạn riêng.

#### Ignition 8.3

Đã kiểm chứng với **Ignition 8.3.9**, bản ổn định hiện tại, trong chính container image của Inductive Automation: trình điều khiển của HotLoop là client, máy chủ OPC UA của Ignition ở đầu bên kia, `Basic256Sha256` với `SignAndEncrypt`, đăng nhập bằng tên người dùng và mật khẩu. Duyệt tìm thấy các tag của Ignition dưới `nsu=urn:inductiveautomation:ignition:opcua:tags`, và các tag đồng hồ, CPU, bộ nhớ và thời gian hoạt động của `[System]/Gateway` được nhập và đọc với chất lượng tốt, được đẩy qua subscription.

Một gateway 8.3 nguyên bản sẽ chặn bạn bốn lần trước khi HotLoop kịp nói gì:

1. **Máy chủ OPC UA của nó chỉ lắng nghe trên localhost.** Ngay khi cài, 8.3 gắn cổng 62541 vào `localhost`, nên một HotLoop ở bất kỳ nơi nào khác chỉ nhận được từ chối kết nối và không gì khác. Trong Gateway, ở phần cài đặt máy chủ OPC UA, hãy đặt Bind Addresses thành `0.0.0.0`.
2. **Mặc định các tag không có trên OPC UA.** Hãy bật Expose Tag Providers, nếu không thứ một lần duyệt tìm thấy chỉ là chẩn đoán của chính máy chủ và các thư mục thiết bị.
3. **Chứng chỉ, theo cả hai chiều.** HotLoop từ chối chứng chỉ của Ignition cho đến khi bạn chấp thuận nó, như ở trên. Ignition từ chối chứng chỉ của HotLoop cho đến khi bạn tin tưởng nó trong chứng chỉ máy chủ OPC UA của Gateway. Trên đĩa, đó là chuyển nó từ `data/config/local/com.inductiveautomation.opcua/server/security/pki/rejected/certs` sang `.../trusted/certs`, không cần khởi động lại. **Ignition không đặt tên tệp đó theo dấu vân tay SHA-1 mà HotLoop ghi log.** Hãy mở chứng chỉ và so dấu vân tay; tên tệp sẽ không khớp và đó không phải dấu hiệu của kẻ mạo danh.
4. **Đăng nhập OPC UA là `opcuauser` / `password`** trong nguồn người dùng `opcua-module`, ở mọi bản cài mới. Hãy đổi nó trước khi có bất cứ thứ gì thật kết nối.

Chỉ những gì máy chủ của 8.3 cung cấp ngay khi cài mới được thử theo chiều này: `Basic256Sha256` và `SignAndEncrypt`.

**Chiều ngược lại cũng đã được kiểm chứng: client OPC UA của Ignition 8.3.9 đọc máy chủ OPC UA của HotLoop**, đăng nhập với tư cách viewer của HotLoop, qua mọi chính sách và chế độ bảo mật mà Ignition cung cấp. Phần thiết lập, sự tin cậy chứng chỉ theo cả hai chiều, các điểm cần lưu ý và ma trận chính sách nằm ở [Máy chủ OPC UA](/vi/edge/opc-ua-server/#ignition-83-làm-client). Nó đã tìm ra hai lỗi của HotLoop, cả hai đã được sửa: máy chủ tạo chứng chỉ mới mỗi lần container của nó được tạo lại, làm hỏng sự tin cậy của Ignition sau mỗi lần nâng cấp, và Discover tags khai báo mọi tag là float, nên một tag văn bản đến Ignition là `Bad_TypeMismatch` (ở trên).

Bảng lộ trình có những gì mỗi lần chạy đã kiểm tra.

### OPC UA PubSub (UADP)

Một loại OPC UA khác: không phải client hỏi máy chủ, mà là một publisher gửi các DataSet dưới dạng datagram UDP đến bất kỳ ai đang lắng nghe, unicast hoặc multicast (OPC 10000-14, mã hóa UADP). HotLoop subscribe, ở vai trò thiết bị, và publish, ở vai trò một cài đặt.

**Subscribe.** Thêm một thiết bị với giao thức `opcua-pubsub`. Địa chỉ là nơi để lắng nghe: `udp://239.0.0.1:4840` tham gia một nhóm multicast, `udp://:4840` lắng nghe unicast. Địa chỉ của tag là `<DataSetWriterId>/<field index>`, vị trí của trường trong DataSet của publisher tính từ 0: `1000/3` là trường thứ tư mà writer 1000 publish. UADP không mang tên trường (chúng nằm trong một DataSetMetaData mà publisher phục vụ bằng cách khác, hoặc hoàn toàn không có), nên vị trí là điều một datagram có thể nói. Một trường là mảng được đọc từng phần tử một: `1000/3[17]` là giá trị thứ mười tám của mảng là trường thứ tư. Browse liệt kê các trường đã nghe thấy, kèm kiểu của chúng, và một mảng thì liệt kê theo các phần tử (1000 phần tử đầu).

```json
{"publisherId":"2234","writerGroupId":100,"interface":"eth0","timeoutMs":30000,
 "dataSets":[{"writerId":62541,"types":["Float","UInt16","Boolean","Int32","Double"]}]}
```

- `publisherId` và `writerGroupId` giữ một thiết bị chỉ theo một publisher và một nhóm. Rỗng và bằng không thì nhận tất cả. Đó là cách nhiều thiết bị dùng chung một địa chỉ: một publisher gửi hai WriterGroup tới `udp://:4840` là hai thiết bị ở đó, một với `"writerGroupId":1` và một với `"writerGroupId":2`.
- Các thiết bị có thể dùng chung một địa chỉ và cổng. HotLoop mở một socket cho nó (một lần tham gia, đối với một nhóm multicast trên một card) và chuyển mọi datagram cho mọi thiết bị trên đó. Mỗi thiết bị sau đó áp dụng `publisherId`, `writerGroupId` và `dataSets` của riêng nó, nên mỗi thiết bị thấy toàn bộ luồng của publisher của nó và không có luồng nào bị chia giữa các thiết bị. Socket đóng khi thiết bị cuối cùng trên đó bị gỡ hoặc dừng, và thiết bị kế tiếp khởi động sẽ mở lại. Các thiết bị được khớp theo địa chỉ như được viết: `udp://:4840`, `udp://0.0.0.0:4840` và `udp://[::]:4840` là ba địa chỉ với HotLoop, và chúng có thể cùng tồn tại hay không tùy hệ điều hành, như xưa nay. Một nhóm multicast tham gia trên hai card khác nhau là hai socket. Không có gì thay đổi với thiết bị đứng một mình trên địa chỉ của nó.
- Nhóm, cổng và card đều là của thiết bị: không có gì cố định trong HotLoop. `udp://239.192.0.1:4850` với `"interface":"eth0"` tham gia nhóm đó trên card đó, và `udp://127.0.0.1:4842` lắng nghe một publisher trên cùng máy. Nhiều thiết bị có thể lắng nghe các nhóm và cổng khác nhau cùng lúc, hoặc cùng một nhóm.
- `interface` là card mạng mà nhóm multicast tham gia, theo tên (`eth0`, `lo`) hoặc theo một trong các địa chỉ IPv4 của nó (`127.0.0.1`). Máy có nhiều hơn một card cần nó. Một publisher trên cùng máy gửi tới một nhóm qua loopback (`IP_MULTICAST_IF` 127.0.0.1, TTL 0, loopback bật, không có route) được một thiết bị với `"interface":"lo"` hoặc `"127.0.0.1"` nghe thấy; khi không nêu interface và không có route, việc tham gia thất bại với `no such device` và nói rõ như vậy.
- `dataSets` chỉ dành cho RawData, loại không mang kiểu trên đường truyền: các kiểu trường của publisher, theo thứ tự, để đọc được các byte. Thông điệp Variant và DataValue tự mang kiểu. Mỗi mục là một tên kiểu (`"Float"`), và cũng có thể nói cách một khối giá trị được bố trí: `"Float*250"` là 250 trường nối tiếp nhau không có độ dài ở trước, cách một PLC gửi một khối REAL dưới dạng các trường riêng viết; `"Float[250]"` là một trường mảng gồm tối đa 250 giá trị, được viết như stack của OPC Foundation viết một mảng RawData (một số đếm Int32, các giá trị và đệm số không cho đủ 250); và `"String(40)"` là một String đệm đến 40 byte, đứng một mình hoặc như `"String(40)[4]"`.
- Key frame thay các trường của một DataSet; delta frame thay những trường mà chúng nêu tên; keep alive chứng tỏ publisher còn sống. Một thông điệp bị mất (một khoảng trống trong số thứ tự) đánh dấu các tag của DataSetWriter đó là **uncertain** cho đến key frame kế tiếp của nó, vì một delta có thể đã mất cùng. Một thay đổi trong phiên bản cấu hình của DataSet làm quên mọi trường cho đến khi một key frame nói chúng giờ có nghĩa gì.
- Một writer im lặng quá `timeoutMs` (30 giây nếu không đặt) đọc là **bad** kèm lý do đó, và một thiết bị không nghe thấy gì từ publisher của nó trong thời gian chờ là down. Một trường mà publisher đánh dấu Bad là bad, và một trường nó đánh dấu Uncertain là uncertain; lý do là mã trạng thái.
- Thời gian của số đọc là của publisher, lấy từ trường, DataSetMessage hoặc NetworkMessage, khi nó được đặt và không vượt quá một phút so với đồng hồ này, và nếu không thì là thời điểm nó đến.
- Mảng được đọc trong thông điệp Variant và DataValue (một số đếm Int32 và các giá trị, OPC 10000-6 5.2.2.16; một mảng nhiều chiều đến dưới dạng phẳng, từng hàng một) và, với một layout, trong RawData. Một số đếm mà datagram không thể chứa bị từ chối trước khi tạo bất cứ thứ gì cho nó.
- Một subscriber đọc dữ liệu. Có thể hỏi publisher những gì, và thiết bị hỏi bằng cách nào, nằm ở Metadata và khám phá bên dưới; một datagram không phải loại mà thiết bị đọc sẽ bị từ chối, được đếm theo lý do, và không bao giờ bị đoán.

**Publish.** Tắt cho đến khi `HOTLOOP_UADP_PUBLISH_ENABLED` được đặt, trong Edge và Gateway (các sản phẩm có máy chủ OPC UA). Nó gửi các tag mà một layout nêu tên:

```json
{"dataSets":[{"writerId":1,"name":"press","configMajor":1,"fields":[
  {"device":"press-01","tag":"Zone1_Temp","type":"Float"},
  {"device":"press-01","tag":"Cycle","type":"UInt32"}]}]}
```

| Biến | Mặc định | <span class="sr-only">Chi tiết</span> |
|---|---|---|
| `HOTLOOP_UADP_PUBLISH_ADDRESS` | | `udp://239.0.0.1:4840` cho một nhóm multicast, `udp://host:4840` cho một subscriber |
| `HOTLOOP_UADP_PUBLISH_LAYOUT_FILE` hoặc `_LAYOUT` | | layout ở trên, dưới dạng tệp hoặc nội tuyến (tệp được ưu tiên) |
| `HOTLOOP_UADP_PUBLISH_PUBLISHER_ID` | `1` | một số hoặc một văn bản |
| `HOTLOOP_UADP_PUBLISH_WRITER_GROUP_ID` | `1` | |
| `HOTLOOP_UADP_PUBLISH_INTERVAL` | `1s` | |
| `HOTLOOP_UADP_PUBLISH_KEY_FRAME_EVERY` | `10` | tối đa chừng này chu kỳ giữa các key frame |
| `HOTLOOP_UADP_PUBLISH_DATAVALUE` | `false` | các trường DataValue (giá trị, trạng thái, thời gian) thay vì Variant |
| `HOTLOOP_UADP_PUBLISH_DELTA_FRAMES` | `false` | một DataSet đã thay đổi được gửi dưới dạng delta frame (chỉ các trường thay đổi) giữa các key frame |
| `HOTLOOP_UADP_PUBLISH_METADATA_EVERY` | `10` | tên và kiểu trường của mỗi DataSet được thông báo sau mỗi chừng này khoảng; `0` không gửi gì |
| `HOTLOOP_UADP_PUBLISH_INTERFACE`, `_TTL` | của hệ thống, `1` | card mà multicast đi ra, và giới hạn hop của nó |

Một trường DataSet là một tag, một mảng gồm nhiều tag, hoặc một cấu trúc mà các thành viên là tag. Một tag là một số hoặc một đoạn văn bản, nên mảng và cấu trúc được dựng từ các tag trong bố cục:

```json
{"dataSets":[{"writerId":9,"name":"motor","configMajor":1,"fields":[
  {"device":"mtr","tag":"Speed","type":"Float"},
  {"name":"Zones","type":"Float","elements":[{"device":"mtr","tag":"Z1"},{"device":"mtr","tag":"Z2"},{"device":"mtr","tag":"Z3"}]},
  {"name":"Phase","members":[
    {"name":"Volts","device":"mtr","tag":"V","type":"Float"},
    {"name":"Amps","device":"mtr","tag":"A","type":"UInt16"},
    {"name":"Label","device":"mtr","tag":"L","type":"String"}]}]}]}
```

`Zones` được gửi đi như một Variant mảng gồm ba Float và metadata của nó nói ValueRank 1 và một chiều là 3; `Phase` được gửi đi như một ExtensionObject theo mã hóa nhị phân và metadata của nó mang một StructureDescription (không gian tên `urn:hotloop:uadp:types`), để một subscriber chưa từng thấy nó vẫn có thể dựng bố cục. Trạng thái của một mảng hoặc cấu trúc là trạng thái xấu nhất trong các tag của nó: một tag xấu, hoặc chưa được đọc, làm cả trường thành Bad và nó đi ra chỉ với trạng thái mà không có giá trị; một tag không chắc chắn làm nó thành Uncertain; thời gian của nó là thời gian mới nhất trong các tag. Subscriber riêng của HotLoop đánh địa chỉ các thành viên là `9/1[0]` và `9/2.Volts`.

Mỗi DataSet đi ra trên DataSetWriter riêng của nó, mỗi cái một NetworkMessage. Một DataSet có giá trị đã thay đổi đi ra dưới dạng key frame (mọi trường), một cái không đổi dưới dạng keep alive, và một key frame ít nhất sau mỗi `KEY_FRAME_EVERY` khoảng để một bên đăng ký vào muộn hội tụ được. Key frame là đầy đủ, nên mất một datagram chỉ tốn một khoảng chứ không thành giá trị sai. Với `HOTLOOP_UADP_PUBLISH_DELTA_FRAMES=true`, một DataSet đã thay đổi đi ra dưới dạng delta frame, chỉ mang các trường đã đổi kể từ thông điệp trước và vị trí của chúng, và key frame vẫn đến ít nhất sau mỗi `KEY_FRAME_EVERY` khoảng; mất một delta khi đó tốn tối đa chừng ấy khoảng với một trường cũ, đó là cái giá của một thông điệp nhỏ hơn trên đường truyền chậm. Bên đăng ký riêng của HotLoop đọc được delta frame. value. Một tag lỗi được công bố bằng trạng thái của nó và không bao giờ bằng giá trị cuối; một tag chưa đọc được gì được công bố là `BadWaitingForInitialData`. Giá trị được kẹp theo kiểu đã công bố, không bị quay vòng. Bảo mật thông điệp không được hỗ trợ, nên việc này thuộc về một mạng mà nhà máy tin cậy. Các tag của cùng bố cục có thể được bên đăng ký riêng của HotLoop trên máy khác đọc.

**Những gì đã được chứng minh.** Một ngăn xếp OPC UA PubSub độc lập công bố tới bên đăng ký của HotLoop và đăng ký vào publisher của HotLoop qua multicast, và publisher của HotLoop được bên đăng ký riêng của HotLoop đọc đúng. **Bảo mật thông điệp.** Một thiết bị đăng ký có thể yêu cầu các NetworkMessage của publisher phải được ký, hoặc ký và mã hóa (OPC 10000-14 7.2.4.4.3), với hai chính sách mà đặc tả định nghĩa, `PubSub-Aes128-CTR` và `PubSub-Aes256-CTR`:

```json
{"publisherId":"2234","security":{"mode":"signAndEncrypt","policy":"PubSub-Aes128-CTR",
 "keys":[{"keyId":1,"signingKey":"<64 hex digits>","encryptingKey":"<32 hex digits>","keyNonce":"<8 hex digits>"}]}}
```

Khóa đặt thủ công là tĩnh: đặt ở cả hai phía dưới một SecurityTokenId (`keyId`), dạng hex hoặc base64. Chúng là bí mật, hiển thị là `[redacted]` và được giữ lại khi lưu. Một thiết bị giữ hai khóa chấp nhận một publisher chuyển từ khóa này sang khóa kia. Khi đặt `security`, một thông điệp không được ký (hoặc không được mã hóa, với `signAndEncrypt`), được ký bằng khóa khác, hoặc bị thay đổi trên đường đi sẽ bị từ chối và được đếm (`unsecured`, `signature`, `security_key`) trước khi bất cứ thứ gì trong đó được đọc. Publisher ký bằng `HOTLOOP_UADP_PUBLISH_SECURITY_MODE` (`sign` hoặc `signAndEncrypt`), `_POLICY`, `_KEY_ID`, `_SIGNING_KEY`, `_ENCRYPTING_KEY` và `_KEY_NONCE`.

**Security Key Service.** Các khóa xoay vòng đến từ một Security Key Service (OPC 10000-14, mục 8), theo mô hình kéo: một publisher hoặc subscriber gọi `GetSecurityKeys` (phương thức trên đối tượng PublishSubscribe, `i=15215`) qua một phiên OPC UA được ký và mã hóa với một tên người dùng, và nhận các khóa của một SecurityGroup: chính sách, SecurityTokenId đầu tiên, một ByteString cho mỗi khóa (khóa ký, khóa mã hóa và key nonce nối tiếp nhau), thời gian đến khóa kế tiếp và vòng đời của khóa. Một Gateway hoặc một Edge là một service như vậy: nó giữ các nhóm trong `HOTLOOP_UADP_SKS_GROUPS` (một danh sách JSON, một nhóm tên `default` nếu không đặt; `HOTLOOP_UADP_SKS_ENABLED=false` tắt nó):

```json
[{"id":"press","policy":"PubSub-Aes256-CTR","keyLifetime":"30m","maxFutureKeys":2,"maxPastKeys":1,"users":["plc-gw"]}]
```

Service tạo khóa hiện hành mới khi vòng đời của khóa cũ kết thúc và đã giữ sẵn các khóa tương lai, nên một client đã lấy chúng vẫn chạy tiếp qua lần đổi; TokenId tăng thêm một và bắt đầu lại ở 1 sau 4294967295. Phương thức chỉ được trả lời trên kênh Sign and Encrypt (nếu không là `BadSecurityModeInsufficient`), không bao giờ cho phiên ẩn danh, và chỉ cho một người dùng HotLoop được đọc tag và giữ quyền `pubsub.keys` (vai trò admin giữ mọi quyền; người dùng khác nhận nó trong một danh sách quyền tường minh), với các nhóm trong `users` của nhóm hoặc mọi nhóm khi nó không liệt kê nhóm nào. Mỗi lệnh gọi nằm trong nhật ký hệ thống. Phiên của người dùng có vai trò SecurityKeyServerAccess, chỉ giữ Call và không gì khác; tài khoản còn là Observer, nên nó đọc những gì một Observer đọc. Một nhóm không tồn tại được trả lời như một nhóm mà người dùng không được phép.

Một publisher lấy khóa từ một service bằng `HOTLOOP_UADP_PUBLISH_SKS_GROUP` và `HOTLOOP_UADP_PUBLISH_SECURITY_MODE`: khi `_SKS_ENDPOINT` để trống thì đó là service của chính tiến trình này, nếu không là của một máy chủ khác (`_SKS_USER`, `_SKS_PASSWORD`, `_SKS_PKI_DIR`, `_SKS_POLICY_URI`, `_SKS_FUTURE_KEYS`, và `_SKS_INSECURE_SKIP_VERIFY` cho phòng thí nghiệm). Một thiết bị subscriber lấy chúng bằng `"security":{"mode":"signAndEncrypt","sks":{"endpoint":"opc.tcp://gw:4840","username":"plc-gw","password":"...","group":"press"}}`. Chứng chỉ của client là của driver OPC UA (`pkiDir`, tạo ở lần dùng đầu tiên) và phải được service tin cậy; chứng chỉ của service để trong `trusted/` của thư mục đó, hoặc được ghi vào `rejected/` để duyệt bằng cách chuyển nó đi. Chính sách là của nhóm. Một publisher chưa có khóa thì không gửi gì, và không bao giờ gửi không bảo mật thứ được dặn phải bảo mật. Client khóa là của chính driver OPC UA (cùng cách chọn endpoint và danh sách tin cậy chứng chỉ), nên không có ngăn xếp OPC UA thứ hai nào được liên kết vào IoT hay relay. Các khóa được lấy lại sau mỗi lần xoay vòng; lần lấy thất bại được thử lại với thời gian chờ dài dần đến năm phút, và các khóa đang giữ tiếp tục được dùng cho đến khi hết hạn. Mật khẩu là bí mật, hiển thị là `[redacted]`.

**Metadata và khám phá.** Một publisher thông báo các DataSet của nó tên là gì và gồm những gì bằng một phản hồi khám phá mang DataSetMetaData, chia thành từng đoạn khi lớn (7.2.4.4.4, 7.2.4.6). Một thiết bị subscriber đọc chúng: các trường được đặt tên trong Browse (`writer1001_<field name>`), một DataSet RawData không cần kiểu `dataSets` trong cấu hình vì metadata đã mô tả bố cục, và một DataSet đổi phiên bản cấu hình sẽ bắt đầu lại từ key frame kế tiếp. `dataSets` của cấu hình vẫn thắng khi có cả hai. **Yêu cầu khám phá.** Một thiết bị subscriber hỏi publisher của nó, trong một yêu cầu khám phá (7.2.4.6), về những gì nó thiếu và không hỏi gì khác: DataSetMetaData của một DataSetWriter mà nó nghe thấy nhưng chưa có metadata (hoặc của mọi writer, trước khi nghe thấy cái nào), các endpoint OPC UA của publisher, và cấu hình của các DataSetWriter mà nó đã nghe thấy (WriterGroup, tên các writer, số key frame và nội dung trường). Một thiết bị multicast hỏi trên nhóm của nó; một thiết bị unicast hỏi địa chỉ mà các datagram của nó đến từ đó, trên cổng 4840 (`discoveryPort`). Mỗi loại được hỏi nhiều nhất mười giây một lần, và một publisher không trả lời thì được hỏi thưa hơn, tới năm phút một lần. `"discovery":false` trong tùy chọn của thiết bị sẽ tắt nó. Những gì trả về nằm trong thống kê của thiết bị (`Endpoints`, `WriterConfigs`). Một publisher trả lời (`HOTLOOP_UADP_PUBLISH_DISCOVERY`, bật; `_DISCOVERY_LISTEN` cho địa chỉ unicast nó nghe, mặc định `udp://:4840`): metadata của các DataSet được hỏi, một phản hồi nói `BadNotFound` với DataSetWriterId mà nó không có, các endpoint của nó (mọi endpoint của máy chủ OPC UA của tiến trình này, kèm chứng chỉ) và một WriterGroupDataType với các DataSetWriter của nó. Câu trả lời đi tới địa chỉ mà publisher xuất bản tới, không bao giờ tới người đã hỏi, nên một yêu cầu không thể chỉ nó về phía người khác, và một yêu cầu vừa được trả lời không được trả lời lại. Một publisher được bảo mật chỉ nghe các yêu cầu được bảo mật cùng cách. Một subscriber niêm phong mọi yêu cầu bằng một sealer, nên bộ đếm của message nonce tăng từ yêu cầu này sang yêu cầu khác (thư viện của OPC Foundation bỏ một bộ đếm đã thấy). Một phản hồi được đọc dù các cấu trúc của nó để trần, như publisher Siemens ghi, hay mỗi cái mang một độ dài UInt32 ở phía trước, như thư viện của OPC Foundation ghi (cách đóng khung của nó không có trong OPC 10000-14 1.05: 7.2.4.1, 7.2.4.6.4 Table 170 và 7.2.4.6.6 Table 172 nêu mã hóa trần của Part 6); HotLoop ghi chúng ở dạng trần.

**Trường cấu trúc, sự kiện.** Một trường mà siêu dữ liệu cho là cấu trúc được đọc thành các thành viên của nó, mà một tag địa chỉ hóa như `1001/0.Value` (và `1001/7[2].Angle` cho một phần tử của mảng cấu trúc); một cấu trúc gửi trong Variant được đọc khi siêu dữ liệu mô tả nó. Các cấu trúc có trường tùy chọn và union được báo theo tên, không đoán. Một Event DataSetMessage được áp dụng như các trường nó mang và để yên phần còn lại (`Events` trong thống kê của thiết bị); bố cục của nó là của một key frame (7.2.4.5.7), đọc từ đặc tả. Một số publisher ghi FieldCount trước một key frame RawData, điều mà đặc tả không làm; thiết bị được báo bằng `"rawFieldCount":true`.

### CODESYS

Một PLC chạy runtime CODESYS Control (Linux SL, ARM64, thiết bị ARM giá rẻ, Windows, PLC ảo), được đọc và ghi theo những cái tên mà lập trình viên của nó đã đặt cho các biến: `Application.GVL_Line.rTemp`, không phải id nút. Đó là driver OPC UA kèm những thứ mà một PLC CODESYS cần thêm, nên mọi thứ trong [OPC UA: bảo mật và thông tin xác thực](#opc-ua-bảo-mật-và-thông-tin-xác-thực) đều áp dụng cho nó và các tùy chọn của nó chính là những tùy chọn đó.

**Cảnh báo riêng của PLC.** Một dự án có Alarm Configuration giữ các cảnh báo của nó trong bộ quản lý cảnh báo của PLC. Với khối của thư viện HotLoop Alarms trong dự án (xem [Cảnh báo CODESYS](/vi/iot/codesys-alarms/)), HotLoop hiển thị các cảnh báo đó trong danh sách cảnh báo của mình, từ lúc thiết bị kết nối, và một xác nhận thực hiện trong HotLoop sẽ quay lại bộ quản lý cảnh báo. Đã xác minh trực tiếp với một runtime CODESYS Control for Linux SL 4.22.0.0 thật: trip, xác nhận, reset và confirm.

**Tại sao là máy chủ OPC UA, và điều đó có nghĩa gì với PLC.** CODESYS tài liệu hóa một cách duy nhất để bên thứ ba đọc các biến của một bộ điều khiển, và đó là máy chủ OPC UA của chính runtime: Symbol Configuration của ứng dụng (hoặc, từ CODESYS 3.5 SP18, một IEC Symbol Set dưới Communication Manager) nói biến nào được publish và với quyền truy cập gì, và máy chủ phục vụ chúng. Giao thức kênh của CODESYS Gateway không được tài liệu hóa cho bên thứ ba và trình điều khiển này không nói giao thức đó. Vì vậy PLC phải publish những gì bạn muốn thấy:

1. Trong IDE, thêm một **Symbol Configuration** vào ứng dụng, với *Support OPC UA features* bật, rồi đánh dấu các biến, hoặc đánh dấu chúng trong phần khai báo bằng `{attribute 'symbol' := 'readwrite'}` (`'read'` cho chỉ đọc).
2. Tải xuống. Một PLC không có Symbol Configuration trả lời bước thiết lập bằng một thông báo nói hãy thêm một cái.
3. Một biến chỉ ghi được từ HotLoop khi symbol của nó là `readwrite` và người dùng mà nó kết nối với tư cách đó được phép ghi nó (*Symbol Rights* của thiết bị). HotLoop đọc mức truy cập và nói bên nào trong hai bên đã từ chối một lần ghi.

Nguồn: [Trợ giúp CODESYS, Symbol Configuration](https://content.helpme-codesys.com/en/CODESYS%20Communication/_cds_symbolconfiguration.html) và [IEC Symbol Set](https://content.helpme-codesys.com/en/CODESYS%20Communication/_comm_symbol_configuration.html) (tên symbol là `<application>.<POU>.<variable>`, quyền truy cập là đọc, ghi hoặc thực thi cho mỗi symbol, quyền của các nhóm nằm trên tab Symbol Rights của thiết bị, và OPC UA cần một chứng chỉ trên bộ điều khiển); [mô hình thông tin OPC UA của PLCopen cho IEC 61131-3](https://www.plcopen.org/download_file/view/16bedd4c-ff89-4abd-917a-18f419a7a29e/) (bản 1.02, bố cục bên dưới); OPC UA Part 5 (OperationLimits). Các node id là những gì một runtime 4.22.0.0 đã trả lời, mà trình điều khiển này được viết dựa theo; cách viết chính xác `|var|` là của runtime, không phải một hợp đồng được công bố, vì vậy một tag được địa chỉ hóa bằng symbol và trình điều khiển tự dựng node id.

**Bố cục.** Runtime publish, trong `DeviceSet` của OPC UA Device Integration, một thiết bị cho PLC, `Resources` bên dưới nó, và ứng dụng bên dưới đó, với `GlobalVars` (các danh sách biến) và `Programs` ở dưới. Node của một biến là `ns=<n>;s=|var|<device>.<application>.<list or program>.<variable>` trong namespace `CODESYSSPV3/3S/IecVarAccess`. Trình điều khiển tìm thiết bị và ứng dụng bằng cách duyệt, nên một tag vẫn sống sót khi dự án bị đổi tên.

**Địa chỉ.** Một symbol IEC, có hoặc không có ứng dụng:

```
Application.GVL_Line.rTemp        a variable of a variable list
GVL_Line.rTemp                    the same; the application is assumed
Application.PLC_PRG.nCount        a program's variable
GVL.motors[2].speed               a field of an element of an array of structures
nsu=CODESYSSPV3/3S/IecVarAccess;s=|var|CODESYS Control for Linux SL.Application.GVL.x
                                  a node id, if you have one
```

**Discover tags** liệt kê những gì ứng dụng xuất ra, theo các kiểu nó có: STRING là `string`, BYTE là `uint16`, TIME là `int64` (mili giây), kiểu liệt kê là `int32`, các độ rộng số nguyên giữ nguyên, REAL và LREAL là `float`. Runtime nói STRING, BYTE hay TIME là một kiểu của mô hình PLCopen (ví dụ `ns=3;i=3013`); trình điều khiển theo các tham chiếu `HasSubtype` của nó tới kiểu chuẩn mà nó thuộc về, đó cũng là cách một lần ghi vào BYTE được gửi dưới dạng Byte. Mỗi biến mang quyền truy cập mà symbol của nó được gán. Một cấu trúc và một mảng được đi vào trong: một điểm cho mỗi trường và mỗi phần tử. Nó bỏ qua các thuộc tính riêng của runtime (`|vprop|`), danh sách task và đối tượng Server.

Một mảng liệt kê 32 phần tử đầu (`arrayElements`), vì một bộ đệm một nghìn phần tử không phải là một nghìn thứ cho một màn hình Glass, và một tag có thể địa chỉ hóa bất kỳ phần tử nào bằng symbol của nó. Danh sách dừng ở `browseMaxNodes` và nói như vậy; `browseRoot` đặt thành một symbol (`Application.GVL_Demo`) liệt kê một phần của ứng dụng. Việc duyệt theo chiều rộng, nên các biến của một danh sách đến trước các phần tử của mảng, và các phản hồi được giữ ở kích thước mà runtime chấp nhận (nó đóng kết nối với phản hồi gồm một trăm mảng một nghìn phần tử).

Cấu hình: các tùy chọn OPC UA, và `device` (tên của PLC, chỉ khi runtime liệt kê nhiều hơn một), `application` (chỉ khi không cái nào tên là Application), `arrayElements`, `alarmSymbol` (khối HotLoop Alarms, chỉ để bỏ qua việc tìm kiếm nó). Một tùy chọn viết sai là một lỗi liệt kê các tùy chọn hợp lệ. Mật khẩu là bí mật, được lưu và che như mọi bí mật của thiết bị.

**Runtime đòi hỏi gì ở client.** Nó publish `OperationLimits` bằng 100 cho đọc, duyệt và monitored item trên mỗi yêu cầu, và từ chối yêu cầu lớn hơn bằng `BadTooManyOperations`. Trình điều khiển đọc các giới hạn đó khi kết nối và cắt mọi yêu cầu theo chúng, cho mọi thiết bị OPC UA (một runtime CODESYS là cái đầu tiên có vấn đề: trước đó trình điều khiển báo mọi tag được phát hiện là float và không đọc được tag nào của một thiết bị có hơn 100 biến). Lấy mẫu mặc định một giây và hàng đợi một mục, vì một PLC có một chu kỳ quét phải giữ và một gateway Ignition đang đọc nó không nên bị lấy mất; hãy đặt `samplingIntervalMs` để yêu cầu nhiều hơn.

**Tải xuống, khởi động lại và mất liên kết.** Khởi động lại runtime, hoặc nạp một chương trình mới, làm rớt phiên. Thiết bị chuyển sang ngắt kết nối, mọi tag đọc là bad với lý do "runtime của PLC không trả lời", và HotLoop tự kết nối lại với backoff và đọc các symbol như hiện giờ. Một symbol đang đọc được mà bị từ chối là đã biến mất hai lần liên tiếp được coi là một lần tải xuống mà runtime giữ nguyên phiên, và phiên bị bỏ để kết nối lại theo cách đó. Một tag cho biến mà chương trình không có đọc là bad với lý do của máy chủ và không gây kết nối lại.

**Bảo mật máy chủ OPC UA của runtime.** Một runtime CODESYS Control chỉ đưa ra các endpoint không bảo mật cho đến khi máy chủ OPC UA của nó có chứng chỉ, và khi đó nó cũng đưa ra các chính sách của `CommunicationPolicy` (mặc định AES128-SHA256-RSAOAEP, Basic256Sha256, AES256-SHA256-RSAPSS) với Sign và SignAndEncrypt. CODESYS tài liệu hóa việc tạo chứng chỉ đó trong Security Screen (CODESYS Security Agent, Devices, bộ điều khiển, OPC UA Server) và tin tưởng một client bằng cách chuyển chứng chỉ của nó từ "Certificates in Quarantine" sang "Trusted Certificates". Shell PLC của runtime Linux làm điều tương tự không cần IDE, với các lệnh CODESYS liệt kê cho shell PLC của trình soạn thiết bị (`cert-getapplist`, `cert-genselfsigned <n>`, `cert-getcertlist quarantine`, `cert-export`, `cert-import trusted`), qua Unix socket mà runtime Linux tài liệu hóa cho nó (`/var/opt/codesyscontrolapi/plcshell.sock`, "Accessing the PLC Shell"). Đặt thiết bị thành `securityMode` `SignAndEncrypt` với một `securityPolicy`, kết nối một lần (chứng chỉ của chính HotLoop rơi vào quarantine của runtime và kết nối bị từ chối, kèm thông báo nói như vậy), tin tưởng chứng chỉ đó, và thiết bị đọc được.

**Một runtime không có giấy phép tự dừng.** Một runtime CODESYS Control không có giấy phép chạy ở chế độ demo và tự tắt sau khoảng hai giờ (log của runtime ghi `no runtime license - running in demo mode(~2 hours)` ở mỗi lần khởi động). Từ phía HotLoop, đó là một lần khởi động lại runtime như mọi lần khác: thiết bị chuyển sang ngắt kết nối với "runtime của PLC không trả lời" và tự trở lại ngay khi có thứ gì đó khởi động lại runtime (chính sách restart của container, một unit systemd). Không có gì trong HotLoop đếm hai giờ hay đối xử khác với lần dừng này, và không có gì khởi động lại runtime thay bạn; một runtime không được khởi động lại vẫn ở trạng thái ngắt kết nối. Chạy với một runtime 4.22.0.0 trong container không có giấy phép: nó tự dừng 2 giờ 5 phút sau khi khởi động, với mã thoát 0; chính sách restart của container khởi động lại nó 31 giây sau, ứng dụng của nó chạy 82 giây sau đó, và thiết bị đọc tốt trở lại 35 giây sau khi ứng dụng bắt đầu (2 phút 28 giây tính từ lúc dừng), không có bước thủ công nào.

**Ghi.** Một tag chỉ đọc cho đến khi ai đó đánh dấu là có thể ghi, như với mọi thiết bị, và không có gì mà một lần thiết lập tạo ra là có thể ghi. Sau đó Safe writes giống như với OPC UA, với phần của PLC đứng trước nó: một lệnh ghi vào một symbol được xuất ở chế độ chỉ đọc, hoặc symbol mà người dùng không được ghi, bị từ chối bằng lời của PLC và không bao giờ được gửi.

**Thiết lập từ các tích hợp có hướng dẫn** (`codesys`): địa chỉ của runtime, các câu hỏi bảo mật OPC UA, và tùy chọn một màn hình Glass đầu tiên cho các điểm đã giữ (màn hình mà WebVisu lẽ ra là; xem [Tích hợp có hướng dẫn](/vi/iot/integrations/#codesys)). Đã xác minh với một runtime 4.22.0.0 trong container; xem bảng trạng thái để biết điều đó chưa bao gồm gì.

### Modbus TCP/RTU

Con ngựa thồ từ năm 1979. PLC, biến tần, đồng hồ điện, RTU, và phương án dự phòng của mọi gateway không có gì tốt hơn.

```
holding:100:float32:CDAB    a float across registers 100-101, word-swapped
holding:40:bit3             bit 3 of register 40
holding:200:string16        16 characters from register 200
input:12:int16              a signed input register
coil:5                      a single coil
```

**Thứ tự word** là cài đặt mà mọi người hay làm sai nhất, và một số float đọc sai thứ tự không hiển nhiên sai trên màn hình, nó là một con số hợp lý nhưng không phải sự thật. Cả bốn hoán vị đều được hỗ trợ theo các tên mà sổ tay nhà cung cấp in: `ABCD`, `CDAB`, `BADC`, `DCBA`. Đặt mặc định cho thiết bị bằng `byteOrder` và ghi đè cho từng tag bằng trường địa chỉ thứ tư.

**Địa chỉ** là thô và bắt đầu từ không. Nếu bản vẽ của bạn dùng cách đánh số truyền thống kiểu 40001, hãy đặt `oneBased: true` và viết các số từ bản vẽ: `holding:40021` và `holding:400021` đều là thanh ghi 20, `input:30002` là thanh ghi đầu vào 1, và một `holding:21` trơn cũng là thanh ghi 20. Sai lệch một đơn vị là lỗi Modbus lâu đời nhất.

Các lần đọc được gộp thành khối: thanh ghi liền kề và gần liền kề trở thành một yêu cầu. `maxGap` điều khiển bao nhiêu thanh ghi không dùng đáng để đọc nhằm tránh một vòng đi về thứ hai (mặc định 8), và `maxBlock` giới hạn một yêu cầu (mặc định 120, trần của giao thức 125). `maxBitBlock` làm điều tương tự cho coil và discrete input (mặc định bằng `maxBlock`, trần của giao thức 2000). Khi một hộp có một cổng mang nhiều VLAN dùng lại cùng subnet, `networkInterface` gắn socket của thiết bị vào một trong số đó, như `enp2s0.14`, để mọi yêu cầu rời đi trên VLAN bạn đã nêu.

Ghi một bit đơn của holding register là đọc-sửa-ghi, vì Modbus không có thao tác đặt bit nguyên tử ở đó. Mười lăm bit còn lại được giữ nguyên.

### MQTT và Sparkplug B

MQTT thuần, hoặc Sparkplug B với vai trò một **primary host application đầy đủ**.

Các topic thuần:
```
mqtt:plant/line1/temperature              a scalar payload
mqtt:plant/line1/state|data.temperature   JSON, extracted by path
mqtt:plant/+/flow                         wildcards work
```

Các metric Sparkplug:
```
spb:GroupId|EdgeNodeId|DeviceId|Metric/Name
spb:Plant|Edge1||Node/Uptime               empty device = a node-level metric
```

Là một primary host, trình điều khiển làm những việc mà đặc tả yêu cầu và hầu hết các tích hợp bỏ qua:

- Publish một `STATE` birth retained với một will tương ứng, để các node biên thấy host rớt thay vì suy ra từ một timeout. Mặc định theo dạng Sparkplug 3.0 (`spBv1.0/STATE/<host>` mang JSON); đặt `legacyState` cho chuỗi `ONLINE`/`OFFLINE` trước 3.0.
- Theo dõi số thứ tự xoay vòng của từng node và yêu cầu node rebirth khi nó bỏ qua số, vì một khoảng trống nghĩa là đã lỡ thông điệp và bảng alias không còn đáng tin.
- Yêu cầu rebirth sau lần kết nối lại của chính nó. Một host đã vắng mặt không biết điều gì đã thay đổi trong lúc đó.
- Khớp `NDEATH` với `NBIRTH` theo `bdSeq`, để một death certificate còn sót từ phiên trước không thể giết phiên hiện tại.

Thứ tự thông điệp được thực thi. Chuyển các thông điệp Sparkplug đồng thời làm đảo thứ tự của chúng, khiến một node khỏe mạnh trông như đang rớt thông điệp và gây ra một cơn bão rebirth.

### EtherNet/IP (CIP)

Allen-Bradley ControlLogix, CompactLogix và Micro820. Tag có tên, nên có thể hỏi bộ điều khiển nó đang giữ những gì.

```
Temperature                    type from the tag's declared dataType
Speed:dint                     an explicit type wins
Program:MainProgram.Speed      a program-scoped tag, the colon is part of the path
Zones[0].Heater.On:bool        array elements and UDT members
```

CIP có kiểu chặt chẽ và bộ điều khiển từ chối một lần đọc có kiểu khai báo không khớp, nên kiểu phải đến từ đâu đó. Nó được lấy từ `dataType` của tag, hoặc từ hậu tố `:type`, thứ được ưu tiên. Không rõ thì dùng `REAL`, kiểu của hầu hết giá trị quy trình.

Các lần đọc được gom thành yêu cầu đa dịch vụ, rồi quay về đọc từng cái khi một lô thất bại để một đường dẫn tag lỗi không làm mù mười chín cái còn lại.

### S7comm

Siemens S7-300, 400, 1200 và 1500, qua ISO-on-TCP theo rack và slot.

```
db1:0:real        a REAL at DB1.DBD0
db1:4:dint        a DINT at DB1.DBD4
db1:8.3:bool      bit 3 of DB1.DBB8
db2:20:string32   a 32-character STRING
m:10:word         merker word MW10
i:0.1:bool        input I0.1
q:2:byte          output byte QB2
```

Kiểu là bắt buộc với bất cứ thứ gì rộng hơn một byte. Giao thức không thể cho bạn biết bốn byte là REAL hay DINT, đó là một sự thật về chương trình PLC, không phải về đường truyền.

Mặc định là rack 0, slot 1 (S7-1200/1500). S7-300/400 thường là slot 2. `connectType` mặc định là 3 (S7 Basic) để gateway không chiếm khe kết nối PG mà một kỹ sư muốn dùng cho TIA Portal.

Không có duyệt. Một CPU S7 không công bố bố cục các khối dữ liệu của nó, điều đó nằm trong dự án TIA Portal.

### MTConnect

Dữ liệu từ xa máy công cụ, chỉ đọc. MTConnect không có kênh lệnh, và trình điều khiển này không giả vờ khác đi.

Địa chỉ hóa theo `dataItemId` hoặc theo tên; các agent không nhất quán về cái nào ổn định, và tài liệu máy chỉ cho thấy cái này hoặc cái kia.

Hai chi tiết phân biệt một tích hợp chạy được với một tích hợp trông có vẻ đúng: `UNAVAILABLE` là agent nói rõ rằng nó không có số đọc, nó trở thành chất lượng bad, không phải văn bản "UNAVAILABLE" và không phải số không. Và ý nghĩa của một Condition là tên phần tử của nó (`Normal`, `Warning`, `Fault`, `Unavailable`), không phải dữ liệu ký tự của nó, thứ thường rỗng.

`Browse` đọc `/probe` và đi qua cây thành phần ở mọi độ sâu.

### HTTP / REST

Phương án gom mọi thứ, cho đồng hồ năng lượng, cảm biến môi trường, bộ điều khiển OEM và phía REST của một gateway mà bên dưới nói một giao thức độc quyền.

```
power.kw                      nested fields
readings[0].value             array indexing
zones[name=Zone1].temp        select an array element by a field value
result[metric.container=web].value[1]   select by a field inside the element (a Prometheus query answer)
$.data.temperature            a leading $. is accepted
```

Dạng thứ ba mới là quan trọng: các API này thích trả về một mảng không có thứ tự gồm các đối tượng `{name, value}`, và lập chỉ mục theo vị trí là một lỗi đang chờ một bản cập nhật firmware.

Một yêu cầu phục vụ mọi tag trên thiết bị. `Browse` đi qua tài liệu và báo cáo mọi giá trị vô hướng cùng đường dẫn tới nó.

### Tình trạng máy

Chính máy mà HotLoop đang chạy, như một thiết bị chỉ đọc: `cpu_util_pct` (thời gian CPU không rảnh kể từ lần đọc trước), `mem_util_pct` (MemTotal so với MemAvailable), `disk_util_pct` (đĩa của máy, một statfs của gốc máy chủ gắn chỉ đọc tại `diskPath`, mặc định `/host`), `data_util_pct` (volume tại `dataPath`, `/data`, hoặc thư mục gần nhất phía trên còn tồn tại khi chưa có gì được gắn ở đó), và `rtos_jitter_core1_us` đến `core3_us` khi `jitterFile` chỉ tên tệp JSON `{"core1_us":3.2,"core2_us":2.9,"core3_us":4.1}` mà một agent thời gian thực ghi lại (tệp cũ hơn năm phút được đọc là lỗi). CPU và bộ nhớ lấy từ `procRoot` (`/proc`, hoặc `/host/proc` khi của máy chủ được gắn). Một giá trị không đọc được có chất lượng lỗi kèm lý do, không bao giờ là số không. Thiết bị do `HOTLOOP_BOX_HEALTH_NODE` tạo ra ([Máy chủ OPC UA](/vi/edge/opc-ua-server/#tình-trạng-máy-cho-bảng-điều-khiển-embernet)).

### IEC 61850

Các IED trạm biến áp, được đọc qua MMS trên TCP 102. Thêm một thiết bị với giao thức `iec61850` và địa chỉ của IED (cổng mặc định là 102). Địa chỉ của một thẻ là tham chiếu đối tượng của thuộc tính dữ liệu kèm ràng buộc chức năng trong ngoặc vuông: `IED1PROT/MMXU1.TotW.mag.f[MX]` là thiết bị logic `IED1PROT`, nút logic `MMXU1`, đối tượng dữ liệu `TotW`, thuộc tính `mag.f`, ràng buộc `MX`. Dạng MMS mà IED liệt kê (`IED1PROT/MMXU1$MX$TotW$mag$f`) cũng dùng được. Duyệt liệt kê mọi biến của mọi thiết bị logic, dưới dạng địa chỉ mà một thẻ có thể dùng, bỏ qua các điều khiển (`CO`) và cài đặt (`SP`).

Một số thực được đọc như chính nó, một số nguyên hoặc bool như một con số, một điểm đôi như vị trí của máy cắt như con số mà hai bit của nó tạo thành (`01` tắt là 1, `10` bật là 2, các bit trong văn bản), và một dấu thời gian như số giây kèm thời điểm trong văn bản. Một biến mà IED từ chối được đọc với chất lượng xấu cùng lý do của IED, trong khi các biến khác trong cùng yêu cầu vẫn tốt. Các lần ghi bị từ chối: dịch vụ điều khiển Operate không thuộc driver này.

### Máy in Bambu Lab

Một máy in Bambu Lab X1, P1, A1 hoặc H2 được nói chuyện trực tiếp qua MQTT cục bộ của chính nó, không có đám mây và không có broker của chúng tôi ở giữa. Thêm một thiết bị với giao thức `bambu`, địa chỉ của máy in, và `{"serial":"<serial number>","accessCode":"<LAN access code from the printer's screen>"}`. Trình điều khiển kết nối tới cổng 8883 với tên `bblp`, kiểm tra chứng chỉ của máy in với CA của Bambu và lấy serial làm tên máy chủ, hỏi toàn bộ trạng thái một lần, và giữ một bản gộp của mọi báo cáo, nên báo cáo từng phần của P1 và báo cáo đầy đủ của X1 đọc giống nhau. Các tag tự thêm vào: State (0 nghỉ, 1 chuẩn bị hoặc đang in, 2 tạm dừng, 3 thất bại, 4 hoàn tất, kèm từ riêng của máy in), Tool0Temp và Tool0Target, BedTemp và BedTarget, ChamberTemp, Progress, Layer và LayerTotal, PrintTimeLeft (phút), File, SpeedLevel, ba quạt, WifiSignal, ErrorCode, HmsList, AmsActiveTray, DeveloperMode (từ trường `fun` của chính máy in), Notice (các thông báo HMS của máy in bằng lời dễ hiểu) và Job (tên công việc, hoặc "No job"), và với mỗi bộ AMS mà máy in báo cáo, và mỗi khe nó có, một tag Filament nói bằng lời bên trong có gì ("PLA, red", hoặc "Empty") bên cạnh vật liệu thô, màu và phần trăm còn lại, và với mỗi bộ AMS mà máy in báo cáo là độ ẩm, nhiệt độ và Type, Color và Remain của từng khe. Tên trạng thái khớp với collector máy in của dashboard EmberNET, nên một thẻ Glass dùng được cho cả hai.

Thông báo cấp phép của Bambu nói rằng các bản đẩy trạng thái không cần cấp phép, còn bắt đầu in, chuyển động, nhiệt độ, quạt và cài đặt AMS thì cần, trừ khi máy in ở chế độ LAN Only với Developer Mode bật. Các tag điều khiển là JobControl (pause, resume, stop), NozzleSet (0 đến 300), BedSet (0 đến 120), SpeedSet (1 đến 4) và LightSet (đèn buồng). Chúng chỉ đọc cho đến khi một người kích hoạt, chúng đi qua cổng ghi như mọi tag, và mỗi cái chờ câu trả lời của chính máy in. G-code cho một nhiệt độ được dựng từ một số đã kiểm tra: không tag nào nhận G-code từ con người. Khi máy in được kết nối, trình điều khiển gửi một yêu cầu, cho toàn bộ trạng thái (`pushall`), và không gửi gì cần xác minh lệnh của Bambu; máy in tắt Developer Mode trả lời lệnh như vậy bằng HMS 0500-0500-0001-0007 trên màn hình của nó. Nếu thông báo đó nằm trong danh sách, Notice nói điều đó bằng lời dễ hiểu và bảo bật LAN Only và Developer Mode, hoặc, khi Developer Mode đã bật, khởi động lại máy in để xóa nó. Bắt đầu một lần in (tải lên FTPS và `project_file`) là bước kế tiếp và chưa có trong trình điều khiển này.

### Shelly

Một Shelly thuộc bất kỳ thế hệ nào được nói chuyện trực tiếp, không có broker ở giữa. Xem [Thiết bị Shelly](/vi/iot/shelly/). Thêm một thiết bị với giao thức `shelly` và địa chỉ của thiết bị; nếu nó có đặt đăng nhập thì thêm `{"password":"..."}` (người dùng là `admin`; thiết bị Gen2 trở lên được trả lời bằng thử thách digest SHA-256 và thiết bị Gen1 bằng Basic). `/shelly` cho biết nó thuộc thế hệ nào. Một thiết bị Gen2, Gen3 hoặc Gen4 được đọc bằng `Shelly.GetStatus` (`POST /rpc`) và mọi thành phần nó báo cáo trở thành các tag tự thêm vào, chỉ đọc cho đến khi một người kích hoạt chúng: `switch:0.output`, `switch:0.apower`, `switch:0.aenergy.total`, `switch:0.temperature.tC`, `input:0.state`, `cover:0.current_pos`, `pm1:0.apower`, `em:0.total_act_power`, `temperature:100.tC`, `humidity:100.rh`, cùng `sys.uptime` và `wifi.rssi` của thiết bị. Một trường mà thiết bị không gửi thì không thành tag. Đầu ra của một công tắc (`Switch.Set`), đầu ra và độ sáng của một đèn, vị trí của một cover (`Cover.GoToPosition`) và mục tiêu của một bộ điều nhiệt có thể được kích hoạt để ghi.

Thiết bị Gen2 trở lên cũng có một websocket (`ws://<device>/rpc`): driver gửi một khung yêu cầu có `src`, như trang kênh RPC của Shelly yêu cầu trước khi thiết bị thông báo, trả lời khung 401 bằng đối tượng `auth` đã được ghi tài liệu (SHA-256 trên `dummy_method:dummy_uri`), và gộp `NotifyStatus` cùng `NotifyFullStatus` vào bản sao trạng thái của nó, nên một thay đổi đến tag ngay và lần thăm dò ở giữa đọc bản sao thay vì thiết bị. `NotifyEvent` (một lần nhấn nút, một thay đổi cấu hình) được ghi vào nhật ký dưới thiết bị. Khi websocket ngừng hoặc gần đây chưa xác nhận trạng thái (45 giây không có khung hay pong, 2 phút không đọc đầy đủ), lần thăm dò đọc thiết bị qua HTTP.

Thiết bị Gen1 (`/status` và các đường điều khiển GET đơn giản, đăng nhập Basic) có cùng dạng tag từ chính từ ngữ của nó: `relay:0.output`, `meter:0.power`, `meter:0.total` (watt-phút đổi sang Wh), `light:0.output` và `.brightness`, `roller:0.current_pos`, `input:0.state`, `temperature:0.tC`, và với đồng hồ điện và cảm biến `emeter:0.power`, `humidity:0.rh`, `flood:0.alarm`. Một rơ-le được ghi bằng `/relay/<id>?turn=on|off`, một đèn bằng `/light/<id>?turn=&brightness=`, một cuốn bằng `/roller/<id>?go=to_pos&roller_pos=`. Xây từ tài liệu Gen1 và Gen2 đã công bố của Shelly và kiểm thử với các bản ghi của thiết bị thật (một Plus 1, một Plug S và một bóng Vintage); chưa với thiết bị nào trên bàn thử. Các trường đồng hồ điện, độ ẩm, pin và ngập của Gen1 lấy từ tài liệu và không có bản ghi nào đằng sau.

### Giao thức văn bản và nối tiếp

Bất kỳ thiết bị nào nói chuyện bằng các dòng văn bản hoặc khung đơn giản qua một socket, một máy chủ nối tiếp RFC 2217 hoặc một cổng nối tiếp, từ một định nghĩa viết ngay trong HotLoop (YAML, một script Lua chạy trong sandbox tùy chọn, các vector kiểm thử). Xem [Thiết bị giao thức nối tiếp và văn bản](/vi/iot/serial-protocols/). Thêm một thiết bị với giao thức `serialdef`, một địa chỉ (`host:port`, `tcp://host:port`, `rfc2217://host:port` hoặc `serial:/dev/ttyUSB0`) và các tùy chọn `{"definition":"pjlink"}`; `transport` ghi đè các cài đặt đường truyền của định nghĩa, `username`, `password` và `setId` đến được script của nó. Địa chỉ của một tag là một trạng thái mà định nghĩa đọc hoặc `action:<name>`. Khoảng hai mươi lăm họ được cung cấp sẵn; mỗi họ mang các vector kiểm thử riêng, và `docs/SERIAL-PROTOCOLS.md` nói với mỗi họ nó được xây dựng từ đâu. Đã chạy với ser2net (một máy chủ RFC 2217) đặt trước một đường pseudo-terminal: tốc độ baud và số bit dừng mà driver đã gửi được đọc lại từ termios của kernel trên đường truyền (một pseudo-terminal giữ bit dữ liệu và parity ở 8N bất kể được bảo gì, nên không thể đọc lại những thứ đó ở đó), và một lần thăm dò, một lệnh ghi và một lần kết nối lại đều chạy từ đầu đến cuối qua RFC 2217, một socket thường và một thiết bị nối tiếp. Tiếp theo: một thiết bị thật và một bộ chuyển đổi USB nối tiếp vật lý.

### Firmata

Một Arduino, hoặc bất kỳ bo mạch nào chạy firmware Firmata, qua USB nối tiếp hoặc TCP, không có chương trình máy chủ ở giữa. Xem [Arduino I/O](/vi/iot/firmata/). Thêm một thiết bị với giao thức `firmata` và cổng nối tiếp (`/dev/ttyACM0`, `serial:/dev/ttyUSB0`) hoặc `host:port`; tùy chọn `{"baudRate":57600,"samplingMs":19,"bootWaitMs":5000}`. Driver chờ phiên bản giao thức của bo mạch (hỏi mỗi 300 ms), hỏi firmware, khả năng và bản đồ analog của nó, rồi tạo một tag chỉ đọc cho mọi chân số và đầu vào analog mà bo mạch có. Địa chỉ của một tag nói phải làm gì với một chân: `D13`, `D2:in`, `D2:pullup`, `D13:out`, `D9:pwm`, `D10:servo`, `A0`, `I2C:0x48:0x00:2`. Đầu vào số là báo cáo cổng mà bo mạch gửi khi có thay đổi, analog là báo cáo mỗi chu kỳ lấy mẫu, và mỗi lần thăm dò đều hỏi phiên bản giao thức nên một bo mạch đã biến mất được thấy trong vòng một lần thăm dò; một báo cáo firmware đến mà không ai hỏi là một bo mạch đã khởi động lại. Một chân mà các tag không nhắc tới thì không bị chạm vào, và một tag `D<n>` thường đặt chân của nó thành đầu vào khi driver kết nối, và thành đầu ra ở lần ghi đầu tiên. Được xây dựng từ giao thức 2.8.0 (protocol.md và i2c.md trong github.com/firmata/protocol) và chạy với StandardFirmata 2.5.9 trên một ATmega328P mô phỏng: các chân số, điện trở kéo lên, đầu vào analog ở 0, 2,5 và 5 V, thanh ghi so sánh PWM, chân của một servo và các thanh ghi của một thiết bị I2C đều được đọc lại từ con chip, không phải từ driver. Tiếp theo: một bo mạch vật lý.

### ONVIF

Một camera IP, bộ mã hóa hoặc NVR. Xem [Camera ONVIF](/vi/iot/onvif/). Thêm một thiết bị với giao thức `onvif`, địa chỉ camera và `{"username":"...","password":"..."}`. Driver đọc GetSystemDateAndTime trước và đóng dấu thời gian cho WS-Security UsernameToken bằng đồng hồ của chính camera (Core Specification 5.12: digest là `base64(SHA-1(nonce + created + password))`), đọc GetDeviceInformation và GetServices (GetCapabilities cho camera cũ), dùng Media2 khi camera liệt kê nó và Media khi không, rồi đọc bộ mã hóa, độ phân giải, địa chỉ luồng và địa chỉ ảnh chụp của mọi profile. Camera nào muốn HTTP Digest hoặc Basic trên SOAP post thì được trả lời bằng cách đó. Địa chỉ dịch vụ được truy cập ở máy chủ mà thiết bị đã được thêm vào, trừ khi `"keepXAddrHosts":true`. Một profile PTZ thêm `ptz.<token>.pan`, `.tilt`, `.zoom` và `.moving` từ GetStatus, cùng các lệnh có thể kích hoạt `.move` (ContinuousMove, kèm timeout tùy chọn), `.absolute` (AbsoluteMove), `.goto_preset` (GotoPreset, theo token hoặc tên), `.stop` và `.home`. Sự kiện đến từ một pull point (CreatePullPointSubscription, PullMessages, Renew, Unsubscribe) và trở thành các tag `event.<topic>|<source>|<item>` tự thêm vào, với mọi thay đổi nằm trong logbook. Ảnh chụp là `GET /api/onvif/<device>/profiles/<token>/snapshot` và khám phá là `POST /api/onvif/discover` (WS-Discovery, một Probe multicast cho `NetworkVideoTransmitter`).

Xây từ các đặc tả ONVIF Core, Media, Media2, PTZ và Event (onvif.org/specs). Mọi yêu cầu nó gửi đều hợp lệ so với các tệp WSDL và XSD của ONVIF (xmllint, với 33 kiểu và một phần tử mà libxml2 từ chối vì quy gán hạt duy nhất được nới lỏng, không cái nào được một yêu cầu dùng), và nó chạy với onvif_srvd, một ngăn xếp ONVIF độc lập phân tích tiêu đề WS-Security nhưng không kiểm tra nó, nên digest của đăng nhập được đối chiếu với của zeep 4.3.3. Dịch vụ sự kiện và WS-Discovery chỉ có các script viết theo đặc tả để chạy. Tiếp theo: một camera vật lý.

### UniFi Network

Mạng nhà máy như một thiết bị: một site trên một bộ điều khiển UniFi, các switch của nó, mọi cổng switch, mức tiêu thụ PoE, các liên kết WAN và tình trạng của site, dưới dạng các tag tự tạo ra khi thiết bị được adopt, chỉ đọc cho đến khi được kích hoạt. Một lần đăng nhập cho mỗi bộ điều khiển, chứng chỉ được ghim và mật khẩu bộ điều khiển được mã hóa trong cơ sở dữ liệu. Nó chỉ thay đổi bộ điều khiển qua vài tag lệnh mà một người kích hoạt (đèn LED định vị, khởi động lại, chu trình cấp nguồn PoE của một cổng; xem UNIFI.md). Nó cũng lắng nghe websocket sự kiện của bộ điều khiển, nên một switch rớt mạng xuất hiện trong logbook ngay khi nó xảy ra, và việc poll vẫn là sự thật bên dưới, và tab UniFi vẽ phần tổng quan, bản đồ, mặt trước thiết bị, các client, các mạng và WiFi. Mọi thứ về nó nằm ở [UniFi Network](/vi/iot/unifi/).

### UniFi Protect

Camera, cảm biến, đèn và còi của một Protect NVR, qua Protect Integration API với API key từ trang Integrations của bảng điều khiển (khóa đặt trong `{"apiKey":"..."}`, được niêm phong như mật khẩu bảng điều khiển, và chứng chỉ được ghim bằng `certFingerprint` như với UniFi Network). Thêm thiết bị với giao thức `unifi-protect` và địa chỉ của bảng điều khiển. Các tag tự thêm vào, chỉ đọc cho đến khi được kích hoạt: `cam.<id>.online`, `.motion`, và `.smart_person`, `.smart_vehicle`, `.smart_package`, `.smart_licensePlate`, `.smart_face` và `.smart_animal` cho các loại mà camera hỗ trợ; `sen.<id>.online`, `.open`, `.motion`, `.leak`, `.tamper`, `.temp_c`, `.humidity_pct`, `.light_lux`; `light.<id>.online`, `.on`, `.motion`; `siren.<id>.online`. Chuyển động và các phát hiện thông minh của camera đến từ websocket sự kiện của bảng điều khiển, vì bản ghi REST không có, nên chúng đọc là xấu, không bao giờ là "không có chuyển động", khi nó ngừng. Mọi sự kiện đều nằm trong logbook dưới thiết bị. `.play` của còi được kích hoạt để ghi (`true` phát, `false` dừng), và `alarm.<trigger>.fire` cũng vậy, nó gửi webhook của alarm manager cho trigger id mà người dùng đã tạo trong Protect, nên báo động HotLoop ghi vào nó sẽ làm camera ghi hình. Ảnh chụp của camera là `GET /api/unifi-protect/<device>/cameras/<camera>/snapshot`, một JPEG được lấy khi có yêu cầu. Báo động nâng lên trên tag của camera (`cam.<id>.motion` và các tag còn lại) được gửi qua email kèm ảnh chụp hiện tại của camera đó dưới dạng JPEG; camera không trả lời trong hai giây thì email giữ nguyên như cũ. Danh sách của bản thay thế và các lệnh gọi của trình điều khiển được một bài kiểm thử buộc theo tài liệu OpenAPI của Ubiquiti cho Protect 7.4.119; trình điều khiển ban đầu được viết cho 7.4.102 và đường dẫn của nó giống nhau ở cả hai. Chưa được chạy với một bảng điều khiển. Xem [UniFi Network](/vi/iot/unifi/#unifi-protect).

### UniFi Access

Các cửa của một bảng điều khiển Access, qua API nhà phát triển Access trên cổng 12445 với một token API từ phần Cài đặt nâng cao của nó (`{"token":"..."}`, được niêm phong). Thêm một thiết bị với giao thức `unifi-access` và địa chỉ của bảng điều khiển. Với mỗi cửa có `door.<id>.open` (cảm biến vị trí; một cửa không có cảm biến thì đọc là xấu, không bao giờ là đã đóng), `door.<id>.unlocked` (rơ-le khóa) và `door.<id>.unlock`, thứ mà một người kích hoạt và mở khóa cửa khi ghi `true`, qua Safe writes và được kiểm toán như mọi lệnh ghi; bảng điều khiển tự khóa lại theo quy tắc của nó. Websocket thông báo giữ vị trí và khóa luôn mới giữa các lần thăm dò, và mọi thay đổi ("1F - Front: opened", "unlocked") đều nằm trong logbook dưới thiết bị. Được xây dựng từ API đúng như ứng dụng khách mở được duy trì (py-unifi-access, MIT) nói chuyện với nó; chưa chạy với một bảng điều khiển thật. Xem [UniFi Network](/vi/iot/unifi/#unifi-access).

### SNMP

Bất cứ thứ gì có agent SNMP: switch, UPS, PDU, đồng hồ đo điện và mọi máy Linux đang chạy một agent SNMP. Nó đọc, và nó ghi: một tag bạn kích hoạt được ghi bằng một SNMP SET, qua Safe writes, theo kiểu mà agent giữ tại OID đó (Integer32 nhận một số nguyên, Gauge32 một số không âm, OCTET STRING là văn bản). Một giá trị ngoài kiểu bị từ chối trước khi gửi, và kiểm soát truy cập của chính agent vẫn quyết định: một community chỉ đọc hoặc một người dùng v3 được trả lời `noAccess` hoặc `authorizationError`, và đó là điều người vận hành đọc được.

```
1.3.6.1.2.1.1.5.0             sysName
.1.3.6.1.2.1.1.3.0            sysUpTime, a leading dot is accepted
1.3.6.1.2.1.2.2.1.8.2         ifOperStatus of the interface with ifIndex 2
```

Địa chỉ của một tag là OID của một instance, các số cách nhau bằng dấu chấm. Một giá trị vô hướng kết thúc bằng `.0`; một ô bảng kết thúc bằng chỉ số hàng của nó. `dataType` của tag quyết định nó trở thành gì:

* Một số mà agent gửi (Integer, Gauge32, Counter32, Counter64, TimeTicks) chính là số đó. Scale và offset áp dụng như ở mọi nơi.
* Một OCTET STRING là văn bản, trừ khi tag là số, và khi đó nó được phân tích. Đó là cách một tải trung bình (`laLoad` là văn bản `0.15`) hay một nhiệt độ phía sau một agent đến nơi. Văn bản không phải số là một số đọc bad nói rõ điều đó, không bao giờ là số không.
* Một OCTET STRING không in được (một địa chỉ MAC) là `0x` và hex.

**Bộ đếm là giá trị thô.** Một Counter32 hay Counter64 chỉ tăng và quay vòng. Tag giữ những gì agent gửi, và tốc độ là việc của bất cứ thứ gì đọc tag. Counter64 được giữ dưới dạng float, chính xác đến 2^53; một cổng chạy hết tốc độ đường truyền cần hàng chục năm để tới đó.

**TimeTicks là phần trăm giây**, nên `sysUpTime` đọc như một tag thường là theo 1/100 giây. Tích hợp quy đổi nó sang giây cho bạn; một tag làm bằng tay nên đặt `scale` thành `0.01`.

**Một đối tượng mà agent không có là một số đọc bad kèm lý do**, và các đối tượng khác trong cùng yêu cầu vẫn được đọc: v2c và v3 cho biết những cái nào bị thiếu, còn với v1, thứ trả lời một đối tượng thiếu bằng lỗi cho cả yêu cầu, trình điều khiển bỏ cái đó ra và hỏi lại phần còn lại. Một câu trả lời quá lớn so với agent được hỏi lại theo từng nửa.

Tùy chọn thiết bị (`config`):

| Tùy chọn | Ý nghĩa |
|---|---|
| `version` | `1`, `2c` hoặc `3`. Mặc định `2c` |
| `community` | Community của v1 và v2c. Bắt buộc với các bản đó, và **không có mặc định**: `public` là cách các switch của một nhà máy bị bất kỳ ai hỏi đọc được. Một secret |
| `username` | Người dùng v3 |
| `securityLevel` | `noAuthNoPriv`, `authNoPriv` hoặc `authPriv`. Mặc định: `authPriv` khi có cụm mật khẩu riêng tư, `authNoPriv` khi chỉ có cụm mật khẩu xác thực, nếu không thì `noAuthNoPriv` |
| `authProtocol` | `MD5`, `SHA`, `SHA224`, `SHA256`, `SHA384` hoặc `SHA512`. Mặc định `SHA` |
| `authPassword` | Cụm mật khẩu xác thực. Một secret |
| `privProtocol` | `DES`, `AES`, `AES192`, `AES256`, `AES192C` hoặc `AES256C`. Mặc định `AES` |
| `privPassword` | Cụm mật khẩu riêng tư. Một secret |
| `contextName` | Context của v3. Hầu như luôn để trống |
| `transport` | `udp` (mặc định) hoặc `tcp` |
| `retries` | Số lần gửi lại một yêu cầu không có phản hồi, từ 0 đến 10. Mặc định 1 |
| `maxRepetitions` | Số hàng cho mỗi GETBULK trong một lần walk. Mặc định 10, mức mà các agent nhỏ nhất vẫn trả lời được |
| `browseRoots` | Các OID để walk khi phát hiện điểm. Mặc định: system, các bảng interface, host resources, bảng load và các đầu ra extend của một agent SNMP |
| `browseMaxNodes` | Nơi một lần duyệt dừng. Mặc định 2000 |

Địa chỉ là `host` hoặc `host:port`, cổng mặc định là 161.

**Một community sai không nhận được gì.** Một agent SNMPv1 hoặc v2c bỏ một yêu cầu mang community mà nó không biết, nên community sai, cổng sai, tường lửa và một agent đang tắt đều trông như một timeout, và thông báo của HotLoop nêu cả bốn. SNMPv3 thì phân biệt được: một cụm mật khẩu sai hay một người dùng không xác định bị từ chối đúng như vậy (`ErrAuthRejected`), và HotLoop chờ rất lâu trước khi thử lại cùng thông tin xác thực.

`Browse` đi qua các cây con mà HotLoop có thể nêu tên và đặt tên cho mỗi đối tượng: tên của MIB, như `sysName`, `ifOperStatus.2`, `ifHCInOctets.2`, `laLoad.1`, hoặc OID dưới dạng `oid.1.3.6.1...` cho cái nó không biết. Các tên, cùng OID, kiểu và đơn vị đằng sau chúng, đến từ các MIB định nghĩa chúng: SNMPv2-MIB (RFC 3418), IF-MIB (RFC 2863), HOST-RESOURCES-MIB (RFC 2790) và UCD-SNMP-MIB cùng NET-SNMP-EXTEND-MIB của một agent SNMP. Mọi thứ khác agent có vẫn đọc được; hãy thêm nó thành tag theo OID.

Tích hợp (xem [Tích hợp có hướng dẫn](/vi/iot/integrations/#snmp)) hỏi thay bạn.

### BACnet/IP

Một bộ điều khiển tự động hóa tòa nhà, một đồng hồ đo, một bộ điều nhiệt: bất cứ thứ gì trên mạng IP nói BACnet. Nó đọc, và nó ghi: một tag bạn kích hoạt được ghi bằng WriteProperty, qua Safe writes. Một lệnh ghi đến một đầu ra có thể ra lệnh qua mảng ưu tiên của nó, ở mức ưu tiên mà địa chỉ của tag nêu (`ao:1@8`, và 16 khi không nêu). Ghi văn bản `relinquish` vào tag và HotLoop gửi một Null ở mức ưu tiên đó, giải phóng nó: đầu ra rơi về mức ưu tiên kế tiếp bên dưới hoặc giá trị relinquish mặc định, nên không có gì còn giữ thiết bị sau khi người đặt đã về nhà. Giá trị đi theo kiểu mà thuộc tính đang giữ (Real, Enumerated, Unsigned, Signed, Boolean, chuỗi ký tự), được đọc từ thiết bị trước.

Nó được giữ theo các khung ghi từ một thiết bị thật, được giải mã bởi các bài kiểm tra luôn chạy, và theo thiết bị đó khi kiểm thử.

```
analog-input:1                present value of analog input 1
ai:1                          the same, abbreviated
av:3.units                    a property other than the present value, by name
analog-input:1.117            or by number
multi-state-value:2           present value of a multi-state value
```

Địa chỉ của một tag là đối tượng, `<type>:<instance>`, cùng một dấu chấm và một thuộc tính khi nó không phải present value. Các kiểu, theo tên hoặc viết tắt: `analog-input` (`ai`), `analog-output` (`ao`), `analog-value` (`av`), `binary-input` (`bi`), `binary-output` (`bo`), `binary-value` (`bv`), `multi-state-input` (`msi`), `multi-state-output` (`mso`), `multi-state-value` (`msv`), `accumulator` (`acc`), `integer-value` (`iv`), `positive-integer-value` (`piv`), `large-analog-value` (`lav`) và `characterstring-value` (`csv`). Các thuộc tính theo tên là `present-value`, `object-name`, `description`, `units`, `status-flags`, `out-of-service`, `reliability`, `number-of-states`, `state-text`, `object-type`, `object-identifier`, `object-list`, `vendor-name`, `vendor-identifier`, `model-name`, `firmware-revision` và `application-software-version`; mọi thuộc tính khác là số của nó.

Một tag trở thành gì tùy theo `dataType` của nó: một số mà thiết bị gửi (real, double, unsigned, signed, enumerated, boolean) là số đó, và `active` của một đối tượng nhị phân là 1 còn `inactive` là 0; một chuỗi ký tự là văn bản, hoặc một số nếu tag là số và văn bản là số; một present value `null` là một số đọc bad nói rằng thiết bị không có gì để báo. Một thuộc tính chứa nhiều hơn một giá trị (một danh sách đối tượng) không thể là tag.

**Cờ trạng thái là một phần của số đọc.** Mỗi lần thăm dò hỏi cờ trạng thái của một đối tượng trong cùng yêu cầu với giá trị hiện tại, và một đối tượng có cờ **fault** được đặt thì đọc là **xấu**, kèm lý do. Đối tượng **out of service** hoặc **overridden** đọc là **không chắc chắn**: giá trị hiện tại của nó là thứ một người hay một chương trình đặt vào, không phải một phép đo, và các biểu đồ xu hướng và báo cáo bỏ các số đọc không chắc chắn ra như số đọc xấu (Chất lượng đọc). Chỉ riêng **in alarm** là một số đọc tốt của một điểm đang báo động.

**Điều thiết bị không có là một số đọc bad kèm lý do, và phần còn lại vẫn đọc.** ReadPropertyMultiple trả lời từng thuộc tính riêng, nên một đối tượng không tồn tại (`unknown-object`) hoặc một thuộc tính nó không có (`unknown-property`) làm tag đó thất bại và không tag nào khác. Một thiết bị từ chối ReadPropertyMultiple được đọc từng thuộc tính một từ đó về sau.

**Không có gì được phân đoạn.** Client báo cho thiết bị rằng nó không nhận được câu trả lời phân đoạn. Một thiết bị có câu trả lời không vừa một khung sẽ hủy (`segmentation-not-supported`), và HotLoop hỏi số đối tượng mỗi lần bằng một nửa; một thiết bị có danh sách đối tượng quá lớn để gửi nguyên được đọc từng phần tử một.

Tùy chọn thiết bị (`config`):

| Tùy chọn | Ý nghĩa |
|---|---|
| `deviceInstance` | Số instance mà thiết bị tại địa chỉ này được kỳ vọng có. Khi nó được đặt và thiết bị nói số khác, kết nối bị từ chối: một thiết bị khác trả lời ở một địa chỉ được dùng lại, hoặc một bộ điều khiển đã bị thay, là cách một nhà máy nhận được một con số sai trông sạch sẽ |
| `localAddress` | Địa chỉ của card mạng của máy này để gửi đi, cho một host có nhiều hơn một card. Thường để trống |
| `retries` | Số lần gửi lại một yêu cầu không có phản hồi, từ 0 đến 10. Mặc định 1 |
| `browseMaxObjects` | Nơi một lần duyệt dừng. Mặc định 1000 |

Địa chỉ là `host` hoặc `host:port`, cổng mặc định là 47808. Không có gì trong BACnet/IP là thông tin xác thực, nên không có gì để che.

**Kết nối là hỏi thiết bị nó là ai.** HotLoop gửi cho thiết bị một Who-Is unicast và lấy device instance của nó từ I-Am. Một thiết bị không trả lời cái đó được hỏi đối tượng thiết bị của chính nó dưới instance ký tự đại diện (4194303), mà tiêu chuẩn nói một thiết bị trả lời như chính nó. Một thiết bị không trả lời cả hai được báo cáo là đã thử cả hai, vì các nguyên nhân thường gặp trông giống nhau: địa chỉ hoặc cổng sai, tường lửa, thiết bị đang tắt, hoặc thiết bị trên một mạng phía sau một router.

**Một mạng BACnet.** HotLoop nói chuyện với mọi thiết bị mà nó gửi được datagram UDP tới. Với bộ điều khiển trên trục MS/TP sau bộ định tuyến BACnet, hãy trỏ tới phía BACnet/IP của chính bộ định tuyến, hoặc đặt một cổng phía trước: xem [chế độ gateway](#mọi-thứ-còn-lại-chế-độ-gateway).

`Browse` đọc đối tượng riêng của thiết bị (tên, nhà cung cấp, model và firmware), danh sách đối tượng của nó, và mọi đối tượng HotLoop đọc: tên, mô tả, đơn vị, present value và status flag, cùng văn bản trạng thái của một đối tượng multi-state. Một tag được đặt tên theo tên riêng của đối tượng, kèm địa chỉ khi hai đối tượng trùng tên. Đơn vị trở thành một nhãn và, khi chúng có nghĩa như vậy, một lớp thực thể: độ Celsius là `°C` và `temperature`, phần trăm độ ẩm tương đối là `%` và `humidity`, kilowatt giờ là `kWh` và `energy`. Một đơn vị mà HotLoop không có nhãn được để không nhãn và nêu trong mô tả bằng số của nó. Các số và tên của những đơn vị đó được giữ theo một thiết bị thật, thiết bị gửi số mà bảng của chính nó gán cho mỗi tên. Tích hợp (xem [Tích hợp có hướng dẫn](/vi/iot/integrations/#bacnetip)) hỏi thay bạn.

## Đi ra: Kafka API

Mọi thứ ở trên đưa các giá trị của một thiết bị vào. HotLoop cũng có thể gửi chúng ra một broker Kafka dưới dạng luồng sự kiện: mọi giá trị đọc mà bộ lưu lịch sử giữ, và mọi dòng của nhật ký hệ thống (cảnh báo, thiết bị mất và có lại kết nối, thay đổi), dưới dạng JSON trên các chủ đề bạn đặt tên. Đó là một đích của bộ lưu lịch sử, được thiết lập trong Cài đặt, Đích của bộ lưu lịch sử, và nhận Apache Kafka, Redpanda và mọi thứ nói API Kafka, qua TLS với đăng nhập SASL, chứng chỉ máy khách, Kerberos hoặc OAuth, và qua schema registry ở dạng Avro, JSON Schema hoặc Protobuf. Các định dạng bản ghi, "ít nhất một lần" ở đây nghĩa là gì, và điều gì đã và chưa được chứng minh nằm trong [Đích của bộ lưu lịch sử](/vi/iot/historian-targets/#kafka-api-luồng-sự-kiện). Client là [franz-go](https://github.com/twmb/franz-go).

## Mọi thứ còn lại: chế độ gateway

**PROFINET · EtherCAT · HART · DNP3 · FINS · MELSEC/SLMP · CANopen · FANUC FOCAS**

Những giao thức này không được nói ở dạng gốc và không có trình điều khiển nào cho chúng. Đó là một lựa chọn có chủ đích, không phải một khoảng trống đang chờ được lấp bằng một stub.

Các nhà máy chạy những giao thức này hầu như luôn đã có một gateway phát lại trên OPC UA hoặc Modbus: một bộ điều khiển PROFINET IO có máy chủ OPC UA, một bộ ghép kênh HART có bản đồ Modbus. Hãy trỏ một thiết bị vào endpoint đó và cấu hình nó như OPC UA hoặc Modbus.

Viết thêm tám trình điều khiển mà mỗi cái lặp lại việc gateway hiện có của nhà máy đã làm sẽ thêm tám thứ để làm sai tinh vi, cho những giao thức mà thiết bị khó kiểm thử nhất. Nếu một nhà máy thực sự không có gateway và cần một trong số này ở dạng gốc, đó là một khối công việc thật cần lên lịch, không phải một tệp để thêm vào rồi ghi log "not implemented".

**Không có trình điều khiển giữ chỗ nào trong cây mã này.** Một giao thức hoặc có một triển khai hoạt động hoặc nằm trong phần này. Một bài kiểm tra bắt buộc rằng mọi giao thức mà mô hình khai báo đều có một trình điều khiển được biên dịch vào, và ngược lại.

## Thông tin xác thực của thiết bị

`config` và `address` của một thiết bị là nơi trình điều khiển tìm những gì nó dùng để đăng nhập. Đây là các thông tin xác thực mà mỗi giao thức đọc, và tất cả đều chỉ ghi qua API (4.15.1): chúng hiện là `[redacted]` với mọi vai trò, một lần lưu gửi giá trị giữ chỗ hoặc bỏ trống khóa sẽ giữ giá trị đã lưu, và một chuỗi mới thay thế nó. Các quy tắc, và những gì không đi qua API, nằm ở [Xác thực và người dùng](/vi/iot/authentication/#thông-tin-xác-thực-của-thiết-bị-chỉ-ghi).

| Giao thức | Thông tin xác thực trong cấu hình | Thông tin xác thực trong địa chỉ |
|---|---|---|
| OPC UA | `password` (cùng `username`) | không có: thông tin người dùng trong địa chỉ bị ẩn, và trình điều khiển bỏ qua nó |
| MQTT / Sparkplug B | `password` (cùng `username`) | `mqtt://user:pass@host`, mà client dùng |
| HTTP / REST | `password` (cùng `username`, gửi dưới dạng basic auth); mọi giá trị trong `headers` trừ các giá trị thông thường như `Accept` và `Content-Type`, nơi một khóa API hoặc header `Authorization` được đặt; `body` và `writeBody` nếu chúng nhắc đến một thông tin xác thực | `http://user:pass@host` và các giá trị truy vấn kiểu `?api_key=`, trong địa chỉ và trong `writeUrl` |
| MTConnect | `password` (cùng `username`); mọi giá trị trong `headers`, với cùng các ngoại lệ | `http://user:pass@host` và các giá trị truy vấn |
| UniFi Network | `password` (cùng `username`). Chỉ được lưu ở dạng mã hóa: không có khóa (bên dưới) thì không lưu được thiết bị | không có: địa chỉ là URL `https://` của bộ điều khiển |
| BACnet/IP | không có | không có: địa chỉ là `host` hoặc `host:port` |
| CODESYS | `password` (cùng `username`), như với OPC UA | không có: thông tin người dùng trong địa chỉ bị ẩn, và trình điều khiển bỏ qua nó |
| SNMP | `community` (v1, v2c); `authPassword` và `privPassword` (v3), cùng `username` | không có: địa chỉ là `host` hoặc `host:port` |
| Modbus, S7comm, EtherNet/IP | không có | không có: thông tin người dùng trong địa chỉ bị ẩn, và trình điều khiển bỏ qua nó |

**Mã hóa khi lưu.** Khi `HOTLOOP_SECRET_KEY_FILE` được đặt (chart đặt nó, với một khóa chart tự tạo), mọi thông tin xác thực trong cột cấu hình ở trên được mã hóa trong cơ sở dữ liệu bằng khóa đó, thứ nằm bên ngoài cơ sở dữ liệu, nên một bản dump hay bản sao lưu chỉ chứa văn bản mã hóa. Phần còn lại của HotLoop, và các trình điều khiển, không bao giờ thấy sự khác biệt. Một thông tin xác thực viết trong một URL (`mqtt://user:pass@host`, `?api_key=`) hoặc trong văn bản tự do như `body` của HTTP cũng được mã hóa: toàn bộ địa chỉ hoặc tùy chọn được niêm phong và trả về đúng như đã gõ, còn một URL không có gì bí mật được để đọc được. Tùy chọn `password` vẫn là nơi gọn gàng hơn cho một thông tin xác thực. Xem [Sao lưu và khôi phục](/vi/iot/backup/#thông-tin-xác-thực-thiết-bị-và-khóa-bí-mật).

Bất kỳ tùy chọn nào khác có tên trông giống một thông tin xác thực (chứa `password`, `token`, `secret`, `apikey`, `authorization`, `private`, `passphrase`, hoặc kết thúc bằng `key`, hoặc có cả một từ như `pass`, `pw`, `auth`, `cred` hay `sig`, cùng những từ khác) cũng bị ẩn, bất kể nó thuộc giao thức nào, nên một tùy chọn được thêm vào một trình điều khiển sau này bị ẩn cho đến khi có người quyết định rằng nó không nên bị ẩn. Một bài kiểm tra đi qua các tùy chọn của mọi trình điều khiển và thất bại cho đến khi mỗi tùy chọn nằm trong danh sách thông tin xác thực hoặc danh sách các tùy chọn đã biết là không phải. Xem [Xác thực và người dùng](/vi/iot/authentication/#thông-tin-xác-thực-của-thiết-bị-chỉ-ghi) để biết các quy tắc đầy đủ.

## Thêm một thiết bị

1. **Devices → Add device.** Chọn giao thức, cho nó một địa chỉ.
2. **Discover tags** ở nơi giao thức hỗ trợ: OPC UA, EtherNet/IP, MTConnect, MQTT (sau một Sparkplug birth), HTTP, SNMP, BACnet/IP, CODESYS. Modbus và S7comm không thể liệt kê các điểm của chính chúng, nên hãy khai báo chúng từ tài liệu của thiết bị.
3. Các tag nhập vào được tạo **chỉ đọc**. Một điểm mà thiết bị tình cờ phơi ra không phải là điểm mà ai đó đã quyết định cho phép ra lệnh. Hãy đánh dấu tag là ghi được từng cái một, có chủ ý.
4. Đặt `scale` và `offset` cho các số đếm thô: `engineering = raw × scale + offset`. Nếu thiết bị đo gửi một mã khi một kênh chết hoặc ngoài dải, hãy liệt kê nó trong [Giá trị không có dữ liệu](#giá-trị-không-có-dữ-liệu) để nó đọc là bad thay vì là một con số.
5. Đặt một `deadband` cho bất cứ thứ gì nhiễu. Nó chặn việc ghi vào historian cho các thay đổi quá nhỏ để đáng kể, và nếu không có nó, một cảm biến 12 bit rung ở bit cuối sẽ ghi một hàng ở mỗi lần quét mãi mãi.

## Giá trị không có dữ liệu

Một máy ghi có cặp nhiệt điện bị cháy không im lặng. Nó vẫn tiếp tục trả lời, và thứ nó đặt vào thanh ghi là một mã: 0x8005 cho "undefined", 0x7FFF cho "over range". Đọc như một int16 với scale 0,1, 0x8005 là -3276,3 độ, và cho đến khi chúng tôi sửa điều này, nó trở về với chất lượng **good**, đi vào historian như một nhiệt độ thật và nằm đó cho các cảnh báo đánh giá. Một cảm biến chết trông như một cảm biến lạnh.

Vì vậy một tag có thể liệt kê các giá trị thô có nghĩa là "không có phép đo". Mỗi giá trị có một lý do. Khi giá trị thô của một số đọc nằm trong danh sách, số đọc là **bad**, lý do nằm trên nó, và scale cùng offset không bao giờ chạm vào nó.

```json
{
  "deviceId": "dx-1", "name": "ch01", "address": "input:1:int16",
  "dataType": "float", "unit": "C", "scale": 0.1, "enabled": true,
  "noData": [
    {"raw": "0x7FFF", "reason": "+over"},
    {"raw": "0x8001", "reason": "-over"},
    {"raw": "0x8002", "reason": "skip"},
    {"raw": "0x8004", "reason": "error"},
    {"raw": "0x8005", "reason": "undefined"},
    {"raw": "0x7F7F", "reason": "power fail"},
    {"raw": "0x7FFA", "reason": "burnout up"},
    {"raw": "0x8006", "reason": "burnout down"}
  ]
}
```

Tám mã đó là mã của dòng Yokogawa DX, từ sổ tay truyền thông DX (IM 04L41B01-17E, mục 4.3, trang 4-35). Chúng không đặc thù của HotLoop: đó là cùng một trường trên mọi tag của mọi giao thức, và danh sách DX chỉ là cái làm khổ chúng tôi đầu tiên. Mỗi mã nằm trên tag, nên một kênh của máy ghi thực sự có thể đọc 0x7F7F ở một đơn vị khác giữ nó như một số đọc.

| Trường | <span class="sr-only">Chi tiết</span> |
|---|---|
| `raw` | Mã của thiết bị, viết theo cách sổ tay của nó in: `"0x8005"` (hex), `"-32763"` hoặc `32773` (thập phân). Một chuỗi hoặc một số trần. Bắt buộc |
| `reason` | Điều mà chất lượng của số đọc nói. Tối đa 120 ký tự. Nếu bỏ trống, nó đọc là `raw value 0x8005 means no measurement`, nên một số đọc không bao giờ thành bad mà không nói tại sao |

Trong trình soạn tag, đó là ô **Giá trị không có dữ liệu**: mỗi dòng một mã, mã, một khoảng trắng, lý do.

### Số nào bạn viết

Với một điểm Modbus dựa trên thanh ghi, mã là số nguyên mà thiết bị giữ, sau khi thứ tự byte và word của điểm được áp dụng. Đó chính là con số mà điểm giải mã ra, nên một sổ tay nói "thiết bị trả về 8005h" nghĩa là chính xác `"0x8005"` ở đây.

- **int16 và các kiểu có dấu khác.** `0x8005` và `-32763` là cùng một thanh ghi, và `32773` cũng vậy. Hãy viết theo cách sổ tay viết; cả ba đều khớp. Một mã không vừa kiểu (`0x10000` trên một int16) bị từ chối khi thiết bị kết nối, vì một danh sách không bao giờ khớp được còn tệ hơn một lỗi. Hai cách viết của cùng một giá trị trên một tag cũng bị từ chối.
- **uint16 và các kiểu không dấu khác.** Từ `0` đến giá trị lớn nhất của kiểu. Một số âm bị từ chối.
- **int32, uint32, int64, uint64.** Cùng quy tắc ở 32 và 64 bit. `0x7FFFFFFF` trên một int32 với thứ tự word `CDAB` là giá trị sau khi các word được đặt lại đúng chiều, không phải thứ tự chúng đến từ đường truyền.
- **float32 và float64.** Mã là mẫu bit của thanh ghi, nên nó phải là hex: `0x7FC00000` cho một quiet NaN. Một số thập phân bị từ chối, vì 32773 như một float và 32773 như một mẫu bit là hai thứ khác nhau và chúng tôi sẽ không đoán.
- **Bit, coil, discrete input và chuỗi.** Không có số thô để so sánh, nên `noData` trên chúng bị từ chối khi thiết bị kết nối.

Việc kiểm tra dựa trên các bit thô, trước giải mã, trước scale, trước offset.

### Các giao thức khác

Mọi trình điều khiển đưa ra một số đã giải mã đều kiểm tra cùng danh sách: S7comm, EtherNet/IP, OPC UA, HTTP và MQTT (gồm cả các thiết bị được phát hiện). Thứ chúng so sánh là con số đã giải mã đó, như một số nguyên, nên hãy viết nó đúng như con số của nó. Một S7 INT giữ 0x8005 là -32763, nên hãy viết `-32763`. Hex ở đây chỉ là một cách khác để viết cùng một con số, vì một số đã giải mã đã mất độ rộng và không thể đọc ngược lại thành một mẫu bit. Một giá trị có phần thập phân không bao giờ khớp. Danh sách chỉ đáng đặt ở nơi thiết bị gửi các mã như vậy; hầu hết những gì MTConnect và UniFi báo cáo không bao giờ như thế.

### Một sentinel làm gì

- **Chất lượng** là `bad` và số đọc mang lý do. Nó hiển thị trên `GET /api/values` và luồng trực tiếp (`reason`), bên cạnh chất lượng trên màn hình Tags, và trên các thực thể của tag dưới dạng thuộc tính `quality_reason`.
- **Giá trị** rỗng, không phải số không và không phải mã đã được scale. Scale và offset không được áp dụng.
- **Historian** ghi chất lượng là bad, giống mọi số đọc bad khác, và cột giá trị của nó không chứa gì có ý nghĩa. Một bucket không có số đọc tốt hiện ra như một khoảng trống trên biểu đồ xu hướng, như với mọi số đọc bad.
- **Cảnh báo.** Một số đọc bad không bao giờ kích hoạt cảnh báo giá trị: cao, thấp, bằng, tốc độ thay đổi đều giữ trạng thái trước đó, như với mọi số đọc bad. Một cảnh báo `bad-quality` trên tag thì có kích hoạt, và thông báo mặc định của nó mang lý do (`dx-1/ch01 bad-quality: undefined`). Hãy dùng `{reason}` trong thông báo của riêng bạn để đưa nó vào.
- **Logbook** ghi lại việc thực thể của tag chuyển sang bad, và lý do là thuộc tính `quality_reason` của thực thể.

### Nó nằm ở đâu

Trên tag, được lưu cùng nó. Qua API, đó là danh sách `noData` trên `POST /api/tags` (xem [API HTTP](/vi/iot/api/#post-apitags)), trong trình soạn thảo đó là ô ở trên, và trong một Relay đó là cùng JSON trong tag của tệp thiết bị (xem [Tham chiếu Relay](/vi/relay/reference/)). Lưu tag sẽ nạp lại thiết bị đang chạy, nên một thay đổi có hiệu lực ở lần poll kế tiếp và không có gì phải khởi động lại bằng tay. Một lần phát hiện lại để yên danh sách của tag.

## Chất lượng

Mỗi số đọc mang `good`, `uncertain` hoặc `bad`.

**Bad nghĩa là giá trị không được biết. Nó không có nghĩa là số không.** Một trình điều khiển không đọc được một điểm vẫn phát ra một số đọc, đánh dấu là bad, vì im lặng không thể phân biệt với một giá trị chưa thay đổi, và trên một biểu đồ xu hướng, sự khác biệt giữa "cảm biến đọc 0" và "cảm biến ngừng trả lời" là sự khác biệt giữa một vấn đề quy trình và một vấn đề thiết bị đo.

Việc đánh giá cảnh báo giữ trạng thái trước đó trên một số đọc bad thay vì đánh giá nó. Một cảm biến hỏng về không nếu không sẽ kích hoạt mọi cảnh báo thấp trên đơn vị và trông như một sự kiện quy trình.

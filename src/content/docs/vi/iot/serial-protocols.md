---
title: "Thiết bị nối tiếp và văn bản"
description: "Đưa đầu thu AV, máy chiếu, màn hình, ma trận, chiếu sáng và thiết bị hồ bơi lên mạng với một trình điều khiển. Tự viết, kiểm thử và chia sẻ định nghĩa."
---

Mọi bộ thu AV, máy chiếu và bộ điều khiển hồ bơi đều nói giao thức văn bản riêng, nên mỗi hãng một trình điều khiển thì không bao giờ xong. HotLoop có một trình điều khiển cho tất cả, `serialdef`, và giao thức nằm ngoài trình điều khiển. Đó là một **định nghĩa** được viết ngay trong HotLoop. Một tệp YAML nhỏ giữ phần framing, và một script Lua chạy trong sandbox, tùy chọn, giữ những gì mẫu không nói được. Các vector kiểm thử phải qua trước khi định nghĩa được lưu. Khoảng hai mươi lăm họ được cung cấp sẵn, và ai cũng có thể viết một họ, thêm vào và chia sẻ.

Trình điều khiển phủ thiết bị nói các dòng văn bản hoặc khung đơn giản qua socket hoặc cổng nối tiếp. Điều đó gồm bộ thu AV, máy chiếu, màn hình, matrix switcher, bộ xử lý ánh sáng, và bộ điều khiển hồ bơi và báo động.

## Đưa thiết bị giao thức văn bản lên trực tuyến trong bốn bước

1. Thêm một thiết bị với giao thức `serialdef`.
2. Địa chỉ cho biết ở đâu và bằng cách nào, như bảng này cho thấy:

| Địa chỉ | Nó làm gì |
|---|---|
| `192.168.1.40` hoặc `192.168.1.40:23` | một giao thức văn bản trên socket, ở cổng của định nghĩa khi không có cổng nào được đưa ra |
| `tcp://host:4999` | điều tương tự, nói rõ ra; cũng là một bộ chuyển đổi nối tiếp ở chế độ socket thuần |
| `rfc2217://host:4001` | một cổng nối tiếp trên bộ chuyển đổi mạng nói RFC 2217. Tốc độ baud, bit dữ liệu, chẵn lẻ và bit dừng được gửi tới bộ chuyển đổi, nên các thiết lập của định nghĩa tới được đường truyền |
| `serial:/dev/ttyUSB0`, `/dev/ttyUSB0`, `COM3` | một cổng nối tiếp của máy này, như bộ chuyển đổi USB |

3. Chọn các tùy chọn, ví dụ `{"definition":"denon-avr-telnet"}`. Sau đây là mọi tùy chọn cho bước 3.

* `definition` là id.
* `version` ghim một phiên bản, và để trống là mới nhất.
* `transport` (`type`, `port`, `baud`, `dataBits`, `parity`, `stopBits`) ghi đè các cài đặt đường truyền của chính định nghĩa.
* `username`, `password` và `setId` đi tới script của định nghĩa, script đọc chúng dưới dạng `opts.username`, `opts.password` và `opts.id`.
* `staleSeconds` làm trạng thái cũ hơn mức đó đọc là xấu.

4. Thêm tag. Địa chỉ của tag là một **trạng thái** mà định nghĩa đọc (`power`, `volume`). Nó cũng có thể là một **hành động** mà định nghĩa gửi. Ví dụ là `action:power_on` và `action:output_set?id=3` với tham số cố định. Trạng thái chỉ đọc trừ khi một hành động trong định nghĩa nói nó `sets` trạng thái đó. Khi đó ghi tag sẽ gửi hành động đó với giá trị đã ghi. Browse liệt kê mọi trạng thái và hành động của định nghĩa.

Cùng một định nghĩa chạy không đổi qua socket, bộ chuyển đổi nối tiếp mạng và cổng nối tiếp USB. Chỉ địa chỉ và cài đặt đường truyền thay đổi. Thiết bị có thể im lặng trong khi đường truyền của nó vẫn lên. HotLoop coi đường truyền là mất khi thiết bị không nói gì trong ba lần chu kỳ polling chậm nhất của nó. Runtime khi đó kết nối lại, như với mọi trình điều khiển.

Modbus không phải giao thức văn bản. Trình điều khiển Modbus của HotLoop đã nói Modbus TCP, RTU và RTU đóng gói qua TCP. Vì vậy bộ chuyển đổi ở chế độ Modbus (USR-W610, gateway Waveshare, Elfin EW11) là một thiết bị Modbus. Dùng trình điều khiển văn bản cho các chế độ raw và RFC 2217 của bộ chuyển đổi.

## Một định nghĩa là một tệp YAML kèm bằng chứng của chính nó

```yaml
id: denon-avr-telnet            # lower case; the name a device's options use
version: 1.0.0                  # semver; every save is a new version, never a replacement
label: Denon AVR (telnet or RS-232)
transport: { type: tcp, port: 23, baud: 9600 }     # tcp, rfc2217 or serial; the device can override
framing:
  encoding: ascii               # ascii, utf8 or binary
  terminator: "\r"              # ends a frame, both ways; send_terminator to differ
  idle_timeout_ms: 200          # or end a frame after this much silence
  gap_ms: 50                    # least time between two commands sent
checksum: none                  # none, sum8, neg8, xor8, crc16-modbus, crc16-xmodem, crc32
polling:
  - { command: "PW?", every_s: 30 }
map:
  - action: power_on
    format: "PWON"
  - action: volume_set
    format: "MV{volume:02d}"    # {name:03d}, {name:02x}, {name:.1f}, {name:s}; {{ and }} are braces
    param: volume               # what the one value written to a tag is called in the format
    sets: volume                # writing the tag called volume sends this
  - state: power
    match: "^PW(ON|STANDBY)$"   # a regular expression (Go's syntax)
    value: "$1"                 # default: group 1, or the whole match
tests:
  - { in: "PWON\r", state: { power: "ON" } }
  - { action: power_on, out: "PWON\r" }
```

Mọi thứ một định nghĩa có thể nói:

* **transport**: `type`, `port`, `baud`, `data_bits`, `parity` (`none`, `even`, `odd`) và `stop_bits`.
* **framing**: `encoding`, `terminator`, `send_terminator`, `fixed_length`, `idle_timeout_ms`, `max_frame`, `gap_ms` và `reply_timeout_ms`. `max_frame` mặc định 4096, và một dòng không bao giờ kết thúc bị cắt ở đó. `reply_timeout_ms` mặc định 2000, và `frame()` của script đóng khung những gì các khóa này không làm được.
* **checksum**: một tên, hoặc `{type, encode: raw|hex, lower}`. Checksum được nối vào những gì gửi đi, trước terminator. Với những gì nhận được thì nó được kiểm tra và gỡ bỏ. Khung có kiểm tra sai bị bỏ và được đếm, và trạng thái của nó không được đọc. `verify: false` giữ việc gỡ bỏ và bỏ việc kiểm tra.
* **connect**: các lệnh được gửi mỗi lần phiên mở.
* **chat**: các cặp `{match, send}` trả lời một prompt mà thiết bị để lại mà không kết thúc dòng (`login:`), một lần mỗi phiên.
* **keepalive**: một polling chỉ được gửi trên đường truyền yên ắng.
* **polling**: `command` (văn bản nguyên văn, thêm kiểm tra và dấu kết thúc) hoặc `action` (một hành động của bản đồ), `every_s`, và `reply`. `reply` là một biểu thức mà câu trả lời phải khớp.
* **map**: các quy tắc `action` (`format`, `param`, `sets`, `reply`) và quy tắc `state` (`match`, `value`, `lookup`). Tên trạng thái mang những gì match tìm thấy, như trong `state: "zone${1}_volume"`. Mọi quy tắc state khớp với một khung đều đặt trạng thái của nó, nên một khung đặt nhiều trạng thái.
* **ref** (trong một mục thăm dò hoặc quy tắc ánh xạ): nơi tài liệu của nhà sản xuất cho thấy lệnh, dưới dạng `p.<page>: <text>`. Đó là tài liệu, và trình dựng bằng AI sẽ điền nó.
* **discovery**: những gì đã biết về việc tìm thiết bị (`method`, `name`). Nó mô tả thiết bị, và địa chỉ kết nối.
* **tests**: các vector kiểm thử. Vector `{in, state}` đưa byte vào (`in_hex` cho nhị phân) và kiểm tra các trạng thái chúng cho ra. Vector `{in, ignored: true}` nói chúng không cho trạng thái nào. Vector `{in, dropped: true}` nói khung bị từ chối (kiểm tra sai). Vector `{action, params, out}` kiểm tra các byte mà một hành động gửi.
* **script**: Lua, ở dưới.

HotLoop báo mọi vấn đề cùng lúc, không chỉ vấn đề đầu tiên. Đây là các lỗi:

* Một khóa không biết.
* Một biểu thức chính quy không biên dịch được.
* Một định dạng có trường mà nó không điền được.
* Một checksum mà HotLoop không có.
* Một định nghĩa không có vector kiểm thử.

## Thêm script Lua cho những gì YAML không nói được

Tiêu đề có tiền tố độ dài, checksum trên một phần của khung, phản hồi nhị phân và JSON đều cần một script. Script là Lua 5.3, chạy bằng một Lua viết bằng Go, không cgo và không thư viện C. Lua 5.3 có những gì một giao thức cần: số nguyên 64 bit và toán tử bit. Nó cũng có `string.pack` và `string.unpack`.

Mỗi lần gọi vào script nhận một ngân sách CPU tick, bộ nhớ và thời gian đồng hồ treo tường. VM dừng script ngay khoảnh khắc bất cứ thứ nào cạn, dù nó ở đâu. Điều đó dừng một `while true do end`, một phép khớp mẫu vô tận và một chuỗi bị nhân đôi cho tới khi hộp hết bộ nhớ. Lỗi nói cái nào. Khung bị mất, còn trình điều khiển và mọi kết nối khác vẫn lên.

Script thấy `base`, `string`, `table`, `math` và `utf8`, và không gì khác. Nó không có `io`, `os`, `package`, `debug` hay `coroutine`. Nó không có `load`, `dofile`, `loadfile`, `require` hay `print`. Nó không có tệp, tiến trình hay mạng, và không nạp thêm mã được. Lối ra duy nhất của nó là `hl`, cung cấp `hl.sum8`, `hl.neg8` và `hl.xor8`. Nó cung cấp `hl.crc16_modbus`, `hl.crc16_xmodem` và `hl.crc32`, và mỗi cái trả về các byte kiểm tra thô. Nó cũng cung cấp `hl.md5`, `hl.sha256`, `hl.hex`, `hl.unhex`, `hl.json_decode`, `hl.json_encode` và `hl.log`. Thiết bị đến script dưới dạng `opts` (`opts.username`, `opts.password`, `opts.id`).

Các hook đều tùy chọn, và đều là hàm toàn cục:

| Hook | Được gọi | Trả về |
|---|---|---|
| `frame(buf)` | với các byte nhận được cho tới nay | bao nhiêu byte của `buf` là một khung đầy đủ; `0` là cần thêm; một số âm để bỏ đi chừng đó byte |
| `parse(frame)` | với mỗi khung (kiểm tra đã được xác minh và gỡ ra) | một bảng `state = value`, hoặc không gì |
| `format(action, params)` | cho hành động mà mục bản đồ không có `format` | các byte cần gửi, chính xác (script sở hữu việc đóng khung) |
| `on_connect()` | khi phiên mở | một danh sách chuỗi byte để gửi |
| `prepare(text)` | cho văn bản sắp gửi đi, trước kiểm tra và dấu kết thúc | văn bản cần gửi: tiền tố độ dài, token đăng nhập |

Giới hạn mỗi lần gọi: 5.000.000 tick, 16 MiB và 250 ms.

## Viết định nghĩa và xem nó chạy với thiết bị thật

**Build, Serial protocols** là thư viện. Nó cho thấy những gì đi kèm sẵn, những gì nhà máy này đã viết hoặc cài, mỗi cái nói gì, và ai dùng nó. Mở một cái để sửa. Định nghĩa được kiểm tra khi bạn gõ. Mọi vấn đề hiện ra, và mọi vector kiểm thử chạy như trong trình điều khiển. **Định nghĩa không thể được lưu cho đến khi các vector kiểm thử của nó qua**. Lưu luôn tạo phiên bản mới, và phiên bản trong tệp phải cao hơn phiên bản mới nhất. Những cái đi kèm sẵn chỉ đọc, nên hãy sao chép một cái để đổi.

Console nằm bên phải trình soạn thảo. Cho nó một địa chỉ và nó kết nối bằng bản nháp. Nó hiện mọi byte gửi và nhận (văn bản và hex), mọi trạng thái mà các khung cho ra và mọi lỗi. Nó gửi văn bản, với terminator và checksum được thêm, hoặc đúng như đã gõ, hoặc dưới dạng hex. Nó gửi một hành động với tham số của nó. Nó chờ câu trả lời khớp với biểu thức bạn đưa. Bạn cũng có thể gắn vào thiết bị đã chạy định nghĩa, để xem và gửi qua chính phiên của nó. Cổng nối tiếp, hay thiết bị chỉ cho phép một client, không mở hai lần được. Console gửi byte tới thiết bị, nên nó là `protocols.console`, admin.

## Chia sẻ định nghĩa dưới dạng bundle có chữ ký

Định nghĩa di chuyển dưới dạng **bundle**, và bundle mang chữ ký từ một bên ký. `GET /api/protocols/defs/{id}/bundle` tạo tệp, và `POST /api/protocols/defs/import` cài một bundle. Các bên ký mà một nút tin cậy nằm trong tệp mà `HOTLOOP_PROTOCOL_SIGNERS` nêu tên. Nó giữ một `name base64-ed25519-public-key` mỗi dòng.

Bundle có chữ ký hợp lệ được cài dưới dạng **signed**, và chạy với mức tin cậy của những cái đi kèm sẵn. Bundle không có chữ ký được cài dưới dạng **community**. Nó vẫn chạy, trong sandbox với một nửa ngân sách và không có thông tin xác thực (`opts` chỉ giữ `id`). Nó mang huy hiệu đó cho đến khi người xét duyệt ký. Chữ ký có mặt mà sai thì bị từ chối. Người dùng luôn có thể giữ một định nghĩa riêng tư, vì định nghĩa lưu ở đây là của chính nhà máy.

### Cài định nghĩa đã được xét duyệt từ thư viện App Store

EmberNET App Store xuất bản một **danh mục** các định nghĩa. Chỉ mục là `https://hotloop.io/protocols/index.json`, và mỗi định nghĩa có một bundle dưới `bundles/`. Store ký từng cái bằng **ML-DSA-87** (FIPS 204). Khóa công khai của store được tích hợp vào mọi HotLoop, nên những gì nó đã ký được tin cậy mà không cần thiết lập. Bên ký Ed25519 cổ điển trong `HOTLOOP_PROTOCOL_SIGNERS` vẫn dùng được như phương án dự phòng. Loại chữ ký được biết qua độ dài của nó.

**Build, Serial protocols, App Store library** liệt kê danh mục. Nó cho biết với mỗi mục là đã kèm sẵn, đã cài, có bản cập nhật hay có thể cài. Admin cài một mục bằng một cú nhấp. Nút kiểm tra checksum của bundle so với chỉ mục, và chữ ký của nó, trước khi lưu bất cứ gì. Nó chạy cùng các vector kiểm thử như khi lưu. `HOTLOOP_PROTOCOL_CATALOGUE` trỏ một nút tới một bản mirror.

Danh mục mang mọi định nghĩa đi kèm sẵn, nên nút bị tụt lại thấy được store có gì. Nó cũng mang những định nghĩa chỉ sống trong danh mục (`protocols/` trong kho mã, như `atlona-matrix`). Id đi kèm sẵn là chỉ đọc, nên bản cập nhật cho nó đến cùng bản phát hành kế tiếp. Định nghĩa chỉ có trong danh mục tự cập nhật.

`protopublish publish` viết danh mục. Nó chạy mọi vector kiểm thử của mọi định nghĩa và từ chối cái nào thất bại. Nó ký, kiểm tra chữ ký vừa tạo, và ghi các tệp, được xuất bản cùng trang của store.

Chia sẻ cũng đi theo chiều ngược lại. **Bundle** trên bất kỳ định nghĩa nào ghi ra tệp. Việc xét duyệt của store là bước ký, nên định nghĩa đã xét duyệt đến danh mục như những cái còn lại.

### Soạn định nghĩa từ tài liệu giao thức của nhà sản xuất

Trong **Build, Serial protocols**, chọn **Draft with AI** và nói định nghĩa dành cho gì. Chọn tài liệu giao thức của nhà sản xuất, một PDF hoặc tệp văn bản. Nút đọc các trang giống tài liệu tham chiếu lệnh nhất. Nó yêu cầu một mô hình tạo một định nghĩa và các vector kiểm thử. Sau đó nó cho bản nháp qua cùng các kiểm tra mà bản nháp của một người phải qua. Bản nháp phân tích được, nhất quán, và mọi vector đều qua.

Tài liệu thắng. Mọi lệnh, truy vấn và mục polling của bản nháp đều dẫn tới trang nó đến từ đó, dưới dạng `ref: "p.8: MV80"`. Bất kỳ định nghĩa nào cũng có thể mang khóa đó, và nó không đổi gì trình điều khiển làm. Bản nháp được kiểm tra với văn bản mà mô hình được đưa. Nó quay lại mô hình kèm lệnh được nêu tên khi bất kỳ điều nào sau đây đúng:

* Một lệnh không có trích dẫn.
* Một lệnh trích dẫn trang mà mô hình không được cho xem.
* Văn bản được trích không có trên trang đó.
* Văn bản của chính lệnh không có trên trang.
* Terminator mâu thuẫn với tài liệu. Ví dụ là các lệnh kết thúc bằng CR mà không đâu có line feed và một terminator CR LF.

Bản nháp thất bại bất kỳ kiểm tra nào quay lại mô hình kèm điều đã thất bại, tối đa ba lần. Thứ mở trong trình soạn thảo là bản nháp cuối, kèm các vấn đề của nó nếu còn. Đó là điểm khởi đầu mà con người làm chủ. Hãy thử nó với thiết bị trong console trực tiếp trước khi lưu.

Ba cài đặt chọn mô hình:

* `HOTLOOP_AI_KEY` (hoặc `HOTLOOP_AI_KEY_FILE`) là khóa.
* `HOTLOOP_AI_BASE_URL` là bất kỳ API tương thích OpenAI nào, mặc định của DeepInfra.
* `HOTLOOP_AI_MODEL` là mô hình. Tài liệu được gửi tới dịch vụ đó, và chỉ khi có người yêu cầu bản nháp.

## Bắt đầu từ một trong khoảng hai mươi lăm họ đi kèm với vector kiểm thử

Mỗi định nghĩa đi kèm các vector kiểm thử phải đạt. Có khoảng hai mươi lăm họ trong hộp:

| Họ thiết bị | Cách nó nói chuyện |
|---|---|
| Denon AVR (`denon-avr-telnet`) | ASCII, CR, TCP 23, với `PW`, `MV` cùng nửa bước của nó, `MU`, `SI`, `ZM` và `MS` |
| Marantz AVR (`marantz-avr-telnet`) | cùng bộ lệnh với Denon |
| Onkyo, Integra, Pioneer (`onkyo-eiscp`) | eISCP, TCP 60128, tiêu đề 16 byte, một script ngắn |
| Yamaha YNCA (`yamaha-ynca`) | `@SUBUNIT:FUNCTION=VALUE`, CRLF, TCP 50000 |
| PJLink (`pjlink`) | ASCII, TCP 4352, với bắt tay mật khẩu md5, `POWR`, `AVMT` và câu trả lời lỗi `ERRA` |
| Epson ESC/VP21 (`epson-escvp21`) | ASCII, CR, RS-232 |
| Sony ADCP (`sony-adcp-projector`) | ASCII, TCP 53595 |
| BenQ (`benq-projector-rs232`) | `\r*pow=on#\r` |
| Sony Bravia (`sony-bravia-simple-ip`) | Simple IP, dòng 24 byte, TCP 20060 |
| LG thương mại (`lg-commercial-display`) | `ka 00 01`, phản hồi kết thúc bằng `x` |
| Samsung MDC (`samsung-mdc`) | nhị phân, 0xAA, một tổng, một script |
| Lutron Integration (`lutron-integration`) | `#OUTPUT,3,1,75`, đăng nhập telnet |
| Global Cache iTach (`globalcache-itach`) | ASCII, TCP 4998 |
| Russound RIO (`russound-rio`) | `GET`/`SET`/`WATCH`, TCP 9621 |
| Nuvo Grand Concerto (`nuvo-grand-concerto`) | `*Z1VOL33`, `#Z1,ON,SRC4,VOL60`, 57600 |
| Pentair IntelliCenter (`pentair-intellicenter`) | JSON phân tách bằng dòng mới, TCP 6681, một script |
| Jandy AquaLink RS (`jandy-aqualink-rs`) | `#POOLTMP ?` và `!00 POOLTMP = 75 F` trên RS Serial Adapter |
| CoolMasterNet (`coolmasternet`) | `ls2`, `on L1.100` |
| Elk M1 (`elk-m1`) | `06as0066`, một độ dài và một kiểm tra hai chữ số, một script |
| DSC IT-100 (`dsc-it100`) | lệnh ba chữ số, một kiểm tra hai chữ số |
| Extron SIS (`extron-sis`) | `2!`, `In2 All` |
| Kramer Protocol 3000 (`kramer-protocol-3000`) | `#ROUTE 1,1,2`, `~01@ROUTE 1,1,2 OK` |
| Victron VE.Direct (`victron-vedirect`) | chế độ văn bản, một trường mỗi dòng |
| Anthem MRX (`anthem-mrx`) | `Z1POW1;` |
| Rotel (`rotel-ascii`) | `power_on!`, `power=on$` |

Bất cứ thứ gì khác nói văn bản hoặc khung đơn giản là một định nghĩa bạn viết trong trình soạn thảo, đối chiếu với thiết bị. Các lớp truyền tải đã được chạy với phần mềm do người khác viết: xem [Giao thức văn bản và nối tiếp](/vi/iot/protocols/).

## Tìm một bộ chuyển đổi và chia sẻ đường nối tiếp của nó

**Tìm thấy nó.** Bật probing chủ động cho một mạng và HotLoop gửi lệnh tìm kiếm của chính các serial server. Cài đặt là `HOTLOOP_NETDISC_PROBE_NETWORKS`, và [Khám phá mạng](/vi/iot/network-discovery/) nói về nó. Lệnh tìm gửi bằng UDP tới địa chỉ broadcast của mạng đó ở cổng 48899. Thứ trả lời là một phát hiện trên màn hình Discovered. Một là USR IoT USR-W610 (từ khóa `www.usr.cn`, từ sách hướng dẫn của nó). Cái khác là module Hi-Flying, từ đó dòng Elfin được làm ra (`HF-A11ASSISTHREAD`). HotLoop không bao giờ quét, và không bao giờ hỏi mạng mà nó không được bảo.

Phát hiện là một đề xuất. HotLoop không thể biết có gì trên đường nối tiếp của bộ chuyển đổi, nên chấp nhận một phát hiện không tạo ra thiết bị. Thẻ bảo hãy thêm một thiết bị với giao thức `serialdef`, địa chỉ của bộ chuyển đổi và định nghĩa của thiết bị. Không gì mở cổng trên router. Nút gọi bộ chuyển đổi từ bên trong LAN, nên lưu lượng của bộ chuyển đổi ở lại đó.

**Chia sẻ đường truyền.** Cổng TCP của serial server và một cổng nối tiếp chỉ nhận một chương trình mỗi lần, và chương trình đó là HotLoop. Đặt `"virtualTty": "/run/hotloop/tty/avr"` trong tùy chọn thiết bị và HotLoop tạo một thiết bị nối tiếp ở đường dẫn đó:

* Nó là liên kết tới một pseudo-terminal, chỉ trên Linux.
* Các chương trình khác trên nút mở nó như `/dev/ttyUSB0`.
* Những gì thiết bị nói trên đường truyền đến chúng cũng như đến HotLoop.
* Những gì chúng ghi đi ra cùng đường truyền đó.

Đường truyền được chia sẻ chứ không thuộc về ai:

* Chương trình ghi vào nó nói với thiết bị giữa lúc HotLoop đang polling.
* Nó cũng nghe các câu trả lời của HotLoop.
* Thiết bị được tạo lại, ở cùng đường dẫn, mỗi lần HotLoop kết nối lại.
* Nó bị gỡ khi thiết bị đóng.
* Đường dẫn không phải liên kết loại này không bao giờ bị thay thế.
* Trong container, hãy cho chương trình kia cùng thư mục.

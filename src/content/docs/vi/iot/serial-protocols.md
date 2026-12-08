---
title: "Thiết bị nối tiếp và văn bản"
description: "Đưa đầu thu AV, máy chiếu, màn hình, ma trận, chiếu sáng và thiết bị hồ bơi lên mạng với một trình điều khiển. Tự viết, kiểm thử và chia sẻ định nghĩa."
---

Nhiều thiết bị nói chuyện bằng các dòng văn bản hoặc khung đơn giản qua socket hoặc cổng nối tiếp. Đó là đầu thu AV, máy chiếu, màn hình, bộ chuyển ma trận, bộ xử lý chiếu sáng, và bộ điều khiển hồ bơi và báo động. HotLoop có một trình điều khiển cho tất cả, `serialdef`, và giao thức không nằm trong trình điều khiển. Nó là một **định nghĩa** viết bên trong HotLoop. Nó có một tệp YAML nhỏ cho việc đóng khung. Nó có một script Lua tùy chọn chạy trong sandbox cho những gì mẫu không nói được. Nó có các vector kiểm thử phải đạt trước khi lưu. Có sẵn khoảng hai mươi lăm họ. Ai cũng có thể viết một cái, thêm vào và chia sẻ.

## Thêm một thiết bị

1. Thêm một thiết bị với giao thức `serialdef`.
2. Địa chỉ cho biết ở đâu và bằng cách nào, như bảng này cho thấy:

| Địa chỉ | Nó làm gì |
|---|---|
| `192.168.1.40` hoặc `192.168.1.40:23` | một giao thức văn bản trên socket, ở cổng của định nghĩa khi không có cổng nào được đưa ra |
| `tcp://host:4999` | điều tương tự, nói rõ ra; cũng là một bộ chuyển đổi nối tiếp ở chế độ socket thuần |
| `rfc2217://host:4001` | một cổng nối tiếp trên bộ chuyển đổi mạng nói RFC 2217. Tốc độ baud, bit dữ liệu, chẵn lẻ và bit dừng được gửi tới bộ chuyển đổi, nên các thiết lập của định nghĩa tới được đường truyền |
| `serial:/dev/ttyUSB0`, `/dev/ttyUSB0`, `COM3` | một cổng nối tiếp của máy này, như bộ chuyển đổi USB |

3. Các tùy chọn: `{"definition":"denon-avr-telnet"}`. Tất cả có ở dưới. `definition` là id. `version` ghim một phiên bản, và để trống là mới nhất. `transport` (`type`, `port`, `baud`, `dataBits`, `parity`, `stopBits`) ghi đè các thiết lập đường truyền của chính định nghĩa. `username`, `password` và `setId` đi tới script của định nghĩa. Script đọc chúng dưới dạng `opts.username`, `opts.password` và `opts.id`. `staleSeconds` làm cho trạng thái cũ hơn mức đó được đọc là xấu.
4. Tag. Địa chỉ của một tag là một **trạng thái** mà định nghĩa đọc (`power`, `volume`). Hoặc là một **hành động** mà định nghĩa có thể gửi. Ví dụ là `action:power_on` và `action:output_set?id=3` với tham số cố định. Trạng thái chỉ đọc trừ khi một hành động trong định nghĩa nói nó `sets` trạng thái đó. Khi ấy ghi tag sẽ gửi hành động đó cùng giá trị đã ghi. Browse liệt kê mọi trạng thái và hành động của định nghĩa.

Cùng một định nghĩa chạy không đổi trên socket, bộ chuyển đổi nối tiếp mạng và cổng nối tiếp USB. Chỉ địa chỉ (và thiết lập đường truyền) thay đổi. Một đường truyền đang lên nhưng thiết bị đã im lặng được coi là đứt. Điều đó xảy ra khi thiết bị không nói gì trong ba lần chu kỳ thăm dò chậm nhất của nó. Khi ấy runtime kết nối lại, như với mọi trình điều khiển.

Modbus không phải giao thức văn bản. Trình điều khiển Modbus của HotLoop đã nói Modbus TCP, RTU và RTU đóng đường hầm qua TCP. Nên một bộ chuyển đổi ở chế độ Modbus (USR-W610, một gateway Waveshare, một Elfin EW11) là một thiết bị Modbus. Trình điều khiển văn bản dành cho chế độ thô và chế độ RFC 2217 của bộ chuyển đổi.

## Một định nghĩa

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

* **transport**: `type`, `port`, `baud`, `data_bits`, `parity` (`none`, `even`, `odd`), `stop_bits`.
* **framing**: `encoding`, `terminator`, `send_terminator`, `fixed_length`, `idle_timeout_ms`, `max_frame`, `gap_ms` và `reply_timeout_ms`. `max_frame` mặc định là 4096, và một dòng không bao giờ kết thúc bị cắt ở đó. `reply_timeout_ms` mặc định là 2000. Script `frame()` có thể đóng khung những gì các mục này không làm được.
* **checksum**: một tên, hoặc `{type, encode: raw|hex, lower}`. Nó được nối vào những gì gửi đi (trước dấu kết thúc), và với những gì nhận được thì nó được kiểm tra rồi gỡ ra. Khung có kiểm tra sai bị bỏ và được đếm, và các trạng thái của nó không được đọc. `verify: false` giữ việc gỡ và bỏ kiểm tra.
* **connect**: lệnh gửi mỗi lần phiên mở. **chat**: các cặp `{match, send}` trả lời một lời nhắc mà thiết bị để lại mà không kết thúc dòng (`login:`), một lần mỗi phiên. **keepalive**: một lần thăm dò chỉ gửi trên đường truyền yên tĩnh.
* **polling**: `command` (văn bản nguyên văn, thêm kiểm tra và dấu kết thúc) hoặc `action` (một hành động của bản đồ), `every_s`, và `reply`. `reply` là một biểu thức mà câu trả lời phải khớp.
* **map**: quy tắc `action` (`format`, `param`, `sets`, `reply`) và quy tắc `state` (`match`, `value`, `lookup`). Tên trạng thái có thể mang những gì phép khớp tìm được: `state: "zone${1}_volume"`. Mọi quy tắc trạng thái khớp một khung đều đặt trạng thái của nó, nên một khung có thể đặt nhiều trạng thái.
* **ref** (trong một mục thăm dò hoặc quy tắc ánh xạ): nơi tài liệu của nhà sản xuất cho thấy lệnh, dưới dạng `p.<page>: <text>`. Đó là tài liệu, và trình dựng bằng AI sẽ điền nó.
* **discovery**: những gì đã biết về việc tìm thiết bị (`method`, `name`); nó mô tả, còn địa chỉ thì kết nối.
* **tests**: các vector kiểm thử. Vector `{in, state}` đưa byte vào (`in_hex` cho nhị phân) và kiểm tra các trạng thái chúng cho ra. Vector `{in, ignored: true}` nói chúng không cho trạng thái nào. Vector `{in, dropped: true}` nói khung bị từ chối (kiểm tra sai). Vector `{action, params, out}` kiểm tra các byte mà một hành động gửi.
* **script**: Lua, ở dưới.

Một khóa mà định nghĩa dùng và HotLoop không biết là một lỗi. Mọi biểu thức chính quy không biên dịch được cũng vậy. Định dạng có trường nó không điền được cũng vậy. Phép kiểm tra nó không có cũng vậy. Định nghĩa không có vector kiểm thử cũng vậy. Mọi vấn đề đều được báo cáo, không chỉ vấn đề đầu tiên.

## Nửa Lua

Cho những gì YAML không nói được: tiêu đề có tiền tố độ dài, phép kiểm tra trên một phần của khung, phản hồi nhị phân, JSON. Script là Lua 5.3, chạy bởi một Lua viết bằng Go, không cgo và không thư viện C. Lua 5.3 có những gì giao thức cần: số nguyên 64 bit và toán tử bit. Nó có `string.pack` và `string.unpack`. Mỗi lệnh gọi vào script được cấp một ngân sách xung nhịp CPU, bộ nhớ và thời gian thực. VM dừng nó ngay lúc bất kỳ mục nào cạn, dù nó đang ở đâu. Điều đó gồm một `while true do end` và một phép khớp mẫu không bao giờ kết thúc. Nó gồm cả một chuỗi nhân đôi cho tới khi máy hết bộ nhớ. Lỗi cho biết mục nào. Khung bị mất, còn trình điều khiển và mọi kết nối khác vẫn chạy.

Một script chỉ thấy `base`, `string`, `table`, `math` và `utf8`, và không gì khác. Nó không có `io`, `os`, `package`, `debug` hay `coroutine`. Nó không có `load`, `dofile`, `loadfile`, `require` hay `print`. Không có tệp, tiến trình, mạng, và không có cách tải thêm mã. Lối ra duy nhất là `hl`. Nó cung cấp `hl.sum8`, `hl.neg8` và `hl.xor8`. Nó cung cấp `hl.crc16_modbus`, `hl.crc16_xmodem` và `hl.crc32`. Mỗi hàm trả về các byte kiểm tra thô. Nó cũng cung cấp `hl.md5`, `hl.sha256`, `hl.hex`, `hl.unhex`, `hl.json_decode`, `hl.json_encode` và `hl.log`. Nó được cho biết về thiết bị dưới dạng `opts` (`opts.username`, `opts.password`, `opts.id`).

Các hook, tất cả đều tùy chọn, tất cả là hàm toàn cục:

| Hook | Được gọi | Trả về |
|---|---|---|
| `frame(buf)` | với các byte nhận được cho tới nay | bao nhiêu byte của `buf` là một khung đầy đủ; `0` là cần thêm; một số âm để bỏ đi chừng đó byte |
| `parse(frame)` | với mỗi khung (kiểm tra đã được xác minh và gỡ ra) | một bảng `state = value`, hoặc không gì |
| `format(action, params)` | cho hành động mà mục bản đồ không có `format` | các byte cần gửi, chính xác (script sở hữu việc đóng khung) |
| `on_connect()` | khi phiên mở | một danh sách chuỗi byte để gửi |
| `prepare(text)` | cho văn bản sắp gửi đi, trước kiểm tra và dấu kết thúc | văn bản cần gửi: tiền tố độ dài, token đăng nhập |

Giới hạn mỗi lần gọi: 5.000.000 tick, 16 MiB và 250 ms.

## Trình soạn thảo và bảng điều khiển trực tiếp

**Build, Serial protocols** là thư viện. Nó cho thấy những gì có sẵn, những gì nhà máy này đã viết hoặc cài, mỗi cái nói chuyện với gì, và ai dùng. Mở một cái để chỉnh sửa. Định nghĩa được kiểm tra khi gõ. Mọi vấn đề đều hiện ra, và mọi vector kiểm thử được chạy như trong trình điều khiển. **Một định nghĩa không thể lưu cho tới khi các vector kiểm thử đạt**. Lưu luôn tạo phiên bản mới, và phiên bản trong tệp phải cao hơn bản mới nhất. Những cái có sẵn là chỉ đọc; hãy sao chép một cái để thay đổi.

Bảng điều khiển nằm bên phải trình soạn thảo. Cho nó một địa chỉ và nó kết nối bằng bản nháp. Nó hiển thị mọi byte gửi và nhận (văn bản và hex), mọi trạng thái do các khung đưa ra và mọi lỗi. Nó gửi văn bản (dấu kết thúc và kiểm tra được thêm; cũng có "đúng như đã gõ" và hex). Nó gửi một hành động cùng tham số. Nó chờ một câu trả lời khớp với biểu thức bạn đưa ra. Hoặc gắn vào một thiết bị đã chạy định nghĩa, để quan sát và gửi qua chính phiên của nó. Một cổng nối tiếp, hoặc một thiết bị chỉ cho phép một máy khách, không thể mở hai lần. Bảng điều khiển gửi byte tới thiết bị, nên nó là `protocols.console`, quản trị viên.

## Chia sẻ

Một định nghĩa di chuyển dưới dạng **gói**. `GET /api/protocols/defs/{id}/bundle` tạo tệp. `POST /api/protocols/defs/import` cài một gói. Gói mang chữ ký của một người ký. Những người ký mà một nút tin cậy nằm trong tệp mà `HOTLOOP_PROTOCOL_SIGNERS` chỉ tới. Mỗi dòng có một `name base64-ed25519-public-key`. Gói có chữ ký hợp lệ được cài là **signed** và chạy với độ tin cậy của những gói có sẵn. Gói không có chữ ký được cài là **community**. Nó vẫn chạy, nhưng trong sandbox với nửa ngân sách và không có thông tin xác thực (`opts` chỉ có `id`). Nó mang huy hiệu cho tới khi người duyệt ký. Chữ ký có mà sai thì bị từ chối. Người dùng luôn có thể giữ một định nghĩa ở chế độ riêng: định nghĩa lưu ở đây là của chính nhà máy.

### Thư viện App Store

App Store của EmberNet công bố một **danh mục** các định nghĩa. Đó là `https://hotloop.io/protocols/index.json` và một gói cho mỗi định nghĩa dưới `bundles/`. Cửa hàng ký từng gói bằng **ML-DSA-87** (FIPS 204). Khóa công khai của cửa hàng được tích hợp trong mọi HotLoop, nên những gì nó đã ký được tin cậy mà không cần thiết lập. Một bên ký Ed25519 cổ điển trong `HOTLOOP_PROTOCOL_SIGNERS` vẫn hoạt động như phương án dự phòng. Loại chữ ký được nhận ra bằng độ dài. **Build, Serial protocols, App Store library** liệt kê nó. Nó cho biết với từng mục là đã có sẵn, đã cài, có bản cập nhật hay còn khả dụng. Quản trị viên cài một mục chỉ với một cú nhấp. Nút đối chiếu checksum của gói với chỉ mục, và chữ ký của nó, trước khi lưu bất cứ thứ gì. Nó chạy cùng các vector thử nghiệm như khi lưu. `HOTLOOP_PROTOCOL_CATALOGUE` trỏ một nút tới một bản sao gương.

Danh mục mang mọi định nghĩa đi kèm, để một nút bị tụt lại có thể thấy cửa hàng có gì. Nó cũng mang những định nghĩa chỉ có trong danh mục (`protocols/` trong kho mã, như `atlona-matrix`). Một id đi kèm là chỉ đọc, nên bản cập nhật cho nó đến cùng bản phát hành tiếp theo. Một định nghĩa chỉ có trong danh mục tự cập nhật. `protopublish publish` ghi danh mục. Nó chạy mọi vector thử nghiệm của mọi định nghĩa và từ chối định nghĩa nào thất bại. Nó ký và kiểm tra chữ ký vừa tạo. Nó ghi các tệp, được công bố cùng trang của cửa hàng.

Chia sẻ theo chiều ngược lại: **Bundle** trên bất kỳ định nghĩa nào sẽ ghi ra tệp. Việc xét duyệt của cửa hàng chính là bước ký. Một định nghĩa đã được xét duyệt sẽ vào danh mục như các định nghĩa khác.

### Trình dựng định nghĩa bằng AI

**Build, Serial protocols, Draft with AI**: chọn tài liệu giao thức của nhà sản xuất và nói nó dùng cho việc gì. Đó có thể là một tệp PDF hoặc văn bản. Nút đọc những trang giống tài liệu tham chiếu lệnh nhất. Nó nhờ một mô hình soạn một định nghĩa và các vector thử nghiệm. Nó cho bản nháp qua đúng các kiểm tra như bản nháp của một người. Bản nháp phân tích được, nhất quán và mọi vector đều đạt. Tài liệu được ưu tiên. Mọi lệnh, truy vấn và mục thăm dò trong bản nháp đều trích dẫn trang mà nó xuất phát, như `ref: "p.8: MV80"`. Định nghĩa nào cũng có thể mang khóa đó, và nó không thay đổi điều gì driver làm. Bản nháp được đối chiếu với văn bản đã đưa cho mô hình. Một lệnh không có trích dẫn quay lại mô hình kèm tên lệnh. Một lệnh trích dẫn một trang không được cho mô hình xem cũng vậy. Văn bản trích dẫn không có trên trang đó cũng vậy. Một lệnh mà văn bản của chính nó không có trên trang cũng vậy. Một ký tự kết thúc mà tài liệu mâu thuẫn cũng quay lại. Một ví dụ là các lệnh kết thúc bằng CR, không có ký tự xuống dòng ở đâu, và một ký tự kết thúc CR LF. Một bản nháp trượt bất kỳ kiểm tra nào quay lại mô hình kèm những gì thất bại, tối đa ba lần. Thứ mở ra trong trình soạn thảo là bản nháp cuối cùng, kèm các vấn đề của nó nếu còn. Đó là một điểm xuất phát thuộc về con người. Hãy thử nó trên thiết bị trong bảng điều khiển trực tiếp trước khi lưu. Mô hình đến từ ba cài đặt. Đó là `HOTLOOP_AI_KEY` (hoặc `HOTLOOP_AI_KEY_FILE`), `HOTLOOP_AI_BASE_URL` và `HOTLOOP_AI_MODEL`. URL cơ sở là bất kỳ API tương thích OpenAI nào, mặc định là của DeepInfra. Tài liệu được gửi tới dịch vụ đó, và chỉ khi có người yêu cầu một bản nháp.

## Những gì có sẵn

Mỗi định nghĩa đi kèm các vector kiểm thử phải đạt. Có khoảng hai mươi lăm họ trong hộp:

| Họ thiết bị | Cách nó nói chuyện |
|---|---|
| Denon AVR (`denon-avr-telnet`) | ASCII, CR, TCP 23 |
| Marantz AVR (`marantz-avr-telnet`) | cùng bộ lệnh với Denon |
| Onkyo, Integra, Pioneer (`onkyo-eiscp`) | eISCP, TCP 60128, tiêu đề 16 byte, một script ngắn |
| Yamaha YNCA (`yamaha-ynca`) | `@SUBUNIT:FUNCTION=VALUE`, CRLF, TCP 50000 |
| PJLink (`pjlink`) | ASCII, TCP 4352, có bắt tay mật khẩu md5 |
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

**Tìm thấy nó.** Khi bật thăm dò chủ động cho một mạng (xem [Khám phá mạng](/vi/iot/network-discovery/)), HotLoop gửi lệnh tìm kiếm riêng của các máy chủ nối tiếp. Cài đặt là `HOTLOOP_NETDISC_PROBE_NETWORKS`. Lệnh tìm kiếm đi qua UDP tới địa chỉ quảng bá của mạng đó trên cổng 48899. Những gì trả lời là một phát hiện trên màn hình Discovered. Một là USR IoT USR-W610 (từ khóa `www.usr.cn`, từ sổ tay của nó). Một loại khác là mô-đun Hi-Flying, mà dòng Elfin được làm từ đó (`HF-A11ASSISTHREAD`). HotLoop không bao giờ quét, và không bao giờ hỏi một mạng mà nó không được chỉ định. Một phát hiện là một đề xuất. HotLoop không thể biết đường nối tiếp của bộ chuyển đổi đang nối với gì, nên chấp nhận nó không tạo thiết bị. Thẻ cho biết hãy thêm một thiết bị với giao thức `serialdef`, địa chỉ của bộ chuyển đổi và định nghĩa của thiết bị. Không có gì mở cổng trên router. Nút gọi bộ chuyển đổi từ bên trong LAN, và lưu lượng của bộ chuyển đổi ở lại đó.

**Chia sẻ đường nối tiếp.** Cổng TCP của một máy chủ nối tiếp và một cổng nối tiếp mỗi lần chỉ nhận một chương trình. HotLoop là chương trình đó. Đặt `"virtualTty": "/run/hotloop/tty/avr"` trong tùy chọn của thiết bị. HotLoop tạo một thiết bị nối tiếp tại đường dẫn đó. Đó là một liên kết tới pseudo-terminal, chỉ Linux. Các chương trình khác trên nút mở nó như `/dev/ttyUSB0`. Những gì thiết bị nói trên đường dây đến được với chúng cũng như với HotLoop. Những gì chúng ghi đi ra cùng đường dây. Đường dây được chia sẻ chứ không thuộc về ai. Một chương trình ghi vào nó nói chuyện với thiết bị giữa lúc HotLoop thăm dò. Nó cũng nghe thấy các phản hồi của HotLoop. Thiết bị được tạo lại, tại cùng đường dẫn, mỗi khi HotLoop kết nối lại, và bị gỡ khi thiết bị được đóng. Một đường dẫn không phải liên kết loại này sẽ không bao giờ bị thay. Trong container, hãy cho chương trình kia cùng thư mục.

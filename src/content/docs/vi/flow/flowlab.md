---
title: "FlowLab: bàn thử nghiệm"
description: "Chạy một tab dưới dạng sơ đồ cho bàn thử nghiệm và bộ ghi dữ liệu: nút có vòng lặp, dây lỗi, cổng nối tiếp, bảng điều khiển và trình gỡ lỗi."
---

Dựng một bàn thử nghiệm hoặc bộ ghi dữ liệu bằng cách vẽ nó, và xem mọi giá trị di chuyển trên dây. FlowLab là phần của Flow dành cho việc đó. Đơn vị của nó là sơ đồ, cách khác để Flow chạy một tab. Trong một luồng, thông điệp đi qua một nút và bất kỳ đầu vào nào cũng đánh thức nó. Trong một sơ đồ, mỗi nút chạy một lần cho mỗi lần chạy, khi mọi đầu vào có dây đều đã giữ một giá trị. Hai nút không có dây nối giữa chúng chạy cùng lúc. Đó là cách dựng một bàn thử nghiệm hay bộ ghi dữ liệu: bạn đọc một thiết bị, phân tích nó, quyết định nó có ổn định không, hiển thị và ghi lại.

Các luồng không bị ảnh hưởng bởi bất cứ điều gì trong số này. Một tab mang `ew_diagram` nằm ngoài runtime thông điệp, và mọi tab khác chạy đúng như trước.

Điều đó có nghĩa là: bạn vẽ logic một lần, nhấn Chạy và xem các giá trị di chuyển trên dây. Ai có địa chỉ của bảng điều khiển đều có thể xem cùng lần chạy đó trên điện thoại.

## Tệp

Một sơ đồ là một tab có đối tượng `ew_diagram`. Các nút của nó là những mục bình thường của tệp luồng. `wires` nêu tên nút mà một dây đi tới, như mọi khi. `ew_in` trên nút nguồn cho biết mỗi dây rơi vào đầu vào nào của đích đó, theo cùng dạng:

```json
{ "id": "a", "type": "dia-const", "z": "d", "value": "1", "x": 100, "y": 80,
  "ew_in": [["a"], []], "wires": [["sum"], []] }
```

Tệp được nạp và lưu từng byte một với các khóa này bên trong. Các thiết lập của tab:

| Khóa | Tác dụng |
|---|---|
| `autostart` | `true` bắt đầu lần chạy khi Flow khởi động và sau mỗi lần triển khai, không cần mở trình duyệt. |
| `role` | `"body"` cho sơ đồ mà một vòng lặp chạy. Thân không tự chạy một mình. |

Mỗi nút còn có một đầu vào tùy chọn `after` và một đầu ra `done`. Nối `done` của một nút với `after` của nút khác thì nút thứ hai chờ nút thứ nhất, không có gì xen giữa. Thứ tự là một dây mà bạn thấy được và so sánh được bằng diff.

## Chạy

Một sơ đồ chạy từ những gì đã triển khai, nên hãy mở một tab sơ đồ trong trình chỉnh sửa và bấm Run. Thanh phía trên canvas có:

- **Highlight execution**: mỗi nút chờ một chút trước khi chạy để bạn theo dõi được. Dây mà một giá trị vừa đi qua sáng lên và tự tắt sau mười phút.
- **Pause, Resume, Step into, Step over, Step out**: bước đi từng nút một, còn Over chạy cả thân của một vòng lặp và Into dừng ở nút đầu tiên trong đó.
- **Break on selected**: một điểm dừng trên nút được chọn. Bấm đúp vào một dây để thăm dò nó (nó giữ 100 giá trị cuối) hoặc để dừng khi một giá trị đến. Một đầu dò không bao giờ thay đổi một lần chạy.
- **Mở bảng điều khiển**: trang của người vận hành.

Rê chuột lên bất kỳ dây nào sau một lần chạy để xem giá trị cuối cùng nó đã mang. Nút vấn đề liệt kê mọi lý do khiến một sơ đồ không chạy được, mỗi lý do kèm nút và đầu vào.

| Lệnh gọi | Chức năng |
|---|---|
| `GET /diagrams`, `GET /diagrams/{id}` | Những gì đã triển khai, bảng điều khiển và giá trị cuối cùng trên mỗi dây. |
| `GET /diagrams/{id}/trace` | Những gì lần chạy gần nhất đã làm, theo thứ tự: mọi nút đã bắt đầu hoặc kết thúc và mọi giá trị đã đi qua một dây, kèm số mili giây tính từ đầu lần chạy. Một sơ đồ chưa chạy kể từ khi triển khai sẽ trả lời 404. |
| `POST /diagrams/{id}/run`, `/stop`, `/debug` | Cần `diagram.run`. Mỗi lệnh đều có trong nhật ký kiểm toán kèm người thực hiện. |
| `POST /diagrams/{id}/sub` | Gửi `{flows, nodes, name}` và nhận lại tệp luồng với các nút đó đã được biến thành một sơ đồ con. Chỉ đọc và tính toán; không có gì được lưu hay triển khai. |
| `PUT /diagrams/{id}/controls/{node}` | Đặt một điều khiển. Được kiểm tra theo loại, phạm vi và các lựa chọn của nó. |
| `PUT /diagrams/{id}/breakpoints`, `/probes` | Khóa là id của một nút, `wire:<wire key>` hoặc `diagram:<tab>`. |

Các sự kiện của một lần chạy dùng socket của trình chỉnh sửa, là `diagram/<id>/node`, `token`, `run`, `paused` và `values`.

## Các nút

| Nút | Tác dụng |
|---|---|
| `dia-const`, `dia-math`, `dia-compare`, `dia-logic` | Giá trị và số học. Phép toán chạy từng phần tử trên mảng. |
| `dia-wait` | Chờ, rồi chuyển tiếp đầu vào của nó. |
| `dia-bundle`, `dia-field`, `dia-array` | Bản ghi và mảng. |
| `dia-while`, `dia-for` | Vòng lặp. Thân là một sơ đồ riêng, được gọi theo tab của nó. Các giá trị mang theo bắt đầu từ một dây hoặc từ Start values và ra đúng như ở lượt cuối. Vòng lặp for nhận một số lần hoặc một mảng. Vòng lặp while chạy ít nhất một lần. |
| `dia-case` | Cấu trúc trường hợp. Giá trị trên `selector` chọn một thân để chạy, và chỉ thân đó chạy. Giá trị boolean chọn `true` hoặc `false`, một số chọn trường hợp của giá trị đó dù viết thế nào, còn một chuỗi hoặc một enum chọn trường hợp mang tên đó. Các trường hợp là một đối tượng JSON từ tên trường hợp sang sơ đồ, và giá trị không trường hợp nào nêu tên sẽ chạy trường hợp mặc định. Nếu không có mặc định, nút đưa một lỗi lên dây lỗi của nó, và việc triển khai cảnh báo là không có mặc định (boolean có đủ hai trường hợp thì được miễn). Mỗi thân phải gửi ra từng kết quả dưới cùng một tên, và thân nào không làm vậy là một vấn đề khi triển khai. Đầu ra `case` cho biết trường hợp nào đã chạy. |
| `dia-body-in`, `dia-body-out` | Hai đầu của một thân. `iter` là số của lượt. `stop` kết thúc một vòng lặp while. Tên của một giá trị mang theo gửi nó sang lượt kế tiếp. |
| `dia-serial-open`, `dia-serial-read`, `dia-serial-write` | Một cổng nối tiếp. Việc đọc kết thúc ở một ký tự kết thúc hoặc một số byte. |
| `dia-instr-open`, `dia-instr-query`, `dia-scpi-parse` | Một thiết bị đo thử nghiệm, theo địa chỉ. Xem Thiết bị đo bên dưới. |
| `dia-parse-reading`, `dia-stable` | Lấy một số và một đơn vị ra khỏi một dòng, và cho biết vài số đọc gần nhất có khớp nhau không. |
| `dia-log-text` | Thêm một bản ghi thành một dòng của tệp văn bản, kèm cột thời gian. |
| `dia-daq-read` | Đọc mẫu từ một tác vụ thu thập dữ liệu trên phần cứng NI, qua gRPC Device Server của NI. Xem Thu thập dữ liệu bên dưới. |
| `dia-mqtt-out` | Phát hành giá trị của nó qua một máy chủ MQTT mà tệp luồng cấu hình, cùng kết nối mà các nút MQTT dùng. Đánh dấu là durable thì thông điệp mà broker bỏ lỡ sẽ được ghi ra đĩa và gửi đi, theo thứ tự, khi broker trở lại, kể cả qua một lần khởi động lại. |
| `dia-postgres-out` | Ghi một bản ghi thành một hàng của bảng trong PostgreSQL hoặc TimescaleDB, qua máy chủ mà tệp luồng cấu hình, cùng kết nối mà nút postgres dùng. Đánh dấu là durable thì hàng mà cơ sở dữ liệu bỏ lỡ được giữ trên đĩa và ghi lại, theo thứ tự, khi nó trở lại. Xem Cơ sở dữ liệu bị gián đoạn bên dưới. |
| `dia-log-tdms` | Thêm một bản ghi vào tệp TDMS, mỗi trường một kênh. Xem bên dưới. |
| `dia-control`, `dia-indicator`, `dia-chart` | Bảng điều khiển. |
| `dia-stats` | Trung bình, RMS, nhỏ nhất, lớn nhất và độ lệch chuẩn của một mảng. Độ lệch chuẩn chia cho n trừ một, nên cần hai số đọc. |
| `dia-integral` | Diện tích dưới một mảng theo quy tắc hình thang, dưới dạng một số hoặc diện tích lũy kế ở mỗi mẫu. |
| `dia-derivative` | Độ dốc tại mỗi mẫu của một mảng. |
| `dia-filter` | Bộ lọc Butterworth thông thấp, thông cao, thông dải hoặc chặn dải bậc 1 đến 10 với tần số cắt tính bằng hertz. |

### Bộ lọc

Nút filter là bộ lọc Butterworth: phẳng ở dải thông, không gợn sóng, và thấp hơn 3 dB tại tần số cắt. Thiết kế của nó xuất phát từ bộ lọc tương tự và phép biến đổi song tuyến. Tần số cắt được biến dạng trước, nên điểm 3 dB rơi đúng vào tần số bạn nhập. Nó chạy như một chuỗi các đoạn bậc hai, nên bậc cao vẫn chính xác. Bộ lọc thông dải hoặc chắn dải bậc n có 2n cực. Tần số cắt nằm trên không và dưới một nửa tốc độ lấy mẫu. Một thiết kế không dựng được sẽ được liệt kê trong các vấn đề trước khi chạy. Tốc độ lấy mẫu là một thuộc tính, hoặc một đầu vào được ưu tiên hơn nó. Bộ lọc giữ bộ nhớ của nó từ lần gọi này sang lần gọi khác trong một lần chạy. Vì vậy một mảng mà vòng lặp cắt thành từng đoạn sẽ ra như thể đã được lọc nguyên khối. Mỗi lần chạy mới bắt đầu từ trạng thái nghỉ.

Nó không phải bộ lọc pha tuyến tính, nên làm trễ các tần số khác nhau những lượng khác nhau. Nó không có chế độ pha không để lọc tới rồi lui. Hãy chọn bộ lọc khác khi thời gian giữa hai tín hiệu phải khớp nhau. Tích phân và đạo hàm lấy thời gian giữa các mẫu từ đầu vào `dt` tính bằng giây hoặc đầu vào `rate` tính bằng hertz. Thuộc tính Samples per second là nguồn thứ ba.

### Ghi nhật ký vào TDMS

`dia-log-tdms` ghi các số đo mà một bàn thử nghiệm lấy vào tệp TDMS, một định dạng mà các công cụ thu thập và phân tích dữ liệu mở được. Nối một bản ghi vào `row`. Mỗi trường của bản ghi là một kênh trong một nhóm. Một bản ghi có `pressure`, `ok` và `operator` tạo ba kênh. Một số được lưu dưới dạng số thực 64 bit, đúng hoặc sai dưới dạng bool, còn mọi thứ khác là văn bản. Một trường chứa danh sách số sẽ thêm cả danh sách, nên một khối mẫu đi vào được. Cài đặt:

| Cài đặt | Ý nghĩa |
|---|---|
| `path` | Tệp. Tệp đã có sẵn thì được ghi nối thêm, nên hết lần chạy này đến lần chạy khác tạo thành một tệp. |
| `group` | Nhóm mà các kênh được đưa vào. |
| `columns` | Các trường cần ghi, theo thứ tự. Để trống thì ghi mọi trường, theo tên. |
| `properties` | Một đối tượng JSON gồm các thuộc tính cho tệp, chẳng hạn `{"title": "bench 4", "station": 4}`, được ghi khi lần chạy bắt đầu. |
| `sync` | Mặc định bật: mỗi hàng tới được đĩa trước khi nút kết thúc. |

Mỗi hàng là một đoạn, được ghi trọn một lần. Nếu mất điện giữa chừng ở một hàng, tệp cho thấy nó bị cắt ở đâu. Một trình đọc trả về mọi hàng trước đó, và lần chạy kế tiếp sửa phần cuối tệp rồi đi tiếp. Kiểu của một trường được đặt bởi hàng đầu tiên của lần chạy. Một hàng sau đó không khớp, như văn bản trong cột số, đi vào dây lỗi như một đầu vào sai. Tệp giữ nguyên như cũ. Một số bị thiếu được ghi là not-a-number.

Để mở tệp, dùng bất kỳ trình đọc TDMS nào. Thư viện hỗ trợ các thuộc tính kênh như `unit_string` và các thuộc tính dạng sóng `wf_start_time`, `wf_increment` và `wf_samples`. Nút để chúng không được đặt.

Trình đọc chấp nhận:

- các đoạn little endian và big endian
- dữ liệu xen kẽ và liên tục
- siêu dữ liệu bị bỏ khỏi một đoạn khi không đổi, và một danh sách đối tượng mới
- số nguyên 8, 16, 32 và 64 bit, số thực 32 và 64 bit, bool, văn bản và dấu thời gian

Nó từ chối những thứ này theo tên, không đọc dở tệp:

- dữ liệu thô do trình điều khiển thu thập dữ liệu ghi
- dữ liệu đã chia tỷ lệ hoặc nén
- số thực độ chính xác mở rộng
- số dấu phẩy cố định và số phức

Trình ghi ghi dữ liệu liên tục little endian, và cùng các kiểu ấy.

### Dây lỗi

Các nút giao tiếp với bên ngoài có `err` vào và `err` ra. Một lỗi là một bản ghi: một cờ, một mã số, văn bản nguồn và nút mà nó đến từ. Một nút có lỗi đi vào không làm việc gì và chuyển lỗi đi tiếp. Vì vậy một sự cố ở đầu chuỗi bỏ qua mọi thứ phía sau và hiện ra một lần ở cuối. Nối một lỗi vào đầu ra thân `err` của một vòng lặp thì vòng lặp dừng tại đó. Lỗi hiện ở đầu ra lỗi của vòng lặp. Một chỉ báo lỗi trên bảng điều khiển chuyển sang đỏ khi có sự cố và xóa đi khi giá trị kế tiếp đến mà không có lỗi.

### Một đích đến bị gián đoạn

Một `dia-mqtt-out` bền gửi thẳng tới broker khi nó còn đáp. Khi broker im lặng, Flow ghi thông điệp vào kho bền của nó trước khi nút kết thúc. Sau đó một bơm giao hàng đợi, cũ nhất trước, khi liên kết trở lại. Bất cứ gì đưa vào trong lúc những cái khác đang chờ đều nằm sau chúng, nên không gì vượt mặt gì. Việc giao từ hàng đợi là ít nhất một lần. Một thông điệp bị hết thời gian gửi trước khi máy khách nhận ra liên kết đã mất vẫn có thể đến khi máy khách kết nối lại. Vì vậy nó có thể đến hai lần. Hàng đợi nằm trong cùng kho và dưới cùng hạn mức đĩa với một dây bền. Nó được xả sau khi khởi động lại mà không cần lần chạy hay trình duyệt nào. Không có bền, một thông điệp broker bỏ lỡ là một lỗi trên dây lỗi.

### Cơ sở dữ liệu bị gián đoạn

`dia-postgres-out` ghi mỗi bản ghi nhận được thành một hàng, vào bảng bạn nêu tên qua một máy chủ `hotloop-flow-postgres`. Các trường của bản ghi đi vào các cột cùng tên. Một bản ghi có `n` và `sensor` điền vào các cột `n` và `sensor`. Liệt kê các cột, cách nhau bằng dấu phẩy, để chỉ ghi một số cột hoặc cố định thứ tự. Để trống danh sách thì nút dùng các trường của bản ghi. Nút chạy một lần cho mỗi lượt của một vòng lặp, nên một vòng lặp ghi một hàng mỗi lượt. Một bảng hay một cột không phải tên đơn giản là vấn đề khi triển khai. Không có câu lệnh lạc nào đến được một lần chạy. Một số nguyên đi vào cột integer, float hay numeric như nhau. Một bản ghi hay một mảng đi vào nguyên trạng, đúng thứ mà cột json hoặc jsonb nhận.

Nêu tên một **cột thời gian** và mỗi hàng nhận thời điểm nó đến nút. Đó là thời điểm số đọc được tạo ra, không phải lúc nó được ghi. Một hàng đã chờ năm phút trên đĩa vẫn mang phút mà nó được tạo.

Không có **Keep what the database misses**, một hàng mà cơ sở dữ liệu không nhận là một lỗi trên dây lỗi của nút. Với nó, hàng đi thẳng vào trong lúc cơ sở dữ liệu còn đáp. Khi cơ sở dữ liệu im lặng, Flow ghi hàng vào kho bền của nó trước khi nút kết thúc. Đầu ra `sent` của nút cho biết `false`. Các hàng chờ trên đĩa và sống sót qua khởi động lại. Chúng được ghi theo thứ tự khi cơ sở dữ liệu trở lại, và không gì được đưa vào sau vượt mặt chúng. Một đống tồn được ghi nhiều hàng mỗi câu lệnh, tối đa 256. Đống tồn tích lại trong lúc cơ sở dữ liệu vắng mặt được bắt kịp trong vài giây, không phải mỗi hàng một vòng đi về. Bài kiểm thử để 30,000 hàng chờ trên đĩa, bằng năm phút ở mức 100 mỗi giây. Tất cả được ghi theo thứ tự trong vài giây sau khi cơ sở dữ liệu trở lại.

Việc giao từ đĩa là ít nhất một lần. Một hàng có lệnh chèn đã được gửi khi liên kết chết có thể đã được commit với câu trả lời bị mất. Nó được gửi lại, nên có thể được ghi hai lần, nhiều nhất một lô. Để giữ một bản sao, hãy cho bảng một khóa duy nhất và chọn **Skip** cho On conflict. Khi đó cơ sở dữ liệu bỏ bản thứ hai.

Cơ sở dữ liệu từ chối một số hàng vì nội dung của chúng. Ví dụ là một giá trị quá lớn cho cột của nó, hoặc một khóa đã có sẵn khi On conflict để ở Error. Những hàng đó sẽ bị từ chối mọi lần. Flow cho nó đi với một sự kiện kiểm toán, `diagram.row_rejected`, mang theo hàng đó, và ghi các hàng phía sau. Vì vậy một hàng xấu không bao giờ làm dừng nhật ký. Cơ sở dữ liệu ngừng hoạt động, bảng chưa tồn tại và mật khẩu sai thì khác, vì những hàng đó chờ.

### Thiết bị đo

`dia-instr-open` nhận một địa chỉ. Dùng `10.0.0.5:5025` cho thiết bị đo LAN trên socket thô, `serial:///dev/ttyUSB0?baud=19200&data=8&parity=E&stop=1` cho thiết bị nối tiếp, hoặc chỉ `/dev/ttyUSB0` hay `COM3` cho 9600 8N1. Lần chạy đóng phiên khi kết thúc. Nếu liên kết rớt, truy vấn kế tiếp mở lại nó và lần rớt được đếm trên phiên.

`dia-instr-query` ghi một lệnh và ký tự kết thúc, rồi đọc câu trả lời. Chọn văn bản (một dòng, ra từ `reply`), none (một lần ghi thường) hoặc khối. Khối đọc một khối nhị phân `#41024...` và đưa các mẫu ra từ `samples` dưới dạng mảng, như int8, uint8, int16, uint16, int32, float32 hoặc float64, big hay little endian. Một khối `#0` không xác định kết thúc ở cuối dòng đầu tiên. Một câu trả lời không đến kịp là một lỗi hết thời gian trên dây lỗi, nêu địa chỉ.

`dia-scpi-parse` đọc một câu trả lời văn bản thành danh sách số, một số, một định danh hoặc một byte trạng thái. Một định danh (`*IDN?`) trở thành nhà sản xuất, mẫu, số sê-ri và firmware, còn một byte trạng thái (`*STB?` hoặc `*ESR?`) trở thành tên của các bit được đặt.

### Nối tiếp

Một cổng biến mất là một sự cố trên dây lỗi của lần đọc, như khi rút cáp hoặc rút bộ chuyển đổi. Lần đọc kế tiếp thử mở lại, mỗi giây một lần, và đếm lần mất lẫn lần trở lại. Trên Linux, điều khiển luồng của một cổng là none, phần cứng (RTS và CTS) hoặc phần mềm (XON và XOFF). Nó được đặt trên chính thiết bị đầu cuối. Một pseudo-terminal cho thấy cài đặt được gửi tới.

### Thu thập dữ liệu

`dia-daq-read` đọc một tác vụ từ phần cứng NI, như khung CompactDAQ, qua chính gRPC Device Server mở của NI. Flow nói chuyện với máy chủ đó qua mạng, nên phần cứng có thể nằm ở một máy khác. Flow không cần trình điều khiển NI hay thư viện riêng của nhà sản xuất, và vẫn là một tệp nhị phân tĩnh.

**Trên máy có gắn phần cứng**, hãy cài trình điều khiển DAQmx của NI và gRPC Device Server của NI (https://github.com/ni/grpc-device, giấy phép MIT). Máy chủ chỉ lắng nghe trên máy đó (`localhost`, cổng 31763) cho đến khi tệp cấu hình của nó nói khác. Để truy cập nó từ Flow trên máy khác, đặt `address` trong `server_config.json` của nó thành `[::]` hoặc giao diện bạn muốn. Bật TLS bằng cách đặt `server_cert` và `server_key`, thêm `root_cert` cho TLS hai chiều. Đặt các tệp vào thư mục `certs` cạnh cấu hình. README của NI có chi tiết cho phiên bản bạn đang chạy. Hãy đóng cổng mặc định không bảo mật của máy chủ trên mạng nhà máy, vì bất kỳ ai tới được nó đều có thể điều khiển phần cứng.

**Trong nút**, đặt:

* `address` thành `host:port` của máy chủ.
* `tls` thành một trong ba giá trị:
  * `off`, chỉ cho máy chủ trên cùng máy.
  * `on`, trong đó Flow kiểm tra chứng chỉ của máy chủ với `caFile`, hoặc với các tổ chức cấp chứng chỉ của hệ thống nếu để trống.
  * `mutual`, trong đó Flow còn trình `certFile` và `keyFile`, mà máy chủ kiểm tra với `root_cert` của nó.
* `serverName` là tên cần tìm trong chứng chỉ của máy chủ khi nó không phải máy chủ trong `address`.
* `device` và `channels` để gọi tên phần cứng, chẳng hạn `cDAQ1Mod1` và `ai0:3`, hoặc một danh sách như `ai0, ai2`. `kind` là `voltage`, `current` hoặc `thermocouple`, với `min` và `max` cho dải bạn mong đợi và `terminal` cho cách đấu dây. Cặp nhiệt điện nhận `tcType` và `unit` và dùng bù điểm lạnh của chính mô-đun.
* `mode`, `rate` và `samples`. Chế độ hữu hạn lấy một lần thu `samples` mỗi kênh ở `rate` trong mỗi lần gọi, khởi động lại mỗi lần. Chế độ liên tục khởi động tác vụ ở lần gọi đầu. Mỗi lần gọi sau đó đọc `samples` kế tiếp, nên một nút trong thân vòng lặp đọc một luồng theo từng khối. `trigger` khởi động tác vụ trên một cạnh số ở một đầu cực như `/cDAQ1/PFI0`.

`y` là một mảng mẫu cho một kênh, hoặc một mảng các mảng, mỗi kênh một mảng theo thứ tự đã nêu. `dt` là số giây giữa các mẫu, một chia cho tốc độ. Độ dài của một khối tính bằng giây là số mẫu nhân `dt`. Vì vậy 1,000 mẫu ở 1,000 mẫu mỗi giây bao phủ 1.000 s. Đồng hồ của chính thiết bị đóng dấu thời gian cho mẫu, như mọi khi. Flow chỉ chuyển dữ liệu. Một lời từ chối từ máy chủ hay trình điều khiển ra trên `err` với mã và văn bản của chính trình điều khiển. Một máy chủ không đáp trong `callTimeoutSec` là một lần hết thời gian. Tác vụ sống trong suốt lần chạy. Máy chủ dọn nó khi lần chạy kết thúc, nên phần cứng lại được giải phóng.

Đầu vào điện áp tương tự, đầu vào dòng điện tương tự và đầu vào nhiệt độ cặp nhiệt điện hoạt động, hữu hạn hay liên tục, với xung nhịp lấy mẫu và một trigger khởi động số tùy chọn.

Nút đã được chạy với một máy chủ thay thế nói cùng các lệnh gọi và trả lời bằng một sóng sin, và trên phần cứng thật (2026-11-17).

## Bảng điều khiển

`/panel/<diagram id>` trên một runtime mở một trang chứa các điều khiển, chỉ báo và biểu đồ của sơ đồ. Nó đăng nhập giống như trình chỉnh sửa. Nó được làm để dùng bằng ngón cái: không gì trên đó nhỏ hơn một ngón tay. Một biểu đồ giữ 1,024 điểm cuối trừ khi bạn thay đổi, và cho biết nó đã bỏ bao nhiêu điểm. Một đồ thị thay dữ liệu của nó bằng mỗi mảng. Biểu đồ XY vẽ x theo y và cũng giữ lịch sử. Biểu đồ cường độ nhận một lưới, một mảng các hàng số có độ dài bằng nhau, tối đa 512 nhân 512. Nó vẽ mỗi giá trị thành một màu từ nhỏ nhất đến lớn nhất. Mỗi lưới mới thay thế hình ảnh. Một mảng phẳng hay một lưới lệch là lỗi trên dây lỗi của nút.

Nhiều người có thể xem một lần chạy. Đặt một điều khiển từ trình duyệt cần `diagram.run`, được kiểm tra trên máy chủ và được ghi vào nhật ký kiểm toán.

## Điều khiển

Một `dia-control` có **kind** (nó giữ gì) và **look** (bảng vẽ nó ra sao). Máy chủ kiểm tra mọi giá trị theo kind, bất kể look là gì. Vì vậy một script gọi `PUT /diagrams/{id}/controls/{node}` tuân theo cùng quy tắc như một ngón tay. Những gì người vận hành đặt có trên bảng ngay khi sơ đồ được triển khai, trước lần chạy đầu tiên. Nút điều khiển trao cho sơ đồ giá trị đó mỗi lần nó chạy.

| Loại | Kiểu hiển thị | Sơ đồ đọc gì |
|---|---|---|
| `number` | `entry` (gõ vào), `spin` (gõ vào, với nút trừ và nút cộng bước theo `step` và dừng ở giới hạn của dải), `slider`, `knob` | một số, giới hạn trong `min` và `max` khi chúng được đặt |
| `bool` | `switch`, `button` (nhấn thì đặt thành true, và `latch` đặt lại khi sơ đồ đọc), `led` (một đèn LED có thể nhấn) | đúng hoặc sai |
| `string` | một ô văn bản | văn bản |
| `enum` | một danh sách thả xuống của `options` | một trong các tùy chọn |
| `array` | một danh sách mà người vận hành thêm và bớt mục | một danh sách số, công tắc hoặc văn bản, theo `elem`; `min` và `max` giới hạn từng số, và `maxlen` giới hạn độ dài |
| `record` | một đầu vào cho mỗi trường | một đối tượng có đúng các `fields` (`rate:number, on:bool, note:string`), mọi trường luôn có mặt |

Thanh trượt và núm xoay cần một giá trị nhỏ nhất và một giá trị lớn nhất. Một núm xoay thiếu cả hai là một cảnh báo khi triển khai và được vẽ như một ô nhập cho đến khi có đủ (thanh trượt đã làm vậy rồi). Núm là một mặt số quét 270 độ: kéo quanh nó bằng chuột hay ngón tay, bấm vào nó để đặt nó ở đó, hoặc dùng các phím mũi tên (một `step`), Page Up và Page Down (mười bước), Home và End. Nó ghi khi bạn thả ra. Giá trị ban đầu của một mảng là JSON (`[1, 2, 3]`) hoặc một danh sách dấu phẩy đơn giản (`1, 2, 3`), còn giá trị ban đầu của một bản ghi là một đối tượng JSON (`{"rate": 3}`); một trường bị bỏ đi sẽ bắt đầu trống. Một bản ghi không có trường, một tên trường lạ hoặc một giá trị ban đầu không khớp là vấn đề khi triển khai.

Mỗi nút bấm, ô nhập, công tắc và mặt số trên bảng đều rộng ít nhất 44 pixel theo cả hai chiều. Trang không cuộn ngang trên điện thoại 390 pixel.

Một điều khiển được ghi khi nó thay đổi. Sơ đồ đọc nó khi nút điều khiển chạy; không có điều khiển nào tự khởi động một lần chạy hay kích hoạt một nút khi nó thay đổi.

## Đây không phải là gì

Một sơ đồ chạy trong một tiến trình Go trên hệ điều hành đa dụng. Thu gom rác và bộ lập lịch có thể làm trễ một nút vài mili giây, nên một nút không thể hứa một hạn chót. Công việc phải đáp ứng một hạn chót thuộc về một PLC hoặc một runtime được xây cho việc đó. Đồng hồ của chính thiết bị đóng dấu thời gian cho mẫu từ một thiết bị thu thập dữ liệu, còn Flow chỉ chuyển dữ liệu.

## Kiểm thử một sơ đồ

Một tệp kiểm thử luồng có thể chứa một bài kiểm thử sơ đồ bên cạnh các bài kiểm thử thông điệp. Nó đặt các điều khiển của sơ đồ, chạy sơ đồ một lần với công cụ sơ đồ thật và cho biết các chỉ báo của nó chứa gì:

```yaml
tests:
  - name: weighs and flags a heavy load
    diagram:
      name: Scale logger          # the diagram's name or id
      controls: {Limit: 10}       # by label or id, checked like an operator's entry
      expect:
        Weight: 12.5              # a number matches to within a millionth
        Heavy: true
        Reading: {min: 12, max: 13}
```

Một điều khiển mà sơ đồ không có, một giá trị nó từ chối, một chỉ báo không phải là chỉ báo, một cái tên hai thứ cùng dùng và một sơ đồ không chạy được là những lỗi kèm lý do. Một bài kiểm thử sơ đồ từ chối một nút sẽ vươn ra ngoài bài kiểm thử, vì nó không có vật thay thế cho nút đó. Điều đó bao gồm cổng nối tiếp, thiết bị đo, thiết bị thu thập dữ liệu, MQTT ra, một lần ghi HotLoop và một tệp nhật ký.

## Danh sách lỗi trong CI/CD

`hotloop-flow test` và cổng triển khai chạy phép kiểm tra của trình chỉnh sửa trên mọi sơ đồ trong tệp luồng. Một sơ đồ không chạy được được liệt kê là `--- DIAGRAM: <diagram>: <node> input <port>: <reason>` và làm tệp thất bại ngay cả khi mọi bài kiểm thử đều qua. Báo cáo JUnit ghi từng cái như một lỗi kiểu `diagram`. Một cảnh báo, như một cấu trúc case không có mặc định, được liệt kê và tệp vẫn qua.

## Dạng sóng

Dạng sóng là một khối các mẫu cách đều nhau biết nó bắt đầu khi nào và chúng cách nhau bao xa, như một bản ghi trên dây: `{"type": "waveform", "t0": "2026-11-14T12:00:00Z", "dt": 0.001, "y": [...], "attrs": {"unit_string": "V"}}`. `dia-wave` dựng một dạng sóng từ một mảng, lấy bước từ `dt`, nếu không thì `rate`, nếu không thì cài đặt của nó, và thời điểm bắt đầu từ `t0`, nếu không thì lúc nó chạy. `dia-wave-parts` tháo một dạng sóng ra, gồm cả khoảng nó trải dài. Một dạng sóng giữ tối đa `maxSamples` mẫu (mặc định 1,048,576), phần còn lại bị cắt và được đếm trên `dropped`. Các nút phân tích chấp nhận một dạng sóng ở nơi chúng nhận mảng, và dùng bước của nó. `dia-log-tdms` ghi một cột dạng sóng thành một kênh với `wf_start_time`, `wf_increment`, `wf_samples` và các thuộc tính làm thuộc tính kênh.

## Sơ đồ con

`dia-sub` là một sơ đồ được dùng như một nút. Các đầu vào và đầu ra của nó là đầu nối. Mỗi đầu vào là một `dia-body-in` cùng tên trong thân của nó, và mỗi đầu ra là một `dia-body-out`. Một đầu vào là bắt buộc trừ khi tên kết thúc bằng `?` (tùy chọn) hoặc `~` (khuyến nghị: nó chạy không cần và bản triển khai cảnh báo khi nó chưa được nối). Chọn các nút và tạo từ chúng một sơ đồ con (`POST /diagrams/{id}/sub`). Các nút chuyển vào một tab thân mới và một `dia-sub` vào chỗ của chúng. Đầu nối được suy ra từ các dây cắt qua mép vùng chọn: một đầu vào cho mỗi đầu ra nguồn cấp cho vùng chọn, và một đầu ra cho mỗi đầu ra được chọn cấp cho các nút bên ngoài. Các dây bên ngoài được nối lại, nên một lần chạy cho ra những câu trả lời như trước.

## Kiểu bản ghi dùng chung

Một kiểu bản ghi được đặt tên một lần, trong cài đặt của một tab sơ đồ dưới `types`. Mọi `dia-bundle` hay `dia-field` đặt `shape` thành tên của nó đều được kiểm tra theo định nghĩa duy nhất đó:

```json
{"types": {"Reading": {"fields": {"pressure": "number", "ok": "boolean", "state": {"enum": ["idle", "run"]}}}}}
```

Một trường là `number`, `integer`, `boolean`, `string`, `timestamp`, `array`, `waveform`, `record:Name` (một kiểu dùng chung khác) hoặc một enum. Đổi tên một trường trong định nghĩa, và mọi bundle còn dùng tên cũ là một vấn đề ở lần triển khai kế tiếp. Nó xuất hiện trong cùng danh sách lỗi với một đầu vào chưa nối, nêu tên nút và trường. Một bundle giữ mỗi giá trị theo loại của trường khi chạy. Dây lỗi mang giá trị không khớp. `Set.Schema` cho cùng kiểu đó dưới dạng JSON Schema, thứ mà các dây có kiểu kiểm tra.

## Xoay vòng và lưu giữ

`dia-log-text` và `dia-log-tdms` bắt đầu một tệp mới khi tệp đang dùng đạt `rotateMB` megabyte hoặc `rotateHours` giờ. Chúng giữ `keep` tệp đã hoàn tất mới nhất. Tệp đã hoàn tất lấy tên của nhật ký cùng thời điểm đóng đặt trước phần mở rộng (`bench.csv` thành `bench-20261114T120000Z.csv`). Nhật ký tiếp tục trong `bench.csv`, với một dòng tiêu đề mới, hoặc với các thuộc tính tệp được ghi lại cho TDMS. Việc lưu giữ chỉ xóa các tệp khớp mẫu đó. Nhật ký đang dùng và mọi tệp chỉ nằm cạnh nó sẽ ở lại. Tuổi được tính từ lần đầu một lần chạy ghi vào tệp. Nhật ký văn bản mở được trong bảng tính và nhật ký TDMS là định dạng nhị phân cho dữ liệu lớn.

## Chỉnh một cấu trúc trường hợp và chọn một sơ đồ

Các trường hợp của một cấu trúc case là những hàng gồm tên trường hợp và bộ chọn sơ đồ. Bộ chọn thứ hai đặt trường hợp mặc định. Thuộc tính nêu tên sơ đồ mà một vòng lặp hay sơ đồ con chạy cũng là một bộ chọn. Các bộ chọn liệt kê các sơ đồ FlowLab của tệp luồng và lưu id của tab. Một tên viết tay trong tệp luồng cũ hơn được hiển thị như tab đó và lưu thành id của nó. Runtime đọc cả hai như nhau. Các giá trị được lưu là cùng JSON như trước (`cases` là một đối tượng từ tên trường hợp đến sơ đồ). Vì vậy một tệp luồng sửa trong hộp thoại và một tệp sửa tay là cùng một tệp.

## Mở một sơ đồ con ngay tại chỗ

Một nút sơ đồ con có một ô nhỏ ở góc trên bên phải. Bấm nó, hoặc chọn nút rồi bấm **Open in place** trên thanh sơ đồ, và nút được vẽ mở ngay chỗ cũ: một khung có tên sơ đồ con, đầu nối của nó được đặt tên ở hai mép (đầu vào bên trái, đầu ra bên phải, với các cổng `after` và `done` và dây lỗi như mọi nút), và bên trong là các nút và dây của thân nó. Không có gì mở trong cửa sổ thứ hai và tab bạn đang ở không đổi. Các dây dẫn tới nút giờ dẫn tới đầu nối của khung. Một đường đứt nét mờ đi từ mỗi tên đầu nối tới nút body in hoặc body out cùng tên. Ô trên thanh tiêu đề của khung (hoặc **Close in place**) đóng nó lại.

Những gì được vẽ bên trong khung là các nút riêng của thân, không phải bản sao. Chọn một nút, kéo nó, bấm đúp để xem thuộc tính, đổi giá trị hoặc xóa nó. Điều đó sửa thân như một bước có thể hoàn tác. Một lần triển khai lưu nó. Di chuyển khung bằng thanh tiêu đề sẽ di chuyển nút sơ đồ con, và thân đi theo. Một dây nối hai nút của một sơ đồ. Một dây từ nút bên ngoài tới nút bên trong bị từ chối bằng lời. Hãy nối vào đầu nối trên khung. Thu phóng, kéo, vừa khít và chọn khung hoạt động như ở mọi nơi khác.

Sơ đồ con nào đang mở là cách bạn nhìn sơ đồ. Nó không nằm trong tệp luồng và không phải một bước hoàn tác. Tải lại sẽ đóng tất cả, nên mở một cái không bao giờ thay đổi những gì một lần triển khai gửi đi. Một sơ đồ con bên trong một cái đang mở có ô riêng và cũng mở được, sâu ba tầng. Một thân đã mở ở đâu đó sẽ không mở lần thứ hai, và một sơ đồ con có thân dẫn ngược về một sơ đồ đã mở được vẽ ở trạng thái đóng, nên một sơ đồ chứa chính nó không thể làm trình chỉnh sửa lặp vô hạn. Một thân không được gọi tên bởi gì, hoặc bởi một tên mà hai sơ đồ dùng chung, không có ô, vì runtime không tìm thấy nó. Vòng lặp và cấu trúc case cũng sở hữu các thân và chưa mở tại chỗ được.

## Tạo một sơ đồ con trong trình soạn thảo

Khi đã chọn các nút trên một sơ đồ, **Vùng chọn thành sơ đồ con** trên thanh hỏi một cái tên, gọi `POST /diagrams/{id}/sub` với tệp luồng mà trình soạn thảo đang giữ và nạp câu trả lời như một lần chỉnh sửa có thể hoàn tác: các nút chuyển sang một tab riêng và một nút sơ đồ con thế chỗ chúng, với các đầu vào và đầu ra được suy ra từ các dây cắt qua vùng chọn. Không có gì được lưu cho tới khi triển khai.

## Phát lại một lần chạy

Highlight execution làm chậm một lần chạy khi nó đang chạy. **Replay last run**, ở cuối canvas, phát lại một lần chạy đã xong từ những gì nó đã ghi, để bạn theo dõi sau đó. Nó làm sáng các dây và đánh dấu các nút như lần chạy trực tiếp đã làm, mỗi lần một sự kiện, ở tốc độ bạn chọn (Slow, Normal, Fast hoặc Very fast), và khi kết thúc canvas hiện những gì lần chạy để lại. **Stop replay** kết thúc sớm. Nó không đổi gì trong runtime và không khởi động gì. Nút tắt trong khi một lần chạy đang diễn ra, và phần phát lại kết thúc khi bạn chuyển sang tab khác.

Mỗi lần chạy ghi lại lúc bắt đầu và kết thúc của các nút và mọi giá trị đi qua một dây, tối đa 20,000 sự kiện. Một lần chạy dài hơn giữ 20,000 sự kiện đầu, nói rõ điều đó khi phát lại, và phần phát lại cho thấy phần đầu đó, vì một phần phát lại bắt đầu ở giữa sẽ không có gì để xuất phát. Giá trị được giữ như các bản xem trước ngắn mà dây hiển thị. Một mảng hàng nghìn mẫu là độ dài của nó và vài giá trị đầu. Bản ghi là của lần chạy cuối, và lần chạy mới thay thế nó; nó không được lưu qua khởi động lại. `GET /diagrams/{id}/trace` là cùng bản ghi đó cho một script.

## Bố cục gọn gàng

**Tidy layout** trên thanh tab sắp xếp các nút đang xem để dữ liệu đọc từ trái sang phải. Không dây nào chạy xuyên qua một nút. Cột của một nút là chuỗi dây dài nhất dẫn tới nó. Một dây nhảy qua các cột được cấp một làn đi qua chúng, các nút trong một cột được sắp xếp để gỡ các điểm giao, rồi mỗi dây dài được kiểm tra dọc theo đường cong nó thật sự được vẽ so với các nút trong các cột nó cắt qua, và một nút chắn đường sẽ được dời đi. Khối giữ góc trên bên trái của nó, và toàn bộ là một lần sửa có thể hoàn tác. Một vòng lặp trong cách nối dây để dây khép kín ngoài phần xếp hạng. Nó chạy ngược thay vì khiến bố cục lặp vòng.

## Tên dây

Một dây của sơ đồ được đặt tên ở giữa, theo đầu ra nó xuất phát (`sum`, `result`, `iterations`). Kiểu của nó nằm cạnh tên khi một trong hai đầu khai báo một kiểu. Di chuột qua dây vẫn hiện giá trị cuối cùng nó mang.

## Thu phóng

Canvas thu phóng từ 5 phần trăm đến 400 phần trăm quanh con trỏ. Nó đọc mức thu phóng của mình là `data-zoom` trên canvas.

## Đặt một đối tượng của bảng điều khiển theo tên

`dia-panel-set` đổi một thuộc tính của một điều khiển hay chỉ báo trong khi sơ đồ chạy, theo nhãn của đối tượng (hoặc id của nó). `visible` và `enabled` nhận true hoặc false, `color` nhận red, amber, green, blue, gray hoặc default, `label` nhận văn bản, còn `min` và `max` nhận một số cho một điều khiển số. Một điều khiển bị vô hiệu từ chối những gì người vận hành đặt, và một đối tượng bị ẩn thì không được vẽ. Bảng người vận hành đang mở sẽ đi theo. Một tên không khớp với đối tượng nào, hoặc khớp nhiều hơn một, là vấn đề khi triển khai nếu được gõ trên nút. Nó là lỗi trên dây khi được nối vào. Một lần chạy bắt đầu từ bảng như khi nó được thiết kế.

## Biểu tượng

Mỗi kiểu nút của FlowLab được vẽ bằng một biểu tượng riêng của chúng tôi ở giữa thân của nó, cạnh nhãn văn bản. Dấu cộng là toán học, sigma là thống kê, sóng sin là dạng sóng, và phích cắm là cổng nối tiếp. Chúng là những nét đơn giản được vẽ trong `web/src/lib/symbols.ts`. Một bài kiểm thử thất bại khi một kiểu nút sơ đồ gọi tên một biểu tượng chưa được vẽ.

## Ghi vào thiết bị: Safe writes

Một sơ đồ ra lệnh cho thiết bị theo một cách: `dia-hotloop-write`. Nó gửi giá trị của mình tới một tag trong HotLoop (`device/tag`, đặt trên nút hoặc nối vào) qua Safe writes của HotLoop. Safe writes kiểm tra, theo thứ tự riêng của nó, rằng các lần ghi đang bật, tag đã được vũ trang và giá trị nằm trong phạm vi. Flow không bao giờ tự ghi vào máy. HotLoop ghi lại mọi lần thử, bị từ chối hay không, với lý do `flow:<diagram>/<node id>`, nên vết kiểm toán của nó nêu tên sơ đồ và nút. Một lời từ chối là một lỗi trên dây lỗi của nút với lý do của chính cổng (mã 5006). Một HotLoop không với tới được cũng vậy. Trong cả hai trường hợp việc ghi không xảy ra, và nút từ chối triển khai nếu chưa chọn HotLoop. Các nút nối tiếp thô và nút thiết bị đo nói chuyện với thiết bị đo trên bàn (đồng hồ, nguồn, tải). Những thiết bị đó không có tag trong HotLoop, nên chúng có công tắc riêng (bên dưới).

## Công tắc ghi của thiết bị đo

Đọc một thiết bị đo không đổi gì và luôn mở. Ghi vào một thiết bị thì có thể: đầu ra của một nguồn, cao áp của một hipot, dòng điện của một tải. Vì vậy mọi thiết bị đo bắt đầu với các lần ghi **tắt**. Một lần ghi từ sơ đồ bị từ chối cho đến khi ai đó có quyền `instrument.write` bật việc ghi của thiết bị đó. Họ làm từng thiết bị một.

- **Cái gì được tính là ghi.** `dia-serial-write` luôn là ghi. `dia-instr-query` là đọc khi lệnh của nó là một truy vấn, nghĩa là mọi câu lệnh SCPI trong đó kết thúc bằng `?`, như `*IDN?` hoặc `MEAS:VOLT?;MEAS:CURR?`. Ngược lại nó là ghi, như `OUTP ON`, `VOLT 5`, `*RST` hoặc `VOLT 5;MEAS:VOLT?`. Một lệnh được nối vào được tính là ghi.
- **Thiết bị nào.** Thiết bị là địa chỉ của nó, `tcp://host:port` hoặc `serial:///dev/ttyUSB0`, bỏ các cài đặt nối tiếp. Vì vậy một thiết bị được mở theo hai cách là một công tắc.
- **Một lời từ chối** là một lỗi trên dây lỗi của nút (mã 5007) nói rằng việc ghi vào thiết bị đó đang tắt. Thiết bị không bao giờ nghe thấy lệnh.
- **Bật nó.** `PUT /instruments/writes` với `{"instrument": "tcp://10.0.0.5:5025", "allowed": true, "note": "bench 2"}`, cần `instrument.write` (quản trị viên có quyền này). Nó được giữ trong `instrument-writes.json` ở thư mục dữ liệu, nên khởi động lại không đổi gì. `GET /instruments` liệt kê mọi thiết bị có công tắc hoặc có một sơ đồ đã triển khai sẽ ghi vào nó. Nó cho biết ai đã đặt công tắc và những sơ đồ, nút nào liên quan.
- **Kiểm toán.** Mỗi thay đổi công tắc là `instrument.switch`. Mỗi lần ghi của một sơ đồ là `instrument.write`, hoặc `instrument.refused` khi bị từ chối. Mỗi cái mang sơ đồ, nút, thiết bị đo và lệnh.
- **Triển khai báo cho biết.** Một nút sẽ ghi vào một thiết bị đo là một ghi chú trên sơ đồ. Nó hiện trong **notes** của thanh và trong danh sách `hotloop-flow test` in ra. Ghi chú nêu tên thiết bị và nói việc ghi của nó đang tắt cho đến khi ai đó bật. Các tệp luồng chỉ đọc không đổi.

## Đưa một VI LabVIEW vào

Nhập một `.vi` trong hộp thoại Import của trình chỉnh sửa (hoặc `import_vi` qua MCP, hoặc `POST /flows/import-vi`). FlowLab đọc những gì nó đọc được và liệt kê, trước khi thêm bất cứ gì, những gì nó không mang sang. Hãy đọc docs/labview-import.md: nó nói chính xác cái gì sang và cái gì không. Tóm tắt: tên, mô tả, phiên bản của VI, tên các phần tử trên mặt trước và các VI được gọi sang dưới dạng ghi chú trên một luồng riêng. Các dây và nguyên hàm của sơ đồ khối thì không, nên sơ đồ là việc của bạn vẽ, với những cái tên đó bên cạnh.

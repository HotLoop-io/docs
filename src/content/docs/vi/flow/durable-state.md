---
title: "Trạng thái bền vững, có số đo"
description: "Ngữ cảnh còn lại sau khi khởi động lại và các đường nối bền vững chỉ ghi xuống đĩa khi đích ngừng phản hồi, kèm số đo của cả hai."
---

Historian ngừng một giờ không được làm bạn mất một giờ số đọc, miễn là thời gian mất kết nối nằm trong hạn ngạch đĩa (mặc định 256 MiB: khoảng một giờ ở 100 số đọc mỗi giây với số đọc 120 byte, đo trên 2.13.1). Một bộ đếm trong flow không được quay về không chỉ vì pod đã chuyển sang nơi khác. Cả hai đều nằm trong một tệp SQLite trên volume. Trang này giải thích nó chứa gì, đảm bảo gì, không đảm bảo gì và tốn bao nhiêu của một thẻ flash.

Một tệp duy nhất, `state.db`, trong thư mục dữ liệu. Ngữ cảnh lưu bền và các hàng đợi phía sau dây bền dùng chung tệp này, vì hai nơi lưu trữ sẽ là hai thứ phải định cỡ, sao lưu và giữ đồng bộ.

## Ngữ cảnh còn lại sau khi khởi động lại

Ngữ cảnh flow, toàn cục và node được nạp từ tệp vào lần đầu một phạm vi được dùng, rồi nằm trong bộ nhớ. Việc đọc không bao giờ chạm đến đĩa, còn `CompareAndSwap`, `Increment` và `Update` vẫn là đoạn mã cũ, nguyên tử dưới cùng một khóa. Sau khi khởi động lại, bạn có lại bộ đếm và nó chạy tiếp từ đó. `CompareAndSwap` với một giá trị vừa đọc lại từ đĩa vẫn hoạt động, kể cả số nguyên mà node function đã lưu.

Điều bạn đánh đổi: việc ghi chậm hơn một nhịp. Giá trị đã đổi chờ `store.context.flushInterval` (30 giây), rồi mọi thứ thay đổi trong khoảng đó được ghi vào tệp trong một giao dịch. Mười nghìn lần tăng của một bộ đếm trong một khoảng chỉ là một hàng được ghi. Giá trị đặt về đúng giá trị cũ thì không có lần ghi nào. Nhờ vậy thẻ SD được bảo vệ khi một flow lưu cùng một nhiệt độ mỗi giây. Dừng bình thường sẽ ghi hết mọi thứ trước. `kill -9` hoặc mất điện làm mất tối đa một khoảng đó. Đặt về `0s` thì mọi thay đổi được ghi trước khi lời gọi trả về, và thẻ chịu chi phí đó.

Chỉ những gì qua được JSON mới qua được một lần khởi động lại: số, chuỗi, boolean, thời điểm, bộ đệm byte, danh sách và đối tượng. Đặt một hàm hoặc một socket vào ngữ cảnh thì `set` báo lỗi và nêu tên khóa, và không bao giờ lưu một nửa. Ngữ cảnh của node mất khi node bị xóa, ngữ cảnh của flow mất khi tab bị xóa. Cả hai mất lúc triển khai, trong cùng một lượt dọn mà Node-RED vẫn làm.

## Đường nối bền vững

Đánh dấu một dây là bền ở node mà dây đi ra. Khóa là `ew_durable`, danh sách id của các node mà dây đó đi tới. Tệp flow vẫn được nạp và lưu từng byte một, vì các công cụ khác bỏ qua khóa này:

```json
{
  "id": "count", "type": "function", "z": "line3", "x": 290, "y": 100,
  "ew_durable": ["influx"],
  "wires": [["influx", "reply"]]
}
```

Mọi đường nối từ `count` đến `influx` giờ đều bền vững. Đường nối đến `reply` vẫn là đường nối thông thường.

Một đường nối bền vững làm gì:

- **Không ghi gì khi đích còn theo kịp.** Thông điệp đi từ bộ nhớ thẳng vào hộp đến của đích, như một dây thông thường, và cơ sở dữ liệu trạng thái không bị chạm tới. Một thiết kế ghi tất cả trước từng đo được hàng trăm gigabyte mỗi ngày trên thẻ flash, chỉ để phòng một sự cố xảy ra vài giờ mỗi năm, nên đó là quy tắc.
- **Tràn xuống đĩa khi đích không theo kịp.** Dây bắt đầu tràn ngay khi bộ xử lý của đích trả về lỗi, hộp đến đầy hoặc đích không chạy. Từ lúc đó, mỗi thông điệp được ghi chắc chắn vào tệp trước khi `Send` của node gửi trả về. Khi bên gửi đã đi tiếp, `kill -9` không thể lấy mất thông điệp. Các thông điệp đang trên đường tới đích được chuyển sang đĩa, theo thứ tự, phía sau thông điệp đã lỗi. Trong ví dụ ở trên, `reply` đứng thứ hai trong cách nối dây. Khi dây đang tràn, HTTP 200 nghĩa là số đọc đã nằm trên đĩa.
- **Xả theo thứ tự, theo lô ở nơi đích nhận được.** Một bơm chuyển các thông điệp cũ nhất trên đĩa cho đích và chờ đến khi đích nhận. Không thông điệp nào bị vượt mặt. Một đích ghi vào cơ sở dữ liệu có thể nhận một lượt tới 256 thông điệp như một lần ghi, và `influxdb out` làm được điều đó. Khi historian trả lời một lần ghi trong 8 ms, phần tồn đọng được xả khoảng 110 số đọc mỗi giây khi gửi từng cái một, và một nhà máy gửi 100 mỗi giây gần như không rút ngắn được. Với vài trăm số đọc mỗi lần ghi, nó xả nhanh bằng tốc độ mà các lần ghi cho phép. Mọi đích khác vẫn nhận từng thông điệp một. Nếu một lô không được nhận, các thông điệp trước thông điệp lỗi đầu tiên được đánh dấu là xong. Thông điệp đó được thử lại riêng bằng cơ chế thử lại bên dưới, còn phần còn lại được gửi lại thành một lô. Khi hàng đợi trống, dây quay về bộ nhớ và ngừng ghi.
- **Thử lại những gì đích làm lỗi.** Cùng một thông điệp được gửi lại sau 250 ms, rồi 500 ms, nhân đôi đến 5 giây, cho đến khi thành công. Các node Catch của flow biết về lần lỗi đầu tiên chứ không biết từng lần thử lại. Đích đang dừng, bị một lần triển khai thay thế hoặc không khởi động được sẽ được chờ, không bị bỏ qua.
- **Còn lại sau khi khởi động lại.** Bất cứ thứ gì còn trên đĩa khi tiến trình quay lại sẽ được giao trước.
- **Tuân theo hạn ngạch đĩa.** `store.durable.maxBytes` (256 MiB) bao trùm mọi dây bền cộng lại, tính phần thân của mỗi thông điệp cộng 64 byte. Khi đầy, node mà dây đi tới quyết định theo chính sách tràn mà nó đã có. `block` chờ tối đa `blockTimeout` để có chỗ rồi báo lỗi, còn `drop-newest` từ chối thông điệp vừa đến. `drop-oldest` loại thông điệp cũ nhất không đang được giao, và `error` đẩy lỗi tới một node Catch. Mỗi trường hợp đều được đếm và công bố như một sự kiện bỏ. Có một ngoại lệ. Một thông điệp đã được nhận vào bộ nhớ mà dây sau đó phải chuyển xuống đĩa sẽ vào vượt hạn ngạch, vì từ chối nó nghĩa là bỏ một thông điệp cũ hơn và giữ lại những thông điệp mới hơn. Mức vượt tối đa bằng lượng mà đích đang giữ, tức hộp đến của nó cộng một thông điệp goroutine đã lấy mà chưa bắt đầu. Vì vậy hạn ngạch có thể hiện vài thông điệp vượt trong chốc lát. Tệp lớn hơn hạn ngạch một chút, do chi phí trang của SQLite và nhật ký ghi trước. Một bài kiểm tra làm đầy nó, xả nó và làm đầy lại sáu lần để chứng minh nó không tiếp tục phình ra.
- **Cho thấy độ sâu của mình.** `hotloop_flow_durable_wire_depth{wire="..."}` là số thông điệp đang chờ, kèm `_bytes`, `_delivered_total`, `_retries_total` và `_dropped_total` bên cạnh, còn `hotloop_flow_durable_bytes` so với `hotloop_flow_durable_max_bytes` là hạn ngạch.
- **Không khởi động lại nút.** Đánh dấu một đường nối là bền vững trên luồng đang chạy là một thay đổi sơ đồ nối, như di chuyển một đường nối.

Một đường nối thôi bền vững, hoặc bị xóa, sẽ bị dọn hàng đợi, đếm là đã loại bỏ và được thông báo. Các thông điệp đó không còn nơi nào để đi, và giữ chúng sẽ làm đầy hạn mức bằng một hàng đợi mà không ai nhìn thấy.

### Điều nó hứa và điều nó không hứa

**Khi dây còn khỏe, có một khoảng có thể mất dữ liệu.** Thứ nằm trong bộ nhớ là hộp đến của đích và lời gọi mà nó đang thực hiện, và `kill -9` hoặc mất điện sẽ cuốn đi. Đó là cái giá của việc không ghi gì cả. Với hộp đến 1024 và một đích nhanh, đó là các thông điệp của khoảng một lượt thăm dò. Một khi dây đang tràn, tức là lúc đích ngừng chạy và dữ liệu có nguy cơ, thì không còn khoảng mất dữ liệu nào. Bài kiểm tra kill -9 bên dưới được làm giữa lúc mất kết nối vì lý do đó, với hàng đợi nằm trên đĩa. Các bài kiểm tra không tắt runtime khi dây còn khỏe rồi đi đếm, vì câu trả lời là "mất vài thông điệp" và đó là thiết kế.

**Việc giao là ít nhất một lần.** Đích đã nhận một thông điệp khi bộ xử lý của nó trả về không có lỗi. Sau đó dây đánh dấu thông điệp là xong trên đĩa. `kill -9` xảy ra giữa hai bước đó nghĩa là thông điệp được gửi lại sau khi khởi động lại. Bao nhiêu thông điệp thì tùy `store.durable.ackFlush`. Các dấu được ghi cùng nhau, nên với giá trị mặc định `100ms` đó là các thông điệp hoàn tất trong 100 ms gần nhất. Với `0s`, mỗi dấu được ghi trước khi gửi thông điệp kế tiếp, nên tối đa là một thông điệp đang bay, hoặc một lô đang bay, đến 256 thông điệp, với đích nhận theo lô.

Nghe như một lỗ hổng, nên đây là điều lấp nó cho đích mà tính năng này được xây dựng. Thông điệp đi qua một dây bền được đóng dấu `msg._queuedAt` với thời điểm nó vào dây. `influxdb out` không cấu hình dấu thời gian sẽ ghi điểm dữ liệu vào thời điểm đó. Bản lặp lại là cùng một chuỗi ở cùng thời điểm. InfluxDB coi đó là ghi đè, nên số hàng không đổi. Nó cũng giải quyết vấn đề còn lại của lưu rồi chuyển tiếp. Nếu không có, mọi số đọc bị giữ trong lúc mất kết nối sẽ được đóng dấu khi InfluxDB trở lại, và một giờ lịch sử dồn vào một phút. Một đích đóng dấu khi dữ liệu đến, như `now()` trong lệnh insert của Postgres, sẽ lưu bản lặp lại hai lần. Nó còn đặt giờ được phát lại vào sai chỗ. Hãy dùng `msg._queuedAt`.

**"Đã nhận" chỉ mạnh bằng node.** `influxdb out` thực hiện việc ghi bên trong bộ xử lý, nên đã nhận nghĩa là đã ghi. Một node giao việc cho goroutine khác rồi trả về thì đã hứa ít hơn. Dây không thể bền hơn thứ mà nó nối tới.

**Một số thuộc tính không đi cùng chuyến.** Một handle đang sống không thể vượt qua lần khởi động lại và không thể được phản hồi sau đó. Vì vậy `msg.req` và `msg.res` (của node HTTP In) và mọi thứ khác không tuần tự hóa được đều bị bỏ khỏi thông điệp trên dây bền. Lần đầu điều đó xảy ra trên một dây, nó được ghi log kèm tên thuộc tính. Payload luôn được giữ. Nếu không lưu được, thông điệp bị từ chối với lỗi nêu đường dẫn.

**Một thông điệp hỏng có thể giữ chặt một dây.** Đích cứ lỗi với cùng một thông điệp sẽ nhận nó mãi, với quãng nghỉ 5 giây giữa các lần thử, và các thông điệp phía sau phải chờ. Bộ đếm thử lại và độ sâu là cách bạn nhìn thấy điều đó. Với historian đang ngừng thì đó là quyết định đúng, nhưng với một thông điệp sai định dạng thì mặc định đó là sai, nên có thể đặt giới hạn cho dây. Đặt `"ew_durable_attempts": {"influx": 20}` trên node mà dây đi ra, hoặc dùng hộp thoại dây trong trình soạn thảo. Sau khi đích từ chối một thông điệp từ hàng đợi đủ số lần đó, thông điệp đi vào flow như một lỗi từ node đã từ chối nó, kèm thông điệp. Một node Catch có thể cất nó đi và dây tiếp tục chạy. Không có khóa thì mọi thứ giữ nguyên. Vẫn chưa có hàng đợi thư chết: node Catch là nơi bạn dựng nó, và `hotloop_flow_durable_wire_given_up_total` đếm những gì đã đi vào đó.

## Cài đặt

```yaml
store:
  path: ""              # empty is state.db in data.dir
  synchronous: normal   # normal | full
  context:
    persist: true
    flushInterval: 30s  # 0s writes every change at once
  durable:
    maxBytes: 268435456
    ackFlush: 100ms     # 0s marks each message before the next is sent
```

Môi trường: `HOTLOOP_FLOW_STORE_PATH`, `HOTLOOP_FLOW_STORE_SYNCHRONOUS`, `HOTLOOP_FLOW_CONTEXT_PERSIST`, `HOTLOOP_FLOW_CONTEXT_FLUSH_INTERVAL`, `HOTLOOP_FLOW_DURABLE_MAX_BYTES`, `HOTLOOP_FLOW_DURABLE_ACK_FLUSH`. Chart có cùng các tên đó dưới `store:` trong `values.yaml`.

`synchronous: normal` chạy tệp ở chế độ ghi trước mà không fsync ở mỗi commit. Một commit sống sót khi tiến trình bị kill, đó là bài kiểm tra `kill -9` bên dưới. Nó không sống sót khi mất điện trên mọi hệ thống tệp. `full` thì có, và `full` là thứ làm mòn thẻ.

## Bằng chứng

Đo với một InfluxDB 2.9.1 thật trong Podman. Không có gì được giả lập.

Một bên sản xuất gửi một số đọc có đánh số tới flow trong flow.json hai mươi lần mỗi giây. Flow đếm nó trong ngữ cảnh flow và gửi xuống một dây bền tới `influxdb out`. Số đọc không mang dấu thời gian, nên một thông điệp được giao hai lần sẽ thành hai hàng. Một khâu chuyển tiếp nhỏ giữa flow và InfluxDB ghi lại mọi lần ghi mà InfluxDB đã chấp nhận. InfluxDB coi một điểm ghi hai lần vào cùng một thời điểm là một điểm, nên chỉ nhìn các hàng thì không thể thấy được bản lặp lại.

| Giờ | Điều đã xảy ra |
|---|---|
| 00:13:53 | Luồng bắt đầu, 20 số đọc mỗi giây. |
| 00:14:53 | `podman kill` trên InfluxDB. Nó chết mười phút. Đường nối tràn xuống đĩa. |
| 00:19:54 | Năm phút sau, độ sâu hàng đợi 5,989 trên đĩa. `kill -9` trên runtime. |
| 00:19:59 | Runtime khởi động lại, InfluxDB vẫn ngừng. Nó tìm thấy 5,992 thông điệp trên đĩa và tiếp tục nhận thông điệp mới. |
| 00:24:59 | InfluxDB khởi động. Độ sâu hàng đợi 11,989. |
| 00:25:25 | Đang xả, độ sâu hàng đợi 5,987. `kill -9` trên runtime lần nữa, giữa hàng đợi. |
| 00:25:30 | Runtime khởi động lại với 5,948 trên đĩa. |
| 00:25:53 | Phần tồn đọng đã xả xong. Thêm chín mươi giây đầu vào đều, rồi đếm. |

```
deliveries      15987 writes InfluxDB answered 204 to
delivered twice 5 [7829, 7830, 7831, 7832, 7833]
sent            16185
accepted (200)  15982
failed          203
rows stored     15982
distinct seqs   15982
missing         0 []
doubled         0 []
unacked stored  0 []
```

Mọi số đọc mà flow đã trả lời 200 đều có trong InfluxDB, đúng một lần. **Không thiếu cái nào, không trùng cái nào.** 203 yêu cầu thất bại là những yêu cầu đến lúc runtime đang chết, tức là bên sản xuất bị báo không. Không yêu cầu nào trong số đó được lưu.

Năm thông điệp đã được giao cho InfluxDB hai lần. Đó là những thông điệp mà lần dừng thứ hai bắt gặp giữa lúc InfluxDB nhận chúng và lúc dấu "xong" tới đĩa, trong khoảng `ackFlush`. Mỗi thông điệp mang cùng một `_queuedAt`, nên lần ghi thứ hai ghi đè lần đầu và số hàng không đổi. Đó là dáng vẻ của [ít nhất một lần](#điều-nó-hứa-và-điều-nó-không-hứa) khi nó hoạt động đúng. Cũng chính điều đó sẽ bị lưu hai lần ở một đích đóng dấu khi dữ liệu đến.

Điều này không bao quát: một `kill -9` khi đường nối còn khỏe. Các số đọc trong bộ nhớ vào lúc đó mất đi, theo thiết kế, và chúng tôi không đếm chúng.

## Nó ghi gì xuống đĩa

`write_bytes` từ `/proc/<pid>/io` là lượng mà kernel được yêu cầu gửi xuống bộ lưu trữ cho tiến trình, đã trừ các lần ghi bị hủy. Đó là con số mà thẻ flash quan tâm. Mỗi hàng là 300 giây của một kịch bản, sau 30 giây ổn định, từ disk-writes.sh. Flow là flow chứng minh có InfluxDB phía sau, nên tải là thật.

```bash
BIN=./hotloop-flow SECS=300 bash docs/durable/disk-writes.sh
```

| Kịch bản | Tốc độ | Xả ngữ cảnh | Ghi mỗi giờ | Mỗi ngày |
|---|---|---|---|---|
| Nhàn rỗi, một đường nối bền vững trong luồng | không | 5 s | 0 byte | 0 |
| Đường nối bền vững khỏe, tải đều | 20 msg/s | 30 s | 1.7 MiB | 0.04 GB |
| Đường nối bền vững khỏe, tải đều | 50 msg/s | 30 s | 1.2 MiB | 0.03 GB |
| Như trên, ngữ cảnh xả mỗi 5 s | 20 msg/s | 5 s | 5.1 MiB | 0.12 GB |
| Như trên, ngữ cảnh xả mỗi 5 s | 50 msg/s | 5 s | 4.2 MiB | 0.10 GB |
| Chỉ ngữ cảnh, đường nối thông thường | 20 msg/s | 30 s | 1.2 MiB | 0.03 GB |
| Đường nối đang tràn, InfluxDB ngừng | 20 msg/s | 5 s | 728 MiB | 17 GB |
| Đường nối đang tràn, `synchronous: full` | 20 msg/s | 5 s | 1,011 MiB | 24 GB |

Hãy đọc nó theo ba phần.

**Nhàn rỗi không ghi gì.** Không byte nào trong năm phút.

**Dây khỏe thì tự nó không ghi gì.** Các hàng khỏe là ngữ cảnh lưu bền, một bộ đếm tăng theo mỗi thông điệp, và không gì khác. Hàng chỉ có ngữ cảnh với dây thường nằm trong mức nhiễu so với chúng. Chu kỳ xả ngữ cảnh mặc định là năm giây cho đến bảng này. Ở hai mươi thông điệp mỗi giây, đó là 5,1 MiB mỗi giờ, 0,12 GB mỗi ngày, và ba mươi giây đưa nó xuống 1,7 MiB, vì vậy giá trị mặc định là ba mươi. Khi đó kill -9 mất tối đa ba mươi giây ngữ cảnh.

**Dây đang tràn thì tốn kém, nhưng chỉ khi nó đang tràn.** Mỗi thông điệp là một commit riêng, khoảng 10 KB ghi cho mỗi cái, vì bên gửi chờ đĩa. Mười phút mất kết nối ở hai mươi thông điệp mỗi giây là khoảng 120 MiB, một ngày mất kết nối là khoảng 17 GB. Đó là giá của "có trên đĩa trước khi bên gửi đi tiếp", và chỉ phải trả khi historian đang ngừng. Group commit chia sẻ một giao dịch giữa các bên gửi đồng thời, nhưng một bên gửi thì chỉ có một commit.

Thêm một con số nữa, vì nó làm tôi bất ngờ. Ở 100 thông điệp mỗi giây, bộ thử này không giữ được dây khỏe. Đích không theo kịp, dây tràn và cứ tràn suốt lần chạy, 3.548 MiB mỗi giờ. Chúng tôi không truy xem khâu chuyển tiếp hay InfluxDB là chỗ chậm. Đó là thiết kế đang hoạt động đúng như đã viết. "Bị ùn" được tính là không theo kịp, nên đích chậm hơn đầu vào sẽ đẩy một dây bền xuống đĩa. Ở 50 thông điệp mỗi giây nó vẫn khỏe.

Thiết kế trước đây ghi mọi thông điệp xuống đĩa trước. Trên lược đồ đầu tiên (trang 4 KiB, một bảng và một chỉ mục), nó đo được 632 MiB mỗi giờ ở 20 thông điệp mỗi giây, kể cả khi InfluxDB khỏe. Nó đo được 1.163 MiB khi mỗi dấu "xong" được ghi ngay. Đó là nguồn gốc của "chỉ ghi đĩa trong lúc mất kết nối".

### Trên máy thật

Các con số này được đo trên một máy x86 dưới WSL2, và kho bền từ đó đã chạy trên bare metal (2026-11-17). Số byte ghi là thuộc tính của mã và kích thước trang, nên các con số trên vẫn đúng. Cách một thẻ phản ứng với chúng (khuếch đại ghi, hao mòn) là một vấn đề khác. Bộ nhớ, thời gian khởi động và số thông điệp mỗi giây duy trì cũng vậy, và các con số đó vẫn được ghi nhãn nơi chúng được đo.

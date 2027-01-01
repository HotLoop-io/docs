---
title: "Kiểm thử cạnh các luồng"
description: "Viết tệp kiểm thử cạnh luồng, chạy trên đồng hồ giả lập, buộc việc triển khai vào kết quả đó, và không có gì thoát ra khỏi bài kiểm thử."
---

"Thay đổi của tôi có làm hỏng dây chuyền không?" được trả lời trước khi triển khai, bởi người thực hiện thay đổi, chứ không phải lúc 3 giờ sáng bởi người trực. Vì vậy một luồng có thể có bài kiểm thử. Đó là YAML nằm cạnh tệp luồng và đi qua cùng một lượt rà soát:

```yaml
# line3.test.yaml
flows: line3.json            # relative to this file; flows.json if you leave it out
tests:
  - name: a high reading raises the alarm and nothing else
    inject:
      - node: reading                  # by name or by id
        msg: {topic: line3/temp, payload: 92.5}
    expect:
      - node: over limit?              # the Switch
        port: 1
        msg: {payload: 92.5}
        within: 500ms
      - node: over limit?
        port: 2
        nothing: true
      - node: alarm out                # a Debug: checked on what it received
        msg: {payload: HIGH}

  - name: a negative reading is caught, not alarmed on
    inject:
      - node: reading
        msg: {payload: -4}
    expect:
      - node: errors                   # a Catch node
        error: "out of range"
```

```bash
hotloop-flow test -junit report.xml line3.test.yaml
```

```
--- PASS: a high reading raises the alarm and nothing else (0.00s)
--- PASS: a negative reading is caught, not alarmed on (0.00s)
ok	line3.test.yaml	2 passed, 0 failed, 0 errors (0.00s)
```

Đó là runtime thật và các nút thật, trong tiến trình, không có máy chủ và không có trình soạn thảo. Mỗi bài kiểm thử có runtime riêng, nên không gì mà một bài để lại trong Delay hay ngữ cảnh rò sang bài tiếp theo.

- **`inject`** đưa thông điệp vào theo thứ tự, mỗi thông điệp được xử lý xong trước khi thông điệp kế tiếp vào. Nút có đầu vào nhận nó ở đó. Một nguồn như Inject hay MQTT In gửi nó ra từ đầu ra thứ nhất như thể chính nó tạo ra. Nút Inject không có thông điệp thì được bấm nút.
- **`expect`** theo dõi đầu ra của một nút, đếm cổng từ 1 như trình soạn thảo. Nút không có đầu ra, như Debug, được kiểm tra theo những gì nó nhận. Một phiên bản luồng con được theo dõi ở chính các đầu ra của nó, bất kể chúng đến từ đâu bên trong.
- **`msg`** là những gì thông điệp phải chứa. Mỗi thuộc tính bạn đưa ra phải có ở đó với giá trị ấy, xuống tận đáy. Mọi thứ khác trên thông điệp bị bỏ qua, nên bài kiểm thử về payload vẫn qua khi ai đó bắt đầu đặt `msg.topic`. **`assert`** là một biểu thức JSONata phải cho kết quả đúng, cho những kiểm tra mà một giá trị literal không làm được. **`error`** là văn bản mà lỗi do nút Catch bắt được phải chứa.
- **`within`** là một hạn chót. Thông điệp đến muộn thì thất bại, và lỗi cho biết muộn bao nhiêu. **`nothing: true`** và **`count: N`** được kiểm tra khi luồng đã yên lặng, vì chỉ khi đó "không có gì ra" mới có nghĩa. Hai kỳ vọng trên một cổng là hai thông điệp, theo thứ tự đó.

Bài kiểm thử kết thúc ngay khi mọi điều nó chờ đã xảy ra và luồng không còn gì để làm. `timeout` là 5 giây nếu bạn không nói khác, tính theo đồng hồ riêng của bài kiểm thử, là mục kế tiếp.

Một thất bại cho biết thay vào đó ra cái gì và khác ở đâu:

```
--- FAIL: the alarm says LOW (0.00s)
    expect 1: debug "alarm out" (alarm-out): 1 message(s) received and none matched; the first one differs at msg.payload: wanted "LOW", got "HIGH"
      at 0s: {"payload":"HIGH","topic":"line3/temp"}
```

Bài kiểm thử không chạy được là một lỗi, không phải là đạt. Nguyên nhân là một nút được nêu tên mà không có trong luồng, một tên mà hai nút dùng chung, một cổng mà nút không có, hoặc một nút trong luồng không khởi động. Khóa viết sai chính tả cũng vậy. `expcet:` bị từ chối khi đọc tệp. Một lỗi gõ bị lặng lẽ bỏ qua sẽ để lại một bài kiểm thử không có gì để kiểm tra, và bài kiểm thử không có gì để kiểm tra thì đạt. Trạng thái thoát 1 cho mọi thứ chưa đạt hết, và `-junit` ghi báo cáo mà mọi hệ thống CI đều đọc.

## Trên đồng hồ của bài kiểm thử

Không ai chạy bộ kiểm thử đứng chờ một Delay năm phút, nên bài kiểm thử không chờ. Nó giữ đồng hồ riêng và đẩy thẳng tới thứ kế tiếp mà một thứ gì đó trong luồng đang chờ. Đó có thể là một Delay nhả ra, thông điệp thứ hai của một Trigger, một Inject theo khoảng hoặc crontab, một Join hay Batch hết thời gian, hoặc một Link Call bỏ cuộc. Bộ hẹn giờ kích hoạt và luồng xử lý những gì nó đã gửi. Chỉ khi đó đồng hồ mới tìm xem cái gì đến hạn kế tiếp, theo cùng thứ tự mà những phút thật sẽ đi. Năm phút Delay là một bước và khoảng một mili giây.

```yaml
  - name: a reading at 4m pushes the watchdog's off out to 9m
    clock: 2026-10-05T06:00:00Z     # when the test starts; the real time if you leave it out
    timeout: 20m
    inject:
      - {node: watchdog, msg: {payload: reading}}
      - {node: watchdog, msg: {payload: reading}, at: 4m}   # at: on the test's clock
    expect:
      - {node: watchdog, msg: {payload: "on"}}
      - {node: watchdog, msg: {payload: "off"}, within: 9m}

  - name: and not a moment before
    timeout: 8m59s
    inject:
      - {node: watchdog, msg: {payload: reading}}
      - {node: watchdog, msg: {payload: reading}, at: 4m}
    expect:
      - {node: watchdog, count: 1}  # the "on", and nothing else yet
```

**`at`** đặt một lần chèn vào một thời điểm trên đồng hồ của bài kiểm thử, và mọi thứ đến hạn trước đó xảy ra trước. **`within`** và **`timeout`** cũng chạy trên đồng hồ đó. `timeout: 1h` trên một luồng có Inject mỗi mười phút là sáu nhịp và vài mili giây. **`clock`** đặt thời điểm bài kiểm thử bắt đầu, cho luồng quan tâm đến mấy giờ. Một crontab kích hoạt lúc sáu giờ rưỡi sẽ kích hoạt khi đồng hồ của bài kiểm thử báo sáu giờ rưỡi. `Date` của nút Function, dấu thời gian của Inject, nút Change đặt một ngày và `Expires` của cookie đều đọc cùng một đồng hồ. Vì vậy một luồng đóng dấu và so sánh thời gian thống nhất với chính nó khi đang được kiểm thử.

Bộ kiểm thử chứng minh mọi nút thời gian trong bảng màu nút bằng nó, chính xác đến từng mili giây. Điều đó gồm Delay ở chế độ cố định, ngẫu nhiên, theo tốc độ và theo thời điểm, Trigger có gia hạn, Inject theo khoảng, một lần lúc khởi động và theo crontab, thời gian chờ của Join và Batch, và một Link Call không bao giờ nhận được câu trả lời. Tất cả, gồm cả một giờ thời gian nhà máy, chạy trong thời gian ngắn hơn một giây rất nhiều. Đồng hồ không đụng đến CPU, nên một luồng vẫn bận sau một phút thời gian thật sẽ làm bài kiểm thử thất bại thay vì treo bộ kiểm thử. `$now()` và `$millis()` của JSONata vẫn đọc đồng hồ treo tường.

## Kiểm thử từ trình soạn thảo

Không ai viết bài kiểm thử cho luồng đang chạy tốt. Họ viết vào ngày nó ngừng chạy, tức là muộn một ngày. Vì vậy trình soạn thảo tạo một bài từ những gì luồng vừa làm, chỉ với hai cú nhấp.

Mỗi thông điệp trong thanh bên debug có một nút **Test**. Bấm vào đó và trình soạn thảo soạn một bài kiểm thử từ chính thông điệp ấy. Nó đưa vào lại những gì đã vào ở nguồn, và kỳ vọng những gì nút Debug này đã hiển thị. Hãy đổi bất cứ gì bạn muốn. Một số đọc có dấu thời gian nên được kiểm tra bằng `assert` thì tốt hơn là ghim đến từng mili giây. Bấm **Add to tests** và nó nằm vào bộ kiểm thử cạnh tệp luồng, ở cuối. Những gì đã viết sẵn ở đó giữ nguyên như cũ, kể cả chú thích. Tên mà bộ kiểm thử đã có sẽ được thêm một số ở cuối thay vì thay thế thứ gì.

Trình soạn thảo biết điều gì đã vào vì runtime giữ 64 thông điệp cuối cùng đi vào luồng ở một nguồn và 64 thông điệp cuối cùng tới một nút Debug. Nó lưu chúng theo id mà thông điệp mang từ nút này sang nút khác. Đó là một vòng có giới hạn kích thước, và thông điệp trên 64 KB không được giữ, nên nó không bao giờ làm một pod phình ra. Thông điệp đã bị đẩy ra, hoặc bị một nút thay bằng cái mới giữa đường, không thể soạn thành bài kiểm thử. Trình soạn thảo nói rõ điều đó thay vì đoán xem điều gì đã vào.

Bảng **Tests** chạy bộ kiểm thử trên bản làm việc, đã triển khai hay chưa, nên bạn biết trước khi triển khai. Mỗi nút mà một bài kiểm thử đạt đi qua được đánh dấu tích. Mỗi nút mà một lỗi nói tới được đánh dấu chéo, kèm lý do khi rê chuột, và bấm vào một lỗi sẽ đưa bạn tới nút của nó. Sửa bất cứ gì thì các dấu biến mất, vì chúng mô tả một luồng không còn tồn tại. **Edit** mở toàn bộ bộ kiểm thử dưới dạng YAML. Một lần triển khai mà [cổng](#cổng-chặn-triển-khai) từ chối sẽ hiện trong cùng bảng đó, với các lỗi nằm trên các nút.

Tất cả chạy trong trình duyệt thật với tệp nhị phân thật ở mỗi pull request.

## Cổng chặn triển khai

Kiểm thử trên laptop của ai đó chứng minh luồng họ có trên laptop. Cổng chứng minh luồng đang được triển khai. Hãy giữ bộ kiểm thử trên phiên bản, cạnh tệp luồng mà nó kiểm thử. Nghĩa là `data/flows.test.yaml` cạnh `data/flows.json`, qua `PUT /tests` hoặc trình soạn thảo. Bật `tests.gate`, và mỗi lần triển khai chạy bộ kiểm thử với các luồng sắp được đặt vào. Lần nào không đạt bị từ chối, bằng mã 422 kèm toàn bộ báo cáo:

```
$ hotloop-flow deploy -file flows.json -note "raise the alarm at 95"
1 changed

Tab "Line 3" (t1)
  ~ switch "over limit?" (chk)
      rules[0].v: "80" -> "95"
hotloop-flow: the deploy was refused: 1 of 2 flow tests didn't pass, and the flows already running are untouched; "a high reading raises the alarm and nothing else": expect 1: switch "over limit?" (chk): nothing sent from port 1

--- FAIL: a high reading raises the alarm and nothing else (0.00s)
    expect 1: switch "over limit?" (chk): nothing sent from port 1
    expect 2: switch "over limit?" (chk): expected nothing, and 1 message(s) sent from port 2
      at 0s: {"payload":92.5,"topic":"line3/temp"}
    expect 3: debug "alarm out" (alarm-out): nothing received
--- PASS: a negative reading is caught, not alarmed on (0.00s)
FAIL	flows.test.yaml	1 passed, 1 failed, 0 errors (0.00s)
```

Đó là một lần chạy thật, với tệp nhị phân, cổng bật, bộ kiểm thử ở đầu phần này được giữ cạnh tệp luồng của nó, và một token triển khai.

**Các luồng đang chạy không hề hay biết.** Cổng chạy trước khi một byte nào được ghi, nên không có thay đổi tệp luồng, không thay đổi thông tin xác thực, không có bản ghi triển khai và không khởi động lại. Lời từ chối đi vào nhật ký kiểm toán như một `deploy.refused` cho biết các bài kiểm thử đã thất bại. Và các bài kiểm thử hoàn toàn không chạy trong tiến trình máy chủ. Chúng chạy trong một tiến trình con, chính tệp nhị phân này dưới dạng `hotloop-flow test -stdin`, được giao các luồng ứng viên và bộ kiểm thử qua stdin. Bài kiểm thử khởi động mọi nút trong luồng, và một số nút đăng ký ở nơi cả tiến trình dùng chung, như một Link In theo id hay một tuyến HTTP theo đường dẫn. Chạy ngay trong này, Link In của ứng viên sẽ trả lời thay cho Link In đang chạy ngay khi nó khởi động. Trong tiến trình con, bài kiểm thử không bao giờ chạm vào thứ gì mà dây chuyền đang dùng. Một nút hoảng loạn trên goroutine riêng chỉ làm sập bài kiểm thử chứ không làm sập nhà máy, và bộ nhớ được trả lại khi tiến trình con thoát. Bài kiểm thử chứng minh điều đó theo cách khó. Ứng viên bị từ chối có cùng Link In, và sau khi bị từ chối, một thông điệp qua liên kết của luồng đang chạy vẫn đến nơi.

Ba quyết định đáng biết. **Mặc định là bật.** Không có bộ kiểm thử cạnh tệp luồng thì chẳng có gì để thất bại, nên lần triển khai đi qua và nói rằng nó chưa được kiểm tra. Ngày nào ai đó viết một bộ kiểm thử, mỗi lần triển khai đều chạy nó, và `tests.gate: false` triển khai mà không kiểm tra. **Bài kiểm thử không chạy được thì không đạt.** Tiến trình con không khởi động, hoặc một lần chạy lâu hơn `tests.timeout`, sẽ từ chối việc triển khai và nói rõ là trường hợp nào. **Khôi phục bỏ qua cổng.** Khôi phục là cách người ta thoát khỏi trạng thái xấu, quay về trạng thái đã từng chạy, và giữ nó lại bằng các bài kiểm thử hôm nay sẽ kéo dài một sự cố. Khi cổng bật mà không có bộ kiểm thử thì chẳng có gì để thất bại. Lần triển khai đi qua, và nhật ký nói vì sao nó không được kiểm tra.

## Ngữ cảnh và thông tin xác thực

Mỗi bài kiểm thử bắt đầu với ngữ cảnh trống, bất kể bài trước để lại gì. Bộ đếm mà một bài đã đẩy lên 42 không phải là điểm bắt đầu của bài kế tiếp. Một bộ kiểm thử mà bài thứ hai chỉ đạt khi bài thứ nhất chạy trước sẽ gây hiểu nhầm vào ngày ai đó chạy riêng một bài. Vì vậy, bài kiểm thử cần một bộ đếm ở 41 sẽ nói rõ điều đó, và nói ngữ cảnh phải chứa gì khi nó xong:

```yaml
  - name: picks up where the line left off
    context:                        # what the test starts with
      global: {limit: 90}
      flow: {Line 3: {count: 41}}   # flow context, by tab label or id
    credentials:                    # by node name or id; never the real ones
      historian: {token: test-token}
      plc api: {password: s3cret}
    inject: [{node: count, msg: {payload: 95}}]
    expect:
      - {node: out, msg: {count: 42}}
      - context:                    # what it holds at the end
          global: {alarm: true}
          flow: {Line 3: {count: 42}}
          node: {count: {last: 95}} # node context, by node name or id
```

`context` trong một kỳ vọng được so khớp như `msg`, và `null` nghĩa là khóa không được đặt. Một lỗi cho biết phạm vi thực sự đang chứa gì, vì nguyên nhân thường gặp là lỗi gõ: `flow context of "Line 3" (t1): cuont: not set; it holds count`.

Bài kiểm thử không bao giờ thấy thông tin xác thực thật. Nó chạy với những gì nó nêu tên, và đó là điều làm cho một bài kiểm thử an toàn để commit. Chúng đến nút đúng như thông tin thật sẽ đến. Mật khẩu của một yêu cầu HTTP xuất hiện trong tiêu đề `Authorization` mà nó sẽ gửi, và cấu hình InfluxDB không khởi động được nếu thiếu token sẽ khởi động với token của bài kiểm thử. Nút đọc mật khẩu từ một tệp được gắn qua `ew_credentialFiles` thay vào đó nhận thông tin xác thực của bài kiểm thử cho trường ấy, vì bài kiểm thử không đọc gì từ đĩa. Nó nhận một giá trị trống khi bài kiểm thử không nêu tên nào.

Ngữ cảnh nằm trong bộ nhớ đối với một bài kiểm thử, không bao giờ nằm trong cơ sở dữ liệu trạng thái. Vì vậy bài kiểm thử không đọc gì mà các luồng đang chạy để lại và không để lại gì cho chúng. Fixture là YAML trong bài kiểm thử, không phải một tệp giả làm cơ sở dữ liệu.

## Không gì thoát ra khỏi bài kiểm thử

Một bài kiểm thử chạy thật nút MQTT Out của bạn sẽ xuất bản lên broker của nhà máy, và khi đó nó là một lần triển khai chứ không phải kiểm thử. Vì vậy, trong bài kiểm thử, mọi nút giao tiếp với thế giới bên ngoài tiến trình đều có một bản thay thế. Điều đó bao gồm MQTT vào và ra, HTTP vào, phản hồi và yêu cầu, PostgreSQL, InfluxDB, TCP và UDP vào, ra và yêu cầu, WebSocket vào và ra cùng listener và client phía sau, các nút tệp, `exec`, `scan` và `netinfo`.

Nút vẫn làm toàn bộ công việc của nó cho đến sát dây. MQTT Out vẫn tính topic, QoS và các byte. HTTP Request vẫn dựng URL, xây dựng phần thân và theo các chuyển hướng, còn nút PostgreSQL vẫn dựng SQL và các tham số của nó. Rồi nó trao việc đó cho bản thay thế, bản này ghi lại và trả lời bằng bất cứ gì bài kiểm thử đã kịch bản hóa. Nếu không có kịch bản, câu trả lời là không có gì và thành công: không có dòng nào, một 200 rỗng, một lệnh đã thoát với 0. Các nguồn (MQTT In, HTTP In, TCP và UDP In, WebSocket In, Watch) không đăng ký, không lắng nghe và không thăm dò, nên cái đến là cái bài kiểm thử đưa vào.

```yaml
  - name: the limit comes from the database and the alarm goes to the broker
    inject:
      - node: reading
        msg: {topic: "3", payload: 92.5}
    replies:
      - node: lookup limit                   # a PostgreSQL query
        reply: {rows: [{limit_c: 90}]}
      - node: maintenance api                # an HTTP Request
        reply: {statusCode: 503, payload: {error: down for maintenance}}
      - node: historian                      # InfluxDB, and it's down
        error: connection refused
    expect:
      - node: lookup limit
        sent: {query: "select limit_c from limits where line = $1", params: ["3"]}
      - node: to the plant                   # an MQTT Out
        sent: {topic: line3/alarm, payload: HIGH, qos: 1, retain: true}
      - node: errors
        error: connection refused
```

**`sent`** là những gì nút sẽ gửi, được so khớp như `msg`. **`replies`** kịch bản hóa những gì trả về. Câu trả lời đầu tiên được liệt kê cho một nút trả lời lần gọi đầu, câu kế tiếp trả lời lần gọi thứ hai, còn câu cuối cùng tiếp tục trả lời, nên "nó đã trả lời, rồi nó dừng" là hai dòng. **`error`** làm lần gọi thất bại đúng như bản thật, nên con đường luồng của bạn đi khi historian ngừng hoạt động được kiểm thử trước khi historian từng ngừng.

| Nút | `sent` | `reply` |
|---|---|---|
| MQTT Out | `topic`, `payload`, `qos`, `retain` | |
| HTTP Request | `method`, `url`, `headers`, `payload` | `statusCode` (200), `headers`, `payload` |
| HTTP Response | `statusCode`, `headers`, `payload` | |
| PostgreSQL | `query`, `params` | `rows` cho truy vấn, `rowCount` cho insert |
| InfluxDB | `line`, giao thức dòng | |
| TCP Out, UDP Out | `host`, `port`, `payload` (`session` khi trả lời) | |
| TCP Request | `host`, `port`, `payload` | `payload`, đọc theo cách nút đọc một phản hồi thật |
| WebSocket Out | `payload` (`session` khi trả lời) | |
| File | `filename`, `action`, `payload` | |
| File In | `filename` | `payload`, nội dung |
| exec | `command`, `args` | `stdout`, `stderr`, `code` (0) |
| scan | `range`, `ports` | `devices` |
| netinfo | | `interfaces` |

Một số thứ thuộc về hộp chứ không thuộc về luồng, nên bài kiểm thử để chúng cho lần triển khai. Đó là danh sách cho phép của `exec`, các phạm vi đường dẫn và khám phá, và các chứng chỉ trong một `tls-config`. Không có gì chạy, mở, thăm dò hay gọi dưới một bài kiểm thử, nên không có gì để chúng rào lại hay mã hóa. Lần triển khai vẫn chịu trách nhiệm về tất cả những điều đó trên chiếc hộp mà nó đáp xuống.

Bằng chứng là một bài kiểm thử trỏ từng nút trong số đó vào một cổng TCP, một cổng UDP và một thư mục mà bài kiểm thử nắm giữ. Nó cho một số đọc đi qua tất cả và kiểm tra từng nút sẽ gửi gì, từng byte một. Rồi nó đếm: không kết nối, không datagram, không tệp nào được ghi, không gì được thực thi. Nút vươn ra ngoài mà không có bản thay thế bị từ chối theo tên trước khi bất cứ gì chạy. Bài kiểm thử bảng màu nút thất bại nếu ai đó thêm một nút.

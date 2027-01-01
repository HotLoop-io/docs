---
title: "Lưu rồi chuyển tiếp: giữ mọi số đọc"
description: "Đánh dấu một đường nối là bền và thông điệp được ghi ra đĩa theo thứ tự khi nút phía sau không đáp. Chúng sống sót qua kill -9 và đến khi nút quay lại."
---

Một historian chậm hay ngừng không bao giờ phải khiến bạn mất một số đọc. Đánh dấu một đường nối là bền. Khi nút ở đầu kia còn theo kịp, nó là một đường nối bình thường và không ghi gì ra đĩa. Ngay khi nút đó ngừng nhận thông điệp, đường nối đổ sang cùng tệp SQLite trước khi bên gửi đi tiếp. Sau đó một bơm giao chúng từ cũ nhất, cho đến khi đích nhận từng cái. Một đích ghi vào cơ sở dữ liệu một lượt (InfluxDB làm vậy) nhận các lô tối đa 256. Những đích còn lại nhận từng cái một. Vì vậy khi historian ngừng, số đọc dồn lại trên đĩa thay vì chặn luồng hay bị bỏ. Chúng được đưa vào theo thứ tự khi nó quay lại. Một đường nối bền khỏe mạnh không ghi gì, nên `kill -9` mất những gì đang nằm trong bộ nhớ, khoảng một lần thăm dò. Đó là cái giá cho một đường nối để yên đĩa của bạn khi đích còn hoạt động.

```json
{ "id": "count", "type": "function", "ew_durable": ["influx"], "wires": [["influx", "reply"]] }
```

Bạn không phải tự gõ khóa: bấm đúp vào đường nối trong trình chỉnh sửa và chọn *Durable*.

Một đường nối bền sống sót qua khởi động lại, giữ thứ tự, tuân theo hạn mức đĩa và hiển thị độ sâu của nó là `hotloop_flow_durable_wire_depth`. Hạn mức mặc định là 256 MiB. Chính sách tràn của nút ở đầu kia quyết định cái gì phải nhường khi đĩa đầy. Việc giao là ít nhất một lần. Đảm bảo chính xác, và cách `influxdb out` vẫn đúng dù vậy, nằm trong [docs/durable](/vi/flow/durable-state/).

Bằng chứng là `docs/durable/store-and-forward.sh`. Nó chạy một InfluxDB 2.9.1 thật trong Podman với hai mươi số đọc mỗi giây. Nó dừng InfluxDB mười phút rồi đưa nó trở lại. Chính Flow bị giết bằng `kill -9` một lần giữa lúc sự cố và một lần giữa lúc xả. Kết quả là 15,982 số đọc được chấp nhận và 15,982 dòng được lưu, không thiếu, không trùng. Một đường nối bền khỏe mạnh không tự ghi gì. Với ngữ cảnh được xả mỗi ba mươi giây, toàn bộ tiến trình ghi 1.7 MiB mỗi giờ ở hai mươi thông điệp mỗi giây. Đó là 0.04 GB mỗi ngày. Các bảng và lệnh nằm trong [docs/durable](/vi/flow/durable-state/).

## Đi tiếp khi đích từ chối một thông điệp vĩnh viễn

Theo mặc định, một đường nối tiếp tục thử lại thông điệp lỗi, và quãng nghỉ tăng đến năm giây. Không gì phía sau thông điệp đó di chuyển, điều này hoàn toàn đúng với một historian đang ngừng. Một số đọc sai định dạng mà historian sẽ không bao giờ nhận cần một lối thoát, và Flow có sẵn. Nó bắt đầu khi bạn cho đường nối một số lần thử cố định.

```json
{ "id": "count", "type": "function", "ew_durable": ["influx"], "ew_durable_attempts": { "influx": 20 }, "wires": [["influx", "reply"]] }
```

Cho đường nối một số lần thử cố định, trong hộp thoại đường nối của trình chỉnh sửa hoặc như ở trên. Sau khi đích từ chối một thông điệp đúng số lần đó, đường nối phát một lỗi từ nút ấy vào luồng. Thông điệp được đính kèm như mọi lỗi nút, và đường nối chuyển sang thông điệp kế tiếp. Một nút Catch trên luồng đó nhận lỗi. Nó có thể để thông điệp sang một bên, cảnh báo về nó hoặc ghi nó ở nơi khác, nên hãy nối một nút. Không có Catch, lỗi hiện ở thanh bên gỡ lỗi và thông điệp mất. Một Catch thấy cùng một thông điệp hai lần: ở lần từ chối đầu tiên, trong bộ nhớ, và lần nữa khi đường nối bỏ cuộc. Số đếm tính theo từng thông điệp và giữ trong bộ nhớ, nên khởi động lại là đếm lại từ đầu. `hotloop_flow_durable_wire_given_up_total` đếm các thông điệp bị bỏ, bên cạnh độ sâu. Một giới hạn không phải số nguyên từ 1 trở lên sẽ được báo, và đường nối tiếp tục thử lại.

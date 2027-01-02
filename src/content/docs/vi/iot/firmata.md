---
title: "Arduino vào/ra"
description: "Cắm một Arduino và các chân của nó trở thành tag. Đọc công tắc, điều khiển rơ-le, điều chỉnh LED, quay servo hoặc đọc I2C, qua USB hoặc TCP."
---

Một Arduino trên dây USB trở thành một phần của nhà máy. Nạp sketch StandardFirmata đi kèm Arduino IDE và thêm board vào HotLoop. Khi đó các chân của nó là tag. Đọc một công tắc, điều khiển một rơ-le, làm mờ một LED, quay một servo, hoặc đọc một cảm biến trên bus I2C. Không gì chạy trên host ngoài HotLoop.

Nó hoạt động với Arduino Uno và mọi bo mạch khác chạy firmware Firmata. Kết nối qua cổng nối tiếp USB, hoặc qua socket TCP cho bo mạch trên mạng.

## Thêm một board trong ba bước

1. Nạp StandardFirmata lên bo mạch (File, Examples, Firmata, StandardFirmata).
2. Thêm một thiết bị với giao thức `firmata`. Địa chỉ là một trong những dạng sau:

* Một cổng nối tiếp, như `/dev/ttyACM0` hoặc `serial:/dev/ttyUSB0`.
* `host:port`, cho board trên mạng.

3. Mọi tùy chọn đều tùy ý. Bộ đầy đủ trông như `{"baudRate":57600,"samplingMs":19,"bootWaitMs":5000}`.

`bootWaitMs` là thời gian chờ board khởi động lại khi cổng của nó được mở. StandardFirmata chạy ở 57600, còn các sketch mới hơn dùng 115200.

HotLoop hỏi board nó có gì và tạo một tag chỉ đọc cho:

* Mọi chân số (`D2`, `D3`, ... theo cách board đánh số).
* Mọi đầu vào analog (`A0` đến `A5` trên Uno).

Chân 0 và 1 là đường nối tiếp và được để yên.

## Địa chỉ chân cho biết mỗi chân làm gì

| Địa chỉ | Là gì |
|---|---|
| `D13` | một chân số: là đầu vào cho đến khi một người cho phép ghi và ghi, sau đó là đầu ra |
| `D2:in`, `D2:pullup` | một đầu vào, bật pull-up khi được yêu cầu |
| `D13:out` | một đầu ra ngay từ đầu, giữ nguyên giá trị sau khi kết nối lại |
| `D9:pwm` | một đầu ra PWM, từ 0 đến giá trị lớn nhất của chân (255 trên Uno) |
| `D10:servo` | một servo, từ 0 đến 180 độ |
| `A0` | một đầu vào tương tự, giá trị đọc thô (0 đến 1023 trên Uno); thang đo của tag biến nó thành vôn hoặc độ |
| `I2C:0x48:0x00:2` | 2 byte từ thanh ghi 0 của thiết bị I2C tại 0x48, thành một con số |

Ghi I2C gửi thanh ghi và giá trị bằng đúng số byte đó. Cho phép ghi `I2C:0x40:0x01:1` và ghi 126 để đặt thanh ghi 1 thành 0x7E. Bỏ thanh ghi (`I2C:0x48::2`) với thiết bị không có thanh ghi. Thiết bị không phản hồi cho chất lượng xấu kèm địa chỉ trong lý do, không bao giờ là một con số cũ.

## Board chết hiện là mất trong vòng một lần polling

Đầu vào số chỉ báo khi nó thay đổi, nên chân yên lặng và board chết trông giống nhau. HotLoop hỏi board phiên bản giao thức của nó ở mỗi lần polling. Board luôn trả lời, nên board đã biến mất hiện là mất trong vòng một lần polling. HotLoop nhận ra board tự khởi động lại, vì nó báo firmware của mình mà không ai hỏi. Khi đó nó thiết lập lại mọi chân.

Mọi lệnh ghi đi qua Safe writes như mọi lệnh khác, và chân bạn chưa kích hoạt không bao giờ bị điều khiển.

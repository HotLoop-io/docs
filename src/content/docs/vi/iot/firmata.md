---
title: "Arduino vào/ra"
description: "Cắm một Arduino và các chân của nó trở thành tag. Đọc công tắc, điều khiển rơ-le, điều chỉnh LED, quay servo hoặc đọc I2C, qua USB hoặc TCP."
---

Một Arduino trên cáp USB trở thành một phần của nhà máy. Nạp sketch StandardFirmata đi kèm Arduino IDE. Thêm bo mạch vào HotLoop và các chân của nó là tag. Đọc công tắc, điều khiển rơ-le, điều chỉnh LED, quay servo, đọc cảm biến trên bus I2C. Trên máy chủ không chạy gì ngoài HotLoop.

Nó hoạt động với Arduino Uno và mọi bo mạch khác chạy firmware Firmata. Kết nối qua cổng nối tiếp USB, hoặc qua socket TCP cho bo mạch trên mạng.

## Thêm một bo mạch

1. Nạp StandardFirmata lên bo mạch (File, Examples, Firmata, StandardFirmata).
2. Thêm một thiết bị với giao thức `firmata`. Địa chỉ là cổng nối tiếp, như `/dev/ttyACM0` hoặc `serial:/dev/ttyUSB0`. Với bo mạch trên mạng, dùng `host:port`.
3. Các tùy chọn, tất cả đều không bắt buộc: `{"baudRate":57600,"samplingMs":19,"bootWaitMs":5000}`. 57600 là tốc độ của StandardFirmata. Các sketch mới hơn dùng 115200. `bootWaitMs` là thời gian chờ một bo mạch khởi động lại khi cổng của nó được mở.

HotLoop hỏi bo mạch có gì. Nó tạo một tag chỉ đọc cho mỗi chân số (`D2`, `D3`, ... theo cách bo mạch đánh số). Nó cũng tạo một tag cho mỗi đầu vào tương tự (`A0` đến `A5` trên Uno). Chân 0 và 1 là đường nối tiếp và được để yên.

## Các chân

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

## Luôn trung thực

Một đầu vào số chỉ báo khi nó thay đổi, nên một chân yên tĩnh và một bo mạch chết trông giống nhau. HotLoop hỏi bo mạch phiên bản giao thức ở mỗi lần thăm dò. Bo mạch luôn trả lời, nên một bo mạch đã biến mất hiện là mất trong vòng một lần thăm dò. Một bo mạch tự khởi động lại sẽ được nhận ra (nó tự báo firmware mà không cần hỏi) và HotLoop thiết lập lại mọi chân.

Mọi lần ghi đều đi qua Safe writes như mọi lần ghi khác, và một chân bạn chưa cho phép thì không bao giờ bị điều khiển.

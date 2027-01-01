---
title: "Dự phòng nóng với lease"
description: "Hai bản cài Flow chia nhau một việc: một lease trong PostgreSQL và một rào chắn trên mọi lần ghi vào thiết bị, nên mỗi lúc chỉ một bản ghi."
---

Hai bản cài Flow có thể chia nhau công việc của một bản. Một bản là bên ghi: chỉ bản này gửi bất cứ thứ gì tới thiết bị. Bản còn lại là bên dự phòng. Nó chạy cùng các flow, đọc, đăng ký và giữ ngữ cảnh luôn nóng, nhưng giữ lại mọi lần ghi vào thiết bị cho tới khi thay chỗ bên ghi. Nếu bên ghi chết, treo hoặc mất liên kết, bên dự phòng tiếp quản trong khoảng bằng thời lượng của một lease. Bên từng là bên ghi không thể ghi lại cho tới khi giành lại lease.

Tính năng này dành cho trường hợp khởi động lại không đủ nhanh và một bên ghi thứ hai còn tệ hơn một lần chờ ngắn. Nếu khởi động lại đủ nhanh, một bản cài cùng việc Kubernetes lập lịch lại sẽ đơn giản hơn, và đó là điều chart làm theo mặc định.

## Cách hoạt động

Lease là một dòng trong một PostgreSQL mà cả hai bản cài đều truy cập được. Bên ghi gia hạn nó vài giây một lần. Bên dự phòng cố giành nó theo cùng nhịp và chỉ có được sau khi nó đã hết hạn. Mỗi khi bên giữ thay đổi, số rào chắn trên dòng đó tăng lên, và Flow báo số đó.

Mỗi lần ghi vào thiết bị đều đặt cùng một câu hỏi ngay trước khi gửi: tôi có đang giữ lease không, và còn lại nhiều hơn mức một lần ghi cần không? Nếu không, lần ghi bị từ chối với một lỗi được đếm, lỗi này đến nút Catch của flow. Không có gì được gửi đi, kể cả một kết nối. Phép kiểm tra ấy, thực hiện vào đúng lúc mỗi lần ghi, là thứ ngăn hai bản cài ghi cùng lúc:

- Bên giữ tính lease từ lúc nó yêu cầu, không phải từ lúc câu trả lời quay về, nên không bao giờ nghĩ mình có nhiều thời gian hơn cơ sở dữ liệu.
- Bên giữ ngừng ghi khi lease còn lại ít hơn mức một lần ghi cần (`writeMargin`), và việc đó xảy ra trước khi lease hết. Bên dự phòng chỉ có thể lấy lease sau khi nó đã hết. Vì vậy có một khoảng trống và không có chồng lấn.
- Bên giữ bị đóng băng rồi được giải phóng, hoặc bị ngắt rồi kết nối lại, sẽ thấy lease của mình đã mất và từ chối các lần ghi. Sau đó nó xin lease như bất kỳ ai khác.
- Đồng hồ của cơ sở dữ liệu quyết định khi nào lease kết thúc, nên hai máy có đồng hồ lệch nhau vẫn thống nhất ai là bên giữ.

Những lần ghi đặt câu hỏi này là những lần có thể ra lệnh cho thiết bị: `modbus write`, `s7 write`, `opcua write` và `ethernetip write`, dù trực tiếp hay qua Safe writes của HotLoop, cùng các nút `hotloop script` và `hotloop recipe`. Trong sơ đồ FlowLab, đó là lần ghi nối tiếp, một lệnh thiết bị đo có ghi (cùng với công tắc ghi riêng của thiết bị đo đó) và lần ghi HotLoop. Gửi một thông điệp tới broker MQTT, cơ sở dữ liệu hoặc một thông báo thì không đi qua rào chắn. Đó không phải lệnh tới thiết bị, và lặp lại nó vô hại, khác với một điểm đặt bị lặp lại có thể gây ảnh hưởng. Một bài kiểm thử flow thay cho thế giới bên ngoài và không bao giờ bị giữ lại.

## Cái giá và những gì nó không mang lại

- **Thời gian tiếp quản** xấp xỉ độ dài của lease. Với giá trị mặc định (lease 15 giây, gia hạn mỗi 5 giây, biên 5 giây), bên dự phòng đã tiếp quản sau 14,7 giây kể từ lúc bên ghi bị tắt đột ngột. Với lease 6 giây là 5,7 giây. Bên ghi dừng sạch sẽ trả lại lease, và bên dự phòng đã tiếp quản trong 0,35 giây.
- **Một lần ghi mất lâu hơn `writeMargin`** có thể sống lâu hơn lease. Hãy giữ thời gian chờ giao thức của các nút ghi dưới mức đó. Một lần ghi đã đang bay khi một tiến trình bị đóng băng đã qua bước kiểm tra và vẫn có thể đến nơi.
- **Ít nhất một lần.** Một PLC đã nhận lần ghi mà xác nhận bị mất sẽ thấy bên ghi mới gửi lại. Điều đó an toàn với một điểm đặt nhưng không an toàn với một xung hay một bước tăng, nên hãy ghi điểm đặt, không ghi chênh lệch.
- **Hàng đợi vẫn ở cục bộ.** Dây bền vững và ngữ cảnh nằm trên đĩa riêng của mỗi bản cài. Những gì đang xếp hàng ở bên ghi đã chết không có ở bên dự phòng.
- **Cơ sở dữ liệu là một thành phần phụ thuộc.** Bên ghi không tới được nó thì không gia hạn được, nên sẽ ngừng ghi khi lease cạn dần. Hãy đặt lease trên một cơ sở dữ liệu có độ sẵn sàng ít nhất bằng thiết bị mà nó bảo vệ.

## Thiết lập

Hãy cài Flow hai lần, dưới dạng hai release Helm hoặc hai đơn vị Quadlet, mỗi bản có ổ đĩa riêng. Trỏ cả hai tới cùng một lease. Đưa cho bản thứ hai cùng tệp flow với bản thứ nhất và giữ nó ở đó bằng cách đẩy tới các trạm ([Đẩy tới các trạm của một tenant](/vi/flow/stations/)). Flow không sao chép flow giữa hai bản.

| Cài đặt | Biến môi trường | Là gì |
|---|---|---|
| `failover.urlFile` | `HOTLOOP_FLOW_FAILOVER_URL_FILE` | Một tệp chứa URL PostgreSQL của cơ sở dữ liệu lease. Đặt nó sẽ bật failover. |
| `failover.name` | `HOTLOOP_FLOW_FAILOVER_NAME` | Lease. Giống nhau ở cả hai. Mặc định `flow`. |
| `failover.holder` | `HOTLOOP_FLOW_FAILOVER_HOLDER` | Tên riêng của bản cài này. Phải khác nhau giữa hai bản, và mặc định là tên máy chủ. |
| `failover.ttl` | `HOTLOOP_FLOW_FAILOVER_TTL` | Một lần cấp kéo dài bao lâu, và do đó xấp xỉ thời gian tiếp quản. Mặc định `15s`. |
| `failover.renewEvery` | `HOTLOOP_FLOW_FAILOVER_RENEW_EVERY` | Bên giữ hỏi lại thường xuyên đến đâu. Mặc định bằng một phần ba ttl. |
| `failover.writeMargin` | `HOTLOOP_FLOW_FAILOVER_WRITE_MARGIN` | Một lần ghi cần còn lại bao nhiêu lease. Mặc định `5s`. |

Flow từ chối khởi động khi các cài đặt khiến bên giữ tụt xuống dưới biên của nó giữa các lần gia hạn, chẳng hạn khi biên dài bằng ttl.

Trong chart, các cài đặt này là `failover.urlSecret`, `failover.name`, `failover.ttl`, `failover.renewEvery` và `failover.writeMargin`. Cái đầu là một Secret có khóa chứa URL, được gắn như một tệp và không bao giờ đặt trong ConfigMap. Với Quadlet, đó là các biến môi trường ở trên, và URL là một secret của Podman được gắn như một tệp:

```ini
Environment=HOTLOOP_FLOW_FAILOVER_URL_FILE=/run/secrets/flow-lease-url
Environment=HOTLOOP_FLOW_FAILOVER_NAME=line3
Secret=hotloop-flow-lease-url,type=mount,target=flow-lease-url
```

## Xem nó

- `GET /failover` (và công cụ MCP `get_failover`) cho biết bản cài này đang `active`, `standby` hay `lost`. Nó cũng cho biết ai giữ lease, số rào chắn mà nó đang giữ, và đã giữ lại bao nhiêu lần ghi, chia theo thứ đang ghi. Nó cần `status.read` và chỉ có khi failover đã được thiết lập.
- Trình soạn thảo hiện một biểu ngữ trên bên dự phòng và trên bên giữ đã mất lease.
- Điểm cuối số liệu có `hotloop_flow_failover_active`, `hotloop_flow_failover_epoch`, `hotloop_flow_failover_takeovers_total` và `hotloop_flow_failover_refused_total{op}`.
- Cả hai bản cài đều ghi nhật ký khi chúng lấy lease và khi lease bị lấy đi.

## Đã chạy với những gì

Bằng chứng chạy trên hai tiến trình Flow thật, với một PostgreSQL thật và một máy chủ Modbus TCP ghi lại mọi lần ghi, mỗi bản cài ghi một giá trị gắn tag mỗi 200 ms. Khi bên ghi bị tắt đột ngột giữa dòng, bên dự phòng tiếp quản sau một lease, và không có lần ghi nào của bên dự phòng đến trước lần ghi cuối của bên ghi hay sau nó (0 và 0). Khi bên ghi bị đóng băng lâu hơn lease rồi được giải phóng, nó không ghi lại. Khi bên ghi dừng sạch sẽ, bên dự phòng tiếp quản trong 0,35 giây. Một bài kiểm thử cho mỗi đường ghi ở trên cho thấy lần ghi của bên dự phòng hoặc của bên giữ đã hết hạn bị từ chối trước khi bất cứ thứ gì được gửi đi. Nó cũng cho thấy cùng lần ghi đó được gửi khi rào chắn mở.


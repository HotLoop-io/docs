---
title: "Kiểm thử hiệu năng"
description: "Thời gian khởi động, bộ nhớ, thông lượng và độ trễ đo được của Flow trên máy tính để bàn và hộp giá rẻ, các con số không phải là gì, cách chạy lại."
---

Mọi con số ở đây đều là tuyệt đối, vì một bảng so sánh song song thay đổi mỗi khi thiết bị thay đổi.

Flow trả lời khoảng 15,000 yêu cầu mỗi giây trên máy tính để bàn và khoảng 13,000 mỗi giây trên một bo mạch ARM giá rẻ. Nó làm được điều đó với dưới 30 MiB bộ nhớ trên máy để bàn và 42 MiB trên bo mạch, đúng là điểm của một bộ máy luồng đủ nhỏ cho thiết bị ở xưởng.

## Luồng

Năm nút: một endpoint HTTP, ba lần chỉnh thuộc tính, một phản hồi. Đó là hình dạng của một luồng thật nhỏ, điều mà một bài đo của bộ máy luồng nên nói tới. Bộ tạo tải là vòng kín. Mỗi máy khách gửi yêu cầu tiếp theo khi yêu cầu trước đã về, nên nó đo thứ đầu bên kia có thể tiếp nhận và không bao giờ tạo ra độ trễ gây hiểu lầm mà bộ tạo vòng hở báo khi mục tiêu bị tụt lại.

## Tự chạy thử

`hotloop-flow bench` có sẵn trong tệp nhị phân. `-launch` khởi động tệp nhị phân và đo thời gian cho đến khi luồng trả lời (khởi động nguội). Nó đọc bộ nhớ thường trú của tiến trình hai giây sau đó (nhàn rỗi), rồi lấy mẫu trong lúc chịu tải và giữ đỉnh. `-target` không kèm `-launch` điều khiển một instance đã chạy sẵn, một container hoặc một pod, qua HTTP. Nó đo thông lượng và độ trễ.

```bash
hotloop-flow bench -mode http -launch ./hotloop-flow -target http://127.0.0.1:18897 -path /bench -duration 30s -warmup 5s -connections 8
hotloop-flow bench -mode engine -chain 5 -messages 200000
```

## Kết quả

Đo trên một máy tính để bàn x86 (24 CPU), với tệp nhị phân tĩnh gốc, mỗi loại ba lần chạy.

| <span class="sr-only">Chi tiết</span> | Lần chạy 1 | Lần chạy 2 | Lần chạy 3 |
|---|---|---|---|
| Khởi động nguội | 0.05 s | 0.05 s | 0.05 s |
| RSS, nhàn rỗi | 16.7 MiB | 16.7 MiB | 16.4 MiB |
| RSS, đỉnh khi có tải | 26.4 MiB | 26.4 MiB | 28.5 MiB |
| Thông lượng HTTP | 15.0k req/s | 15.3k req/s | 13.0k req/s |
| Độ trễ HTTP p50 / p95 / p99 | 0.39 / 1.22 / 1.82 ms | 0.39 / 1.20 / 1.78 ms | 0.41 / 1.49 / 4.03 ms |
| Công cụ, mỗi tin nhắn | 2.61 µs | 3.11 µs | 2.20 µs |
| Công cụ, bộ nhớ cấp phát mỗi tin nhắn | 3,868 bytes | 3,869 bytes | 3,868 bytes |

## Kết quả trên bo mạch ARM64 giá rẻ

Đo trên một bo mạch ARM giá rẻ 8 GB, xung nhịp giới hạn ở 2.0 GHz, chạy như một pod trên k3s, một mình trên nút. Cùng một luồng, ba lần chạy, mỗi lần trong một pod mới.

| <span class="sr-only">Chi tiết</span> | Lần chạy 1 | Lần chạy 2 | Lần chạy 3 |
|---|---|---|---|
| Khởi động nguội | 0.46 s | 0.15 s | 0.10 s |
| RSS, đỉnh khi có tải | 40.3 MiB | 40.5 MiB | 40.3 MiB |
| Thông lượng HTTP | 13.2k req/s | 13.4k req/s | 13.3k req/s |
| Độ trễ HTTP p50 / p95 / p99 | 0.48 / 1.45 / 2.78 ms | 0.48 / 1.42 / 2.72 ms | 0.48 / 1.44 / 2.74 ms |
| Công cụ, mỗi tin nhắn | 8.15 µs | 7.74 µs | 7.89 µs |

Giữ ở tải tối đa trong 600 giây, cùng lệnh đó trên cùng bo mạch ổn định ở 11.4k req/s với p50 là 0.58 ms và p99 là 3.00 ms. Bo mạch chạy với tản nhiệt trần không có làm mát chủ động và giảm xung nhịp dưới tải như vậy, nên đó là con số để lập kế hoạch cho một thiết bị luôn chịu tải.

### Những con số này đo cái gì

**Thông lượng HTTP bao gồm ngăn xếp HTTP.** Đó là điều một máy khách của luồng bạn trải nghiệm, còn các hàng của bộ máy đo bộ lập lịch khi không có I/O nào trên đường đi.

**Một hình dạng luồng, một kích thước tải, một mức đồng thời.** Luồng làm I/O thật, một lần đăng MQTT hay ghi cơ sở dữ liệu, bị I/O chi phối. Những con số này là chi phí riêng của runtime trên một khối lượng công việc.

**Phần đuôi dao động nhiều hơn trung vị.** Khi bão hòa, mọi thứ xếp hàng và hàng đợi quyết định p99. Trung vị là nơi chi phí xử lý một yêu cầu lộ ra.

**Đây là luồng đo.** Kho lưu phía sau dây bền vững và việc ghi thẻ SD được đo ở trang trạng thái bền vững.

## Bộ nhớ

RSS là bộ nhớ thường trú của chính tiến trình, đọc từ `/proc`. `podman stats` báo cái mà kernel tính cho container, có thể thấp hơn nhiều so với cái tiến trình thực sự giữ.
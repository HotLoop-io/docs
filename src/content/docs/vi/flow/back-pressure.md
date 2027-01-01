---
title: "Trần hàng đợi ngăn OOM kill"
description: "Đặt trần cho mọi hàng đợi, chọn điều xảy ra ở trần, và xem trên biểu đồ mọi thông điệp không vừa trước khi nó thành một OOM kill."
---

Lỗi điển hình của một công cụ luồng trên thiết bị biên là một pod phình ra cho đến khi Kubernetes giết nó. Nhật ký nó để lại không giải thích gì cho người đang cầm máy trực. Vì vậy Flow đặt trần ở mọi nơi một thông điệp hay một byte có thể dồn lại. Độ dài hàng đợi, đỉnh cao nhất, lượt gửi bị chặn và số bị bỏ của từng nút là các số liệu bạn có thể vẽ biểu đồ và đặt cảnh báo. Flow cũng đặt giới hạn bộ nhớ Go ở 85 phần trăm giới hạn của container, nên bộ thu gom rác làm việc mạnh hơn khi heap đến gần. Mỗi trần là một quyết định được viết ra và tài liệu hóa trong [khả năng tương thích với Node-RED](/vi/flow/compatibility/), nên không giới hạn nào là điều bất ngờ.

| Thứ có thể tích tụ | Thứ chặn nó lại |
|---|---|
| Hộp thư đến của một nút | Một mức trần (mặc định 1024) và một trong bốn chính sách tràn |
| Hàng đợi trễ và giới hạn tốc độ | Một mức trần; vượt qua thì bị từ chối tới một nút Catch |
| Bộ hẹn giờ của Trigger | Một mức trần |
| Đầu ra của `exec` | Giới hạn theo từng luồng; cắt bớt sẽ gây lỗi |
| Tiến trình `exec` | Một giới hạn đồng thời; vượt qua thì bị từ chối |
| Đọc tệp | Có giới hạn, với chế độ theo dòng và theo khối |
| Nội dung yêu cầu HTTP | Có giới hạn |
| Chờ phản hồi HTTP | Một mã 504 sau thời gian chờ |
| Kết nối và khung TCP | Có biên |
| Hàng đợi gửi WebSocket | Có biên; máy khách chậm sẽ bị ngắt |

Bạn đặt chính sách tràn ở cấp toàn cục và ghi đè theo từng nút:

| Chính sách | Điều gì xảy ra |
|---|---|
| `block` | Bên gửi chờ có chỗ, tối đa `blockTimeout`. Áp lực ngược đi ngược lên phía trên, gần như lúc nào cũng là câu trả lời đúng. |
| `drop-newest` | Tin nhắn đang đến bị loại bỏ. Được đếm và thông báo. |
| `drop-oldest` | Phần đầu hàng đợi bị đẩy đi để lấy chỗ. Được đếm và thông báo. Dành cho "chỉ giá trị đọc mới nhất mới quan trọng". |
| `error` | Việc gửi bị từ chối và được chuyển tới một nút Catch, để luồng tự quyết định. |

Mỗi lần bỏ đều được đếm, đẩy sang trình chỉnh sửa như một sự kiện, và xuất ra thành số liệu để bạn đặt cảnh báo. Khi một giới hạn chạm, bạn biết qua một biểu đồ chứ không phải từ một người vận hành.

## Một nút bận không bao giờ làm chậm phần còn lại của luồng

Mỗi bản thể nút có goroutine riêng và hộp thư đến riêng. Thông điệp giữ thứ tự trong một nút và chạy song song giữa các nút. Một nút Function làm việc thật chiếm một lõi, nên trình chỉnh sửa, API, websocket và mọi luồng khác vẫn tiếp tục chạy.

## Hai nhánh không bao giờ làm hỏng thông điệp của nhau

Khi một đường nối tỏa ra, mỗi nút ở đầu kia nhận bản sao riêng của thông điệp. Hai nhánh đều tưởng mình sở hữu nó cũng không thể làm hỏng nhau. Thứ tự bạn đấu các nhánh không bao giờ thay đổi cách một nhánh anh em hoạt động, nên ở đây không thể có lỗi phụ thuộc thứ tự.

Sao chép một thông điệp nhỏ (một số đọc và một topic) mất từ 411 đến 453 ns và 680 byte. Một chuỗi năm nút chuyển một thông điệp mỗi 1.14 đến 1.40 µs, đã gồm cả sao chép. Sao chép có ý nghĩa với tải nhị phân lớn. Một bộ đệm 1 MiB tốn từ 128 đến 156 µs và thêm một megabyte trên heap cho mỗi bên nhận. Vì vậy các tải nhị phân lớn đi dưới dạng `ImmutableBytes`, dùng chung bộ đệm thay vì sao chép. Cùng thông điệp 1 MiB đó chỉ tốn **từ 250 đến 279 ns và 360 byte.** Các nút tệp và HTTP đã trao tải nhị phân theo cách này, nên bạn có nó mà không cần yêu cầu.

## Bộ đếm luôn đúng khi tải cao và sống sót qua khởi động lại

Ngữ cảnh luồng và ngữ cảnh toàn cục có `get` và `set`, và cả `CompareAndSwap`, `Increment` và `Update`. Hai nhánh cùng đọc, sửa, ghi một bộ đếm sẽ tranh nhau và mất bản cập nhật. Với `Increment` thì không có gì để tranh.

Ngữ cảnh cũng sống sót qua khởi động lại. Ngữ cảnh luồng, toàn cục và nút nằm trong một tệp SQLite trên volume. Mỗi phạm vi được nạp khi dùng lần đầu và ghi trễ. Một bộ đếm hay một chốt trong luồng vẫn ở chỗ bạn để lại khi pod trở về. Các thao tác nguyên tử là cùng một đoạn mã như trước. Các thay đổi được gom thành một lần ghi mỗi ba mươi giây. Một giá trị được đặt về đúng giá trị cũ thì không ghi gì, nên thẻ SD chỉ thấy các thay đổi thật. Dừng êm sẽ ghi tất cả. Một `kill -9` giữ lại mọi thứ đến lô cuối, và `store.context.flushInterval` đặt khoảng đó. Chi tiết, và chi phí đối với một thẻ, nằm trong [docs/durable](/vi/flow/durable-state/).

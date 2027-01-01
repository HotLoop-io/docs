---
title: "Giải pháp thay Node-RED chạy luồng của bạn"
description: "Giải pháp thay Node-RED chạy flows.json của bạn: HotLoop Flow thêm giới hạn cho mọi hàng đợi, bản ghi triển khai, truy vết và màn hình Glass dựng sẵn."
sidebar:
  label: "Từ Node-RED sang Flow"
---

Bạn đã xây nó trong Node-RED và nó chạy tốt. Hãy chạy cùng flows.json đó trong HotLoop Flow. Bạn thấy ngay tại bàn làm việc chỗ nào cần ra tay, trước khi dây chuyền báo cho bạn biết.

## Giải pháp thay Node-RED bạn có thể đưa vào sản xuất

Sự tràn lan của Node-RED đang tốn kém của bạn. HotLoop đưa chính những kết nối đó vào một hệ thống do bạn sở hữu, với 20 trình điều khiển gốc và các màn hình HotLoop Glass. [Thiết lập bản demo miễn phí](https://hotloop.io/free-demo/).

## HMI Node-RED bạn có thể đưa vào sản xuất

Bạn đã dựng xong các luồng, giờ bạn cần một HMI Node-RED chịu được môi trường sản xuất. HotLoop Glass chính là HMI đó. [Thiết lập bản demo miễn phí](https://hotloop.io/free-demo/).

## Giải pháp thay Node-RED giữ nguyên luồng của bạn

Flow đọc flows.json v1 của Node-RED, mảng JSON phẳng nằm sau mọi bản xuất Node-RED và mọi mục trong thư viện luồng. Trỏ nó tới tệp của bạn và nó chạy. Một loại nút mà bản này không biết vẫn còn nguyên mọi thuộc tính sau khi nạp và lưu. Bạn có thể chạy một luồng ở đây rồi trả nó về cho Node-RED sau đó.

Chúng tôi đã chạy 62 luồng ví dụ được ghi sẵn của chính Node-RED qua cả hai runtime. Flow cho kết quả giống Node-RED trên cả 62. Flow liệt kê mọi nút nó sẽ bỏ qua trước khi triển khai, nên mọi bất ngờ đều xảy ra ngay tại bàn làm việc của bạn.

[Đọc hướng dẫn chuyển đổi.](/vi/flow/migrating-from-node-red/)

## HMI Node-RED có sẵn, dùng ngay

HMI Node-RED nghĩa là bạn phải tự dựng màn hình. Các thẻ Glass đến sẵn: đồng hồ đo, xu hướng, nút ghi và danh sách báo động. Một bố cục co gọn từ PC panel đến điện thoại. Mọi lần ghi từ một nút đều đi qua Safe writes, nên màn hình không bao giờ tự ra lệnh cho máy.

[Xem cách Glass hoạt động.](https://hotloop.io/features/#glass)

## 1. Lấy tệp luồng

Flow đọc `flows.json` v1 của Node-RED, mảng JSON phẳng nằm sau mọi bản xuất Node-RED và mọi mục trong thư viện luồng. Nó nạp và lưu từng byte một, nên tệp trong git giữ nguyên khi pod khởi động lại. Đổi một thuộc tính chỉ là một diff một dòng.

## 2. Chạy báo cáo nhập

```bash
hotloop-flow import flows.json
```

Báo cáo liệt kê mọi loại nút trong tệp, kể cả các nút nằm trong luồng con. Nó chia chúng thành được hỗ trợ, hỗ trợ một phần kèm phần thiếu được nêu rõ, và không được hỗ trợ. Một nút trỏ tới nút cấu hình bị thiếu hoặc sai loại sẽ được nêu tên kèm id mà nó đã tìm.

## 3. Đối chiếu các phần thiếu với ma trận tương thích

Mỗi nút nêu rõ nó so với Node-RED thế nào: đầy đủ, một phần, khác biệt hoặc chỉ có ở Flow. Một bài kiểm thử làm hỏng bản build nếu một nút tuyên bố tương thích một phần mà không liệt kê phần còn thiếu. Toàn bộ ma trận là [Khả năng tương thích với Node-RED](/vi/flow/compatibility/).

Những điểm khác biệt là có chủ ý. Mỗi bên nhận trong một fan-out nhận bản sao riêng. Nút `exec` chạy từ danh sách cho phép, không có shell, và các nút tệp bị giới hạn phạm vi. Mọi hàng đợi đều có giới hạn, như [Áp lực ngược, nhìn thấy được](/vi/flow/back-pressure/) giải thích.

## 4. Giữ lại các nút cộng đồng mà nhà máy dựa vào

Flow chạy gốc bằng Go các loại Node-RED cho Modbus, dashboard (được vẽ thành HotLoop Glass), PostgreSQL và email. Mỗi loại giữ nguyên tên kiểu của nó, và một luồng dùng chúng sẽ nạp và chạy mà không cần sửa.

Các nút cộng đồng khác cần Node.js vì chúng là gói npm. Mỗi nút tự thất bại riêng với tên kiểu được nêu, còn phần còn lại của luồng vẫn khởi động. Với những gì bạn tự viết, [plugin WebAssembly có chữ ký](/vi/flow/plugins/) thay thế cho gói npm.

## 5. Mang theo thông tin xác thực và đặt tài khoản quản trị

`flows_cred.json` của Node-RED được nhập ở chế độ chỉ đọc. Mọi thứ đọc theo cách đó sẽ được mã hóa lại bằng mã hóa có xác thực ở lần lưu tiếp theo. Hãy đặt tài khoản quản trị và bí mật thông tin xác thực mà Flow cần trước lần khởi động đầu tiên, như [bắt đầu nhanh](/vi/flow/quick-start/) chỉ rõ.

## 6. Kiểm tra lịch chạy, JSONata và Link Call rồi triển khai

- **Lịch chạy.** Inject dùng crontab kích hoạt đúng phút như Inject của Node-RED. Điều này đã được kiểm tra trên 22 620 lần kích hoạt ở sáu múi giờ, ở cả hai phía của các lần đổi giờ thực tế.
- **JSONata.** Engine riêng của Flow vượt qua 1 673 trong 1 686 ca kiểm thử đã công bố. 13 ca không đạt được ghim trong một bài kiểm thử cùng lý do cho từng ca. `$moment` cho bạn biết nên dùng gì thay thế thay vì thất bại âm thầm.
- **Link Call.** Hoạt động tốt, cùng với chế độ trả về của Link Out.

Sau đó triển khai. Bản triển khai hiển thị thay đổi trên canvas và bằng lời. Nó yêu cầu một ghi chú và giữ một bản ghi mà bạn có thể so sánh và hoàn tác. [Đưa luồng Node-RED của bạn sang](/vi/flow/migrating-from-node-red/) có phiên bản đầy đủ của từng bước. [Cài HotLoop Flow](/vi/flow/install/) để có một runtime đang chạy.

## Câu trả lời cho những câu hỏi người mua hỏi trước tiên

### Giải pháp thay Node-RED tốt nhất cho tự động hóa công nghiệp là gì?

HotLoop Flow giữ nguyên luồng của bạn. Nó chạy cùng flows.json. Nó thêm giới hạn cho mọi hàng đợi, bản ghi cho mỗi lần triển khai, truy vết, phát lại và một nút Function được niêm phong.

### Tôi có thể nhập luồng Node-RED vào HotLoop Flow không?

Có. Flow đọc flows.json phẳng mà mọi bản xuất Node-RED đều dùng và chạy nó. Một tệp được nạp và lưu từng byte một, nên thay đổi một thuộc tính vẫn chỉ là một diff một dòng trong git.

### Có HMI Node-RED nào dùng được ngay không?

Có. HotLoop Glass cung cấp đồng hồ đo, xu hướng, nút ghi và danh sách báo động dưới dạng thẻ dựng sẵn, nên bạn khỏi phải tự dựng màn hình. Mọi lần ghi đều đi qua Safe writes.

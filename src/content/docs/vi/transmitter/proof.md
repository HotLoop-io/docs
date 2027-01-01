---
title: "Bằng chứng: bốn trình đọc độc lập cùng khớp"
description: "Thư viện được xây dựng, chạy và đọc lại bởi bốn trình đọc độc lập như thế nào, và điểm duy nhất mà hai trong số đó khác nhau."
---

Trang này nói về lần chạy 1.0.0. Lần chạy 1.1.0, có dấu thời gian và `.package`, nằm trong [ghi chú phát hành 1.1.0](/vi/releases/transmitter-1-1-0/). Sau đó thư viện đã chạy trên máy thật (2026-11-17).

## Biên dịch sạch: 0 lỗi, 0 cảnh báo

* Thư viện: biên dịch với 0 lỗi và 0 cảnh báo trong ScriptEngine của CODESYS 3.5.22.30 (SP22 Patch 3).
* Ứng dụng mẫu biên dịch với thư viện đã cài mà không có lỗi và không có cảnh báo, sẵn sàng để tải về. Nó nhắm tới thiết bị CODESYS Control for Linux SL (4102, 0000 0005, 4.20.0.0).

## Tải và chạy trên CODESYS Control for Linux SL 4.22.0.0

CODESYS Control for Linux SL 4.22.0.0 tải ứng dụng như một boot project. Nó báo `Application started` và `CODESYS Control ready`. Nó chạy ở chế độ demo vì chưa có giấy phép runtime.

## Bốn trình đọc độc lập đọc mọi giá trị trực tiếp từ đường truyền

Ứng dụng mẫu có hai publisher. Writer group 1 và dataset writer 1 dùng mã hóa Variant (1142 byte). Writer group 2 và dataset writer 2 dùng mã hóa RawData (1144 byte). Mỗi bên có mười bảy trường: mỗi kiểu thư viện hỗ trợ một trường, một mảng REAL 250 phần tử, một mảng INT 4 phần tử và hai bộ đếm.

Bốn bộ đọc độc lập đã đọc nó.

| Bộ đọc | Là gì | Variant | RawData |
|---|---|---|---|
| Một bộ giải mã viết từ đặc tả | chỉ viết từ OPC 10000-14 và 10000-6, đồng thời đọc cùng các biến đó từ máy chủ OPC UA của runtime và so sánh | mọi trường bằng giá trị của PLC, không có khoảng trống trong số thứ tự NetworkMessage và DataSetMessage suốt phiên ghi | giống vậy |
| Một ngăn xếp OPC UA PubSub độc lập | một subscriber có metadata DataSet của 17 trường | cả 15 giá trị được kiểm tra đều bằng nhau, gồm chuỗi, cả hai mảng và TIME | 11 giá trị vô hướng kiểu số bằng nhau. Ngăn xếp đó không đọc chuỗi RawData ở bất kỳ độ dài nào và hoàn toàn không đọc mảng RawData |
| Subscriber UADP của HotLoop core | driver trong HotLoop core 4.19.4 và mọi bản phát hành sau đó, chạy với một runtime đang hoạt động và được cho biết bố cục RawData trong các kiểu DataSet | 21 giá trị được kiểm tra bằng nhau, gồm chuỗi, TIME và các phần tử 0, 1, 124 và 249 của mảng REAL 250 phần tử cùng cả bốn phần tử của mảng INT, và cả hai bộ đếm tăng giữa hai lần đọc cách nhau 3 giây | cùng 21 giá trị và cùng hai bộ đếm. Nhận 62 key frame, không cái nào bị từ chối |
| Bộ giải mã thứ hai | bộ giải mã UADP trong mã bên nhận của chính chúng tôi, chạy trên 222 datagram đã ghi với bố cục của 17 trường | giải mã cả 111 thông điệp, mọi giá trị được kiểm tra đều đúng | giải mã cả 111 thông điệp, mọi giá trị được kiểm tra đều đúng, các mảng có độ dài Int32 và phần đệm |

## Mảng và chuỗi RawData theo đúng văn bản đặc tả

Thư viện này ghi số phần tử dạng Int32 trước mỗi mảng RawData. Nó ghi một chuỗi thành độ dài Int32, các byte của chuỗi, rồi đệm số 0 cho tới MaxStringLength. Đó cũng là cách ngăn xếp tham chiếu của OPC Foundation làm. Cách này theo đúng văn bản đặc tả: OPC 10000-14 7.2.4.5.11 ("xử lý như một kiểu dữ liệu Structure", đệm "tới kích thước tối đa do ArrayDimensions hoặc MaxStringLength chỉ định") cùng OPC 10000-6 5.2.5 ("mảng một chiều được mã hóa thành một chuỗi phần tử, đứng trước là số phần tử được mã hóa thành giá trị Int32").

Subscriber của lõi HotLoop và bộ giải mã thứ hai đều đọc mảng RawData theo cách này, gồm cả độ dài và phần đệm. Cả hai đều giải mã được RawData của thư viện này.

Có một điểm khác so với ngăn xếp tham chiếu: ngăn xếp đó ném ngoại lệ khi chuỗi dài hơn MaxStringLength. Thư viện này cắt chuỗi tại ranh giới ký tự, vì một task PLC không có nơi nào để ném ngoại lệ.

## Những gì cần kiểm tra trên bộ điều khiển của bạn

* Lần chạy thực hiện trên CODESYS Control for Linux SL 4.22.0.0, kiến trúc x86-64. Thư viện là Structured Text, và phần xử lý thứ tự byte cho target big endian đã được viết sẵn. Hãy kiểm tra nó trên bộ điều khiển của bạn.
* Multicast: khối đặt TTL, loopback và giao diện gửi cho một nhóm multicast. Hãy kiểm tra nhóm trên mạng của bạn.
* Khối đếm số lần gửi thất bại và giãn khoảng thử lại khi mạng mất hoặc thiếu địa chỉ. Chương trình vẫn tiếp tục quét.
* Ở chế độ demo, runtime dừng khi hết cửa sổ hai giờ, như CODESYS nêu.

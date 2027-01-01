---
title: "Cài đặt HotLoop Transmitter"
description: "Cài thư viện vào kho thư viện CODESYS, thêm vào dự án và xử lý mọi lỗi khối theo bảng hướng dẫn."
---

Bạn cần CODESYS 3.5 SP22 trở lên và một runtime có target chứa các thành phần SysSocket và SysTimeRtc. Các runtime CODESYS Control cho Linux SL đều có cả hai. SysTimeRtc là mới từ 1.1.0, dùng cho dấu thời gian.

## Cài tất cả trong một lượt bằng CODESYS Installer

Từ 1.1.0, bản phát hành còn kèm `HotLoopTransmitter-1.3.0.package`, bạn tải tại https://hotloop.io/hotloop-transmitter/1.3.0/HotLoopTransmitter-1.3.0.package. Cài bằng CODESYS Installer trong IDE: Tools, CODESYS Installer. Hoặc bỏ qua cửa sổ và dùng dòng lệnh của nó, `PackageManagerCLI.exe --profile="<your profile>" --install=<file>.package --targetProfiles="<your profile>"`. Installer đặt thư viện vào kho thư viện của profile đó, dưới công ty HotLoop. Sau đó chuyển sang bước 3 bên dưới. Gói này là cùng một thư viện với tệp `.library`, đóng trong một ZIP mà Installer đọc được, nên cả hai cách đều cho ra cùng một thư viện.

## Cài từ tệp thư viện, từng bước một

1. Tải `HotLoopTransmitter-1.3.0.library` từ https://hotloop.io/hotloop-transmitter/1.3.0/HotLoopTransmitter-1.3.0.library và đối chiếu với `SHA256SUMS` trong cùng thư mục (`sha256sum -c SHA256SUMS`).
2. Trong IDE CODESYS: Tools, Library Repository, Install, chọn tệp. Giờ nó nằm trong kho dưới tên công ty HotLoop.
3. Trong dự án, mở Library Manager của ứng dụng, Add Library, và chọn HotLoop Transmitter. SysSocket, SysTimeRtc và các thư viện giao diện của chúng đi kèm như phần phụ thuộc và không cần bạn làm gì.
4. Khai báo một `HLTX.FB_HLTX_Publisher`, thêm các trường và gọi nó mỗi chu kỳ (README có ví dụ).
5. Tải xuống bộ điều khiển. Đích phải truy cập được từ mạng của bộ điều khiển; với multicast, các switch của mạng phải chuyển tiếp nhóm đó.

Tệp `.compiled-library` là cùng thư viện nhưng không kèm mã nguồn. Hãy cài tệp này nếu muốn ẩn Structured Text trong Library Manager. Tệp nằm trong cùng thư mục, tên `HotLoopTransmitter-1.3.0.compiled-library`.

Bất kỳ trình lắng nghe UDP nào trên cổng đích cũng cho bạn thấy dữ liệu đến. Một chương trình Go nhỏ là đủ, vì nó lắng nghe trên một cổng hoặc tham gia một nhóm multicast. Nó in mỗi datagram thành một dòng JSON kèm dạng hex.

## Thêm HotLoop Alarms cho báo động của chính PLC

Từ 1.2.0, cùng thư mục còn có `HotLoopAlarms-1.0.0.0.library` và `HotLoopAlarms-1.0.0.0.compiled-library`. Đây là thư viện cho báo động của chính PLC. Cài một trong hai giống như thư viện Transmitter và thêm vào Library Manager của ứng dụng. Dự án cần một Alarm Configuration, và HotLoop 4.23.6 trở lên đọc khối này.

## Xử lý lỗi khối bằng bảng

| `eError` | Ý nghĩa | Cách xử lý |
|---|---|---|
| `NoFields` | chưa thêm trường nào | gọi một phương thức `Add` trước khi bật |
| `BadInterval` | `tPublishingInterval` dưới 1 ms | đặt giá trị |
| `BadAddress` | `sDestination` không phải địa chỉ IPv4 dạng chấm | sửa lại |
| `SocketCreate`, `SocketOption` | runtime từ chối một lệnh gọi socket; `diLastSocketResult` có mã của nó | khối tự thử lại sau `tRetry` |
| `TooBig` | các trường không vừa trong 1472 byte | xuất bản ít hơn, hoặc dùng hai publisher có writer id khác nhau |
| `BadField` | một địa chỉ đã lưu bị xóa | `Clear()` rồi thêm lại các trường |

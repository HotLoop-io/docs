---
title: "Lộ trình của Transmitter"
description: "Những gì HotLoop Transmitter cung cấp hôm nay, từng phiên bản, từ khối xuất bản đầu tiên đến khung delta."
---

Những gì HotLoop Transmitter cung cấp hôm nay, từng phiên bản.

## Phát hành trong 1.3.0

* Dấu thời gian chính xác đến mili giây, từ thời gian độ phân giải cao của đồng hồ. `bHighResTimestamp` chuyển về giây nguyên.
* Trường WSTRING, gửi dưới dạng UTF-8 trong Variant và RawData (`AddWString`).
* Trạng thái theo từng trường, để giá trị Bad được gửi đi là Bad (`SetStatus`).
* Nhiều DataSetMessage trong một NetworkMessage, với mảng Sizes, để một datagram mang được nhiều hơn một writer (`AddDataSet`).
* Data Delta Frame và thông điệp KeepAlive, để giảm số byte của tập dữ liệu gần như đứng yên. Bật bằng thiết lập `bDeltaFrames`.

## Phát hành trong 1.2.0

* HotLoop Alarms (`alarms/`), một thư viện đọc các cảnh báo đang hoạt động, đang chờ và đã xác nhận của trình quản lý cảnh báo CODESYS vào các biến đơn giản và thực hiện xác nhận mà HotLoop ghi ngược lại. Nó đã chạy trên runtime thật 4.22.0.0 và danh sách cảnh báo của HotLoop đã đọc nó.

## Phát hành trong 1.1.0

* Dấu thời gian của DataSetMessage và NetworkMessage lấy từ đồng hồ thời gian thực của PLC, bật theo mặc định; `bTimestamp` tắt chúng.
* Thư viện dưới dạng `.package` của CODESYS, cài bằng CODESYS Installer.

## Phát hành trong 1.0.0

* Một khối publisher, `FB_HLTX_Publisher`: một NetworkMessage mỗi khoảng xuất bản, một DataSetMessage, một Data Key Frame, UADP qua UDP, từ Structured Text trên SysSocket.
* Các kiểu mã hóa trường Variant và RawData.
* Các trường BOOL, SINT, USINT, INT, UINT, DINT, UDINT, LINT, ULINT, REAL, LREAL, STRING và TIME, và mảng của mọi kiểu trừ STRING, ở cả hai kiểu mã hóa.
* Đích unicast và multicast, publisher id, writer group id, dataset writer id, khoảng xuất bản, phiên bản nhóm và phiên bản cấu hình, tất cả đặt làm đầu vào của khối.
* Gửi không chặn, chi phí mỗi lần gọi có giới hạn, bộ đếm số đã gửi, bị từ chối và bị bỏ qua, và một trạng thái lỗi không bao giờ làm ứng dụng bị lỗi.

## Tiếp theo

- **Runtime CODESYS ARM64.** Transmitter sẽ chạy như một ứng dụng trên runtime CODESYS Control for Linux ARM64, tải từ IDE xuống thiết bị arm64.
- **Thêm runtime và CPU của CODESYS.** Bộ xuất bản sẽ chạy trên nhiều runtime và dòng bộ xử lý CODESYS hơn, bên cạnh runtime Control for Linux SL 4.22.0.0 mà nó chạy hôm nay.
- **CPU big-endian.** Transmitter sẽ xuất bản giá trị đúng từ bộ xử lý big-endian.
- **Multicast qua mạng nhà máy.** Bộ xuất bản sẽ gửi tới một nhóm multicast mà bộ nhận trên các máy khác và đoạn mạng khác đọc.
- **Nút của riêng khách hàng.** Transmitter sẽ chạy trên nút PLC của khách hàng, xuất bản giá trị của nhà máy đó tới HotLoop.

---
title: "HotLoop Transmitter: tổng quan"
description: "Đưa giá trị PLC lên mạng dưới dạng OPC UA PubSub (UADP) chỉ với một thư viện CODESYS viết bằng Structured Text, không cần thư viện hay công cụ cấu hình khác."
---

HotLoop Transmitter đưa giá trị PLC lên mạng dưới dạng OPC UA PubSub, theo Phần 14. Đó là một thư viện bạn thả vào dự án CODESYS. Nó là transmitter theo nghĩa vòng đo lường: đặt giá trị quá trình lên đường truyền để bất kỳ thứ gì cũng đọc được.

Thư viện được viết bằng Structured Text trên UDP của `SysSocket`. Nó không cần thư viện nào khác, không cần giấy phép bổ sung và không cần công cụ cấu hình. Bạn thêm thư viện và gọi một khối hàm mỗi chu kỳ. Sau đó, cứ mỗi khoảng phát hành, một UADP NetworkMessage được gửi tới một địa chỉ unicast hoặc một nhóm multicast.

Vài dòng Structured Text là đủ để một PLC CODESYS cấp dữ liệu cho mọi subscriber OPC UA PubSub, kể cả HotLoop. Mỗi thông điệp mang dấu thời gian từ đồng hồ của PLC, và `bTimestamp` tắt nó đi.

## Chạy ngay trong chu kỳ quét của PLC, bằng Structured Text

Thư viện chạy ngay trong chu kỳ quét của PLC, trong runtime IEC 61131-3, và dự án tham chiếu tới nó. Runtime CODESYS chạy Structured Text, nên thư viện được viết bằng chính ngôn ngữ đó. Các bài kiểm thử và công cụ xung quanh (công cụ bắt gói, trình xác minh) viết bằng Go.

## Phát hành những giá trị đầu tiên của bạn trong hai bước

1. Cài `HotLoopTransmitter-1.3.0.library` từ Tools, Library Repository, Install, hoặc cài `HotLoopTransmitter-1.3.0.package` bằng CODESYS Installer. Sau đó thêm vào Library Manager của dự án. [Trang cài đặt](/vi/transmitter/install/) có các bản tải về và chi tiết.
2. Khai báo một publisher, thêm các biến muốn xuất bản một lần lúc khởi động, rồi gọi nó mỗi chu kỳ:

```iecst
PROGRAM PLC_PRG
VAR
    pub : HLTX.FB_HLTX_Publisher;
    bInit : BOOL;
END_VAR

IF NOT bInit THEN
    bInit := TRUE;
    pub.sDestination := '239.0.0.22';        // a unicast host or a multicast group
    pub.uiPort := 4840;
    pub.uiPublisherId := 1;
    pub.uiWriterGroupId := 1;
    pub.uiDataSetWriterId := 1;
    pub.tPublishingInterval := T#100MS;
    pub.AddReal(ADR(GVL.rTemperature));
    pub.AddBool(ADR(GVL.bRunning));
    pub.AddArray(ADR(GVL.aValues), HLTX.E_HLTX_Type.REAL_T, 250);
END_IF
pub.bEnable := TRUE;
pub();
```

[Trang API](/vi/transmitter/api/) liệt kê mọi đầu vào, đầu ra và phương thức. [Trang định dạng gói tin](/vi/transmitter/wire-format/) trình bày gói từng byte một, kèm các mục của đặc tả quy định từng byte.

## Chu kỳ quét của bạn giữ nguyên thời gian

* Không bao giờ chặn. Socket không chặn, và thông điệp được dựng trong một bộ đệm cố định.
* Một lần gọi tốn chi phí dựng một thông điệp, và chỉ tốn ở các chu kỳ có gửi. Trên task 20 ms với hai publisher và bật dấu thời gian, trung bình nó thêm khoảng 9,6 us mỗi chu kỳ. Các chu kỳ có gửi thêm 10 đến 100 us, và chu kỳ dài nhất trong lần chạy là 81 us. Một host bận từng kéo một lần gửi lên đến mili giây. [Trang thời gian](/vi/transmitter/timing/) có các số liệu đo được và giới hạn của chúng.
* Lỗi socket, địa chỉ sai hay danh sách trường quá lớn không bao giờ làm ứng dụng bị lỗi. Khối báo một `eState` và một `eError`, đếm lần thất bại, còn chương trình vẫn tiếp tục quét.
* Mỗi thông điệp vừa trong một gói, tối đa 1472 byte, nên không có gì bị phân mảnh. Danh sách trường không vừa sẽ đưa khối vào `ConfigError` và không gửi gì cả.

## Bằng chứng: đã chạy trên CODESYS Control for Linux và trên máy thật

Đã chạy trên CODESYS Control for Linux SL 4.22.0.0 và trên máy thật (2026-11-17). [Trang thời gian](/vi/transmitter/timing/) và [trang bằng chứng](/vi/transmitter/proof/) cho thấy đã chạy những gì và đọc lại những gì.

Dùng ở nhà máy? [Dùng HotLoop trong doanh nghiệp](/vi/business/) nói về giấy phép và cách liên hệ với chúng tôi.

## Giấy phép

HotLoop Source License Agreement 1.0, giống mọi sản phẩm HotLoop. Theo HotLoop Source License Agreement 1.0, nó miễn phí để dùng và có mã nguồn sẵn có. Mỗi phiên bản chuyển sang AGPL-3.0 trở lên bốn năm sau khi phát hành. Mục 5 cho phép bạn tích hợp thư viện vào dự án PLC của riêng mình rồi giao hoặc bán kết quả đã biên dịch, không bao giờ là chính thư viện. [Trang giấy phép](https://hotloop.io/license/) có toàn văn.

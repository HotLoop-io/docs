---
title: "Chuyển CODESYS WebVisu sang HTML5"
description: "Chuyển CODESYS WebVisu sang HTML5 trong HotLoop: xuất trực quan hóa từ IDE rồi nhập thành màn hình Glass trên cùng các biến của PLC."
sidebar:
  label: "WebVisu sang HotLoop"
---

Người vận hành của bạn đã có một màn hình CODESYS. Đây là cách chuyển CODESYS WebVisu sang HTML5: chạy màn hình đó trong HotLoop, trên bất kỳ trình duyệt nào và ngoài runtime, trên cùng các biến của PLC.

## Trước khi bắt đầu

HotLoop phải đọc được PLC. [HotLoop for CODESYS](/vi/codesys/overview/) làm việc đó qua chính máy chủ OPC UA của runtime, không cài gì vào CODESYS. PLC công bố các biến bằng Symbol Configuration trong IDE, và màn hình đọc chúng theo tên lập trình viên đã đặt.

## 1. Xuất từ IDE

Chọn trực quan hóa trong cây dự án và dùng **Project, Export**, lệnh này ghi ra một tệp `.export`. Đừng dùng **Export PLCopenXML**, vì không có trực quan hóa nào trong đó, và HotLoop sẽ báo như vậy nếu bạn chọn nó. Tệp `.TcVIS` của TwinCAT đi qua cùng bộ chuyển đổi.

## 2. Đọc tệp

Trên màn hình Glass, chọn **Nhập**, chọn tệp `.export` rồi bấm **Đọc tệp**. Trước khi lưu bất cứ thứ gì, nó cho bạn biết:

- trực quan hóa nó tìm thấy, và hỏi chọn cái nào nếu tệp có nhiều cái,
- mọi tag mà màn hình đọc mà bản cài đặt này chưa có,
- **đáng xem lại**: mọi phần tử nó không đặt được lên màn hình, kèm lý do.

## 3. Ánh xạ các biến

Các biến đến dưới dạng `plc/<GVL>.<variable>`. Ánh xạ thiết bị `plc` tới thiết bị HotLoop mà PLC đang nối vào và mọi tag chuyển cùng lúc, hoặc ánh xạ từng tag một.

## 4. Nhập

Không có gì được lưu cho đến khi không còn gì cản đường. Một nút hoặc một giá trị đặt trên tag chưa được đánh dấu là ghi được sẽ bị từ chối, giống như khi dựng, nên màn hình không bao giờ có điều khiển mà cổng ghi sẽ từ chối.

## Bạn nhận được gì

Các ô hiển thị, nhãn, đèn, công tắc, nút, đồng hồ đo, cùng đường ống và bình chứa phía sau đều được chuyển sang, mỗi phần tử đúng vị trí theo pixel và màn hình được vẽ thành một bức tranh co giãn, nên giữ nguyên hình dạng trên bảng treo tường lẫn trên điện thoại. Các biến Invisible và Toggle color trở thành quy tắc trên ký hiệu. [Nhập màn hình CODESYS](/vi/iot/codesys-screen-import/) có bảng đầy đủ và danh sách những gì không chuyển sang, mỗi mục nói trong một dòng lúc nhập và không bao giờ bị bỏ lặng lẽ.

## Sau đó

Mở màn hình, đối chiếu các ô hiển thị với nhà máy, và đặt thẻ giá trị đặt và thẻ nút ở nơi người vận hành mong đợi. Từ đây, một màn hình đã nhập và một màn hình dựng tay là như nhau: nó xuất thành [tệp màn hình](/vi/iot/screen-file/), lưu phiên bản mỗi lần lưu và sang bản cài đặt khác theo cùng cách.

---
title: "Chuyển CODESYS WebVisu sang HTML5"
description: "Chuyển CODESYS WebVisu sang HTML5 trong HotLoop: xuất trực quan hóa từ IDE rồi nhập thành màn hình Glass trên cùng các biến của PLC."
sidebar:
  label: "WebVisu sang HotLoop"
---

Người vận hành của bạn đã có sẵn một màn hình CODESYS. Hãy chuyển CODESYS WebVisu sang HTML5 và chạy màn hình đó trong HotLoop, bên ngoài runtime, trên chính các biến PLC cũ. Nó mở được trên mọi trình duyệt.

## Trước khi bắt đầu: để HotLoop đọc PLC

[HotLoop for CODESYS](/vi/codesys/overview/) đọc PLC qua chính máy chủ OPC UA của runtime, không cài gì vào CODESYS. PLC công bố các biến bằng Symbol Configuration trong IDE. Màn hình đọc chúng theo đúng tên lập trình viên đã đặt.

## 1. Xuất từ IDE

Chọn visualization trong cây dự án và dùng **Project, Export**, lệnh này ghi ra một tệp `.export`. **Export PLCopenXML** không chứa visualization nào, và HotLoop sẽ báo cho bạn nếu bạn chọn mục đó. Tệp `.TcVIS` của TwinCAT đi qua cùng bộ chuyển đổi.

## 2. Đọc tệp và xem những gì sẽ vào trước khi lưu bất cứ thứ gì

Trên màn hình Glass, chọn **Nhập**, chọn tệp `.export` rồi bấm **Đọc tệp**. Trước khi lưu bất cứ thứ gì, nó cho bạn biết:

- trực quan hóa nó tìm thấy, và hỏi chọn cái nào nếu tệp có nhiều cái,
- mọi tag mà màn hình đọc và bản cài đặt này vẫn còn cần,
- **Nên xem qua**: mọi phần tử nó để ngoài màn hình, kèm lý do.

## 3. Ánh xạ các biến PLC sang tag của bạn chỉ trong một bước

Ánh xạ thiết bị `plc` sang thiết bị HotLoop mà PLC của bạn đang kết nối, và mọi tag sẽ chuyển theo. Bạn cũng có thể ánh xạ từng cái một. Các biến đến dưới dạng `plc/<GVL>.<variable>`.

## 4. Nhập khi không còn gì cản trở

Không có gì được lưu khi còn vướng mắc. Nút bấm hay giá trị đặt trên một tag chưa đánh dấu ghi được sẽ bị từ chối, giống như khi biên dịch. Màn hình không bao giờ có điều khiển nào mà cổng ghi sẽ từ chối.

## Bạn nhận được gì: toàn bộ màn hình, đúng vị trí từng pixel

Các chỉ số, nhãn, đèn báo, công tắc, nút bấm, đồng hồ, cùng đường ống và bể chứa phía sau đều được chuyển sang. Mỗi phần tử nằm đúng vị trí từng pixel, và màn hình được vẽ thành một hình duy nhất có thể co giãn. Nó giữ nguyên hình dạng trên bảng treo tường lẫn trên điện thoại. Các biến ẩn hiện và đổi màu chuyển thành quy tắc trên các biểu tượng. [Nhập màn hình CODESYS](/vi/iot/codesys-screen-import/) có bảng đầy đủ và danh sách những gì không chuyển sang. Phần nhập báo từng mục bằng một dòng và không bao giờ lặng lẽ bỏ sót mục nào.

## Rồi mở màn hình và biến nó thành của bạn

Mở màn hình. Đối chiếu các chỉ số với nhà máy, rồi đặt thẻ giá trị đặt và thẻ nút bấm đúng chỗ người vận hành mong đợi. Từ đây, một màn hình nhập vào và một màn hình tự dựng là như nhau. Mỗi màn hình xuất ra được thành [tệp màn hình](/vi/iot/screen-file/) và có thêm một phiên bản sau mỗi lần lưu. Mỗi màn hình chuyển sang một bản cài đặt khác theo cách giống nhau.

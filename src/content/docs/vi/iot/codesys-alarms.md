---
title: "Báo động của PLC CODESYS"
description: "Xem báo động riêng của PLC CODESYS trong danh sách báo động của HotLoop. Xác nhận một báo động trong HotLoop và trình quản lý báo động của PLC nhận được."
---

:::note[Sắp có gì nữa]
Trang này còn nói về một vài thứ mới hơn HotLoop core 4.33.1, bản phát hành mới nhất. Một số phần có thể chưa có trong bản bạn đã cài. [Ghi chú phát hành](/vi/releases/) cho biết cái gì đã thay đổi.
:::

PLC CODESYS của bạn đã biết báo động nào đang hoạt động và báo động nào đang chờ xác nhận. HotLoop đặt chúng vào danh sách báo động của nó cạnh mọi báo động khác, để operator làm việc từ một danh sách. Xác nhận thực hiện trong HotLoop được gửi ngược về trình quản lý báo động của PLC. Thiết bị CODESYS đọc báo động của PLC từ lúc nó kết nối, nên không có gì phải bật. PLC không có báo động nào để đưa thì được để yên.

Dự án CODESYS có thể giữ một Alarm Configuration: nhóm, lớp và báo động theo dõi một biến. Trình quản lý báo động giữ các báo động đang hoạt động, báo động đang chờ xác nhận và báo động đã xác nhận trong khi điều kiện còn đúng.

## Thêm một khối vào dự án và báo động của PLC đến được HotLoop

Dự án cần thư viện HotLoop Alarms (`hotloop-transmitter/alarms`, cài trong kho thư viện CODESYS). Nó cũng cần một khối của thư viện đó:

```iecst
// a global variable list, with the symbol attributes already in the library's block
VAR_GLOBAL
    {attribute 'symbol' := 'readwrite'}
    Alarms : HLAL.FB_HLAL_Alarms;
END_VAR

// PLC_PRG, once per cycle
GVL_HLAL.Alarms(bEnable := TRUE);
```

Thêm danh sách biến toàn cục vào Symbol Configuration, như mọi biến HotLoop đọc. Khối này là client của trình quản lý báo động và đọc các giao diện riêng của trình quản lý báo động. Không có mã sinh tự động nào liên quan, và không cần thư viện kết nối báo động OPC UA. Nó sao chép các báo động đang hoạt động vào một bảng biến thường (`aAlarms`, 64 hàng). Máy chủ OPC UA của runtime xuất bảng đó như mọi bảng khác.

HotLoop tìm khối theo những gì nó chứa, một biến `aAlarms` và một biến `udiAckRequest` trong cùng một đối tượng. Nó tìm dưới các danh sách biến toàn cục và chương trình của ứng dụng. Trong dự án lớn bạn có thể nêu tên khối trong một tùy chọn thiết bị, để việc tìm kiếm không chạy:

```json
{ "alarmSymbol": "GVL_HLAL.Alarms" }
```

## HotLoop tạo một báo động cho mỗi cái và gửi lại xác nhận của bạn

Mỗi giây một lần, bộ đồng bộ báo động hỏi từng thiết bị CODESYS về bảng của nó. Trình điều khiển chỉ đọc nó khi PLC báo có thay đổi (`udiChanges`). Vì vậy PLC yên ắng chỉ tốn hai biến. HotLoop tạo báo động riêng của mình lần đầu tiên thấy từng cái. Nó có điều kiện `plc`, được liệt kê cùng các báo động khác, và được hoãn và thông báo như mọi báo động. Nó được đặt tên từ thông điệp của trình quản lý báo động. Khi dự án không có, nó được đặt tên từ nhóm và số báo động.

| Trình quản lý báo động của PLC báo | HotLoop hiển thị |
|---|---|
| Đang hoạt động (2) | đang hoạt động, chưa xác nhận |
| Đang hoạt động và đã xác nhận (4) | đang hoạt động, đã xác nhận |
| Chờ xác nhận lại (3), hoặc không hoạt động và chưa xác nhận (5) | đã về bình thường, chờ được xác nhận, dù có được xác nhận khi đang hoạt động hay không |
| không có trong bảng | bình thường |

Xác nhận thực hiện trong HotLoop được ghi vào các biến lệnh của khối. Nó có thể đến từ danh sách báo động, nút thông báo hoặc công cụ MCP. Khối thực hiện nó qua trình quản lý báo động. Nó gọi `SetAcknowledge` trên báo động, tìm bằng số nội bộ của nó. Xác nhận hoặc xác nhận đã nhận thực hiện trong PLC đến dưới dạng trạng thái ở trên. Bảng báo động WebVisu là một nơi việc đó xảy ra. HotLoop ghi nó là đã được xác nhận bởi `plc`.

Xác nhận là của operator, nên nó không đi qua Safe writes. Nó cần quyền xác nhận báo động, và các biến lệnh của khối được xuất đọc và ghi trong Symbol Configuration. Nếu không runtime từ chối lệnh ghi, và HotLoop ghi nhật ký vì sao.

Lớp báo động quyết định có những trạng thái nào. Lớp không xác nhận gì đưa báo động về bình thường ngay khi điều kiện của nó hết. Đó là mặc định của lớp tạo bằng tay, nên PLC không có gì để xác nhận. Lớp có phương thức xác nhận (`ACK_REP_ACK`) cho ra các trạng thái ở trên.

## Dấu thời gian ở bất kỳ đơn vị nào đều chuyển thành đúng giờ

Trình quản lý báo động đóng dấu bằng TIMESTAMP của CODESYS, và trợ giúp của nó không nêu đơn vị. Đó là cùng loại số với giờ hệ thống. Runtime 4.22 đóng dấu theo bước 100 nano giây kể từ 1601, như thời gian tệp của Windows. HotLoop đọc đơn vị từ độ lớn của con số. Vì vậy giây, mili giây, micro giây và nano giây kể từ 1970 cũng được đọc.

## Đã chạy với những gì

Một runtime CODESYS Control for Linux SL 4.22.0.0 thật đã chạy hai báo động số trong một lớp có phương thức `ACK_REP_ACK`. Thư viện HotLoop Alarms được cài đặt như khách hàng có nó. Báo động đầu chạy trọn đường đi. HotLoop nâng nó lên khi biến của nó nhảy, và một xác nhận trong HotLoop được đọc lại là đang hoạt động và đã xác nhận trong bảng của PLC. Sau khi đặt lại, HotLoop hiện nó đang chờ xác nhận đã nhận. Một xác nhận đã nhận trong HotLoop làm trống bảng của PLC trong khi HotLoop hiện bình thường. Báo động thứ hai chạy theo thứ tự ngược lại.

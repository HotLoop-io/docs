---
title: "Báo động của PLC CODESYS"
description: "Xem báo động riêng của PLC CODESYS trong danh sách báo động của HotLoop. Xác nhận một báo động trong HotLoop và trình quản lý báo động của PLC nhận được."
---

Một dự án CODESYS có thể có cấu hình báo động: các nhóm và lớp báo động, và các báo động theo dõi một biến. Trình quản lý báo động của PLC giữ các báo động đang hoạt động. Nó giữ những báo động chờ xác nhận. Nó giữ những báo động đã được xác nhận khi điều kiện vẫn còn. HotLoop hiển thị chúng trong danh sách báo động của mình. Một xác nhận làm trong HotLoop sẽ quay lại trình quản lý báo động của PLC. Không có gì cần bật. Thiết bị CODESYS đọc báo động của PLC từ lúc được kết nối. PLC không có báo động nào để cho thì được để yên.

## PLC cần gì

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

Thêm danh sách biến toàn cục vào cấu hình ký hiệu, như mọi biến mà HotLoop đọc. Khối này là một máy khách của trình quản lý báo động. Nó đọc các giao diện riêng của trình quản lý, nên không có mã sinh ra. Không cần thư viện kết nối báo động OPC UA. Nó sao chép các báo động đang hoạt động của trình quản lý vào một bảng biến đơn giản (`aAlarms`, 64 hàng). Máy chủ OPC UA của runtime xuất bảng đó như mọi bảng khác.

HotLoop tìm khối theo những gì nó chứa: một biến `aAlarms` và một biến `udiAckRequest` trong cùng một đối tượng. Nó tìm dưới các danh sách biến toàn cục và chương trình của ứng dụng. Một tùy chọn của thiết bị đặt tên nó khi dự án lớn đến mức không nên chạy tìm kiếm:

```json
{ "alarmSymbol": "GVL_HLAL.Alarms" }
```

## HotLoop làm gì với chúng

Mỗi giây một lần, bộ đồng bộ báo động yêu cầu từng thiết bị CODESYS gửi bảng của nó. Trình điều khiển chỉ đọc bảng khi PLC báo nó đã đổi (`udiChanges`). Nên một PLC yên tĩnh tốn hai biến. Với mỗi báo động, HotLoop tạo báo động riêng của mình lần đầu nó thấy. Nó có điều kiện `plc`, nằm cùng danh sách với các báo động khác, có thể hoãn và thông báo như mọi báo động. Nó được đặt tên theo thông điệp của trình quản lý báo động. Khi dự án không có, nó được đặt tên theo nhóm và số báo động.

| Trình quản lý báo động của PLC báo | HotLoop hiển thị |
|---|---|
| Đang hoạt động (2) | đang hoạt động, chưa xác nhận |
| Đang hoạt động và đã xác nhận (4) | đang hoạt động, đã xác nhận |
| Chờ xác nhận lại (3), hoặc không hoạt động và chưa xác nhận (5) | đã về bình thường, chờ được xác nhận, dù có được xác nhận khi đang hoạt động hay không |
| không có trong bảng | bình thường |

Một xác nhận làm trong HotLoop được ghi vào các biến lệnh của khối. Điều đó gồm danh sách báo động, nút trong thông báo và công cụ MCP. Khối thực hiện nó qua trình quản lý báo động: `SetAcknowledge` trên báo động, tìm theo số nội bộ của nó. Một xác nhận hoặc phê duyệt làm trong PLC (bảng báo động WebVisu) đi theo chiều ngược lại. Nó đến như trạng thái ở trên, và HotLoop ghi nhận là đã xác nhận bởi `plc`.

Xác nhận là việc của người vận hành, nên nó không đi qua Safe writes. Nó cần quyền xác nhận báo động. Nó cũng cần các biến lệnh của khối được xuất ở chế độ đọc và ghi trong cấu hình ký hiệu. Nếu không, runtime từ chối việc ghi và HotLoop ghi lại lý do.

Lớp báo động quyết định những trạng thái nào tồn tại. Một lớp không xác nhận gì đưa báo động về bình thường ngay khi điều kiện hết. Đó là mặc định của lớp tạo thủ công. Trong PLC không có gì để xác nhận. Một lớp có phương thức xác nhận (`ACK_REP_ACK` khi thử nghiệm) cho các trạng thái ở trên.

## Thời gian

Trình quản lý báo động đóng dấu bằng CODESYS TIMESTAMP. Trợ giúp của nó nói đó là cùng loại số với giờ hệ thống, và không cho biết đơn vị. Một runtime 4.22 đóng dấu theo bước 100 nano giây từ năm 1601, như giờ tệp của Windows. HotLoop đọc đơn vị từ kích thước của con số. Nên giây, mili giây, micro giây và nano giây từ năm 1970 cũng được đọc.

## Đã chạy với những gì

Một runtime thật CODESYS Control for Linux SL 4.22.0.0 với cấu hình báo động gồm hai báo động số. Nó có một lớp báo động với phương thức `ACK_REP_ACK`. Thư viện HotLoop Alarms được cài như khách hàng có. Báo động đầu tiên chạy trọn đường. HotLoop nâng nó lên khi biến của nó kích hoạt. Một xác nhận trong HotLoop được đọc lại là đang hoạt động và đã xác nhận trong bảng của PLC. Sau khi đặt lại, HotLoop hiển thị nó đang chờ xác nhận lại. Một lần xác nhận lại trong HotLoop làm trống bảng của PLC, và HotLoop hiển thị bình thường. Báo động thứ hai chạy theo thứ tự ngược lại.

---
title: "HotLoop for CODESYS: màn hình cạnh PLC"
description: "Cho PLC CODESYS màn hình, báo động và lịch sử cạnh runtime, đọc qua máy chủ OPC UA của chính nó, không cài gì vào CODESYS."
sidebar:
  label: "Tổng quan"
---

Người vận hành của bạn cần một màn hình, và PLC không cần tải gì xuống để đưa nó cho họ. HotLoop for CODESYS là HotLoop chạy trên cùng nút với một runtime CODESYS. Nó đọc các biến của PLC qua chính máy chủ OPC UA của runtime. Nó đặt chúng lên màn hình cho PC bảng điều khiển, điện thoại hoặc một bức tường. Nó phát báo động trên chúng và giữ lịch sử. Không cài gì vào CODESYS và không có gì ghi vào PLC. Đó là màn hình mà bạn sẽ phải dựng trong CODESYS WebVisu, được vẽ bên ngoài runtime. Người vận hành có màn hình mà không phải tải gì xuống PLC, và PLC có thêm một đôi mắt thứ hai không phụ thuộc vào bất cứ thứ gì khác trên nút.

Đây là một trong tám sản phẩm HotLoop, với dòng phát hành riêng. Chart mới nhất là {{codesys}}, công bố ngày 2026-12-20. Bên dưới là HotLoop Edge, nên mọi điều trên [các trang Edge](/vi/edge/overview/) cũng đúng ở đây.

![Màn hình Glass Line 2: bốn thẻ giá trị, một đồng hồ, xu hướng mười lăm phút và danh sách cảnh báo](/codesys/screen.png)
![Cùng màn hình, ở chế độ tối](/codesys/screen-dark.png)

Các màn hình này lấy từ một lần chạy thật: giao diện mặc định của HotLoop đọc một runtime CODESYS Control for Linux SL 4.22.0.0. Chương trình PLC là bản demo của HotLoop, nên các con số là của bản demo. [Hồ sơ](/vi/codesys/profile/) cung cấp các nhãn (Line 2, Mixer temperature, Riverside Bottling).

## Ba phần cho bạn một màn hình chạy được

| Phần | Là gì | Nằm ở đâu |
|---|---|---|
| Chart `hotloop-codesys` | Lớp bọc quanh `hotloop-edge` với mặc định cho runtime trên một nút: SQLite, một replica và bật mọi tính năng của HotLoop Edge. Mọi bản sửa chart của HotLoop đều đến được đây. | `{{codesysChartRepo}}` |
| Provisioner | Một tệp nhị phân Go tĩnh áp hồ sơ vào HotLoop và giữ cho nó đúng. Nó không giữ hồ sơ nào. | `ghcr.io/hotloop-io/hotloop-provision` |
| Hồ sơ | Một tệp JSON: thiết bị, các biến cần giữ, các cảnh báo và một màn hình. Đầu vào duy nhất bạn cung cấp. | Một Secret trong namespace của bản cài, [mô tả tại đây](/vi/codesys/profile/) |

## Đọc mọi biến theo đúng tên người lập trình đã đặt

CODESYS chỉ ghi tài liệu một cách để bên thứ ba đọc các biến của bộ điều khiển, đó là chính máy chủ OPC UA của runtime. PLC công bố những gì bạn muốn xem bằng một Symbol Configuration trong IDE. HotLoop đọc các biến đó theo tên người lập trình đã đặt, như `Application.GVL_Line.rTemp`, chứ không theo id nút. Symbol Configuration là thay đổi duy nhất trong dự án PLC. Giao thức kênh của CODESYS Gateway không được ghi tài liệu cho bên thứ ba, nên HotLoop dùng OPC UA.

Bộ kết nối CODESYS của lõi HotLoop thực hiện việc đọc. Nó là trình điều khiển OPC UA cộng với những gì một PLC CODESYS cần thêm. Nó khám phá những gì ứng dụng xuất ra và các kiểu dữ liệu nó có, và duyệt qua mảng và cấu trúc thành một điểm cho mỗi trường. Nó tự kết nối lại sau khi khởi động lại hoặc tải xuống, và cắt mọi yêu cầu theo các giới hạn runtime công bố. [Trang giao thức](/vi/iot/protocols/) có tham chiếu của bộ kết nối từ HotLoop 4.19.4 trở đi, và nói bộ kết nối đã được kiểm chứng với những gì và chưa với những gì.

## Trình cấp phát giữ màn hình của bạn luôn đúng

Khi cả HotLoop và runtime của chính nút đều trả lời, trình cấp phát thiết lập thiết bị, biến, báo động và màn hình của hồ sơ, rồi xem lại mỗi năm phút. Một biến PLC có thêm từ đó được bổ sung, còn một biến PLC không còn sẽ đọc là xấu kèm lý do của máy chủ. Màn hình và báo động được tạo nếu thiếu. Chúng chỉ bị thay khi `revision` của hồ sơ cao hơn bản đã tạo ra chúng, nên một thay đổi do người làm được giữ cho đến khi có hồ sơ mới hơn.

## Chỉ đọc theo thiết kế, không thêm gì vào runtime

- **PLC của bạn vẫn chỉ đọc.** Mọi tag mà trình cấp phát thiết lập đều chỉ đọc, và hồ sơ không đánh dấu tag nào là ghi được. Khi một người kích hoạt một tag về sau, cả [cổng ghi](/vi/gateway/write-gate/) lẫn quyền ký hiệu của chính PLC đều có tiếng nói.
- **Runtime vẫn nguyên vẹn.** HotLoop không thêm thư viện, tác vụ hay agent nào.
- **Nút của bạn vẫn nhẹ.** HotLoop dùng SQLite trên bộ nhớ của chính nút với một bản sao, nên không có pod cơ sở dữ liệu.
- **Màn hình của bạn sống sót khi mất liên kết.** Cả hai pod đều chịu được một nút không truy cập được hoặc chưa sẵn sàng mà không giới hạn thời gian, và các dung sai nằm trong chart. [Hiện trạng](/vi/codesys/where-it-stands/) nói những gì đã chạy trên một nút thật.

## Đặt màn hình cạnh PLC của bạn ngay hôm nay

HotLoop nằm cạnh runtime và đọc nó qua máy chủ OPC UA của chính nó. Dự án PLC của bạn chỉ thay đổi bởi Symbol Configuration. [Cài HotLoop for CODESYS](/vi/codesys/install/), đọc xem một [hồ sơ](/vi/codesys/profile/) chứa gì, hoặc xem [hiện trạng](/vi/codesys/where-it-stands/) và [lộ trình](/vi/codesys/roadmap/). Bạn chạy nó ở một nhà máy? [Dùng HotLoop trong doanh nghiệp](/vi/business/) nói về cấp phép và cách liên hệ chúng tôi.

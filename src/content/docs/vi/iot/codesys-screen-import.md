---
title: "Nhập màn hình CODESYS"
description: "Xuất một trực quan hóa CODESYS từ IDE và nhập nó thành màn hình HotLoop trên các biến của PLC, với các phần tử không đặt được liệt kê trước tiên."
---

:::note[Sắp có gì nữa]
Trang này còn nói về một vài thứ mới hơn HotLoop core 4.33.1, bản phát hành mới nhất. Một số phần có thể chưa có trong bản bạn đã cài. [Ghi chú phát hành](/vi/releases/) cho biết cái gì đã thay đổi.
:::

Operator của bạn đã biết màn hình CODESYS của họ, nên nó đi cùng bạn. Xuất nó từ IDE và nhập vào HotLoop. Nó mở ra như màn hình HotLoop trên các biến của cùng PLC. Đây là đường rời WebVisu. PLC tiếp tục chạy chương trình của nó trong khi HotLoop đọc nó qua kết nối OPC UA, và màn hình là của HotLoop. HotLoop for CODESYS chạy Edge, nên đây cũng là cách nhập của nó.

## Xuất màn hình, nhập tệp, và đọc những gì nó tìm thấy trước khi lưu bất cứ gì

Trong CODESYS IDE, chọn visualization trong cây dự án và dùng **Project, Export**. Đó là xuất gốc của CODESYS, một tệp `.export`. Hãy bỏ qua **Export PLCopenXML**, vì tệp đó không có visualization. HotLoop nói vậy nếu bạn chọn nó.

Trên màn hình Glass, chọn **Import**, chọn tệp `.export`, và chọn **Read the file**. Nó cho bạn biết:

* trực quan hóa mà nó tìm thấy (tệp có nhiều trực quan hóa sẽ hỏi bạn chọn cái nào),
* mọi tag mà màn hình đọc mà bản cài này không có. Các biến đến dưới dạng `plc/<GVL>.<variable>`, nên hãy ánh xạ thiết bị `plc` tới thiết bị HotLoop và mọi tag chuyển cùng lúc. Bạn có thể ánh xạ từng tag một thay vào đó,
* **worth a look**: mọi phần tử nó không đặt lên màn hình, kèm lý do, trước khi bất cứ gì được lưu.

Không gì được lưu cho đến khi không còn gì cản. Việc nhập cần `dashboards.write`. Nút hoặc setpoint trên tag không ghi được bị từ chối, như khi dựng. Vì vậy màn hình không bao giờ có điều khiển mà cổng sẽ từ chối.

Qua API đó là `POST /api/dashboards/import`. Gửi `codesys` (nội dung tệp) thay cho `file`, và `visualization` để nêu tên một trong nhiều cái:

```json
{"codesys": "<ExportFile>...", "visualization": "Overview", "dryRun": true,
 "remap": {"devices": {"plc": "line-3"}}}
```

Báo cáo có `problems`, `warnings` và `remapped` thông thường. Nó thêm một `conversion` với `mapped` (mỗi phần tử và nó đã thành gì) và `unmapped` (mỗi phần tử và vì sao không).

## Mỗi phần tử giữ vị trí của nó, và phần lớn hộp công cụ chuyển sang

| Phần tử CODESYS | Trong HotLoop |
|---|---|
| Hình chữ nhật, hình chữ nhật bo góc, hình elip có chữ và một biến (`Temperature: %2.1f C`) | một ô hiển thị: tag của biến, chữ đứng trước làm chú thích, chữ đứng sau làm đơn vị, số thập phân lấy từ định dạng |
| Giống như trên với chữ và không có biến | một nhãn |
| Đèn | một đèn, sáng theo biến và tô bằng màu riêng của đèn (đỏ là sự cố, vàng là cảnh báo, xanh dương là thông tin, màu khác là đèn chạy). `NOT x` đọc tag theo chiều ngược lại |
| Đồng hồ đo, biến trở | một ô hiển thị của biến. Một núm xoay từng đặt giá trị còn có thêm thẻ giá trị đặt với thang chia của mặt số làm giới hạn |
| Công tắc bập bênh, công tắc gạt, nút nhấn | một đèn hiển thị trạng thái và một thẻ nút: bật và tắt cho công tắc gạt, một giá trị duy nhất cho một lần chạm |
| Đa giác, đường gấp khúc và các hình không có chữ và không có biến (đường ống, bình chứa, khung) | hình nền phía sau các biểu tượng, vẽ từ các điểm và màu của chúng |
| Nhóm | các thành viên của nó, đặt từ góc của nhóm |
| Biến **Invisible** của một phần tử (`bInvisible`), hoặc của nhóm của nó | một quy tắc `show` trên ký hiệu: nó chỉ được vẽ khi biến cho biết phần tử sẽ hiển thị (`NOT x` đảo lại) |
| Biến **Toggle color** của một phần tử | một quy tắc `colors` trên ký hiệu: khi biến bật, nó được tô bằng tông gần nhất với màu báo động riêng của phần tử (đỏ là `bad`, vàng và cam là `warn`, xanh dương là `info`, xanh lá là `ok`; một phần tử không có màu báo động riêng là `bad`, vì khung báo động mặc định của CODESYS màu đỏ) |

Mỗi phần tử giữ vị trí pixel của nó. Trang là thẻ ký hiệu, vẽ thành một hình được co giãn. Nhờ vậy màn hình giữ hình dạng ở mọi kích cỡ và trên điện thoại.

## Những gì không chuyển sang được liệt kê trong việc nhập, mỗi cái một dòng

Không gì bị bỏ lặng lẽ. Việc nhập liệt kê từng cái sau đây kèm lý do, để bạn biết chính xác cần đặt bằng tay những gì:

* **Phần tử không có ký hiệu HotLoop** được liệt kê kèm lý do, để bạn đặt một thẻ HotLoop cho mỗi cái. Điều đó gồm trace, bảng, slider, phần tử hình ảnh và phần còn lại của hộp công cụ.
* **Biến là một biểu thức** (`Temp * 2`, `a AND b`, một phần tử mảng). HotLoop hiển thị một tag, nên hãy thêm tag cho biểu thức và trỏ một ô hiển thị vào nó.
* **Biến ẩn hoặc biến màu toggle trên hình vẽ vào ảnh nền** (ống, bình, khung). Ảnh là một hình, nên hình vẽ vẫn được vẽ và giữ màu của nó. Việc nhập nói vậy kèm tên biến.
* **Mọi cài đặt khác do giá trị PLC điều khiển** đều được liệt kê. Điều đó gồm biến màu tô, khung hoặc văn bản, chuyển động, nhấp nháy và danh sách văn bản. Ký hiệu được vẽ như cũ, và quy tắc được báo cáo khi biến của nó là biến thường.
* **Đường cong bezier** được vẽ thành các đoạn thẳng giữa các điểm của nó. Phần tử xoay giữ vị trí và được vẽ không xoay.
* **Kích thước trang**, mà bản xuất không có. Trang lớn bằng phần tử ngoài cùng, cộng thêm lề.
* **Chữ dài hơn 40 ký tự** bị cắt, và mặt đồng hồ sang dưới dạng số.

Các kiểu chữ, phông và màu của phong cách CODESYS là của HotLoop: màn hình theo giao diện của HotLoop.

## Cách nó đọc tệp, để không màn hình nào được nhập là đầy đủ khi nó không phải

CODESYS ghi rõ bản xuất gốc tồn tại và là XML. Nó không ghi rõ bên trong tệp có gì. Trình đọc ở đây theo những gì chính IDE viết ra (CODESYS 3.5 SP22, Visualization 4.10). Mỗi phần tử lưu cài đặt của nó dưới dạng danh sách các thành viên được đánh số. Số đó là CRC-32 của đường dẫn thành viên trong mô tả của phần tử, như `m_StaticPosition.iX`.

Các cây phần tử của chính IDE liệt kê mọi đường dẫn cùng id của nó (`ITypeNode.CompletePath` và `CRCIdNumber`). Id của hai biến đến từ đó: 2880254039 cho biến ẩn (`m_pStateVariables..State.bInvisible`), và 1999528970 cho biến màu toggle (`m_pColorVariables..ToggleColor`). Cái đầu là id mà ví dụ Refrigerator của CODESYS lưu `NOT Glob_Var.DoorOpen` của nhóm nó.

Trình đọc được kiểm tra với các giá trị đọc từ bản xuất của chính IDE. Ví dụ Refrigerator của CODESYS, Live_Visu của nó, nhập với 23 trên 27 phần tử được đặt. 4 cái nó báo là các đa giác mà nhóm của chúng bị biến cửa ẩn đi. Chúng ở lại trong ảnh nền, mỗi cái được nêu trong việc nhập kèm lý do. Cài đặt mang biến mà không được đọc sẽ được báo như trên, nên màn hình không bao giờ được nhập là đầy đủ khi nó không phải.

## Kiểm tra số đọc với nhà máy và đặt điều khiển nơi operator mong đợi

Mở màn hình và kiểm tra số đọc với nhà máy. Đặt các thẻ setpoint và nút nơi operator của bạn mong đợi. Màn hình bạn dựng bằng tay và màn hình bạn nhập là cùng một thứ từ đây. Nó xuất ra dưới dạng [tệp màn hình](/vi/iot/screen-file/) và có phiên bản ở mỗi lần lưu. Nó sang bản cài khác theo cùng cách.

## Đưa màn hình TwinCAT .TcVIS sang theo cùng cách

Tệp TwinCAT `.TcVIS` là cùng visualization đó trong XML kho đối tượng của IDE. Nó có cùng các loại phần tử và cùng id thành viên, nên đi qua cùng bộ chuyển đổi. Nó được kiểm tra với ví dụ TwinCAT PackML thật (Beckhoff-USA-Community/PackML_PLC_Example, MIT), với ba màn hình của nó.

- Nút: mọi phép gán thuần trong hành động đầu vào của nút trở thành thẻ nút ghi giá trị đó vào X. Ví dụ là `X := 5`, `X := TRUE` và `X := E_PMLCommand.ePMLCommand_Start`. Chú thích chuyển sang làm nhãn. Đầu vào Toggle được cấu hình trở thành cặp nút, bật và tắt. Mã nhiều hơn một phép gán (điều kiện, lời gọi, số học) được báo cáo kèm văn bản của nó.
- Enum: các thành viên OMAC PackML (`E_PMLCommand`, `E_PMLUnitMode`) đã được biết. Số của chúng lấy từ cấu hình PackML_HMI_Example của Beckhoff và khai báo `E_PMLUnitMode` của SPT-Libraries. Mọi enum khác đi vào `enums` của việc nhập (`{"E_Own.eOwn_Go": 7}`). Thành viên không có số đã biết được ghi bằng tên, và báo cáo nói vậy.
- Biểu thức: biến của đèn báo và biến ẩn có thể so sánh một tag với một số, TRUE, FALSE hoặc một thành viên enum. Các toán tử là `=`, `<>`, `<`, `<=`, `>` và `>=`. Chúng cũng có thể dùng NOT, AND và OR, với dấu ngoặc. Chúng trở thành quy tắc ký hiệu. Xem DASHBOARDS.md cho quy tắc `lit` của đèn báo và các quy tắc `show` và `colors` của ký hiệu, có thể kết hợp quy tắc bằng `all` và `any`. So sánh hai tag, số học và lời gọi được báo cáo kèm phần mà quy tắc không nói được.
- Frame: frame hiển thị một visualization khác, nên hãy gửi các tệp khác của dự án cùng tệp đầu. Trong API đó là `codesysRelated`, và trong hộp thoại bạn chọn nhiều tệp và tệp đầu là màn hình. Visualization của frame được đặt vào frame, và mỗi đầu vào nó nhận được gắn với biến đã đưa cho frame. Vì vậy `HMI` của V_Module trở thành `MAIN.VFFSDemo.Sealer.PackMLBaseModule_HMI`. Frame có visualization không nằm trong các tệp được báo cáo kèm tên.

Bộ PackML (V_Main với V_Module và V_MachineModule) ánh xạ 60 phần tử, và không cái nào bị bỏ lại chưa ánh xạ.

---
title: "Giải pháp thay LabVIEW: nhập VI của bạn"
description: "Giải pháp thay LabVIEW đọc được VI của bạn: nhập VI, chạy bệ thử trên sơ đồ và mở panel trên điện thoại. HotLoop FlowLab miễn phí để bắt đầu."
sidebar:
  label: "Nhập VI LabVIEW"
---

Bạn đã có các chương trình LabVIEW, và FlowLab chạy cùng loại bệ thử đó. Nhập một VI, FlowLab sẽ mở nó và liệt kê những gì có bên trong cùng những gì còn cần bạn ra tay. Bạn bắt đầu từ chính dây nối của VI, không bao giờ từ một trang trắng.

## Làm công việc của LabVIEW trên một nhà máy do bạn sở hữu

Bạn muốn công việc của LabVIEW ngay tại nhà máy. HotLoop tương thích với LabVIEW và làm cùng công việc đó. Nó kết nối máy, giữ lịch sử và đặt một màn hình vào trình duyệt. [Thiết lập bản demo miễn phí](https://hotloop.io/free-demo/).

## Giải pháp thay LabVIEW tư duy theo luồng dữ liệu

Trong một sơ đồ FlowLab, mỗi nút chạy một lần, khi mọi đầu vào đã nối dây đều có giá trị. Hai nút không có dây nối giữa chúng chạy cùng lúc. Bệ thử nghĩ theo cách đó: đọc một thiết bị, phân tích, kiểm tra nó đã ổn định chưa, hiển thị, ghi lại.

Vòng lặp while và for mang một giá trị từ lượt này sang lượt sau. Lỗi đi trên một dây riêng. Thanh chạy cung cấp highlight execution, probe, breakpoint và chạy từng bước. FlowLab có 37 loại nút riêng.

[Mở FlowLab trong tài liệu.](/vi/flow/flowlab/)

## Đưa VI LabVIEW của bạn vào và giữ nguyên dây nối

Nhập một tệp .vi và FlowLab mở nó thành một tab sơ đồ với đúng các dây của VI. Bạn nhận được các hằng số cùng giá trị và mỗi terminal của front panel dưới dạng control hoặc indicator. Các lệnh gọi VI khác đến theo tên, còn vòng lặp và cấu trúc case đến cùng phần thân của chúng.

Cả 425 VI của trình chỉnh sửa biểu tượng NI, giấy phép MIT, đã đi qua bộ đọc. Số dây khớp với bộ đọc tham chiếu độc lập ở từng VI. Một primitive đến dưới dạng một nút có tên, nối ở đúng chỗ cũ. Thay nó bằng nút FlowLab làm cùng việc đó và sơ đồ sẽ chạy. Hộp thoại nhập liệt kê những gì đã sang trước khi thêm bất cứ thứ gì.

[Nhập một VI LabVIEW, từng bước một.](/vi/guides/labview-vi-import/)

## Nhập VI từ trình chỉnh sửa Flow hoặc API quản trị

Trong trình chỉnh sửa Flow, chọn **Nhập** rồi chọn tệp `.vi`. Hộp thoại liệt kê mọi phần còn thiếu, và không có gì được thêm cho đến khi bạn bấm **Nhập**. Đọc một VI không lưu và không triển khai gì cả.

Qua API quản trị, gọi `POST /flows/import-vi` với tên tệp và VI ở dạng base64. Một agent gọi công cụ `import_vi`.

## Xem chính xác những gì được chuyển sang

- Mô tả của VI và phiên bản LabVIEW đã lưu nó.
- Các tên trên front panel, theo thứ tự tệp lưu giữ chúng.
- Sơ đồ khối, dưới dạng tab sơ đồ FlowLab với các dây của chính VI.
- Các hằng số với giá trị đọc theo kiểu, và mỗi terminal của front panel dưới dạng control hoặc indicator.
- Các lệnh gọi VI khác theo tên, vòng lặp và cấu trúc case, và sơ đồ của từng cấu trúc thành một tab riêng.
- Nhãn tự do và chú thích trên sơ đồ.

Kết quả đến dưới dạng các luồng. Một chú thích trên luồng đầu tiên nói rõ tất cả những điều này, nên một VI đã nhập không bao giờ bị nhầm với sơ đồ bạn tự vẽ.

## Phần bạn hoàn thiện bằng tay

LabVIEW đánh số các primitive của nó, và bảng cho biết mỗi số làm gì nằm trong nội bộ LabVIEW. Một primitive đến dưới dạng một nút LabVIEW có tên, nối ở đúng chỗ cũ. Thay nó bằng nút FlowLab làm cùng việc đó và sơ đồ sẽ chạy. Danh sách lỗi nêu tên từng cái.

FlowLab không bao giờ đoán thay vào chỗ đó. Đoán sẽ cho ra những con số trông đúng mà sai, câu trả lời tệ nhất trên một bệ thử.

Lần nào hộp thoại cũng liệt kê những gì bộ đọc để nguyên:

- các thiết lập bên trong nút,
- giá trị mặc định, phạm vi và định dạng của các control trên front panel,
- bố cục của front panel,
- nội dung của các VI mà nó gọi.

Mỗi VI được gọi là một tệp riêng, nên hãy nhập cả nó nữa.

## Bằng chứng: bộ đọc đã chạy trên hơn 425 VI thật

Bộ đọc đã chạy trên cả 425 VI của trình chỉnh sửa biểu tượng NI theo giấy phép MIT, do LabVIEW lưu. Ở từng VI, số dây của nó bằng số tín hiệu mà bộ đọc độc lập pylabview tìm thấy trong cùng tệp. Không có dây nào thiếu nguồn hoặc chủ sở hữu, và không VI nào bị từ chối. [FlowLab](/vi/flow/flowlab/) có phần còn lại của mô hình sơ đồ. [Bắt đầu nhanh với Flow](/vi/flow/quick-start/) cho bạn một runtime để nhập vào.

## Câu trả lời cho những câu hỏi kỹ sư kiểm thử hỏi trước tiên

### Giải pháp thay LabVIEW tốt nhất cho một bệ thử là gì?

HotLoop FlowLab giữ nguyên VI của bạn và vẽ luồng dữ liệu trong trình duyệt. Nó nhập một tệp .vi, chạy trên Linux và ghi một nhật ký TDMS mà bạn mở được bằng chính công cụ của NI.

### FlowLab có mở được VI của LabVIEW không?

Có. Chọn tệp .vi trong hộp thoại Nhập của trình chỉnh sửa Flow. FlowLab đọc các tên trên front panel và sơ đồ khối. Phạm vi này gồm hằng số, terminal, lệnh gọi VI khác, vòng lặp, cấu trúc case và các dây nối giữa chúng. Nó liệt kê những gì đã sang trước khi thêm bất cứ thứ gì.

### Có giải pháp thay LabVIEW miễn phí cho Linux không?

Có. FlowLab chạy trên Linux và mở trong trình duyệt. Dùng HotLoop tại nhà là miễn phí, và trường học, tổ chức phi lợi nhuận, cơ quan nhà nước dùng cũng miễn phí. Dùng cho doanh nghiệp đi qua EmberNET, nơi cũng miễn phí.

---
title: "Đưa quy trình vào và xem cần xử lý gì"
description: "Nhập một quy trình có sẵn vào Cascade và đọc báo cáo về phần nào được chuyển sang và phần nào đến ở trạng thái tắt."
---

Đưa các quy trình bạn đã xây dựng vào Cascade, kèm một báo cáo về những gì đã sang và những gì cần bạn xử lý.

Chạy lệnh này để chuyển đổi một quy trình được xuất dưới dạng JSON từ công cụ khác:

```sh
hotloop-cascade workflows convert export.json -o workflow.yaml --report report.json
```

Nó chuyển sang những gì nó chắc chắn: các bước nó biết và các lần đọc trường trong phần cài đặt của chúng. Mọi thứ còn lại đến ở trạng thái tắt, và cài đặt gốc nằm chờ trong ghi chú. Báo cáo liệt kê từng trường hợp và lý do. Nó không bao giờ biến một biểu thức JavaScript thành phỏng đoán về ý định của nó. Nó không bao giờ mang theo thông tin xác thực, vì bản xuất không có, nên báo cáo cho biết ô nào cần loại nào. Sau đó `workflows import workflow.yaml` sẽ đưa nó vào.

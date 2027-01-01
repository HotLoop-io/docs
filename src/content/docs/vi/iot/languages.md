---
title: "Ngôn ngữ của giao diện web"
description: "Giao diện web có tiếng Anh và mười ba ngôn ngữ nữa, tiếng Ả Rập bố trí từ phải sang trái, chọn trên thanh trên cùng hoặc ở thẻ đăng nhập."
---

Operator đọc màn hình bằng ngôn ngữ của mình mắc ít lỗi hơn ở bảng điều khiển. Giao diện web của HotLoop IoT, Edge và Gateway có tiếng Anh và thêm 13 ngôn ngữ nữa. HotLoop for CODESYS chạy giao diện Edge, nên nó cũng có. Các ngôn ngữ là:

* Tiếng Tây Ban Nha (es), Pháp (fr), Ý (it) và Đức (de).
* Tiếng Na Uy Bokmal (nb), Bulgaria (bg), Hy Lạp (el) và Hàn (ko).
* Tiếng Nhật (ja), Việt (vi), Hindi (hi) và Trung giản thể (zh-Hans).
* Tiếng Ả Rập (ar), bố cục từ phải sang trái.

Chọn một ngôn ngữ trong ô ngôn ngữ ở thanh trên cùng, hoặc ở thẻ đăng nhập. Lựa chọn được lưu trong trình duyệt này. Nếu chưa chọn gì, trang dùng ngôn ngữ đầu tiên trong danh sách của trình duyệt mà HotLoop có, và dùng tiếng Anh nếu không có ngôn ngữ nào khớp. Một ngôn ngữ chỉ xuất hiện trong danh sách chọn khi tệp của nó đã đầy đủ.

Ngôn ngữ đặt nhiều hơn là chữ:

* Mọi chữ trên mọi màn hình.
* Thứ tự và dấu của số, như dấu phẩy thập phân trong tiếng Đức, Pháp và Tây Ban Nha.
* Ngày và giờ, theo đồng hồ 24 giờ.
* Dạng số nhiều. Tiếng Ả Rập có sáu.
* Hướng của trang.

Tên sản phẩm và giao thức (HotLoop, Modbus, OPC UA, MQTT, Sparkplug, CODESYS, UniFi) giữ nguyên như đã viết. Giá trị từ nhà máy được hiển thị như nguyên bản. Điều đó gồm tên tag, tên thiết bị, thông điệp báo động do ai đó gõ và văn bản lỗi do máy chủ gửi về.

## Mọi màn hình đều đầy đủ ở mọi ngôn ngữ trong bộ chọn

* Mỗi màn hình được vẽ từ một thông điệp cho mỗi câu. Một ngôn ngữ không bao giờ là nửa trang chữ của nó và nửa tiếng Anh. Nó chỉ xuất hiện trong bộ chọn khi mọi màn hình đã đầy đủ.
* Số nhiều theo quy tắc Unicode CLDR cho từng ngôn ngữ. "1 device", "2 devices" và sáu dạng của tiếng Ả Rập đều đọc như người bản ngữ mong đợi.
* Số và ngày đến từ định dạng riêng của trình duyệt cho ngôn ngữ bạn chọn. Người đọc Đức thấy 1.234,5 và người đọc Mỹ thấy 1,234.5.
* Đổi ngôn ngữ vẽ lại mọi màn hình cùng lúc, không tải lại, trong khi tiếng Anh tải cùng trang. Mỗi ngôn ngữ khác chỉ được tải khi có người chọn. Nhà máy chạy bằng một ngôn ngữ không bao giờ tải mười hai ngôn ngữ còn lại.
* Bố cục tự quay cho tiếng Ả Rập. Lề, căn lề và khoảng cách đều lật theo ngôn ngữ.

Một bài kiểm thử trình duyệt trong bộ đầy đủ chứng minh điều đó trên trang thật. Nó mở HotLoop ở từng ngôn ngữ với chiều rộng máy tính và điện thoại rồi duyệt mọi màn hình. Nó kiểm tra những điều này:

* Hướng đúng.
* Không gì cuộn ngang.
* Không thông điệp nào hiện như placeholder.
* Số đọc theo cách của ngôn ngữ.
* Lựa chọn còn lại sau khi tải lại.

## Văn bản máy chủ, tài liệu và giá trị chart giữ nguyên lời của chúng

* Văn bản do máy chủ gửi: thông báo lỗi từ API, thông báo và báo động, và CLI. Giao diện hiển thị chúng đúng như khi chúng đến.
* Tài liệu, tên của máy chủ OPC UA, MQTT broker và các giá trị của Helm chart.

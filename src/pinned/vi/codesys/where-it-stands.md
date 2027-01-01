---
title: "HotLoop for CODESYS: chạy thật"
description: "Xem HotLoop for CODESYS đã được chạy với những gì, từ runtime CODESYS trực tiếp trên nút k3s đến bare metal, và những gì đã được công bố."
sidebar:
  label: "Hiện trạng"
---

Trước khi đặt HotLoop cạnh một PLC, bạn muốn biết nó thực sự đã chạy với những gì. Trang này liệt kê những gì đã công bố và những gì đã được chứng minh.

## Tải chart đã công bố và image của trình cấp phát

- **Chart.** `hotloop-codesys` {{codesys}} nằm trong chỉ mục tại `{{codesysChartRepo}}`, công bố ngày 2026-12-20, cùng mọi phiên bản trước đó ở bên cạnh. Nó bao HotLoop {{codesysNeeds}}. [Ghi chú phát hành](/vi/releases/codesys-0-3-5/) nói mỗi chart đã đổi gì, để bạn biết cái gì đã thay đổi trước khi cài {{codesys}}.
- **Image của trình cấp phát.** `ghcr.io/hotloop-io/hotloop-provision` ở 0.3.3 tải về không cần đăng nhập cho amd64 và arm64, và chart chạy nó.
- **Mục trong App Store.** App Store của EmberCORE liệt kê nó, và EmberNET cài nó vào tenant của bạn.

## Nó đã chạy với gì: một runtime thật trên nút k3s

Chart đã chạy trên một nút k3s với các giá trị theo dạng Store. Cùng nút đó chạy một runtime CODESYS Control for Linux SL 4.22.0.0 thật với chương trình demo, và một image HotLoop Edge. Nó đã cho ra tất cả những điều này:

- Thiết bị, các tag của nó (không tag nào ghi được), báo động và màn hình của nó xuất hiện mà không cần bước thủ công nào.
- Mọi giá trị đều đọc tốt và có biến động.
- Các pod quay lại sau khi xóa một pod.
- Khi runtime khởi động lại, bản cài đặt đọc là xấu kèm lý do "runtime của PLC không trả lời". Nó tự trở lại sau khoảng 88 giây.
- Một lần đăng nhập có chữ ký từ bảng điều khiển đã đăng nhập một người với vai trò người vận hành hoặc quản trị viên. Một ứng dụng sai, một tenant sai, một cái hết hạn, một bên phát hành sai và một cái bị giả mạo đều bị từ chối.
- Chart đã xuất bản được kết xuất từ chỉ mục trực tiếp bằng Helm.

Trình điều khiển CODESYS của lõi HotLoop là bộ kết nối bên dưới. Nó đã được kiểm chứng trực tiếp với runtime CODESYS Control for Linux SL 4.22.0.0 cho cả đọc và ghi. Tất cả những điều này cũng đã chạy trên bare metal (2026-11-17).

## Một hồ sơ tạo một màn hình và một hoặc nhiều thiết bị

Một hồ sơ tạo một màn hình, và tạo một thiết bị từ `device` hoặc nhiều thiết bị thuộc bất kỳ giao thức nào từ `devices`. [Lộ trình](/vi/codesys/roadmap/) cho biết điều gì sẽ đến tiếp theo.

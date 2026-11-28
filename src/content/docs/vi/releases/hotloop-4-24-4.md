---
title: "Ghi chú phát hành: HotLoop core 4.24.4"
description: "HotLoop core 4.24.4 có gì mới, điều gì thay đổi khi nâng cấp và nên đọc gì trước khi đụng vào một nhà máy đang chạy."
sidebar:
  label: "4.24.4"
---

Các màn hình bạn dựng trong HotLoop có một cái tên: Glass. Menu ghi Glass, và mọi nhãn, tiêu đề, trạng thái trống và văn bản trợ giúp từng gọi một màn hình là dashboard nay ghi màn hình Glass; nó đọc giống nhau trong cả mười bốn ngôn ngữ, vì Glass là tên sản phẩm và vẫn là Glass ở bất cứ đâu nó được đọc. Chỉ dựng cho amd64; bản dựng đa kiến trúc theo sau ở phiên bản kế tiếp.

## Có gì thay đổi

- **HotLoop Glass.** Mục Dashboards trong menu nay là Glass, cùng các nút Mới, Cài đặt, Xuất và Nhập, các trạng thái trống và văn bản trợ giúp của nó. Những từ xung quanh được dịch đơn giản sang tiếng Tây Ban Nha, Pháp, Ý, Đức, Na Uy, Bulgaria, Hy Lạp, Hàn, Nhật, Việt, Hindi, Trung và Ả Rập. Ứng dụng đã cài trên điện thoại có lối tắt Glass cạnh Báo động. Xem [HotLoop Glass](/vi/iot/dashboards/), trang giữ nguyên tên để mọi liên kết vẫn hoạt động.
- **Các thông báo cũng ghi Glass.** Dòng Logbook cho biết ai đã dựng, lưu, nhập hoặc xóa một màn hình, lý do một nút ghi để lại trong nhật ký kiểm toán (`Glass screen <id> / <card>`), các lỗi mà một lần lưu hay một lần nhập trả về, và mô tả của các công cụ MCP dựng, đổi, xuất và nhập một màn hình đều dùng tên mới. Xem [Truy cập cho tác tử](/vi/iot/mcp/) và [Tệp màn hình](/vi/iot/screen-file/).

## Migration

Không có.

## Thay đổi API

Không có. Không có route, quyền, cài đặt, bảng cơ sở dữ liệu hay tệp màn hình nào thay đổi. `/api/dashboards`, `dashboards.read` và `dashboards.write`, địa chỉ `#dashboards` của màn hình, chủ thể `dashboard:<id>` trong Logbook và định dạng tệp `hotloop-screen` vẫn như cũ, nên mọi script, dấu trang, địa chỉ bảng điều khiển và màn hình đã lưu vẫn hoạt động.

## Nâng cấp từ 4.24.3

Chỉ cần một `helm upgrade`. Không có migration và không có secret mới. Cách diễn đạt của một dòng Logbook hay một lý do kiểm toán được ghi trước khi nâng cấp không đổi; những dòng mới ghi màn hình Glass.

## Những gì chưa được kiểm chứng

- Văn bản màn hình trong mười ba ngôn ngữ khác tiếng Anh theo bảng thuật ngữ chung của HotLoop. Chưa có người bản ngữ của từng ngôn ngữ đọc qua.

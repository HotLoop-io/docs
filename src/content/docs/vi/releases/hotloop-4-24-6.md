---
title: "Ghi chú phát hành: HotLoop core 4.24.6"
description: "HotLoop core 4.24.6 có gì mới, điều gì thay đổi khi nâng cấp và nên đọc gì trước khi đụng vào một nhà máy đang chạy."
sidebar:
  label: "4.24.6"
---

Mỗi tính năng có một tên duy nhất, giống nhau trong menu, trong các màn hình, trong văn bản trợ giúp và trên hotloop.io.

## Có gì thay đổi

- **Mỗi tính năng một tên trong menu.** Alarm management, Automation rules, Rule blueprints, Procedures, Setpoint recipes, Energy monitoring, Equipment entities, Plant tree, Multi-site roll-up, Agent access và The Board. Chế độ xem Discovered của màn hình Devices là Device discovery.
- **Các thành phần bên trong một tính năng cũng dùng cùng một tên.** Một script là một procedure ở mọi nơi bạn chọn, chạy hoặc dựng nó. Một helper là một operator value. Cây thiết bị là plant tree ở bất cứ đâu màn hình nhắc đến nó. Alarm shelving và Alarm paging đặt tên cho hai phần đó trong văn bản trợ giúp, và mọi thao tác ghi đều đi qua Safe writes, cái tên mà cổng ghi dùng để trả lời trong mọi lời nhắc.
- **Dòng nhật ký của người vận hành.** Ghi chú mà phần thiết lập thiết bị để lại khi màn hình Glass đầu tiên của nó không lưu được ghi là màn hình Glass, nơi cuối cùng còn sót từ cũ.
- **OPC UA Services giữ nguyên ở 4840.** Các chart Edge và Gateway công bố máy chủ OPC UA qua Service của bản phát hành và `<release>-opcua` trên `opcuaServer.service.port` (mặc định 4840), với cổng đích đặt trên cổng có tên của container. Chuyển máy chủ sang 4850 trên mạng của nút, bên cạnh một runtime CODESYS đang giữ 4840, không còn làm Task Manager của dashboard trống trơn. Các chú thích về broker trong giá trị chart nay nói rõ broker khởi động mà không có người dùng.
- **Cả mười bốn ngôn ngữ.** Những từ xung quanh mỗi tên được dịch đơn giản sang tiếng Tây Ban Nha, Pháp, Ý, Đức, Na Uy, Bulgaria, Hy Lạp, Hàn, Nhật, Việt, Hindi, Trung và Ả Rập từ bộ thuật ngữ chung của HotLoop. Safe writes vẫn là Safe writes ở mọi ngôn ngữ, cũng như Glass vẫn là Glass.

## Migration

Không có.

## Thay đổi API

Không có. Không có route, quyền, cài đặt, bảng cơ sở dữ liệu, tên công cụ MCP, tệp màn hình hay khóa cấu hình nào thay đổi. `/api/scripts`, `scripts.run`, `/api/equipment`, `call_script`, `script:<id>`, `HOTLOOP_NOTIFY_ENABLED` và phần còn lại vẫn như cũ, nên mọi script, dấu trang, tác tử và tệp đã lưu đều tiếp tục hoạt động.

## Nâng cấp từ 4.24.5

Một lệnh `helm upgrade` bình thường. Không có migration và không có secret mới.

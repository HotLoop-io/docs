---
title: "Ghi chú phát hành: HotLoop core 4.25.0"
description: "HotLoop core 4.25.0 có gì mới, điều gì thay đổi khi nâng cấp và nên đọc gì trước khi đụng vào một nhà máy đang chạy."
sidebar:
  label: "4.25.0"
---

Một dự án Ignition Perspective được chuyển sang thành Glass, với cùng các màn hình, cùng các faceplate và cùng các nút, và các nút ghi được. Các cấp bảo mật quyết định ai được thực hiện thao tác ghi nào trên thiết bị nào, và máy chủ thực thi điều đó. Các bảng Glass có thêm xu hướng, vật liệu chuyển động, biểu ngữ báo động, giao diện sáng và tối và bố cục thật cho điện thoại.

## Có gì thay đổi

- **Nhập từ Perspective.** Một dự án Perspective từ bản sao lưu gateway hoặc từ bản xuất dự án được nhập vào thành các bảng Glass. Mỗi view giữ nguyên bố cục, thành phần, màu sắc, binding, faceplate, popup cùng tham số của chúng, dock, điều hướng và kiểm tra vai trò. Biểu thức và trình xử lý sự kiện Python được chuyển sang đúng như đã viết và chạy trong trang theo cách máy chủ đọc chúng. Các tag mà màn hình ghi được đánh dấu là ghi được, và báo cáo nhập liệt kê mọi thứ chưa ánh xạ được. Không có gì bị bỏ qua trong im lặng. `POST /api/dashboards/import/perspective` và công cụ MCP `perspective_import` là chạy thử, trừ khi bạn chỉ định khác.
- **Thẻ bảng Glass.** Cả một màn hình vận hành trong một thẻ: binding bám theo nhà máy, nút ghi qua Safe writes, popup mở trên màn hình với các tham số do nơi mở đưa vào, dock và điều hướng giữa các bảng.
- **Thành phần và bố cục của bảng.** Một sparkline gắn với tag, vật liệu chảy dọc theo một đường, biểu ngữ báo động theo mức ưu tiên có xác nhận, giao diện bảng sáng và tối, bố cục vẽ riêng cho điện thoại, faceplate cho điện thoại, chữ số có độ rộng đều cho các số thay đổi, và popup cuộn được khi cao hơn màn hình.
- **Cấp bảo mật.** Các cấp có tên mà một người nắm giữ, đặt trong Cài đặt, Người dùng, và các cấp mà một tag yêu cầu để được ghi. Máy chủ kiểm tra mọi thao tác ghi, từ bất kỳ màn hình, máy khách hay token nào, và từ chối bằng `403` kèm các cấp cần có. Quản trị viên đáp ứng mọi cấp, nên không ai mất thao tác ghi mà họ đã có. Việc nhập đặt các cấp từ những chốt chặn mà các màn hình cũ dùng.
- **Nhà máy lớn mở nhanh.** Equipment entities vẽ từng cửa sổ ô một và để tìm kiếm ổn định. Trên một nhà máy có 11.840 tag, Equipment entities và Tags mỗi trang mở trong vòng 15 giây, trong khi trước đây cả hai đều hết thời gian chờ.
- **OPC UA PubSub Security Key Service.** Khóa tự xoay vòng và không ai phải gõ vào. Một Gateway hoặc một Edge trả lời `GetSecurityKeys` qua máy chủ OPC UA của nó, bật theo mặc định, và bên xuất bản và bên đăng ký PubSub của nó theo dịch vụ này hoặc theo dịch vụ khóa của hãng khác.
- **Mảng, cấu trúc và khám phá PubSub.** Bên xuất bản gửi một mảng hoặc một cấu trúc như một trường, dựng từ nhiều tag. Bên đăng ký hỏi bên xuất bản về siêu dữ liệu, endpoint và cấu hình writer, và bên xuất bản trả lời, đã được kiểm chứng với bộ .NET của OPC Foundation.
- **Ghi qua máy chủ OPC UA.** Một máy khách ghi một tag ghi được qua máy chủ OPC UA, thông qua Safe writes, với cùng cơ chế vũ trang và kiểm toán như mọi thao tác ghi khác. Đăng nhập bằng chứng chỉ X.509 được bật theo mặc định trong tệp nhị phân và trong các chart.
- **SNMP set và BACnet WriteProperty.** Một tag đã vũ trang được ghi bằng SNMP set hoặc BACnet WriteProperty qua Safe writes, có mức ưu tiên BACnet và relinquish, đã kiểm chứng trên một tác tử thật và một thiết bị thật.
- **Khôi phục bản sao lưu trên gateway đang chạy.** Quản trị viên khôi phục một bản sao lưu có tên qua API hoặc MCP trong một giao dịch. Một bản sao lưu mà lược đồ không chứa được, hoặc một lỗi giữa chừng, để cơ sở dữ liệu nguyên như cũ.
- **Công tắc dịch vụ trong Cài đặt.** Máy chủ OPC UA, store and forward, broker và sao lưu mỗi thứ có một công tắc trên màn hình cài đặt, ở cả mười bốn ngôn ngữ.
- **UniFi.** HotLoop tắt rồi bật lại cổng switch qua console, cho bất kỳ cổng nào và cho thiết bị lạ mới nhất trên mạng OT. Overview vẽ lượng tải xuống và tải lên của từng WAN. Bộ giám sát OT biết cổng mà một PLC được đặt lần đầu và báo động khi cáp của nó xuất hiện ở cổng khác hoặc switch khác, đã kiểm chứng trên một UDM Pro thật.
- **Service của broker giữ nguyên ở 1883.** Các chart Gateway và Edge công bố broker ở 1883 và 8883 bất kể pod lắng nghe ở cổng nào, nên một pod trên mạng của nút, bên cạnh broker riêng của nút, vẫn giữ mọi máy khách trong cụm hoạt động.

## Migration

- `0031_unifi_known_home`: nơi một máy khách UniFi được giám sát thuộc về.
- `0032_security_levels`: `users.levels` và `tags.write_levels`.

Cả hai chỉ thêm vào. Quay lại 4.24.7 vẫn chạy trên lược đồ mới; đã được kiểm thử đúng như vậy.

## Thay đổi API

- Mới: `POST /api/dashboards/import/perspective`, `GET /api/panels`, `GET /api/panels/compile`, `GET /api/tags/kinds`, `POST /api/backup/{name}/restore`.
- Trường mới: `securityLevels` trên `POST /api/users` và `PUT /api/users/{username}`, trong phản hồi đăng nhập và trong `GET /api/auth/session`. Một `PUT` bỏ qua nó sẽ giữ nguyên các cấp của người đó.
- Trường mới: `writeLevels` trên một tag. Một tag được lưu mà không có nó giữ nguyên các cấp hiện có.
- Từ chối mới: thao tác ghi vào một tag mà người dùng không có đủ cấp sẽ trả lời `403` và nêu các cấp cần có.
- Công cụ MCP mới: `perspective_import`.
- OPC UA: `GetSecurityKeys` trên máy chủ, và ghi vào các tag ghi được.

## Nâng cấp từ 4.24.7

Chỉ cần một `helm upgrade`. Hai migration chạy ở lần khởi động đầu tiên. Không có secret mới.

Hai giá trị mặc định thay đổi. Đăng nhập X.509 trên máy chủ OPC UA được bật (`opcuaServer.allowX509: true`), và một chứng chỉ chỉ đăng nhập với tư cách người dùng mà nó được ánh xạ tới. Service của broker công bố 1883 và 8883 theo tên, bất kể pod lắng nghe ở cổng nào.

---
title: "Nhập bản sao lưu Home Assistant"
description: "Tải bản sao lưu lên, đọc kế hoạch, xác nhận. Tự động hóa, script và cảnh thành quy tắc và script của HotLoop, và mỗi thiết bị khớp với một thực thể."
sidebar:
  badge:
    text: Next release
    variant: caution
---

:::caution[Có trong bản phát hành tiếp theo]
HotLoop core 4.25.7 là bản phát hành mới nhất và chưa có những gì trang này mô tả. Một bản cài 4.25.7 sẽ không khớp với trang này.
:::

Mang ngôi nhà bạn đã xây sang. Tải lên bản sao lưu mà Home Assistant đã tạo, đọc xem HotLoop sẽ làm gì với nó, và xác nhận. Các quy tắc tự động hóa, script và cảnh của bạn sang thành quy tắc và script của HotLoop. Mọi thiết bị mà Home Assistant biết được khớp với thực thể mà HotLoop đã có cho nó.

Đây là việc đọc một tệp. Không có gì trong bản sao lưu được chạy. HotLoop chỉ giữ vài tệp cấu hình cần thiết. Cơ sở dữ liệu recorder và phương tiện trong bản sao lưu bị bỏ qua khi tệp chạy qua.

## Cách thực hiện

1. Trong Home Assistant, tạo một bản sao lưu không có mật khẩu (Settings, System, Backups) và tải về tệp `.tar`.
2. Trước hết hãy trỏ các thiết bị của bạn về HotLoop, để có thứ để khớp. Gửi thiết bị MQTT tới broker của HotLoop ([Khám phá MQTT](/vi/iot/mqtt-discovery/)). Thêm Shelly và camera bằng địa chỉ ([Thiết bị Shelly](/vi/iot/shelly/), [Camera ONVIF](/vi/iot/onvif/)).
3. `POST /api/import/home-assistant` với tệp `.tar` làm nội dung yêu cầu ([API HTTP](/vi/iot/api/)). Không có gì được tạo. Bạn nhận một kế hoạch và một token.
4. Đọc kế hoạch. Mỗi quy tắc, script và cảnh cho biết điều gì sẽ xảy ra với nó.
5. `POST /api/import/home-assistant/{token}` để tạo, với `skip` cho bất cứ gì bạn muốn bỏ qua.

Bạn có thể nhập lại mỗi khi thêm một thiết bị. Lần nhập thứ hai thay thế những gì lần đầu đã tạo và để yên mọi thứ ai đó đã viết tay.

## Cách một thiết bị được khớp

Sổ đăng ký của Home Assistant cấp cho mỗi thực thể một `unique_id`. Thiết bị tự thông báo với broker của HotLoop mang cùng giá trị đó. Nên HotLoop khớp theo nó trước, rồi theo `entity_id` giống nhau. Một quy tắc từng theo dõi `light.kitchen` trong Home Assistant sẽ theo dõi cái mà HotLoop gọi chiếc đèn đó bây giờ.

Một thực thể không khớp được liệt kê kèm việc cần làm. Đưa thiết bị vào qua MQTT, hoặc thêm Shelly hay camera bằng địa chỉ. Với thiết bị Zigbee, Z-Wave, Matter hay Thread, hãy dùng cầu MQTT của nó. Đó là Zigbee2MQTT, Z-Wave JS UI hoặc một cầu Matter.

## Những gì được chuyển sang

| Trong bản sao lưu | Trong HotLoop |
|---|---|
| `automations.yaml` | Một quy tắc, id `ha_<id>`, mô tả bắt đầu bằng "Imported from Home Assistant" |
| `scripts.yaml` | Một script cùng id |
| `scenes.yaml` | Một script, `scene_<name>`, đặt mỗi thực thể về giá trị cảnh đã ghi. Quy tắc bật cảnh sẽ gọi nó |
| Sổ đăng ký thực thể, thiết bị và khu vực | Việc khớp, và khu vực mà hành động "tắt đèn nhà bếp" mở rộng ra |

Trigger: trạng thái (với `from`, `to` và `for`), trạng thái số (một ngưỡng, như một lần vượt qua), giờ đồng hồ. Cũng có mẫu thời gian (giờ và phút), mặt trời có độ lệch, Home Assistant khởi động, chủ đề MQTT và webhook.

Điều kiện: trạng thái, trạng thái số, giờ trong ngày và thứ trong tuần, cùng `and`, `or` và `not` của chúng.

Hành động: một lệnh gọi dịch vụ trên các thực thể, hoặc trên các thực thể của một khu vực thuộc miền đó. Các lệnh gọi `homeassistant.turn_on`, `turn_off` và `toggle` cũng dùng được. Gọi một script theo tên cũng dùng được. `script.turn_on` và `scene.turn_on` cũng vậy. Độ trễ và một điều kiện ở giữa chuỗi cũng dùng được. Lệnh gọi cần một dịch vụ mà thực thể HotLoop thuộc miền đó có.

## Những gì nó không đoán

Một điều HotLoop không thể diễn đạt chính xác sẽ khiến cả mục bị từ chối, và kế hoạch nêu rõ điều đó. Một quy tắc điều khiển thiết bị có thể đến chỉ với một nửa số bước. Nó có thể đến với trigger kích hoạt theo thứ khác với trước. Nó sẽ chạy và làm sai, còn tệ hơn là không đến.

Vì vậy những mục sau là `unsupported`, kèm lý do trong kế hoạch. Mẫu Jinja ở bất cứ đâu (trong điều kiện, giá trị, độ trễ) không được hỗ trợ. `choose`, `if`, `repeat`, `parallel`, `wait_template` và `wait_for_trigger` cũng vậy. Trigger thuộc tính bị loại, trigger thiết bị, vùng, sự kiện, lịch và mẫu cũng vậy. Đích là thiết bị và nhãn cũng bị loại. Bất kỳ khóa nào trên trigger hay điều kiện mà bộ nhập không đọc đều bị loại. Một khóa như `weekday` đổi ý nghĩa của trigger.

Ba trạng thái nữa:

- **waiting**: nó chuyển đổi được, nhưng nêu một thực thể HotLoop chưa có. Thêm thiết bị rồi nhập lại.
- **exists**: HotLoop có một quy tắc hoặc script với id đó mà một lần nhập không tạo. Nó là của bạn và được giữ nguyên.
- **ready**: chính xác, mọi thực thể đều tìm thấy. Xác nhận sẽ tạo nó.

Một quy tắc đến ở trạng thái bật, trừ khi Home Assistant đã tắt nó. Một vài điều khác biệt mà không dừng việc nhập, và kế hoạch ghi trong `notes`. Trigger trạng thái của HotLoop theo trạng thái, không theo thuộc tính. Lịch chạy đúng phút. Webhook nằm ở `/api/webhook/<id>` của HotLoop.

## Bản sao lưu có bảo vệ

Bản sao lưu tạo với mật khẩu thì được mã hóa. Hãy tạo một bản không mật khẩu trong Home Assistant rồi nhập bản đó.

## Quyền

Tạo quy tắc cần `automations.write` và tạo script cần `scripts.write`. Việc nhập cần cả hai, nên là việc của quản trị viên. Mọi quy tắc và script đi qua cùng các kiểm tra như thứ một người lưu. Quy tắc được biên dịch trước. Những gì nó ghi đi qua cổng ghi như mọi quy tắc khác.

Kế hoạch được giữ 30 phút, cho người đã tải lên, và dùng một lần.

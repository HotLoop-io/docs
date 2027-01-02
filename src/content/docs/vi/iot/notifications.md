---
title: "Thông báo báo động"
description: "Gửi báo động tới ntfy, Gotify, Discord, webhook và email, rồi xác nhận ngay trên điện thoại bằng một liên kết có chữ ký, chỉ dùng được một lần."
---

Không ai nhìn màn hình lúc 03:00, nên HotLoop gọi đúng người có thể xử lý. Khi một báo động **phát sinh**, HotLoop gửi thông báo qua mọi kênh đang bật mà ngưỡng ưu tiên của kênh đó báo động đạt tới. Tính năng gọi báo động có từ 4.10.0 và được bật sẵn trong Helm chart từ 4.23.6 (`HOTLOOP_NOTIFY_ENABLED`). Nó không gửi gì cho đến khi bạn đặt đích cho một kênh. Bản triển khai không có ai để gọi thì không có gì phải cấu hình.

## Vì sao chỉ báo động phát sinh mới gọi điện thoại

Bộ máy báo động kích hoạt ở mọi chuyển trạng thái theo ISA-18.2: phát sinh, xóa, xác nhận, hoãn và bỏ hoãn. Gói này lắng nghe tất cả và chỉ hành động ở đúng một trạng thái. Gọi ở mọi chuyển trạng thái sẽ làm điện thoại người vận hành rung khi họ xác nhận báo động của chính mình. Nó lại rung khi báo động được xóa và khi ai đó hoãn nó. Như vậy người ta quen gạt thông báo đi mà không đọc, giống như báo động chập chờn khiến họ quen phớt lờ báo động. Phát sinh là sự kiện duy nhất cần một người không ngồi trước màn hình. Vì thế nó là sự kiện duy nhất gọi.

Lần gọi còn lại duy nhất là leo thang. Không ai xác nhận báo động, và chính sách bảo báo cho người kế tiếp, nên cùng báo động đó đến tay người khác. Xem "Leo thang".

Có một trường hợp trông như bỏ hoãn nhưng thật ra là phát sinh. Nếu điều kiện xuất hiện trong lúc báo động đang bị hoãn, chưa ai được báo. Khi thời gian hoãn kết thúc, do hết hạn hoặc do bạn làm tay, bộ máy ghi nhận bỏ hoãn rồi đến một lần phát sinh. Lần phát sinh đó gọi. Một báo động đã ở trạng thái báo động khi bị hoãn và vẫn còn, quay lại với trạng thái chưa xác nhận mà không có cuộc gọi thứ hai. Nó đã gọi lần đầu rồi.

## Sáu kênh gọi điện thoại mà không cần SDK của nhà cung cấp hay tài khoản trả phí

Có sáu kênh, và đó là toàn bộ danh sách. Xem "Thông báo" trong [lộ trình HotLoop](/vi/roadmap/) để biết chúng tôi không làm gì và vì sao. Kênh nào cũng không cần SDK của nhà cung cấp hay tài khoản trả phí. Tích hợp đám mây là các kết nối đi ra tùy chọn do người vận hành cấu hình, và ứng dụng không bao giờ cần chúng để chạy.

- **ntfy**: thông báo đẩy tới điện thoại với nút **Acknowledge** xác nhận báo động ngay trở lại HotLoop. Miễn phí, và máy chủ có thể chạy trên mạng nhà máy mà không cần internet. Xem "Cài thông báo ntfy với nút Acknowledge".
- **Gotify**: thông báo đẩy miễn phí, tự lưu trữ, chạy không cần internet. Không có nút và không có ứng dụng iPhone, nên nó chỉ gọi chứ không nhận phản hồi. Xem "Cài thông báo Gotify cho nhà máy không có internet".
- **Tin nhắn văn bản**: một SMS qua hệ thống điện thoại EmberNET của bạn (Rung). Mỗi số bạn liệt kê nhận một tin ngắn với mức ưu tiên, tên, nội dung và nguồn của báo động. Không có nút, nên chỉ gọi. Xem "Gửi tin nhắn báo động qua hệ thống điện thoại bạn đang dùng".
- **Discord webhook**: một embed trong kênh Discord, tô màu theo mức ưu tiên, kèm tag, giá trị, giới hạn, khu vực và dây chuyền. Dán một URL là chạy, và báo động Critical có thể ping một vai trò. Không có nút. Xem "Discord gọi một kênh và nhận lượt bấm Acknowledge và Shelve".
- **Discord bot**: cùng tin nhắn đó với nút **Acknowledge** và **Shelve** tác động lên báo động và ghi lại ai đã bấm. Lượt bấm quay về qua kết nối HotLoop mở tới Discord, nên nhà máy không cần địa chỉ công khai. Xem "Discord gọi một kênh và nhận lượt bấm Acknowledge và Shelve".
- **Webhook**: một POST với phần thân JSON riêng của HotLoop tới một URL đã cấu hình. Các trường là `alarmId`, `name`, `priority`, `priorityLabel`, `message`, `deviceId`, `tagName`, `raisedAt` và `event`. `event` là `raised`, hoặc `escalated` khi leo thang. Nó chạy với bất cứ thứ gì nhận JSON bạn gửi, như script của bạn sau một HTTP listener nhỏ, Node-RED, hoặc trigger "catch any webhook" trong một công cụ quy trình. Nếu trỏ vào một topic ntfy, nó gọi với JSON thô làm nội dung, nên hãy dùng kênh ntfy thay thế. Một bản tóm tắt (xem "Giới hạn tốc độ và tóm tắt") có `event` `summary` và danh sách `alarms` nêu tên mọi báo động trong đó.

Webhook không hợp với các dịch vụ muốn phần thân theo dạng riêng của họ. Discord trả 400 vì không có `content` hay `embeds`. Slack, Teams và Google Chat muốn trường văn bản riêng. Pushover muốn các trường `token`, `user` và `message`, còn Events API của PagerDuty muốn `routing_key`, `event_action` và `payload`. Với Discord, hãy dùng các kênh Discord, vì chúng dựng phần thân đúng như Discord cần.

- **Email qua SMTP**: gửi qua relay bạn đang chạy, dù là máy chủ thư của công ty, endpoint SMTP của nhà cung cấp hay relay tự lưu trữ. Không cần API key hay thư viện của nhà cung cấp, chỉ cần một thư văn bản thuần do HotLoop tự dựng. Nhiều điện thoại tự hiện email như thông báo đẩy. Nhiều công cụ gọi cũng nhận địa chỉ cầu nối email sang SMS làm cách liên lạc, nên riêng kênh này đã bao phần lớn việc "gọi điện thoại" mà không phải mua gì.

## Báo động đi đâu: Cài đặt

Kênh nào cũng bật sẵn và nằm yên cho đến khi có nơi để gửi. Kênh đã bật mà chưa có đích không bao giờ chặn HotLoop khởi động, nên nó chờ và nói rõ điều đó. Quản trị viên đặt đích cho từng kênh trong Settings, "Nơi báo động và số đọc được gửi tới":

- URL của webhook
- email relay và người nhận
- máy chủ và topic của ntfy
- máy chủ và token của Gotify
- URL webhook của Discord
- token và kênh của Discord bot
- broker và nhóm Sparkplug của edge publisher

Mỗi kênh cho thấy nó đang làm gì (đang gửi, chờ đích, tắt) và còn thiếu gì.

- Các kênh báo động áp dụng ngay khoảnh khắc cài đặt được lưu: bộ điều phối được dựng lại tại chỗ, những gì các kênh cũ đang giữ lại được gửi đi trước, và kết nối của bot Discord được đóng trước khi mở kết nối mới. **Gửi thử** (`POST /api/notify/test`) khi đó tới được kênh vừa lưu.
- Edge publisher sở hữu một tệp hàng đợi và một nút Sparkplug, nên đích của nó được đọc khi HotLoop khởi động. Màn hình ghi "Saved, applies when HotLoop restarts".
- Những gì lưu ở đó được ưu tiên hơn chart hoặc biến môi trường, vốn chỉ khởi tạo nó. Một giá trị để trống giữ nguyên giá trị đã lưu; Xóa sẽ gỡ nó. Một bí mật (URL webhook, chủ đề ntfy, token, mật khẩu) không bao giờ được hiện lại, chỉ cho biết nó đã được đặt hay chưa, và được niêm phong trong cơ sở dữ liệu khi HotLoop có khóa bí mật.
- Một đích được kiểm tra giống như cách môi trường được kiểm tra khi khởi động, trước khi lưu bất cứ thứ gì, và một đích sai bị từ chối kèm điều gì sai (không bao giờ nêu giá trị).
- Một công tắc cho mỗi kênh tắt hẳn kênh đó: tắt nghĩa là không kênh, không gửi.
- `GET /api/destinations` và `PUT /api/destinations/{kind}` là các route; PUT cần `settings.write`. Xem [HTTP API](/vi/iot/api/).

## Giữ URL của webhook ra khỏi mọi log

Với nhiều bên nhận, URL chính là mật khẩu. Discord đặt token trong đường dẫn (`/api/webhooks/{id}/{token}`), ntfy nhận nó dạng `?auth=`, và Google Chat dạng `?key=` và `?token=`. Ai có URL đều đăng được vào kênh của bạn. Vì vậy khi gửi thất bại, lỗi chỉ nêu scheme và host, không gì khác:

```
webhook request to https://discord.com failed: context deadline exceeded
webhook https://ntfy.example.com returned 401 Unauthorized
```

Cùng đoạn văn bản đó xuất hiện trong log, trong sự kiện kiểm toán và trong phản hồi của `POST /api/notify/test`. Host đủ để biết bên nhận nào hỏng, còn đường dẫn và query không bao giờ rời tiến trình. URL không qua được bước kiểm tra lúc khởi động cũng không được lặp lại trong lỗi đó. Để xem URL, hãy đọc `HOTLOOP_NOTIFY_WEBHOOK_URL` ở nơi bạn đặt nó.

## Cài thông báo ntfy với nút Acknowledge

[ntfy](https://ntfy.sh) là máy chủ thông báo đẩy kiểu publish/subscribe. HotLoop đăng mỗi báo động lên một topic, và ứng dụng ntfy trên điện thoại đăng ký nhận topic đó.

1. Chạy một máy chủ, hoặc dùng ntfy.sh. Trên mạng nhà máy, hãy chạy máy chủ riêng của bạn (`binwiederhier/ntfy`, một container) và khóa nó lại. Đặt `auth-default-access: deny-all`, tạo một người dùng cho HotLoop có quyền ghi topic, và mỗi người một người dùng có quyền đọc. Trên ntfy.sh, hoặc bất kỳ máy chủ nào ai cũng truy cập được, **tên topic chính là mật khẩu**, vì ai đoán ra nó là đọc được báo động của bạn. Hãy đặt tên dài và ngẫu nhiên.
2. Cấp cho HotLoop một access token (`ntfy token add hotloop`) hoặc tên người dùng và mật khẩu của người dùng đó.
3. Đặt `HOTLOOP_PUBLIC_URL` thành địa chỉ mà điện thoại dùng để tới HotLoop, ví dụ `https://hotloop.plant.example`. Thiếu nó, thông báo vẫn đến, nhưng không có nút Acknowledge và không chạm để mở được, vì điện thoại không có nơi nào để gửi cả hai.
4. Cấu hình và khởi động lại:

```
HOTLOOP_NOTIFY_ENABLED=true
HOTLOOP_NOTIFY_NTFY_ENABLED=true
HOTLOOP_NOTIFY_NTFY_URL=https://ntfy.plant.example
HOTLOOP_NOTIFY_NTFY_TOPIC=boiler-house-alarms
HOTLOOP_NOTIFY_NTFY_TOKEN=tk_...
HOTLOOP_PUBLIC_URL=https://hotloop.plant.example
```

5. `POST /api/notify/test` gửi một thông báo thử. Nó không có nút Acknowledge, vì không có báo động nào phía sau để xác nhận.

URL chỉ là máy chủ. Topic nằm trong cài đặt riêng và không bao giờ nằm trong URL. Nhờ vậy HotLoop biết phần nào là bí mật, nên nó không lọt vào bất kỳ lỗi, dòng log hay sự kiện kiểm toán nào.

Nội dung nhận được:

| <span class="sr-only">Chi tiết</span> | <span class="sr-only">Chi tiết</span> |
|---|---|
| Tiêu đề | Tên của báo động |
| Nội dung | Thông điệp của báo động, mức ưu tiên, nơi phát sinh (`device/tag`) và thời điểm phát sinh |
| Ưu tiên | Nghiêm trọng 5 (tối đa: trên Android có thể vượt qua chế độ không làm phiền nếu bạn cho phép), Cao 4, Trung bình 3, Thấp 2 |
| Nhãn | Một emoji theo mức nghiêm trọng và mức ưu tiên bằng chữ, để dễ lướt danh sách trên điện thoại |
| Chạm | Mở danh sách báo động của HotLoop, khi đã đặt `HOTLOOP_PUBLIC_URL` |
| Nút | **Xác nhận**, khi đã đặt `HOTLOOP_PUBLIC_URL`. Xem "Liên kết xác nhận" |

### iPhone và ntfy ở nhà máy không có internet

Android chạy được mà không cần internet. Ứng dụng ntfy giữ kết nối riêng tới máy chủ của bạn và nhận mọi tin ngay lập tức qua Wi-Fi nhà máy.

iPhone cần thêm một bước. Apple chỉ cho thông báo đẩy đi qua máy chủ của chính họ (APNs), và chỉ ntfy.sh nói chuyện được với APNs. Hãy cấu hình máy chủ tự lưu trữ với `upstream-base-url: https://ntfy.sh`. Khi đó nó chuyển một yêu cầu poll tới ntfy.sh mà không kèm nội dung tin, chỉ là "có gì đó vừa đến topic này". ntfy.sh đánh thức điện thoại. Điện thoại lấy tin từ máy chủ của bạn. Ở nhà máy không có internet, iPhone thấy tin ntfy tự lưu trữ khi ứng dụng được mở. Người của bạn có dùng iPhone trong nhà máy tách biệt khỏi internet không? Hãy gọi qua email qua relay, hoặc qua Discord nếu nhà máy truy cập được. Gotify hoàn toàn không có ứng dụng iPhone.

Nút Acknowledge là một yêu cầu từ điện thoại tới `HOTLOOP_PUBLIC_URL`. Điện thoại cần có đường tới địa chỉ đó, qua Wi-Fi nhà máy hoặc VPN của bạn. Nó chạy như nhau trên cả hai nền tảng.

## Cài thông báo Gotify cho nhà máy không có internet

[Gotify](https://gotify.net) là một máy chủ thông báo đẩy nhỏ, tự lưu trữ, có ứng dụng Android. Nó không cần internet và không cần tài khoản ở bất cứ đâu.

1. Chạy `gotify/server` và đăng nhập vào giao diện web của nó.
2. Trong **Apps**, tạo một ứng dụng tên HotLoop. Sao chép token của nó.
3. Cấu hình và khởi động lại:

```
HOTLOOP_NOTIFY_ENABLED=true
HOTLOOP_NOTIFY_GOTIFY_ENABLED=true
HOTLOOP_NOTIFY_GOTIFY_URL=https://gotify.plant.example
HOTLOOP_NOTIFY_GOTIFY_TOKEN=A...
HOTLOOP_PUBLIC_URL=https://hotloop.plant.example
```

Token nằm trong header `X-Gotify-Key`. Nó không bao giờ nằm trong URL dạng `?token=`, vì như vậy nó sẽ rơi vào access log của mọi proxy.

Mức ưu tiên ánh xạ theo cách ứng dụng Android xử lý chúng. Critical 10 và High 8 là mức quan trọng cao, có âm thanh và cửa sổ heads-up bật lên. Medium 5 là thông báo thường có âm thanh, còn Low 2 thì im lặng. Tin nhắn là Markdown, tên báo động in đậm và chi tiết là một danh sách. Văn bản của chính báo động được escape, nên một cái tên có dấu sao vẫn hiển thị đúng là tên đó. Chạm vào nó sẽ mở danh sách báo động của HotLoop khi đã đặt `HOTLOOP_PUBLIC_URL`.

**Xác nhận trong HotLoop.** Thông báo Gotify không có nút hành động, và chúng tôi không giả một nút bằng liên kết xác nhận qua GET thường. Trình xem trước liên kết và trình quét bảo mật tự mở liên kết. Một con bot không bao giờ được xác nhận báo động. Ngoài ra Gotify **không có ứng dụng iPhone**.

## Gửi tin nhắn báo động qua hệ thống điện thoại bạn đang dùng

HotLoop gửi tin nhắn qua Rung, hệ thống điện thoại bạn đang dùng, và không bao giờ tự nói chuyện với nhà mạng. Trong **Settings > Nơi báo động và số đọc được gửi tới**, mở **Tin nhắn văn bản** và nhập ba thứ:

- **Endpoint hệ thống điện thoại**: endpoint nhận tin nhắn của Rung bạn. Trên EmberNET, một pod không có DNS cho tên Flux, nên HotLoop chạy đường hầm Flux của EmberNET bên cạnh ứng dụng (sidecar Flux của chart, bật sẵn, khởi động khi Store đã tạo danh tính Flux của bản phát hành). Bản cài không có danh tính đó vẫn khởi động và chạy như mọi khi, không có đường hầm và không có tin nhắn.
- **Token**: token Rung cấp cho bản triển khai này. Nó là bí mật và không bao giờ hiện lại.
- **Số điện thoại**: phân tách bằng dấu phẩy, Mỹ hoặc Canada, viết kiểu nào cũng được (`216-555-0100`, `+1 216 555 0100`).

Mỗi báo động bằng hoặc cao hơn mức ưu tiên của kênh (mặc định High) thành một tin nhắn tới mọi số. Ví dụ là `Critical: Battery voltage very low, Battery at 41.20 V, below 42 V (shunt/battery_voltage)`. Một tin nhắn bị cắt ở 450 ký tự, và bản tóm tắt nêu tên ba báo động đầu rồi đếm phần còn lại. Một số bị Rung từ chối không làm chậm các số khác. Lỗi cho biết bao nhiêu số thất bại và không bao giờ nói số nào. Chart nhận cùng các cài đặt đó dưới `notify.sms` (`url`, `token` hoặc `existingSecret`, `to`, `minPriority`). Môi trường nhận chúng dưới dạng `HOTLOOP_NOTIFY_SMS_URL`, `_TOKEN`, `_TO`, `_MIN_PRIORITY` và `_ENABLED`.

## Discord gọi một kênh và nhận lượt bấm Acknowledge và Shelve

Discord có hai cách dùng. Webhook là một máy nhắn tin, nên bạn dán một URL và báo động rơi vào một kênh. Bot là hai chiều: gửi cùng các tin nhắn đó cộng thêm nút **Acknowledge** và **Shelve**, và nhật ký kiểm toán ghi người nào đã bấm. Cả hai cần nhà máy truy cập được Discord qua internet. Nghĩa là HTTPS đi ra tới `discord.com` và, với bot, một WebSocket tới `*.discord.gg`. Không cái nào cần Discord truy cập vào nhà máy.

### Những gì đến kênh Discord

| <span class="sr-only">Chi tiết</span> | <span class="sr-only">Chi tiết</span> |
|---|---|
| Văn bản | `[Critical] Boiler Trip`, đó là nội dung thông báo đẩy trên điện thoại hiển thị. Với báo động nghiêm trọng, phía trước có thêm lời nhắc vai trò đã cấu hình |
| Tiêu đề embed | Giống như trên, liên kết tới danh sách báo động của HotLoop khi đã đặt `HOTLOOP_PUBLIC_URL` |
| Màu | Nghiêm trọng màu đỏ, Cao màu cam, Trung bình màu vàng, Thấp màu xanh dương |
| Mô tả | Thông điệp của báo động |
| Trường | Tag (`device/tag`), Giá trị (số đo gây ra báo động), Giới hạn (`hi 90`, lấy từ định nghĩa), Khu vực / Dây chuyền (lấy từ thiết bị), Phát sinh (theo múi giờ của từng người đọc) |
| Chân trang | `HotLoop | <HOTLOOP_PLANT_NAME>`, để máy chủ có nhiều nhà máy phân biệt được từng nhà máy (chỉ `HotLoop` khi chưa đặt tên nhà máy) |
| Nút (chỉ bot) | Xác nhận, Hoãn 1 giờ, Mở trong HotLoop |

Một đợt báo động dồn dập được gộp thành bản tóm tắt, giống như mọi kênh khác. Năm tin đầu được gửi đi. Sau đó một tin liệt kê phần còn lại, kèm số lượng những cái khác để con số không bao giờ bị cắt.

Discord từ chối tin quá dài: 2000 ký tự nội dung, 256 ký tự tiêu đề, 4096 ký tự mô tả, 25 trường và tổng cộng 6000. Tin bị từ chối là một cuộc gọi không bao giờ đi ra. Vì vậy HotLoop cắt cho vừa ở ranh giới ký tự và đánh dấu chỗ cắt bằng `...`.

### Không ai bị nhắc nhầm

Mọi tin nhắn đi ra với `allowed_mentions: {"parse": []}`. Thiếu nó, Discord ping bất cứ thứ gì nội dung nhắc tới, nên một báo động có ai đó đặt tên "@everyone tank overflow" sẽ đánh thức cả máy chủ. Có nó, không gì trong nội dung ping được ai. Ngoại lệ duy nhất là vai trò bạn cấu hình cho Critical (`..._CRITICAL_ROLE`). Đó là lần nhắc duy nhất được phép, và chỉ với báo động Critical hoặc bản tóm tắt có chứa một cái. Thông báo thử không bao giờ ping. Văn bản của chính báo động cũng được escape Markdown. Một cái tên có `*` hiển thị đúng là tên đó, và một `<@&role>` trong tên được hiển thị chứ không bao giờ được dùng.

Để ping chạy được, vai trò phải cho phép nhắc tới. Trong cài đặt vai trò của máy chủ, bật **Allow anyone to @mention this role**. Hoặc cấp cho bot quyền **Mention @everyone, @here, and All Roles**.

### Giới hạn tốc độ và lệnh cấm của Discord

Discord trả lời "quá nhanh" bằng mã 429 và cho biết phải chờ bao lâu. Nó đưa thời gian trong phần thân (`retry_after`, chính xác đến mili giây) và trong `X-RateLimit-Reset-After`. HotLoop chờ đúng khoảng đó trước khi thử lại, trong ba lần thử và 30 giây thông thường (xem "Thử lại"). Khi Discord báo hạn mức đã hết trước khi từ chối (`X-RateLimit-Remaining: 0`), lần gửi kế tiếp chờ đến khi đặt lại và không bao giờ nhận 429.

Discord cấm địa chỉ của bất cứ thứ gì dồn 10.000 yêu cầu bị từ chối (401, 403, 429) trong mười phút. Lệnh cấm kéo theo mọi tích hợp Discord trên địa chỉ đó. Vì vậy khi Discord trả **401, 403 hoặc 404**, HotLoop **tắt kênh đó** sau đúng một yêu cầu ấy. Những câu trả lời đó nghĩa là webhook sai hoặc đã xóa, token bot sai hoặc kênh mà bot không thấy. HotLoop ghi log một lần. Mọi báo động sau đó bị từ chối mà không gửi yêu cầu và được kiểm toán là chưa gửi. Nhờ vậy câu hỏi "có ai được báo không" luôn có câu trả lời. Kênh hiện trong `GET /api/diagnostics` dưới `notify.channels`, kèm lý do và thời điểm:

```json
{"channel": "discord-webhook", "broken": true,
 "reason": "discord webhook https://discord.com returned 404 Not Found: Unknown Webhook (Discord error 10015)",
 "since": "2026-09-27T03:00:01Z"}
```

Sửa cài đặt và khởi động lại HotLoop. Mã 500 hoặc không có phản hồi nào không tắt gì cả, và HotLoop thử lại chúng như ở mọi kênh khác.

### Cài webhook Discord

1. Trong Discord, mở cài đặt của kênh (biểu tượng bánh răng), rồi **Integrations**, **Webhooks**, **New Webhook**. Đặt tên là HotLoop và chọn **Copy Webhook URL**.
2. Tùy chọn: chọn một vai trò để ping khi Critical. Bật **Developer Mode** (User Settings, Advanced), rồi bấm chuột phải vào vai trò trong Server Settings, Roles, và chọn **Copy Role ID**. Đó là một con số, không phải tên.
3. Cấu hình và khởi động lại:

```
HOTLOOP_NOTIFY_ENABLED=true
HOTLOOP_NOTIFY_DISCORD_WEBHOOK_ENABLED=true
HOTLOOP_NOTIFY_DISCORD_WEBHOOK_URL=https://discord.com/api/webhooks/1234.../AbCd...
HOTLOOP_NOTIFY_DISCORD_WEBHOOK_CRITICAL_ROLE=123456789012345678
HOTLOOP_PUBLIC_URL=https://hotloop.plant.example
```

4. `POST /api/notify/test` gửi một tin nhắn thử.

**Toàn bộ URL là mật khẩu.** Ai có nó đều đăng được vào kênh của bạn với tư cách webhook. HotLoop không bao giờ in nó ra, nên nó nằm ngoài log, mọi lỗi, mọi sự kiện kiểm toán và mọi phản hồi API. URL không qua được bước kiểm tra lúc khởi động cũng không được lặp lại trong lỗi đó. Trong Helm chart nó nằm trong một Secret. Nếu bị lộ, hãy xóa webhook trong Discord và tạo cái mới.

Webhook không mang được nút làm gì cả, nên nó không có Acknowledge. Tiêu đề liên kết tới danh sách báo động trong HotLoop. Cần nút thì dùng bot.

### Cài bot Discord cho nút Acknowledge và Shelve

1. Vào [cổng nhà phát triển Discord](https://discord.com/developers/applications), chọn **New Application** và đặt tên HotLoop. **Application ID** trên trang General Information là thứ liên kết mời cần.
2. Ở tab **Bot**, chọn **Reset Token** và sao chép nó, vì Discord chỉ hiện một lần. Đó là `HOTLOOP_NOTIFY_DISCORD_BOT_TOKEN`. Trên cùng trang, tắt **Public Bot** để chỉ bạn thêm được nó vào máy chủ, và để cả ba **Privileged Gateway Intents** ở trạng thái tắt. HotLoop không xin Discord sự kiện nào cả (intents 0), và lượt bấm nút vẫn tới bình thường.
3. Mời nó vào máy chủ của bạn với quyền tối thiểu nó cần: View Channels, Send Messages và Embed Links (quyền `19456`), và không scope nào ngoài `bot`:

```
https://discord.com/oauth2/authorize?client_id=<APPLICATION ID>&scope=bot&permissions=19456
```

   Thêm **Mention @everyone, @here, and All Roles** (`permissions=150528`) khi vai trò Critical không cho nhắc tới mà bạn muốn giữ nguyên như vậy. Việc sửa tin nhắn của chính nó sau một lượt bấm không cần quyền nào, vì nó đi qua chính lượt bấm.
4. Sao chép id của kênh. Khi Developer Mode bật, bấm chuột phải vào kênh và chọn **Copy Channel ID**. Nếu kênh là riêng tư, thêm vai trò của bot vào đó.
5. Đặt tên các vai trò được bấm nút. Tạo một vai trò, ví dụ "Alarm ack", cấp cho những người được xác nhận từ Discord, và sao chép id của nó. Hoãn một báo động khỏi danh sách trong một giờ, nên nó có cài đặt riêng. Nó có thể là cùng vai trò hoặc một vai trò hẹp hơn.
6. Cấu hình và khởi động lại:

```
HOTLOOP_NOTIFY_ENABLED=true
HOTLOOP_NOTIFY_DISCORD_BOT_ENABLED=true
HOTLOOP_NOTIFY_DISCORD_BOT_TOKEN=MTIz...
HOTLOOP_NOTIFY_DISCORD_BOT_CHANNEL=223456789012345678
HOTLOOP_NOTIFY_DISCORD_BOT_ACK_ROLES=323456789012345678
HOTLOOP_NOTIFY_DISCORD_BOT_SHELVE_ROLES=423456789012345678
HOTLOOP_NOTIFY_DISCORD_BOT_CRITICAL_ROLE=323456789012345678
HOTLOOP_PUBLIC_URL=https://hotloop.plant.example
```

7. Log ghi `connected to the Discord Gateway; Discord buttons work`, và `GET /api/diagnostics` hiện `"gateway": {"connected": true}` dưới kênh `discord`. `POST /api/notify/test` đăng một tin thử không có nút, vì không có báo động nào phía sau.

**Cho đến khi bạn đặt các vai trò, không ai bấm được gì.** Khi `HOTLOOP_NOTIFY_DISCORD_BOT_ACK_ROLES` hoặc `_SHELVE_ROLES` để trống, mọi lượt bấm nút đó đều bị từ chối. Người bấm được cho biết cài đặt nào đang trống, và HotLoop nói điều đó khi khởi động:

```
WARN NOBODY can acknowledge alarms from Discord, because HOTLOOP_NOTIFY_DISCORD_BOT_ACK_ROLES is empty...
```

Một nút ai trong máy chủ cũng bấm được không phải mặc định đáng giao, vì máy chủ thì ai cũng vào.

**Ai đã bấm.** Một lần xác nhận từ Discord được ghi dưới `discord:<username>#<user id>`, kèm ghi chú "acknowledged from Discord by alice (1010...)". Nó dùng id vì tên người dùng Discord có thể đổi còn id thì không. Để ghi dưới người dùng HotLoop, hãy ánh xạ họ: `HOTLOOP_NOTIFY_DISCORD_BOT_USERS=101010101010101010=alice,202020202020202020=bob`. Ánh xạ chỉ đặt tên người thực hiện. Nó không kiểm tra quyền của người dùng HotLoop, vì vai trò Discord quyết định ai được bấm.

**Shelve** hoãn trong `HOTLOOP_NOTIFY_DISCORD_BOT_SHELVE`, mặc định một giờ và tối đa 24 giờ, như mọi lần hoãn. Đó là thời gian cố định, không phải menu. Lúc 03:00, một nút làm một việc đã biết hơn hẳn một danh sách thả xuống. Nó từ chối báo động đã trở lại bình thường, vì hoãn nó sẽ giấu lần vượt ngưỡng kế tiếp. Nó cũng từ chối báo động đã bị hoãn.

Sau một lượt bấm, tin nhắn cho biết ai đã làm gì và khi nào, và cả hai nút chuyển xám. Người kế tiếp mở kênh thấy việc đã được xử lý. Lượt bấm bị từ chối chỉ được trả lời cho người bấm, kèm lý do. HotLoop cũng ghi nó vào log hệ thống.

### Cách một lượt bấm nút được cấp quyền

Một lượt bấm dùng cùng cơ chế với liên kết Acknowledge của ntfy (xem "Liên kết xác nhận"), cộng thêm lời của chính Discord về việc ai đã bấm:

- **Nút được ký.** Mỗi nút mang một token ký bằng cùng bí mật với các liên kết ack, cho hành động đó, trên báo động đó, phát sinh vào thời điểm đó. Hành động (xác nhận hoặc hoãn) được ký vào trong, nên cái này không phát lại thành cái kia được. Discord cho một nút 100 ký tự dữ liệu và id báo động có thể dài tới 64, nên đây là dạng gọn của cùng một khẳng định: 8 byte thời điểm phát sinh, 4 byte hết hạn và một HMAC 96 bit. Giả mạo một cái nghĩa là đoán 96 bit, mỗi lần đoán một lượt bấm Discord, từ bên trong máy chủ với đúng vai trò.
- **Người bấm giữ một vai trò bạn đã nêu.** Discord báo cho bot các vai trò của người bấm cùng với lượt bấm, qua kết nối đã xác thực của chính bot. Ai phát được vai trò trong máy chủ của bạn thì phát được vai trò này, nên hãy coi các vai trò đó như quyền hạn thật sự của chúng.
- **Lần phát sinh vẫn là hiện tại.** Bộ máy kiểm tra, dưới khóa của chính nó, rằng lần phát sinh hiện tại của báo động là lần trên nút, nên tin nhắn hôm qua không xác nhận được lần vượt ngưỡng hôm nay.
- **Một lần.** Hành động đầu tiên trên một lần phát sinh từ bất kỳ thông báo nào, ntfy hay Discord, được ghi lại và mọi hành động sau bị từ chối. Khi hai người bấm cùng lúc, một người thắng và người kia được báo.
- **Hết hạn.** Sau `HOTLOOP_NOTIFY_ACK_TTL` (12 giờ) các nút ngừng hoạt động, nên bạn thao tác trong HotLoop.

Token của bot là thông tin xác thực cho cả bot. HotLoop không bao giờ ghi log nó và không bao giờ đặt nó vào lỗi hay phản hồi API. Trong Helm chart nó nằm trong một Secret. Điều này cũng đúng với token tương tác của mỗi lượt bấm, thứ Discord cấp cho bot mười lăm phút để trả lời. Nếu token bot bị lộ, hãy đặt lại nó trong cổng nhà phát triển.

### Kết nối Discord Gateway mang các lượt bấm về

Các lượt bấm đến qua Discord Gateway, một WebSocket mà HotLoop mở tới Discord và giữ mở. Client là của riêng HotLoop, chạy trên [gorilla/websocket](https://github.com/gorilla/websocket) (v1.5.3, đã ghim). Nó vốn đã nằm trong đồ thị phụ thuộc của module này, nhỏ gọn và là thư viện WebSocket được dùng nhiều nhất trong Go. Chúng tôi bỏ qua thư viện Discord như discordgo, vì cả một SDK Discord lớn hơn nhiều so với một sự kiện chúng tôi cần. Dự án này không mang SDK của nhà cung cấp. Client làm như sau:

- Nó định danh với intents 0, nên Discord không gửi gì ngoài các lượt bấm.
- Nó gửi heartbeat theo khoảng Discord đưa ra và trả lời ngay yêu cầu heartbeat. Một heartbeat không được xác nhận coi như kết nối chết.
- Nó tiếp tục phiên sau khi rớt, sau Reconnect (op 7) hoặc Invalid Session (op 9) có thể tiếp tục. Lượt bấm xảy ra lúc đang nối lại được phát lại và không bao giờ mất. Phiên không tiếp tục được sẽ chờ từ một đến năm giây rồi bắt đầu phiên mới.
- Nó định danh không quá một lần mỗi năm giây. Khi Discord báo số lần bắt đầu phiên trong ngày đã hết, nó chờ đến lúc đặt lại.
- Nó nối lại với backoff nhân đôi từ một giây lên một phút.
- Nó dừng hẳn khi token hoặc intents bị từ chối, tắt kênh và hiện điều đó trong `/api/diagnostics`. Nó không bao giờ nối lại mãi mãi.

Discord cho bot ba giây để trả lời một lượt bấm. HotLoop trước hết trả lời "đã nhận" (một cập nhật hoãn) rồi mới làm việc. Câu trả lời đó cũng ngăn hai bản sao HotLoop cùng hành động trên một lượt bấm. Cả hai đều nhận được nó, Discord nhận câu trả lời đầu và từ chối câu thứ hai, và bản sao bị từ chối dừng lại. Khi chạy làm trợ lý MCP (`--mcp-stdio`), HotLoop không mở kết nối Gateway nào cả, và bản thật xử lý các lượt bấm.

## Giới hạn tốc độ và bản tóm tắt không để một đợt dồn dập chôn vùi báo động duy nhất quan trọng

Sụt điện áp hoặc PLC khởi động lại kích hoạt bốn mươi báo động trong một giây. Gửi một tin cho mỗi báo động sẽ khiến IP của webhook Discord bị cấm và chạm giới hạn theo IP của ntfy. Nó cũng chôn báo động duy nhất quan trọng dưới ba mươi chín báo động không quan trọng. Vì vậy mỗi kênh có một ngân sách, tức token bucket. Một loạt đi ra ngay, sau đó mỗi lần nạp lại thêm một.

| Kênh | Loạt mặc định | Sau đó cứ mỗi |
|---|---|---|
| ntfy | 10 | 5 s (dưới giới hạn riêng của ntfy.sh là 60, rồi một mỗi 5 s, theo IP) |
| Gotify | 10 | 5 s |
| Tin nhắn văn bản | 5 | 30 s (một bản tóm tắt thay cho một loạt cảnh báo) |
| Webhook | 10 | 5 s |
| SMTP | 5 | 12 s |
| Discord webhook | 5 | 2 s (Discord cho phép một webhook khoảng 5 yêu cầu mỗi 2 s, và một kênh 30 tin nhắn mỗi phút) |
| Discord bot | 5 | 2 s |

Thay đổi theo từng kênh bằng `HOTLOOP_NOTIFY_<CHANNEL>_BURST` và `HOTLOOP_NOTIFY_<CHANNEL>_REFILL` (`WEBHOOK`, `SMTP`, `NTFY`, `GOTIFY`, `DISCORD_WEBHOOK`, `DISCORD_BOT`).

Phần ngân sách cho phép thì đi ra ngay, không cần chờ. HotLoop giữ phần còn lại, và khi đến hạn lần gửi kế tiếp, mọi thứ đang giữ đi ra thành **một** bản tóm tắt:

```
7 more alarms raised in the last 12 s:
- [High] Line 3 Stopped
- [Critical] Boiler Trip
...
```

Không báo động nào bị bỏ. Bản tóm tắt nêu tên từng cái, tối đa 25, và đếm phần còn lại ("...và 13 cái nữa"). Nó nghiêm trọng bằng báo động tệ nhất trong đó. Sự kiện kiểm toán của nó liệt kê id của mọi báo động mà nó đại diện. Nó không có nút Acknowledge, vì không có báo động đơn lẻ nào để xác nhận. Nếu chỉ giữ lại một báo động, nó đi ra như chính nó, cả nút. Một khi còn báo động đang bị giữ, báo động mới gia nhập lô dù ngân sách đã trở lại. Một bản tóm tắt không bao giờ đến sau một báo động phát sinh muộn hơn mọi thứ trong nó. Khi tắt máy, những gì còn giữ đi ra ngay, vượt ngân sách. Gửi dư một tin còn hơn có báo động không ai nghe.

Ngân sách tính theo từng kênh, nên một đợt dồn khiến SMTP relay xếp hàng không làm ntfy bị chậm. Ngưỡng của từng kênh vẫn được áp dụng. Một báo động Low không bao giờ rơi vào bản tóm tắt của kênh đặt từ High trở lên.

## Thử lại kết thúc trong 30 giây và báo cáo lỗi

Một lần gửi nhận 429, 5xx hoặc không có phản hồi nào (bị từ chối, bị reset, hết thời gian) sẽ được thử lại. Nó có tối đa ba lần thử, tất cả trong vòng 30 giây kể từ lần đầu. Bên nhận có thể nói phải chờ bao lâu (`Retry-After`, tính bằng giây hoặc dạng ngày). HotLoop chờ đúng khoảng đó. Nếu không, nó chờ một giây, rồi hai giây. HotLoop không chờ bên nhận yêu cầu lâu hơn 30 giây còn lại. Nó báo lỗi ngay và nói lý do. Sau 30 giây, một cuộc gọi chưa đi ra được báo là thất bại trong log và nhật ký kiểm toán. Như vậy còn hơn lặng lẽ thử lại hàng phút trong khi báo động nằm đó.

Mọi mã 4xx khác (token sai, topic người dùng không ghi được, yêu cầu sai định dạng) không bao giờ được thử lại. Nó cho cùng một câu trả lời mỗi lần cho đến khi có người sửa cấu hình. Discord cũng cấm IP cứ gửi các yêu cầu mà nó đã từ chối.

`POST /api/notify/test` chỉ thử đúng một lần cho mỗi kênh. Một lần thử hỏi kênh đang làm gì ngay lúc này, và thử lại sẽ khiến bên nhận chập chờn trông như ổn.

## Liên kết xác nhận

Nút Acknowledge trên thông báo ntfy là một yêu cầu `POST /api/notify/ack/{token}` tới `HOTLOOP_PUBLIC_URL`. Người bấm lúc 03:00 chưa đăng nhập vào đâu cả, nên **token chính là toàn bộ sự cấp quyền**. Điều đó chạy được vì token không thể làm giả, hẹp, dùng một lần và sống ngắn, và HotLoop thực thi từng điều đó:

- **Không thể làm giả.** Token là một khẳng định (báo động nào, phát sinh lúc nào, kênh nào, khi nào liên kết hết hạn) cộng với HMAC-SHA256 của nó bằng một bí mật của máy chủ. Đổi một byte, hoặc ký bằng khóa khác, là bị từ chối. Bí mật là `HOTLOOP_NOTIFY_ACK_SECRET` nếu bạn đặt (ít nhất 32 ký tự; `openssl rand -hex 32`). Nếu không, HotLoop tạo 32 byte ngẫu nhiên lần đầu cần đến và giữ trong cơ sở dữ liệu của nó (bảng `settings`, khóa `notify.ackSecret`). Liên kết vẫn chạy qua lần khởi động lại, và mọi bản sao đều đồng thuận. Nó không bao giờ hiện trên màn hình cài đặt hay trong bất kỳ phản hồi API nào. Nó nằm trong bản sao lưu cơ sở dữ liệu, như mọi thứ khác trong cơ sở dữ liệu. Để giữ nó ngoài cơ sở dữ liệu, đặt biến từ một Kubernetes Secret (`notify.ackSecret.existingSecret` trong chart). Đổi bí mật làm mọi liên kết đã gửi mất hiệu lực, và đó cũng là cách thu hồi tất cả cùng lúc.
- **Hẹp.** Khẳng định nêu một báo động **và thời điểm nó phát sinh**. Một nút từ lần vượt ngưỡng hôm qua của cùng báo động không xác nhận được lần hôm nay, thứ chưa ai thấy. Bộ máy kiểm tra, dưới cùng khóa với việc xác nhận, rằng lần phát sinh hiện tại của báo động là lần trong khẳng định (`alarm.Engine.AckOccurrence`). Liên kết chỉ xác nhận được và không làm gì khác. Nó không hoãn, không xóa, không ghi tag hay đọc gì, nên một liên kết bị lộ làm đúng điều mà bấm nút sẽ làm.
- **Dùng một lần.** Lần dùng đầu của một liên kết cho một lần phát sinh được ghi vào cơ sở dữ liệu (`notify_ack_links`), và mọi lần sau bị từ chối. Điều đó đúng ngay cả khi báo động cần được xác nhận lại mà không có lần phát sinh mới. Chuyện đó xảy ra khi một báo động bị hoãn lúc vẫn đang báo động, rồi bỏ hoãn và quay lại chưa xác nhận. Trạng thái của chính báo động không đủ cho việc này, nên bản ghi quyết định.
- **Sống ngắn.** Nó hết hạn sau 12 giờ kể từ khi gửi theo mặc định (`HOTLOOP_NOTIFY_ACK_TTL`, tối đa 168h). Đủ dài cho "tôi sẽ xem khi vào ca" và đủ ngắn để ảnh chụp màn hình không thành thông tin đăng nhập vĩnh viễn.

Một lượt bấm thành công là một lần xác nhận ISA-18.2 bình thường qua bộ máy báo động. Nó được kiểm toán y như lần xác nhận từ màn hình báo động, với một sự kiện báo động và một mục log hệ thống. Người thực hiện là `notify:ntfy` và ghi chú là "acknowledged from the ntfy notification". ntfy không cho biết điện thoại nào đã bấm nút. Khi nhiều người dùng chung một topic, nhật ký kiểm toán nêu tên điện thoại chứ không phải người. Discord bot biết người dùng và ghi lại con người (xem "Discord gọi một kênh và nhận lượt bấm Acknowledge và Shelve").

Mọi lần từ chối đều được trả lời kèm điều gì đã sai. Nó cũng được ghi vào log hệ thống dưới `notify:<channel>`, hoặc `notify:ack-link` khi token hỏng đến mức không nói được kênh nào đã gửi. Một nút lặng lẽ không làm gì trông giống một nút không ai bấm, nên mỗi lần từ chối đều nói lý do:

| Phản hồi | Lý do |
|---|---|
| 403 | Bị giả mạo, bị sửa, hoặc được ký bằng khóa bí mật khác |
| 410 | Thật nhưng đã hết hạn |
| 409 | Đã dùng, hoặc báo động đã phát sinh lại từ đó, hoặc không còn gì để xác nhận |
| 404 | Báo động không còn tồn tại, hoặc liên kết xác nhận đã tắt |

Token là một thông tin xác thực trong suốt thời gian còn hiệu lực. HotLoop không bao giờ ghi log nó, không bao giờ đặt nó vào sự kiện kiểm toán và không bao giờ trả nó từ bất kỳ API nào. Nó buộc phải nằm trong tin nhắn ntfy, nên ai đọc được topic ntfy của bạn đều bấm được nút. Hãy khóa chặt topic.

Endpoint trả lời với `Access-Control-Allow-Origin: *`. Nhờ vậy nút cũng chạy được từ ứng dụng web của ntfy, vốn bấm từ origin riêng của nó. Điều đó không để lộ gì, vì không có gì trên route này đọc cookie hay phiên.

## Leo thang

Khi không ai xác nhận báo động trong N phút, người kế tiếp nhận nó. Lần gọi đầu đi ra đúng như mọi khi, tới mọi kênh mà báo động đạt ngưỡng. Leo thang là những gì xảy ra sau đó, trong khi báo động vẫn nằm đó chưa xác nhận. Một cuộc gọi tới điện thoại không ai cầm là lỗi mà tính năng này sinh ra để xử lý. Lúc 03:00 người trực đang ngủ, và báo động không chờ họ.

Bạn cài nó trong **Settings, Leo thang báo động**, hoặc qua API (`GET` và `PUT /api/notify/escalation`). Chỉ quản trị viên dùng được, vì nó giữ topic ntfy của mọi người và quyết định ai bị đánh thức. HotLoop đọc các kênh từ môi trường khi khởi động. Chính sách là dữ liệu bạn chỉnh sửa, và có hiệu lực ngay khi bạn lưu. Nó dùng các kênh mà bản triển khai đã cấu hình, gồm bốn kênh đẩy cộng webhook và email.

### Chính sách

| Trường | <span class="sr-only">Chi tiết</span> |
|---|---|
| `enabled` | Tắt cho đến khi bạn bật. Một chính sách đang tắt không leo thang gì |
| `minPriority` | Báo động nhẹ nhất vẫn leo thang: `critical`, `high`, `medium` hoặc `low`. Mặc định `high`. Một báo động Trung bình nằm đó cả giờ là một lệnh công việc, không phải cuộc gọi lúc 03:00 |
| `contacts` | Những người liên hệ. Mỗi người có một `name`, và một `ntfyTopic`, `emails`, hoặc cả hai. Tối đa 50 |
| `steps` | Tối đa 10. Mỗi bước có `afterMinutes` (1 đến 1440) và người cần báo: `contacts` theo tên, `channels` theo tên, hoặc cả hai |
| `repeatEveryMinutes`, `repeatTimes` | Sau bước cuối, gửi lại với tần suất này, thêm tối đa số lần này (tối đa 20). Cả hai bằng không là không lặp |

Một **người** nhận thông báo riêng. `ntfyTopic` của họ là một topic trên máy chủ ntfy mà HotLoop này đã đăng lên, với cùng thông tin đăng nhập. Điện thoại của họ đăng ký một topic chỉ của riêng họ. `emails` của họ đi qua SMTP relay mà HotLoop đã có. Người có topic cần ntfy đã cấu hình, và người có địa chỉ cần email đã cấu hình. HotLoop từ chối chính sách và nói rõ khi thiếu một trong hai. Trên máy chủ ai cũng truy cập được, topic là mật khẩu, nên hãy đặt dài và ngẫu nhiên. API chỉ hiện topic cho quản trị viên và không ai khác. Chúng không bao giờ xuất hiện trong logbook, log hệ thống hay lỗi.

Một **kênh** trong một bước là một trong các kênh của chính bản triển khai (`ntfy`, `gotify`, `smtp`, `webhook`, `discord-webhook`, `discord`). Nó tới bất cứ ai có mặt ở đó. Ví dụ là kênh Discord dùng chung, một ứng dụng Gotify mà cả ca dùng chung, hoặc một webhook vào thứ gì đó biết gọi người. HotLoop từ chối chính sách khi một bước nêu một kênh chưa được cấu hình. Câu trả lời liệt kê những kênh nó có.

### Khi nào mỗi bước leo thang được gửi

Một bước đến hạn `afterMinutes` sau bước trước nó. Bước đầu tiên đến hạn `afterMinutes` sau khi báo động phát sinh. Đó là tổng tính từ lúc phát sinh, không phải từ lúc lần gửi trước kết thúc. Một relay chậm hay một lần khởi động lại không bao giờ kéo dài lịch bạn đã viết. Với các bước 5 và 10 và lặp lại 15 phút, hai lần:

```
 0 min  alarm raised: the first page, as always
 5 min  step 1
15 min  step 2
30 min  step 2 again (repeat 1)
45 min  step 2 again (repeat 2), and that is the last
```

### Điều gì dừng một lần leo thang

Chuỗi bao quanh một lần phát sinh của một báo động. Nó dừng, kèm một dòng nói rõ lý do, khi xảy ra bất kỳ điều nào sau đây:

- **Có người xác nhận nó.** Từ bất cứ đâu: màn hình báo động, nút Acknowledge trên ntfy hoặc Discord, API hoặc một tự động hóa. Tất cả đều kết thúc ở bộ máy báo động, và trước khi mỗi bước đi ra, bộ leo thang hỏi bộ máy xem lần phát sinh này còn chưa xác nhận không. Một hook đến muộn không thể gọi cho báo động đã có người trả lời.
- **Nó trở về bình thường.** Báo động vẫn nằm trong danh sách cho đến khi có người xác nhận, và không ai bị đánh thức vì thứ đã tự khắc phục. Chúng tôi quyết định như vậy, và bạn đổi ngưỡng hoặc các bước nếu muốn khác.
- **Nó bị hoãn.**
- **Nó vượt ngưỡng lần nữa.** Đó là một lần phát sinh mới với chuỗi riêng, tính từ lần phát sinh của chính nó, nên chuỗi của hôm qua không bao giờ gọi cho báo động hôm nay.

Một báo động được ai đó trả lời trước khi đến hạn bước 1 không để lại dấu vết nào trong nhật ký leo thang. Điều đó nghĩa là hệ thống đang làm việc.

### Leo thang hiện ra thế nào trên điện thoại

Một lần leo thang là chính thông báo của báo động với tiêu đề được đổi và thêm một dòng:

```
NOT ACKNOWLEDGED 15 min: Boiler Trip
Nobody has acknowledged this alarm in 15 minutes (step 2 of 4). boiler/Pressure hi 90 (now 95)
```

Nó giữ mức ưu tiên của báo động, nên báo động Critical vẫn là ưu tiên tối đa trên Android. Trên ntfy và Discord nó mang cùng nút Acknowledge đã ký như cuộc gọi đầu (xem "Liên kết xác nhận"). Người bị đánh thức xác nhận ngay tại nơi họ được báo. Gotify và email không có nút. Webhook nhận JSON thường lệ của HotLoop với `event` đặt là `escalated`.

Kênh dùng chung được điều tiết như mọi kênh khác (xem "Giới hạn tốc độ và bản tóm tắt"). Một đợt sụt điện để lại bốn mươi báo động chưa xác nhận sẽ leo thang thành một bản tóm tắt, "40 báo động chưa ai xác nhận". Nó không bao giờ thành bốn mươi cuộc gọi và một lệnh cấm. Thông báo riêng của một người là một lần gửi riêng.

### Nhật ký kiểm toán cho mọi lần leo thang

Mỗi lần leo thang là một dòng trong nhật ký riêng của báo động, thứ mà [logbook](/vi/iot/logbook/) đọc. Nó hiện ở đó mà không cần cài thêm gì, được lưu dưới báo động với người thực hiện `escalation`:

```
alarm Boiler Trip escalated: boiler/Pressure hi 90 (now 95) (note: step 1 of 2: nobody acknowledged it in 5 min; notified Ana (email), Ana (ntfy))
alarm Boiler Trip escalation-ended: boiler/Pressure hi 90 (now 95) (note: escalation stopped after 1 sent: acknowledged by notify:ntfy)
```

`GET /api/alarms/events` và loại `alarm` của logbook mang cùng các dòng đó với kiểu `escalated` và `escalation-ended`. Một bước không tới được ai sẽ nói rõ bằng chữ hoa (`NOBODY WAS REACHED`) kèm từng lỗi sau đó. Chuỗi vẫn đi tiếp sang bước kế tiếp. Một relay chết không bao giờ chặn cuộc gọi đi bằng đường khác. Việc lưu chính sách được ghi trong log hệ thống mà không kèm các topic.

### Leo thang vẫn còn sau khi khởi động lại

Các chuỗi sống trong bộ nhớ, và một lần khởi động lại lúc 03:00 giữa chừng không được làm mất một chuỗi. Khi HotLoop khởi động, nó xem mọi báo động còn chưa xác nhận. Nó đọc các dòng kiểm toán cho biết bao nhiêu bước đã đi ra cho lần phát sinh đó. Nó tiếp tục từ đó, nên không bao giờ gửi lại bước 1 và không bao giờ bỏ bước 2. Một bước đến hạn lúc HotLoop đang tắt sẽ đi ra trong vài giây đầu sau khi nó trở lại. Một bước đang bay khi tiến trình bị kill có thể đi ra hai lần. Với một báo động, đó là cách sai đúng chiều.

Một chính sách đã lưu áp dụng cho các báo động phát sinh sau khi bạn lưu. Một lần khởi động lại tiếp nhận mọi báo động còn chưa xác nhận, dù phát sinh lúc nào.

Gateway chạy leo thang. Trợ lý `--mcp-stdio` thì không, nên không bao giờ có hai tiến trình leo thang cùng một báo động.

## Email qua SMTP tự nâng cấp lên TLS

Kênh tự nâng cấp lên TLS qua STARTTLS bất cứ khi nào relay quảng bá phần mở rộng đó, bất kể các cài đặt bên dưới nói gì. Chính thư viện mail của Go từ chối gửi tên người dùng và mật khẩu qua kết nối chưa phải TLS. Nó cũng từ chối một máy chủ có tên đúng là `localhost`. Về cơ bản mọi nhà cung cấp thật yêu cầu xác thực đều yêu cầu STARTTLS ở cổng 587 hoặc TLS ngầm định ở 465 (xem bên dưới). Gồm cả Gmail, SendGrid, Mailgun và relay của một ISP. Một relay không xác thực trên mạng cô lập có thể bỏ qua STARTTLS, và kênh này không yêu cầu nó ở đó.

`HOTLOOP_NOTIFY_SMTP_TLS` không bật việc nâng cấp. Nó biến việc *thiếu* nâng cấp thành một lỗi cứng. Khi đã đặt nó mà không có STARTTLS được quảng bá, `Send` từ chối trước khi thử `AUTH`. HotLoop không bao giờ xác thực bằng văn bản thuần với một relay tình cờ trả lời là `localhost`. `HOTLOOP_NOTIFY_SMTP_TLS_SKIP_VERIFY` bỏ qua kiểm tra chứng chỉ ở bước nâng cấp, cho relay trình chứng chỉ tự ký. `HOTLOOP_EDGE_PUBLISH_TLS_SKIP_VERIFY` và `HOTLOOP_FLEET_TLS_SKIP_VERIFY` làm điều tương tự cho kết nối MQTT của riêng chúng.

### TLS ngầm định, cổng 465

Một relay ở cổng 465 mong TLS từ byte đầu tiên (RFC 8314), không có lời chào văn bản thuần và không có bước nâng cấp. Trước đây HotLoop chỉ làm bước nâng cấp. Ở 465 nó nói văn bản thuần với relay đang chờ bắt tay TLS, và lần gửi chết. Bây giờ **cổng 465 là TLS ngầm định** và mọi cổng khác là STARTTLS như trước, không có cài đặt nào để đụng tới:

```
HOTLOOP_NOTIFY_SMTP_PORT=465
```

Một relay dùng TLS ngầm định trên cổng riêng, hoặc nói STARTTLS trên 465, dùng `HOTLOOP_NOTIFY_SMTP_IMPLICIT_TLS`. Đặt `true` hoặc `false` ở đó và nó thắng cổng. Trong Helm chart, đặt nó dưới `extraEnv`. Mọi thứ khác giống nhau ở cả hai. Tên người dùng và mật khẩu đi qua kết nối đã mã hóa. `HOTLOOP_NOTIFY_SMTP_TLS` đã được đáp ứng bởi nó, nên không còn gì để yêu cầu. `HOTLOOP_NOTIFY_SMTP_TLS_SKIP_VERIFY` bỏ qua kiểm tra chứng chỉ ở bước bắt tay của nó, và chứng chỉ của relay được kiểm tra trừ khi bạn tắt. Báo cáo theo lịch dùng cùng cài đặt relay và cùng quy tắc.

Nếu bắt tay thất bại, lỗi nói rõ điều đó và nêu `HOTLOOP_NOTIFY_SMTP_IMPLICIT_TLS=false`. Relay khởi đầu bằng văn bản thuần cần cài đặt đó.

Đã được chứng minh với một thư viện máy chủ SMTP thật có listener chỉ TLS. Cũng đã chứng minh với Mailpit chạy với `--smtp-require-tls`, phiên bản phòng thí nghiệm đã ghim v1.31.2. Chưa kiểm chứng với endpoint 465 của nhà cung cấp thương mại.

## Email báo động và báo cáo theo lịch dùng chung một đường mã SMTP

Từ 4.14.0, kênh báo động gửi qua một hàm gửi thư dùng chung. Nó gửi một thư, kèm tệp đính kèm tùy chọn, tới một danh sách người nhận. Báo cáo theo lịch (xem [Báo cáo theo lịch](/vi/gateway/reports/)) gửi các tệp CSV và HTML của chúng qua cùng hàm đó. Chúng dùng cùng cài đặt relay (`HOTLOOP_NOTIFY_SMTP_HOST`, `_PORT`, `_USERNAME`, `_PASSWORD`, `_FROM`, `_TLS`, `_TLS_SKIP_VERIFY`). Một nơi duy nhất kết nối, nâng cấp bằng STARTTLS, xác thực và quyết định header được chứa gì. Chỉ relay là dùng chung. `HOTLOOP_NOTIFY_ENABLED`, `HOTLOOP_NOTIFY_SMTP_ENABLED` và `HOTLOOP_NOTIFY_SMTP_TO` là về báo động, và relay được cấu hình cho báo cáo không bật kênh báo động.

Hai hành vi của email báo động đã đổi, cả hai theo hướng an toàn hơn. HotLoop kiểm tra người gửi và mọi người nhận là địa chỉ thuần trước khi kết nối tới đâu. Địa chỉ sai định dạng trước đây thất bại ở relay. Chủ đề có ký tự không phải ASCII được gửi dưới dạng encoded word theo RFC 2047 chứ không còn là UTF-8 thô. Tên báo động có ký tự điều khiển được làm phẳng thành dấu cách và không bao giờ bị từ chối. Một cuộc gọi phải đi ra dù báo động tên gì.

## Ngưỡng ưu tiên cho mỗi kênh theo dõi một tập báo động khác nhau

Mỗi kênh có `MinPriority` riêng. Đó là mức ưu tiên ít nghiêm trọng nhất mà kênh vẫn kích hoạt. Mức ưu tiên báo động chạy từ 1 (Critical, nghiêm trọng nhất) đến 4 (Low), nên "High trở lên" là `MinPriority = 2`. Một báo động đạt ngưỡng của kênh khi số ưu tiên của nó nhỏ hơn hoặc bằng ngưỡng. Một webhook chỉ đặt Critical và một SMTP relay đặt Medium trở lên cùng theo dõi một bộ máy báo động. Chúng kích hoạt trên các tập báo động khác nhau, và không gì buộc chúng thống nhất.

## Những gì gọi báo động để lại cho bạn

**Kênh lưu trong Settings có hiệu lực ngay.** Quản trị viên lưu một đích trong Settings sẽ dựng lại các kênh báo động ngay tại chỗ. Báo động kế tiếp dùng đích mới mà không cần khởi động lại. `HOTLOOP_NOTIFY_*` gieo các kênh đó lúc khởi động, và cái lưu trong Settings thắng. Đổi biến môi trường vẫn cần khởi động lại. Bật thông báo sau khi khởi động với `HOTLOOP_NOTIFY_ENABLED` là false cũng cần khởi động lại. HotLoop chỉ dựng dispatcher khi thông báo đã bật lúc khởi động. Đích của edge publisher có hiệu lực khi khởi động lại, vì nó sở hữu một tệp hàng đợi và một nút Sparkplug. Chính sách leo thang là dữ liệu bạn chỉnh sửa, và có hiệu lực khi bạn lưu (xem "Leo thang").

**Không có bảng riêng.** HotLoop ghi mọi lần thử thông báo, thành công hay thất bại, thành sự kiện kiểm toán. Đó là cùng cơ chế mà mọi hành động báo động và đội thiết bị đã ghi log. Một tính năng cỡ này không cần bảng `notifications` riêng. Log hệ thống đã trả lời câu "có thông báo nào được gửi không, và nó có chạy không".

**Không có hàng đợi bền vững.** Việc thử lại có giới hạn (ba lần thử, 30 giây, xem "Thử lại") và báo động bị giữ sống trong bộ nhớ cho đến khi bản tóm tắt đi ra. Một cuộc gọi vẫn thất bại sẽ được ghi log và kiểm toán, và dispatcher đi tiếp. Báo động chưa ai xác nhận vẫn hiện trên màn hình báo động và trong lịch sử sự kiện báo động, dù cuộc gọi có tới hay không. Thông báo chỉ là tiện ích đặt trên hệ thống báo động và không bao giờ thay thế nó.

## Cấu hình

| Biến | Mặc định | <span class="sr-only">Chi tiết</span> |
|---|---|---|
| `HOTLOOP_NOTIFY_ENABLED` | `false` | Tính năng tắt cho đến khi đặt biến này |
| `HOTLOOP_NOTIFY_WEBHOOK_ENABLED` | `false` | |
| `HOTLOOP_NOTIFY_WEBHOOK_URL` | n/a | Bắt buộc khi bật kênh webhook. Phải là `http://` hoặc `https://` |
| `HOTLOOP_NOTIFY_WEBHOOK_MIN_PRIORITY` | `high` | `critical`, `high`, `medium`, `low`, hoặc `1`-`4` |
| `HOTLOOP_NOTIFY_SMTP_ENABLED` | `false` | |
| `HOTLOOP_NOTIFY_SMTP_HOST` | n/a | Bắt buộc khi bật kênh SMTP |
| `HOTLOOP_NOTIFY_SMTP_PORT` | `25` | |
| `HOTLOOP_NOTIFY_SMTP_USERNAME` / `_PASSWORD` | n/a | Tùy chọn. Bỏ cả hai nếu là máy chủ chuyển tiếp ẩn danh |
| `HOTLOOP_NOTIFY_SMTP_FROM` | n/a | Bắt buộc khi bật kênh SMTP |
| `HOTLOOP_NOTIFY_SMTP_TO` | n/a | Bắt buộc khi bật kênh SMTP. Các địa chỉ cách nhau bằng dấu phẩy |
| `HOTLOOP_NOTIFY_SMTP_TLS` | `false` | Yêu cầu máy chủ chuyển tiếp cung cấp STARTTLS; xem "Email qua SMTP tự nâng cấp lên TLS" ở trên, STARTTLS được dùng tự động bất cứ khi nào được cung cấp, bất kể cài đặt này |
| `HOTLOOP_NOTIFY_SMTP_TLS_SKIP_VERIFY` | `false` | Bỏ qua kiểm tra chứng chỉ khi nâng cấp STARTTLS, hoặc khi bắt tay TLS ngầm định. Tùy chọn theo từng hệ thống; không bao giờ đặt mặc định |
| `HOTLOOP_NOTIFY_SMTP_IMPLICIT_TLS` | `true` trên cổng 465, còn lại `false` | TLS từ byte đầu tiên thay vì STARTTLS; xem "TLS ngầm định, cổng 465". Đặt nó để ghi đè theo cổng |
| `HOTLOOP_NOTIFY_SMTP_MIN_PRIORITY` | `high` | Cùng các giá trị như của webhook |
| `HOTLOOP_NOTIFY_SMS_ENABLED` | `true` | Kênh ở trạng thái nhàn rỗi cho đến khi có URL, token và một số điện thoại |
| `HOTLOOP_NOTIFY_SMS_URL` | không có | Bắt buộc. Điểm cuối nhắn tin của hệ thống điện thoại, `http://` hoặc `https://` |
| `HOTLOOP_NOTIFY_SMS_TOKEN` | không có | Bắt buộc. Bearer token mà hệ thống điện thoại đã tạo cho lần triển khai này |
| `HOTLOOP_NOTIFY_SMS_TO` | không có | Bắt buộc. Các số điện thoại phân tách bằng dấu phẩy |
| `HOTLOOP_NOTIFY_SMS_MIN_PRIORITY` | `high` | Cùng các giá trị với webhook |
| `HOTLOOP_NOTIFY_NTFY_ENABLED` | `false` | |
| `HOTLOOP_NOTIFY_NTFY_URL` | none | Bắt buộc. Chỉ máy chủ, `https://ntfy.example.com`, không có đường dẫn |
| `HOTLOOP_NOTIFY_NTFY_TOPIC` | none | Bắt buộc. 1 đến 64 chữ cái, chữ số, `-` và `_`. Trên máy chủ công khai nó là mật khẩu |
| `HOTLOOP_NOTIFY_NTFY_TOKEN` | none | Một token truy cập ntfy (`tk_...`), gửi dưới dạng bearer token |
| `HOTLOOP_NOTIFY_NTFY_USERNAME` / `_PASSWORD` | none | Xác thực Basic thay cho token. Không dùng cả hai |
| `HOTLOOP_NOTIFY_NTFY_ACK` | `true` | Đặt nút Xác nhận lên mọi báo động (cần `HOTLOOP_PUBLIC_URL`) |
| `HOTLOOP_NOTIFY_NTFY_MIN_PRIORITY` | `high` | Cùng các giá trị như của webhook |
| `HOTLOOP_NOTIFY_GOTIFY_ENABLED` | `false` | |
| `HOTLOOP_NOTIFY_GOTIFY_URL` | none | Bắt buộc. `https://gotify.example.com` |
| `HOTLOOP_NOTIFY_GOTIFY_TOKEN` | none | Bắt buộc. Token ứng dụng mà Gotify cấp cho HotLoop |
| `HOTLOOP_NOTIFY_GOTIFY_MIN_PRIORITY` | `high` | Cùng các giá trị như của webhook |
| `HOTLOOP_NOTIFY_DISCORD_WEBHOOK_ENABLED` | `false` | |
| `HOTLOOP_NOTIFY_DISCORD_WEBHOOK_URL` | none | Bắt buộc. URL mà Copy Webhook URL của Discord cấp. Toàn bộ nó là mật khẩu |
| `HOTLOOP_NOTIFY_DISCORD_WEBHOOK_CRITICAL_ROLE` | none | Id của một vai trò để nhắc khi có báo động Nghiêm trọng |
| `HOTLOOP_NOTIFY_DISCORD_WEBHOOK_MIN_PRIORITY` | `high` | Cùng các giá trị như của webhook |
| `HOTLOOP_NOTIFY_DISCORD_BOT_ENABLED` | `false` | |
| `HOTLOOP_NOTIFY_DISCORD_BOT_TOKEN` | none | Bắt buộc. Token của bot, riêng nó, không có `Bot ` phía trước |
| `HOTLOOP_NOTIFY_DISCORD_BOT_CHANNEL` | none | Bắt buộc. Id của kênh để đăng |
| `HOTLOOP_NOTIFY_DISCORD_BOT_ACK_ROLES` | none | Các id vai trò cách nhau bằng dấu phẩy mà thành viên được nhấn Xác nhận. **Để trống nghĩa là không ai** |
| `HOTLOOP_NOTIFY_DISCORD_BOT_SHELVE_ROLES` | none | Tương tự cho Hoãn. **Để trống nghĩa là không ai** |
| `HOTLOOP_NOTIFY_DISCORD_BOT_USERS` | none | `discordUserId=hotloopUser`, cách nhau bằng dấu phẩy: hành động của ai được ghi dưới tên HotLoop của họ |
| `HOTLOOP_NOTIFY_DISCORD_BOT_SHELVE` | `1h` | Hoãn trong bao lâu. Tối đa `24h` |
| `HOTLOOP_NOTIFY_DISCORD_BOT_CRITICAL_ROLE` | none | Id của một vai trò để nhắc khi có báo động Nghiêm trọng |
| `HOTLOOP_NOTIFY_DISCORD_BOT_MIN_PRIORITY` | `high` | Cùng các giá trị như của webhook |
| `HOTLOOP_NOTIFY_DISCORD_API_URL` | `https://discord.com/api/v10` | Chỉ để gửi yêu cầu của bot qua proxy |
| `HOTLOOP_NOTIFY_<CHANNEL>_BURST` / `_REFILL` | theo từng kênh | Giới hạn tốc độ; xem "Giới hạn tốc độ và bản tóm tắt". `<CHANNEL>` là `WEBHOOK`, `SMTP`, `NTFY`, `GOTIFY`, `DISCORD_WEBHOOK` hoặc `DISCORD_BOT` |
| `HOTLOOP_PUBLIC_URL` | none | Địa chỉ mà điện thoại dùng để truy cập HotLoop, gồm cả đường dẫn gốc. Cần cho việc chạm để mở và nút Xác nhận |
| `HOTLOOP_NOTIFY_ACK_SECRET` | tự tạo | Ký các liên kết xác nhận. Ít nhất 32 ký tự. Không đặt: được tạo một lần và giữ trong cơ sở dữ liệu |
| `HOTLOOP_NOTIFY_ACK_TTL` | `12h` | Liên kết xác nhận hoạt động trong bao lâu. Tối đa `168h` |

Trong Helm chart, những thứ này nằm dưới `notify.ntfy`, `notify.gotify`, `notify.discordWebhook`, `notify.discordBot`, `notify.ackSecret`, `notify.ackTtl` và `publicUrl` ở cấp cao nhất. Token, mật khẩu và URL webhook Discord đi vào một Secret mà chart quản lý, hoặc bạn đặt tên Secret của riêng mình bằng `existingSecret`.

## API

| Tuyến | Quyền | <span class="sr-only">Chi tiết</span> |
|---|---|---|
| `POST /api/notify/test` | `notify.test` | Gửi một thông báo thử giả lập qua mọi kênh đã cấu hình ngay lập tức |
| `POST /api/notify/ack/{token}` | không; token là sự cho phép | Xác nhận lần phát sinh của báo động mà token được cấp cho. Xem "Liên kết xác nhận" |
| `GET /api/notify/escalation` | `notify.escalation` | Chính sách leo thang, các kênh mà một bước có thể nêu tên, và các chuỗi đang mở ngay lúc này. Xem "Leo thang" |
| `PUT /api/notify/escalation` | `notify.escalation` | Thay toàn bộ chính sách. Bị từ chối kèm lý do nếu một bước không nêu ai hoặc nêu một kênh chưa được cấu hình |
| `GET /api/diagnostics` | `status.read` | Dưới `notify.channels`, tình trạng của từng kênh: Discord có từ chối nó không (và vì sao, từ khi nào), và kết nối Gateway của bot Discord |

`notify.escalation` cũng chỉ dành cho quản trị viên theo cùng cách, và việc đọc chính sách cũng cần nó, vì chính sách giữ các topic ntfy của mọi người.

`notify.test` chỉ dành cho quản trị viên. Ký tự đại diện mà vai trò quản trị đã có sẵn cấp quyền này, và nó cố ý không có trong danh sách quyền của vai trò vận hành. Gửi một tin nhắn thật ra bên ngoài tiêu tốn hạn mức mà nhà cung cấp gọi hoặc SMTP relay cho phép. Điều đó đưa nó gần `fleet.restart` và `fleet.config` hơn là một thao tác đọc. Hai quyền đó cũng chỉ dành cho quản trị viên, và cả hai đều tác động ra thế giới bên ngoài ngay lúc này.

Phản hồi báo kết quả của từng kênh chứ không phải một kết quả đạt hay hỏng cho cả yêu cầu:

```json
{
  "results": [
    {"channel": "webhook", "success": true},
    {"channel": "smtp", "success": false, "error": "dial smtp server mail.example.com:587: i/o timeout"}
  ]
}
```

## Đã chạy với những gì

HotLoop đã được chạy với thiết bị thật và máy chủ thật, và trên bare metal vào 2026-11-17.

---
title: "Khám phá MQTT"
description: "Trỏ ESPHome, Zigbee2MQTT, Tasmota hoặc Shelly tới broker và thiết bị tự hiện ra, chỉ đọc cho đến khi admin chấp nhận và kích hoạt từng điểm."
---

:::note[Bao gồm cả những gì sắp có]
Trang này cũng nói về một vài điều mới hơn HotLoop core 4.33.1, bản phát hành mới nhất. Một số phần có thể chưa có trong bản bạn đã cài. [Ghi chú phát hành](/vi/releases/) cho biết điều gì đã thay đổi.
:::

Trỏ một thiết bị tới broker của HotLoop và nó hiện ra. Cảm biến của nó đọc, công tắc của nó hiển thị trạng thái, các thực thể của nó mang tên, đơn vị và lớp mà nó đã thông báo. Không ai phải gõ danh sách tag.

Discovery không bao giờ tự ra lệnh cho thứ gì. Mọi điểm nó tạo ra đều chỉ đọc, và giữ nguyên như vậy cho đến khi quản trị viên chấp nhận thiết bị. Sau đó quản trị viên tự tay kích hoạt từng điểm, nhìn đúng topic mà lệnh sẽ đi tới. Một thiết bị tự thông báo là một thiết bị cho bạn biết nó là gì. Điều đó hữu ích. Nhưng nó không cho thiết bị quyền đóng cắt một rơ-le trong nhà máy của bạn.

Đó là quy tắc cho một nhà máy, và là mặc định. Một ngôi nhà là nơi duy nhất nó bị đảo ngược: xem [Hồ sơ gia đình](#hồ-sơ-gia-đình).

## Hồ sơ gia đình

Một bản cài đặt gia đình (`profile: home` trong chart, `HOTLOOP_PROFILE=home`) không theo quy tắc ở trên. Nó chấp nhận mọi thiết bị tìm thấy và kích hoạt mọi điểm nhận lệnh, kể cả khóa và cửa, và bật việc ghi (`HOTLOOP_ALLOW_WRITES` mặc định là true ở đó; một triển khai ghi false thì giữ false).

Lý do. Quy tắc đúng ở nơi một người trong nhà máy biết điểm nào của thiết bị làm di chuyển thép. Trong một ngôi nhà, người cắm đèn là người đã nhấp chấp nhận và kích hoạt, cho từng điểm của từng thiết bị, và một chủ nhà phải tìm một màn hình trước khi "tắt đèn" hoạt động thì chưa được trao một ngôi nhà. Vì vậy, một bản cài đặt gia đình điều khiển mọi thiết bị nó tìm thấy.

Chính xác nó làm gì:

- Mọi thiết bị được phát hiện đã trở thành thiết bị (một nguồn có `autoCreate`, như broker nhúng) đều được chấp nhận, với tư cách tác nhân `home profile`, trong vòng vài giây sau thông báo đầu tiên.
- Mọi điểm của một thành phần có chủ đề lệnh được kích hoạt, bằng chính lệnh gọi kho mà trình soạn thẻ thực hiện, và thực thể điều khiển của nó xuất hiện. Một cảm biến không có chủ đề lệnh thì không có gì để kích hoạt và vẫn chỉ đọc.
- Mỗi thẻ chỉ được kích hoạt một lần. Một điểm mà người dùng tắt thì vẫn tắt, và một thiết bị mà người dùng tự chấp nhận thì để cho họ tự quản.
- Mỗi hành động này là một dòng kiểm toán trên thiết bị, "home profile armed N point(s)", và bản thân các lần ghi đi qua cùng cổng ghi, với cùng kiểm tra phạm vi và cùng kiểm toán như mọi lần ghi khác.

Điều không thay đổi: một nhà máy, một thiết bị Edge và mọi bản cài không có profile đều giữ quy tắc ở trên. Chúng cũng giữ `safety.allowWrites: false`. Việc một người được phép ra lệnh gì vẫn do các vai trò của HotLoop quyết định. Một đứa trẻ vẫn không mở được khóa cửa, vì vai trò chỉ gồm `light`, `fan` và `switch` ([Xác thực và người dùng](/vi/iot/authentication/)). Profile kích hoạt các điểm, còn vai trò của người dùng quyết định ai được dùng chúng.

## Những thiết bị nào tự thông báo

Định dạng là loại dùng các topic như `homeassistant/sensor/kitchen/power/config`. Nó mang tên của dự án đã định nghĩa ra nó. HotLoop nói được định dạng này vì các nhà sản xuất phát hành theo nó, và đó là toàn bộ mối quan hệ.

| Nhà xuất bản | Cách nó đến đây | Chúng tôi kiểm thử nó với cái gì |
|---|---|---|
| **ESPHome** (thành phần `mqtt:` của nó) | theo từng thành phần, bật theo mặc định, retained | đầu ra ghi lại từ các nút thật (xem bên dưới) |
| **Zigbee2MQTT** | theo từng thành phần, có mẫu trên gần như mọi thứ | đầu ra ghi lại từ các bản cài đặt thật |
| **Tasmota** | định dạng riêng của nó, bên dưới | đầu ra ghi lại từ chín thiết bị thật |
| **Shelly** (Gen2, Gen3, Gen4) | không thông báo gì cả; học từ các trạng thái nó xuất bản, bên dưới | đầu ra ghi lại từ mười lăm bộ thông điệp thật và tài liệu của nhà sản xuất |
| Bất cứ thứ gì khác xuất bản định dạng này | tương tự | chính các quy tắc của định dạng |

ESPHome được đối chiếu với các bản ghi từ nút thật, giống như Zigbee2MQTT.

Các bản ghi là những thông điệp mà một bản cài thật đã phát hành. Người vận hành nó đã bắt lại, có ghi nhà phát hành, phiên bản và thiết bị, và không thay đổi gì ngoài khoảng trắng của JSON.

## Tasmota

Tasmota hiện tại không phát hành định dạng `homeassistant/`, vì tài liệu của nó nói định dạng này đã bị gỡ khỏi mọi bản build. Thứ nó phát hành, dạng retained, là định dạng riêng của nó:

- `tasmota/discovery/<MAC>/config`: thiết bị (topic của nó, mẫu full topic, các rơ-le và đèn, các từ bật và tắt, các từ last will);
- `tasmota/discovery/<MAC>/sensors`: những gì cảm biến của nó đang đọc ngay lúc đó.

Cả hai đều do `TasDiscovery` trong `xdrv_12_discovery.ino` của Tasmota viết ra (đọc tại arendst/Tasmota `development` 5c295fb, 2026-10-12). HotLoop biến cả hai thành cùng các thành phần mà mọi nhà phát hành khác tạo ra. Mọi thứ sau đó là một đường mã duy nhất: màn hình Discovered, chấp nhận, kích hoạt, Safe writes và việc đọc. MAC là danh tính của thiết bị. Một thiết bị còn thông báo theo định dạng `homeassistant/` (firmware cũ có SetOption19) vẫn là cùng một thiết bị.

| Tasmota nói | HotLoop tạo ra |
|---|---|
| một rơ-le (`rl` 1) | một công tắc: đọc `stat/<topic>/POWER` (`POWER1`, `POWER2` và tiếp theo khi có nhiều hơn một), bằng chính các từ bật và tắt của thiết bị; ra lệnh `cmnd/<topic>/POWER[n]` với ON hoặc OFF |
| một đèn (`rl` 2) | một đèn: bật và tắt theo cách tương tự. Với một bộ điều sáng, mức của nó là khóa `Dimmer` của `tele/<topic>/STATE`, từ 0 đến 100, và được đặt bằng `cmnd/<topic>/Dimmer` |
| mỗi con số trong thông điệp cảm biến | mỗi con số là một cảm biến, đọc từ `tele/<topic>/SENSOR` theo đường dẫn của nó (`ENERGY` `Power`, `SCD40` `CarbonDioxide`), với đơn vị và lớp mà Tasmota gán cho tên đó. Mảng của một đồng hồ ba pha là một cảm biến cho mỗi pha |
| last will của nó | khả năng sẵn sàng: `tele/<topic>/LWT`, với các từ Online và Offline của chính thiết bị |

Topic được dựng theo cách Tasmota dựng: full topic của nó với `%prefix%` và `%topic%` đã được điền. Thiết bị mà chủ của nó đã đổi full topic sẽ được đọc và nhận lệnh trên đúng các topic nó thực sự dùng. Ví dụ là `tasmota/35D7A0/%prefix%/` và `bi/test/%topic%/%prefix%`.

HotLoop nói rõ những gì nó không đọc, trong phần vấn đề của nguồn, và không bao giờ im lặng về điều đó. Điều này gồm rèm cuốn, đầu vào công tắc, nút bấm, iFan và camera. Nó cũng gồm màu của đèn màu và độ sáng của thiết bị có hơn một đèn. Không có gì trong các bản ghi cho thấy những thứ đó hoạt động, nên ở đây không khẳng định là đọc được chúng.

**Hỏi.** Tasmota báo một rơ-le khi nó thay đổi và báo mọi thứ mỗi năm phút. Vì vậy khi một thiết bị bắt đầu được đọc, HotLoop gửi một tin nhắn rỗng tới `cmnd/<topic>/POWER`. Tasmota trả lời bằng trạng thái của mọi rơ-le và không di chuyển gì. Nếu không có bước này, thiết bị chưa đổi gì sẽ đọc là không rõ tới năm phút sau khi HotLoop khởi động. Tin nhắn rỗng và đi tới topic kết thúc bằng `POWER`. Nguồn chỉ nghe thì không gửi gì cả.

**Độ sáng của đèn** đến cùng telemetry của Tasmota, mỗi năm phút trừ khi `TelePeriod` của thiết bị ngắn hơn. Nó không đến ngay lúc thay đổi. Bật và tắt thì đến ngay.

**Trên mỗi broker** định dạng này là một công tắc (`tasmota` trên broker, trong Settings, MQTT). Broker thêm vào bây giờ có nó bật, và broker nhúng luôn có nó. Broker đã có từ trước tiếp tục lắng nghe y như cũ, nên nó tắt cho đến khi ai đó bật. Tắt nghĩa là HotLoop thậm chí không subscribe `tasmota/discovery/#` ở đó.

Một cấu hình không đáng tin, như mọi cấu hình khác. HotLoop từ chối từng trường hợp dưới đây kèm lý do, và không tạo gì:

- một tin nhắn xuất bản dưới MAC không phải MAC mà nó nêu tên;
- một full topic không có `%topic%`, hoặc có ký tự đại diện;
- một topic có dấu gạch chéo trong đó;
- một từ "bật" có dấu nháy trong đó;
- một phiên bản nó không biết.

 Tên cảm biến có dấu nháy trong đó không bao giờ đến được một template.

**Cái này được kiểm thử với gì.** Thông điệp thật của chín thiết bị, chụp từ chính bảng điều khiển của Tasmota:

| Bản ghi | Thiết bị | Nguồn |
|---|---|---|
| esp32-8relay-13.4.0 | bo mạch ESP32, 8 rơ-le, Tasmota 13.4.0 | github.com/arendst/Tasmota/issues/20953 |
| esp32-zigbee-gateway-reboots-15.3.0.1 | ESP32 không có rơ-le, ba lần khởi động | github.com/arendst/Tasmota/issues/24487 |
| esp8266-sps30-scd40-airsensor-14.1.0 | cảm biến CO2 và bụi hạt, 14.1.0 | github.com/arendst/Tasmota/issues/24780 |
| esp8266-sps30-scd40-airsensor-15.4.0-invalid-json | cùng chiếc hộp đó trên 15.4.0, có firmware xuất bản JSON với dấu phẩy ở cuối | cùng vấn đề đó |
| nous-a1t-energy-plug-14.5.0 | ổ cắm NOUS A1T có đo năng lượng | github.com/arendst/Tasmota/issues/23094 |
| olimex-esp32-poe-counter-custom-fulltopic-14.5.0 | bộ đếm và đồng hồ ba pha, full topic đã đổi | github.com/arendst/Tasmota/issues/23775 |
| shelly-dimmer2-15.3.0.3 | Shelly Dimmer 2 chạy Tasmota | github.com/arendst/Tasmota/issues/24560 |
| tuyamcu-energy-meter-custom-fulltopic-14.5.0 | đồng hồ năng lượng TuyaMCU, full topic đã đổi | github.com/arendst/Tasmota/issues/23165 |
| wemos-2relay-15.1.0.1 | hai rơ-le, từ nhật ký bảng điều khiển của chính tác giả Tasmota | github.com/arendst/Tasmota/issues/24006 |

Hiện nay điều này được kiểm chứng bằng đầu ra đã ghi của thiết bị thật. Các bản ghi thiếu hai thứ. Một là độ sáng, vì dòng `tele/STATE` của bộ điều sáng bị hỏng trong nhật ký nguồn của nó. Khóa `Dimmer` của nó nằm trong `STATUS11` của cùng bản ghi, thứ mà Tasmota dựng bằng cùng một hàm. Hai là việc truy vấn công suất được trả lời. Các bản ghi cho thấy câu hỏi và câu trả lời từ console của Tasmota. Chúng không cho thấy HotLoop hỏi, nên bước đó chưa được chứng minh ở đây.

## Shelly

Shelly Gen2, Gen3 hoặc Gen4 không thông báo gì cả. Không có topic cấu hình nào để chờ. Khi bật MQTT và bật thông báo trạng thái, thiết bị xuất bản toàn bộ trạng thái của từng thành phần lên `<prefix>/status/<component>` mỗi lần nó thay đổi. Các thành phần là `switch:0`, `cover:0`, `light:0`, `input:0` và một `boolean:200` ảo. Last will của nó đi lên `<prefix>/online`. Vì vậy HotLoop học về thiết bị từ chính những gì nó nói. Đó là các thành phần nó đã xuất bản, các trường mà mỗi thành phần mang theo, và MAC từ trạng thái `sys`. Prefix mặc định là id của thiết bị (`shellyplus2pm-485519968144`), tức là model và MAC của nó. Thiết bị dùng prefix mặc định không phải chờ `sys`. Thiết bị dùng prefix do ai đó gõ (`ShellyLichtGarten`) phải xuất bản `sys` trước. Cho đến lúc đó HotLoop không thể phân biệt nó với thiết bị khác, nên phần vấn đề của nguồn nêu tên nó và HotLoop không tạo gì.

Những gì đã học được giữ theo từng prefix và chỉ tăng lên. Thành phần im lặng không có nghĩa là đã bị gỡ. Một trạng thái có ít nội dung hơn trạng thái trước không lấy đi gì cả. Vì vậy khởi động lại không làm thiết bị mất bộ phận. Mọi thứ sau đó đi theo con đường mà mọi bên xuất bản khác đi. Đó là màn hình Discovered, việc chấp nhận, kích hoạt từng điểm, Safe writes và việc đọc.

| Shelly nói | HotLoop tạo ra |
|---|---|
| `switch:n` có `output` | một công tắc: đọc `output` từ `<prefix>/status/switch:n`; ra lệnh `<prefix>/command/switch:n` với `on` hoặc `off` |
| `light:n` | một đèn theo cách tương tự, với `set,true` và `set,false`; có `brightness` trong trạng thái, một mức từ 0 đến 100, gửi dưới dạng `set,true,<level>` |
| `cover:n` | một cover: đọc `state` (open, closed, opening, closing, stopped) và gửi `open`, `close` và `stop`. Một cover nói `pos_control` là đã hiệu chuẩn, nên nó cũng đọc `current_pos` và được gửi `pos,<n>`; cái không phải thì chỉ mở và đóng |
| `apower`, `voltage`, `current`, `freq`, `pf`, `aenergy.total`, `temperature.tC` trên một switch, light hoặc cover | mỗi cái một cảm biến, theo W, V, A, Hz, Wh và độ C, với lớp mà tài liệu của Shelly gán cho chúng |
| `input:n` | một cảm biến nhị phân của `state` của nó |
| `devicepower:n`, `voltmeter:n`, `illuminance:n`, `presencezone:n` | cảm biến và cảm biến nhị phân của pin, nguồn ngoài, điện áp, mức sáng, sự hiện diện và số lượng vật thể |
| `boolean:n`, `number:n`, `enum:n` (thành phần ảo) | cảm biến chỉ đọc. Đặt một thành phần ảo là một lệnh gọi RPC, mà cái này không làm, và mỗi cái được nêu trong các vấn đề của nguồn |
| last will `online` của nó | khả năng sẵn sàng, với `true` và `false` riêng của Shelly |

Trang MQTT của nhà sản xuất liệt kê các lệnh này dưới MQTT Control, và các bài kiểm thử buộc HotLoop theo đúng danh sách đó. Công tắc nhận `on`, `off` và `toggle`. Đèn nhận `set,<bool>,<brightness>`, còn cover nhận `open`, `close`, `stop` và `pos,<n>`. Mỗi lệnh là một lệnh ghi qua cổng, do con người kích hoạt.

**Hỏi.** Shelly xuất bản một thành phần khi nó thay đổi, nên thiết bị chưa đổi sẽ đọc là không rõ cho đến lúc đó. Khi một thiết bị bắt đầu được đọc, HotLoop gửi `status_update` tới `<prefix>/command`. Cũng trang đó nói rằng việc này khiến thiết bị xuất bản trạng thái các thành phần của nó và không di chuyển gì. Chỉ là một từ đó, gửi tới topic kết thúc bằng `/command`, trong khi nguồn chỉ nghe thì không gửi gì. Việc này xảy ra mỗi lần bắt đầu đọc thiết bị, nên kích hoạt liên tiếp nhiều điểm sẽ hỏi nhiều lần.

**Thiết bị cần bật những gì.** Bật MQTT, kèm địa chỉ broker, và thông báo trạng thái (`status_ntf`), và để nhận lệnh thì bật điều khiển (`enable_control`). Broker riêng của HotLoop có một hồ sơ đăng nhập `shelly`, đặt tên theo prefix của thiết bị. Nó cho phép thiết bị xuất bản trạng thái và nghe `<prefix>/command`, không gì khác.

**Những gì nó không đọc.** Phần vấn đề của nguồn nói rõ, và HotLoop không bao giờ im lặng. Điều này gồm thành phần thuộc loại chưa được cho xem. Ví dụ là `lora:100` trên Gen4 có bộ mở rộng LoRa, một `pm1` và một `em`. Nó gồm công tắc hoặc cover bỏ trống trường dùng để đọc. Nó cũng gồm cài đặt của một thành phần ảo. Sự kiện đầu vào (bấm đúp, bấm giữ) đến trên topic thông báo RPC, `<prefix>/events/rpc`. HotLoop không đọc chúng, và chỉ đọc `state` của đầu vào. Prefix có hơn hai cấp (`home/garage/boiler`) không được nghe; một hoặc hai cấp thì được. Không có gì được gửi qua RPC.

**Trên mỗi broker** đây là một công tắc (`shelly` trên broker, trong Settings, MQTT). Broker thêm vào bây giờ có nó bật, và broker nhúng luôn có nó. Broker đã có từ trước tiếp tục lắng nghe y như cũ, nên nó tắt cho đến khi ai đó bật. Nó là công tắc vì các topic nó nghe, `+/status/+`, rất rộng. Broker mang thứ khác dưới `*/status/*` sẽ muốn tắt nó. Tắt nghĩa là HotLoop không subscribe chúng ở đó.

Nó không đáng tin như mọi topic khác. HotLoop bỏ qua từng trường hợp sau:

- một prefix không phải chữ cái, chữ số và `_.-`;
- một thành phần không có dạng `kind:number`;
- một payload không phải đối tượng, hoặc lớn hơn 64 KiB;
- một thiết bị khai báo hơn 64 thành phần;
- hơn 512 thiết bị đang được học cùng lúc.

Nó từ chối một cấu trúc được lưu dưới một prefix mà lại nói mình thuộc prefix khác.

**Cái này được kiểm thử với gì.** Mười lăm bộ thông điệp thật và chính tài liệu của nhà sản xuất.

| Bản ghi | Thiết bị | Nguồn |
|---|---|---|
| plus-1-fw1.4.2-switch-rpc | Plus 1, firmware 1.4.2 | github.com/iobroker-community-adapters/ioBroker.shelly/issues/1055 |
| plus-2pm-cover-mode | Plus 2PM làm cửa cuốn, đã hiệu chuẩn | cùng kho mã, issues/1088 |
| 1pm-mini-gen3-fw2.0.0-switch | 1PM Mini Gen3, 2.0.0 | cùng nơi, issues/1592 |
| 2pm-gen3-fw2.0.1-beta3-switch | 2PM Gen3, 2.0.1-beta3, hai kênh | cùng nơi, issues/1627 |
| 2pm-gen4-lora-addon | 2PM Gen4 có bộ bổ sung LoRa | cùng nơi, issues/1349 |
| plug-s-gen3-fw2.0.1-beta1-switch | Plug S Gen3 | cùng nơi, issues/1594 |
| pro4pm-gen2-fw2.0.1-switch-set | Pro 4PM, 2.0.1, MAC của người đăng đã bị che | cùng nơi, issues/1640 |
| pro-dimmer-2pm-fw1.3.0-light | Pro Dimmer 2PM | cùng nơi, issues/974 |
| dimmer-gen3-light-sys | Dimmer Gen3 | github.com/enesbcs/shellyteacher4domo/issues/65 |
| pill-gen3-fw1.8.99 | Pill, 1.8.99, có vôn kế | kho mã ioBroker, issues/1232 |
| presence-gen4-fw2.1.99-dev | Presence Gen4, ba vùng | cùng nơi, issues/1228 |
| frankever-sprinkler-virtual-components | một bộ điều khiển tưới có tiền tố riêng, thành phần ảo | cùng nơi, issues/1207 |
| official-docs-component-status | các ví dụ thành phần của nhà sản xuất: Plus 1PM, Plus 2PM, H&T, Pro 1, WDUS | shelly-api-docs.shelly.cloud |
| official-docs-mqtt-control | các lệnh MQTT Control của nhà sản xuất | cùng nơi |
| official-docs-mqtt-page, official-docs-notifications | trang MQTT của nhà sản xuất và các ví dụ thông báo | cùng nơi |

Hai trong số đó không thể dựng thành thiết bị, và các bài kiểm thử nói rõ như vậy. Prefix của Pro 4PM có phần che của người đăng (`xxxx`) và không có `sys`. Prefix của đèn vườn là một prefix riêng và cũng không có `sys`. Cả hai đều chờ MAC của mình, như một thiết bị thật sẽ làm.

**Điều này được kiểm chứng bằng bản ghi và tài liệu, không phải bằng một chiếc Shelly trên bàn thử.** Hiện chưa có chiếc nào ở đây, nên các trạng thái là những gì thiết bị thật đã xuất bản. Các topic HotLoop đọc là các topic mà những thiết bị đó đã dùng. Các lệnh có dạng mà nhà sản xuất ghi trong tài liệu. Các bản ghi không cho thấy một lệnh làm rơ-le đóng cắt hay cover chạy tới một vị trí. Chúng cũng không cho thấy câu trả lời của `status_update`. Khi có một chiếc Shelly trên bàn thử, đó là ba việc cần thử đầu tiên.

## Điều gì xảy ra khi có thứ tự thông báo

1. **Nó xuất hiện.** Trên broker nhúng, thiết bị tự thông báo sẽ thành thiết bị HotLoop ngay lập tức. Nó có giao thức `mqtt` và không được đặt lên cây. Nó được đặt tên theo cái tên nó tự xưng (`kitchen-plug`, rồi `-2` nếu trùng). Nó được đọc. Các tag của nó được đặt tên theo những gì nó thông báo (`power`, `relay`). Các thực thể của nó nhận tên, loại thiết bị, loại trạng thái, đơn vị, danh mục và biểu tượng mà cấu hình cho. Thực thể mà cấu hình nói là tắt theo mặc định sẽ bắt đầu ở trạng thái vô hiệu hóa.
2. **Không có gì được kích hoạt.** Mọi tag đều được tạo ở chế độ chỉ đọc. Công tắc, số hay văn bản nhận thực thể điều khiển ngay, ở trạng thái chưa kích hoạt (`armed: false`). Một màn hình hay tự động hóa có thể gọi tên `switch.kitchen_plug_relay` từ ngày đầu. Nó bắt đầu hoạt động vào lúc một người kích hoạt điểm đó, và không sớm hơn.
3. **Quản trị viên quyết định.** Devices, Discovered. Trang cho biết ai đã thông báo nó (trên broker nhúng, là tài khoản đăng nhập và client id đã xuất bản cấu hình của nó). Trang liệt kê mọi thành phần mà thiết bị sẽ tạo và mọi topic nó đọc. Trang đưa đầy đủ từng topic lệnh, và những gì cần xem:

   - một topic lệnh nằm ngoài các topic mà thành phần đọc (một "cái đèn" mà các lệnh đi tới `cmnd/boiler/POWER`);
   - một topic lệnh nằm trong tiền tố khám phá, hoặc một cái mà thiết bị khác cũng tuyên bố;
   - một cấu hình yêu cầu lệnh retained, vì một lệnh retained phát lại mỗi lần thiết bị kết nối lại;
   - các mẫu mà HotLoop không thể đánh giá, và các khóa cấu hình mà định dạng không định nghĩa.

   **Accept** giữ thiết bị ở chế độ đọc và cho phép kích hoạt các điểm của nó, từng điểm một, trong trình soạn tag. Nó không kích hoạt gì cả. Nếu thiết bị gợi ý một khu vực và một nút trên cây có đúng tên đó, hộp thoại chấp nhận sẽ điền sẵn. Bên xuất bản không được tự xếp mình vào Boiler Room; một người bấm chấp nhận. **Ignore** bỏ thiết bị, tag và thực thể (lịch sử vẫn còn, như mọi thiết bị) và giữ nó ở trạng thái bị bỏ khi nó thông báo lại. Xóa một thiết bị được phát hiện cũng giống như bỏ qua nó, vì thiết bị cứ thông báo mãi sẽ quay lại.

## Điều gì xảy ra khi thiết bị đổi thông báo của nó

**Tài khoản đăng nhập khác bị giữ lại để xem xét, dù nó nói gì.** Trên broker nhúng, thiết bị nhớ tài khoản đăng nhập đã được chấp nhận. Một tài khoản khác thông báo cùng thiết bị sẽ bị giữ lại để xem xét, với hai tài khoản đặt cạnh nhau. Điều này đúng ngay cả khi cấu hình giống từng chữ, và nhật ký ghi một cảnh báo. Hoặc ai đó đã chuyển thiết bị sang tài khoản mới, hoặc một tài khoản đang thông báo thiết bị không phải của nó. Apply thì tài khoản mới là tài khoản được chấp nhận. Reject thì tài khoản đó thông báo điều tương tự vẫn bị từ chối.

**Cấu hình thay đổi dưới một thiết bị đã được chấp nhận sẽ bị giữ lại để xem xét.** Cấu hình đã chấp nhận vẫn tiếp tục chạy. Màn hình Discovered cho thấy thay đổi theo từng trường, cái đang chạy so với cái đã thông báo, và quản trị viên áp dụng hoặc từ chối. Đơn vị chuyển từ °C sang °F là cách một con số sai có được vẻ ngoài đáng tin. Topic trạng thái trỏ sang chỗ khác cũng vậy. Việc áp dụng một thay đổi không bao giờ đổi việc một điểm có được kích hoạt hay không: đó là quyết định của con người và vẫn là của con người.

Cập nhật firmware, tên thiết bị mới, model mới hay biểu tượng khác tự động được áp dụng. Không ai phải bấm vì một lần tăng phiên bản.

Trước khi có ai chấp nhận một thiết bị, thông báo mới nhất luôn được áp dụng: chưa ai xây dựng trên nó.

**Cấu hình rỗng sẽ rút một thành phần.** Các điểm của nó đọc là xấu, ghi "đã bị bên xuất bản rút lúc 14:02", và không có gì bị xóa. Báo động trên điểm đó giữ mục tiêu của mình và cho biết vì sao nó xấu. Nếu cùng thành phần đó quay lại, nó được phục hồi. Cho đến khi nó gửi giá trị mới, nó đọc là "đã thông báo lại sau khi bị rút; đang chờ giá trị tiếp theo". Nó không bao giờ đưa giá trị từ trước lúc nó rời đi ra như thể còn hiện hành. Thiết bị chưa ai chấp nhận mà rút mọi thành phần của nó sẽ biến mất, vì chưa ai xây gì trên nó.

**Khi Zigbee2MQTT đổi tên thiết bị**, nó xóa các topic cấu hình cũ và thông báo topic mới với cùng unique ID. HotLoop khóa các thành phần theo unique ID. Vì vậy đó là một lần rút và một lần phục hồi cách nhau một giây, và không mất gì.

## Thiết bị được phát hiện được đọc như thế nào

Một trạng thái đi qua value template của thành phần, nếu có, rồi qua phép khớp riêng của thành phần: Cảm biến nhị phân dùng `payload_on`/`payload_off` (`ON`/`OFF` theo mặc định). Công tắc dùng `state_on`/`state_off`. Số được đọc như số, và select được đọc như một trong các lựa chọn của nó. **Bất cứ thứ gì không khớp là một lần đọc xấu kèm lý do**, hiển thị trên ô:

- `"CLOSE" is neither payload_on "CLOSED" nor payload_off "OPEN"`
- `value_json has no key 'temperature'`
- `"unavailable" is not a number`
- `the publisher sent no value` (nó gửi `None`, `null`, không gì, hoặc `unknown`)
- `no update for 300 s (expire_after)`

Trường hợp đầu là thật: Zigbee2MQTT 1.41.0 thông báo cảm biến cửa sổ của một Avatto TRV07 theo cách đó. Người ghi lại đã mở một issue vì cửa sổ không bao giờ hiện ra. HotLoop hiện nó là xấu và nói vì sao thay vì đoán.

**Availability** là liên kết của thiết bị, không phải một lần đọc. Khi thiết bị nói nó offline trên topic availability của mình, nó hiện là ngắt kết nối. Nó nói bằng lời của chính nó: "thiết bị báo nó đang offline (plug/status = offline)". Các thực thể của nó không khả dụng. Cho đến khi tin availability đầu tiên đến, thiết bị có cấu hình availability thì chưa khả dụng. Đó là quy tắc của định dạng, và là quy tắc đúng. Phiên broker không bị ngắt vì việc này: nó dùng chung với mọi thiết bị khác trên broker đó.

`expire_after` khiến một giá trị thành xấu sau chừng đó giây không cập nhật. `off_delay` tắt một cảm biến nhị phân sau chừng đó giây. Cấu hình nói rằng thiết bị không bao giờ gửi tín hiệu tắt. Các attribute JSON được gắn vào thực thể, tối đa 64 khóa và 8 KiB. Các attribute của chính HotLoop (`friendly_name`, `source`, `armed` và các thứ còn lại) luôn thắng.

Một thành phần không có topic trạng thái đọc xấu mãi mãi. HotLoop không bao giờ giả định một trạng thái từ một lệnh.

## Kích hoạt một lệnh, từng điểm một

Không có gì được ra lệnh cho đến khi ba điều là đúng, theo thứ tự này:

1. **Một người đã chấp nhận thiết bị.** Cho đến lúc đó trình soạn tag sẽ không kích hoạt điểm nào của nó, và báo "hãy chấp nhận thiết bị trước". Safe writes cũng từ chối lệnh của nó, nên một dòng sửa tay hay một bản sao lưu cũ đã kích hoạt sẽ không đi đến đâu.
2. **Một người đã kích hoạt điểm**, trong trình chỉnh sửa tag, từng điểm một. Trước ô đánh dấu, trình chỉnh sửa cho biết các lệnh đi đâu và gửi gì: "Commands go to `plug/relay/set`, sending ON or OFF."
3. **Safe writes cho lệnh đi qua**, như mọi lệnh ghi khác. Việc đó cần bật ghi và công tắc MCP cho agent. Nó cũng cần phạm vi của tag, các kiểm tra riêng của thực thể và một phiên đang hoạt động. Cuộc gọi được kiểm toán kèm call id, dù bị từ chối hay không, và lần chạy thử hỏi chính xác những câu hỏi như vậy.

Những gì đi ra là những gì cấu hình nói. Công tắc gửi `payload_on` và `payload_off`, nút bấm gửi `payload_press`, và select gửi lựa chọn. Số hay văn bản gửi giá trị. Số nguyên đi ra như số nguyên (`5` chứ không phải `5.0`), và command template của cấu hình được áp dụng khi có. Nút bấm được bấm một lần. Việc "nhả" của nó sẽ là lệnh thứ hai mà thiết bị chưa bao giờ yêu cầu, nên nút bấm được phát hiện là single shot.

Đèn nhận `payload_on`/`payload_off`, và đèn theo schema JSON nhận `{"state":"ON"}`. Độ sáng đi tới topic lệnh độ sáng của nó, theo phần trăm, quy đổi theo `brightness_scale` của chính đèn và làm tròn. Đèn theo schema JSON nhận `{"state":"ON", "brightness":128}`. Cover nhận `payload_open`, `payload_close` hoặc `payload_stop`. Nó cũng nhận một vị trí, quy đổi từ phần trăm sang `position_closed`..`position_open` của chính nó qua `set_position_template`. Van nhận payload mở và đóng. Van báo vị trí còn nhận `position_open` và `position_closed`, một vị trí trên topic lệnh của nó, và `payload_stop` một lần. Lệnh dừng của van được phát hiện là single shot, như nút bấm. Payload mà cấu hình tắt bằng `null` là lệnh mà cổng từ chối, kèm lý do. Cover không có lệnh dừng là một trường hợp như vậy.

Cổng từ chối một lệnh, kèm lý do, khi:

- chưa ai chấp nhận thiết bị;
- broker mà nó nằm trên đó chỉ lắng nghe;
- nhà xuất bản đã rút lại thành phần;
- mẫu lệnh của nó nằm ngoài tập con ("command template not supported: filter `regex_replace` is not supported at column 12"). Không bao giờ là "gửi giá trị thô thay thế";
- cấu hình của nó không có topic lệnh;
- cấu hình của nó không có payload cho điều được yêu cầu. Ví dụ là lệnh dừng trên cover mà cấu hình ghi `payload_stop: null`. Các trường hợp khác là một lựa chọn mà select không có và độ sáng trên 100%. Payload được dựng ngay trong bước kiểm tra, nên lần chạy thử cũng trả lời không.

**Lệnh retained theo cấu hình.** Nếu cấu hình yêu cầu `retain: true`, HotLoop xuất bản lệnh của thành phần đó ở dạng retained. Nó nói rõ điều này ở mọi nơi một người phải quyết định. Màn hình Discovered đánh dấu nó và trình soạn tag nói bằng lời thường. Hãy hiểu điều đó nghĩa là gì trước khi kích hoạt. Broker giữ lệnh cuối cùng và đưa cho thiết bị mỗi lần nó kết nối lại. Việc đó có thể xảy ra lúc ba giờ sáng, khi không ai đụng tay vào gì cả. Lệnh vẫn đã đi qua cổng và vẫn nằm trong dấu vết kiểm toán kèm tên người chịu trách nhiệm. Nó chỉ xảy ra lần nữa.

Không có "xuất bản cái này lên topic kia" ở bất cứ đâu: không trong tự động hóa, không trong script, không trong MCP. Đó sẽ là cửa hông vòng qua cổng với cái tên dễ nghe hơn. Trong mã, có hai thứ trong phần phát hiện xuất bản: lệnh ghi của trình điều khiển, mà chỉ cổng mới tới được, và birth. Một guard test kiểm tra kiểu của gói trình điều khiển. Nó làm hỏng bản build nếu bất cứ thứ gì khác gọi một trong hai, và một lối vòng được cài thử chứng minh bài kiểm thử có tác dụng.

## Mẫu

Không có Python, không có engine Jinja. Nó bao gồm tra cứu, một điều kiện, một dict dùng làm bảng tra và vài bộ lọc. Không có vòng lặp, nên một template tốn đúng bằng độ dài của nó.

`{% set name = value %}` có, và chỉ dạng đó. Zigbee2MQTT viết chế độ của mỗi bộ điều nhiệt thành `{% set values = {'manual':'heat', ...} %}` rồi tra cứu nó. Bạn không thể tin một bộ điều nhiệt mà chế độ của nó không đọc được. Không có namespace, không có giải nén và không có dạng khối. `.keys()` có, nhưng chỉ ở vế phải của `in`, vì đó là nơi các template này dùng nó.

| <span class="sr-only">Chi tiết</span> | <span class="sr-only">Chi tiết</span> |
|---|---|
| Cấu trúc | văn bản, `{{ expr }}`, `{% if %}` / `{% elif %}` / `{% else %}`, `{% set name = value %}`, `{# comments #}`, điều khiển khoảng trắng bằng `-` |
| Biến | mẫu giá trị: `value`, `value_json` (chỉ khi payload là JSON), `entity_id`, `name`; mẫu lệnh: `value`, `entity_id`, `name` |
| Biểu thức | literal, `.attr`, `['key']`, `[0]`, cắt lát, `+ - * / // % **`, `~`, so sánh, `and or not`, `in`, `x if c else y`, `.get(key, default)` trên một ánh xạ, `in mapping.keys()` |
| Kiểm tra | `defined`, `undefined`, `none`, `number`, `integer`, `float`, `boolean`, `string`, `mapping`, `sequence`, `true`, `false`, `eq`, `ne`, `lt`, `le`, `gt`, `ge`, `in`, `odd`, `even`, `divisibleby` |
| Bộ lọc | `float`, `int`, `round`, `bool`, `default`/`d`, `string`, `lower`, `upper`, `capitalize`, `title`, `trim`, `replace`, `truncate`, `abs`, `length`/`count`, `min`, `max`, `tojson`, `to_json`, `from_json`, `is_defined`, `iif` |
| Hàm | `float()`, `int()`, `bool()`, `iif()`, `min()`, `max()` |

Khi định dạng ghi tài liệu một bộ lọc khác với Jinja gốc, HotLoop theo định dạng. Điều quan trọng nhất: **`float` và `int` không có giá trị mặc định sẽ thất bại** khi gặp thứ không phải số. Jinja gốc lặng lẽ trả về `0`. Đó chính là số không báo rằng bồn rỗng trong khi cảm biến đã ngừng trả lời.

Các giá trị được hiển thị theo cách `str()` của Python hiển thị, vì cấu hình của mọi nhà xuất bản được viết theo đó: `True`, `None`, `21.0` vẫn là `21.0`. Đó không phải chuyện thẩm mỹ. Cảm biến tiếp điểm của Zigbee2MQTT thông báo `payload_on: false` và khớp với `False` đã hiển thị.

**Khóa thiếu là lỗi trừ khi bạn đã xử lý nó.** Nếu payload không có `temperature`, `{{ value_json.temperature }}` là một lần đọc xấu và nói rõ như vậy. Nó không bao giờ là chuỗi rỗng. Hãy dùng `default`, `is defined` hoặc một `{% if value_json.x %}` trần để xử lý.

**Ngoài tập con này, bị từ chối ngay khi cấu hình đến**, kèm vị trí: "value template not supported: filter `regex_findall_index` is not supported at column 12". Thành phần vẫn được tạo, để bạn thấy nó tồn tại, và nó đọc là xấu kèm lý do đó. Không có kết xuất một phần theo kiểu cố hết sức và không có "dùng payload thô thay thế". Hai template thật bị từ chối. `now()` là một, vì giá trị của nó phụ thuộc vào lúc HotLoop đánh giá, không phụ thuộc vào thiết bị. Cái còn lại là template sự kiện của Zigbee2MQTT dựng mẫu regex bằng namespace và `regex_findall`.

Giới hạn: template tối đa 4 KiB, lồng sâu 32, đầu ra 64 KiB và số nguyên 64 bit. Tràn là lỗi, không bao giờ là quay vòng.

Các bộ lọc riêng của định dạng, không phải Jinja tiêu chuẩn, có các ca viết tay trích dẫn hành vi được ghi tài liệu mà mỗi bộ lọc buộc chúng tôi theo. Mọi mẫu trong các bản ghi đều phải phân tích được.

## HotLoop dựng cái gì từ cái gì

| Thành phần | Tag | Thực thể |
|---|---|---|
| `sensor` | `float` khi có đơn vị, lớp trạng thái hoặc lớp thiết bị dạng số, nếu không là `string` | sensor |
| `binary_sensor` | `bool` | binary_sensor |
| `switch` | `bool` | binary_sensor, và một thực thể điều khiển switch, chưa kích hoạt |
| `number` | `float`, với `min`/`max` của cấu hình làm phạm vi của tag | sensor, và một thực thể điều khiển number, chưa kích hoạt, có tối thiểu, tối đa và bước |
| `text` | `string` | sensor, và một thực thể điều khiển text, chưa kích hoạt |
| `select` | `string`, chỉ đọc một trong các tùy chọn của nó | sensor, và một select với các tùy chọn của cấu hình, chưa kích hoạt |
| `button` | `string`, nhận một lần nhấn và không đọc gì | một nút bắn một lần, chưa kích hoạt (thực thể đọc riêng của tag được tạo ẩn) |
| `light` | `bool` bật/tắt; `float` độ sáng 0 đến 100 % khi có | một đèn, chưa kích hoạt |
| `cover` | `string` trạng thái, cũng nhận `open`, `close` và `stop`; `float` vị trí 0 đến 100 % khi có | một cover, chưa kích hoạt |
| `valve` | `string` trạng thái; `float` vị trí 0 đến 100 % nếu báo; `bool` lệnh (mở hoặc đóng) và `bool` dừng, chỉ ra lệnh và không bao giờ đọc | một van, chưa kích hoạt, lệnh dừng của nó bắn một lần |
| `event` | `string`, loại sự kiện | một sự kiện |
| `device_automation` (một trigger) | `string`, `<type>_<subtype>` khi payload của nó đến | một sự kiện, mỗi trigger một cái |
| `lock` | `string`, đọc bằng chính từ của nó và nhận `lock`, `unlock`, `open` | một khóa, chưa kích hoạt |
| `fan` | `bool` bật/tắt; `float` tốc độ 0 đến 100 %; `string` chế độ cài sẵn và hướng; `bool` dao động, mỗi cái khi có | một quạt, chưa kích hoạt |
| `siren` | `bool` | một còi, chưa kích hoạt |
| `scene` | `bool`, một lần nhấn | một nút bắn một lần, chưa kích hoạt |
| `notify` | `string`, một thông điệp, chỉ ra lệnh và không bao giờ đọc | một bộ thông báo, chưa kích hoạt |
| `update` | `string` của phiên bản đã cài và mới nhất | một bản cập nhật: bật khi chúng khác nhau. Lệnh cài đặt của nó không bao giờ được gửi |
| `device_tracker` | `string`, `home`, `not_home` hoặc một vùng | một bộ theo dõi |
| `tag` | `string`, id của tag khi một cái được quét | một sự kiện |
| `climate` | `string` chế độ; `float` điểm đặt, điểm đặt thấp và cao và điểm đặt độ ẩm, mỗi cái với `min_temp`/`max_temp` của cấu hình (hoặc `min_humidity`/`max_humidity`) làm phạm vi; `float` nhiệt độ và độ ẩm phòng; `string` các chế độ quạt, xoay và cài sẵn và hành động; `bool` nguồn, chỉ ra lệnh và không bao giờ đọc; mỗi cái khi có | một bộ điều nhiệt, chưa kích hoạt |
| `humidifier` | `bool` bật/tắt; `float` điểm đặt độ ẩm trong phạm vi của nó; `string` chế độ và hành động; `float` độ ẩm phòng | một máy tạo ẩm, chưa kích hoạt |
| `water_heater` | `string` chế độ; `float` điểm đặt trong phạm vi của nó và nhiệt độ hiện tại; `bool` nguồn, chỉ ra lệnh và không bao giờ đọc | một bình nước nóng, chưa kích hoạt |
| `alarm_control_panel` | `string` trạng thái, đọc bằng từ của định dạng và nhận các hành động mà `supported_features` của nó liệt kê, mỗi cái với payload riêng | một bảng báo động, chưa kích hoạt |
| `vacuum` | `string` trạng thái, nhận các hành động mà `supported_features` của nó liệt kê; `float` pin; `string` tốc độ quạt, mỗi cái từ trạng thái JSON của nó | một robot hút bụi, chưa kích hoạt |
| `lawn_mower` | `string` hoạt động; `bool` bắt đầu cắt, tạm dừng và về đế, mỗi cái là một lần nhấn trên topic riêng, chỉ ra lệnh và không bao giờ đọc | một máy cắt cỏ, chưa kích hoạt |
| `camera` | `string`, một mã băm ngắn của ảnh mới nhất; bản thân ảnh được giữ trong bộ nhớ | một camera |
| `image` | tương tự, cho một ảnh trên `image_topic`; hoặc `string`, URL từ `url_topic` | một ảnh |

Đèn, cover, van, sự kiện, trigger và các dòng sau chúng ẩn các thực thể riêng của tag. Vật đó là một thực thể trên các màn hình. Mỗi tag vẫn được kích hoạt riêng. Vì vậy một cover mà bạn tin vị trí nhưng không tin lệnh mở và đóng có thể đúng là như vậy. Thứ có thêm giá trị sau khi được chấp nhận là một thay đổi cần xem xét. Ví dụ là firmware bắt đầu báo độ sáng. Khi một người áp dụng thay đổi, thực thể nhận vai trò cùng với tag.

Các tin trạng thái của đèn theo schema JSON được gộp lại, vì schema gửi những gì đã đổi. Tin chỉ có độ sáng, hoặc chỉ có `last_seen` của Zigbee2MQTT, giữ đèn ở trạng thái bật. Màu, nhiệt độ màu và hiệu ứng của nó được hiển thị như attribute và không nhận lệnh. Bật, tắt và độ sáng nhận lệnh. Màn hình Discovered nói điều này với đèn có màu. Các topic màu của đèn theo schema mặc định cũng vậy: không đọc, không nhận lệnh, và được liệt kê. Schema template không được hỗ trợ và nói rõ như vậy. Độ nghiêng của cover không được đọc hay nhận lệnh, và nói rõ như vậy.

Một trigger thiết bị chỉ kích hoạt trên `payload` riêng của nó: Zigbee2MQTT đặt mọi hành động của một nút bấm trên một topic, và mỗi trigger là một trong số đó. Một trigger không có `payload` kích hoạt với bất cứ thứ gì trên topic của nó.

Tốc độ quạt được đọc theo `speed_range_min`..`speed_range_max` của chính cấu hình, như định dạng quy định. Bước đầu tiên trên mức tắt là phần trăm đầu tiên. Mức mà cấu hình nói không thể xảy ra là một lần đọc xấu và nói rõ như vậy. Quạt ESPHome thông báo bốn bước mà báo 25 là một trường hợp, và nó không bao giờ đọc thành 625 phần trăm.

Màn hình Discovered liệt kê mọi topic mà lệnh của một thành phần có thể đi tới. Điều đó gồm topic độ sáng của đèn và topic tốc độ của quạt, ngoài topic chính. Nó đánh dấu từng topic nằm ngoài những gì thành phần đọc, nằm trong prefix, hoặc bị thiết bị khác nhận.

Khoảng setpoint của bộ điều nhiệt hay bình nước nóng là của chính cấu hình. Khi cấu hình không đưa, giá trị mặc định của định dạng được áp dụng. Đó là 7 đến 35 °C cho bộ điều nhiệt và 43,3 đến 60 °C cho bình nước nóng. Nó tính theo °F khi cấu hình ghi `temperature_unit: F`. Đó là khoảng của tag. Vì vậy cổng từ chối 31 °C với một van bộ tản nhiệt tối đa 30, trước khi gửi bất cứ gì. Các chế độ của nó là danh sách của cấu hình, và chế độ không có trong danh sách bị từ chối theo cách tương tự. Các màn hình chỉ đưa ra đúng những chế độ đó, và khi một thay đổi được áp dụng mang thêm chế độ mới, các màn hình cũng nhận nó.

`code` của bảng báo động là thứ màn hình của bên tiêu thụ hỏi trước khi gửi bất cứ gì. Trong HotLoop, cổng quyết định ai được phép kích hoạt hoặc tắt. Một người kích hoạt tag và mọi lệnh đều được kiểm toán, nên hành động được gửi đi đúng như cấu hình nói. Bảng mà command template của nó tự đòi mã (`{{ code }}`) không thể nhận lệnh: HotLoop không có mã để đặt vào đó, và màn hình Discovered nói rõ như vậy. `send_command_topic` của robot hút bụi không được dùng: một lệnh tùy ý chính là thứ HotLoop không thể kiểm tra so với cấu hình.

Hình của camera hay image được giữ trong bộ nhớ, hình mới nhất cho mỗi thành phần, tối đa 4 MiB. Nó được phục vụ bởi `GET /api/entities/{entity_id}/image`. HotLoop chỉ giữ khi các byte là JPEG, PNG, GIF hoặc WebP, bất kể `content_type` của cấu hình khai gì. SVG chạy được script, và một "hình" chạy script trên bất cứ ai mở màn hình Glass là một lỗ hổng. Tag của nó giữ một hash ngắn, nên lịch sử cho biết hình đổi lúc nào mà không cần cơ sở dữ liệu đầy JPEG. Hình được thông báo bằng URL là một liên kết, mà HotLoop chỉ hiển thị khi là http hoặc https và không bao giờ tải. Máy chủ tải bất cứ địa chỉ nào thiết bị nêu có thể bị chỉ tới bất cứ thứ gì trên mạng. Cả hai đều không được ghi vào logbook; camera đổi mỗi giây và tag_history đã có mọi thay đổi.

Mọi thành phần mà định dạng định nghĩa đều trở thành một thứ gì đó. Một thành phần mà nó không định nghĩa (một `kettle`) được lưu cùng những gì nó đã thông báo và được liệt kê là không tạo ra gì. Định dạng không có thành phần ngày, giờ hay datetime, nên danh sách này cũng không có.

Entity ID là của HotLoop, tạo từ thiết bị và tag. HotLoop bỏ qua `object_id` và `default_entity_id` của cấu hình, vì cấu hình không tự chọn tên của nó. Một cấu hình thù địch sẽ chọn `switch.boiler_main` trong không gian tên của HotLoop.

## Mọi thông báo đều không đáng tin cho đến khi một người chấp nhận

Mọi thứ một cấu hình nói đều đến từ bất cứ ai có thể xuất bản trên tiền tố. Vì vậy:

- tên và văn bản bị giới hạn độ dài và bị bỏ ký tự điều khiển, và màn hình hiển thị chúng là văn bản, không bao giờ là HTML;
- HotLoop từ chối topic có ký tự đại diện, topic `$` và `~` không có gốc để đặt vào đó. Nó đưa ra lý do;
- HotLoop từ chối cấu hình trên 64 KiB. Một thiết bị có tối đa 512 thành phần, và tối đa 256 thiết bị chờ quyết định trên một broker. Tin cấu hình vượt 200 mỗi giây bị bỏ và được đếm. Mọi lần từ chối đều được đếm và hiển thị trên màn hình Discovered, không bao giờ bị bỏ mà không một lời;
- HotLoop subscribe `<prefix>/+/+/config` và `<prefix>/+/+/+/config`, không bao giờ `#` dưới prefix. Một topic sâu lạc lõng không thể khiến nó phân tích bất cứ thứ gì;
- một payload trạng thái trên 256 KiB, hoặc không phải UTF-8, là một lần đọc xấu.

Khi bật kết nối ẩn danh trên broker nhúng, bất kỳ ai trên mạng cũng có thể thông báo thiết bị và xuất bản lên bất kỳ topic lệnh nào. Màn hình Discovered nói điều đó bằng màu đỏ. Hãy cho mỗi thiết bị tài khoản đăng nhập riêng tạo trong HotLoop, từ hồ sơ của nó, đặt tên theo topic của nó ([Broker MQTT nhúng](/vi/iot/broker/)). Khi đó nó chỉ có thể tự thông báo mình và không làm gì khác, và không thể đụng tới topic lệnh của thiết bị khác.

## Thiết lập phía broker

Phát hiện chạy trên broker nhúng (xem [broker MQTT nhúng](/vi/iot/broker/)), bật theo mặc định bất cứ khi nào broker chạy. Client riêng của HotLoop đăng nhập bằng tài khoản được tạo mỗi lần khởi động và chỉ giữ trong bộ nhớ. Không có gì để cấu hình và không có gì trong bản sao lưu có thể bị lộ. Nó xuất bản một thứ của riêng mình, birth (`<prefix>/status` = `online`). Các bên xuất bản đang lắng nghe nó sẽ thông báo lại.

| Biến | Mặc định | <span class="sr-only">Chi tiết</span> |
|---|---|---|
| `HOTLOOP_BROKER_DISCOVERY` | `true` | Lắng nghe các thông báo trên broker nhúng |
| `HOTLOOP_BROKER_DISCOVERY_PREFIX` | `homeassistant` | Tiền tố topic mà chúng đến dưới đó |

Một client cho mỗi broker, `hotloop-disc-embedded`, dùng chung bởi trình lắng nghe và trình điều khiển của mọi thiết bị được phát hiện. Trình hỗ trợ `--mcp-stdio` không mở cái nào. Client thứ hai cùng id sẽ đá client của Gateway khỏi broker mỗi vài giây. Với nhiều replica trên cùng một cơ sở dữ liệu, chỉ cái giữ khóa phát hiện mới lắng nghe.

## Dùng broker khác ngoài broker của HotLoop

Nhiều nhà máy đã chạy sẵn một broker: một Mosquitto làm UNS, hay cái mà một hộp Zigbee2MQTT mang theo, và HotLoop cũng nghe cả những cái đó. Vào Settings, MQTT, và thêm một broker. Nó nhận một id, dùng để đặt tên broker trong mọi thiết bị đến từ nó. Nó cũng nhận địa chỉ broker, một tài khoản đăng nhập và prefix mà các bên xuất bản thông báo dưới đó. Broker không cần phải đang bật, và HotLoop không cần broker nhúng để làm việc này.

Ba điều khác với broker riêng của HotLoop:

- **Thiết bị chờ trong hộp thư đến.** Broker nhà máy bận rộn có thể hiện ba trăm thiết bị mới trước bữa trưa. Vì vậy thiết bị được thông báo sẽ được liệt kê trên màn hình Discovered, chưa tạo gì và chưa đọc gì, cho đến khi có người chấp nhận. Sau đó nó được tạo, được đọc, và các điểm của nó có thể kích hoạt như mọi thiết bị khác. Broker bạn tin tưởng để mặc nó đổ mọi thứ vào có thể chuyển sang "thiết bị tự xuất hiện".
- **Không có last will.** HotLoop kết nối mà không có. Một will `offline` trên broker dùng chung sẽ báo cho mọi bên xuất bản khác ở đó rằng có thứ gì đã biến mất, trong khi chỉ là HotLoop. Các bài kiểm thử kiểm tra chính gói CONNECT, và rút phích cắm kết nối để chứng minh không có gì được nói ra.
- **ACL là của riêng nó.** HotLoop không thể thấy ai đã xuất bản gì trên broker của người khác. Vì vậy ở đó không có "thông báo bởi tài khoản". Mỗi tài khoản được phép đụng tới gì là việc của broker đó. Hãy cho HotLoop một tài khoản đọc prefix và các topic của những thiết bị bạn chấp nhận. Nó ghi birth và các topic lệnh, không gì khác. Với Mosquitto:

  ```
  user hotloop
  topic read homeassistant/+/+/config
  topic read homeassistant/+/+/+/config
  topic write homeassistant/status
  # the devices you accept, for example a Zigbee2MQTT bridge:
  topic read zigbee2mqtt/#
  topic write zigbee2mqtt/+/set
  ```

**Listen-only** dành cho broker mà HotLoop không được nói trên đó: UNS sản xuất, nhà máy của người khác. HotLoop không bao giờ xuất bản gì ở đó, cả birth lẫn lệnh. Đó là quy tắc của phiên, không phải của màn hình, vì lệnh publish của nó bị từ chối. Safe writes từ chối mọi lệnh tới thiết bị của nó với "broker plant-uns là listen-only". Điều đó gồm cả lần chạy thử, và đúng ngay cả với thiết bị ai đó đã chấp nhận và điểm ai đó đã kích hoạt. Tài khoản của nó không cần gì ngoài các dòng `topic read`.

Mật khẩu được niêm phong bằng khóa thông tin xác thực thiết bị (`HOTLOOP_SECRET_KEY_FILE`), giống như bảng điều khiển UniFi. Nó không bao giờ đi ra khỏi API. Không có khóa thì broker có mật khẩu bị từ chối, không được lưu ở dạng thường. Bản sao lưu mang nó ở dạng niêm phong và khôi phục theo cùng quy tắc như thông tin xác thực thiết bị ([Sao lưu và khôi phục](/vi/iot/backup/)). Broker có mật khẩu không mở được sẽ được liệt kê, không kết nối, và nói rõ vì sao.

Đổi một broker và bộ lắng nghe cùng mọi thiết bị từ nó kết nối lại với cài đặt mới. Tắt một cái và các thiết bị của nó vẫn còn, đọc xấu và nói rằng broker của chúng không chạy ở đây. Gỡ một broker kéo theo hộp thư đến của nó, và bị từ chối, nêu tên chúng, trong khi các thiết bị mà ai đó đã chấp nhận từ nó vẫn tồn tại.

## Chạy phát hiện trên Relay

Relay cũng phát hiện, với cùng mã. Nó không có cơ sở dữ liệu để giữ quyết định và không có màn hình để đưa ra quyết định. Vì vậy nó lấy bất cứ thứ gì nghe được, đọc nó và chuyển tiếp qua Sparkplug. Không gì nó tìm thấy có thể được kích hoạt, vì tag của nó chỉ đọc và thiết bị của nó không bao giờ được chấp nhận. Relay không có đường ghi nào cả. Hãy nêu tên các broker trong tệp thiết bị của nó; xem [Tham chiếu Relay](/vi/relay/reference/#khám-phá-41810). Thiết bị bạn muốn ra lệnh đi theo đường khác. Bạn chấp nhận và kích hoạt nó trên Gateway, trong một tệp mà Gateway đẩy xuống. Nó quên những gì đã nghe khi dừng, và nghe lại từ broker.

## Khởi động lại và phát lại

Các thiết bị đã chấp nhận chạy từ các hàng thiết bị của chúng. HotLoop không cần một thông điệp retained nào để khởi động lại cùng nhà máy.

Broker nhúng không giữ gì qua lần khởi động lại, nên sau đó mọi cấu hình đều "thiếu". **Cấu hình thiếu không phải là rút**: chỉ cấu hình rỗng một cách tường minh mới là rút. Bất cứ điều gì khác sẽ rút cả nhà máy mỗi lần hộp khởi động lại. Cho đến khi thiết bị gửi trạng thái tiếp theo, các thực thể của nó đọc là không rõ. Chúng không bao giờ hiện giá trị từ trước lần khởi động lại như thể còn hiện hành.

Broker phát lại hàng trăm cấu hình retained cùng lúc là một lô. HotLoop chờ hai giây yên tĩnh, rồi làm một lượt và một lần nạp lại. Phát lại những gì đã có trong bản ghi không thay đổi và không nạp lại gì.

## Sao lưu

Mỗi bản sao lưu chứa ba bảng:

- `mqtt_devices` ghi lại ai đã chấp nhận và bỏ qua cái gì.
- `mqtt_configs` giữ mọi cấu hình đúng như khi nó đến, từng byte.
- `mqtt_discovered` giữ từng thành phần, đã được chuẩn hóa.

Các quyết định là phần mà không thiết bị nào có thể thông báo lại.

## API

Dưới `/api/discovery`. Xem [API HTTP](/vi/iot/api/#khám-phá-mqtt).

## Tìm thấy trên mạng

Cùng màn hình đó liệt kê các thiết bị HotLoop nghe được trên mạng nhà máy qua mDNS, SSDP và DHCP. Bạn quyết định về chúng theo cùng cách. Xem [Khám phá mạng](/vi/iot/network-discovery/).

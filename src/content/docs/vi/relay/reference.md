---
title: "Tham chiếu Relay"
description: "Nút Sparkplug B không giao diện, thăm dò rồi chuyển tiếp: nó làm gì, mọi cài đặt, hàng đợi trên đĩa, cấu hình đội thiết bị và cách triển khai."
---

:::note[Sắp có gì nữa]
Một phần của trang này mới hơn HotLoop core 4.34.9, nên [ghi chú phát hành](/vi/releases/) cho biết bản cài của bạn có gì.
:::

Edge Relay nay là Relay, nên sản phẩm là HotLoop Relay. HotLoop Edge là một sản phẩm khác và giữ nguyên như cũ.

Một bản cài đang chạy vẫn tiếp tục hoạt động, và các định danh trước đây này vẫn làm đúng việc của chúng:

| <span class="sr-only">Chi tiết</span> | Hiện nay | Vẫn hoạt động |
|---|---|---|
| Image | `ghcr.io/hotloop-io/hotloop-relay` | `ghcr.io/hotloop-io/hotloop-edge-relay` là cùng một image, kể cả `:stable` |
| Helm chart | `hotloop-relay` | `hotloop-edge-relay` vẫn được phát hành. Hãy nâng cấp một release hiện có bằng chart đó để bộ chọn pod giữ nguyên. Cài đặt mới dùng `hotloop-relay` |
| Tệp thực thi trong image | `/relay` | `/edge-relay` là cùng một tệp |
| Môi trường | `HOTLOOP_RELAY_DEVICES_FILE`, `HOTLOOP_RELAY_PUSHED_FILE`, `HOTLOOP_RELAY_LISTEN_ADDR`, `HOTLOOP_RELAY_UPDATE_MODE` | `HOTLOOP_EDGE_RELAY_*` được đọc khi tên mới chưa được đặt. Tên mới được ưu tiên khi cả hai đều được đặt |
| Quadlet | `deploy/quadlet/relay.container` | `edge-relay.container` vẫn cài `edge-relay.service` và giữ volume `edge-relay-data`. Đừng cài cả hai unit |
| App Store | thẻ "HotLoop Relay", chart `hotloop-relay`, nhãn `HotLoop-Relay` | chart `hotloop-edge-relay` vẫn nâng cấp một ứng dụng đã cài dưới tên đó. Tiêu đề thẻ của nó là HotLoop Relay. Nhãn của nó vẫn là `HotLoop-Edge-Relay` để cửa hàng tìm thấy biểu tượng |
| Chủ đề cấu hình | `hotloop/edge-relay-config/<group>/<node>` | không thay đổi. Một Gateway và một relay đã triển khai vẫn dùng chủ đề này |

Một Relay tiếp tục chuyển tiếp số đọc của bạn qua sự cố uplink, từ một hộp không có cơ sở dữ liệu. Từ 4.6.0 nó là một tệp nhị phân thứ hai chạy độc lập. Nó là một nút biên Sparkplug B poll và chuyển tiếp, không có cơ sở dữ liệu, giao diện web, xác thực hay đường ghi. Nó chạy trên một hộp giá rẻ hoặc một PC công nghiệp nhỏ ở biên. Từ đó nó chuyển tiếp mọi thứ nó đọc tới một Gateway đầy đủ có cơ sở dữ liệu thật. Publisher là publisher Sparkplug B mà 4.5.0 đã thêm.

Ghi chú 4.5.0 nói edge publish là một tính năng bạn bật bên trong tiến trình Gateway đầy đủ. Nó gọi Relay là "chưa phải bản nhẹ độc lập", và Relay chính là bản đó.

## Một Relay chỉ liên kết những gì nó cần để poll và chuyển tiếp

**Một tệp nhị phân khác, với bộ phụ thuộc nhỏ hơn nhiều.** Nó không có cơ sở dữ liệu, giao diện web, xác thực, máy chủ hay client MCP. Nó không có engine tự động hóa và không có sổ đăng ký thực thể. Không có công tắc `HOTLOOP_RELAY_MODE` nào trong Gateway để tắt bớt tính năng. Một bài kiểm thử kiểm tra điều đó. Nó thất bại nếu bất kỳ gói nào trong số đó lọt vào qua một gói dùng chung.

**Một Relay đọc và chuyển tiếp, không hơn.** Phục vụ giao diện, nhận một lần ghi hay trả lời một lời gọi công cụ MCP đều cần một người để gán hành động cho. Tệp nhị phân này cố ý không có ai, vì một relay không quyết định gì và không xác nhận gì ngược lại cho con người.

**Cấu hình đến từ một tệp, và relay không có API cấu hình riêng.** Thiết bị và tag đến từ một tệp JSON cục bộ đọc khi khởi động. Chúng cũng có thể đến từ một tệp Gateway đẩy qua broker, áp dụng trực tiếp (xem [Đẩy cấu hình](#đẩy-cấu-hình-480)). Không có gì trên relay lắng nghe cấu hình mới. Lối vào duy nhất là kết nối broker mà nó vốn đã gọi đi ra.

## Các phần khớp nhau thế nào

Bên trong, Relay dùng lại engine poll thật của Gateway và không cài đặt lại. Mã worker, kết nối lại, backoff và vòng poll chạy ở đây không đổi, như nó đã chạy trong sản xuất bên trong Gateway. Điều khác là *cấu hình và lịch sử đi đâu*. Việc ghi lịch sử không làm gì, vì tệp nhị phân này chuyển tiếp chứ không lưu. Các lời gọi system-log mà Gateway sẽ gửi vào một bảng cơ sở dữ liệu trở thành một dòng log có cấu trúc.

Mọi thứ phía sau một lần poll là đúng mã mà Gateway dùng khi `HOTLOOP_EDGE_PUBLISH_ENABLED` được đặt. Gồm trình điều khiển, tag bus, publisher Sparkplug và hàng đợi chuyển tiếp trên đĩa. Xem trang Edge publish để biết publisher đó làm gì. Nó gồm birth, số thứ tự, đệm qua sự cố và phát lại khi kết nối lại. Không gì trong đó đổi ở đây, vì tệp nhị phân này là một cách khác để đến cùng lời gọi `Offer()`.

## Mô tả thiết bị và tag của bạn trong một tệp

```json
{
  "devices": [
    {
      "id": "press-01",
      "name": "Press 1",
      "protocol": "opcua",
      "address": "opc.tcp://press-01.local:4840",
      "enabled": true,
      "pollIntervalMs": 1000
    }
  ],
  "tags": [
    {
      "deviceId": "press-01",
      "name": "Zone1_Temp",
      "address": "ns=2;s=Zone1.Temp",
      "dataType": "float",
      "enabled": true
    }
  ]
}
```

Một tag nhận mọi thứ mà tag của Gateway nhận, gồm cả `noData`. Đó là danh sách các giá trị thô nghĩa là "không có phép đo" (0x8005 của một máy ghi), mỗi giá trị có một lý do. Một kênh chết khi đó đọc là xấu trên relay và trong luồng Sparkplug, thay vì là một con số. Xem [Giá trị no-data](/vi/iot/protocols/#giá-trị-không-có-dữ-liệu).

Tệp dùng cùng các dạng JSON `Device` và `Tag` mà API của Gateway nhận. Cùng các quy tắc kiểm tra nó, nên một thiết bị cần giao thức đã biết và một tag cần thiết bị đang tồn tại. Một tệp đơn có thể mắc hai lỗi mà cơ sở dữ liệu sẽ bắt, nên relay kiểm tra cả hai. Đó là id thiết bị khai báo hai lần và tag trỏ tới thiết bị chưa từng được khai báo.

Cả hai mươi mốt trình điều khiển giao thức của Gateway đều được biên dịch sẵn:

- OPC UA, Modbus, MQTT/Sparkplug B, EtherNet/IP, S7comm, MTConnect, HTTP, BACnet/IP, CODESYS và SNMP.
- OPC UA PubSub, Box health, Shelly, IEC 61850, ONVIF, Bambu Lab, các giao thức văn bản và nối tiếp và Firmata.
- UniFi Network, UniFi Protect và UniFi Access.

Định dạng tệp thiết bị là của chính Gateway.

### Khám phá (4.18.10)

Một relay có thể lắng nghe một MQTT broker để tìm thiết bị tự công bố, như Gateway (xem [Khám phá MQTT](/vi/iot/mqtt-discovery/)). Nó đọc và chuyển tiếp những gì nghe được, nên hãy nêu tên các broker trong tệp thiết bị:

```json
{
  "devices": [],
  "tags": [],
  "discovery": [
    {
      "id": "yard",
      "broker": "10.0.0.5:1883",
      "username": "hotloop",
      "password": "...",
      "prefix": "homeassistant",
      "listenOnly": true,
      "tasmota": true,
      "shelly": true
    }
  ]
}
```

`id` gồm 1 đến 63 chữ thường, chữ số và `-`, và không được là `embedded`. `broker`, `username`, `password`, `useTls` và `insecureSkipVerify` là những giá trị mà mục Cài đặt, MQTT của Gateway nhận, được kiểm tra bằng cùng một mã. `prefix` mặc định là `homeassistant`, còn `tasmota` và `shelly` mặc định bật. Một tệp không khai báo broker nào sẽ không thay đổi gì về cách Relay chạy.

Những gì relay nghe được trở thành thiết bị và tag, do mã mà Gateway chạy tạo ra. Mã đó đọc định dạng `homeassistant/`, định dạng riêng của Tasmota và trạng thái của Shelly. Chúng được poll và chuyển tiếp qua Sparkplug như mọi thứ khác. Id của một thiết bị đến từ id của broker và từ việc thiết bị nói nó là ai. Nó luôn giống nhau (`disc-<identity>-<hash>`), nên một relay khởi động lại đặt tên metric của nó như cũ. Một thiết bị xuất hiện vài giây sau khi nó công bố. Một thiết bị bị rút đi rời khỏi birth của nút trong một rebirth. Cả hai đều không tốn phiên Sparkplug hay hàng đợi chuyển tiếp. Một tệp đẩy thêm hoặc bớt broker cũng áp dụng trực tiếp.

**Không gì nó phát hiện ra có thể được kích hoạt, và không có kiểm tra nào là lý do.** Mọi tag mà khám phá tạo ra đều chỉ đọc, như trên Gateway. Mọi thiết bị nó tạo ra đều chưa được chấp nhận, vì không ai trên một relay chấp nhận được. Một relay hoàn toàn không có đường ghi. Một lệnh tới điểm được khám phá, hay tới bất kỳ điểm nào, bị từ chối trước khi đến gần thiết bị. Bài kiểm thử yêu cầu một relay được phép ghi bật một máy bơm được khám phá. Sau đó nó kiểm tra rằng topic lệnh của máy bơm vẫn im lặng.

Một thiết bị bạn ra lệnh được sẽ đến relay theo chiều ngược lại. Bạn chấp nhận nó trên một Gateway, kích hoạt các điểm bạn định dùng, và đẩy tệp. Hai thiết bị được coi là một khi chúng chung danh tính và chung id hoặc địa chỉ broker. Khi tệp có một trong hai, bản của nó thắng. Relay không tạo bản được khám phá, nên một thiết bị không bao giờ bị chuyển tiếp hai lần.

`listenOnly` bật sẵn, nên relay không publish gì lên broker đó:

- Không có tin birth khiến một publisher công bố lại.
- Không có `status_update` của Shelly.
- Không có truy vấn nguồn của Tasmota.

Một thiết bị chỉ lên tiếng khi thay đổi sẽ đọc là không rõ cho đến khi nó lên tiếng. Tắt `listenOnly` và đó là những thứ duy nhất relay gửi, tới các topic mà DISCOVERY.md nêu.

Một relay không giữ gì về những gì nó nghe được. Cấu hình `homeassistant/` và Tasmota được giữ lại trên broker của chúng, nên quay lại khi nó khởi động. Một Shelly nói trạng thái của nó bất cứ khi nào có gì thay đổi. Cái im lặng từ khi relay khởi động sẽ xuất hiện khi nó lên tiếng. Điều đó, và việc không có cơ sở dữ liệu để nhớ một thiết bị đã được chấp nhận, là khác biệt so với Gateway.

Với mỗi broker, `/status` cho biết dưới `discovery` nó có đang lắng nghe và đã kết nối chưa. Nó cũng cho số tin nhận, bỏ và từ chối, các vấn đề trên nó, và các thiết bị cùng tag đã tạo. Nó giữ vị trí của broker và topic của một vấn đề ra khỏi báo cáo.

### Thông tin xác thực trong tệp thiết bị (4.15.0)

Trình điều khiển OPC UA của relay là của Gateway. Một thiết bị có thể mang `username` và `password` OPC UA trong khối `config` của nó. Thiết bị của bất kỳ giao thức nào khác cũng vậy: mật khẩu MQTT và HTTP, header HTTP và thông tin xác thực trong một địa chỉ. Các tùy chọn bảo mật nằm trong [Trình điều khiển gốc](/vi/iot/protocols/#opc-ua-bảo-mật-và-thông-tin-xác-thực). Thông tin xác thực nằm trong tệp thiết bị ở dạng rõ, và relay không có API để giấu chúng phía sau. Việc che giấu ở API mà Gateway có từ 4.15.1 không áp dụng cho nó (xem [Xác thực và người dùng](/vi/iot/authentication/#nơi-thông-tin-xác-thực-vẫn-ở-dạng-rõ)). Vì vậy nơi đặt tệp rất quan trọng:

- **Trong Helm chart, hãy dùng `devicesSecret`.** Chart render thiết bị và tag từ giá trị của nó vào một ConfigMap. Ai đọc được ConfigMap trong namespace đều đọc được nó, và Helm giữ một bản sao trong bản ghi phát hành. Với thiết bị có thông tin xác thực, hãy đặt cả tệp thiết bị vào một Secret dưới khóa `devices.json`. Nêu tên Secret đó trong `devicesSecret`, và nó được gắn vào thay cho ConfigMap, lúc đó không được tạo.
- **Tệp thiết bị được đẩy cũng mang chúng.** Tệp đẩy bằng `POST /api/fleet/{id}/config` được publish, retained, lên một topic MQTT. Broker phải có TLS và hạn chế ai đọc được `hotloop/edge-relay-config/#`. Nếu không, ai đăng ký được topic đó đọc được mọi thông tin xác thực trong đó. Relay ghi tệp được đẩy với quyền `0600` trên volume dữ liệu của nó. Đó là `/data/pushed-devices.json` trong chart và unit Quadlet. Nên nó cũng nằm trên PVC, và không nằm trong một Secret.
- **Một thiết bị OPC UA bảo mật giữ một chứng chỉ và một trust store.** Chúng nằm dưới `/data/opcua-client-pki` (`HOTLOOP_OPCUA_CLIENT_PKI_DIR`), trên cùng volume lưu trữ với hàng đợi chuyển tiếp. Khi tắt lưu trữ của chart, đó là một emptyDir, nên mỗi pod mới tạo một chứng chỉ mới. Mọi máy chủ bảo mật phải tin nó lại (xem "Chạy không có volume bền vững" bên dưới). Một thiết bị ẩn danh trên kênh không bảo mật thì không quan tâm. Chấp thuận chứng chỉ của một máy chủ như trên Gateway, bằng cách chuyển nó từ `rejected/` sang `trusted/`. Hãy làm việc đó trên volume của relay.

## Lệnh từ xa (4.7.0)

Relay nhận ba lệnh Sparkplug NCMD. Cả ba đến qua kết nối mà nó vốn đã gọi đi ra, nên không cần kết nối đi vào:

- **Restart** (`Node Control/Reboot`) có từ 4.7.0. Relay publish NDEATH nhẹ nhàng của chính nó rồi thoát. Bộ giám sát của nó đưa nó lên lại: `Restart=always` của unit Quadlet, hoặc `restartPolicy: Always` mặc định của một Deployment.

- **Update** (`Node Control/Update`) là một người vận hành chấp thuận bản cập nhật image mà một relay đang giữ. Nó tác động lên relay được đặt để giữ cập nhật. Xem [Cập nhật một relay](#cập-nhật-một-relay).

Không gì ở phía relay tự quyết định ai được gửi các lệnh này. Xem trang quản lý đội thiết bị để biết bộ quản lý đội thiết bị phía Gateway gửi chúng. Trang đó cũng nêu yêu cầu ACL của broker, là ranh giới cấp quyền thật sự.

## Cập nhật một Relay

Gateway không cập nhật một relay, vì nó không có đường vào hộp. Relay không thể tự thay container của nó. Vì vậy "cập nhật từ xa" có nghĩa khác nhau cho hai cách cài. Trang này nói rõ là cách nào, vì một lời hứa mà nền tảng không giữ được còn tệ hơn không hứa.

**Mọi hộp HotLoop theo một quy tắc: bám `:stable`, không bao giờ ghim.** Một relay ghim ở `4.17.0` cũ đúng bằng ngày có người cài nó. Không ai nhớ quay lại nhà máy để nâng nó. Vì vậy image mà một relay bám theo là `ghcr.io/hotloop-io/hotloop-relay:stable`, và mỗi bản phát hành dời tag đó. Điều khác nhau là ai khởi động lại relay lên nó.

### Quadlet trên hộp giá rẻ hoặc PC công nghiệp nhỏ: tự cập nhật

Đơn vị trong [`deploy/quadlet`](/vi/install/quadlet/) theo `:stable` và mang nhãn mà tính năng tự cập nhật của Podman tìm. Hãy bật bộ hẹn giờ một lần cho mỗi máy:

```sh
sudo systemctl enable --now podman-auto-update.timer
```

Khi bộ hẹn giờ kích hoạt, Podman kéo `:stable`. Nếu digest đổi, nó khởi động lại unit trên image mới. Ba điều khiến việc để mặc nó an toàn, và cả ba đều được chứng minh bằng cách chạy chúng:

- **Một relay không thể trở lại sẽ được đặt lại.** Unit có healthcheck (`/relay --healthcheck`, vì image không có shell hay curl để chạy một cái). Nó báo cho systemd là chưa chạy cho đến khi đạt. Nếu image mới không bao giờ đạt, Podman dời image trước về lại `:stable` và khởi động nó. Một bản phát hành không khởi động được tốn vài phút trên một hộp, và relay không nằm im. Trên Podman 4.9 (Ubuntu 24.04), riêng `Notify=healthy` không làm được điều này. Podman đọc nó là `true` thường và coi relay đã chạy ngay khi container của nó bắt đầu. Rồi nó báo bản cập nhật thành công trong khi relay đã chết. Unit đặt `--sdnotify=healthy` tường minh vì lý do đó.
- **Gateway thấy mọi bản cập nhật.** Một relay đưa phiên bản và digest của image vào mỗi birth. Danh sách đội thiết bị của Gateway hiện cả hai cho từng relay. Nó ghi một dòng vào system log khi một cái đổi. Dòng đó cho biết nó từng là gì, giờ là gì, và cả hai digest. Đó là nhật ký kiểm toán, và nó bao phủ bản cập nhật từ bất kỳ nguyên nhân nào, kể cả một người vận hành trên hộp.
- **Một bản cập nhật để yên dữ liệu.** Hàng đợi chuyển tiếp và tệp thiết bị đã đẩy nằm trên volume dữ liệu, thứ mà image mới để yên. Cái giá là việc poll trong lúc relay khởi động lại, tối đa vài giây.

Digest mà một relay báo là thứ `podman image inspect --format '{{.Digest}}'` in ra trên hộp đó. Auto-update bám theo digest đó. Podman có thể biết một image bằng nhiều hơn một digest, và liệt kê chúng dưới `RepoDigests`. Điều đó xảy ra khi một registry lưu định dạng manifest khác với định dạng Podman làm việc. Hãy so sánh digest theo cùng một cách trên mọi relay, chứ không so với header của registry.

### Quadlet, giữ cập nhật cho đến khi người vận hành phê duyệt (tùy chọn)

Một số địa điểm muốn tự nói khi nào, như relay trên một dây chuyền không được chớp tắt trong ca. Lựa chọn đó là `relay-hold.conf`, một drop-in của systemd, và nó không bao giờ là mặc định. Với nó relay báo `"updateMode": "approve"` và bộ hẹn giờ tắt. Không gì cập nhật cho đến khi một quản trị viên gửi `POST /api/fleet/{id}/update` từ Gateway. Relay khi đó thoát với trạng thái 75, và systemd khởi động nó lại trên image nó có. Một tác vụ riêng chờ nó khỏe và chạy `podman auto-update`. Việc đó mang image mới về nếu có, với cùng rollback. Nếu không có, relay đã chớp tắt vô ích. Điều này được chứng minh với một bản cập nhật thật, được giữ 30 giây trong khi relay chạy không bị đụng tới và được nhận khi chấp thuận.

Chế độ giữ có hai cái giá cần biết:

- Bộ hẹn giờ phải tắt cho cả máy. Auto-update của Podman tác động lên mọi container có nhãn và không thể bảo nó bỏ qua một cái. Một hộp phải chạy nó cho việc khác thì không giữ được relay này.
- Gateway liệt kê những gì mỗi relay đang chạy, nên hãy so danh sách đội thiết bị với `:stable` hiện tại trước khi chấp thuận. Một lần chấp thuận không mang image, vì relay chỉ được bảo cập nhật lên thứ mà unit của chính nó bám theo.

### Helm: bạn tự chạy `helm upgrade`

Một pod không thể tự thay mình, và một Deployment là của Helm để đổi. Nên chart không có cập nhật từ xa. `image.tag` của chart mặc định là `appVersion` của nó, chính là bản phát hành, nên:

```sh
helm repo update
helm upgrade relay hotloop/hotloop-relay --reuse-values
```

đưa pod lên bản phát hành mới. Chiến lược của chart dừng pod cũ trước khi khởi động pod mới (`maxSurge: 0`). Hàng đợi chuyển tiếp là một tệp một người ghi trên một volume, nên một khoảng trống mở ra trong lúc pod mới khởi động. Gateway vẫn thấy phiên bản mới ở birth kế tiếp của relay và ghi lại thay đổi. Dưới Helm một relay báo phiên bản và không có digest image. Một container không thấy digest của chính nó, và Kubernetes không đưa xuống. `Node Control/Update` không làm gì ở đây và relay nói vậy trong log, vì Helm chính là sự chấp thuận.

### Những gì Relay nhường cho Gateway, và vì sao

- **Image có chữ ký và danh sách digest cho phép.** Gateway không thể thực thi cái nào trên một hộp nó không có đường vào. Một kiểm tra mà relay tự chạy trên chính nó là kiểm tra mà một relay bị xâm phạm bỏ qua. Podman xác minh chữ ký lúc pull (`policy.json`), là nơi thực sự chạy được. Bạn thiết lập chính sách đó, và `:stable` được tin như mọi tag.
- **Triển khai theo giai đoạn.** Mọi relay trên một hộp bám cùng một tag bằng bộ hẹn giờ riêng. Một đội thiết bị vì vậy cập nhật trải theo độ lệch của bộ hẹn giờ chứ không theo từng đợt. Rollback ở trên là thứ giới hạn một bản phát hành xấu. Để chia giai đoạn có chủ ý, hãy giữ các địa điểm cần chờ bằng drop-in hold và chấp thuận chúng theo thứ tự của bạn.

## Đẩy cấu hình (4.8.0)

Một tệp thiết bị mới có thể được đẩy trên một topic MQTT riêng, thường (không phải Sparkplug), retained. Xem mục "Đẩy cấu hình" của trang quản lý đội thiết bị cho phía Gateway. Đến 4.17, một lần đẩy chỉ chuẩn bị tệp, nên relay tiếp tục poll danh sách cũ cho đến khi khởi động lại. Điều đó biến mọi thay đổi về thứ relay poll thành một lần khởi động lại relay. Khởi động lại tốn phiên broker của nó và mọi phiên thiết bị nó giữ. Một hộp như vậy được cho là nằm yên hàng tháng. Giờ một lần đẩy áp dụng ngay khi nó đến.

- **Đẩy trong khi relay đang chạy:** các byte được kiểm tra bằng cùng quy tắc mà `LoadDeviceFile` áp dụng khi khởi động. Chúng được lưu vào `HOTLOOP_RELAY_PUSHED_FILE`, hoặc đè lên `HOTLOOP_RELAY_DEVICES_FILE` khi cái đó không được đặt (xem bên dưới), và áp dụng trực tiếp. Relay lưu trước. Một danh sách đã chạy mà chưa từng được lưu sẽ lặng lẽ quay lại ở lần khởi động kế tiếp.
- **Một lần đẩy xấu bị từ chối và danh sách cũ tiếp tục chạy.** Một lần đẩy không phân tích được, không hợp lệ hoặc không lưu được thì không đổi gì. Các thiết bị đang chạy và tệp trên đĩa đều giữ nguyên. Không hợp lệ nghĩa là thiết bị trùng, tag trên thiết bị không ai khai báo, hoặc giao thức không rõ. Log nói lý do. `/status` cũng nói dưới `config.rejected`, nơi màn hình đội thiết bị của Gateway lấy nó.
- **Đẩy khi relay ngoại tuyến:** không có gì ở đó để nhận nó cho đến lần khởi động kế tiếp. Ở lần khởi động đó relay chờ vài giây để có một lần đẩy retained, rồi nạp tệp thiết bị cục bộ. Nếu có một lần đến, nó khởi động thẳng vào đó. Một lần đẩy xuất hiện sau hai giây đó sẽ áp dụng trực tiếp như mọi lần khác.
- **Broker trả lại lần đẩy retained ở mỗi lần kết nối lại.** Relay biết tệp nó đang chạy qua sha256 của nó, nên cùng các byte đến lần nữa không đổi gì.

### Áp dụng trực tiếp giữ lại gì và đổi gì

Relay tính ra điều gì đã đổi giữa tệp đang chạy và tệp mới, từng thiết bị một. Nó chỉ đụng tới phần đó:

- **Thiết bị không đổi giữ phiên của nó.** Nó giữ cùng kết nối TCP tới PLC và cùng đăng ký OPC UA. Số đọc của nó không có khoảng trống.
- **Một thiết bị đã đổi** (địa chỉ, giao thức, chu kỳ thăm dò, thời gian chờ, khối config hoặc các tag) được kết nối lại với định nghĩa mới.
- **Một thiết bị mới** được kết nối và bắt đầu thăm dò.
- **Một thiết bị bị gỡ** (hoặc giờ là `"enabled": false`) bị ngắt kết nối.
- **Phiên Sparkplug vẫn mở.** Không NDEATH, không kết nối lại, cùng bdSeq, và hàng đợi chuyển tiếp không bị đụng tới. Tải lại trong lúc broker gián đoạn để mọi số đọc đã đệm nằm trong hàng đợi. Chúng được xả khi broker trở lại, như khi không tải lại.

Trên đường truyền, relay là một nút biên Sparkplug B, và mỗi tag là một metric của nút tên `device/tag`. Bộ metric của nút là thứ thay đổi. Sparkplug cho một nút đúng một cách để đổi nó, một NBIRTH mới, thay thế toàn bộ cái trước. Vì vậy:

- **Metric đã biến mất** là một thiết bị bị gỡ, hoặc một tag bị gỡ hay tắt. Chúng được gửi thêm một lần trong một NDATA với giá trị null. Sau đó nút rebirth mà không có chúng, với cùng phiên, cùng bdSeq và seq về 0. Đó là cùng một rebirth mà `Node Control/Rebirth` nhận được. Một host được phép giữ giá trị cuối của một metric mà birth mới bỏ ra. Chính host Sparkplug của Gateway làm đúng như vậy, nên mới có null. Nhờ nó, một van bạn đã gỡ khỏi relay không nằm mãi ở số đọc tốt cuối cùng trông như còn khỏe.
- **Metric mới** vào một birth ở lần poll đầu của thiết bị của nó, như mọi metric lúc khởi động. Một birth không bao giờ nêu tên metric trước khi có số đọc đằng sau.
- **Số đọc của một tag đã gỡ vẫn còn trong hàng đợi chuyển tiếp** bị bỏ khi hàng đợi được xả. Một dòng log đếm chúng. Birth của nút không còn mang metric đó. Sparkplug không có cách hợp lệ để gửi số đọc cho metric mà birth không mang. Gửi chúng nghĩa là một alias mà không host nào từng được báo.

Sửa tệp thiết bị cục bộ bằng tay vẫn cần khởi động lại. Relay đọc nó khi khởi động và khi một lần đẩy được xóa, và không theo dõi nó. Dưới chart, đó là điều một `helm upgrade` đổi `devices` vốn đã làm.

### Tệp được đẩy nằm ở đâu, và tệp nào thắng

Cả hai cách cài được hỗ trợ đều gắn tệp thiết bị cục bộ ở chế độ chỉ đọc. Chart gắn nó từ một ConfigMap (hoặc Secret) và unit Quadlet gắn dưới dạng bind `:ro`. Cả hai cũng chạy trên hệ tệp gốc chỉ đọc. Đến 4.16.0, relay ghi lần đẩy ngay cạnh tệp đó. Trên cả hai cách cài, điều đó nghĩa là mọi lần đẩy đều chết với

```
a pushed config was rejected; keeping the current one and continuing to run
error="write /etc/relay/devices.json.tmp: open /etc/relay/devices.json.tmp: read-only file system"
```

và relay tiếp tục poll danh sách cũ, dù Gateway nói `config pushed` và lần khởi động lại đã qua. Bản sửa cho lần đẩy một nơi riêng:

- **`HOTLOOP_RELAY_PUSHED_FILE`** là nơi một lần đẩy được ghi. Chart đặt nó là `/data/pushed-devices.json` trên PVC (`pushedDevicesFile` trong values.yaml). Unit Quadlet đặt cùng đường dẫn trên volume dữ liệu có tên của nó. Cả hai sống lâu hơn container, và PVC sống lâu hơn một lần xếp lịch lại, điều đó là cố ý. Một emptyDir cũng ghi được, nhưng mất ngay khi pod di chuyển. Một relay lặng lẽ quay về danh sách thiết bị cũ sau node drain có cùng lỗi. Chỉ là cần nhiều bước hơn.
- **Tệp đã đẩy thắng.** Khi khởi động, relay nạp tệp đã đẩy nếu có, và tệp cục bộ khi không có. Điều đó đúng sau khởi động lại và sau khi xếp lịch lại. Nó đúng sau khi broker mất lần đẩy retained (khởi động lại Mosquitto không có lưu trữ). Nó cũng đúng sau một `helm upgrade` đổi `devices` hoặc `tags`. Lần đẩy là thay đổi mới hơn và có chủ ý. Broker vẫn trả lại bản retained ngay ở lần khởi động kế tiếp. Để tệp cục bộ thắng chỉ kéo dài được một lần khởi động lại. Những dòng đầu của log cho biết nó khởi động từ tệp nào. Một lần đẩy đọc là `booting from the pushed device file; the local one is ignored until the push is cleared`.
- **Quay về tệp cục bộ** (`devices` của chart, hoặc `/etc/relay/devices.json` dưới Quadlet) là `DELETE /api/fleet/{id}/config` trên Gateway. Lệnh xóa dọn lần đẩy retained trên broker, nên không lần khởi động nào sau đó áp dụng nó. Một relay đang kết nối lúc đó nạp tệp cục bộ của nó và xóa tệp đã đẩy. Nó ghi log `the config push was cleared; the local device file takes over`. Nó áp dụng tệp cục bộ trực tiếp, như cách một lần đẩy áp dụng. Nếu tệp cục bộ không nạp được, relay giữ tệp đã đẩy chạy và trên đĩa. Nó nói điều đó trong log và trong `/status`. Xóa nó trước sẽ để lại một relay khởi động vào tệp hỏng ở lần khởi động lại kế tiếp. Hãy sửa tệp cục bộ và gửi lại lệnh xóa. Làm khi relay đang **trực tuyến**, vì một lần xóa không được retained. Relay ngoại tuyến lúc đó không bao giờ biết và giữ tệp đã đẩy. Hãy đưa nó lên và gửi lại lệnh xóa, điều này an toàn để lặp lại.
- Tệp đã đẩy tồn tại mà không nạp được sẽ được ghi log là lỗi. Điều đó xảy ra khi đĩa lỗi, hoặc với một bản phát hành sau có quy tắc chặt hơn. Relay khởi động từ tệp cục bộ và vẫn chạy.
- Khi `HOTLOOP_RELAY_PUSHED_FILE` không đặt, một lần đẩy ghi đè chính `HOTLOOP_RELAY_DEVICES_FILE`, là hành vi của 4.8.0. Điều đó chỉ hợp với một tệp nhị phân trần có tệp thiết bị ghi được. Khi đó không có bản sao riêng để một lần xóa bỏ đi.

Nếu một lần đẩy "không ăn", hãy xem log của relay trước tiên. Nó nói nó khởi động từ tệp nào, hoặc nói vì sao lần đẩy bị từ chối.

## Đọc tình trạng của relay qua HTTP

Relay trả lời hai endpoint, cả hai không xác thực và chỉ đọc:

- `GET /healthz` cho biết tiến trình đang chạy, và không hơn. Một thiết bị bị ngắt không có nghĩa tiến trình này không khỏe.
- `GET /status` là ảnh chụp những gì relay đang làm. Nó là bề mặt giám sát và không phải bản sao nhỏ hơn của màn hình Glass của Gateway. Nó không mang giá trị tag, địa chỉ thiết bị hay cấu hình.

Ảnh chụp `/status` cho bạn:

- Số thiết bị theo trạng thái kết nối, số tag, độ sâu hàng đợi chuyển tiếp và danh sách giao thức được biên dịch sẵn.
- `uplink`, cho biết broker có kết nối không và có đang phát lại không. Nó cũng cho biết hàng đợi chuyển tiếp đang giữ gì, nặng bao nhiêu trên đĩa và đã bỏ bao nhiêu ở giới hạn. Xem trang Edge publish, "Khi uplink ngừng".
- `version`, `imageDigest` và `updateMode`, cho biết đó là bản dựng nào và nó có giữ cập nhật không.
- `config`, cho biết tệp thiết bị nào đang chạy: `source` (`local` hoặc `pushed`), `path`, `digest` sha256 của nó, `appliedAt` và `rejected`. Trường `rejected` là tệp cuối cùng relay từ chối và vì sao, cho đến khi một lần đẩy sau nó được áp dụng.
- `discovery`, khi tệp nêu tên một broker. Nó cho biết từng cái đang ra sao và tìm được bao nhiêu thiết bị (xem [Khám phá](#khám-phá-41810)).

`/status` báo digest chứ không phải tệp, để Gateway có thể khớp nó với những gì đã đẩy. Địa chỉ và thông tin xác thực của tệp không bao giờ ra ngoài qua một cổng không xác thực.

Cả hai endpoint đều không có xác thực phía trước. Relay không có cơ sở dữ liệu người dùng, kho phiên hay hệ thống danh tính để dựng một cái. Một token dùng chung chỉ là màn kịch chứ không phải bảo mật cho hai endpoint không để lộ gì nhạy cảm. Hãy chạy relay sau bất kỳ vành đai mạng nào mà chính thiết bị nằm sau. Chế độ `auth.insecure` của chính Gateway ghi lại cùng kỳ vọng cho một triển khai sau một proxy đáng tin.

## Cấu hình

| Biến | Mặc định | <span class="sr-only">Chi tiết</span> |
|---|---|---|
| `HOTLOOP_RELAY_DEVICES_FILE` | không có | Bắt buộc. Đường dẫn tới tệp thiết bị ở trên |
| `HOTLOOP_RELAY_PUSHED_FILE` | chưa đặt | Nơi giữ tệp thiết bị được đẩy, và nó thắng tệp ở trên khi còn tồn tại. Phải ghi được và bền vững; biểu đồ và đơn vị Quadlet dùng `/data/pushed-devices.json`. Xem [Tệp được đẩy nằm ở đâu](#tệp-được-đẩy-nằm-ở-đâu-và-tệp-nào-thắng) |
| `HOTLOOP_RELAY_LISTEN_ADDR` | `:8081` | Máy chủ `/healthz` và `/status` |
| `HOTLOOP_RELAY_UPDATE_MODE` | `auto` | `auto` để việc cập nhật cho bộ giám sát và bỏ qua phê duyệt từ Gateway; `approve` giữ cập nhật cho đến khi có phê duyệt. Xem [Cập nhật một Relay](#cập-nhật-một-relay) |
| `HOTLOOP_IMAGE_DIGEST` | chưa đặt | Digest của image mà Relay này chạy từ đó, như bộ giám sát của nó biết. Đơn vị Quadlet đặt nó trước mỗi lần khởi động. Được báo trong `/status` và mọi Birth; để trống cũng được |
| `HOTLOOP_LOG_LEVEL` | `info` | |
| `HOTLOOP_POLL_INTERVAL` | `5s` | Chu kỳ thăm dò mặc định; `pollIntervalMs` riêng của thiết bị sẽ ghi đè |
| `HOTLOOP_MIN_POLL_INTERVAL` | `100ms` | Mức sàn áp dụng cho mọi thiết bị, bất kể cài đặt riêng của nó |
| `HOTLOOP_POLL_TIMEOUT` | `10s` | Thời gian chờ mặc định cho mỗi lần thăm dò; `timeoutMs` riêng của thiết bị sẽ ghi đè |
| `HOTLOOP_MAX_CONCURRENT_POLLS` | `32` | Số thiết bị có thể đang ở giữa một lần poll cùng lúc |
| `HOTLOOP_RECONNECT_MIN` / `HOTLOOP_RECONNECT_MAX` | `1s` / `60s` | Giới hạn lùi thời gian giữa các lần thử kết nối lại, có xáo trộn ngẫu nhiên |
| `HOTLOOP_RING_SIZE` | `120` | Số mẫu giữ cho mỗi tag phục vụ chẩn đoán gần với `/status` |
| `HOTLOOP_OPCUA_CLIENT_PKI_DIR` | `/data/opcua-client-pki` | Chứng chỉ của trình điều khiển OPC UA và các kho `trusted/` và `rejected/` của nó; `pkiDir` riêng của thiết bị sẽ ghi đè. Chỉ một thiết bị OPC UA được bảo mật mới dùng đến |

Tên biến và mặc định giống hệt `RuntimeConfig` của chính Gateway. Xem mục "Polling" trong trang k3s và Helm cho cùng các cài đặt dưới dạng giá trị Helm. Cả hai tệp nhị phân nạp cấu hình này qua cùng hàm `config.LoadRuntimeConfig()`, nên không có hai bản sao có thể lệch nhau.

Mọi biến `HOTLOOP_EDGE_PUBLISH_*` mà trang Edge publish ghi lại đều áp dụng ở đây, với một khác biệt. `HOTLOOP_EDGE_PUBLISH_ENABLED` bị bỏ qua và việc chuyển tiếp luôn bật, vì xuất bản những gì nó đọc là toàn bộ mục đích của tệp nhị phân này. Nó không phải một tính năng tùy chọn, như trên Gateway.

## Đã chạy với những gì

HotLoop đã được chạy với thiết bị thật và máy chủ thật, và trên phần cứng thật vào 2026-11-17.

## Triển khai bằng Helm hoặc Quadlet

Hai đường được hỗ trợ, cả hai đều là container, khởi động relay và giữ nó chạy sau khi shell đã khởi động nó biến mất:

- **`charts/hotloop-relay`** là một Helm chart k3s, tách khỏi chart của chính Gateway (`charts/hotloop`). Một relay thật sự là một thành phẩm khác. Nó thường chạy trong một cluster khác, nhỏ hơn, so với Gateway mà nó chuyển tiếp tới. Bạn khai báo thiết bị và tag trong `values.yaml`, và chart render chúng vào một ConfigMap. Hàng đợi chuyển tiếp nằm trên một PVC nhỏ (xem "Chạy không có volume bền vững" bên dưới trước khi tắt nó).
- **`deploy/quadlet`** là một unit Podman Quadlet. Nó dành cho một hộp giá rẻ hoặc một PC công nghiệp nhỏ ngoài mọi cluster k3s. Quadlet biến container thành một dịch vụ systemd thật, khởi động khi bật máy, khởi động lại khi lỗi và ghi log vào journald. Xem README riêng của thư mục đó cho các bước cài đặt.

Cả hai dùng cùng một image và cùng các biến môi trường đã ghi ở trên.

Mỗi bản phát hành công bố cả hai, từ 4.16.0 trở đi. Image là `ghcr.io/hotloop-io/hotloop-relay`:

- Tag: phiên bản phát hành, cùng `major.minor`, `major`, `latest` và `stable`. Unit Quadlet bám theo `stable` (xem [Cập nhật một relay](#cập-nhật-một-relay)).
- Kiến trúc: amd64 và arm64, cộng arm 32 bit (arm/v7) từ bản phát hành đầu tiên sau 4.17.0. Một bản cài hệ điều hành 32 bit chính là loại hộp mà một relay thường nằm.

Chart nằm trong cùng kho Helm với chart của Gateway:

```sh
helm repo add hotloop https://hotloop.io/hotloop/
helm install relay hotloop/hotloop-relay \
  --namespace hotloop --create-namespace \
  --set edgePublish.broker=tcp://gateway.example.local:1883 \
  --set edgePublish.group=Plant1
```

### Chạy không có volume bền vững

`persistence.enabled=false` cho bạn một relay chạy không có PVC. Ở 4.16.0 nó còn không chạy. Không có gì được gắn tại `/data` và gốc là chỉ đọc. Relay chết lúc khởi động với `open forward queue at /data/forward.db: no such file or directory`. Giờ `/data` là một emptyDir, giới hạn bởi `persistence.size`, và mọi thứ relay ghi đều nằm ở đó.

Một emptyDir sống bao lâu pod sống. Container khởi động lại trong cùng pod thì giữ nó, còn pod mới thì không. Bạn có pod mới khi node drain, node chết, bị evict hoặc `kubectl delete pod`. Bạn cũng có khi có `helm upgrade` nào xoay Deployment. Mỗi lần như vậy bạn mất:

- **Hàng đợi chuyển tiếp.** Mọi giá trị đọc được đệm lúc broker hỏng đều mất, và phía Gateway không có gì cho biết nó đang thiếu.
- **Một tệp thiết bị đã đẩy.** Relay lại khởi động từ `devices` của chart mà không phàn nàn. Điều đó kéo dài đến khi Gateway đẩy lại hoặc broker phát lại một lần đẩy retained. Đó chính là lỗi mà PVC sinh ra để ngăn, và tắt nó là chọn quay lại với lỗi ấy.
- **Chứng chỉ máy khách OPC UA và kho tin cậy.** Mọi máy chủ được bảo mật phải tin cậy chứng chỉ mới, và người vận hành phải phê duyệt lại chứng chỉ của từng máy chủ.

Một hàng đợi không giới hạn (`queueMaxBytes: 0`; mặc định là 64 MiB) lấp đầy giới hạn trong một sự cố đủ dài. Điều đó khiến pod bị evict và mất cả ba cùng lúc. Vậy vẫn tốt hơn việc làm đầy đĩa của node dưới mọi thứ khác trên đó. Ghi chú cài đặt in cảnh báo khi lưu trữ tắt. Điều đó hợp với một bản dùng thử. Với một relay có số đọc quan trọng, hãy cấp cho nó PVC.

### Từ EmberNET App Store

Store liệt kê relay là HotLoop Relay, mỗi node một cái. Một lần triển khai từ store đưa cho chart ba thứ. Đó là tên hiển thị (tên bản phát hành), một node selector và các nhãn tenant. Store không có biểu mẫu để hỏi thêm gì khác. Relay không chạy được nếu thiếu broker và nhóm Sparkplug. Vì vậy một lần triển khai relay từ store dừng ở bước render. Lỗi trong log của tác vụ helm-install nêu thứ còn thiếu và in đúng lệnh để sửa.

Chart không có broker mặc định, vì không có broker nào đúng cho nhà máy của mọi người. Một relay trỏ tới địa chỉ bịa ra sẽ trông như đã triển khai trong khi không chuyển tiếp gì. Relay cũng không thể chờ một tệp thiết bị được đẩy. Một lần đẩy đến qua kết nối broker mà nó chưa có.

Cách sửa là đặt hai giá trị vào những gì cửa hàng đã ghi, và việc cài đặt tự thử lại:

```sh
# a node on the local cluster: add them under spec.valuesContent
kubectl -n default edit helmchart hotloop-relay-<node>

# a tenant on its own cluster (Fleet): add them under spec.helm.values
kubectl -n fleet-default edit helmop hotloop-relay-<node>
```

```yaml
edgePublish:
  broker: tcp://<gateway-or-broker>:1883
  group: <sparkplug group id>
```

Khi đã lên, nó hiện trong Running Apps dưới tên store đặt. Nó có biểu tượng HotLoop, thuộc phạm vi tenant đã triển khai nó và không có nút LAUNCH. Chart gắn nhãn nó `embernet.ai/gui-type: none`. `/healthz` và `/status` dành cho một probe và curl của người vận hành, không phải một trang trong iframe.

Relay và Gateway dùng chung một số phiên bản. Một bản phát hành không khởi động được trừ khi cả hai chart mang phiên bản của tag. Unit Quadlet của relay cũng phải bám `:stable`. Vì vậy relay có phiên bản mới ở mỗi bản phát hành, dù mã của riêng nó có đổi hay không. Bạn có một con số để hỏi, và không có chart relay nào trỏ tới image relay mà không ai đẩy.

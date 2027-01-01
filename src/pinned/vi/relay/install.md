---
title: "Cài HotLoop Relay bằng Helm hoặc Quadlet"
description: "Chạy HotLoop Relay trên cụm bằng Helm, hoặc trên thiết bị giá rẻ hay PC công nghiệp bằng Podman Quadlet, kèm sẵn các tệp unit."
sidebar:
  label: "Cài đặt"
---

Hai cách cài đặt giữ cho số đo của máy bạn vẫn được chuyển tiếp khi đường lên rớt. HotLoop Relay chạy từ Helm chart trên một cụm hoặc từ một unit Podman Quadlet trên thiết bị không nằm trong cụm. Cả hai tự chạy khi khởi động và tự chạy lại khi chết. Lệnh `podman run` trần từ một phiên SSH là cách nhanh để thử Relay. Container biến mất cùng phiên khi ai đó đăng xuất, và historian còn lại một lỗ hổng mà không ai để ý, nên hãy dùng Helm hoặc Quadlet cho Relay quan trọng.

Dù chọn cách nào, Relay cần hai thứ: một broker để xuất bản và một id nhóm Sparkplug. Image tải về không cần đăng nhập.

## Nâng cấp tại chỗ một Edge Relay hiện có

Edge Relay giờ là HotLoop Relay. Bản cài đặt đang chạy tiếp tục hoạt động. Image `ghcr.io/hotloop-io/hotloop-edge-relay` là cùng một image, kể cả `:stable`. Hãy nâng cấp một Helm release hiện có bằng chart `hotloop-edge-relay`, để bộ chọn pod giữ nguyên. Bản cài mới dùng `hotloop-relay`. Tệp nhị phân `/edge-relay` là cùng tệp với `/relay`. `HOTLOOP_EDGE_RELAY_*` được đọc khi `HOTLOOP_RELAY_*` chưa đặt. Tệp Quadlet `edge-relay.container` vẫn cài `edge-relay.service`. Chỉ cài một trong hai tệp, `edge-relay.container` hoặc `relay.container`. Chủ đề cấu hình `hotloop/edge-relay-config/<group>/<node>` không đổi.

:::note[Nếu bạn đến từ 4.17.0 hoặc 4.16.0]
Hãy nâng cấp chart bằng `--reset-then-reuse-values`, còn người dùng Quadlet lấy `relay.container` mới, theo `:stable` thay vì ghim một bản phát hành. [Nâng cấp từ 4.18.10](/vi/gateway/upgrading/#quadlet-và-relay) có phần của Relay.
:::

## Mô tả thiết bị và tag của bạn trong một tệp thiết bị

Cả hai cách đều đọc cùng một tài liệu: các thiết bị cần thăm dò và các tag cần đọc trên đó.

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

Đây là cùng dạng thiết bị và tag mà API của Gateway nhận, được kiểm tra bằng cùng quy tắc: thiết bị cần một giao thức HotLoop biết, và tag cần một thiết bị tồn tại. Thêm vào đó, Relay bắt hai lỗi mà một tệp sửa tay hay mắc và cơ sở dữ liệu sẽ bắt được. Nó từ chối một id thiết bị khai báo hai lần và một tag trỏ tới một thiết bị chưa từng được khai báo.

Relay đọc tệp cục bộ khi khởi động và lại khi một lần đẩy bị xóa, nên hãy khởi động lại Relay sau khi bạn đổi nó. Tệp thiết bị được đẩy từ Gateway là tệp có hiệu lực trực tiếp, và nó thắng tệp cục bộ chừng nào còn tồn tại.

Tệp cũng có thể mang danh sách `discovery` các broker MQTT mà Relay lắng nghe để tìm thiết bị tự công bố, chỉ đọc. [Tham chiếu](/vi/relay/reference/) có định dạng.

Khối `config` của một thiết bị có thể chứa thông tin xác thực, như `username` và `password` của OPC UA. Chúng nằm trong tệp đó ở dạng rõ, và Relay không có API nào để giấu chúng, nên nơi tệp nằm rất quan trọng. Cả hai cách dưới đây đều lo việc này.

## Cài trên cụm bằng Helm

```bash
helm repo add hotloop https://hotloop.io/hotloop
helm repo update
helm install press-line-3 hotloop/hotloop-relay \
  --version {{hotloop}} --namespace hotloop --create-namespace \
  --set edgePublish.broker=tcp://gateway.plant.local:1883 \
  --set edgePublish.group=Plant1 \
  --set edgePublish.node=press-line-3 \
  -f devices.yaml
```

Đặt `edgePublish.broker` và `edgePublish.group`, vì chart từ chối kết xuất nếu thiếu chúng. Hãy đặt cả `edgePublish.node`. Để trống thì nó là tên máy chủ của pod, và pod của một Deployment nhận tên mới mỗi lần được thay. Sau lần drain nút kế tiếp, đội thiết bị của Gateway và mọi máy chủ Sparkplug phía trên sẽ thấy một nút edge hoàn toàn mới, còn nút bạn đã đăng ký sẽ hiện ngoại tuyến.

Mật khẩu broker: đặt vào `edgePublish.password`, hoặc nêu tên một Secret có khóa `password` trong `edgePublish.existingSecret`. Bật `edgePublish.tls` nếu broker dùng TLS.

`devices.yaml` mang cùng hai danh sách với tệp thiết bị, dưới `devices:` và `tags:`:

```yaml
devices:
  - id: press-01
    name: Press 1
    protocol: opcua
    address: "opc.tcp://press-01.local:4840"
    enabled: true
    pollIntervalMs: 1000
tags:
  - deviceId: press-01
    name: Zone1_Temp
    address: "ns=2;s=Zone1.Temp"
    dataType: float
    enabled: true
```

Những giá trị này nằm trong một ConfigMap và trong bản ghi Helm release. Bất kỳ ai đọc được ConfigMap trong namespace đều đọc được chúng. Nếu một thiết bị mang mật khẩu, hãy đặt toàn bộ tệp thiết bị vào một Secret dưới khóa `devices.json` và gọi tên nó. Secret được mount thay cho ConfigMap, còn `devices` và `tags` bị bỏ qua:

```bash
kubectl -n hotloop create secret generic press-devices --from-file=devices.json
helm upgrade press-line-3 hotloop/hotloop-relay --version {{hotloop}} \
  --reset-then-reuse-values --set devicesSecret=press-devices
```

Dùng `--reset-then-reuse-values` và bỏ `--reuse-values`. Lệnh thường phát lại các giá trị mà release đã có và bỏ qua mọi giá trị mặc định chart mới thêm. Trên Relay cài ở 4.16.0 nó làm mất `pushedDevicesFile`, nên một lần đẩy lại chết ngay trên mount chỉ đọc, và không có gì báo lỗi để cho bạn biết.

Các ghi chú cài đặt sau đó cảnh báo chưa có thiết bị nào được cấu hình, vì chúng đếm danh sách `devices` của chart mà bạn để trống. Hãy kiểm tra `/status` thay vào đó:

```bash
kubectl -n hotloop logs deploy/press-line-3
kubectl -n hotloop port-forward svc/press-line-3 8081:8081
curl localhost:8081/status
```

### Hàng đợi chuyển tiếp và volume của nó

Hàng đợi chuyển tiếp nằm trên PVC riêng, mặc định 256Mi (`persistence.size`), nên số đo trong bộ đệm sống sót khi pod di chuyển. Cùng volume đó giữ chứng chỉ máy khách OPC UA và kho tin cậy của nó tại `/data/opcua-client-pki`. Một máy chủ bảo mật khi đó tin Relay một lần chứ không phải sau mỗi lần khởi động lại.

`edgePublish.queueMaxBytes` mặc định là 64 MiB (`67108864`), trước đây là `0`, không giới hạn. Vượt giới hạn, các số đo cũ nhất bị bỏ và được đếm. Đó là khoảng 248.000 số đo, khoảng hai phút ở 2.000 số đo mỗi giây, nên hãy định cỡ từ tốc độ của chính bạn, khoảng 240 byte mỗi số đo với tên tag ngắn (đo trên cùng hàng đợi trong Edge 4.21.1), và giữ nó thấp hơn nhiều so với `persistence.size`. Đặt `0` thì lại không giới hạn: một sự cố broker đủ dài khi đó làm đầy volume thay vì bỏ số đo cũ, một volume đầy là sự cố thứ hai chồng lên sự cố đầu, và các ghi chú cài đặt nói điều đó. Một Relay nâng cấp bằng `--reuse-values` giữ nguyên những gì nó có.

Bạn có thể chạy với `persistence.enabled=false` từ 4.17.0 (ở 4.16.0 nó làm Relay chết khi khởi động). Relay khi đó dùng một emptyDir tại `/data` giới hạn bởi `persistence.size`. Mỗi lần thay pod làm mất hàng đợi chuyển tiếp và mọi số đo đang nằm trong bộ đệm. Drain nút, trục xuất, `kubectl delete pod` và một `helm upgrade` làm pod quay vòng đều thay pod. Pod thay thế cũng mất mọi tệp thiết bị đã đẩy, nên Relay quay về `devices` của chart, và mất chứng chỉ máy khách OPC UA, nên mọi máy chủ bảo mật lại tin Relay từ đầu. Các ghi chú cài đặt in cảnh báo đó. Điều đó hợp với bản dùng thử, còn Relay có số đo quan trọng thì giữ PVC.

Tệp thiết bị được đẩy nằm trên chính volume đó, tại `/data/pushed-devices.json` (`pushedDevicesFile` trong giá trị của chart). Nó thắng `devices` của chart chừng nào còn tồn tại, qua các lần khởi động lại, lên lịch lại và một `helm upgrade` thay đổi `devices`. Relay ghi log nó đã khởi động từ tệp nào. Để quay về danh sách của chart, hãy xóa lần đẩy bằng `DELETE /api/fleet/{id}/config` trên Gateway khi Relay đang kết nối, và nó chuyển sang danh sách của chart ngay lập tức. Lần đẩy cũng có hiệu lực trực tiếp, không cần khởi động lại.

## Cài trên thiết bị bằng Podman Quadlet

Dùng Quadlet trên thiết bị giá rẻ hoặc PC công nghiệp nằm ngoài mọi cụm. Nó biến container thành dịch vụ systemd thực thụ. Dịch vụ tự chạy khi khởi động mà không cần ai đăng nhập, tự chạy lại khi chết và ghi log vào journal. Unit này đã được chạy trên Podman 4.9.3, và các khóa của nó được kiểm tra bằng tệp nhị phân `quadlet` của Podman 5.8.6. Debian Bookworm đi kèm Podman 4.3 vốn không có Quadlet, vì vậy hãy dùng Trixie trở lên.

Unit và volume dữ liệu của nó nằm trong `deploy/quadlet/` của kho HotLoop, cạnh `devices.example.json`. Trước hết hãy tạo các thư mục:

```bash
sudo mkdir -p /etc/containers/systemd /etc/relay
```

Lưu nội dung này thành `/etc/containers/systemd/relay.container`, và đổi broker, nhóm và node cho máy này:

```ini
[Unit]
Description=HotLoop Relay
Documentation=https://hotloop.io/docs/relay/reference/
After=network-online.target
Wants=network-online.target

[Container]
# Every box tracks :stable, so this line never needs editing.
Image=ghcr.io/hotloop-io/hotloop-relay:stable
AutoUpdate=registry
ContainerName=relay

# The image has no shell or curl, so the binary asks itself. A JSON array,
# not a string, because a string runs through /bin/sh -c and there isn't one.
HealthCmd=["/relay", "--healthcheck"]
HealthInterval=10s
HealthRetries=3
HealthStartPeriod=20s
Notify=healthy
# Podman 4.9 reads Notify=healthy as plain true. Without this line a broken
# release is not rolled back there.
PodmanArgs=--sdnotify=healthy

# The image digest, written by the ExecStartPre below, for the Gateway's fleet list.
EnvironmentFile=/run/relay/relay.env

Environment=HOTLOOP_EDGE_PUBLISH_BROKER=tcp://gateway.example.local:1883
Environment=HOTLOOP_EDGE_PUBLISH_GROUP=Plant1
Environment=HOTLOOP_EDGE_PUBLISH_NODE=press-line-3
# The outage queue's limit, 64 MiB.
Environment=HOTLOOP_EDGE_PUBLISH_QUEUE_MAX_BYTES=67108864
Environment=HOTLOOP_RELAY_DEVICES_FILE=/etc/relay/devices.json
# Where a pushed device file lands, instead of failing on the read-only
# mount below. It wins over the file above for as long as it exists.
Environment=HOTLOOP_RELAY_PUSHED_FILE=/data/pushed-devices.json
Environment=HOTLOOP_LOG_LEVEL=info

# Delete this line if the broker takes anonymous connections.
Secret=relay-broker-password,type=env,target=HOTLOOP_EDGE_PUBLISH_PASSWORD

Volume=/etc/relay/devices.json:/etc/relay/devices.json:ro,Z
Volume=relay-data.volume:/data

# Only reachable from this host, so /status needs no auth.
PublishPort=127.0.0.1:8081:8081

User=65532:65532
ReadOnly=true
Tmpfs=/tmp
NoNewPrivileges=true
DropCapability=all

[Service]
Restart=always
RestartSec=5
# Exit status 75 is a relay stopping because an operator approved an update.
SuccessExitStatus=75

RuntimeDirectory=relay
ExecStartPre=/bin/sh -c '/usr/bin/podman image exists ghcr.io/hotloop-io/hotloop-relay:stable || /usr/bin/podman pull ghcr.io/hotloop-io/hotloop-relay:stable'
ExecStartPre=/bin/sh -c 'echo HOTLOOP_IMAGE_DIGEST=$$(/usr/bin/podman image inspect --format "{{.Digest}}" ghcr.io/hotloop-io/hotloop-relay:stable) > /run/relay/relay.env'

# A bad image fails three healthchecks in about a minute, and then it is rolled back.
TimeoutStartSec=120

[Install]
WantedBy=multi-user.target
```

Và nội dung này thành `/etc/containers/systemd/relay-data.volume`. Nó giữ hàng đợi chuyển tiếp và mọi tệp thiết bị được đẩy. Đây là volume có tên để nó sống sót qua `podman system prune`, và để quyền sở hữu của nó khớp với người dùng không phải root của container mà không cần chown:

```ini
[Volume]
```

Đặt tệp thiết bị tại `/etc/relay/devices.json`, rồi:

```bash
printf '%s' 'your-broker-password' | \
  sudo podman secret create relay-broker-password -
sudo systemctl daemon-reload
sudo systemctl start relay.service
sudo systemctl status relay.service
curl localhost:8081/status
```

Nếu broker của bạn nhận kết nối ẩn danh, bỏ qua bí mật và xóa dòng `Secret=`, điều phù hợp với mạng OT cô lập. `:Z` trên mount của tệp thiết bị dành cho SELinux, và vô hại trên bản phân phối không có nó.

Để đổi thiết bị từ chính thiết bị, hãy sửa tệp và chạy `sudo systemctl restart relay.service`. Tệp thiết bị được đẩy từ Gateway không cần điều gì trong số đó, vì nó có hiệu lực trực tiếp. Khi một lần đẩy đang hiện diện, đó là thứ Relay chạy và khởi động từ đó, nên chỉnh sửa của bạn trên tệp cục bộ chỉ có hiệu lực sau khi bạn xóa lần đẩy bằng `DELETE /api/fleet/{id}/config` trên Gateway. Khi thấy có gì không ổn, hãy chạy `sudo journalctl -u relay.service` trước tiên. Relay cho biết nó đang dùng tệp nào, và vì sao nó từ chối một tệp thiết bị hay một lần đẩy, và đọc điều đó mất ít thời gian hơn việc nghi ngờ JSON của bạn.

### Để Podman cập nhật Relay và quay lại khi image hỏng

Unit theo `:stable`, và Podman cập nhật nó khi bộ hẹn giờ của nó được bật:

```bash
sudo systemctl enable --now podman-auto-update.timer
```

Khi bộ hẹn giờ kích hoạt, Podman tải `:stable`, và nếu digest đổi thì nó khởi động lại unit trên image mới. Unit chưa được coi là chạy cho đến khi healthcheck riêng của Relay đạt, nên nếu image mới không bao giờ đạt, Podman đặt lại image trước và khởi động nó. Một bản phát hành không khởi động được chỉ tốn vài phút trên một thiết bị, và Relay không nằm dừng. Hàng đợi chuyển tiếp và tệp thiết bị đã đẩy nằm trên volume dữ liệu, thứ mà image mới không đụng tới. Danh sách đội thiết bị của Gateway hiện phiên bản và digest image của từng Relay và ghi một dòng khi có cái thay đổi.

Podman cập nhật mọi container có nhãn trên máy khi nó chạy, không chỉ container này. Một điểm lắp đặt muốn có người quyết định khi nào có hai lựa chọn tùy chọn, đều trong `deploy/quadlet/`. `relay-hold.conf` giữ các cập nhật cho đến khi quản trị viên trên Gateway duyệt bằng `POST /api/fleet/{id}/update`, và nó cần tắt bộ hẹn giờ cho cả máy. `update-window.conf` chỉ cho bộ hẹn giờ kích hoạt trong một khung giờ, như 03:00 Chủ nhật. Gateway liệt kê mỗi Relay đang chạy gì. Tùy chọn giữ lại đã được chạy với một bản cập nhật thật được giữ 30 giây rồi nhận khi duyệt, và trang tham chiếu, [Cập nhật một Relay](/vi/relay/reference/#cập-nhật-một-relay), có mọi điều nó làm và không làm được.

## Quản lý mọi Relay từ một Gateway

Quản lý đội thiết bị bật theo mặc định trong Gateway. Khi không có `HOTLOOP_FLEET_BROKER`, nó lắng nghe trên broker nhúng của chính Gateway, nên một Relay trỏ tới Gateway sẽ hiện ra mà không cần cấu hình gì. Để dùng broker khác, trỏ `HOTLOOP_FLEET_BROKER` tới broker mà các Relay xuất bản lên, cùng `HOTLOOP_FLEET_USER`, `HOTLOOP_FLEET_PASSWORD` và `HOTLOOP_FLEET_TLS` nếu cần. Chart của Gateway không có giá trị đội thiết bị riêng, nên chúng đi vào `extraEnv` của nó:

```yaml
extraEnv:
  - name: HOTLOOP_FLEET_ENABLED
    value: "true"
  - name: HOTLOOP_FLEET_BROKER
    value: tcp://gateway.plant.local:1883
```

Sau đó đăng ký từng Relay theo nhóm và nút. Một Relay xuất hiện trên broker trở thành thành viên của đội thiết bị khi bạn đăng ký nó. `POST` nội dung này tới `/api/fleet` với tư cách người dùng có `fleet.write`:

```json
{
  "id": "press-line-3",
  "name": "Press line 3",
  "group": "Plant1",
  "nodeId": "press-line-3",
  "statusUrl": "http://press-line-3.hotloop.svc:8081"
}
```

`statusUrl` là tùy chọn. Không có, Gateway biết trực tuyến và ngoại tuyến từ births và deaths. Có nó, Gateway còn thăm dò `/status` của Relay để lấy độ sâu hàng đợi và số thiết bị. Một Relay mà nó không tới được hiện là không truy cập được, không bao giờ là một số không khỏe mạnh. Unit Quadlet ở trên xuất bản 8081 trên `127.0.0.1`. Đổi `PublishPort=` để một Gateway trên thiết bị khác tới được `/status`, và khi đó bất kỳ ai trên mạng đó cũng tới được.

Từ đó Gateway theo dõi Relay. Nó có thể gửi `POST /api/fleet/{id}/rebirth`, `POST /api/fleet/{id}/restart`, `POST /api/fleet/{id}/update` hoặc `POST /api/fleet/{id}/config`. Lệnh cuối là lần đẩy, có từ 4.17.0 và có hiệu lực trực tiếp từ 4.18.10. `DELETE /api/fleet/{id}/config` xóa một lần đẩy, và Relay quay về tệp cục bộ ngay lập tức. Bạn điều khiển tất cả qua API và MCP. Trước khi dựa vào bất cứ điều gì trong đó, hãy khóa chặt ACL của broker để chỉ Gateway mới xuất bản được lệnh và tệp thiết bị. [Tổng quan](/vi/relay/overview/#ai-được-ra-lệnh-cho-nó) nói vì sao.

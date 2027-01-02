---
title: "Cài HotLoop Relay bằng Helm hoặc Quadlet"
description: "Chạy HotLoop Relay trên cụm bằng Helm, hoặc trên thiết bị giá rẻ hay PC công nghiệp bằng Podman Quadlet, kèm sẵn các tệp unit."
sidebar:
  label: "Cài đặt"
---

Hai đường cài đặt giữ cho số đọc của máy bạn được chuyển tiếp khi uplink rớt. HotLoop Relay chạy từ Helm chart trên một cluster. Trên hộp ngoài cluster, nó chạy từ một unit Podman Quadlet. Cả hai đều khởi động khi bật máy và khởi động lại khi chết. Một lệnh `podman run` trần từ một phiên SSH là cách nhanh để thử Relay. Container biến mất cùng phiên khi có người đăng xuất. Khi đó historian có một lỗ hổng mà không ai để ý, nên hãy dùng Helm hoặc Quadlet cho một Relay quan trọng.

Dù chọn cách nào, Relay cần hai thứ: một broker để xuất bản và một id nhóm Sparkplug. Image tải về không cần đăng nhập.

## Nâng cấp tại chỗ một Edge Relay hiện có

Edge Relay giờ là HotLoop Relay. Bản cài đặt đang chạy tiếp tục hoạt động. Image `ghcr.io/hotloop-io/hotloop-edge-relay` là cùng một image, kể cả `:stable`. Hãy nâng cấp một Helm release hiện có bằng chart `hotloop-edge-relay`, để bộ chọn pod giữ nguyên. Bản cài mới dùng `hotloop-relay`. Tệp nhị phân `/edge-relay` là cùng tệp với `/relay`. `HOTLOOP_EDGE_RELAY_*` được đọc khi `HOTLOOP_RELAY_*` chưa đặt. Tệp Quadlet `edge-relay.container` vẫn cài `edge-relay.service`. Chỉ cài một trong hai tệp, `edge-relay.container` hoặc `relay.container`. Chủ đề cấu hình `hotloop/edge-relay-config/<group>/<node>` không đổi.

:::note[Nếu bạn đến từ 4.17.0 hoặc 4.16.0]
Nâng cấp chart với `--reset-then-reuse-values`. Người dùng Quadlet lấy `relay.container` mới, bám theo `:stable` thay vì ghim một bản phát hành. [Nâng cấp từ 4.18.10](/vi/gateway/upgrading/#quadlet-và-relay) có phần của Relay.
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

Đây là cùng các dạng thiết bị và tag mà API của Gateway nhận, được kiểm tra bằng cùng quy tắc. Một thiết bị cần một giao thức HotLoop biết, và một tag cần một thiết bị đang tồn tại. Ngoài ra Relay bắt hai lỗi mà một tệp sửa tay hay mắc và cơ sở dữ liệu sẽ bắt được. Nó từ chối id thiết bị khai báo hai lần và tag trỏ tới thiết bị chưa từng được khai báo.

Relay đọc tệp cục bộ khi khởi động và lại khi một lần đẩy được xóa. Hãy khởi động lại Relay sau khi bạn đổi nó. Tệp thiết bị đẩy từ một Gateway áp dụng trực tiếp. Nó thắng tệp cục bộ chừng nào còn tồn tại.

Tệp cũng có thể mang một danh sách `discovery` các MQTT broker. Relay lắng nghe chúng, chỉ đọc, để tìm thiết bị tự công bố. [Trang tham chiếu](/vi/relay/reference/) có định dạng.

Khối `config` của một thiết bị có thể chứa thông tin xác thực, như `username` và `password` của OPC UA. Chúng nằm trong tệp đó ở dạng rõ. Relay không có API để giấu chúng phía sau, nên nơi đặt tệp rất quan trọng. Cả hai đường bên dưới đều lo việc này.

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

Đặt `edgePublish.broker` và `edgePublish.group`, vì chart từ chối render nếu thiếu. Đặt cả `edgePublish.node`. Để trống thì nó là hostname của pod, thứ đổi mỗi khi một Deployment thay pod. Sau lần node drain kế tiếp, đội thiết bị của Gateway và mọi Sparkplug host phía trên sẽ thấy một nút biên mới. Nút bạn đã đăng ký sẽ hiện ngoại tuyến.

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

Chúng nằm trong một ConfigMap và trong bản ghi phát hành Helm. Ai đọc được ConfigMap trong namespace đều đọc được chúng. Nếu một thiết bị mang mật khẩu, hãy đặt cả tệp thiết bị vào một Secret dưới khóa `devices.json`. Hãy nêu tên Secret đó thay vào. Secret được gắn vào thay cho ConfigMap, và `devices` và `tags` bị bỏ qua:

```bash
kubectl -n hotloop create secret generic press-devices --from-file=devices.json
helm upgrade press-line-3 hotloop/hotloop-relay --version {{hotloop}} \
  --reset-then-reuse-values --set devicesSecret=press-devices
```

Dùng `--reset-then-reuse-values` và bỏ `--reuse-values`. Lệnh thường phát lại các giá trị bản phát hành đã có và bỏ qua mọi mặc định mà chart mới hơn thêm vào. Trên một Relay cài ở 4.16.0 nó làm mất `pushedDevicesFile`. Khi đó một lần đẩy lại chết ngay trên điểm gắn chỉ đọc, và không gì báo lỗi để cho bạn biết.

Ghi chú cài đặt khi đó cảnh báo chưa cấu hình thiết bị nào. Chúng đếm danh sách `devices` của chart, thứ bạn để trống. Hãy kiểm tra `/status` thay vào:

```bash
kubectl -n hotloop logs deploy/press-line-3
kubectl -n hotloop port-forward svc/press-line-3 8081:8081
curl localhost:8081/status
```

### Hàng đợi chuyển tiếp và volume của nó

Hàng đợi chuyển tiếp nằm trên PVC riêng, mặc định 256Mi (`persistence.size`), nên số đo trong bộ đệm sống sót khi pod di chuyển. Cùng volume đó giữ chứng chỉ máy khách OPC UA và kho tin cậy của nó tại `/data/opcua-client-pki`. Một máy chủ bảo mật khi đó tin Relay một lần chứ không phải sau mỗi lần khởi động lại.

`edgePublish.queueMaxBytes` mặc định là 64 MiB (`67108864`), trước đây là `0`, không giới hạn. Vượt giới hạn, các số đọc cũ nhất bị bỏ và được đếm. Đó là khoảng 248.000 số đọc, hay khoảng hai phút ở 2.000 số đọc mỗi giây. Hãy định cỡ theo tốc độ của chính bạn. Một số đọc chiếm khoảng 240 byte với tên tag ngắn, đo trên cùng hàng đợi ở Edge 4.21.1. Giữ nó thoải mái dưới `persistence.size`. Đặt về `0` thì nó lại không giới hạn. Một sự cố broker đủ dài khi đó làm đầy volume thay vì bỏ số đọc cũ. Volume đầy là sự cố thứ hai chồng lên cái đầu, và ghi chú cài đặt nói điều đó. Một Relay nâng cấp bằng `--reuse-values` giữ nguyên những gì nó có.

Bạn có thể chạy với `persistence.enabled=false` từ 4.17.0 (ở 4.16.0 nó giết Relay lúc khởi động). Relay khi đó dùng một emptyDir tại `/data` bị giới hạn bởi `persistence.size`. Mỗi lần thay pod mất hàng đợi chuyển tiếp và mọi số đọc đang đệm trong đó. Node drain, eviction, `kubectl delete pod` và `helm upgrade` làm pod xoay vòng đều thay nó. Bản thay thế cũng mất mọi tệp thiết bị đã đẩy, nên Relay quay về `devices` của chart. Nó cũng mất chứng chỉ client OPC UA, nên mọi máy chủ bảo mật lại tin Relay từ đầu. Ghi chú cài đặt in cảnh báo đó. Điều đó hợp với bản dùng thử, còn Relay có số đọc quan trọng thì giữ PVC.

Tệp thiết bị đã đẩy nằm trên cùng volume đó, tại `/data/pushed-devices.json` (`pushedDevicesFile` trong giá trị của chart). Nó thắng `devices` của chart chừng nào còn tồn tại. Điều đó đúng qua khởi động lại, xếp lịch lại và một `helm upgrade` đổi `devices`. Relay ghi log nó đã khởi động từ tệp nào. Để quay về danh sách của chart, hãy xóa lần đẩy trong khi Relay đang kết nối. Gửi `DELETE /api/fleet/{id}/config` tới Gateway. Nó chuyển sang danh sách của chart ngay lập tức. Một lần đẩy cũng áp dụng trực tiếp, không cần khởi động lại.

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

Và đây là `/etc/containers/systemd/relay-data.volume`. Nó giữ hàng đợi chuyển tiếp và mọi tệp thiết bị đã đẩy. Vì là volume có tên, nó sống sót qua `podman system prune`. Quyền sở hữu của nó khớp với người dùng không phải root của container mà không cần chown:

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

Để đổi thiết bị từ hộp, hãy sửa tệp và chạy `sudo systemctl restart relay.service`. Tệp thiết bị đẩy từ Gateway không cần việc đó, vì nó áp dụng trực tiếp. Khi có một lần đẩy, đó là thứ Relay chạy và khởi động từ đó. Các chỉnh sửa của bạn với tệp cục bộ có hiệu lực sau khi bạn xóa lần đẩy bằng `DELETE /api/fleet/{id}/config` trên Gateway. Khi có gì đó trông sai, hãy chạy `sudo journalctl -u relay.service` trước tiên. Relay nói nó đang dùng tệp nào và vì sao từ chối một tệp thiết bị hoặc một lần đẩy. Đọc điều đó tốn ít thời gian hơn nghi ngờ JSON của bạn.

### Để Podman cập nhật Relay và quay lại khi image hỏng

Unit theo `:stable`, và Podman cập nhật nó khi bộ hẹn giờ của nó được bật:

```bash
sudo systemctl enable --now podman-auto-update.timer
```

Khi bộ hẹn giờ kích hoạt, Podman kéo `:stable`, và nếu digest đổi, nó khởi động lại unit trên image mới. Unit chưa được coi là chạy cho đến khi healthcheck của chính Relay đạt. Nếu image mới không bao giờ đạt, Podman đưa image trước quay lại và khởi động nó. Một bản phát hành không khởi động được tốn vài phút trên một hộp, và Relay không nằm im. Hàng đợi chuyển tiếp và tệp thiết bị đã đẩy nằm trên volume dữ liệu, thứ mà image mới không đụng tới. Danh sách đội thiết bị của Gateway hiện phiên bản và digest image của từng Relay và ghi một dòng khi có thay đổi.

Podman cập nhật mọi container có nhãn trên máy khi nó chạy, không chỉ cái này. Một địa điểm muốn có người nói khi nào có hai lựa chọn tùy chọn, cả hai trong `deploy/quadlet/`. `relay-hold.conf` giữ các bản cập nhật cho đến khi một quản trị viên trên Gateway chấp thuận bằng `POST /api/fleet/{id}/update`. Nó cần tắt bộ hẹn giờ cho cả máy. `update-window.conf` chỉ cho bộ hẹn giờ kích hoạt trong một khung giờ, như Chủ nhật lúc 03:00. Gateway liệt kê những gì mỗi Relay đang chạy. Chế độ giữ đã được chạy thử với một bản cập nhật thật được giữ 30 giây rồi được chấp thuận. Trang tham chiếu [Cập nhật một Relay](/vi/relay/reference/#cập-nhật-một-relay) có mọi điều nó làm và không làm được.

## Quản lý mọi Relay từ một Gateway

Quản lý đội thiết bị được bật sẵn trong Gateway. Khi không có `HOTLOOP_FLEET_BROKER`, nó lắng nghe trên broker nhúng của chính Gateway. Một Relay trỏ tới Gateway khi đó hiện ra mà không cần cấu hình gì. Để dùng broker khác, trỏ `HOTLOOP_FLEET_BROKER` tới broker mà các Relay publish lên. Thêm `HOTLOOP_FLEET_USER`, `HOTLOOP_FLEET_PASSWORD` và `HOTLOOP_FLEET_TLS` nếu cần. Chart của Gateway không có giá trị đội thiết bị riêng, nên chúng đi vào `extraEnv` của nó:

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

Từ đó Gateway theo dõi Relay. Nó có thể gửi `POST /api/fleet/{id}/rebirth`, `POST /api/fleet/{id}/restart`, `POST /api/fleet/{id}/update` hoặc `POST /api/fleet/{id}/config`. Lệnh cuối là lần đẩy, có từ 4.17.0 và áp dụng trực tiếp từ 4.18.10. `DELETE /api/fleet/{id}/config` xóa một lần đẩy, và Relay quay về tệp cục bộ ngay lập tức. Bạn điều khiển tất cả việc này qua API và MCP. Trước khi dựa vào bất kỳ điều nào, hãy khóa chặt ACL của broker. Chỉ Gateway mới được publish lệnh và tệp thiết bị. [Trang tổng quan](/vi/relay/overview/#ai-được-ra-lệnh-cho-nó) nói vì sao.

---
title: "Cài Relay bằng Helm hoặc Quadlet"
description: "Chạy HotLoop Relay trên cluster bằng Helm, hoặc trên hộp giá rẻ hay PC công nghiệp như dịch vụ systemd với Podman Quadlet. Có đầy đủ các tệp unit."
sidebar:
  label: "Cài đặt"
---

## Nâng cấp một Edge Relay đang chạy

Edge Relay nay là HotLoop Relay. Một bản cài đã chạy vẫn tiếp tục chạy. Image `ghcr.io/hotloop-io/hotloop-edge-relay` là cùng một image, gồm cả `:stable`. Nâng cấp một bản Helm đang có bằng chart `hotloop-edge-relay` để selector của pod không đổi. Bản cài mới dùng `hotloop-relay`. `/edge-relay` là cùng một binary với `/relay`, và `HOTLOOP_EDGE_RELAY_*` được đọc khi biến `HOTLOOP_RELAY_*` tương ứng chưa được đặt. Tệp Quadlet `edge-relay.container` vẫn cài `edge-relay.service`. Đừng cài nó cạnh `relay.container`. Topic cấu hình `hotloop/edge-relay-config/<group>/<node>` không đổi.

Có hai cách được hỗ trợ, cả hai đều là container, đều khởi động khi bật máy và khởi động lại khi chết: Helm chart trên cluster và một unit Podman Quadlet trên máy không nằm trong cluster. Một lệnh `podman run` trần từ phiên SSH không phải là cách nào trong số đó. Đó là cách một máy edge lặng lẽ ngừng chuyển tiếp ngay lần đầu có người đăng xuất và container đi theo, và không ai để ý cho đến khi historian bị hổng. Cũng không có đường Docker.

Dù chọn cách nào, relay cần hai thứ: một broker để phát hành tới và một id nhóm Sparkplug. Ảnh được kéo về mà không cần đăng nhập.

:::note[Nếu bạn đến từ 4.17.0 hoặc 4.16.0]
Từ 4.17.0, hãy nâng cấp chart với `--reset-then-reuse-values`, và người dùng Quadlet lấy `relay.container` mới, bản này theo `:stable` thay vì ghim 4.17.0. [Nâng cấp từ 4.17.0](/vi/gateway/upgrading/#relay-và-quadlet) có phần về relay. Relay của 4.16.0 không thể nhận tệp thiết bị được đẩy ở cả hai kiểu cài đặt dưới đây: lệnh đẩy chết ở một mount chỉ đọc trong khi Gateway báo `config pushed`, và `persistence.enabled=false` thậm chí không khởi động được. 4.17.0 đã sửa cả hai, và [Nâng cấp từ 4.16.0](/vi/gateway/upgrading/#relay) có phần đó, gồm cả lệnh đẩy cũ mà broker có thể trả lại ở lần khởi động đầu.
:::

## Tệp thiết bị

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

Đây là cùng dạng thiết bị và tag mà API của Gateway nhận, được kiểm tra theo cùng quy tắc: thiết bị cần một giao thức mà HotLoop biết, và tag cần một thiết bị tồn tại. Ngoài ra relay từ chối id thiết bị khai báo hai lần và tag trỏ tới thiết bị chưa từng được khai báo, hai lỗi mà tệp sửa tay hay mắc và cơ sở dữ liệu lẽ ra đã bắt giúp bạn.

Tệp cục bộ được đọc khi khởi động, và đọc lại khi một lệnh đẩy bị xóa. Hãy sửa nó rồi khởi động lại relay. Nó không được theo dõi. Tệp thiết bị được đẩy từ Gateway là tệp được áp dụng trực tiếp, và nó được ưu tiên hơn tệp này chừng nào còn tồn tại.

Tệp cũng có thể mang danh sách `discovery` các MQTT broker mà relay lắng nghe để tìm thiết bị tự thông báo, chỉ đọc. [Tài liệu tham chiếu](/vi/relay/reference/) có định dạng.

Khối `config` của một thiết bị có thể chứa thông tin xác thực, như `username` và `password` của OPC UA. Chúng nằm trong tệp đó ở dạng văn bản thường, và relay không có API nào để che chúng, nên vị trí đặt tệp rất quan trọng. Cả hai đường dẫn bên dưới đều xử lý việc này.

## Helm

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

`edgePublish.broker` và `edgePublish.group` là bắt buộc, và chart từ chối kết xuất nếu thiếu chúng. Hãy đặt cả `edgePublish.node`. Nếu để trống, nó là hostname của pod, và pod của một Deployment nhận tên mới mỗi lần bị thay thế. Sau lần drain node kế tiếp, đội thiết bị của Gateway và mọi host Sparkplug phía trên thấy một node edge hoàn toàn mới, còn node bạn đã đăng ký hiện ngoại tuyến.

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

Chúng nằm trong một ConfigMap và trong bản ghi release Helm, và bất kỳ ai đọc được ConfigMap trong namespace đều đọc được chúng. Nếu một thiết bị có mật khẩu, hãy đặt toàn bộ tệp thiết bị vào một Secret dưới khóa `devices.json` và nêu tên nó thay vào đó. Secret được mount thay cho ConfigMap, còn `devices` và `tags` bị bỏ qua:

```bash
kubectl -n hotloop create secret generic press-devices --from-file=devices.json
helm upgrade press-line-3 hotloop/hotloop-relay --version {{hotloop}} \
  --reset-then-reuse-values --set devicesSecret=press-devices
```

`--reset-then-reuse-values`, không phải `--reuse-values`. Bản thường phát lại các giá trị release đã có và bỏ qua mọi giá trị mặc định mà chart mới hơn thêm vào. Chạy nó trên relay cài ở 4.16.0 sẽ làm mất `pushedDevicesFile`, nên lệnh đẩy lại chết ở mount chỉ đọc, và không có gì thất bại để báo cho bạn.

Ghi chú cài đặt khi đó sẽ cảnh báo rằng chưa có thiết bị nào được cấu hình. Chúng đang đếm danh sách `devices` của chart, mà bạn để trống. Hãy kiểm tra `/status` thay vào đó:

```bash
kubectl -n hotloop logs deploy/press-line-3
kubectl -n hotloop port-forward svc/press-line-3 8081:8081
curl localhost:8081/status
```

### Hàng đợi chuyển tiếp và volume của nó

Hàng đợi chuyển tiếp nằm trên PVC riêng, mặc định 256Mi (`persistence.size`), để các số đọc được đệm vẫn còn khi pod di chuyển. Cùng volume đó giữ chứng chỉ client OPC UA và kho tin cậy của nó tại `/data/opcua-client-pki`, để một máy chủ bảo mật tin relay một lần, không phải sau mỗi lần khởi động lại.

`edgePublish.queueMaxBytes` mặc định là 64 MiB (`67108864`), trước đây là `0`, không giới hạn. Vượt mức trần, các số đọc cũ nhất bị bỏ và được đếm. Đó là khoảng 248.000 số đọc, khoảng hai phút ở 2.000 số đọc mỗi giây, nên hãy tính theo tốc độ của chính bạn, khoảng 240 byte mỗi số đọc với tên tag ngắn (đo trên cùng hàng đợi trong Edge 4.21.1), và giữ nó thấp hơn `persistence.size` một khoảng thoải mái. Đặt về `0` thì lại không giới hạn: một sự cố broker đủ dài khi đó làm đầy volume thay vì bỏ các số đọc cũ, volume đầy là sự cố thứ hai chồng lên sự cố đầu, và ghi chú cài đặt có nói vậy. Relay nâng cấp bằng `--reuse-values` giữ nguyên những gì nó có.

`persistence.enabled=false` khởi động được từ 4.17.0 (ở 4.16.0 nó giết relay lúc khởi động), với một emptyDir tại `/data` bị giới hạn ở `persistence.size`. Hãy biết cái giá trước khi chọn: mỗi khi pod bị thay thế (drain node, bị đuổi, một `kubectl delete pod`, một `helm upgrade` làm nó cuộn lại), nó mất hàng đợi chuyển tiếp và mọi số đọc được đệm trong đó, mọi tệp thiết bị được đẩy (relay lặng lẽ quay về `devices` của chart) và chứng chỉ client OPC UA, nên mọi máy chủ bảo mật phải tin relay lần nữa. Ghi chú cài đặt in cảnh báo đó. Ổn cho bản dùng thử. Với relay mà số đọc quan trọng, hãy giữ PVC.

Tệp thiết bị được đẩy nằm trên cùng volume đó, tại `/data/pushed-devices.json` (`pushedDevicesFile` trong giá trị của chart), và được ưu tiên hơn `devices` của chart chừng nào còn tồn tại, qua các lần khởi động lại, lên lịch lại và một `helm upgrade` đổi `devices`. Relay ghi log nó đã khởi động từ tệp nào. Để quay về danh sách của chart, hãy xóa lệnh đẩy bằng `DELETE /api/fleet/{id}/config` trên Gateway khi relay đang kết nối, và nó chuyển sang danh sách của chart ngay lập tức. Lệnh đẩy cũng được áp dụng trực tiếp, không cần khởi động lại.

## Quadlet

Dành cho Pi hoặc PC công nghiệp nằm ngoài mọi cluster. Quadlet biến container thành một dịch vụ systemd thật: khởi động khi bật máy mà không cần ai đăng nhập, khởi động lại khi chết và ghi log vào journal. Unit này đã được chạy trên Podman 4.9.3, và các khóa của nó được kiểm tra bằng tệp nhị phân `quadlet` của Podman 5.8.6. Raspberry Pi OS Bookworm đi kèm bản 4.3, hoàn toàn không có Quadlet, vì vậy hãy dùng Trixie hoặc mới hơn.

Unit và volume dữ liệu của nó nằm trong `deploy/quadlet/` của kho HotLoop, cạnh `devices.example.json`. Trước hết hãy tạo các thư mục:

```bash
sudo mkdir -p /etc/containers/systemd /etc/relay
```

Lưu nội dung này thành `/etc/containers/systemd/relay.container`, và đổi broker, nhóm và node cho máy này:

```ini
[Unit]
Description=HotLoop Relay
Documentation=https://docs.hotloop.io/relay/reference/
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

Broker nhận kết nối ẩn danh? Bỏ qua secret và xóa dòng `Secret=`. Trên mạng OT cô lập, đó là một thiết lập thật, không phải lỗi cần tìm cách tránh. `:Z` trên mount của tệp thiết bị dành cho SELinux, và vô hại trên bản phân phối không có nó.

Để đổi thiết bị từ máy: sửa tệp, rồi `sudo systemctl restart relay.service`. Tệp thiết bị được đẩy từ Gateway không cần gì trong số đó, vì nó áp dụng trực tiếp. Trong lúc có một lệnh đẩy, đó là thứ relay chạy và khởi động từ, nên các chỉnh sửa của bạn vào tệp cục bộ không có tác dụng gì cho đến khi bạn xóa lệnh đẩy bằng `DELETE /api/fleet/{id}/config` trên Gateway. Khi có gì đó trông sai, hãy chạy `sudo journalctl -u relay.service` trước tiên. Relay cho biết nó đang dùng tệp nào, và vì sao nó từ chối một tệp thiết bị hay một lệnh đẩy, và đọc điều đó tốn ít thời gian hơn là nghi ngờ JSON của bạn.

### Cập nhật

Unit theo `:stable`, và Podman cập nhật nó khi bộ hẹn giờ của nó được bật:

```bash
sudo systemctl enable --now podman-auto-update.timer
```

Khi bộ hẹn giờ kích hoạt, Podman kéo `:stable`, và nếu digest thay đổi thì khởi động lại unit trên ảnh mới. Unit không được coi là đã lên cho đến khi healthcheck của chính relay đạt, nên nếu ảnh mới không bao giờ đạt, Podman đưa ảnh trước đó trở lại và khởi động nó. Một release không khởi động được chỉ tốn vài phút trên một máy, chứ không phải một relay nằm im ngoài tuyến. Hàng đợi chuyển tiếp và tệp thiết bị được đẩy nằm trên volume dữ liệu, mà ảnh mới không đụng tới. Danh sách đội thiết bị của Gateway hiện phiên bản và digest ảnh của mỗi relay và ghi một dòng log khi một cái thay đổi.

Podman cập nhật mọi container có nhãn trên máy khi nó chạy, không chỉ container này. Một địa điểm muốn có người quyết định lúc nào có hai tùy chọn, cả hai đều trong `deploy/quadlet/`. `relay-hold.conf` giữ các bản cập nhật cho đến khi một quản trị viên trên Gateway chấp thuận bằng `POST /api/fleet/{id}/update`, và nó cần tắt bộ hẹn giờ cho cả máy. `update-window.conf` chỉ cho bộ hẹn giờ kích hoạt trong một khung giờ, như Chủ nhật lúc 03:00. Gateway không thể cho bạn biết một bản cập nhật đang chờ, chỉ biết mỗi relay đang chạy gì lúc này. Việc giữ đã được chạy thử với một bản cập nhật thật bị giữ 30 giây rồi được cho qua khi chấp thuận, và trang tham chiếu, [Cập nhật một relay](/vi/relay/reference/#cập-nhật-một-relay), có mọi điều nó làm được và không làm được.

## Sau đó: quản lý từ Gateway

Quản lý đội thiết bị bị tắt trong Gateway cho đến khi bạn bật, vì một Gateway không có relay thì không có broker để trỏ tới. Đặt `HOTLOOP_FLEET_ENABLED` thành `true` và trỏ `HOTLOOP_FLEET_BROKER` tới cùng broker mà các relay phát hành tới, cùng `HOTLOOP_FLEET_USER`, `HOTLOOP_FLEET_PASSWORD` và `HOTLOOP_FLEET_TLS` nếu cần. Chart của Gateway không có giá trị riêng cho đội thiết bị, nên chúng đi vào `extraEnv` của nó:

```yaml
extraEnv:
  - name: HOTLOOP_FLEET_ENABLED
    value: "true"
  - name: HOTLOOP_FLEET_BROKER
    value: tcp://gateway.plant.local:1883
```

Sau đó đăng ký từng relay theo nhóm và node. Một relay chỉ xuất hiện trên broker thì chưa phải thành viên đội thiết bị cho đến khi ai đó nói vậy. Gửi `POST` nội dung này tới `/api/fleet` với tư cách người dùng có `fleet.write`:

```json
{
  "id": "press-line-3",
  "name": "Press line 3",
  "group": "Plant1",
  "nodeId": "press-line-3",
  "statusUrl": "http://press-line-3.hotloop.svc:8081"
}
```

`statusUrl` là tùy chọn. Không có nó, Gateway biết trực tuyến và ngoại tuyến từ các thông điệp sinh và chết. Có nó, Gateway cũng thăm dò `/status` của relay để lấy độ sâu hàng đợi và số thiết bị, và một relay nó không với tới được hiện là không thể truy cập, không bao giờ là số không khỏe mạnh. Unit Quadlet ở trên chỉ phát hành 8081 trên `127.0.0.1`, nên Gateway ở máy khác không thể với tới `/status` cho đến khi bạn đổi `PublishPort=`, và khi đó bất kỳ ai trên mạng đó cũng với tới được.

Từ đó Gateway theo dõi relay và có thể gửi cho nó `POST /api/fleet/{id}/rebirth`, `POST /api/fleet/{id}/restart`, `POST /api/fleet/{id}/update` hoặc `POST /api/fleet/{id}/config`. Lệnh cuối là lệnh đẩy, đến được từ 4.17.0 và chưa bao giờ đến được ở 4.16.0, và áp dụng trực tiếp từ 4.18.10. `DELETE /api/fleet/{id}/config` xóa một lệnh đẩy, và relay quay về tệp cục bộ ngay lập tức. Tất cả qua API và MCP: giao diện của Gateway không có màn hình đội thiết bị. Trước khi dựa vào bất kỳ điều gì trong đó, hãy khóa ACL của broker để chỉ Gateway mới có thể phát hành lệnh và tệp thiết bị. [Tổng quan](/vi/relay/overview/#ai-được-ra-lệnh-cho-nó) giải thích vì sao.

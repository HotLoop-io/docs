---
title: "Cài đặt HotLoop Flow bằng Podman hoặc Helm"
description: "Chạy HotLoop Flow bằng Podman hoặc Quadlet, trên Kubernetes bằng Helm, hoặc từ mã nguồn. Nó khởi động ở trạng thái khóa, nên hãy đặt mật khẩu quản trị."
sidebar:
  label: "Cài đặt"
---

Chạy HotLoop Flow trên một thiết bị hoặc cả cụm, với tài khoản quản trị và khóa bí mật thông tin xác thực đã được thiết lập sẵn. HotLoop Flow {{flow}} là bản hiện hành. Nó được phát hành dưới dạng `ghcr.io/hotloop-io/hotloop-flow:{{flow}}`, một ảnh cho amd64 và arm64 (ảnh amd64 đo được 45.64 MB theo Podman ở 2.8.0), kèm Helm chart và mã nguồn để bạn tự xây dựng.

Ảnh này là distroless, chạy bằng người dùng không phải root và không có shell, nên ai không được phép vào thì không có gì để bám vào. Chọn con đường của bạn: Podman cho một thiết bị, Quadlet để biến nó thành dịch vụ, Helm cho một cụm.

Flow khởi động ở trạng thái khóa. Nó cần một tài khoản quản trị, vì một luồng có thể chạy lệnh. Nó cũng cần một khóa bí mật thông tin xác thực, dùng để mã hóa mọi mật khẩu broker và cơ sở dữ liệu lưu cùng các luồng của bạn. Mọi con đường bên dưới đều thiết lập cả hai.

Ngữ cảnh và các dây bền vững nằm trong một tệp SQLite, `state.db`, trên ổ dữ liệu, nên khởi động lại vẫn giữ được. Hãy giữ ổ đó. Khi `persistence.enabled` là false trong chart, dữ liệu sống sót sau khi container khởi động lại nhưng không sống sót khi pod bị thay thế.

## Podman

Hãy tạo mã băm mật khẩu trước. Ảnh không có shell, nên việc băm là một lệnh con của chính tệp nhị phân. Nó từ chối mọi mật khẩu dưới tám ký tự.

```bash
podman run --rm ghcr.io/hotloop-io/hotloop-flow:{{flow}} hash-password -password 'something-long'
```

Sau đó tạo bí mật thông tin xác thực và lưu nó ở nơi bạn vẫn tìm thấy sau một năm:

```bash
openssl rand -hex 32
```

Sau đó chạy nó. Đặt cả hai giá trị trong dấu nháy đơn. Mã băm bcrypt chứa đầy ký hiệu đô la, và nếu không shell của bạn sẽ nuốt mất chúng.

```bash
podman run -d --name hotloop-flow -p 1880:1880 -v hotloop-flow-data:/data \
  -e HOTLOOP_FLOW_ADMIN_USER=admin \
  -e HOTLOOP_FLOW_ADMIN_PASSWORD_HASH='<the hash>' \
  -e HOTLOOP_FLOW_CREDENTIAL_SECRET='<the secret>' \
  ghcr.io/hotloop-io/hotloop-flow:{{flow}}
```

Mở `http://localhost:1880/` và đăng nhập bằng `admin`. `/health` trả lời bằng phiên bản ngay khi tiến trình chạy, và `/ready` cho biết runtime đã thực sự khởi động hay chưa.

Hãy giữ khóa bí mật đó. Mọi thứ Flow mã hóa trên ổ chỉ đọc được bằng nó. Tạo lại container với khóa khác và mọi mật khẩu broker đã lưu sẽ mất. Nó trông như một lần khởi động sạch cho đến khi MQTT ngừng xác thực.

## Quadlet

Dành cho dịch vụ khởi động khi bật máy và tự khởi động lại. Cần Podman 4.4 trở lên. Đặt các bí mật vào một tệp chỉ mình bạn đọc được:

```bash
mkdir -p ~/.config/hotloop-flow ~/.config/containers/systemd
umask 077
cat > ~/.config/hotloop-flow/hotloop-flow.env <<'EOF'
HOTLOOP_FLOW_ADMIN_USER=admin
HOTLOOP_FLOW_ADMIN_PASSWORD_HASH=<the hash>
HOTLOOP_FLOW_CREDENTIAL_SECRET=<the secret>
EOF
```

Sau đó mô tả container cho systemd. Lưu đoạn này thành `~/.config/containers/systemd/hotloop-flow.container`:

```ini
[Unit]
Description=HotLoop Flow
After=network-online.target
Wants=network-online.target

[Container]
Image=ghcr.io/hotloop-io/hotloop-flow:{{flow}}
ContainerName=hotloop-flow
PublishPort=1880:1880
Volume=hotloop-flow-data:/data
EnvironmentFile=%h/.config/hotloop-flow/hotloop-flow.env

[Service]
Restart=always

[Install]
WantedBy=default.target
```

```bash
systemctl --user daemon-reload
systemctl --user start hotloop-flow
```

Một dịch vụ người dùng khởi động cùng hệ thống và tồn tại sau phiên đăng nhập của bạn khi lingering được bật cho tài khoản: `loginctl enable-linger`. Khi lingering bật, nó tiếp tục chạy sau khi bạn đăng xuất và sau khi khởi động lại.

## Helm

Chart chạy trên mọi Kubernetes, kể cả k3s.

```bash
helm repo add hotloop-flow https://hotloop.io/hotloop-flow/
helm install line3-flows hotloop-flow/hotloop-flow
```

Chart tạo mật khẩu quản trị và khóa bí mật thông tin xác thực ở lần cài đặt đầu tiên. Mỗi lần nâng cấp, nó đọc lại cả hai từ Secret hiện có, nên thông tin xác thực đã lưu của bạn vẫn đọc được. Ghi chú cài đặt in ra cách đọc mật khẩu. Với bản phát hành ở trên:

```bash
kubectl get secret line3-flows-auth -o jsonpath='{.data.admin-password}' | base64 -d
kubectl port-forward svc/line3-flows 1880:8080
```

Người dùng là `admin`.

Một bản phát hành là một phiên bản chạy, và chart cố định `replicaCount: 1`, giữ một nguồn sự thật duy nhất cho phiên bản đó. Mỗi phiên bản giữ trạng thái luồng và các kết nối đang chạy tới broker và PLC. Hai pod sau cùng một Service sẽ cùng đăng ký và cùng ghi, và InfluxDB sẽ lưu mỗi số đọc hai lần. Để chạy thêm, hãy cài một bản phát hành khác với các luồng riêng. Hai bản phát hành cũng có thể chia sẻ một việc, với cơ chế thuê chỉ cho phép một bản ghi vào thiết bị tại một thời điểm, như trong [dự phòng nóng có cơ chế thuê](/vi/flow/failover/).

Nó cũng nhỏ. `resources.preset` mặc định là `small`, yêu cầu 10m CPU và 64Mi bộ nhớ. Tiến trình của Flow đo được 16.6 MiB thường trú khi nghỉ, nên nó lập lịch được trên nút edge còn dư 64Mi. Yêu cầu mặc định 512Mi của chart node-red sẽ nằm ở Pending ở đó.

Pod chạy với uid 65532 trên hệ thống tệp gốc chỉ đọc, không leo thang đặc quyền, seccomp `RuntimeDefault` và mọi capability của Linux đều bị loại bỏ, kể cả discovery.

Chart có ba chế độ mạng:

| Chế độ | Nó có gì | Số thể hiện mỗi nút |
|---|---|---|
| `cluster` | Một ClusterIP và mọi thứ cụm định tuyến. Là mặc định, và là câu trả lời đúng trừ khi bạn cần lớp 2. | Không giới hạn |
| `host` | Các giao diện, bảng ARP và miền quảng bá của máy chủ. | Một, vì cổng thuộc về nút |
| `macvlan` | MAC và IP riêng trên VLAN đích, nằm ngay trên phân đoạn có các PLC. Cần Multus. | Không giới hạn |

`macvlan` là lý do các chế độ tồn tại, vì một pod chỉ thấy những gì cụm định tuyến cho nó thì không thể quét mạng PLC. Mỗi phiên bản có địa chỉ riêng, nên các phiên bản dùng chung một phân đoạn mà không xung đột cổng. [README của Flow](https://github.com/HotLoop-io/hotloop-flow#deploying-on-kubernetes) trình bày đầy đủ các chế độ và các cấu hình tài nguyên.

:::note[Chart đã được chạy ở đâu]
Chart đã được cài đặt và thử nghiệm trên cụm k3s bốn nút, ở chế độ mạng `cluster` mặc định. Lần chạy bao gồm đăng nhập, một luồng triển khai qua API, luồng đó sống sót sau khi pod khởi động lại, các lần nâng cấp và một lần triển khai từ EmberNET App Store qua Fleet. Các chế độ `host` và `macvlan` được render, qua lint, bị từ chối khi cấu hình sai và đã chạy trên phần cứng thật (2026-11-17).
:::

## Một VLAN cho mỗi tab

Một tab, một luồng con hoặc một nút đơn lẻ có thể gắn các kết nối của nó vào một giao diện mạng. Nhờ vậy một Flow có thể giữ một tab cho mỗi máy trên thiết bị có một cổng duy nhất mang một VLAN cho từng máy, ngay cả khi mọi VLAN có cùng mạng con và cùng địa chỉ thiết bị. Trên một tab, đặt biến môi trường `FLOW_NETWORK_INTERFACE` và mọi nút client trên đó đều kế thừa. Nút `modbus-server` có cùng trường này, nên hai máy chủ có thể lắng nghe cùng địa chỉ và cổng, mỗi VLAN một máy.

Pod phải thấy giao diện VLAN, nên hãy chạy nó với mạng của máy chủ: `network.mode: host` trong chart, hoặc `Network=host` trong một unit Quadlet. Gắn socket vào giao diện không cần capability trên Linux 5.7 trở lên. Trên kernel cũ hơn nó cần `CAP_NET_RAW`, và giá trị chart `bindToInterface.netRaw` (mặc định `false`) chỉ thêm đúng capability đó. Bằng chứng trong phòng thí nghiệm dùng hai network namespace dùng chung `192.168.1.0/24`.

## Từ App Store của EmberNET

Chạy Flow không cần bước nào của EmberNET. Chart mang các nhãn mà EmberNET App Store tìm, nên nếu bạn đã chạy EmberCORE, Flow có trong danh mục của nó và hiện ra thành một ô.

Với tenant trên cụm riêng, EmberCORE triển khai nó qua Fleet, yêu cầu EmberCORE 4.9.37 trở lên. Chart gắn các nhãn tenant của EmberCORE lên mọi thứ nó tạo ra.

Ô được triển khai hiển thị đúng tên và biểu tượng. Pod và Service mang chú thích `embernet.ai/app-icon`, mặc định trỏ tới biểu tượng của chính chart, nên EmberCORE không bao giờ phải đoán biểu tượng từ tên bản phát hành. Đặt `embernet.appIcon` để dùng biểu tượng của bạn và phục vụ nó với `Access-Control-Allow-Origin`, nếu không ô sẽ trống. Nhãn `embernet.ai/app-name` là tên chart. Phiên bản nằm trong `app.kubernetes.io/instance` và tên Service, và không selector nào thay đổi, nên nâng cấp tại chỗ không có vấn đề.

[Ghi chú phát hành](https://hotloop.io/releases/flow/) có mọi phiên bản về tận 0.1.0.

## Từ mã nguồn

Bạn cần Go và Node. Trình chỉnh sửa được xây dựng trước và nhúng vào tệp nhị phân bằng `go:embed`, nên mọi tệp nhị phân do một bản build Go tạo ra đều có sẵn trình chỉnh sửa bên trong.

```bash
git clone https://github.com/HotLoop-io/hotloop-flow.git
cd hotloop-flow
(cd web && npm ci && npm run build)
go build -o hotloop-flow ./cmd/hotloop-flow
```

Thư mục dữ liệu mặc định là `/data`, phù hợp với container. Trên laptop của bạn, hãy trỏ nó sang nơi khác:

```bash
export HOTLOOP_FLOW_DATA_DIR=./data
export HOTLOOP_FLOW_ADMIN_USER=admin
export HOTLOOP_FLOW_ADMIN_PASSWORD_HASH="$(./hotloop-flow hash-password -password 'something-long')"
export HOTLOOP_FLOW_CREDENTIAL_SECRET='<the secret>'
./hotloop-flow
```

## Nếu bạn đến từ Emberwire 0.1.0

2.x là một bước ngắt quãng hoàn toàn so với 0.1.0. Các biến `EMBERWIRE_*` nay là `HOTLOOP_FLOW_*`. Hai loại nút cấu hình cơ sở dữ liệu là `hotloop-flow-influxdb` và `hotloop-flow-postgres`, các mô-đun WASM xuất `hotloop_flow_*`, các chỉ số là `hotloop_flow_*` và tiêu đề triển khai là `HotLoop-Flow-Deployment-Rev`.

Flow không đọc được tệp thông tin xác thực từ 0.1.0. Khi khởi động, nó nêu tên tệp, cho biết Emberwire đã ghi tệp đó và hướng dẫn bạn chuyển nó sang một bên rồi nhập lại thông tin xác thực. Ảnh 0.1.0 vẫn ở `ghcr.io/embernet-ai/emberwire:0.1.0`, và [ghi chú phát hành](https://hotloop.io/releases/flow/) liệt kê mọi thay đổi không tương thích.

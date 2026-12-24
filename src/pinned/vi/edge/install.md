---
title: "Cài đặt HotLoop Edge {{hotloop}}"
description: "Cài HotLoop Edge lên k3s bằng Helm hoặc lên PC công nghiệp bằng Podman Quadlet. Máy chủ OPC UA và phát hành Sparkplug bật từ lần khởi động đầu."
sidebar:
  label: "Cài đặt"
---

HotLoop Edge ra mắt lần đầu trong 4.18.10. Image là `ghcr.io/hotloop-io/hotloop-edge:{{hotloop}}`, build cho amd64, arm64 và arm/v7, còn chart là `hotloop-edge` trong cùng kho Helm với phần còn lại của dòng sản phẩm. Cả hai đều tải về không cần đăng nhập. Không có đường Docker hay Compose, và đó là còn một lệnh `podman run` trần chạy từ shell chết theo phiên thì không phải là cài đặt.

Cụm máy chủ dùng Helm. PC công nghiệp hoặc bo mạch không có cụm dùng Podman Quadlet. Cơ sở dữ liệu chỉ chọn một lần: TimescaleDB (mặc định), PostgreSQL thường, hoặc một tệp SQLite không cần container cơ sở dữ liệu nào.

## Helm

```bash
helm repo add hotloop https://hotloop.io/hotloop
helm repo update
helm install hotloop hotloop/hotloop-edge --version {{hotloop}} \
  --namespace hotloop --create-namespace
```

Đặt tên bản phát hành là `hotloop`, bất kể sản phẩm nào. Tên bản phát hành là tên mà volume cơ sở dữ liệu, các Secret và Service dùng, và giữ nguyên nó là điều cho phép một địa điểm nâng lên sản phẩm lớn hơn sau này.

Lệnh đó triển khai Edge cùng TimescaleDB 2.30.1 trên PostgreSQL 17 bên cạnh, trên volume 20 Gi, giữ 90 ngày lịch sử. Chart tạo mật khẩu cơ sở dữ liệu, token MCP và mật khẩu quản trị trong Secret của bản phát hành, và dùng lại chúng ở mỗi lần nâng cấp. Nó cũng tạo `<release>-secret-key`, khóa mã hóa mọi mật khẩu thiết bị mà HotLoop lưu. Khóa đó là một phần dữ liệu của bạn, và [trang cài đặt Gateway](/vi/gateway/install/#sao-lưu-khóa-trước-khi-bạn-cần-đến-nó) nói vì sao và cách sao lưu. Đó là cùng một khóa.

Để dùng PostgreSQL thường hoặc tệp SQLite, đặt `database.type` thành `postgresql` hoặc `sqlite` khi cài. Tệp SQLite là một bộ ghi trên một đĩa cục bộ, nên chỉ có một bản sao và không bao giờ dùng NFS. Đổi cơ sở dữ liệu sau này là sao lưu rồi khôi phục, vì cơ sở dữ liệu mới bắt đầu trống. [Sao lưu](/vi/iot/backup/) có phần khôi phục.

### Đăng nhập

Người dùng là `admin`. Ghi chú cài đặt in ra lệnh đọc lại mật khẩu:

```bash
kubectl -n hotloop get secret hotloop \
  -o jsonpath='{.data.admin-password}' | base64 -d
kubectl -n hotloop port-forward svc/hotloop 8080:8080
```

Mở `http://localhost:8080`. Thao tác ghi được giao ở trạng thái tắt: mọi tag chỉ đọc cho đến khi ai đó kích hoạt, và `safety.allowWrites` giữ `false` cho đến khi bạn quyết định hộp này được phép điều khiển máy móc. [Cổng ghi](/vi/gateway/write-gate/) có từng bước kiểm tra, theo thứ tự.

### Edge bổ sung gì, và trỏ nó về đâu

Cả hai đều bật từ lần cài đầu tiên, và mỗi cái nghỉ cho đến khi có thứ nó cần, nên không cái nào ngăn việc cài đặt hay khởi động. Đặt một trong hai thành `false` và nó không tạo listener, Service, volume hay Ingress.

**Máy chủ OPC UA** được bật (`opcuaServer.enabled`), ở cổng 4840, bật xác thực và có tài khoản `opcua-reader` được sinh tự động mà quản trị viên xem được trong Cài đặt. Đặt `opcuaServer.endpointHost` thành tên mà client dùng để vào máy, để chứng chỉ khớp. [Máy chủ OPC UA](/vi/edge/opc-ua-server/) có mô hình bảo mật, và một client ghi một tag đã vũ trang qua Safe writes.

**Sức khỏe của hộp và việc gắn kết máy chủ.** Máy chủ OPC UA của chart cũng cung cấp tình trạng của chính hộp này (CPU, bộ nhớ, đĩa, và độ rung thời gian thực khi một tác nhân ghi tệp) cho bảng điều khiển EmberNet, và tạo một tài khoản cho bảng điều khiển chỉ đọc được tag và giá trị, không hơn. Mặc định là bật: chart gắn gốc của máy chủ vào `/host` và `/proc` của nó vào `/host/proc`, cả hai chỉ đọc, và không thêm đặc quyền nào. Một cụm áp dụng hồ sơ Pod Security restricted sẽ từ chối hostPath, và ở đó bạn đặt `opcuaServer.dashboard.boxHealth.enabled: false` để không có thiết bị và không có gắn kết, hoặc `opcuaServer.dashboard.boxHealth.hostMount: false` để giữ thiết bị với số đọc đĩa và CPU được đánh dấu là xấu và nói rõ cần gắn gì. [Máy chủ OPC UA](/vi/edge/opc-ua-server/#tình-trạng-máy-cho-bảng-điều-khiển-embernet) có phần còn lại.

**Phát hành Sparkplug** được bật (`edgePublish.enabled`) và chờ một đích. Đặt `edgePublish.broker` và `edgePublish.group`, hoặc nhờ quản trị viên nhập chúng trong Cài đặt, "Nơi báo động và số đọc được gửi tới" (những gì lưu ở đó được ưu tiên hơn các giá trị, và edge publisher nhận chúng ở lần khởi động lại tiếp theo). Hãy đặt cả `edgePublish.node`, nếu không id của nút là tên release. Hàng đợi chuyển tiếp nằm trên một volume 1 Gi, `edgePublish.queueMaxBytes` mặc định là 64 MiB (khoảng 248.000 số đọc: khoảng hai phút ở 2.000 số đọc mỗi giây, với khoảng 240 byte mỗi số đọc), và vượt mức đó thì các số đọc cũ nhất bị bỏ và được đếm. `0` là không giới hạn, và một sự cố đủ dài sẽ làm đầy volume. Edge publish cần `replicaCount` 1, và chart từ chối render nếu không. [Edge publish và store-and-forward](/vi/edge/edge-publish/) có những gì nó làm khi đường truyền lên bị đứt.

### Cần đặt gì trước khi một nhà máy thật nhìn thấy nó

| Giá trị | Mặc định | Vì sao bạn đổi |
|---|---|---|
| `plant.name`, `plant.siteId` | `HotLoop`, trống | Nhà máy được gọi là gì trên màn hình, trong các trang và với các địa điểm khác. |
| `global.timezone` | `America/New_York` | Lịch và giờ đổi ca chạy theo nó. Phải là tên múi giờ thật. |
| `publicUrl` | trống | Địa chỉ để điện thoại trên Wi-Fi nhà máy tới HotLoop. Thiếu nó, thông báo không có liên kết quay lại. |
| `safety.allowWrites` | `false` | Công tắc tổng. Tắt thì không có gì ghi vào máy, từ bất cứ đâu. |
| `historian.retentionDays` | `90` | Số ngày lịch sử được giữ. |
| `database.postgresql.persistence.size` | `20Gi` | Lịch sử của bạn nằm ở đây. Chọn cỡ theo số tag và thời gian giữ ở trên. |
| `opcuaClient.persistence.enabled` | `false` | Bật trước khi thêm thiết bị OPC UA có bảo mật, để chứng chỉ của máy khách sống sót qua khởi động lại. |
| `secretKey.existingSecret` | trống | Một Secret do bạn quản lý chứa khóa mật khẩu thiết bị. Đặt nếu bạn dựng chart bằng `helm template`. |

## Podman Quadlet

Quadlet biến các container thành dịch vụ systemd thật: chúng khởi động khi bật máy mà không cần ai đăng nhập, khởi động lại khi chết, và ghi nhật ký vào journal. Nó cần **Podman 5.0 trở lên**. Debian Bookworm đi kèm 4.3, bản không có Quadlet, nên bo mạch cần Debian Trixie trở lên. Đặt volume cơ sở dữ liệu trên SSD USB chứ không phải thẻ SD.

Các unit nằm trong thư mục `edge/` của kho HotLoop, dưới `deploy/quadlet/`, và có cùng tên với unit của IoT và Gateway. [Podman Quadlet](/vi/install/quadlet/) giải thích từng tệp.

```bash
sudo cp hotloop.network hotloop.container hotloop-db.container \
  hotloop-db.volume hotloop-data.volume /etc/containers/systemd/

openssl rand -hex 24 | sudo podman secret create hotloop-db-password -
sudo podman run --rm ghcr.io/hotloop-io/hotloop-edge:stable gen-secret-key \
  | sudo podman secret create hotloop-secret-key -
printf '%s' 'a long admin password' \
  | sudo podman run --rm -i ghcr.io/hotloop-io/hotloop-edge:stable hash-password \
  | sudo podman secret create hotloop-admin-password-hash -

sudo systemctl daemon-reload
sudo systemctl start hotloop.service
sudo systemctl status hotloop.service hotloop-db.service
curl -s localhost:8080/api/status
```

Sau đó mở `http://<this box>:8080` và đăng nhập bằng `admin`. Giữ một bản sao khóa ở nơi không phải hộp này, vì mất nó nghĩa là phải gõ lại mọi mật khẩu thiết bị.

Unit chỉ công bố cổng 8080. Máy chủ OPC UA (4840) và broker MQTT nhúng (1883) được bật bên trong container. Để vào một trong hai từ bên ngoài máy, hãy thêm một dòng `PublishPort=` cho nó vào `hotloop.container`. Unit Quadlet giữ 90 ngày lịch sử theo mặc định, giống chart.

Muốn PostgreSQL thường trên Edge? Đó là unit TimescaleDB với `Environment=HOTLOOP_HISTORIAN_TIMESCALE=false` thêm vào `hotloop.container`. Muốn tệp SQLite? Dùng các tệp trong `edge/sqlite/` và không lấy gì từ thư mục bên trên, vì chúng dùng chung tên unit: đó là `hotloop.container` và `hotloop-data.volume`, cùng hai secret, `hotloop-secret-key` và `hotloop-admin-password-hash`.

Unit theo dõi `:stable`, và Podman cập nhật nó khi bộ hẹn giờ bật:

```bash
sudo systemctl enable --now podman-auto-update.timer
```

Image mới sẽ chuyển đổi cơ sở dữ liệu khi lên, và nếu không khởi động được, Podman đặt lại image trước đó. Container cơ sở dữ liệu không theo `:stable`, nên nâng cấp cơ sở dữ liệu luôn là một bước do bạn thực hiện. [Cập nhật an toàn](/vi/install/auto-update/) nói một bản cập nhật làm gì, việc quay lui không hoàn tác được gì, và cách giữ các bản cập nhật lại cho đến khi bạn cho phép. Hãy sao lưu trước khi bật cập nhật.

## Nâng lên sản phẩm lớn hơn

Từ IoT lên Edge lên Gateway vẫn giữ mọi thiết bị, tag, thực thể, tự động hóa, báo động, người dùng và từng giờ lịch sử. Trên Quadlet, đó là chép `hotloop.container` và `hotloop-db.container` của sản phẩm lớn hơn đè lên của bạn, và [dòng sản phẩm](/vi/products/) có dạng Helm. Việc chuyển này đã được chạy trên Quadlet, IoT rồi Edge rồi Gateway trên một volume cơ sở dữ liệu, và dưới dạng `helm upgrade` trên một cụm thật. Hạ xuống sản phẩm nhỏ hơn không phải việc nên làm trên một hộp bạn coi trọng, nên hãy sao lưu trước.

## Đã chạy đến đâu

Các unit Quadlet của Edge đã chạy dưới systemd, không root, gồm cả một lần cập nhật chuyển đổi dữ liệu, không khởi động được và bị quay lui. Một bo mạch thật dưới systemd với quyền root và các image arm 32 bit đã chạy trên phần cứng thật, trên máy vật lý (2026-11-17).

## Giấy phép

HotLoop Edge theo HotLoop Source License Agreement 1.0. Theo HotLoop Source License Agreement 1.0, nó miễn phí để dùng và có mã nguồn sẵn có. Mỗi phiên bản chuyển sang AGPL-3.0 trở lên bốn năm sau khi phát hành. Dùng tại nhà là miễn phí, cũng như việc trường học, tổ chức phi lợi nhuận và cơ quan nhà nước dùng cho hoạt động của chính họ. Xem [trang giấy phép](/vi/license/) và [Dùng HotLoop trong doanh nghiệp](/vi/business/).

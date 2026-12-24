---
title: "Cài HotLoop Gateway {{hotloop}} bằng Helm"
description: "Cài HotLoop Gateway từ Helm chart đã phát hành trên k3s hoặc Kubernetes, đăng nhập và đặt những thứ quan trọng trước khi một nhà máy thật thấy nó."
sidebar:
  label: "Cài đặt"
---

HotLoop Gateway {{hotloop}} được phát hành dưới dạng image container cho amd64 và arm64, khoảng 69 MB trên amd64 và 65 MB trên arm64, cùng một Helm chart. Cả hai đều tải về không cần đăng nhập. Nó giữ nguyên các tên đã dùng đến 4.17.0, image `ghcr.io/hotloop-io/hotloop` và chart `hotloop`, nên ai đang chạy nó không phải đổi gì. Đang chạy một bản phát hành cũ hơn? Đừng cài đè lên. [Nâng cấp](/vi/gateway/upgrading/) có đường đi từ 4.17.0, chỉ là một lệnh `helm upgrade` thông thường, và các đường đi từ 4.16.0 và 4.3.1, đi theo từng chặng.

Có hai cách chạy thật: Helm chart trên mọi Kubernetes, kể cả k3s, và Podman Quadlet trên một hộp không nằm trong cụm, ở bên dưới. Không có đường Docker hay Compose, và đó là còn một lệnh `podman run` trần chạy từ shell chết theo phiên thì không phải là cài đặt.

## Helm

```bash
helm repo add hotloop https://hotloop.io/hotloop
helm repo update
helm install hotloop hotloop/hotloop --version {{hotloop}} \
  --namespace hotloop --create-namespace
```

Lệnh đó triển khai Gateway, cùng TimescaleDB 2.30.1 bên cạnh trên một volume 20 Gi, giữ 90 ngày lịch sử. Cơ sở dữ liệu là một thiết lập, `database.type`: `timescaledb` là mặc định, `postgresql` chạy PostgreSQL 17 thường, và `sqlite` chạy Gateway trên một tệp mà không có pod cơ sở dữ liệu nào, với một replica và bộ nhớ cục bộ, không bao giờ dùng NFS. Chuyển qua lại sau này là một lần sao lưu và khôi phục, vì cơ sở dữ liệu mới bắt đầu rỗng. Một hộp đã có dữ liệu PostgreSQL 16 sẽ lên 17 ở lần nâng cấp kế tiếp mà bạn không phải làm gì, nên hãy [đọc xem việc đó diễn ra thế nào](/vi/gateway/upgrading/#nâng-cấp-từ-41810) trước khi chạm vào một nhà máy đang chạy. Chart tạo mật khẩu cơ sở dữ liệu, token MCP và mật khẩu quản trị trong Secret của bản phát hành, rồi dùng lại ở mỗi lần nâng cấp, nên `helm upgrade` không bao giờ âm thầm đổi mật khẩu hay đăng xuất bạn khỏi chính nhà máy của mình.

## Sao lưu khóa trước khi bạn cần đến nó

Chart cũng tạo một Secret thứ hai, `<release>-secret-key` (`hotloop-secret-key` với lệnh ở trên). Nó giữ khóa mã hóa mọi mật khẩu HotLoop lưu cho một thiết bị: `password` của thiết bị OPC UA, MQTT, HTTP, MTConnect hoặc UniFi, các giá trị header HTTP và MTConnect như khóa API, mật khẩu của từng broker MQTT khác mà tính năng khám phá lắng nghe, và mật khẩu của từng đích historian. Khóa không bao giờ nằm trong cơ sở dữ liệu hay trong bản sao lưu, nên một bản dump mang đi trong laptop chỉ chứa bản mã, không có chìa khóa vào nhà máy.

Chart giữ Secret đó qua các lần nâng cấp, và cả sau `helm uninstall`, vì một cơ sở dữ liệu còn lại trên volume của nó là vô dụng đối với thông tin đăng nhập nếu thiếu khóa. Điều đó cũng có nghĩa là **khóa là một phần dữ liệu của bạn.** Khởi động Gateway mà không có nó thì mọi thiết bị có mật khẩu đã niêm phong vẫn ngừng và thử lại, kèm một lỗi nêu tên khóa nó cần. Một bản sao lưu chỉ khôi phục được ở nơi khóa đó được gắn, và `--restore-from` từ chối nó theo tên ở mọi nơi khác.

Vì vậy hãy sao lưu Secret như bạn sao lưu các bí mật khác của cụm, và để ở nơi khác chứ không để cạnh các bản sao lưu. Một khóa nằm cạnh chính những bản sao lưu mà nó bảo vệ thì chẳng bảo vệ được gì.

**Chỉ render chart chứ không cài? Hãy mang theo khóa của riêng bạn.** Khóa được tạo bởi một `lookup` mà chỉ `helm install` hoặc `helm upgrade` thật mới làm được. Mọi thứ chạy `helm template` rồi áp dụng kết quả sẽ có khóa mới ở mỗi lần render, và lần đồng bộ kế tiếp khóa chặn mọi mật khẩu đã niêm phong. Hãy tạo khóa bằng `hotloop gen-secret-key`, đặt vào một Secret do bạn quản lý dưới khóa `secret.key`, và nêu Secret đó trong `secretKey.existingSecret`. Helm, Fleet và App Store của EmberNet đều cài thật và không cần việc này.

Thông tin đăng nhập viết trong một URL (`mqtt://user:pass@host`) hoặc trong văn bản tự do vẫn ở dạng rõ. Hãy đặt nó vào `password`. [Thông tin đăng nhập của thiết bị](/vi/iot/protocols/#thông-tin-xác-thực-của-thiết-bị) có danh sách đầy đủ những gì được mã hóa.

## Đăng nhập

Người dùng là `admin`. Ghi chú cài đặt in ra lệnh đọc lại mật khẩu:

```bash
kubectl -n hotloop get secret hotloop \
  -o jsonpath='{.data.admin-password}' | base64 -d
kubectl -n hotloop port-forward svc/hotloop 8080:8080
```

Mở `http://localhost:8080`. Tài khoản admin đó chỉ để khởi tạo, không phải công tắc đặt lại. Khi nó đã tồn tại, đổi `auth.admin.password` rồi nâng cấp sẽ không làm gì cả, nên mật khẩu ai đó đặt trong giao diện không bao giờ bị lần triển khai sau ghi đè.

Bây giờ hãy thêm một thiết bị, khám phá các tag của nó và thử ghi vào một tag. Bạn không ghi được. Mọi tag bắt đầu ở chế độ chỉ đọc và được kích hoạt từng cái một, còn `safety.allowWrites` vẫn tắt cho đến khi bạn quyết định pod này được phép điều khiển máy móc. Ngày đầu tiên của bất kỳ ai với HotLoop không nên kết thúc bằng việc một chiếc máy ép làm điều không ai yêu cầu.

## Tình trạng hộp và phần gắn của host

Máy chủ OPC UA của chart cũng phục vụ tình trạng của chính hộp này (CPU, bộ nhớ, đĩa và jitter thời gian thực khi một agent ghi tệp) cho bảng điều khiển EmberNet, và tạo một đăng nhập cho bảng điều khiển chỉ đọc được tag và giá trị, mật khẩu của nó được giữ trong Secret `<release>-opcua-dashboard` qua các lần nâng cấp. Các phần gắn được bật theo mặc định: chart gắn gốc của host vào `/host` và `/proc` của nó vào `/host/proc`, cả hai chỉ đọc, và không thêm đặc quyền. Một cụm áp dụng hồ sơ Pod Security restricted sẽ từ chối hostPath, nên ở đó bạn đặt `opcuaServer.dashboard.boxHealth.enabled: false` để không có thiết bị và không có phần gắn, hoặc `opcuaServer.dashboard.boxHealth.hostMount: false` để giữ thiết bị với đĩa và CPU hiển thị là không hợp lệ và nói rõ cần gắn gì. Drop-in của Quadlet là `deploy/quadlet/opcua-dashboard.conf`.

## Những gì cần đặt trước khi nhà máy thật nhìn thấy

Đặt chúng vào một tệp giá trị và cài bằng `-f`. Đừng dựa vào `--set` cho bất cứ thứ gì bạn sẽ cần lại ở lần nâng cấp sau, vì bạn sẽ không nhớ, và lần nâng cấp cũng không nhớ.

| Giá trị | Mặc định | Vì sao bạn đổi |
|---|---|---|
| `plant.name`, `plant.siteId` | `HotLoop`, trống | Nhà máy được gọi là gì trên màn hình, trong các trang và với các địa điểm khác. |
| `global.timezone` | `America/New_York` | Lịch, báo cáo và đổi ca chạy theo nó. Phải là tên múi giờ thật (`America/Chicago`, không phải `CST`), vì múi giờ không tải được sẽ dừng việc khởi động thay vì âm thầm chạy theo UTC. |
| `publicUrl` | trống | Địa chỉ để điện thoại trên Wi-Fi nhà máy tới HotLoop. Thiếu nó, thông báo không có liên kết quay lại và ntfy không có nút Xác nhận. |
| `safety.allowWrites` | `false` | Công tắc chính. Tắt thì không có gì ghi xuống máy, từ bất cứ đâu. Hãy bật khi việc triển khai đã được xem xét. |
| `safety.allowMcpWrites` | `true` | Cho phép agent ghi qua cùng một cổng, bật từ 4.19.4. Nó đi theo công tắc chính: khi `safety.allowWrites` tắt thì không gì ghi cả, agent cũng vậy. Đặt `false` thì agent vẫn đọc được toàn bộ nhà máy và không bao giờ ghi. Các chart luôn đặt một token MCP, nên `/mcp` không bao giờ mở. |
| `database.postgresql.persistence.size` | `20Gi` | Lịch sử của bạn nằm ở đây. Hãy chọn dung lượng theo số tag và `historian.retentionDays` (90). |
| `logbook.retentionDays` | `90` | Số ngày thay đổi trạng thái thực thể mà [nhật ký](/vi/iot/logbook/) giữ. `0` giữ tất cả cho đến khi volume đầy, và Gateway cảnh báo bạn việc đó khi khởi động. |
| `secretKey.existingSecret` | trống | Một Secret do bạn quản lý chứa khóa mật khẩu thiết bị. Để trống thì chart tự tạo. Hãy đặt nếu bạn render chart bằng `helm template`. |
| `database.type` | `timescaledb` | Ứng dụng chạy trên cơ sở dữ liệu nào: `timescaledb`, `postgresql` hoặc `sqlite`. Là một thiết lập, không phải image khác. |
| `plant.latitude`, `plant.longitude` | trống | Nhà máy ở đâu, theo độ thập phân, để [mặt trời](/vi/iot/sun/) được tính ngay trên hộp. Đặt cả hai hoặc không đặt cái nào. |
| `edgePublish.queueMaxBytes` | `67108864` | Giới hạn của hàng đợi khi mất kết nối lúc bạn phát hành lên trên qua Sparkplug, 64 MiB. Vượt mức đó thì các số đọc cũ nhất bị bỏ và được đếm. `0` là không giới hạn, và một lần mất kết nối đủ dài khi ấy sẽ làm đầy volume. |
| `database.postgresql.enabled` | `true` | Đặt `false` và điền `database.external` để dùng PostgreSQL của riêng bạn. Có phần mở rộng TimescaleDB thì bạn có hypertable, không có thì dùng phân vùng gốc. |
| `opcuaClient.persistence.enabled` | `false` | Hãy bật trước khi thêm một thiết bị OPC UA có bảo mật. Nếu không, chứng chỉ của client không có chỗ để sống sót qua một lần khởi động lại, và thiết bị từ chối kết nối thay vì bắt bạn phê duyệt lại độ tin cậy ở cả hai đầu sau mỗi lần triển khai lại. |
| `ingress` | bật, mọi host | Ingress trả lời mọi host mà lớp ingress của bạn phục vụ. Đặt `ingress.hosts[0].host` để cố định vào một tên, hoặc `ingress.enabled: false` để không dùng. |

Thao tác ghi được giao ở trạng thái tắt, và đó chính là mục đích. Kể cả khi `safety.allowWrites` bật, một tag vẫn chỉ đọc cho đến khi bạn kích hoạt riêng nó, và mọi giá trị đều được kiểm tra với dải của tag, bị từ chối và không bao giờ bị cắt gọt. [Cổng ghi](/vi/gateway/write-gate/) có từng bước kiểm tra, theo thứ tự.

## Podman Quadlet

Dành cho một hộp không nằm trong cụm. Quadlet biến các container thành dịch vụ systemd thật: chúng khởi động cùng máy khi chưa ai đăng nhập, khởi động lại khi chết và ghi log vào journal. Nó cần **Podman 5.0 trở lên**. Debian Bookworm đi kèm 4.3, bản này hoàn toàn không có Quadlet, nên bo mạch cần Debian Trixie trở lên. Hãy đặt volume cơ sở dữ liệu trên SSD USB chứ không phải thẻ SD.

Các unit nằm trong thư mục `gateway/` của kho HotLoop, dưới `deploy/quadlet/`. [Podman Quadlet](/vi/install/quadlet/) giải thích từng tệp.

```bash
sudo cp hotloop.network hotloop.container hotloop-db.container \
  hotloop-db.volume hotloop-data.volume /etc/containers/systemd/

openssl rand -hex 24 | sudo podman secret create hotloop-db-password -
sudo podman run --rm ghcr.io/hotloop-io/hotloop:stable gen-secret-key \
  | sudo podman secret create hotloop-secret-key -
printf '%s' 'a long admin password' \
  | sudo podman run --rm -i ghcr.io/hotloop-io/hotloop:stable hash-password \
  | sudo podman secret create hotloop-admin-password-hash -

sudo systemctl daemon-reload
sudo systemctl start hotloop.service
sudo systemctl status hotloop.service hotloop-db.service
curl -s localhost:8080/api/status
```

Sau đó mở `http://<this box>:8080` và đăng nhập bằng `admin`. Ba bí mật là mật khẩu cơ sở dữ liệu, khóa mật khẩu thiết bị (hãy sao lưu ở nơi không phải hộp này, vì cùng lý do như trên) và mã băm bcrypt của mật khẩu admin, không bao giờ là chính mật khẩu. Unit giữ 90 ngày lịch sử và theo `:stable`.

PostgreSQL thường thay cho TimescaleDB là cùng unit đó với `Environment=HOTLOOP_HISTORIAN_TIMESCALE=false` thêm vào `hotloop.container`. Tệp SQLite là các tệp trong `gateway/sqlite/` và không có gì từ thư mục bên trên, vì chúng dùng chung tên unit: `hotloop.container` và `hotloop-data.volume`, cùng hai bí mật, `hotloop-secret-key` và `hotloop-admin-password-hash`.

Bật timer của Podman một lần cho mỗi hộp và Gateway tự cập nhật:

```bash
sudo systemctl enable --now podman-auto-update.timer
```

Container cơ sở dữ liệu không theo `:stable`, và đó là, nên nâng cấp cơ sở dữ liệu luôn là một bước do bạn thực hiện, còn một bản cập nhật không khởi động được sẽ bị hoàn lại. [Cập nhật an toàn](/vi/install/auto-update/) nói bản cập nhật làm gì, việc hoàn lại không thể xóa điều gì và cách giữ các bản cập nhật cho đến khi bạn nói. Đây là các unit đã thực sự được chạy: không cần root dưới systemd, kể cả một bản cập nhật có di chuyển dữ liệu, sau đó không khởi động được và bị hoàn lại. Từ đó nó cũng đã chạy trên phần cứng thật (2026-11-17).

## Sau đó

Thêm một thiết bị, khám phá các tag của nó và xem chúng đổ về. [Giao thức](/vi/iot/protocols/) nói mỗi driver đã được kiểm chứng đến đâu, kể cả hai driver chạy trên phần cứng thật vào 2026-11-17, S7comm và EtherNet/IP. Nếu bạn chạy nó dưới EmberCORE, EmberCORE tự tìm thấy và proxy ở địa chỉ trong cụm, không cần ingress.

## Giấy phép

HotLoop Gateway theo HotLoop Source License Agreement 1.0. Theo HotLoop Source License Agreement 1.0, nó miễn phí để dùng và có mã nguồn sẵn có. Mỗi phiên bản chuyển sang AGPL-3.0 trở lên bốn năm sau khi phát hành. Dùng tại nhà là miễn phí, cũng như việc trường học, tổ chức phi lợi nhuận và cơ quan nhà nước dùng cho hoạt động của chính họ. Xem [trang giấy phép](/vi/license/) và [Dùng HotLoop trong doanh nghiệp](/vi/business/).

---
title: "Cài HotLoop Gateway {{hotloop}} bằng Helm"
description: "Cài HotLoop Gateway từ Helm chart trên k3s hoặc bất kỳ Kubernetes nào, đăng nhập và đặt vài giá trị quan trọng trước khi một nhà máy thật phụ thuộc vào nó."
sidebar:
  label: "Cài đặt"
---

Bạn có thể cho historian của Gateway chạy trên cụm của mình ngay hôm nay. HotLoop Gateway {{hotloop}} được phát hành dưới dạng container image cho amd64 và arm64, khoảng 70 MB trên amd64 và 65 MB trên arm64, và dưới dạng Helm chart. Cả hai đều tải về không cần đăng nhập. Nó giữ các tên đã dùng đến 4.17.0, image `ghcr.io/hotloop-io/hotloop` và chart `hotloop`, nên ai đang chạy nó không phải đổi gì. Đang chạy bản cũ hơn? Hãy làm theo [Nâng cấp](/vi/gateway/upgrading/) thay vì cài đè lên. Từ 4.17.0 đó chỉ là một lệnh `helm upgrade` thông thường, còn từ 4.16.0 và 4.3.1 thì đi theo từng bước.

Hai cách cài đặt giúp Gateway tiếp tục chạy sau khi shell đã khởi động nó đóng lại: Helm chart trên bất kỳ Kubernetes nào, gồm cả k3s, và Podman Quadlet trên thiết bị không nằm trong cụm, ở bên dưới. Lệnh `podman run` đơn giản là cách nhanh để dùng thử, còn hai cách này mới là cài đặt.

## Cài trên cụm bằng Helm

```bash
helm repo add hotloop https://hotloop.io/hotloop
helm repo update
helm install hotloop hotloop/hotloop --version {{hotloop}} \
  --namespace hotloop --create-namespace
```

Lệnh đó triển khai Gateway, cùng TimescaleDB 2.30.1 bên cạnh trên volume 20 Gi, giữ 90 ngày lịch sử. Cơ sở dữ liệu là một thiết lập, `database.type`: `timescaledb` là mặc định, `postgresql` chạy PostgreSQL 17 thường, và `sqlite` chạy Gateway trên một tệp, hoàn toàn không có pod cơ sở dữ liệu, với một bản sao và lưu trữ cục bộ, không bao giờ dùng NFS. Chuyển giữa chúng về sau là một lần sao lưu và khôi phục, vì cơ sở dữ liệu mới bắt đầu trống. Thiết bị đang giữ dữ liệu PostgreSQL 16 sẽ lên 17 ở lần nâng cấp kế tiếp mà bạn không phải chạy gì, nên hãy [đọc cách việc này diễn ra](/vi/gateway/upgrading/#nâng-cấp-từ-41810) trước khi đụng vào một nhà máy đang chạy. Chart tạo mật khẩu cơ sở dữ liệu, token MCP và mật khẩu quản trị trong Secret của release, và dùng lại ở mỗi lần nâng cấp, nên `helm upgrade` giữ mọi mật khẩu và giữ bạn đăng nhập vào chính nhà máy của mình.

## Sao lưu khóa trước khi bạn cần đến nó

Chart cũng tạo một Secret thứ hai, `<release>-secret-key` (`hotloop-secret-key` với lệnh ở trên). Nó giữ khóa mã hóa mọi mật khẩu HotLoop lưu cho một thiết bị: `password` của OPC UA, MQTT, HTTP, MTConnect hoặc UniFi, giá trị header HTTP và MTConnect như khóa API, mật khẩu của từng broker MQTT khác mà việc phát hiện lắng nghe, và mật khẩu của từng đích historian. Khóa nằm ngoài cơ sở dữ liệu và ngoài mọi bản sao lưu, nên một bản dump bị mang ra ngoài trên laptop chỉ chứa bản mã, không phải chìa khóa của nhà máy.

Chart giữ Secret đó qua các lần nâng cấp, và cả sau `helm uninstall`, vì một cơ sở dữ liệu còn nằm trên volume sẽ vô dụng với thông tin xác thực của nó nếu thiếu khóa. Điều đó cũng có nghĩa là **khóa là một phần dữ liệu của bạn.** Khởi động Gateway mà không có nó, mọi thiết bị có mật khẩu được niêm phong đều nằm dừng, thử lại, kèm lỗi nêu tên khóa cần dùng. Một bản sao lưu được khôi phục ở nơi khóa đó được gắn, và `--restore-from` từ chối nó theo tên ở bất kỳ nơi nào khác.

Vì vậy hãy sao lưu Secret như bạn sao lưu các bí mật khác của cụm, và để nó xa các bản sao lưu của bạn. Một khóa nằm cạnh các bản sao lưu mà nó bảo vệ thì không bảo vệ được gì.

**Chỉ render chart chứ không cài? Hãy mang theo khóa của riêng bạn.** Khóa được tạo bởi một `lookup` mà chỉ `helm install` hoặc `helm upgrade` thật mới làm được. Mọi thứ chạy `helm template` rồi áp dụng kết quả sẽ có khóa mới ở mỗi lần render, và lần đồng bộ kế tiếp khóa chặn mọi mật khẩu đã niêm phong. Hãy tạo khóa bằng `hotloop gen-secret-key`, đặt vào một Secret do bạn quản lý dưới khóa `secret.key`, và nêu Secret đó trong `secretKey.existingSecret`. Helm, Fleet và App Store của EmberNET đều cài thật và không cần việc này.

Để một thông tin xác thực được mã hóa, hãy đặt nó vào `password`, vì thông tin viết trong URL (`mqtt://user:pass@host`) hoặc trong văn bản tự do vẫn ở dạng rõ. [Thông tin xác thực thiết bị](/vi/iot/protocols/#thông-tin-xác-thực-của-thiết-bị) có danh sách đầy đủ những gì được mã hóa.

## Đăng nhập và mở màn hình đầu tiên

Người dùng là `admin`. Ghi chú cài đặt in ra lệnh đọc lại mật khẩu:

```bash
kubectl -n hotloop get secret hotloop \
  -o jsonpath='{.data.admin-password}' | base64 -d
kubectl -n hotloop port-forward svc/hotloop 8080:8080
```

Mở `http://localhost:8080`. Tài khoản quản trị là tài khoản khởi tạo, không phải công tắc đặt lại. Khi nó đã tồn tại, đổi `auth.admin.password` rồi nâng cấp không thay đổi gì, nên mật khẩu ai đó đặt trong giao diện vẫn còn sau lần triển khai tiếp theo.

Bây giờ hãy thêm một thiết bị, phát hiện các tag của nó và thử ghi vào một tag. Mọi tag bắt đầu ở chế độ chỉ đọc và được kích hoạt từng cái một, còn `safety.allowWrites` vẫn tắt cho đến khi bạn quyết định pod này được phép điều khiển máy móc. Ngày đầu tiên của bạn với HotLoop kết thúc với mỗi máy chỉ làm đúng điều bạn yêu cầu.

## Tình trạng hộp và phần gắn của host

Máy chủ OPC UA của chart cũng phục vụ tình trạng của chính hộp này (CPU, bộ nhớ, đĩa và jitter thời gian thực khi một agent ghi tệp) cho bảng điều khiển EmberNET, và tạo một đăng nhập cho bảng điều khiển chỉ đọc được tag và giá trị, mật khẩu của nó được giữ trong Secret `<release>-opcua-dashboard` qua các lần nâng cấp. Các phần gắn được bật theo mặc định: chart gắn gốc của host vào `/host` và `/proc` của nó vào `/host/proc`, cả hai chỉ đọc, và không thêm đặc quyền. Một cụm áp dụng hồ sơ Pod Security restricted sẽ từ chối hostPath, nên ở đó bạn đặt `opcuaServer.dashboard.boxHealth.enabled: false` để không có thiết bị và không có phần gắn, hoặc `opcuaServer.dashboard.boxHealth.hostMount: false` để giữ thiết bị với đĩa và CPU hiển thị là không hợp lệ và nói rõ cần gắn gì. Drop-in của Quadlet là `deploy/quadlet/opcua-dashboard.conf`.

## Đặt các giá trị này trước khi một nhà máy thật phụ thuộc vào Gateway

Hãy đặt chúng trong một tệp giá trị và cài bằng `-f`. Mọi thứ bạn truyền bằng `--set` sẽ mất ở lần nâng cấp kế tiếp, nên thiết lập nào bạn cần lại thì thuộc về tệp giá trị.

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

Mọi tag bắt đầu ở chế độ chỉ đọc, và điều đó bảo vệ máy móc của bạn. Ngay cả khi `safety.allowWrites` bật, một tag vẫn chỉ đọc cho đến khi bạn kích hoạt riêng nó, và mọi giá trị được kiểm tra theo khoảng của tag rồi bị từ chối, không bao giờ bị cắt cho vừa. [Cổng ghi](/vi/gateway/write-gate/) có mọi bước kiểm tra, theo thứ tự.

## Cài trên thiết bị bằng Podman Quadlet

Dùng Quadlet cho thiết bị không nằm trong cụm. Nó biến các container thành dịch vụ systemd thực thụ, tự chạy khi khởi động mà không cần ai đăng nhập, tự chạy lại khi chết và ghi log vào journal. Cần **Podman 5.0 trở lên**. Debian Bookworm đi kèm Podman 4.3 vốn không có Quadlet, vì vậy thiết bị giá rẻ nên dùng Trixie trở lên. Đặt volume cơ sở dữ liệu trên SSD USB thay vì thẻ SD.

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

Sau đó mở `http://<this box>:8080` và đăng nhập bằng `admin`. Ba bí mật là mật khẩu cơ sở dữ liệu, khóa mật khẩu thiết bị (hãy sao lưu ở nơi khác ngoài thiết bị này, vì cùng lý do như trên) và mã băm bcrypt của mật khẩu quản trị, thay cho chính mật khẩu. Unit giữ 90 ngày lịch sử và theo `:stable`.

Với PostgreSQL thường thay cho TimescaleDB, thêm `Environment=HOTLOOP_HISTORIAN_TIMESCALE=false` vào `hotloop.container`. Với tệp SQLite, dùng các tệp trong `gateway/sqlite/` và không dùng gì từ thư mục phía trên, vì chúng trùng tên unit: `hotloop.container` và `hotloop-data.volume`, cùng hai secret, `hotloop-secret-key` và `hotloop-admin-password-hash`.

Bật timer của Podman một lần cho mỗi hộp và Gateway tự cập nhật:

```bash
sudo systemctl enable --now podman-auto-update.timer
```

Container cơ sở dữ liệu không theo `:stable`, nên bạn tự chọn thời điểm nâng cấp cơ sở dữ liệu, và một bản cập nhật không khởi động được sẽ bị quay lại. [Cập nhật an toàn](/vi/install/auto-update/) giải thích một lần cập nhật làm gì, việc quay lại không hoàn tác được gì và cách giữ cập nhật cho đến khi bạn cho phép. Đây là những unit đã được chạy thật: rootless dưới systemd, gồm cả một lần cập nhật chuyển đổi, không khởi động được và bị quay lại. Sau đó nó đã được chạy trên bare metal (2026-11-17).

## Thêm thiết bị đầu tiên và xem các tag xuất hiện

Thêm một thiết bị, khám phá các tag của nó và xem chúng đổ về. [Giao thức](/vi/iot/protocols/) nói mỗi driver đã được kiểm chứng đến đâu, kể cả hai driver chạy trên phần cứng thật vào 2026-11-17, S7comm và EtherNet/IP. Nếu bạn chạy nó dưới EmberCORE, EmberCORE tự tìm thấy và proxy ở địa chỉ trong cụm, không cần ingress.

## Dùng Gateway miễn phí theo HotLoop Source License

HotLoop Gateway theo HotLoop Source License Agreement 1.0. Theo HotLoop Source License Agreement 1.0, nó miễn phí để dùng và có mã nguồn sẵn có. Mỗi phiên bản chuyển sang AGPL-3.0 trở lên bốn năm sau khi phát hành. Dùng tại nhà là miễn phí, cũng như việc trường học, tổ chức phi lợi nhuận và cơ quan nhà nước dùng cho hoạt động của chính họ. Xem [trang giấy phép](/vi/license/) và [Dùng HotLoop trong doanh nghiệp](/vi/business/).

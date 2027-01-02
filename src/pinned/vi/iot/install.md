---
title: "Cài đặt HotLoop IoT {{hotloop}}"
description: "Cài HotLoop IoT trên k3s bằng Helm, hoặc chạy trên PC nhỏ bằng Podman Quadlet. Dùng PostgreSQL hoặc một tệp SQLite, không cần khóa giấy phép."
sidebar:
  label: "Cài đặt"
---

Bạn muốn HotLoop IoT chạy trên một hộp ngay hôm nay, không cần đăng nhập và không cần khóa giấy phép. Nó lần đầu phát hành ở 4.18.10. Image là `ghcr.io/hotloop-io/hotloop-iot:{{hotloop}}`, dựng cho amd64, arm64 và arm/v7. Chart là `hotloop-iot` trong cùng kho Helm với các sản phẩm còn lại. Cả hai đều tải về không cần đăng nhập. Helm và Podman Quadlet là hai đường vào, và một lệnh `podman run` trần từ shell chết cùng phiên không phải là cài đặt.

Cluster dùng Helm, còn hộp giá rẻ, một chiếc NUC hay một PC công nghiệp nhỏ không có cluster dùng Podman Quadlet. Dù cách nào, bạn chọn cơ sở dữ liệu một lần: PostgreSQL 17 (mặc định), hoặc một tệp SQLite không cần container cơ sở dữ liệu nào.

## Cài trên cluster bằng Helm

```bash
helm repo add hotloop https://hotloop.io/hotloop
helm repo update
helm install hotloop hotloop/hotloop-iot --version {{hotloop}} \
  --namespace hotloop --create-namespace
```

Đặt tên bản phát hành là `hotloop`, bất kể sản phẩm nào. Tên bản phát hành là tên mà volume cơ sở dữ liệu, các Secret và Service dùng, và giữ nguyên nó là điều cho phép một địa điểm nâng lên sản phẩm lớn hơn sau này.

Lệnh đó triển khai IoT cùng PostgreSQL 17.11 bên cạnh, trên volume 10 Gi, giữ 30 ngày lịch sử. Chart tạo mật khẩu cơ sở dữ liệu, token MCP và mật khẩu quản trị trong Secret của bản phát hành, và dùng lại chúng ở mỗi lần nâng cấp, nên `helm upgrade` không bao giờ đổi mật khẩu sau lưng bạn.

Để dùng tệp SQLite và không có pod cơ sở dữ liệu, hãy yêu cầu khi cài:

```bash
helm install hotloop hotloop/hotloop-iot --version {{hotloop}} \
  --namespace hotloop --create-namespace \
  --set database.type=sqlite
```

SQLite là một bộ ghi trên một đĩa cục bộ, nên chỉ có một bản sao, và volume đặt trên bộ nhớ cục bộ, không bao giờ dùng NFS. Một địa điểm có nhiều năm lịch sử mỗi giây cần PostgreSQL. Chart IoT chỉ nhận `postgresql` hoặc `sqlite`: yêu cầu `timescaledb` sẽ làm cài đặt thất bại. Chuyển giữa hai loại sau này là sao lưu rồi khôi phục, không phải đổi giá trị, vì cơ sở dữ liệu mới bắt đầu trống. [Sao lưu](/vi/iot/backup/) có phần khôi phục.

### Sao lưu khóa

Chart cũng tạo `<release>-secret-key` (`hotloop-secret-key` với các lệnh ở trên). Nó giữ khóa mã hóa mọi mật khẩu HotLoop lưu cho một thiết bị. Khóa không bao giờ nằm trong cơ sở dữ liệu hay trong bản sao lưu, nên nó là một phần dữ liệu của bạn: bản sao lưu chỉ khôi phục thông tin xác thực ở nơi khóa đó được gắn. Chart giữ lại Secret sau `helm uninstall`. Hãy cất nó ở nơi khác, không phải cạnh các bản sao lưu của bạn, vì một chiếc khóa nằm cạnh những bản sao lưu nó bảo vệ thì chẳng bảo vệ gì. [Cài đặt Gateway](/vi/gateway/install/#sao-lưu-khóa-trước-khi-bạn-cần-đến-nó) có toàn bộ câu chuyện, và đó là cùng một khóa.

### Đăng nhập với tư cách admin và mở UI

Người dùng là `admin`. Ghi chú cài đặt in ra lệnh đọc lại mật khẩu:

```bash
kubectl -n hotloop get secret hotloop \
  -o jsonpath='{.data.admin-password}' | base64 -d
kubectl -n hotloop port-forward svc/hotloop 8080:8080
```

Mở `http://localhost:8080`. Tài khoản quản trị đó là để khởi tạo, không phải công tắc đặt lại: khi nó đã có, đổi `auth.admin.password` rồi nâng cấp không có tác dụng gì, nên mật khẩu ai đó đặt trong giao diện không bao giờ bị lần triển khai sau ghi đè.

Bây giờ hãy thêm một thiết bị và khám phá các tag của nó. Lệnh ghi được giao ở trạng thái tắt: mọi tag đều chỉ đọc cho đến khi ai đó kích hoạt, và `safety.allowWrites` giữ `false` cho đến khi bạn quyết định triển khai này được phép di chuyển máy móc. [Cổng ghi](/vi/gateway/write-gate/) có mọi kiểm tra, theo thứ tự.

### Cần đặt gì trước khi một nhà máy thật nhìn thấy nó

Đặt chúng vào một tệp giá trị và cài với `-f`.

| Giá trị | Mặc định | Vì sao bạn đổi |
|---|---|---|
| `plant.name`, `plant.siteId` | `HotLoop`, trống | Nhà máy được gọi là gì trên màn hình, trong các trang và với các địa điểm khác. |
| `plant.latitude`, `plant.longitude` | trống | Nhà máy ở đâu, tính bằng độ thập phân. [Mặt trời](/vi/iot/sun/) được tính từ đó ngay trên hộp. Có cả hai hoặc không có cái nào. |
| `global.timezone` | `America/New_York` | Lịch và giờ đổi ca chạy theo nó. Phải là tên múi giờ thật, vì một tên không nạp được sẽ chặn khởi động. |
| `publicUrl` | trống | Địa chỉ để điện thoại trên Wi-Fi nhà máy tới HotLoop. Thiếu nó, thông báo không có liên kết quay lại và ntfy không có nút Xác nhận. |
| `safety.allowWrites` | `false` | Công tắc tổng. Tắt thì không có gì ghi vào máy, từ bất cứ đâu. |
| `safety.allowMcpWrites` | `true` | Cho phép tác nhân ghi qua cùng cổng, bật từ 4.19.4. Nó theo công tắc tổng: khi `safety.allowWrites` tắt, không có gì ghi, kể cả tác nhân. Đặt `false` và tác nhân vẫn đọc được cả nhà máy nhưng không bao giờ ghi. |
| `historian.retentionDays` | `30` | Số ngày lịch sử được giữ. Gateway và Edge giữ 90, vì đĩa của bo mạch nhỏ. |
| `logbook.retentionDays` | `90` | Số ngày thay đổi trạng thái thực thể mà [nhật ký](/vi/iot/logbook/) giữ. |
| `database.postgresql.persistence.size` | `10Gi` | Lịch sử của bạn nằm ở đây. Chọn cỡ theo số tag và thời gian giữ ở trên. |
| `secretKey.existingSecret` | trống | Một Secret do bạn quản lý chứa khóa mật khẩu thiết bị. Đặt nếu bạn dựng chart bằng `helm template`, vốn không tạo được khóa ổn định. |
| `opcuaClient.persistence.enabled` | `false` | Bật trước khi thêm thiết bị OPC UA có bảo mật, để chứng chỉ của máy khách sống sót qua khởi động lại. |
| `ingress` | bật, mọi host | Ingress trả lời mọi host mà lớp ingress của bạn phục vụ. Đặt `ingress.hosts[0].host` để cố định vào một tên, hoặc `ingress.enabled: false` để không dùng. |

## Cài trên hộp bằng Podman Quadlet

Dành cho hộp không nằm trong cụm. Quadlet biến các container thành dịch vụ systemd thật: chúng khởi động khi bật máy mà không cần ai đăng nhập, khởi động lại khi chết, và ghi nhật ký vào journal. Nó cần **Podman 5.0 trở lên**. Debian Bookworm đi kèm 4.3, bản không có Quadlet, nên bo mạch cần Debian Trixie trở lên. Đặt volume cơ sở dữ liệu trên SSD USB chứ không phải thẻ SD, vì lịch sử ghi cả ngày và thẻ SD chết đúng vì điều đó.

Các unit nằm trong thư mục `iot/` của kho HotLoop, dưới `deploy/quadlet/`. [Podman Quadlet](/vi/install/quadlet/) giải thích từng tệp là gì. Bản ngắn cho PostgreSQL:

```bash
sudo cp hotloop.network hotloop.container hotloop-db.container \
  hotloop-db.volume hotloop-data.volume /etc/containers/systemd/

openssl rand -hex 24 | sudo podman secret create hotloop-db-password -
sudo podman run --rm ghcr.io/hotloop-io/hotloop-iot:stable gen-secret-key \
  | sudo podman secret create hotloop-secret-key -
printf '%s' 'a long admin password' \
  | sudo podman run --rm -i ghcr.io/hotloop-io/hotloop-iot:stable hash-password \
  | sudo podman secret create hotloop-admin-password-hash -

sudo systemctl daemon-reload
sudo systemctl start hotloop.service
sudo systemctl status hotloop.service hotloop-db.service
curl -s localhost:8080/api/status
```

Sau đó mở `http://<this box>:8080` và đăng nhập bằng `admin`. Ba secret là mật khẩu cơ sở dữ liệu, khóa mã hóa mật khẩu thiết bị (mất nó là phải gõ lại từng mật khẩu, nên hãy giữ một bản sao ở nơi không phải hộp này), và băm bcrypt của mật khẩu quản trị, không bao giờ là chính mật khẩu.

Nếu dùng tệp SQLite, hãy dùng các tệp trong `iot/sqlite/` và không lấy gì từ thư mục bên trên. Chúng có cùng tên unit, nên là bộ này hoặc bộ kia, không bao giờ cả hai. Đó là hai tệp, `hotloop.container` và `hotloop-data.volume`, cùng hai secret, `hotloop-secret-key` và `hotloop-admin-password-hash`. Cơ sở dữ liệu là `/data/hotloop.db` trên volume `hotloop-data`.

Unit theo dõi `:stable`, và Podman cập nhật nó khi bộ hẹn giờ bật:

```bash
sudo systemctl enable --now podman-auto-update.timer
```

Image mới di chuyển cơ sở dữ liệu trong lúc khởi động. Nếu nó không khởi động được, Podman đặt lại cái trước. Container cơ sở dữ liệu không theo `:stable`, nên nâng cấp cơ sở dữ liệu luôn là một bước bạn tự làm. [Cập nhật an toàn](/vi/install/auto-update/) cho biết một lần cập nhật làm gì, việc quay lui không hoàn tác được gì, và cách giữ cập nhật cho đến khi bạn nói. Hãy sao lưu trước khi bật cập nhật.

## Nâng lên sản phẩm lớn hơn và giữ từng giờ lịch sử

IoT lên Edge lên Gateway giữ mọi thiết bị, tag, thực thể, tự động hóa, báo động, người dùng và từng giờ lịch sử, và [danh mục sản phẩm](/vi/products/) có cách làm. Việc chuyển đã được chạy trên Quadlet và như một `helm upgrade` trên cluster thật. Đi ngược xuống sản phẩm nhỏ hơn là việc dành cho hộp dự phòng, nên hãy sao lưu trước.

## Bằng chứng: nó đã chạy dưới systemd và trên hộp giá rẻ thật

Các unit Quadlet SQLite và PostgreSQL của IoT đã chạy dưới systemd, rootless, từ các tệp đã commit. Một hộp giá rẻ thật đã chạy chúng dưới systemd với quyền root. Các image arm 32 bit đã chạy trên phần cứng thật, trên bare metal (2026-11-17).

## Giấy phép

HotLoop IoT theo HotLoop Source License Agreement 1.0. Theo HotLoop Source License Agreement 1.0, nó miễn phí để dùng và có mã nguồn sẵn có. Mỗi phiên bản chuyển sang AGPL-3.0 trở lên bốn năm sau khi phát hành. Dùng tại nhà là miễn phí, cũng như việc trường học, tổ chức phi lợi nhuận và cơ quan nhà nước dùng cho hoạt động của chính họ. Xem [trang giấy phép](/vi/license/) và [Dùng HotLoop trong doanh nghiệp](/vi/business/).

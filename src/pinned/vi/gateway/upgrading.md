---
title: "Nâng cấp HotLoop Gateway lên {{hotloop}}"
description: "Nâng cấp HotLoop Gateway từ bất kỳ bản phát hành nào. Tám lộ trình: một lần helm upgrade đơn giản, migration thêm vào và chuyển sang PostgreSQL 17."
sidebar:
  label: "Nâng cấp"
---

Có tám đường lên {{hotloop}} và chúng chẳng giống nhau chút nào. Từ 4.25.7 đó là một lệnh `helm upgrade` đơn giản. Nó thêm bốn migration và một volume ghi hình. Volume không làm gì cho đến khi một camera được đặt để ghi hình. Từ 4.24.7 đó là một lệnh `helm upgrade` đơn giản, thêm hai migration và bật đăng nhập X.509 cho máy chủ OPC UA. Từ 4.22.1 đó là một lệnh `helm upgrade` đơn giản, thêm năm bảng và cột, đồng thời gắn máy chủ ở chế độ chỉ đọc để theo dõi tình trạng thiết bị, nên hãy kiểm tra hồ sơ Pod Security của bạn. Từ 4.18.11 cũng là một `helm upgrade` đơn giản, nhưng có hai điều thay đổi cách một nhà máy đang chạy hoạt động, nên hãy đọc chúng trước. Từ 4.18.10 động cơ cơ sở dữ liệu thay đổi ngay bên dưới bạn, và bạn cần biết điều đó trước khi nó xảy ra. Từ 4.17.0 là một `helm upgrade` đơn giản, có vài giá trị mặc định đã đổi. Từ 4.16.0 bạn đi qua 4.17.0 trước, và sau đó một Secret mới là một phần dữ liệu của nhà máy cũng như cơ sở dữ liệu. Từ 4.3.1 đó là một chart đã đổi tên mà `helm upgrade` đơn giản không thể chạm tới, và trên đường đi bạn qua 4.16.0 và 4.17.0. Ghi chú phát hành chỉ nói về từng bước một, và không ghi chú nào nói về việc nhảy qua một bản phát hành, nên trang này không hứa rằng cách đó chạy được. Hãy tìm đường của bạn và đọc hết trước khi chạm vào một nhà máy đang chạy.

:::caution[Nếu bạn đang ở 4.20.2 trở về trước: một client OPC UA dùng Basic256 sẽ không kết nối được nữa]
4.21.0 đã tắt `Basic128Rsa15` và `Basic256` theo mặc định, cả khi nâng cấp lẫn khi cài mới. Máy chủ không còn liệt kê chúng và từ chối client yêu cầu một trong hai theo tên. Hãy kiểm tra xem có client OPC UA nào của bạn (kết nối của Ignition cho thấy điều này) không nói được gì mới hơn `Basic256`, rồi chuyển client đó sang `Basic256Sha256`. Nếu không chuyển được, `HOTLOOP_OPCUA_SERVER_ALLOW_DEPRECATED_POLICIES=true` (trong chart là `opcuaServer.allowDeprecatedPolicies: true`) sẽ bật lại hai chính sách đó, và máy chủ báo điều này khi khởi động. 4.21.0 còn thêm migration 0027, một bảng mới, nên ngoài ra việc nâng cấp là một `helm upgrade` đơn giản. Bước kiểm tra phát hành đã chạy 4.20.2 trên lược đồ đã migrate và nó chạy được, nên bảng này không phải lý do khiến rollback không an toàn.
:::

:::note[Chart cũ được tải bằng URL]
Chỉ mục của kho chart giữ các chart của Gateway đến 4.18.10, nên `hotloop/hotloop --version 4.18.10` được phân giải. IoT và Edge bắt đầu từ 4.18.10.
:::

## Nâng cấp từ 4.25.7

Một `helm upgrade` đơn giản, và không có gì đã nằm trên thiết bị bị đổi. Bốn migration chạy ở lần khởi động đầu tiên, và mỗi cái chỉ thêm vào. Đó là `0033_protocol_definitions` và `0034_energy_role`. Còn có `0035_camera_recording` và `0036_net_finds_adapters`. Không có Secret mới và không có giá trị mặc định nào bị đổi.

- **Các chart thêm một volume ghi hình.** `recordings.persistence` mặc định là 50Gi. Nó không làm gì cho đến khi một camera được đặt để ghi hình.

## Nâng cấp từ 4.24.7

Một lệnh `helm upgrade` đơn giản, và không có gì đã nằm trên thiết bị bị thay đổi. Hai migration chạy ở lần khởi động đầu tiên và mỗi cái chỉ thêm vào: `0031_unifi_known_home` và `0032_security_levels`. Quay lại 4.24.7 chạy được trên lược đồ mới, và đã được kiểm thử đúng như vậy.

- **Đăng nhập X.509 trên máy chủ OPC UA được bật.** `opcuaServer.allowX509` là `true` trong các chart, và một chứng chỉ chỉ đăng nhập với tư cách người dùng mà quản trị viên đã gắn nó vào.
- **Service của broker công bố 1883 và 8883 theo tên.** Pod lắng nghe ở cổng nào thì mọi client trong cụm vẫn gọi `<release>-broker:1883`, nên một pod trên mạng của nút bên cạnh broker riêng của nút vẫn chạy mà bạn không cần đổi gì.

## Nâng cấp từ 4.22.1

Một lệnh `helm upgrade` đơn giản, và không có gì đã nằm trên thiết bị bị thay đổi. Năm migration chạy ở lần khởi động đầu tiên và mỗi cái chỉ thêm vào: `0028_unifi_port_cycles`, `0029_energy`, `0030_energy_demand`, `0031_unifi_known_home` và `0032_security_levels`. Hai giá trị mặc định trong [Nâng cấp từ 4.24.7](#nâng-cấp-từ-4247) cũng áp dụng ở đây. Bản sao lưu làm trên 4.22.1 khôi phục được ở đây, còn bản làm ở đây thì không khôi phục được lên bản phát hành cũ hơn, nên hãy sao lưu trước nếu bạn có thể quay lại.

- **Chart giờ gắn máy chủ ở chế độ chỉ đọc để theo dõi tình trạng thiết bị.** Chart Gateway và Edge gắn thư mục gốc của máy chủ và `/proc` để bảng điều khiển EmberNet đọc được đĩa, CPU và bộ nhớ của thiết bị. Không có đặc quyền nào được thêm. Một cluster dùng hồ sơ Pod Security restricted sẽ từ chối hostPath, nên ở đó hãy đặt `opcuaServer.dashboard.boxHealth.enabled: false` trước khi nâng cấp. [Cài đặt Gateway](/vi/gateway/install/#tình-trạng-hộp-và-phần-gắn-của-host) có các giá trị.
- **Các tính năng đã hoàn thiện giờ được giao ở trạng thái bật.** Ở nơi chart có tính năng đó, `broker.enabled`, `opcuaServer.enabled`, `reports.enabled`, `backup.enabled` (hằng ngày, `backup.interval: 24h`), `notify.enabled` cùng mọi kênh báo động, `edgePublish.enabled`, `monitoring.serviceMonitor.enabled` (chỉ được tạo ở nơi đã cài CRD của Prometheus operator) và `ingress.enabled` đều là true. Ingress không có tên máy chủ, nên nó trả lời mọi host mà ingress class của bạn phục vụ: đặt `ingress.hosts[0].host` để gắn nó vào một tên. Một kênh báo động hoặc bộ phát hành edge không có nơi để gửi sẽ chờ và nói rõ điều đó, và quản trị viên cho nó một đích trong Cài đặt, "Báo động và số đo đi đâu". Một giá trị do tệp của bạn đặt vẫn được ưu tiên, và mỗi mục đặt thành `false` không tạo listener, Service, ổ lưu trữ hay Ingress.
- **Một đăng nhập mới chỉ đọc được và không làm gì khác.** Chart tạo `embernet-dashboard-read` và Secret `<release>-opcua-dashboard` của nó ở lần cài đầu tiên của phiên bản này và không bao giờ xoay vòng nó.
- **Lệnh UniFi có sẵn và đang tắt.** Năm loại điểm có thể ra lệnh cho một console, và mỗi loại vẫn chỉ đọc cho đến khi có người kích hoạt tag đó. Tài khoản console phải là Quản trị viên cục bộ thì chúng mới chạy.
- **Unit nâng cấp của Quadlet tự bỏ qua.** `hotloop-db-upgrade` chỉ chạy khi ổ lưu trữ vẫn chứa dữ liệu PostgreSQL 16, nên trên thiết bị đã ở 17 nó hiện không hoạt động, không phải thất bại. Hãy lấy các tệp unit mới từ `deploy/quadlet/`.
- **Các chart giữ lại Secret thông tin đăng nhập khi gỡ cài đặt,** giống như ổ lưu trữ của cơ sở dữ liệu. Để bắt đầu lại từ đầu, hãy xóa Secret bằng tay cùng với ổ lưu trữ.

## Nâng cấp từ 4.18.11

Vì sao nên làm: agent qua MCP giờ có thể ghi, một giá trị bạn ghi vào tag có tỉ lệ sẽ vào thanh ghi đúng như bạn muốn, runtime CODESYS được đọc theo tên mà lập trình viên đặt cho các biến, HotLoop có thể gửi số đo và nhật ký hệ thống tới broker Kafka, OPC UA PubSub trên UADP chạy cả hai chiều, và cài từ cửa hàng sẽ đăng nhập bằng chính bạn. [Ghi chú phát hành 4.19.4](/vi/releases/hotloop-4-19-4/) có danh sách đầy đủ, [4.19.5](/vi/releases/hotloop-4-19-5/) là bản dựng đa kiến trúc của nó, và [4.19.8](/vi/releases/hotloop-4-19-8/) thêm một bản sửa cho Sổ nhật ký và bộ chọn tag tìm trong toàn nhà máy. 4.19.0 đến 4.19.3, 4.19.6 và 4.19.7 đã được gắn tag nhưng chưa bao giờ được phát hành, nên không bản nào tồn tại để nâng cấp từ đó.

```bash
helm repo update
helm upgrade hotloop hotloop/hotloop --version {{hotloop}} \
  --namespace hotloop --reset-then-reuse-values
```

Giống như vậy cho `hotloop-edge`, `hotloop-iot` và `hotloop-relay`. Cơ sở dữ liệu đã là PostgreSQL 17 từ 4.18.11, và không có gì ở đây thay đổi nó, nên `helm rollback` về 4.18.11 là ổn.

- **Agent có thể ghi.** `allowMcpWrites` được bật theo mặc định trong mã và trong cả ba chart. Một bản triển khai có `allowWrites` bật và chưa bao giờ đặt `allowMcpWrites` sẽ nhận ghi từ agent ở lần nâng cấp này, qua cùng cổng kiểm soát như màn hình. Bản triển khai đã lưu `allowMcpWrites: false` vẫn tắt. Nếu bạn muốn agent chỉ đọc, hãy đặt nó thành `false` trước khi nâng cấp.
- **Endpoint MCP luôn có token.** Một tệp nhị phân chạy riêng hoặc một unit Quadlet chưa từng đặt token sẽ tự tạo một cái ở lần khởi động đầu và giữ trong cơ sở dữ liệu của nó. `hotloop mcp-token` in nó ra, và một agent trỏ tới `/mcp` mà không có token sẽ ngừng hoạt động cho đến khi bạn đưa token này cho nó.
- **Tag có tỉ lệ.** Ghi 55.5 vào tag có tỉ lệ 0.1 thì 555 vào thanh ghi, trong khi trước đây là 55. Nếu có ai từng nhập số đếm thô để né điều này, giờ nó sẽ gửi gấp mười lần. Hãy xem lại mọi tag có tỉ lệ hoặc độ lệch mà ai đó ghi bằng tay, từ một tự động hóa hoặc từ một công thức, và đổi các con số đó sang giá trị kỹ thuật ngay trong bước nâng cấp.
- **Giờ là `Z`.** Mọi thời gian mà API ghi đều là UTC. Một script từng phân tích độ lệch cục bộ của bạn giờ nhận `Z`.
- **Một migration,** `0026`, thêm cột `options` vào các đích của historian, trống với mọi đích đang có.

## Nâng cấp từ 4.18.10

Vì sao nên làm: cơ sở dữ liệu giờ là PostgreSQL 17, và thiết bị tự chuyển. Bạn cũng có [tích hợp](/vi/iot/integrations/) với SNMP và BACnet/IP, đăng nhập kiosk, leo thang báo động, và một giao diện cài được lên điện thoại. [Ghi chú phát hành 4.18.11](/vi/releases/hotloop-4-18-11/) có danh sách. Phần tiếp theo là chỗ dễ vấp.

PostgreSQL sẽ không mở thư mục dữ liệu của một phiên bản chính khác, nên chỉ đổi image sẽ để mọi thiết bị hiện có với một cơ sở dữ liệu không khởi động được. HotLoop không yêu cầu bạn dump rồi nạp lại. Lần khởi động đầu sau khi nâng cấp chạy một script trước cơ sở dữ liệu, và script đó thực hiện việc chuyển.

```bash
helm repo update hotloop
helm upgrade <release> hotloop/hotloop --version {{hotloop}} --reset-then-reuse-values
```

Giống như vậy cho `hotloop-edge` và `hotloop-iot`. Hãy sao lưu trên 4.18.10 trước và chép nó ra khỏi thiết bị. Bản sao lưu của chính HotLoop do ứng dụng đang chạy tạo ra qua cơ sở dữ liệu đang chạy, nên không thể tạo trong bước chạy trước khi cơ sở dữ liệu khởi động.

### Điều gì xảy ra ở lần khởi động đầu từ 4.18.10

- **Pod cơ sở dữ liệu nằm ở `Init`, và ứng dụng chờ nó.** Trên chart đó là hai init container của pod cơ sở dữ liệu: image cũ bàn giao bản cài PostgreSQL 16 và image mới chạy `pg_upgrade`, ở chế độ sao chép, vào một thư mục mới cạnh thư mục cũ. Nó khởi động máy chủ mới một lần để chứng minh nó mở được, và chỉ sau đó mới đổi tên. Thời gian phụ thuộc vào dữ liệu của bạn, nên với dữ liệu lớn hãy theo dõi nhật ký lần đầu: `kubectl logs <release>-postgresql-0 -c pg-upgrade`. Trên Quadlet đó là `hotloop-db-upgrade.container`, một unit oneshot mà unit cơ sở dữ liệu yêu cầu: `journalctl -u hotloop-db-upgrade`.
- **Nó cần dung lượng trống xấp xỉ dữ liệu của bạn, và nó kiểm tra trước khi bắt đầu.** Nếu không đủ chỗ, nó dừng với dữ liệu 16 y nguyên và cơ sở dữ liệu chưa khởi động. Giải phóng đĩa rồi khởi động lại.
- **`pgdata.pg16` vẫn nằm trên ổ lưu trữ, và việc xóa nó là của bạn.** Thư mục cũ được đổi tên và để lại đó. Nó là toàn bộ cơ sở dữ liệu PostgreSQL 16 như lúc nâng cấp, tức là bản sao lưu và đường quay lại của bạn, và lớn bằng cơ sở dữ liệu. Khi thiết bị đã chạy trên 17 đủ lâu theo ý bạn:

  ```bash
  # chart
  kubectl -n hotloop exec hotloop-postgresql-0 -c postgresql -- rm -rf /var/lib/postgresql/data/pgdata.pg16
  # Quadlet
  sudo rm -rf "$(sudo podman volume inspect hotloop-db --format '{{.Mountpoint}}')/pgdata.pg16"
  ```

- **Thất bại thì bạn vẫn ở chỗ cũ.** Nếu có gì hỏng trước khi hoán đổi, dữ liệu 16 không bị động tới và cơ sở dữ liệu không khởi động trên một thư mục dựng dở. Trên chart, pod ở lại `Init:Error`. Trên Quadlet, unit nâng cấp thất bại và unit cơ sở dữ liệu phía sau không bao giờ khởi động. Sửa điều nhật ký nói rồi khởi động lại.
- **`helm rollback` về 4.18.10 sẽ không khởi động được cơ sở dữ liệu của nó.** Đây là điểm lưu ý. Rollback đặt image cơ sở dữ liệu về PostgreSQL 16, và 16 không mở được thư mục 17. Không mất gì và không có gì bị đổi dở, chỉ là cơ sở dữ liệu không khởi động. Để lấy lại cần phép hoán đổi trong [Quay lại](/vi/install/helm/#quay-lại) trên trang k3s và Helm: dừng cơ sở dữ liệu, chuyển `pgdata` thành `pgdata.pg17` và `pgdata.pg16` thành `pgdata`. **Việc này làm mất mọi bản ghi đã ghi trên 17 kể từ lần nâng cấp,** vì `pgdata.pg16` là cơ sở dữ liệu như lúc đó. Hãy tiến lên khi có thể. Hoán đổi ngược chỉ dùng được một lần, và lần nâng cấp kế tiếp từ chối chạy khi còn một `pgdata.pg16` nằm đó. Nó được ghi trong tài liệu, không được chạy bằng một bài kiểm tra.
- **Thiết bị Quadlet không bị ảnh hưởng.** Tự động cập nhật của Podman chỉ rollback ứng dụng, không bao giờ rollback cơ sở dữ liệu, và ứng dụng 4.18.10 đọc cơ sở dữ liệu PostgreSQL 17 bình thường, vì các migration chỉ thêm. Một thiết bị Quadlet rollback một bản cập nhật vẫn tiếp tục chạy.
- **Một migration mới, `0025_kiosk_pin`.** Nó chỉ thêm cột, mỗi cột đều có giá trị mặc định, nên 4.18.10 chạy trên lược đồ mà nó để lại.
- **Giờ có khóa tài khoản, cho mọi bản cài.** Mười lần nhập sai mật khẩu hoặc PIN liên tiếp sẽ khóa riêng tài khoản đó 5 phút, và quản trị viên có thể mở khóa. Một script thử lại mật khẩu sai hơn mười lần sẽ bắt đầu nhận `429`. `HOTLOOP_AUTH_LOCKOUT_ATTEMPTS=0` tắt nó.
- **Tắt việc nâng cấp.** `database.postgresql.upgrade.enabled: false` bỏ các init container, và khi đó ổ lưu trữ còn ở 16 sẽ làm cơ sở dữ liệu không khởi động. Hãy để bật. Khi bật, bản cài mới vẫn kéo image PostgreSQL 16 một lần trên mỗi node, vì image của init container được kéo trước khi nó chạy.

### Quadlet và Relay

Chép `hotloop-db.container`, `hotloop-db-upgrade.container` và `hotloop-db-upgrade.sh` mới từ thư mục sản phẩm của bạn trong `deploy/quadlet/` vào thư mục unit, chạy `systemctl daemon-reload` và khởi động lại `hotloop-db.service`. Unit cơ sở dữ liệu yêu cầu unit nâng cấp, nên một thiết bị chỉ nhận unit cơ sở dữ liệu mới sẽ không khởi động trên dữ liệu 16, và nói rõ lý do. Relay không có cơ sở dữ liệu và không có gì phải làm. Nó được phát hành ở {{hotloop}} vì mọi sản phẩm phát hành đồng bộ với nhau.

### Thay đổi API từ 4.18.10

- **Route mới:** `GET` và `PUT /api/notify/escalation`, `GET /manifest.webmanifest` và `GET /sw.js` (không có phiên, vì điện thoại hỏi trước khi có ai đăng nhập), `GET /api/integrations` cùng `POST /api/integrations/{id}/probe` và `/setup`, `POST /api/auth/kiosk`, `POST /api/auth/activity`, `PUT` và `DELETE /api/users/{username}/pin`, và `DELETE /api/users/{username}/lockout`.
- **Một quyền mới, `notify.escalation`,** chỉ dành cho quản trị viên. Vai trò người xem và vận hành viên không có.
- **Hai giao thức mới,** `snmp` và `bacnet`, trong `GET /api/protocols`. Nhật ký báo động có hai loại sự kiện mới, `escalated` và `escalation-ended`, và một script giả định danh sách cũ sẽ gặp chúng.
- **Thời gian trả về theo UTC,** mọi thời gian mà lịch sử trả về. Một script so sánh chuỗi sẽ thấy độ lệch thành `Z`. Script so sánh thời điểm thì không thấy gì.

## Nâng cấp từ 4.17.0

Các chart cũ hơn 4.18.10 không còn được phát hành, nên lộ trình nâng cấp bắt đầu từ 4.18.10. Hãy làm theo phần 4.18.10.

## Nâng cấp từ 4.16.0

Các chart cũ hơn 4.18.10 không còn được phát hành, nên lộ trình nâng cấp bắt đầu từ 4.18.10. Hãy làm theo phần 4.18.10.

## Nâng cấp từ 4.3.1

Các chart cũ hơn 4.18.10 không còn được phát hành, nên lộ trình nâng cấp bắt đầu từ 4.18.10. Hãy làm theo phần 4.18.10.

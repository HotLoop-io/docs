---
title: "Sao lưu và khôi phục"
description: "Chụp snapshot logic của cơ sở dữ liệu, khôi phục chúng có chốt chặn với schema mới hơn, và sao lưu riêng khóa mật khẩu thiết bị."
---

:::note[Sắp có gì nữa]
Trang này còn nói về một vài thứ mới hơn HotLoop core 4.33.1, bản phát hành mới nhất. Một số phần có thể chưa có trong bản bạn đã cài. [Ghi chú phát hành](/vi/releases/) cho biết cái gì đã thay đổi.
:::

HotLoop sao lưu dữ liệu nhà máy của bạn mỗi ngày và khôi phục chỉ bằng một lệnh. Nhờ đó một ổ đĩa chết chỉ tốn một lần khôi phục, không phải dựng lại từ đầu. Từ 4.12.0 nó chụp các snapshot logic, chỉ gồm dữ liệu bảng, của historian và khôi phục chúng. Sao lưu được bật theo mặc định, hằng ngày (`HOTLOOP_BACKUP_ENABLED`, `HOTLOOP_BACKUP_INTERVAL` 24h), trong binary và trong chart Helm. Chúng nằm dưới `HOTLOOP_BACKUP_DIR`, mặc định là `backups` trong thư mục dữ liệu của HotLoop. Thư mục đó là `HOTLOOP_DATA_DIR`, nếu không thì `/data` khi ghi được, nếu không nữa thì `~/.local/share/hotloop`. Vì vậy một triển khai chưa cấu hình volume sao lưu không bao giờ lặng lẽ ghi bản sao lưu vào hệ thống tệp tạm của container.

## Một bản sao lưu cho bạn những gì

Một bản sao lưu là snapshot của mọi hàng trong mọi bảng dữ liệu người dùng. Mỗi bản sao lưu là một thư mục với một tệp cho mỗi bảng và một `manifest.json` nhỏ. Manifest giữ phiên bản HotLoop, các migration mà cơ sở dữ liệu đã áp dụng và dấu thời gian. Nó cũng giữ số hàng của từng bảng và các cột cùng kiểu của chúng.

## Nơi bản sao lưu dừng lại và kế hoạch của riêng bạn bắt đầu

- **Không phải `pg_dump`/`pg_restore`.** Image runtime của Gateway (`gcr.io/distroless/static-debian12:nonroot`) cố ý chỉ là một binary tĩnh và không gì khác. Nó không có shell, không có trình quản lý gói và không có binary bên ngoài nào. Mọi thứ ở đây đi qua chính kết nối cơ sở dữ liệu mà ứng dụng đã giữ.
- **Không phải bản sao lưu schema.** Schema được dựng lại tự động ở mỗi lần khởi động (`HOTLOOP_DB_MIGRATE`, mặc định bật). Bản sao lưu chỉ lấy *dữ liệu* của bảng, và việc khôi phục luôn giả định rằng schema đã được các migration đó dựng lại trước.
- **Không phải khôi phục về một thời điểm.** Ở đây không có lưu trữ WAL và không có sao chép liên tục, nên một bản sao lưu là snapshot tại lúc nó chạy. Bất cứ gì ghi sau đó và trước bản sao lưu kế tiếp đều không được bảo vệ.
- **Không phải lưu trữ ngoài máy.** Thư mục sao lưu (`HOTLOOP_BACKUP_DIR`, dựa trên PVC `backup.persistence` của chart) vẫn chỉ là một volume trong cùng cluster. Đưa bản sao lưu lên nơi lưu trữ bền, có sao chép hoặc ngoại tuyến là việc của người vận hành. Hãy chép volume lên object storage, chụp snapshot PVC, hoặc dùng bất cứ gì hạ tầng của bạn có. HotLoop coi lưu trữ bền là trách nhiệm của hạ tầng và không phát minh lại một bộ chuyển đổi đa đám mây cho nó.

## Bảo vệ các tệp sao lưu

Tệp sao lưu là dữ liệu nhạy cảm. Tệp `users.copy` chứa hash bcrypt của mật khẩu và PIN kiosk. `sessions.copy` và `write_audit.copy` chứa bản ghi phiên và dấu vết kiểm toán lệnh ghi. Tệp được tạo với mode `0640` (thư mục sao lưu `0750`). Tệp đã có sẵn là lỗi, không bao giờ bị ghi đè. Đó là mức sàn, không thay cho việc bảo vệ volume. Hãy đặt volume sao lưu trên lưu trữ mã hóa khi nghỉ và hạn chế ai và cái gì đọc được nó. Mọi bản sao ngoài máy cũng cần được chăm sóc như vậy.

Tệp `devices.copy` chứa địa chỉ và cấu hình giao thức của từng thiết bị đúng như đã lưu. Điều đó gồm cả thông tin xác thực mà các trình điều khiển dùng để đăng nhập. Chúng đọc được đến mức nào tùy vào khóa, bên dưới. Từ 4.15.1 API ẩn mọi thông tin xác thực thiết bị khỏi mọi vai trò, kể cả admin, nhưng tệp sao lưu không nằm sau API. Xem [Xác thực và người dùng](/vi/iot/authentication/#nơi-thông-tin-xác-thực-vẫn-ở-dạng-rõ).

## Thông tin xác thực thiết bị và khóa bí mật

Bản sao lưu bị chép vào laptop, thư mục chia sẻ và ticket, nên thông tin xác thực trong đó được mã hóa. Khóa không bao giờ nằm trong cơ sở dữ liệu và không bao giờ nằm trong bản sao lưu.

- **Khi đặt `HOTLOOP_SECRET_KEY_FILE`** (chart đặt nó, với khóa tự sinh lúc cài và giữ qua nâng cấp và gỡ cài đặt), mọi thông tin xác thực có khóa đều được mã hóa trong cơ sở dữ liệu. Điều đó gồm `password` của thiết bị OPC UA, CODESYS, MQTT, HTTP, MTConnect và UniFi, `community` và passphrase của thiết bị SNMP, giá trị header HTTP và MTConnect như API key, mật khẩu của mỗi broker MQTT khác mà discovery lắng nghe, và mật khẩu của từng đích historian. `devices.copy`, `mqtt_sources.copy` và `historian_targets.copy` chứa bản mã. Manifest liệt kê khóa đã dùng để mã hóa dưới tên `secretKeyIds`: một id, không bao giờ là khóa.
- **Khi không có nó**, các thông tin xác thực đó nằm trong cơ sở dữ liệu và trong `devices.copy` ở dạng thường, và HotLoop nói điều đó trong nhật ký khởi động. Không có khóa thì bạn không lưu được bảng điều khiển UniFi, broker MQTT có mật khẩu hay đích historian có mật khẩu. Đặt một khóa và khởi động lại, mọi thứ đã lưu được mã hóa ngay lúc khởi động đó.
- **Thông tin xác thực viết trong URL hoặc văn bản cũng được niêm phong**: `mqtt://user:pass@host`, giá trị query `?token=` hoặc `?api_key=`, hoặc `body` HTTP có nhắc tới mật khẩu. Địa chỉ hay tùy chọn của thiết bị có một thứ như vậy được niêm phong toàn bộ. Các trình điều khiển nhận lại đúng như đã gõ. URL không có gì bí mật vẫn đọc được. Không có khóa thì chúng ở dạng thường như phần còn lại, và nhật ký khởi động nói vậy. Có khóa thì mọi thứ đã lưu được niêm phong lúc khởi động đó. Tùy chọn password vẫn là nơi tốt hơn để đặt nó.

**Khôi phục cần cùng khóa đó.** `--restore-from` kiểm tra manifest trước khi nạp một hàng, và từ chối bản sao lưu được mã hóa bằng khóa mà HotLoop đang khôi phục không có. Lỗi nêu tên khóa cần dùng. Hãy khôi phục với tệp khóa đó được gắn vào. Nếu khóa mất vĩnh viễn, thêm `--restore-keep-unreadable-credentials`. Mọi thứ khác đều quay lại. Mỗi thiết bị có thông tin xác thực không mở được sẽ ở trạng thái ngừng, nói rõ nó cần khóa nào, cho đến khi có người nhập lại thông tin xác thực. Bản sao lưu được chụp trước khi có khóa khôi phục được ở mọi nơi. Thông tin xác thực của nó được mã hóa ngay khi khôi phục xong.

**Hãy giữ khóa ở nơi không có bản sao lưu.** Khóa đặt cạnh bản sao lưu của nó không bảo vệ được gì. Với chart, đó là Secret `<release>-secret-key`, mà bạn sao lưu riêng, như các secret còn lại của cluster.

## Những gì được sao lưu và theo thứ tự nào

Mọi bảng dữ liệu người dùng, theo thứ tự phụ thuộc khóa ngoại (một bảng luôn đứng sau mọi bảng mà khóa ngoại của chính nó trỏ tới):

```
devices → tags → tag_latest → alarm_definitions → alarm_state →
alarm_events → automations → automation_runs → blueprints → scripts → script_runs →
recipes → recipe_versions → recipe_applications → events → write_audit →
settings → users → sessions → user_certificates → energy_meters → energy_meter_state →
energy_buckets → fleet_members → report_definitions →
report_runs → entity_state_log → tag_history
```

Danh sách này được rút gọn, và `backup.Tables` là danh sách đầy đủ, gồm cả các bảng thực thể và thiết bị cùng `entity_last_state`. `entity_state_log` của logbook được chia phân vùng theo tháng ở cả hai chế độ lịch sử. Nó đi ngay trước `tag_history`, bảng duy nhất lớn hơn. Khi khôi phục, các hàng của nó được nạp trước khi bất kỳ phân vùng tháng nào của nó tồn tại, nên chúng rơi vào phân vùng mặc định. Khi một Gateway có ghi khởi động, bảo trì của logbook tạo phân vùng của tháng trước và tháng này quanh những hàng thuộc về chúng. Nó xóa các hàng cũ hơn khỏi phân vùng mặc định khi chúng vượt thời hạn lưu giữ, nên thời hạn lưu giữ áp dụng cho mọi hàng được khôi phục. Xem [Logbook](/vi/iot/logbook/).

Script quay lại cùng lịch sử của chúng. Lượt chạy mà bản sao lưu bắt gặp giữa chừng quay lại là `running`. Lần khởi động đầu tiên của Gateway đánh dấu nó là đã hủy, `interrupted by restart`, giống lượt chạy bị sự cố cắt ngang, vì không gì chạy tiếp một lượt chạy. Xem [Script](/vi/iot/scripts/).

Công thức quay lại cùng mọi phiên bản và mọi lần áp dụng. Lần áp dụng mà bản sao lưu bắt gặp giữa chừng quay lại là `applying`. Lần khởi động đầu tiên của Gateway đánh dấu nó là `failed`, trỏ tới call id của nó trong nhật ký kiểm toán lệnh ghi, vì không gì chạy tiếp một lần áp dụng và không gì hoàn tác nó. Xem [Công thức setpoint](/vi/iot/recipes/).

`schema_migrations` được loại trừ có chủ đích: `store.Migrate` dựng lại nó, cùng DDL của mọi bảng, từ các migration được nhúng. Đó là mục duy nhất trong `backup.ExcludedTables`, nơi ghi lại lý do từng bảng bị loại trừ.

Danh sách được duy trì thủ công, và đó là cách một bảng có thể được migration thêm vào rồi lặng lẽ bị bỏ sót khỏi mọi bản sao lưu sau đó. Hai bài kiểm thử ngăn điều này, và cả hai chạy trên cơ sở dữ liệu thật ở cả hai chế độ lưu trữ. Các bảng báo cáo theo lịch (`report_definitions`, `report_runs`) là những bảng đầu tiên được thêm vào dưới các biện pháp bảo vệ này. Các tệp đầu ra của báo cáo nằm trên ổ báo cáo và không thuộc bản sao lưu cơ sở dữ liệu. `tag_history` được nạp cuối cùng khi khôi phục: nó không có khóa ngoại riêng và là bảng lớn nhất với khoảng cách rất xa, nên mọi bảng cấu hình nhỏ đều thất bại sớm, nếu chúng sắp thất bại, trước khi bước dài đó thậm chí bắt đầu.

**`settings` có một ngoại lệ có chủ ý.** Hàng `history_mode` do chính `store.ensureHistorySchema` ghi, một lần, vào lúc `Migrate` dựng schema từ con số không: nó ghi lại *máy chủ này* đã dựng `tag_history` dưới dạng hypertable TimescaleDB hay bảng phân vùng gốc, là một sự thật về cơ sở dữ liệu mà `Migrate` vừa chạy, không phải về nhà máy. Nó bị loại khỏi cả sao lưu và khôi phục của `settings`: khôi phục quyết định lịch sử của cài đặt nguồn lên đích có khả năng khác (hay thậm chí lên một lần `Migrate` mới trên đúng cùng loại máy chủ) sẽ ghi đè hàng này để mô tả một hình dạng mà đích thực ra không có. `Migrate` của chính đích đã đưa ra lựa chọn đúng trước khi `Restore` nhìn tới `settings`, và lựa chọn đó được để nguyên.

## Chụp bản sao lưu theo yêu cầu

- `POST /api/backup` (`backup.run`, chỉ quản trị viên) tạo một bản sao lưu ngay bây giờ và trả về manifest.
- `GET /api/backup` (`backup.read`, chỉ quản trị viên) liệt kê những gì có trên ổ sao lưu: tên, kích thước trên đĩa, và manifest (danh sách bảng, số hàng, phiên bản HotLoop, dấu thời gian) của từng bản.

Cả hai chỉ dành cho admin, do vắng mặt trong vai trò operator, cùng cách thu hẹp mà `fleet.restart`/`fleet.config`/`notify.test` đã áp dụng cho các thao tác vận hành kiểu "làm ngay" hoặc có phạm vi quản trị. Số hàng trong danh sách sao lưu, gồm `users` và `sessions`, giống một chẩn đoán quản trị hơn là các lần đọc ở sàn nhà máy (thiết bị, tag, báo động) mà vai trò operator dùng để xem, nên `backup.read` không được tách thành quyền thấp hơn như một số lần đọc; đó là một đánh giá, không phải ràng buộc kỹ thuật, và có thể xem xét lại khi một quy trình operator thật sự cần.

## Lên lịch sao lưu và đặt thời gian giữ

`HOTLOOP_BACKUP_INTERVAL` (ví dụ `24h`) chạy sao lưu theo nhịp cố định. Nó cố ý là một khoảng thời gian đơn giản, không phải trình phân tích biểu thức cron, vì nhu cầu thực tế là "hãy sao lưu cái này thỉnh thoảng" và dự án này không xây gì cho một nhu cầu chưa ai có. Để trống (hoặc `0`) thì tắt bộ lập lịch; endpoint theo yêu cầu vẫn chạy, cho người vận hành hay cron bên ngoài muốn tự kích hoạt.

`HOTLOOP_BACKUP_RETAIN` (mặc định `7`) giữ N thư mục sao lưu mới nhất, xóa các thư mục cũ hơn sau mỗi lần sao lưu thành công. `0` hoặc nhỏ hơn thì giữ tất cả, một lựa chọn mà người vận hành phải đưa ra có chủ ý trên một ổ nhỏ.

## Khôi phục một bản sao lưu

**Trên một Gateway đang chạy, quản trị viên khôi phục qua API hoặc MCP.** `POST /api/backup/{name}/restore` (`backup.restore`, chỉ quản trị viên) và công cụ MCP `restore_backup` nhận một tên từ danh sách bản sao lưu. Mọi bảng mà bản sao lưu mang theo đều được làm rỗng và nạp lại từ nó trong một giao dịch, nên một bản sao lưu mà lược đồ không chứa được, hoặc một lỗi giữa chừng, để cơ sở dữ liệu đúng như cũ. Khi commit, thông tin đăng nhập thiết bị đã lưu được niêm phong bằng khóa của HotLoop này và runtime nạp lại lên nhà máy đã khôi phục. Một body tùy chọn, `{"keepUnreadableCredentials": true}`, khôi phục một bản sao lưu có thông tin đăng nhập niêm phong bằng khóa mà HotLoop này không có; mỗi thiết bị như vậy sẽ hỏi lại thông tin đăng nhập của nó. Bảng phiên là một phần của bản sao lưu, nên những người đang đăng nhập trở lại như lúc nó được tạo.

Trên một máy mới, hoặc khi chưa chạy gì, việc khôi phục tương tự là một cờ trên binary, chạy một lần trên cơ sở dữ liệu rỗng vừa được migrate:

```sh
hotloop --restore-from=/data/backups/20260918T220000Z
```

Một standby làm điều tương tự ở mỗi lần khởi động với `--restore-latest-if-empty=/data/backups`: nó chỉ tải bản sao lưu mới nhất trong thư mục khi cơ sở dữ liệu không chứa dữ liệu nào trong số đó, và thoát với 0 mà không đụng đến gì khi có chứa, khi thư mục chưa có bản sao lưu nào, hoặc khi bản mới nhất vẫn đang đến (một bản sao lưu được tính khi manifest của nó đã có, và manifest được ghi cuối cùng). Một bản sao lưu mà nó không thể tải, từ lược đồ mới hơn hoặc được niêm phong bằng khóa mà HotLoop này không có, là một lỗi và pod không khởi động trống. Chart chạy nó như một init container khi `backup.restoreLatestIfEmpty` là true, giá trị mà EmberCORE đặt trên lần cài thứ hai của một cặp dự phòng.

Điều này làm gì, theo thứ tự:

1. Nạp cấu hình và kết nối tới cơ sở dữ liệu đúng như một lần khởi động thông thường: `store.Open` chạy cùng các migration, dựng schema mà bản khôi phục sắp nạp dữ liệu vào.
2. **Từ chối bản sao lưu mà nó không thể nạp mà không mất gì**: bản được tạo ở schema mới hơn schema của cơ sở dữ liệu này, hoặc bản có bảng hay cột mà phiên bản này không còn. Cả hai đều được kiểm tra trước khi nạp một hàng nào. Xem "Khôi phục lên phiên bản khác" bên dưới.
3. **Cờ từ chối nếu bất kỳ bảng đích nào đã có dữ liệu** ngoài những gì chính `Migrate` vừa gieo (một hàng `history_mode` trong `settings`), nên một bảng dù chỉ có một hàng đã tồn tại cũng dừng toàn bộ việc khôi phục trước khi bất kỳ `COPY FROM STDIN` nào chạy. Tuyến API là cách khôi phục lên một cơ sở dữ liệu đang có dữ liệu.
4. Nạp từng bảng, theo thứ tự phụ thuộc, trong một giao dịch duy nhất, vào các cột mà manifest nêu tên.
5. Đặt lại sequence của mọi bảng có khóa chính `bigserial` (`tags`, `alarm_events`, `automation_runs`, `events`, `write_audit`, `sessions`) thành một giá trị lớn hơn id cao nhất đã khôi phục: `COPY FROM STDIN` nạp giá trị id tường minh mà không chạm vào sequence, nên bỏ qua bước này sẽ khiến lần chèn thông thường kế tiếp đụng một hàng đã khôi phục.
6. Đếm lại từng bảng và so với số hàng trong manifest, trong cùng giao dịch vẫn đang mở.
7. Chỉ commit khi mọi số đếm đều khớp. Sai lệch, hoặc bất kỳ lỗi nào ở bước trước, sẽ hoàn tác cả giao dịch. Cơ sở dữ liệu đích vẫn trống đúng như lúc được tìm thấy, không bao giờ bị nạp một phần.
8. Thoát. Không có gì khác trong tiến trình khởi động: không bộ lập lịch thăm dò, không engine cảnh báo, không máy chủ API. Việc khôi phục không cần bất kỳ thứ nào trong số đó, và khởi động môi trường chạy trên cơ sở dữ liệu đang khôi phục dở sẽ là một nguy cơ tự thân.

### Chuyển sang PostgreSQL 17

Bản sao lưu này do ứng dụng đang chạy tạo, qua kết nối của nó tới cơ sở dữ liệu đang chạy, nên không thể là bản sao lưu cho bước chuyển từ PostgreSQL 16 sang 17: bước chuyển đó diễn ra trước khi cơ sở dữ liệu khởi động. Sự an toàn của chính bản nâng cấp là nó không bao giờ ghi vào thư mục PostgreSQL 16, mà giữ nguyên vẹn thành `pgdata.pg16` (trang về k3s và Helm, "PostgreSQL 17"). Dù vậy, hãy tạo bản sao lưu này trên bản phát hành cũ trước khi nâng cấp, vì nó là bản sao nằm ngoài thiết bị. Khôi phục nó lên cơ sở dữ liệu mới là phép khôi phục thông thường bên dưới: nó mang theo các hàng, không phải engine, nên không quan tâm phiên bản chính nào đã ghi chúng.

### Khôi phục lên phiên bản khác

Bản phát hành bạn dùng để khôi phục hiếm khi là bản đã tạo ra bản sao lưu. Bản sao lưu được tạo nhiều tháng trước với bản đang chạy lúc đó, còn thiết bị bạn đang dựng lại chạy bản của hôm nay. Vì vậy đây là những gì được khôi phục lên những gì.

**Bản sao lưu cũ lên HotLoop mới hơn: được.** Đây là trường hợp quan trọng, và nó đã được thử từ mọi mức schema từng có, từ `0001_core` đến nay, trên TimescaleDB và trên PostgreSQL thường, rồi khởi động ứng dụng sau đó.

- Mỗi manifest ghi lại các cột của từng bảng, tên và kiểu. Việc khôi phục nạp từng tệp vào đúng những cột đó, theo tên. Cột được thêm sau bản sao lưu nhận giá trị mặc định. `entity_id`, `service` và `call_id` của `write_audit` trở lại trống ở mọi hàng kiểm toán trước các dịch vụ thực thể, đúng là những gì các hàng đó vốn có: các lần ghi tag thuần túy.
- Bảng được thêm sau bản sao lưu vẫn trống, và ứng dụng điền những gì nó có thể khi khởi động. Lần đồng bộ đầu tiên của sổ đăng ký thực thể cấp cho mỗi tag đã khôi phục thực thể đọc của nó, cho mỗi tag đã vũ trang thực thể điều khiển của nó và cho mỗi định nghĩa cảnh báo thực thể cảnh báo của nó, với những cái tên mà sổ đăng ký sẽ đặt. Các thiết bị từ bản sao lưu cũ hơn cây thiết bị được đặt vào cây theo văn bản địa điểm, khu vực và dây chuyền của chúng ngay trong lúc khôi phục, giống cách bản nâng cấp đã đặt chúng. Những gì chưa từng có trong bản sao lưu thì không thể quay lại: nhãn, thực thể tổng hợp, và tên thực thể mà người vận hành đã tùy chỉnh sau khi bản sao lưu được tạo.

**Bản sao lưu mới hơn lên HotLoop cũ hơn: không, bị từ chối.** Manifest ghi lại mọi migration mà cơ sở dữ liệu của bản sao lưu đã áp dụng. Nếu có migration mà cơ sở dữ liệu này chưa từng chạy, việc khôi phục dừng trước khi nạp một hàng và nói rõ điều đó:

```
refusing to restore: this backup was taken by HotLoop <its version> with the
database schema at <its newest migration>, which is newer than this database's
schema at <this database's newest migration> (HotLoop <this version>). ...
Restore it with HotLoop <its version> or a later release
```

"Mới hơn" nghĩa là migration, không phải chuỗi phiên bản. Chuỗi phiên bản cho biết tệp nhị phân nào đã tạo bản sao lưu, và các bản dựng dev, bản phát hành ứng viên và nhánh hotfix khiến việc so sánh chúng chỉ là đoán. Các migration cho biết schema thực sự là gì, và chúng được so sánh như một tập hợp, nên migration bị thiếu được bắt ở bất cứ vị trí nào trong thứ tự. Các phiên bản có trong thông báo vì phiên bản là thứ bạn có thể hành động dựa vào: khôi phục bằng bản phát hành nào.

**Bản sao lưu có cột mà phiên bản này không còn: bị từ chối, nêu rõ tên.** Ngày migration xóa, đổi tên hoặc đổi kiểu một cột, bản sao lưu từ trước đó có dữ liệu mà bảng mới không có chỗ chứa. Việc khôi phục không đoán. Nó nêu tên mọi cột như vậy, trên mọi bảng, trước khi nạp bất cứ thứ gì:

- cột mà bảng đang chạy không có sẽ bị từ chối, trừ khi `backup.columnRenames` ánh xạ nó sang tên mới. Migration đổi tên một cột sẽ thêm mục đó, và một bài kiểm thử khôi phục bản sao lưu từ trước nó, trong cùng thay đổi. Hiện nay chưa có lần đổi tên nào, nên bản đồ trống;
- cột có kiểu thay đổi sẽ bị từ chối. COPY nhị phân không mang kiểu, nên các byte sẽ bị đọc như kiểu mới hoặc bị từ chối giữa chừng;
- cột mà bảng đang chạy đã thêm là `NOT NULL` không có mặc định bị từ chối, vì không gì điền được nó.

Lối thoát giống nhau cho cả ba: khôi phục bằng bản phát hành đã tạo bản sao lưu, rồi nâng cấp cơ sở dữ liệu đó tại chỗ, đó là cách migration được thiết kế để gặp dữ liệu ấy.

Nạp theo tên cũng bao phủ thay đổi mà không ai để ý: một cột bị xóa rồi thêm lại, hoặc một bảng được dựng lại, khiến các cột nằm theo thứ tự khác. Nạp theo vị trí sẽ đặt giá trị của cột này vào cột khác mà không báo lỗi mỗi khi các kiểu khớp nhau. Theo tên thì mỗi cột vào đúng chỗ của nó.

**Các bản sao lưu được tạo trước khi manifest ghi lại bất cứ điều gì trong số này** (mọi bản sao lưu tạo trước bản phát hành này) không có danh sách cột và không có schema. Chúng vẫn khôi phục được:

- Không có danh sách cột, việc khôi phục quay về theo vị trí. Tệp có ít cột hơn bảng được nạp vào các cột đầu của bảng, còn lại nhận giá trị mặc định. Điều đó đúng với mọi schema cho đến nay, vì mọi migration đến giờ chỉ thêm cột, và `ALTER TABLE ADD COLUMN` luôn thêm vào cuối. Tệp có nhiều cột hơn bảng bị chính PostgreSQL từ chối.
- Không có schema, khôi phục giả định bản sao lưu mới nhất có thể: `0007_service_audit.sql`, migration mới nhất vào lúc manifest bắt đầu ghi nó. Giả định đó chỉ có thể từ chối một lần khôi phục lẽ ra chạy được, không bao giờ cho qua một lần không chạy được. Trên thực tế nó không từ chối gì, vì mọi HotLoop có kiểm tra này đã chạy mọi migration tới cái đó.

Bản sao lưu đầu tiên mà bản phát hành này tạo ghi lại mọi thứ, nên phương án dự phòng chỉ quan trọng với các bản sao lưu đã nằm sẵn trên ổ sao lưu.

### Quy trình khôi phục, từng bước

1. Đưa thư mục sao lưu lên máy hoặc ổ mà tệp nhị phân `hotloop` của triển khai đích đọc được: đây là chỗ bản sao ngoài thiết bị của ổ sao lưu mà người vận hành tự tạo quay lại phát huy tác dụng.
2. Trỏ `HOTLOOP_DB_*` tới cơ sở dữ liệu **đích**. Nó phải truy cập được và chưa có dữ liệu ở bất kỳ bảng nào được sao lưu (cơ sở dữ liệu mới tinh, trống là trường hợp bình thường; schema sẽ được dựng ở bước 3).
3. Chạy `hotloop --restore-from=<path to the backup directory>`.
4. Đọc dòng nhật ký cuối: `restore complete` cùng số bảng và số hàng, hoặc một lỗi giải thích chính xác điều gì bị từ chối và vì sao.
5. Khởi động `hotloop` bình thường trên cùng cơ sở dữ liệu đó.

## Chuyển giữa các cơ sở dữ liệu

Bản sao lưu là một thứ giống nhau dù cơ sở dữ liệu nào tạo ra nó: các tệp COPY nhị phân của PostgreSQL và một manifest nêu kiểu Postgres của từng cột. Vì vậy chuyển một nhà máy từ cơ sở dữ liệu này sang cơ sở dữ liệu khác là một bản sao lưu trên cái cũ và một lần khôi phục vào cái mới. Không có gì khác.

- **SQLite sang Postgres hoặc TimescaleDB.** Cho hộp đã vượt quá tệp của nó: chụp bản sao lưu, trỏ `HOTLOOP_DB_*` vào máy chủ mới (`HOTLOOP_DB_TYPE=postgres`), khôi phục. Trên máy chủ TimescaleDB, lịch sử nằm trong hypertable.
- **Postgres hoặc TimescaleDB sang SQLite.** Cho nhà máy chuyển xuống hộp nhỏ, làm điều tương tự theo chiều ngược lại, với `HOTLOOP_DB_TYPE=sqlite`.
- **Postgres thường sang TimescaleDB, và ngược lại.** Chế độ lịch sử là cố định, nên trỏ một Gateway tới Postgres thường của một thiết bị IoT sẽ giữ nguyên các phân vùng. Để có hypertable, hãy khôi phục vào một TimescaleDB mới. Theo chiều ngược lại bạn nhận được các phân vùng.

Những gì được kiểm tra khi nạp vào là những gì được kiểm tra với mọi lần khôi phục: từng cột theo tên và kiểu so với đích, với các cột của SQLite được đọc như kiểu Postgres của chúng, nên bản sao lưu từ bên này được khôi phục vào bên kia hoặc bị từ chối vì cùng lý do như ở bất cứ đâu. `history_mode` không bao giờ được sao chép: đích giữ những gì các migration của chính nó đã quyết định. Các sequence ra đúng ở cả hai: trên Postgres `fixSequences` dời chúng, còn AUTOINCREMENT của SQLite tự dời qua mọi id được khôi phục vào nó.

## Chụp snapshot trước khi cập nhật

Bật theo mặc định (`snapshot.enabled` trong chart, cần `backup.enabled`). Khi một lần nâng cấp Helm chuyển release sang phiên bản chart khác, một Job trước khi nâng cấp chạy `hotloop --snapshot-to=/data/backups/snapshots/<the version it left>` trước khi thay đổi bất cứ thứ gì, và để lại một ConfigMap đánh dấu tên `<release>-snap-<version>` (dấu chấm thành dấu gạch ngang) khi ảnh chụp nhanh đã đầy đủ. Ảnh chụp nhanh là một bản sao lưu như mọi bản khác, được lấy trong một lần đọc nhất quán, lưu trong một thư mục riêng để chính sách giữ lại của các bản sao lưu hằng ngày không bao giờ đếm hay xóa nó.

- **Không có migration nào chạy trước.** Job là image mới trỏ vào cơ sở dữ liệu cũ, nên nó mở cơ sở dữ liệu mà không migrate, và sao lưu các bảng mà cơ sở dữ liệu đó có: một bảng mà release mới thêm vào không có ở đó và không có gì để mất. Điều đó cũng có nghĩa là lần cập nhật đầu tiên lên một release có tính năng này vẫn được bảo vệ, dù release bị rời đi không có lệnh ảnh chụp nhanh.
- **Một ảnh chụp nhanh không thể lấy được sẽ dừng việc cập nhật.** Không có gì được thay đổi nếu thiếu nó.
- **Hoàn tác đưa dữ liệu trở lại.** Hoàn tác một chạm của bảng điều khiển về một phiên bản có đánh dấu sẽ đặt `snapshot.restore`, và chart chạy `hotloop --snapshot-restore` trong một init container, sau khi cơ sở dữ liệu trả lời và trước khi ứng dụng khởi động, khi pod mới hơn đã biến mất. Nó thay thế mọi bảng mà ảnh chụp nhanh mang theo trong một giao dịch, đúng như cách khôi phục của API, và để lại `.restored` trong thư mục của ảnh chụp nhanh, ghi tên ảnh đã đưa lại, nên việc khởi động lại pod không bao giờ đặt cùng ảnh chụp đó lên trên những gì nhà máy đã ghi kể từ đó. Những gì nhà máy ghi sau khi cập nhật và trước khi hoàn tác sẽ bị thay bằng ảnh chụp nhanh: ảnh chụp nhanh là điểm mà hoàn tác quay về.
- **Nó với tới đâu.** Việc khôi phục là một phần của chart mà bạn hoàn tác về, nên lần hoàn tác đầu tiên đưa dữ liệu trở lại là hoàn tác về một phiên bản có tính năng này.

## Tắt và bật sao lưu

Admin tắt hoặc bật lại từ Settings, Built-in services, hoặc bằng `save_settings` của MCP (`ui.backupEnabled`, true hoặc false). Tắt sẽ dừng lịch và nút Run backup (các route sao lưu trả lời rằng sao lưu đã tắt); bật sẽ khởi động lịch mới từ thời điểm đó. Các bản sao lưu đã chụp vẫn nằm trên volume trong cả hai trường hợp. Lựa chọn được giữ trong cơ sở dữ liệu, thắng `HOTLOOP_BACKUP_ENABLED`, và giữ qua khởi động lại và nâng cấp; biến chỉ là mặc định cho bản cài chưa từng chọn. Mục này cho biết nó có đang chạy không, và khi nó bật mà không chạy thì vì sao (một bản sao lưu không khởi động được). Mọi thay đổi đều nằm trong nhật ký hệ thống kèm người thực hiện.

## Cấu hình

| Biến | Mặc định | <span class="sr-only">Chi tiết</span> |
|---|---|---|
| `HOTLOOP_BACKUP_ENABLED` | `true` | Bật trong binary và chart; `false` tắt lịch và các tuyến API. Lựa chọn trong Cài đặt được ưu tiên |
| `HOTLOOP_BACKUP_DIR` | `/data/backups` | Nơi ghi các bản sao lưu; dự kiến là một PVC (`backup.persistence` trong chart) |
| `HOTLOOP_BACKUP_RETAIN` | `7` | Giữ N bản sao lưu mới nhất; `0` hoặc nhỏ hơn thì giữ tất cả |
| `HOTLOOP_BACKUP_INTERVAL` | chưa đặt | ví dụ `24h`; chưa đặt nghĩa là chỉ theo yêu cầu |

`--restore-from=<dir>` là cờ dòng lệnh của tệp nhị phân `hotloop`, không phải biến môi trường, xem "Khôi phục một bản sao lưu" ở trên.

## Đã chạy với những gì

HotLoop đã được chạy trên thiết bị thật và máy chủ thật, và trên bare metal vào 2026-11-17.

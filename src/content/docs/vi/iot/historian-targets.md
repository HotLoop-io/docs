---
title: "Đích của historian"
description: "Ghi mọi số đo HotLoop lưu giữ sang cả PostgreSQL, TimescaleDB, SQL Server, InfluxDB, MySQL hoặc MariaDB của nhà máy."
---

Nhà máy của bạn đã có cơ sở dữ liệu. IT sao lưu nó, vá nó, trỏ Power BI vào nó và chịu trách nhiệm về nó trong kiểm toán. HotLoop cũng giữ lịch sử của riêng nó, và điều đó vẫn vậy. Không ai phải dùng thêm cơ sở dữ liệu thứ hai để có một xu hướng, nên HotLoop ghi lịch sử ra cơ sở dữ liệu của bạn nữa.

Mọi số đọc mà historian tích hợp giữ đều đến mọi đích. Chúng là cùng các số đọc, sau cùng vùng chết, với cùng chất lượng. Xu hướng vẽ từ đích và xu hướng vẽ trong HotLoop khớp nhau, vì chúng là cùng các hàng.

Các đích có trong HotLoop IoT, Edge và Gateway. Relay không có lịch sử riêng để bù cho một đích. Toàn bộ việc của nó là đưa số đọc tới Gateway, nơi có thể ghi chúng đi bất cứ đâu.

HotLoop ghi vào các cơ sở dữ liệu này:

| Loại | Phiên bản đã chạy thử | <span class="sr-only">Chi tiết</span> |
|---|---|---|
| PostgreSQL và TimescaleDB | PostgreSQL 16 với TimescaleDB 2.30 | [bên dưới](#postgresql-và-timescaledb) |
| Microsoft SQL Server | SQL Server 2025 CU9 | [bên dưới](#microsoft-sql-server) |
| InfluxDB 2 và 3 | InfluxDB 2.9.1 và InfluxDB 3 Core 3.12.0 | [bên dưới](#influxdb-2-và-3) |
| MySQL và MariaDB | MySQL 26.7.0 và MariaDB 13.0.2 | [bên dưới](#mysql-và-mariadb) |
| Kafka API (luồng sự kiện) | Apache Kafka 4.4.0 và Redpanda 26.2.6; TLS hai chiều, Kerberos, OAuth và các registry Avro, JSON Schema và Protobuf trên Apache Kafka 4.4.0 | [bên dưới](#kafka-api-luồng-sự-kiện) |
| Amazon S3 và các kho tương thích S3 | Garage 2.4.1 (ký trong một vùng riêng); bản thân Amazon S3 là bước tiếp theo | [bên dưới](#amazon-s3-và-các-kho-tương-thích-s3) |
| Azure Event Hubs và Microsoft Fabric Eventstream | Apache Kafka 4.4.0 với cách đăng nhập của các dịch vụ; bản thân các dịch vụ Azure là bước tiếp theo | [bên dưới](#azure-event-hubs-và-microsoft-fabric) |

## Thêm một đích

Vào **Settings, Historian targets, Add a target**, hoặc gọi `POST /api/historian/targets` (xem [HTTP API](/vi/iot/api/#đích-historian)). Chỉ quản trị viên mới thêm được. Một đích là nơi dữ liệu nhà máy đi tới, và quyết định nơi đó là việc của quản trị viên. Ai đọc được cài đặt đều thấy các đích và tình trạng của từng đích.

Một đích gồm một loại, một địa chỉ (`host` hoặc `host:port`), một cơ sở dữ liệu, một bảng và một tài khoản đăng nhập. HotLoop niêm phong mật khẩu bằng cùng khóa với thông tin xác thực thiết bị (`HOTLOOP_SECRET_KEY_FILE`, xem [Sao lưu và khôi phục](/vi/iot/backup/)). API không bao giờ trả nó về. Không có khóa, đích có mật khẩu bị từ chối. Tài khoản cơ sở dữ liệu ở dạng rõ trong một bản sao lưu chính là thứ mà khóa đó sinh ra để ngăn chặn.

HotLoop tạo bảng nếu chưa có. Giả sử bảng đã có và không phải HotLoop tạo, nên nó thiếu sáu cột bên dưới. Khi đó đích ngừng hoạt động và nói cột nào thiếu. Như vậy tốt hơn việc từ chối từng số đọc một.

## Kiểm tra những gì đến bảng của đích

Bảng có cùng sáu cột như lịch sử riêng của HotLoop, nên truy vấn viết cho bên này đọc được bên kia:

| Cột | <span class="sr-only">Chi tiết</span> |
|---|---|
| `ts` | Thời điểm đo, UTC, chính xác đến micro giây |
| `device_id` | Thiết bị |
| `tag_name` | Tag |
| `value` | Con số, hoặc để trống nếu là số đo dạng văn bản |
| `string_val` | Văn bản, hoặc để trống nếu là số |
| `quality` | `good`, `bad` hoặc `uncertain` |

Khóa chính là `(device_id, tag_name, ts)`. Thiết bị và tag đứng trước, vì một xu hướng hỏi một tag theo thời gian. Khóa này cũng là lý do gửi một số đọc hai lần không gây hại: đó vẫn là một hàng. Cơ chế bù bên dưới dựa vào điều đó.

## Điều gì xảy ra với số đọc khi một đích ngừng chạy

Đây chính xác là điều xảy ra khi một đích ngừng hoạt động, vì đây là phần quan trọng.

**Polling không bao giờ chờ một đích.** Số đọc đi tới một đích qua một hàng đợi trong bộ nhớ, có kích thước như historian tích hợp (`HOTLOOP_HISTORIAN_QUEUE_SIZE`). Chuyển giao một số đọc không bao giờ bị chặn. Hàng đợi đầy sẽ bỏ số đọc cũ nhất để nhường chỗ. Historian tích hợp theo cùng quy tắc vì cùng lý do. Hàng đợi không giới hạn trên pod có giới hạn bộ nhớ là một lần OOM kill. Bạn mất phần tồn đọng, dữ liệu trực tiếp và cả tiến trình. Một đích sau tường lửa nuốt mọi gói tin được kiểm thử là không làm chậm gì cả. Polling, historian tích hợp và việc tắt máy đều tiếp tục.

**Nó bù lại khi đích trở lại.** Những gì chờ trong hàng đợi đi trước. Sau đó đến các số đọc mà hàng đợi buộc phải bỏ, lấy từ lịch sử riêng của HotLoop, nơi giữ đủ từng cái. Bạn không phải định cỡ hay lấp đầy bản sao thứ hai trên đĩa. Việc bù hoạt động chừng nào HotLoop còn giữ lịch sử của nó (`HOTLOOP_HISTORIAN_RETENTION_DAYS`, mặc định 90 ngày).

**Khởi động lại giữa chừng không làm quên.** Thứ mà một đích còn được nợ là một khoảng thời gian ghi trong hàng của nó. Đó không phải một đống số đọc trong bộ nhớ. Dừng sạch sẽ ghi lại chính xác phần còn nợ. Sự cố đột ngột thì không làm được, nên HotLoop ghi lại nơi rắc rối bắt đầu, không có điểm cuối. Nó làm vậy ngay khi đích ngừng hoạt động hoặc bắt đầu bỏ số đọc. Lần khởi động kế tiếp gửi mọi thứ từ đó.

**Nó nói thẳng những gì nó không gửi được.** Hai thứ không thể bù, và cả hai đều vào log hệ thống, kèm số lượng và thời điểm:

- Số đọc cũ hơn thời gian lưu giữ của chính HotLoop lúc đích trở lại. Chúng cũng đã mất khỏi HotLoop, và log nêu đúng khoảng đó.
- Số đọc mà cơ sở dữ liệu của đích từ chối hẳn. Ví dụ là một giá trị cột của nó không chứa được, hoặc một ràng buộc check ai đó đặt lên bảng. HotLoop chia nhỏ lô cho đến khi tìm ra các số đọc cơ sở dữ liệu không nhận. Một số đọc xấu không bao giờ giữ chân phần còn lại, và HotLoop đếm chúng là bị từ chối. Nó nói điều đó nhiều nhất một lần mỗi phút, vì một tag mà cơ sở dữ liệu không chứa được bị từ chối ở mỗi lần poll.

Cơ sở dữ liệu không cho HotLoop vào được là **ngừng hoạt động**, không bao giờ là "từ chối". Gồm sai mật khẩu, không có quyền chèn và bảng thiếu cột. Số đọc chờ, và ngay khi có người sửa, chúng được ghi vào. HotLoop chỉ bỏ một số đọc khi việc từ chối là về chính số đọc đó.

Cơ sở dữ liệu nhận kết nối mà không bao giờ trả lời cũng là **ngừng hoạt động**, và HotLoop giữ tối đa ba lần thử đang chờ trên đó. Trạng thái nói lý do, và lần thử kế tiếp bắt đầu ngay khi một trong ba lần kết thúc. Một hộp nhà máy có cơ sở dữ liệu treo cả ngày giữ đều ba kết nối mở và không có đống nào phình ra.

Mỗi bước đều vào nhật ký hệ thống, dưới chủ đề `historian/<id>`:

```
warning  Historian target plant-pg (Plant historian) is down: dial tcp 10.20.0.9:5432: connect: connection refused.
         Readings wait in memory, up to 50000 of them; past that they're sent from HotLoop's own history when it's back.
info     Historian target plant-pg is back after 41m12s down. What waited in memory goes first.
warning  Historian target plant-pg couldn't keep up, and its queue dropped readings taken between
         2026-10-03T10:12:40Z and 2026-10-03T10:43:19Z (182211 readings dropped since HotLoop started).
         They go out from HotLoop's own history next.
info     Historian target plant-pg caught up: 182211 readings taken between 2026-10-03T10:12:40Z and
         2026-10-03T10:43:19Z went out from HotLoop's own history.
```

Thẻ Settings hiện chính điều đó trực tiếp. Nó hiện trạng thái (`writing`, `catching up`, `down`, `off`) và lý do ngừng hoạt động. Nó hiện bao nhiêu đang chờ và còn nợ gì.

Việc bù chờ một phút sau số đọc mới nhất mà nó còn nợ. Nó cũng chờ historian tích hợp theo kịp. Một số đọc còn trong hàng đợi đó thì chưa vào cơ sở dữ liệu. Đọc vượt qua nó sẽ bỏ qua nó vĩnh viễn.

## Tắt một đích, đổi nó hoặc gỡ nó

Khi tắt, một đích không nhận gì và không còn nợ gì trong thời gian tắt. Những gì đã nợ vẫn còn nợ. Một thay đổi (mật khẩu mới, địa chỉ mới) khởi động lại đích với cài đặt mới. Những gì nó còn nợ vẫn còn. Gỡ một đích sẽ quên phần nó còn nợ, và những gì nó đã giữ vẫn ở trong cơ sở dữ liệu của nó.

Chỉ HotLoop phục vụ UI mới ghi vào các đích. Một trợ lý `--mcp-stdio` chạy bên cạnh thì không, vì mọi thứ sẽ đi ra hai lần.

## PostgreSQL và TimescaleDB

```json
{"id":"plant-pg","name":"Plant historian","kind":"postgres","address":"db.plant.local","database":"plant",
 "username":"hotloop","password":"...","useTls":true}
```

- Cổng mặc định là 5432, và bảng là `hotloop_history`. Bảng có thể mang schema (`history.hotloop`), schema đó phải tồn tại.
- Nếu cơ sở dữ liệu có extension TimescaleDB, bảng mà HotLoop tạo là hypertable trên `ts`. Nếu việc biến nó thành hypertable thất bại, bảng vẫn là bảng thường và vẫn nhận mọi số đọc, và nhật ký hệ thống nói vì sao.
- Tài khoản cần kết nối được, tạo bảng lần đầu, và insert vào đó. Bạn có thể tự tạo bảng, với sáu cột ở trên. Tài khoản không cần gì hơn. Tài khoản đọc được bảng mà không insert được là đích đang ngừng. Nó không phải đích từ chối số đọc.
- `useTls` kiểm tra chứng chỉ của máy chủ (`sslmode=verify-full`), còn `insecureSkipVerify` mã hóa mà không kiểm tra (`sslmode=require`). Không có `useTls` thì kết nối không được mã hóa (`sslmode=disable`).
- NaN và vô cực đi vào nguyên trạng, vì `double precision` chứa được chúng.
- Câu lệnh không được chuẩn bị trước, nên PgBouncer ở chế độ transaction đặt trước cơ sở dữ liệu vẫn ổn.

Đây là bảng, nếu bạn thích tự tạo:

```sql
CREATE TABLE hotloop_history (
    ts         timestamptz      NOT NULL,
    device_id  text             NOT NULL,
    tag_name   text             NOT NULL,
    value      double precision,
    string_val text,
    quality    text             NOT NULL,
    PRIMARY KEY (device_id, tag_name, ts)
);
```

## Microsoft SQL Server

```json
{"id":"plant-sql","name":"Plant historian","kind":"sqlserver","address":"sql.plant.local","database":"plant",
 "username":"hotloop","password":"...","useTls":true}
```

- Cổng mặc định là 1433, và bảng là `hotloop_history` trong schema `dbo`. Schema đặt trước (`history.hotloop`) được dùng nguyên như đưa, và phải tồn tại.
- Cơ sở dữ liệu phải tồn tại, vì HotLoop tạo bảng chứ không tạo cơ sở dữ liệu.
- Bảng mà HotLoop tạo có `ts` là `datetime2(6)` và các tên là `nvarchar`. Nó có `value` là `float` và `string_val` là `nvarchar(max)`. Khóa chính là `(device_id, tag_name, ts)`. Khóa đó là lý do tên tag dài tối đa 380 ký tự. HotLoop từ chối tên dài hơn như một số đọc và nói rõ, vì khóa clustered có thể dài 900 byte.
- Tài khoản cần kết nối được, tạo bảng lần đầu, và insert vào đó. Bạn có thể tự tạo bảng, với sáu cột đó. Tài khoản đọc được bảng mà không insert được là đích đang ngừng. Nó không phải đích từ chối số đọc.
- **NaN và vô cực đi vào cùng thời gian và chất lượng của chúng mà không có số.** `float` của SQL Server không chứa được chúng, nên số đọc vẫn có và `value` là NULL.
- SQL Server tự mã hóa đăng nhập, nên mật khẩu không bao giờ đi qua ở dạng thường. `useTls` mã hóa cả số đọc và kiểm tra chứng chỉ của máy chủ. `insecureSkipVerify` mã hóa mà không kiểm tra.
- Số đọc đã có thì bị bỏ qua, nên gửi hai lần là một hàng.

Đây là bảng, nếu bạn thích tự tạo:

```sql
CREATE TABLE dbo.hotloop_history (
    ts         datetime2(6)  NOT NULL,
    device_id  nvarchar(64)  NOT NULL,
    tag_name   nvarchar(380) NOT NULL,
    value      float         NULL,
    string_val nvarchar(max) NULL,
    quality    varchar(16)   NOT NULL,
    CONSTRAINT PK_hotloop_history PRIMARY KEY CLUSTERED (device_id, tag_name, ts)
);
```

## MySQL và MariaDB

```json
{"id":"plant-mysql","name":"Plant historian","kind":"mysql","address":"mysql.plant.local","database":"plant",
 "username":"hotloop","password":"...","useTls":true}
```

Một loại phủ cả hai. Chúng nói cùng giao thức và nhận cùng các câu lệnh ở đây, và cả hai đều chạy trong bộ kiểm thử.

- Cổng mặc định là 3306, và bảng là `hotloop_history`. Tên có cơ sở dữ liệu đặt trước (`other.hotloop`) được dùng nguyên như đưa. Cơ sở dữ liệu phải tồn tại, vì HotLoop tạo bảng chứ không tạo cơ sở dữ liệu.
- Bảng mà HotLoop tạo là InnoDB. `ts` là `DATETIME(6)` theo UTC, `value` là `DOUBLE` và `string_val` là `LONGTEXT`. Khóa chính là `(device_id, tag_name, ts)`. Các tên là `utf8mb4_bin`. Tên tag của HotLoop phân biệt chữ hoa thường còn collation mặc định của máy chủ thì không, nên `Temp` và `TEMP` sẽ thành một khóa. Khóa đó là lý do tên tag dài tối đa 512 ký tự. HotLoop từ chối tên dài hơn như một số đọc và nói rõ.
- **INSERT là đặc quyền duy nhất nó cần** khi bảng đã có. Thêm CREATE lần đầu nếu bạn muốn HotLoop tạo bảng. HotLoop không đọc bảng, và không dùng `ON DUPLICATE KEY UPDATE`, vốn cũng đòi UPDATE. Số đọc đã có là bản trùng trên khóa chính, và HotLoop bỏ qua nó.
- **NaN và vô cực đi vào cùng thời gian và chất lượng của chúng mà không có số.** `DOUBLE` không chứa được chúng, nên `value` là NULL.
- Bản trùng trên chỉ mục duy nhất khác mà ai đó thêm không phải cùng một số đọc. HotLoop từ chối nó và nói rõ, như ràng buộc check.
- `useTls` mã hóa và kiểm tra chứng chỉ của máy chủ, còn `insecureSkipVerify` mã hóa mà không kiểm tra. Không có `useTls` mật khẩu vẫn không đi qua ở dạng thường. Đăng nhập mặc định của MySQL 8 gửi nó được mã hóa bằng khóa của máy chủ. Tuy vậy ai đứng giữa cũng có thể đánh tráo khóa đó. Hãy dùng `useTls` cho bất cứ gì không nằm trên dây riêng của nhà máy.

Đây là bảng, nếu bạn thích tự tạo:

```sql
CREATE TABLE hotloop_history (
    ts         DATETIME(6)  NOT NULL,
    device_id  VARCHAR(64)  CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL,
    tag_name   VARCHAR(512) CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL,
    value      DOUBLE       NULL,
    string_val LONGTEXT     CHARACTER SET utf8mb4 NULL,
    quality    VARCHAR(16)  NOT NULL,
    PRIMARY KEY (device_id, tag_name, ts)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
```

## InfluxDB 2 và 3

```json
{"id":"plant-influx","name":"Plant historian","kind":"influxdb","address":"influx.plant.local:8086",
 "org":"plant","database":"hotloop","password":"<an API token>","useTls":true}
```

Một đích nói chuyện với InfluxDB 2 và InfluxDB 3, qua HTTP thuần (`/api/v2/write`, line protocol, dấu thời gian micro giây). Cả hai đều trả lời nó, nên không có trình điều khiển nào phải ghim và không gì phải chọn.

- Cổng mặc định là 8086, của InfluxDB 2. InfluxDB 3 lắng nghe ở 8181 trừ khi bạn đổi, nên hãy đưa cổng.
- `database` là bucket. `org` là tổ chức của InfluxDB 2, và InfluxDB 2 cần một cái. Không có nó mọi lệnh ghi là 400 nói rõ điều đó, và đích ngừng với thông điệp ấy. InfluxDB 3 không có tổ chức, nên bỏ qua.
- `password` là API token, và nó cần quyền ghi trên bucket (InfluxDB 2) hoặc trên cơ sở dữ liệu (InfluxDB 3). HotLoop không tạo bucket. Bucket không có là 404, nghĩa là đích ngừng chứ không phải số đọc bị từ chối. InfluxDB 3 tạo cơ sở dữ liệu khi có thứ ghi vào.
- `table` là measurement, `hotloop_history` trừ khi bạn nói khác.
- Một số đọc là một điểm. Thiết bị và tag là các tag, nên mỗi tag của HotLoop là một chuỗi. Số (`value`) hoặc văn bản (`string_val`) và chất lượng (`quality`) là các trường. Gửi một số đọc hai lần thì nó ghi đè chính nó.
- **NaN và vô cực đi vào cùng thời gian và chất lượng của chúng mà không có trường `value`.** Line protocol không ghi được chúng.
- InfluxDB giữ kiểu của một trường vĩnh viễn (theo shard ở bản 2, theo cột ở bản 3). Giả sử thứ khác đã ghi số vào `string_val` hoặc văn bản vào `value`. Khi đó số đọc của HotLoop thuộc loại kia bị từ chối, được đếm và nêu tên trong nhật ký hệ thống. Phần còn lại vào bình thường.
- 401 hoặc 403 là đích ngừng chứ không phải từ chối. Nó nghĩa là token mà HotLoop không biết, hoặc không ghi được. HotLoop không bỏ gì, và số đọc vào ngay khi token đúng.
- `useTls` chuyển sang `https` và kiểm tra chứng chỉ, còn `insecureSkipVerify` không kiểm tra.

### Từ chart

Một bản triển khai có thể nêu tên InfluxDB của nó, để không ai phải thêm nó trong Settings. Trong chart đó là `historian.influx`: `address` (host:port), `database` (bucket), `org`, và `existingSecret` giữ API token. Nó bật theo mặc định và chờ một địa chỉ, như bộ xuất bản edge chờ một broker. Khi khởi động HotLoop tạo một đích có tên `historian.influx.id`. Đó là `influxdb` trừ khi bạn đổi. Nếu đích đã có, HotLoop cập nhật nó.

Chart sở hữu những gì nó nêu: địa chỉ, bucket, tổ chức và token. Đích mà ai đó đã tắt trong Settings vẫn tắt. Unified namespace starter của EmberNET App Store điền những thứ này. Nó dùng InfluxDB mà nó cài cạnh HotLoop và Grafana, để lịch sử rơi vào nơi Grafana đọc.

## Kafka API (luồng sự kiện)

Đích Kafka là một luồng chứ không phải cơ sở dữ liệu. Mọi số đọc mà historian giữ đều đến một topic Kafka. Cho nó topic thứ hai, và mọi dòng mà HotLoop ghi vào nhật ký hệ thống của nó cũng đến đó. Điều đó gồm báo động, thiết bị lên xuống và thay đổi cấu hình. Nó nói Kafka API, nên Apache Kafka, Redpanda và mọi thứ khác trả lời giao thức đó đều nhận được. Nó dùng cùng hàng đợi và cùng việc bù từ lịch sử của chính HotLoop như mọi đích khác. Nó cũng hứa như vậy: broker đang ngừng không làm chậm gì.

```json
{"id":"plant-stream","name":"Plant event stream","kind":"kafka","address":"kafka1.plant.local:9093,kafka2.plant.local:9093",
 "table":"hotloop.tags","username":"hotloop","password":"...","useTls":true,
 "options":{"sasl":"scram-sha-512","caCert":"-----BEGIN CERTIFICATE-----...","eventsTopic":"hotloop.events"}}
```

- `address` là danh sách broker, phân cách bằng dấu phẩy, cổng 9092 nếu không nêu. Một cái là đủ để bắt đầu, vì broker cho biết các cái còn lại ở đâu.
- `table` là topic cho số đọc (`hotloop.tags` trừ khi bạn nói khác). `options.eventsTopic` là topic cho sự kiện. Nó là `hotloop.events` khi bạn thêm đích từ biểu mẫu hoặc bỏ nó khỏi lệnh gọi API. Nó rỗng nếu không có sự kiện. Hai topic không thể là một.
- HotLoop tạo các topic nếu chúng chưa có, với partition và nhân bản mặc định của chính broker. Tài khoản không tạo được chúng là đích ngừng với lý do của broker. Hãy tạo topic trước nếu của bạn không tạo được.
- `options.sasl` là `scram-sha-512`, `scram-sha-256` hoặc `plain`, với `username` và `password`. PLAIN gửi mật khẩu nguyên trạng, nên HotLoop từ chối nó khi không có `useTls`. Tài khoản mà broker từ chối là **ngừng**, với "the broker refused the login" trong trạng thái. Nó không bao giờ là "refusing readings".
- `useTls` kiểm tra chứng chỉ của broker, và chứng chỉ từ CA của riêng bạn đặt trong `options.caCert` dưới dạng PEM. `insecureSkipVerify` mã hóa mà không kiểm tra.
- Mutual TLS, Kerberos, OAuth và schema registry được thiết lập theo cùng cách, trong các mục bên dưới.

### Đăng nhập

Mọi thứ ở đây nằm trên cùng biểu mẫu với phần còn lại (Settings, Historian targets), và trong cùng phần thân API. HotLoop ghi secret và không bao giờ đọc lại, và API cho biết cái nào đã lưu (`secretsSet`). Secret bị bỏ khỏi một lần cập nhật giữ nguyên, và `""` xóa nó. HotLoop niêm phong chúng bằng khóa trong `HOTLOOP_SECRET_KEY_FILE`, như mật khẩu.

**Mutual TLS.** Dùng cho broker yêu cầu mọi client có chứng chỉ (`ssl.client.auth=required`). Đặt chứng chỉ client, và chuỗi phía sau nếu có, trong `options.clientCert` dưới dạng PEM. Đặt khóa của nó trong `secrets.clientKey`. Nó dùng được có hoặc không có đăng nhập SASL bên trên, và cần `useTls`. Broker cần chứng chỉ mà không nhận được là **ngừng**, với lời riêng của nó (`tls: certificate required`).

```json
{"kind":"kafka","address":"kafka.plant.local:9095","useTls":true,
 "options":{"caCert":"-----BEGIN CERTIFICATE-----...","clientCert":"-----BEGIN CERTIFICATE-----..."},
 "secrets":{"clientKey":"-----BEGIN PRIVATE KEY-----..."}}
```

**Kerberos (SASL/GSSAPI).** `options.sasl` là `gssapi`. `username` là principal, `user` hoặc `user@REALM`. Đặt realm trong `options.kerberosRealm` (hoặc viết nó trong principal) và KDC trong `options.kerberosKdc`, `host` hoặc `host:port` (88 nếu không chỉ định), và HotLoop ghi `krb5.conf`; hoặc dán nguyên một `krb5.conf` của riêng bạn vào `options.kerberosConfig`, cái này được ưu tiên. Tên dịch vụ của broker là `kafka` trừ khi `options.kerberosService` nói khác, và vé mà HotLoop xin là `service/broker-host`, với host đúng như broker công bố. Đăng nhập bằng `password`, hoặc bằng keytab trong `secrets.keytab` (tệp keytab, base64). Nó hoạt động qua TLS (`SASL_SSL`) và không có (`SASL_PLAINTEXT`). Một KDC từ chối principal làm đích **down**, kèm lý do của KDC.

```json
{"kind":"kafka","address":"kafka.plant.local:9093","username":"hotloop","useTls":true,
 "options":{"sasl":"gssapi","kerberosRealm":"PLANT.EXAMPLE","kerberosKdc":"kdc.plant.local"},
 "secrets":{"keytab":"BQIAAAA..."}}
```

**OAuth (SASL/OAUTHBEARER).** Đặt `options.sasl` là `oauthbearer`. HotLoop là client của nhà cung cấp danh tính của bạn, và bất cứ thứ gì có client credentials grant đều dùng được (Keycloak, Entra ID, Okta). `username` là client id và `options.oauthTokenUrl` là endpoint token. `secrets.oauthSecret` là client secret, và `options.oauthScope` là scope tùy chọn. HotLoop lấy một token khi kết nối đăng nhập và giữ cho đến khi sắp hết hạn. Nó cần `useTls`, vì bearer token tốt như mật khẩu với bất cứ ai đọc được nó. Secret mà nhà cung cấp danh tính từ chối là **ngừng** kèm câu trả lời của nó. Token mà broker không chấp nhận là việc của broker.

```json
{"kind":"kafka","address":"kafka.plant.local:9096","username":"hotloop-kafka","useTls":true,
 "options":{"sasl":"oauthbearer","oauthTokenUrl":"https://idp.plant.local/realms/plant/protocol/openid-connect/token"},
 "secrets":{"oauthSecret":"..."}}
```

### Ghi qua một schema registry

Đặt `options.registryUrl` và các bản ghi mang schema của chúng theo số, như cách các bộ tuần tự hóa của Confluent ghi, nên chính các consumer của Confluent, ksqlDB, Flink, Spark và kcat đọc chúng mà không cần mã của chúng tôi. Nó hoạt động với mọi registry nói API REST của Confluent: Confluent Schema Registry, Apicurio Registry (địa chỉ `/apis/ccompat/v7` của nó), Karapace, registry của Redpanda.

- `options.registryFormat` là `avro` (mặc định khi đã có URL registry), `json` (JSON Schema) hoặc `protobuf`.
- `options.registryUser` và `secrets.registryPassword` là đăng nhập cơ bản của registry, khi nó có.
- HotLoop đăng ký schema của nó dưới `<topic>-value` (cách đặt tên subject mặc định của registry) mỗi lần đích kết nối. Đăng ký những gì registry đã có thì không làm gì. Nếu subject giữ một schema mà cái này xung đột, đích **ngừng** với lời của registry. Nó không ghi bản ghi mà không ai đọc được.
- Với `https`, `caCert` và `insecureSkipVerify` của đích cũng áp dụng cho registry.

Giá trị của mỗi bản ghi là định dạng truyền: byte `0`, id schema 4 byte từ registry (big endian), với Protobuf là chỉ mục thông điệp `0`, rồi đến phần tải: Avro nhị phân, Protobuf hoặc, với JSON Schema, cùng JSON như ở trên. Khóa vẫn là `deviceId/tag`. `content-type` ghi `application/avro`, `application/x-protobuf` hoặc `application/json`.

Các schema nói điều giống như JSON, từng trường một. Một giá trị đọc gồm `ts` (`timestamp-micros` trong Avro, `ts_micros` trong Protobuf, một chuỗi ngày giờ trong JSON Schema), `deviceId`, `tag`, `value` (nullable), `text` (nullable), `nonFinite`, `quality` và `unit`; một sự kiện gồm `at`, `severity`, `category`, `subject`, `actor`, `message` và `detail`, là JSON mà dòng đó mang dưới dạng văn bản trong Avro và Protobuf. Một trường chỉ được thêm vào, kèm giá trị mặc định, nên một registry đặt ở chế độ tương thích ngược vẫn tiếp tục nhận chúng.

Avro là bộ mã hóa riêng của HotLoop trên nền [hamba/avro](https://github.com/hamba/avro) (MIT); Protobuf được ghi bằng cách mã hóa truyền của thư viện protobuf của Go.

**Thứ đến topic số đọc.** HotLoop ghi một đối tượng JSON cho mỗi số đọc. Khóa là `deviceId/tag`, nên các số đọc của một tag giữ thứ tự trên một partition:

```json
{"ts":"2026-10-31T12:00:00.123456Z","deviceId":"press-01","tag":"Zone1_Temp","value":21.5,"quality":"good","unit":"°C"}
{"ts":"2026-10-31T12:00:00Z","deviceId":"press-01","tag":"Program","value":null,"text":"Grade A","quality":"good"}
{"ts":"2026-10-31T12:00:00Z","deviceId":"press-01","tag":"Speed","value":null,"nonFinite":"NaN","quality":"bad"}
```

Số là `value`, và văn bản là `text` với `value` null. JSON không mang được NaN hay vô cực, nên chúng nói `nonFinite` (`NaN`, `+Inf`, `-Inf`) và `value` là null. HotLoop chỉ thêm trường vào đây và không bao giờ đổi một trường. Header là `hotloop-type: reading` và `content-type: application/json`. Dấu thời gian của chính bản ghi là lúc nó được tạo, và thời điểm của số đọc là `ts`.

**Thứ đến topic sự kiện.** HotLoop ghi một đối tượng JSON cho mỗi dòng nhật ký hệ thống. Khóa là chủ thể của nó, hoặc danh mục khi không có, và header là `hotloop-type: event`:

```json
{"at":"2026-10-31T12:00:00.456Z","severity":"warning","category":"alarm","subject":"press-01/Zone1_Temp",
 "actor":"system","message":"Zone 1 is over 250","detail":{"limit":250,"value":251.5}}
```

`detail` là JSON mà dòng mang theo, dưới dạng JSON, hoặc văn bản khi nó không phải JSON. HotLoop bỏ các dòng về chính các đích historian, vì broker đang ngừng sẽ báo chính nó ngừng cho chính nó.

**Số đọc là ít nhất một lần, và sự kiện là cố gắng hết sức.**

- Số đọc: mọi replica đồng bộ của broker xác nhận việc giao. Việc bù sau sự cố chồng lên những gì đã đi trước đó, nên một số đọc có thể đến hai lần. `deviceId`, `tag` và `ts` nêu tên bản trùng, và bên tiêu thụ quan tâm sẽ bỏ bản lặp. Số đọc không bao giờ đến broker là món nợ và được gửi từ lịch sử của chính HotLoop, như với cơ sở dữ liệu.
- Sự kiện là luồng trực tiếp, không có lịch sử để bù. Sự kiện được tạo khi broker vắng mặt, hoặc vượt quá bộ đệm đầy, bị mất. Trạng thái của đích đếm nó (`eventsLost`), và thẻ Settings nói vậy.
- Broker biến mất giữa lúc ghi làm đích **ngừng** trong vòng 25 giây. Các số đọc trong lần ghi đó là món nợ. franz-go nếu không sẽ chờ mãi một lần ghi mà nó không chứng minh được là chưa tới nơi. HotLoop để nó bỏ cuộc, và đó là lý do bản trùng có thể xảy ra.
- Số đọc lớn hơn một thông điệp có thể là số đọc mà broker sẽ không bao giờ nhận. HotLoop tự từ chối nó, đếm nó và nêu tên nó trong nhật ký hệ thống. Phần còn lại của lô vẫn đi.

## Azure Event Hubs và Microsoft Fabric

Gửi số đọc tới Azure Event Hubs, hoặc tới Microsoft Fabric Eventstream qua custom endpoint của nó. Cả hai trả lời trên Kafka API ở cổng 9093. Chúng là hai loại, `eventhubs` và `fabric`. Mọi điều ở trên đều áp dụng cho chúng. JSON trên topic, hàng đợi, việc bù và lời hứa ít nhất một lần đều giống nhau. Thứ chúng cố định giúp bạn là đăng nhập.

```json
{"id":"cloud","name":"Plant to Azure","kind":"eventhubs",
 "password":"Endpoint=sb://plant.servicebus.windows.net/;SharedAccessKeyName=send;SharedAccessKey=...;EntityPath=press-line"}
```

- Mật khẩu là **connection string** mà Azure cấp cho event hub. Nó nằm ở Settings, Shared access policies. Với Fabric, đó là custom endpoint của Eventstream, tab Kafka. HotLoop đọc namespace từ `Endpoint=` và hub từ `EntityPath=`, nên chuỗi đó một mình là một đích hoàn chỉnh. Hãy đưa cả `address` (`name.servicebus.windows.net`) và `table` (hub) khi chuỗi là của namespace. Nó không có `EntityPath`.
- TLS bật, đăng nhập là SASL PLAIN với người dùng `$ConnectionString`, và cổng là 9093. Không điều nào trong đó đổi được ở các loại này, và `insecureSkipVerify` bị bỏ qua.
- **Event hub phải tồn tại.** Azure không tạo một cái khi client Kafka yêu cầu, nên HotLoop không thử. Hub không có là đích ngừng, với "there is no event hub named ...". Nó tự kết nối khi hub được tạo.
- Luồng nhật ký hệ thống (`eventsTopic`) tắt trừ khi bạn đặt nó qua API tới hub thứ hai mà bạn đã tạo.
- Producer yêu cầu mọi replica xác nhận. Nó không yêu cầu ghi idempotent. Lần thử lại có thể đến hai lần, điều mà luồng đã nói: `deviceId`, `tag` và `ts` nêu tên nó.
- Một shared access policy có **Send** là đủ. Namespace ở bậc Basic hoàn toàn không có endpoint Kafka (giới hạn của Azure), nên hãy dùng Standard trở lên.

**Đã kiểm chứng:** đăng nhập, connection string, hub bị thiếu và hợp đồng đích, với Apache Kafka 4.4.0. Hợp đồng phủ sự cố, khởi động lại, broker treo và lưu giữ. Broker chạy với TLS, đăng nhập `$ConnectionString` và tự tạo topic tắt. **Tiếp theo:** chạy cùng hợp đồng trên namespace Azure Event Hubs và Fabric Eventstream.

## Amazon S3 và các kho tương thích S3

Bạn có thể ghi số đọc dưới dạng đối tượng vào Amazon S3 hoặc bất cứ thứ gì nói API của nó. Điều đó gồm Garage (kho mà chính EmberNET chạy), MinIO, Ceph, Wasabi và Cloudflare R2. Mỗi lô là một đối tượng JSON phân cách bằng dòng mới, mỗi dòng một số đọc. Đó là cùng JSON mà loại Kafka đặt lên topic (xem ở trên). Vì vậy cái đọc được loại này cũng đọc được loại kia, và Athena, Fabric, Spark và DuckDB đều đọc nó nguyên trạng.

```json
{"id":"archive","name":"Plant archive","kind":"s3","address":"","database":"plant-archive","table":"hotloop",
 "username":"AKIA...","password":"<secret access key>","options":{"region":"us-east-2"}}
```

- `address` là endpoint. Để trống nghĩa là Amazon S3 ở `options.region` (`s3.us-east-2.amazonaws.com`, qua TLS). Kho của riêng bạn là `host:port`, với `useTls` bật hoặc tắt như nó được thiết lập. Endpoint riêng của Amazon đặt bucket trong tên host. Mọi endpoint khác đặt nó trong đường dẫn, là điều Garage và MinIO cần.
- `database` là bucket và `table` là thư mục trong đó (`hotloop` trừ khi bạn nói khác). Bucket phải tồn tại, vì HotLoop không tạo cái nào.
- `username` là access key id và `password` là secret access key. Khóa cần `s3:PutObject` và `s3:ListBucket`, vì HotLoop nhìn vào bucket khi kết nối, và ghi.
- `options.region` là vùng mà yêu cầu được ký cho, `us-east-1` trừ khi bạn nói khác. Garage chỉ trả lời vùng mà nó được thiết lập, và nói vậy.
- CA của kho có chứng chỉ riêng đặt trong `options.caCert`, như với Kafka.

**Khóa trông như thế nào:** `hotloop/dt=2026-12-06/hh=14/20261206T143000.123456Z-1a2b3c4d.jsonl`. Thư mục và giờ là của số đọc đầu tiên trong lô (UTC). Phần đuôi là tám chữ số hex từ hash của chính lô. Cùng một lô gửi hai lần là cùng khóa và tự thay chính nó. Việc bù sau sự cố chồng lên những gì đã đi trực tiếp. Lô chỉ chồng lên là đối tượng khác, nên luồng là ít nhất một lần, như loại Kafka. `deviceId`, `tag` và `ts` nêu tên bản trùng. Các thư mục `dt=` và `hh=` là thứ mà Athena và Spark đọc làm partition.

Khóa sai là đích ngừng. Secret sai, vùng sai và bucket không có cũng vậy. Trạng thái cho biết S3 đã nói gì. Không có SDK Amazon nào trong HotLoop. HotLoop tự ký các yêu cầu bằng Signature Version 4, và bài kiểm thử của nó giữ bộ ký theo các ví dụ đã giải của chính Amazon.

**Đã kiểm chứng:** toàn bộ hợp đồng đích, các lần từ chối đăng nhập và vùng, và mọi đối tượng được đọc lại, với Garage 2.4.1. Hợp đồng phủ sự cố, khởi động lại, kho treo và lưu giữ. Bộ ký được kiểm tra với hai ví dụ trong tài liệu của Amazon. **Tiếp theo:** chạy cùng hợp đồng với chính Amazon S3.

HotLoop nói API Kafka qua [franz-go](https://github.com/twmb/franz-go) (BSD-3-Clause), với gói Kerberos của nó trên [gokrb5](https://github.com/jcmturner/gokrb5) (giấy phép cho phép rộng rãi) và golang.org/x/oauth2 (BSD-3-Clause) cho token OAuth, tất cả được ghi nhận trong `NOTICE`. Nó làm tệp nhị phân tăng thêm khoảng 5 MiB.

## Nó đã được chạy với những gì

Mọi loại đích đều đã được chạy với cơ sở dữ liệu hoặc broker thật, qua một sự cố thật sự bị cắt rồi khôi phục: đích cuối cùng giữ đúng những gì HotLoop giữ, khởi động lại trong lúc đích ngừng sẽ bắt kịp ở lần khởi động sau, và một đích bị treo không giữ chân việc thăm dò lẫn historian tích hợp.

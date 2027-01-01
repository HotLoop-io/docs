---
title: "历史数据库目标"
description: "HotLoop 保存的每一条读数，也可以同时写入工厂自己的 PostgreSQL、TimescaleDB、SQL Server、InfluxDB、MySQL 或 MariaDB。"
---

HotLoop 保存自己的历史记录，这一点不会变。但工厂本来就有数据库。IT 部门给它做备份、打补丁、接入 Power BI，审计时也由他们负责，没有人会为了看一条趋势就改用我们的。所以 HotLoop 把历史同时写进他们的数据库。

内置历史库保存的每一条读数都会发往每一个目标：同样的读数，经过同样的死区，带着同样的质量。不多也不少。从目标画出的趋势和在 HotLoop 里画出的趋势一致，因为它们是同样的行。

目标在 HotLoop IoT、Edge 和 Gateway 中提供。Relay 不提供：它没有自己的历史可用来让目标追平，而中继的全部工作就是把读数送到 Gateway，由 Gateway 写到任何地方。

HotLoop 可以写入的数据库：

| 类型 | 已验证的版本 | <span class="sr-only">详情</span> |
|---|---|---|
| PostgreSQL 和 TimescaleDB | PostgreSQL 16 搭配 TimescaleDB 2.30 | [见下文](#postgresql-和-timescaledb) |
| Microsoft SQL Server | SQL Server 2025 CU9 | [见下文](#microsoft-sql-server) |
| InfluxDB 2 和 3 | InfluxDB 2.9.1 和 InfluxDB 3 Core 3.12.0 | [见下文](#influxdb-2-和-3) |
| MySQL 和 MariaDB | MySQL 26.7.0 和 MariaDB 13.0.2 | [见下文](#mysql-和-mariadb) |
| Kafka API（事件流） | Apache Kafka 4.4.0 和 Redpanda 26.2.6；在 Apache Kafka 4.4.0 上支持双向 TLS、Kerberos、OAuth 以及 Avro、JSON Schema 和 Protobuf 注册表 | [见下文](#kafka-api事件流) |
| Amazon S3 和兼容 S3 的存储 | Garage 2.4.1（在其自有区域中签名）；Amazon S3 本身是接下来的一步 | [见下文](#amazon-s3-和兼容-s3-的存储) |
| Azure Event Hubs 和 Microsoft Fabric Eventstream | Apache Kafka 4.4.0，使用这些服务的登录方式；Azure 服务本身是接下来的一步 | [见下文](#azure-event-hubs-和-microsoft-fabric) |

## 添加目标

**设置、历史数据库目标、添加目标**，或者 `POST /api/historian/targets`（参见 [HTTP API](/zh-hans/iot/api/#历史库目标)）。仅限管理员，因为目标是工厂数据的去向，而决定去向是管理员的职责。凡是能读取设置的人，都能看到这些目标以及每个目标的运行情况。

一个目标由类型、地址（`host` 或 `host:port`）、数据库、表和登录账号组成。密码使用与设备凭据相同的密钥加密保存（`HOTLOOP_SECRET_KEY_FILE`，参见[备份与恢复](/zh-hans/iot/backup/)），并且不会再从 API 中返回。没有密钥时，带密码的目标会被拒绝：备份里出现明文的数据库登录信息，正是这个密钥要防止的。

如果表不存在，HotLoop 会创建它。如果表已存在但不是 HotLoop 创建的（没有下面的六列），目标会处于停止状态，并说明缺少哪些列，而不是逐条拒绝每一条读数。

## 检查落入目标表的数据

与 HotLoop 自身历史相同的六列，所以为一方写的查询也能读取另一方：

| 列 | <span class="sr-only">详情</span> |
|---|---|
| `ts` | 读数的采集时间，UTC，精确到微秒 |
| `device_id` | 设备 |
| `tag_name` | 变量 |
| `value` | 数值，文本读数时为空 |
| `string_val` | 文本，数值读数时为空 |
| `quality` | `good`、`bad` 或 `uncertain` |

主键是 `(device_id, tag_name, ts)`，设备和变量在前，因为趋势查询的是一个变量随时间的变化。这个主键也是同一条读数发送两次没有影响的原因：它还是一行。

## 目标宕机时读数会怎样

这是最重要的部分，所以下面准确说明会发生什么。

**轮询从不等待它。** 读数通过内存中的队列送往目标，队列大小与内置历史库的相同（`HOTLOOP_HISTORIAN_QUEUE_SIZE`）。交出一条读数从不阻塞。队列满时会丢弃最旧的读数来腾出空间，与内置历史库遵循同一规则，原因也相同：在有内存限制的 pod 上，无上限的队列会以 OOM kill 收场，到那时积压数据、实时数据和进程就都丢了。目标位于吞掉所有数据包的防火墙之后，经测试也不会拖住任何东西：不影响轮询，不影响内置历史库，也不影响关机。

**恢复后会追平。** 队列中等待的先发送。队列不得不丢弃的随后发送，取自 HotLoop 自己的历史，那里已经有这些读数。磁盘上没有需要估算大小或被填满的第二份副本，追平的有效期取决于 HotLoop 保留历史的时间（`HOTLOOP_HISTORIAN_RETENTION_DAYS`，未修改时为 90 天），而不是某个缓冲区能撑多久。

**中途重启不会遗忘。** 目标所欠的是写在它那一行里的一段时间范围，而不是内存里的一堆读数。正常停止时会准确记下所欠的内容。崩溃时做不到，所以目标一旦停止或开始丢弃，HotLoop 就记下起点，终点保持开放。下次启动会从那里发送全部内容。

**无法发送的内容会明确说出来。** 有两种情况无法追平，都会写入系统日志，并注明数量和采集时间：

- 目标恢复时已经超出 HotLoop 自身保留期的读数。它们在 HotLoop 里也没有了。日志会给出准确的范围。
- 目标数据库直接拒绝的读数：列放不下的值，或者有人加在表上的 check 约束。批次会被拆分，直到找出它不接受的读数，所以一条坏读数永远不会拖住其余读数，这些读数会被计为已拒绝。这一提示每分钟最多一次，因为数据库放不下的变量在每次轮询时都会被拒绝。

完全不让 HotLoop 进入的数据库（密码错误、没有插入权限、表缺少列）属于**停止**，绝不是“拒绝”。读数会等待，有人修复的那一刻它们就写入。只有针对读数本身的拒绝才会被放弃。

每一步都会写入系统日志，主题为 `historian/<id>`：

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

设置卡片会实时显示同样的信息：状态（`writing`、`catching up`、`down`、`off`）、停止的原因、有多少在等待，以及还欠多少。

追平会落后于所欠的最新读数一分钟，并等待内置历史库跟上，因为仍在那个队列里的读数还没有进入数据库。越过它去读，会让它被永久跳过。

## 关闭、修改或移除目标

关闭后，目标什么也收不到，关闭期间也不欠任何内容。已经欠下的仍然欠着。修改（新密码、新地址）会用新设置让它重新开始，已经欠下的仍然欠着。删除则会忘掉它所欠的内容。它已有的数据仍留在它的数据库里。

只有提供界面的那个 HotLoop 才会写入目标。旁边运行的 `--mcp-stdio` 辅助进程不写，否则所有内容都会发出两次。

## PostgreSQL 和 TimescaleDB

```json
{"id":"plant-pg","name":"Plant historian","kind":"postgres","address":"db.plant.local","database":"plant",
 "username":"hotloop","password":"...","useTls":true}
```

- 端口默认为 5432。表默认为 `hotloop_history`，可以带 schema(`history.hotloop`)。schema 必须已存在。
- 如果数据库有 TimescaleDB 扩展，HotLoop 创建的表是基于 `ts` 的 hypertable。如果转换失败，表保持普通表，仍然接收每一条读数，系统日志会说明原因。
- 登录账号需要能连接、首次创建表（或者由您按上面的六列自行创建），并向其中插入数据。不需要其他权限。能读表但不能插入的登录账号，是一个停止运行的目标，而不是拒绝读数的目标。
- `useTls` 会校验服务器证书（`sslmode=verify-full`）。`insecureSkipVerify` 加密但不校验（`sslmode=require`）。不使用 `useTls` 时连接不加密（`sslmode=disable`）。
- NaN 和无穷大按原样写入：`double precision` 可以保存它们。
- 语句不做预编译，因此在数据库前面放一个事务模式的 PgBouncer 没有问题。

如果您想自己建表：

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

- 端口默认为 1433，表默认为 `dbo` schema 中的 `hotloop_history`。前面带的 schema(`history.hotloop`)按给定值使用，且必须已存在。
- 数据库必须已存在。HotLoop 创建表，不创建数据库。
- HotLoop 创建的表中，`ts` 为 `datetime2(6)`，名称为 `nvarchar`，`value` 为 `float`，`string_val` 为 `nvarchar(max)`，主键为 `(device_id, tag_name, ts)`。这个主键决定了变量名最多 380 个字符，更长的名称会作为读数被拒绝并给出提示：聚集键最大可达 900 字节。
- 登录账号需要能连接、首次创建表（或者由您按这六列自行创建），并向其中插入数据。能读表但不能插入的登录账号，是一个停止运行的目标，而不是拒绝读数的目标。
- **NaN 和无穷大会带着时间和质量写入，但没有数值。** SQL Server 的 `float` 保存不了它们。读数还在，`value` 为 NULL。
- SQL Server 自己会加密登录过程，所以密码从不以明文传输。`useTls` 还会加密读数并校验服务器证书；`insecureSkipVerify` 加密但不校验。
- 已存在的读数会被跳过，所以发送两次仍然只有一行。

如果您想自己建表：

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

## MySQL 和 MariaDB

```json
{"id":"plant-mysql","name":"Plant historian","kind":"mysql","address":"mysql.plant.local","database":"plant",
 "username":"hotloop","password":"...","useTls":true}
```

两者是同一种类型：它们使用相同的协议，在这里接受相同的语句，并且都在测试套件中运行。

- 端口默认为 3306，表默认为 `hotloop_history`。前面带数据库的名称（`other.hotloop`）按给定值使用。数据库必须已存在；HotLoop 创建表，不创建数据库。
- HotLoop 创建的表使用 InnoDB，`ts` 为 UTC 的 `DATETIME(6)`，`value` 为 `DOUBLE`，`string_val` 为 `LONGTEXT`，主键为 `(device_id, tag_name, ts)`。名称使用 `utf8mb4_bin`，因为 HotLoop 的变量名区分大小写，而服务器默认的排序规则不区分：`Temp` 和 `TEMP` 会变成同一个键。这个主键决定了变量名最多 512 个字符，更长的名称会作为读数被拒绝并给出提示。
- **表建好之后，只需要 INSERT 这一项权限**，首次创建时如果希望由 HotLoop 建表，还需要 CREATE。它不读取表，也不使用 `ON DUPLICATE KEY UPDATE`，因为那还会要求 UPDATE：已存在的读数是主键重复，会被跳过。
- **NaN 和无穷大会带着时间和质量写入，但没有数值。** `DOUBLE` 保存不了它们。`value` 为 NULL。
- 别人加的其他唯一索引上的重复，不算同一条读数：它会像 check 约束一样被拒绝并给出提示。
- `useTls` 会加密并校验服务器证书；`insecureSkipVerify` 加密但不校验。不使用 `useTls` 时密码仍不会以明文传输（MySQL 8 的默认登录会用服务器的密钥加密后发送），但中间的人可能替换那个密钥，所以只要不在工厂自己的线路上，就请指定 `useTls`。

如果您想自己建表：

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

## InfluxDB 2 和 3

```json
{"id":"plant-influx","name":"Plant historian","kind":"influxdb","address":"influx.plant.local:8086",
 "org":"plant","database":"hotloop","password":"<an API token>","useTls":true}
```

同一个目标既能对接 InfluxDB 2，也能对接 InfluxDB 3，走的是普通 HTTP（`/api/v2/write`，line protocol，微秒时间戳）。两者都能响应，所以不需要锁定驱动，也没有什么要选的。

- 端口默认为 8086，即 InfluxDB 2 的端口。InfluxDB 3 在未修改时监听 8181，所以请指定端口。
- `database` 是 bucket。`org` 是 InfluxDB 2 的组织，InfluxDB 2 要求有一个：没有它，每次写入都是一个说明此事的 400，目标会带着该消息处于停止状态。InfluxDB 3 没有组织，留空即可。
- `password` 是 API 令牌。它需要对 bucket(InfluxDB 2)或数据库（InfluxDB 3）有写权限。HotLoop 不创建 bucket。bucket 不存在时返回 404，这属于目标停止，而不是读数被拒绝。InfluxDB 3 会在有数据写入时创建数据库。
- `table` 是 measurement，除非另行指定，默认为 `hotloop_history`。
- 一条读数就是一个点。设备和变量是 tag，所以每个 HotLoop 变量就是一个 series。数值（`value`）或文本（`string_val`）和质量（`quality`）是 field。同一条读数发送两次会覆盖自己。
- **NaN 和无穷大会带着时间和质量写入，但没有 `value` 字段。** line protocol 没有办法写入它们。
- InfluxDB 会永久固定字段的类型（2 中按 shard，3 中按列）。如果别的东西已经向 `string_val` 写入了数值，或向 `value` 写入了文本，HotLoop 另一种类型的读数会被拒绝、计数，并在系统日志中点名，其余的照常写入。
- 401 或 403（它不认识的令牌，或没有写权限的令牌）属于目标停止，而不是拒绝：不会丢弃任何数据，令牌一旦正确，读数就会写入。
- `useTls` 切换为 `https` 并校验证书；`insecureSkipVerify` 不校验。

### 通过 chart

部署可以指定自己的 InfluxDB，这样就不用有人去设置里添加。在 chart 中是 `historian.influx`：`address`（host:port）、`database`（bucket）、`org`，以及保存 API 令牌的 `existingSecret`。它默认开启，并像边缘发布器等待 broker 一样等待一个地址。启动时，HotLoop 会创建一个以 `historian.influx.id` 命名的目标。除非您修改，它就是 `influxdb`。如果目标已存在，HotLoop 会更新它。chart 所指定的地址、bucket、组织和令牌归 chart 所有。在设置中被人关闭的目标保持关闭。EmberNET App Store 的 Unified namespace 启动器会填入这些内容。它使用安装在 HotLoop 和 Grafana 旁边的 InfluxDB。这样历史数据就落在 Grafana 读取的地方。

## Kafka API（事件流）

不是数据库，而是一条流。历史库保存的每一条读数都会进入一个 Kafka topic，如果您再给一个 topic，HotLoop 写入自己系统日志的每一行（报警、设备上线下线、配置更改）也会进入。它使用 Kafka API，所以 Apache Kafka、Redpanda 以及任何响应该协议的系统都能接收。同样的队列，同样从 HotLoop 自己的历史追平，同样是“停止运行的 broker 不会拖慢任何东西”，与其他所有目标一样。

```json
{"id":"plant-stream","name":"Plant event stream","kind":"kafka","address":"kafka1.plant.local:9093,kafka2.plant.local:9093",
 "table":"hotloop.tags","username":"hotloop","password":"...","useTls":true,
 "options":{"sasl":"scram-sha-512","caCert":"-----BEGIN CERTIFICATE-----...","eventsTopic":"hotloop.events"}}
```

- `address` 是用逗号分隔的 broker 列表，未指定时端口为 9092。有一个就足以起步：broker 会告知其余的在哪里。
- `table` 是读数的 topic（除非另行指定，默认为 `hotloop.tags`）。`options.eventsTopic` 是事件的 topic，从表单添加目标或在 API 调用中省略时为 `hotloop.events`，留空则不发送事件。两者不能是同一个 topic。
- 如果 topic 不存在，HotLoop 会按 broker 自身默认的分区数和副本数创建。无法创建它们的登录账号会成为带有 broker 原因的停止目标，所以如果您的账号不能创建，请先建好。
- `options.sasl` 是 `scram-sha-512`、`scram-sha-256` 或 `plain`，配合 `username` 和 `password`。PLAIN 会原样发送密码，所以没有 `useTls` 时 HotLoop 会拒绝。被 broker 拒绝的登录属于**停止**，状态里显示“the broker refused the login”，绝不是“拒绝读数”。
- `useTls` 会校验 broker 的证书。如果证书由您自己的 CA 签发，请把 CA 以 PEM 格式放入 `options.caCert`。`insecureSkipVerify` 加密但不校验。
- 双向 TLS、Kerberos、OAuth 和模式注册表也用同样的方式设置，见紧接着的下面几节。

### 登录

这份清单里的一切都和其余设置在同一个表单（设置、历史库目标）以及同一个 API 请求体里。密钥只写入，不会读回：API 会说明哪些已保存（`secretsSet`），更新时省略的密钥保持原样，而 `""` 会把它清掉。它们和密码一样，用 `HOTLOOP_SECRET_KEY_FILE` 里的密钥封存。

**双向 TLS。** 适用于要求每个客户端提供证书的代理（`ssl.client.auth=required`）。把客户端证书及其后面的证书链以 PEM 格式放进 `options.clientCert`，把它的密钥放进 `secrets.clientKey`。无论上面是否叠加 SASL 登录都能工作，并且需要 `useTls`。要求证书却没有收到证书的代理会变成 **down**，并附上代理自己的话（`tls: certificate required`）。

```json
{"kind":"kafka","address":"kafka.plant.local:9095","useTls":true,
 "options":{"caCert":"-----BEGIN CERTIFICATE-----...","clientCert":"-----BEGIN CERTIFICATE-----..."},
 "secrets":{"clientKey":"-----BEGIN PRIVATE KEY-----..."}}
```

**Kerberos（SASL/GSSAPI）。** `options.sasl` 为 `gssapi`。`username` 是主体，`user` 或 `user@REALM`。在 `options.kerberosRealm` 中给出 realm（或直接写进主体），在 `options.kerberosKdc` 中给出 KDC，`host` 或 `host:port`（未给出则为 88），HotLoop 会写出 `krb5.conf`；也可以把你自己的完整 `krb5.conf` 粘贴到 `options.kerberosConfig`，它优先。代理的服务名是 `kafka`，除非 `options.kerberosService` 另有指定，HotLoop 请求的票据是 `service/broker-host`，主机名与代理公布的完全一致。用 `password` 登录，或用 `secrets.keytab`（keytab 文件，base64）中的 keytab 登录。它既能在 TLS（`SASL_SSL`）上工作，也能不用 TLS（`SASL_PLAINTEXT`）。KDC 拒绝该主体时，目标会变成 **down**，并附上 KDC 给出的原因。

```json
{"kind":"kafka","address":"kafka.plant.local:9093","username":"hotloop","useTls":true,
 "options":{"sasl":"gssapi","kerberosRealm":"PLANT.EXAMPLE","kerberosKdc":"kdc.plant.local"},
 "secrets":{"keytab":"BQIAAAA..."}}
```

**OAuth（SASL/OAUTHBEARER）。** `options.sasl` 为 `oauthbearer`。HotLoop 是你的身份提供方（Keycloak、Entra ID、Okta，任何支持客户端凭据授权的系统）的客户端：`username` 是客户端 id，`options.oauthTokenUrl` 是令牌端点，`secrets.oauthSecret` 是客户端密钥，`options.oauthScope` 是可选的范围。连接登录时 HotLoop 获取一个令牌，并保留到它快要过期。它需要 `useTls`，因为对读到它的人来说，持有者令牌和密码一样好用。身份提供方拒绝的密钥会让目标变成 **down**，并附上它的回应；代理不接受的令牌则是代理的事。

```json
{"kind":"kafka","address":"kafka.plant.local:9096","username":"hotloop-kafka","useTls":true,
 "options":{"sasl":"oauthbearer","oauthTokenUrl":"https://idp.plant.local/realms/plant/protocol/openid-connect/token"},
 "secrets":{"oauthSecret":"..."}}
```

### 通过模式注册表写入

给出 `options.registryUrl` 后，记录会按编号携带它们的模式，写法与 Confluent 的序列化器一致，所以 Confluent 自己的消费者、ksqlDB、Flink、Spark 和 kcat 都无需我们的任何代码就能读取。它适用于任何使用 Confluent REST API 的注册表：Confluent Schema Registry、Apicurio Registry（它的 `/apis/ccompat/v7` 地址）、Karapace，以及 Redpanda 自带的。

- `options.registryFormat` 为 `avro`（有注册表 URL 后的默认值）、`json`（JSON Schema）或 `protobuf`。
- `options.registryUser` 和 `secrets.registryPassword` 是注册表的基本登录信息（如果它有的话）。
- 每次目标连接时，HotLoop 都会把它的模式注册到 `<topic>-value`（注册表默认的主题命名）下。注册表里已经有的内容再注册，不会产生任何变化。如果该主题下已有与这个模式不兼容的模式，目标会变成 **down** 并附上注册表的说明，而不是写出没有人能读的记录。
- 使用 `https` 时，目标的 `caCert` 和 `insecureSkipVerify` 同样适用于注册表。

每条记录的值是线路格式：字节 `0`、来自注册表的 4 字节模式 id（大端）、Protobuf 还有消息索引 `0`，然后是载荷：Avro 二进制、Protobuf，或者对 JSON Schema 来说就是上面那份相同的 JSON。键仍是 `deviceId/tag`。`content-type` 是 `application/avro`、`application/x-protobuf` 或 `application/json`。

模式与 JSON 逐字段表达相同的内容。一条读数是 `ts`（Avro 中为 `timestamp-micros`，Protobuf 中为 `ts_micros`，JSON Schema 中为日期时间字符串）、`deviceId`、`tag`、`value`（可为空）、`text`（可为空）、`nonFinite`、`quality` 和 `unit`；一个事件是 `at`、`severity`、`category`、`subject`、`actor`、`message` 和 `detail`，其中最后一个字段就是该行在 Avro 和 Protobuf 中作为文本携带的那段 JSON。字段只会新增，并带默认值，所以设为向后兼容的注册表会一直接受它们。

Avro 是 HotLoop 在 [hamba/avro](https://github.com/hamba/avro)（MIT）之上自己实现的编码器；Protobuf 使用 Go protobuf 库的线路编码写出。

**写入读数 topic 的内容。** 每条读数一个 JSON 对象，键为 `deviceId/tag`，这样同一个变量的读数在一个分区内保持顺序：

```json
{"ts":"2026-10-31T12:00:00.123456Z","deviceId":"press-01","tag":"Zone1_Temp","value":21.5,"quality":"good","unit":"°C"}
{"ts":"2026-10-31T12:00:00Z","deviceId":"press-01","tag":"Program","value":null,"text":"Grade A","quality":"good"}
{"ts":"2026-10-31T12:00:00Z","deviceId":"press-01","tag":"Speed","value":null,"nonFinite":"NaN","quality":"bad"}
```

数值是 `value`；文本是 `text`，此时 `value` 为 null;JSON 无法表示 NaN 或无穷大，所以它们用 `nonFinite` 表示（`NaN`、`+Inf`、`-Inf`），此时 `value` 为 null。这一格式只会增加字段，绝不会修改。消息头：`hotloop-type: reading` 和 `content-type: application/json`。记录自身的时间戳是它生成的时间；读数的时间是 `ts`。

**写入事件 topic 的内容。** 每行系统日志一个 JSON 对象，键为其主题（没有主题时为其类别），`hotloop-type: event`：

```json
{"at":"2026-10-31T12:00:00.456Z","severity":"warning","category":"alarm","subject":"press-01/Zone1_Temp",
 "actor":"system","message":"Zone 1 is over 250","detail":{"limit":250,"value":251.5}}
```

`detail` 是该行携带的 JSON，按 JSON 写入，如果它不是 JSON 则为文本。关于历史库目标本身的日志行会被排除，否则停止运行的 broker 会向它自己报告自己停止了。

**至少送达一次，事件则是尽力而为。**
- 读数：送达由每个同步副本确认，中断后的追平会与已发出的内容重叠，所以一条读数可能到达两次。`deviceId`、`tag` 和 `ts` 可以标识重复项；在意的消费者会丢弃重复的那条。从未到达 broker 的读数属于所欠内容，会像数据库那样从 HotLoop 自己的历史发送。
- 事件是实时的数据流。没有可供追平的事件历史，所以 broker 不在时产生的事件，或缓冲区已满之后产生的事件会丢失，目标的状态会为此计数（`eventsLost`），设置卡片也会显示。
- broker 在写入过程中消失，会在 25 秒内使目标**停止**，该次写入中的读数属于所欠内容。（否则 franz-go 会无限期等待一次它无法证明没有送达的写入；HotLoop 让它放弃，所以可能出现重复。）
- broker 永远不会接收的读数（超过一条消息允许的大小）会被单独拒绝、计数，并在系统日志中点名，同一批次的其余读数照常发出。

## Azure Event Hubs 和 Microsoft Fabric

把读数发送到 Azure Event Hubs，并通过其自定义端点发送到 Microsoft Fabric Eventstream。两者都在 9093 端口的 Kafka API 上应答。它们是两种类型，`eventhubs` 和 `fabric`。上面所说的一切对它们都成立。主题上同样的 JSON、同样的队列、同样的追补、同样的至少一次。它们替你固定下来的是登录方式。

```json
{"id":"cloud","name":"Plant to Azure","kind":"eventhubs",
 "password":"Endpoint=sb://plant.servicebus.windows.net/;SharedAccessKeyName=send;SharedAccessKey=...;EntityPath=press-line"}
```

- 密码是 Azure 为事件中心发放的**连接字符串**。它在 Settings、Shared access policies 下。对于 Fabric，是 Eventstream 的自定义端点，Kafka 选项卡。HotLoop 从 `Endpoint=` 读取命名空间，从 `EntityPath=` 读取中心，所以仅凭这个字符串就是一个完整的目标。当字符串是命名空间级别时，还要给出 `address`（`name.servicebus.windows.net`）和 `table`（中心）。它没有 `EntityPath`。
- TLS 已开启，登录是用户名为 `$ConnectionString` 的 SASL PLAIN，端口是 9093。这些类型上这些都不能更改，`insecureSkipVerify` 会被忽略。
- **事件中心必须已经存在。** Kafka 客户端请求时 Azure 不会创建中心，所以 HotLoop 也不会尝试。中心不存在，目标就处于不可用状态，并提示“there is no event hub named ...”。中心创建后它会自动连上。
- 系统日志推送（`eventsTopic`）默认关闭，除非你通过 API 把它设为你另外创建的第二个中心。
- 生产者要求每个副本确认，并且不要求幂等写入。重试可能会到达两次，流本身已经说明了这一点：`deviceId`、`tag` 和 `ts` 标明了它。
- 带 **Send** 权限的共享访问策略就够了。Basic 层级的命名空间根本没有 Kafka 端点（Azure 的限制）：请使用 Standard 或更高层级。

**已验证：** 登录、连接字符串、缺失的中心，以及目标的全部约定（中断、重启、挂起的 broker、保留）。依据是启用了 TLS、`$ConnectionString` 登录并关闭了主题自动创建的真实 Apache Kafka 4.4.0。**接下来：** 对 Azure Event Hubs 命名空间和 Fabric Eventstream 运行同样的约定。

## Amazon S3 和兼容 S3 的存储

读数以对象形式写入 Amazon S3，或任何兼容其 API 的存储。这包括 Garage（EmberNET 自己运行的存储）、MinIO、Ceph、Wasabi 和 Cloudflare R2。每个批次一个对象，按换行分隔的 JSON，每行一条读数。它与 Kafka 类型放到主题上的 JSON 相同（见上文）。所以能读其中一个的工具也能读另一个。Athena、Fabric、Spark 和 DuckDB 都能原样读取。

```json
{"id":"archive","name":"Plant archive","kind":"s3","address":"","database":"plant-archive","table":"hotloop",
 "username":"AKIA...","password":"<secret access key>","options":{"region":"us-east-2"}}
```

- `address` 是端点。留空表示 `options.region` 中的 Amazon S3（`s3.us-east-2.amazonaws.com`，走 TLS）。你自己的存储是 `host:port`，`useTls` 按其设置开启或关闭。Amazon 自己的端点把存储桶放在主机名里寻址。其他所有端点把它放在路径里，Garage 和 MinIO 要的就是这种。
- `database` 是存储桶，`table` 是其中的文件夹（除非另行指定，否则为 `hotloop`）。存储桶必须已经存在：HotLoop 不会创建。
- `username` 是访问密钥 id，`password` 是秘密访问密钥。密钥需要 `s3:PutObject` 和 `s3:ListBucket`（HotLoop 在连接时查看存储桶，并写入）。
- `options.region` 是请求签名所用的区域，除非另行指定，否则为 `us-east-1`。Garage 只响应它被设置时用的区域，并会说明这一点。
- 带自有证书的存储，其 CA 放在 `options.caCert` 中，与 Kafka 相同。

**键的样子：**`hotloop/dt=2026-12-06/hh=14/20261206T143000.123456Z-1a2b3c4d.jsonl`。文件夹和小时取自该批次的第一条读数（UTC）。结尾是该批次自身哈希的八位十六进制数字。同一批次发送两次得到同一个键，会自行替换。中断后的追补与实时发出的部分重叠。仅仅重叠的批次是另一个对象。所以与 Kafka 类型一样，流是至少一次。`deviceId`、`tag` 和 `ts` 标明重复项。`dt=` 和 `hh=` 文件夹就是 Athena 和 Spark 读作分区的东西。

错误的密钥会让目标处于不可用状态。错误的秘密、错误的区域和不存在的存储桶也一样。状态中会显示 S3 的回应。HotLoop 中没有 Amazon SDK。请求由 HotLoop 自己用 Signature Version 4 签名。测试会对照 Amazon 自己的算例核对签名器。

**已验证：** 目标的全部约定（中断、重启、挂起的存储、保留）、登录和区域拒绝，以及读回的每个对象。依据是 Garage 2.4.1。签名器对照 Amazon 文档中的两个示例检查。**接下来：** 对 Amazon S3 本身运行同样的约定。

HotLoop 通过 [franz-go](https://github.com/twmb/franz-go)（BSD-3-Clause）使用 Kafka API，Kerberos 包基于 [gokrb5](https://github.com/jcmturner/gokrb5)（宽松许可），OAuth 令牌使用 golang.org/x/oauth2（BSD-3-Clause），全部在 `NOTICE` 中注明。它使二进制文件增加了约 5 MiB。

## 它在什么环境下跑过

每一种目标都针对真实的数据库或 broker 运行过，并经历了真正切断再恢复的中断：目标最终持有的内容与 HotLoop 持有的完全一致，目标停止期间重启会在下次启动时追平，而卡住的目标既不会拖住轮询，也不会拖住内置历史库。

---
title: "历史数据库目标"
description: "HotLoop 保存的每一条读数，也可以同时写入工厂自己的 PostgreSQL、TimescaleDB、SQL Server、InfluxDB、MySQL 或 MariaDB。"
---

工厂里本来就有数据库。IT 给它备份、打补丁、接上 Power BI，并在审计时为它负责。HotLoop 也保存自己的历史，这一点不变。没有人应该为了看一条趋势去再采用第二个数据库，所以 HotLoop 也把历史写进您的数据库。

内置历史库保存的每一条读数，都会送到每个目标。它们是同样的读数，经过同样的死区，带着同样的质量。从目标里画出的趋势，与在 HotLoop 里画出的趋势一致，因为它们是同样的行。

目标存在于 HotLoop IoT、Edge 和 Gateway。Relay 没有自己的历史，无法让目标追上。它的全部工作是把读数送到 Gateway，而 Gateway 可以把它们写到任何地方。

HotLoop 写入这些数据库：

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

前往 **Settings、Historian targets、Add a target**，或调用 `POST /api/historian/targets`（见 [HTTP API](/zh-hans/iot/api/#历史库目标)）。只有管理员能添加。目标是工厂数据的去处，决定去哪里是管理员的事。每个能读取设置的人都能看到这些目标，以及每个目标的状态。

一个目标由类型、地址（`host` 或 `host:port`）、数据库、表和登录组成。HotLoop 用与设备凭据相同的密钥（`HOTLOOP_SECRET_KEY_FILE`，见[备份与恢复](/zh-hans/iot/backup/)）封存密码。API 绝不会返回它。没有密钥时，带密码的目标会被拒绝。备份里出现明文的数据库登录，正是这个密钥要阻止的。

表不存在时，HotLoop 会创建。假设表已经存在，而且不是 HotLoop 创建的，所以缺少下面的六列。那么目标会停机，并说明缺少哪些列。这胜过逐条拒绝读数。

## 检查落入目标表的数据

这张表有与 HotLoop 自己的历史相同的六列，所以为一个写的查询也能读另一个：

| 列 | <span class="sr-only">详情</span> |
|---|---|
| `ts` | 读数的采集时间，UTC，精确到微秒 |
| `device_id` | 设备 |
| `tag_name` | 变量 |
| `value` | 数值，文本读数时为空 |
| `string_val` | 文本，数值读数时为空 |
| `quality` | `good`、`bad` 或 `uncertain` |

主键是 `(device_id, tag_name, ts)`。设备和变量在前，因为趋势图问的是某一个变量随时间的变化。这个键也是重复发送一条读数无害的原因：它还是一行。下面的追赶依靠的就是这一点。

## 目标宕机时读数会怎样

目标停机时到底会发生什么，这里讲得一清二楚，因为这是最要紧的部分。

**轮询从不等待目标。**读数经由内存中的队列送往目标，队列大小与内置历史库的一样（`HOTLOOP_HISTORIAN_QUEUE_SIZE`）。交出一条读数从不阻塞。队列满了，就丢掉最旧的读数腾出位置。内置历史库出于同样的原因遵循同样的规则。在有内存限制的 Pod 上，无界队列就是一次 OOM 杀进程。您会失去积压的数据、实时数据和进程。一个位于吞掉所有数据包的防火墙后面的目标，经测试不会拖住任何东西。轮询、内置历史库和关闭都照常进行。

**它恢复后会追赶。**队列里等着的先发出。然后是队列不得不丢掉的读数，从 HotLoop 自己的历史里取出，那里保存着每一条。您不需要在磁盘上规划第二份副本，也不需要填充它。只要 HotLoop 保留它的历史（`HOTLOOP_HISTORIAN_RETENTION_DAYS`，默认 90 天），追赶就有效。

**中途重启也不会忘记。**目标欠下的是写在它那一行里的一个时间范围，不是内存里的一堆读数。正常停止会准确写下所欠的内容。崩溃做不到，所以 HotLoop 在目标停机或开始丢数据的那一刻，写下问题开始的位置，没有终点。下次启动时，从那里起的一切都会送出。

**它会大声说出它发不出去的东西。**有两样东西无法追赶，都会连同数量和时间记入系统日志：

- 等到目标恢复时，已经超过 HotLoop 自身保留期的读数。它们在 HotLoop 里也没有了，日志会写明确切的范围。
- 目标的数据库直接拒绝的读数。例如列放不下的值，或有人给表加的检查约束。HotLoop 会拆分批次，直到找出数据库不收的读数。一条坏读数不会拖住其余的，HotLoop 把这些读数计为被拒绝。它每分钟最多通知一次，因为数据库放不下的变量，每次轮询都会被拒绝。

完全不让 HotLoop 进入的数据库是**停机**，绝不是“拒绝”。这包括密码错误、没有插入权限和缺少列的表。读数会等待，有人修好的那一刻，它们就会写入。只有当拒绝的原因在读数本身时，HotLoop 才会放弃一条读数。

收下连接却始终不回答的数据库也是**停机**，HotLoop 对它最多只保留三次等待中的尝试。状态会说明原因，三次中有一次结束的那一刻，下一次尝试就开始。工厂里的盒子即使遇到一个挂了一整天的数据库，也始终只有三个打开的连接，没有不断增长的堆积。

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

Settings 卡片实时显示同样的信息。它显示状态（`writing`、`catching up`、`down`、`off`）和停机的原因。它显示有多少在等待，以及还欠多少。

追赶会落后于所欠的最新读数一分钟。它也会等内置历史库跟上。还在那个队列里的读数，还不在数据库里。越过它去读，就会把它永远跳过。

## 关闭、更改或移除目标

关闭之后，目标什么都收不到，关闭期间的数据也不算所欠。它之前已经欠下的仍然欠着。更改（新密码、新地址）会以新设置重新启动目标。它所欠的仍然欠着。移除目标会忘记它所欠的，它已经持有的仍留在它的数据库里。

只有提供界面的那个 HotLoop 才会向目标写入。与它并行运行的 `--mcp-stdio` 辅助进程不会，因为那样一切都会发出两次。

## PostgreSQL 和 TimescaleDB

```json
{"id":"plant-pg","name":"Plant historian","kind":"postgres","address":"db.plant.local","database":"plant",
 "username":"hotloop","password":"...","useTls":true}
```

- 端口默认为 5432，表默认为 `hotloop_history`。表名可以带模式（`history.hotloop`），该模式必须存在。
- 如果数据库有 TimescaleDB 扩展，HotLoop 创建的表是以 `ts` 为时间列的超表。即使创建超表失败，表仍是普通表，仍然接收每一条读数，系统日志会说明原因。
- 登录账号需要连接、首次创建表以及向表中插入。您也可以按上面的六列自己创建表。账号不需要更多权限。能读表但不能插入的账号，是一个已停机的目标。它不是拒绝读数的目标。
- `useTls` 会校验服务器证书（`sslmode=verify-full`），而 `insecureSkipVerify` 加密但不校验（`sslmode=require`）。没有 `useTls` 时连接不加密（`sslmode=disable`）。
- NaN 和无穷大按原样写入，因为 `double precision` 能保存它们。
- 语句不做预处理，所以数据库前面放一个事务模式的 PgBouncer 也没有问题。

如果您想自己建表，表结构如下：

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

- 端口默认为 1433，表默认为 `dbo` 模式下的 `hotloop_history`。前面带模式的名称（`history.hotloop`）按原样使用，该模式必须存在。
- 数据库必须存在，因为 HotLoop 创建的是表，不是数据库。
- HotLoop 创建的表，`ts` 是 `datetime2(6)`，名称是 `nvarchar`。`value` 是 `float`，`string_val` 是 `nvarchar(max)`。主键是 `(device_id, tag_name, ts)`。正是这个主键，使变量名最长为 380 个字符。HotLoop 会把更长的名称作为读数拒绝并如实说明，因为聚集键最多 900 字节。
- 登录账号需要连接、首次创建表以及向表中插入。您也可以按那六列自己创建表。能读表但不能插入的账号，是一个已停机的目标。它不是拒绝读数的目标。
- **NaN 和无穷大连同时间和质量一起写入，不带数值。**SQL Server 的 `float` 放不下它们，所以读数在，`value` 为 NULL。
- SQL Server 会加密登录本身，所以密码绝不会明文传输。`useTls` 还会加密读数并校验服务器证书。`insecureSkipVerify` 加密但不校验。
- 已经存在的读数会被跳过，所以同一条发送两次也只有一行。

如果您想自己建表，表结构如下：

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

一种类型涵盖两者。它们说同样的协议，在这里接受同样的语句，两者都在测试套件里运行。

- 端口默认为 3306，表默认为 `hotloop_history`。前面带数据库的名称（`other.hotloop`）按原样使用。数据库必须存在，因为 HotLoop 创建的是表，不是数据库。
- HotLoop 创建的表是 InnoDB。它的 `ts` 是 UTC 的 `DATETIME(6)`，`value` 是 `DOUBLE`，`string_val` 是 `LONGTEXT`。主键是 `(device_id, tag_name, ts)`。名称使用 `utf8mb4_bin`。HotLoop 的变量名区分大小写，而服务器的默认排序规则不区分，`Temp` 和 `TEMP` 会变成同一个键。正是这个键，使变量名最长为 512 个字符。HotLoop 会把更长的名称作为读数拒绝并如实说明。
- **表建好之后，只需要 INSERT 权限。**如果想让 HotLoop 来建表，首次再加上 CREATE。HotLoop 不读表，也不使用 `ON DUPLICATE KEY UPDATE`，因为那还会要求 UPDATE 权限。已经存在的读数就是主键重复，HotLoop 会跳过它。
- **NaN 和无穷大连同时间和质量一起写入，不带数值。**`DOUBLE` 放不下它们，所以 `value` 为 NULL。
- 别人另外加的唯一索引上的重复，不算同一条读数。HotLoop 会像对待检查约束那样拒绝它并如实说明。
- `useTls` 加密并校验服务器证书，而 `insecureSkipVerify` 加密但不校验。没有 `useTls` 时，密码仍不会明文传输。MySQL 8 的默认登录用服务器的密钥加密后发送。不过中间人可以调换那把密钥，所以凡是不在工厂自己线路上的连接，都请设置 `useTls`。

如果您想自己建表，表结构如下：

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

一个目标就能连接 InfluxDB 2 和 InfluxDB 3，使用普通 HTTP（`/api/v2/write`，行协议，微秒时间戳）。两者都能应答，所以没有驱动需要固定，也没有什么需要选择。

- 端口默认为 8086，也就是 InfluxDB 2 的端口。InfluxDB 3 除非改过，监听 8181，所以请指定端口。
- `database` 是存储桶。`org` 是 InfluxDB 2 的组织，InfluxDB 2 需要它。没有它，每次写入都会返回一个说明原因的 400，目标会带着这条消息停机。InfluxDB 3 没有组织，请省略。
- `password` 是 API 令牌，需要对存储桶（InfluxDB 2）或数据库（InfluxDB 3）有写权限。HotLoop 不创建存储桶。不存在的存储桶会返回 404，这是目标停机，不是读数被拒绝。InfluxDB 3 在有数据写入时会创建数据库。
- `table` 是测量名，不另行指定时为 `hotloop_history`。
- 一条读数就是一个数据点。设备和变量是标签，所以 HotLoop 的每个变量就是一个序列。数字（`value`）或文本（`string_val`）和质量（`quality`）是字段。同一条读数发送两次，会覆盖它自己。
- **NaN 和无穷大连同时间和质量一起写入，不带 `value` 字段。**行协议写不出它们。
- InfluxDB 会永久保留字段的类型（InfluxDB 2 按分片，InfluxDB 3 按列）。假设别的东西已经把数字写进了 `string_val`，或把文本写进了 `value`。那么 HotLoop 另一种类型的读数就会被拒绝，被计数，并在系统日志里点名。其余的都会写入。
- 401 或 403 是目标停机，不是拒绝。它表示 HotLoop 不认识这个令牌，或者这个令牌不能写。HotLoop 不会丢掉任何东西，令牌一正确，读数就会写入。
- `useTls` 会切换到 `https` 并校验证书，`insecureSkipVerify` 则不校验。

### 通过 chart

部署可以指定它的 InfluxDB，这样就没有人需要在 Settings 里添加。在图表里是 `historian.influx`：`address`（host:port）、`database`（存储桶）、`org`，以及存放 API 令牌的 `existingSecret`。它默认开启，并像边缘发布器等待代理那样等待一个地址。启动时，HotLoop 会创建一个以 `historian.influx.id` 命名的目标。不改的话，它是 `influxdb`。如果目标已经存在，HotLoop 会更新它。

图表负责它所指定的内容：地址、存储桶、组织和令牌。有人在 Settings 里关闭的目标会保持关闭。EmberNET App Store 的 Unified namespace 入门套件会填好这些。它使用与 HotLoop 和 Grafana 一起安装的 InfluxDB，所以历史落在 Grafana 读取的地方。

## Kafka API（事件流）

Kafka 目标是流，不是数据库。历史库保存的每一条读数都送到一个 Kafka 主题。再给它第二个主题，HotLoop 写入自己系统日志的每一行也会送到那里。其中包括报警、设备上线下线和配置变更。它使用 Kafka API，所以 Apache Kafka、Redpanda 以及任何应答该协议的系统都能接收。它与其他目标使用同样的队列，也从 HotLoop 自己的历史里同样地追赶，并且作出同样的保证：代理停机不会拖慢任何东西。

```json
{"id":"plant-stream","name":"Plant event stream","kind":"kafka","address":"kafka1.plant.local:9093,kafka2.plant.local:9093",
 "table":"hotloop.tags","username":"hotloop","password":"...","useTls":true,
 "options":{"sasl":"scram-sha-512","caCert":"-----BEGIN CERTIFICATE-----...","eventsTopic":"hotloop.events"}}
```

- `address` 是以逗号分隔的代理列表，不指定时端口为 9092。从一个开始就够了，因为代理会告诉您其余的在哪里。
- `table` 是读数主题（不另行指定时为 `hotloop.tags`）。`options.eventsTopic` 是事件主题。从表单添加目标，或在 API 调用里省略它时，它是 `hotloop.events`。留空表示没有事件。两者不能是同一个主题。
- 主题不存在时，HotLoop 会创建，分区和副本使用代理自己的默认值。无法创建主题的账号，会带着代理给出的原因成为停机的目标。如果您的账号不能创建，请先创建主题。
- `options.sasl` 是 `scram-sha-512`、`scram-sha-256` 或 `plain`，带上 `username` 和 `password`。PLAIN 会原样发送密码，所以没有 `useTls` 时 HotLoop 会拒绝它。被代理拒绝的登录是**停机**，状态里显示“the broker refused the login”。它绝不是“拒绝读数”。
- `useTls` 会校验代理的证书，来自您自己 CA 的证书以 PEM 放进 `options.caCert`。`insecureSkipVerify` 加密但不校验。
- 双向 TLS、Kerberos、OAuth 和模式注册表，在下面的各节里以同样的方式设置。

### 登录

这里的一切都在与其余设置相同的表单里（Settings，Historian targets），也在同样的 API 请求体里。HotLoop 只写入机密，从不读回，API 会说明哪些已保存（`secretsSet`）。更新时省略的机密保持原样，`""` 会清除它。HotLoop 用 `HOTLOOP_SECRET_KEY_FILE` 里的密钥封存它们，与密码一样。

**双向 TLS。**用于要求每个客户端提供证书的代理（`ssl.client.auth=required`）。把客户端证书及其后面的任何证书链，以 PEM 放进 `options.clientCert`，把它的密钥放进 `secrets.clientKey`。无论有没有 SASL 登录都能用，并且需要 `useTls`。一个要求证书却没有收到的代理，会带着它自己的话（`tls: certificate required`）成为**停机**。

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

**OAuth（SASL/OAUTHBEARER）。**把 `options.sasl` 设为 `oauthbearer`。HotLoop 是您的身份提供方的客户端，任何支持客户端凭据授权的都能用（Keycloak、Entra ID、Okta）。`username` 是客户端 id，`options.oauthTokenUrl` 是令牌端点。`secrets.oauthSecret` 是客户端机密，`options.oauthScope` 是可选的范围。连接登录时，HotLoop 获取一个令牌，并保留到它快要过期。它需要 `useTls`，因为持有者令牌对读到它的人来说和密码一样。身份提供方拒绝的机密，会带着它的回答成为**停机**。代理不接受的令牌，是代理的事。

```json
{"kind":"kafka","address":"kafka.plant.local:9096","username":"hotloop-kafka","useTls":true,
 "options":{"sasl":"oauthbearer","oauthTokenUrl":"https://idp.plant.local/realms/plant/protocol/openid-connect/token"},
 "secrets":{"oauthSecret":"..."}}
```

### 通过模式注册表写入

给出 `options.registryUrl` 后，记录会按编号携带它们的模式，写法与 Confluent 的序列化器一致，所以 Confluent 自己的消费者、ksqlDB、Flink、Spark 和 kcat 都无需我们的任何代码就能读取。它适用于任何使用 Confluent REST API 的注册表：Confluent Schema Registry、Apicurio Registry（它的 `/apis/ccompat/v7` 地址）、Karapace，以及 Redpanda 自带的。

- `options.registryFormat` 是 `avro`（有了注册表 URL 后的默认值）、`json`（JSON Schema）或 `protobuf`。
- `options.registryUser` 和 `secrets.registryPassword` 是注册表的基本登录，注册表有的话才用。
- 每次目标连接时，HotLoop 都把它的模式注册到 `<topic>-value`（注册表默认的主体命名）之下。注册表已经有的，再注册不会有任何变化。如果主体里有一个与这个模式冲突的模式，目标会带着注册表的话成为**停机**。它不会写没有人能读的记录。
- 使用 `https` 时，目标的 `caCert` 和 `insecureSkipVerify` 也适用于注册表。

每条记录的值是线路格式：字节 `0`、来自注册表的 4 字节模式 id（大端）、Protobuf 还有消息索引 `0`，然后是载荷：Avro 二进制、Protobuf，或者对 JSON Schema 来说就是上面那份相同的 JSON。键仍是 `deviceId/tag`。`content-type` 是 `application/avro`、`application/x-protobuf` 或 `application/json`。

模式与 JSON 逐字段表达相同的内容。一条读数是 `ts`（Avro 中为 `timestamp-micros`，Protobuf 中为 `ts_micros`，JSON Schema 中为日期时间字符串）、`deviceId`、`tag`、`value`（可为空）、`text`（可为空）、`nonFinite`、`quality` 和 `unit`；一个事件是 `at`、`severity`、`category`、`subject`、`actor`、`message` 和 `detail`，其中最后一个字段就是该行在 Avro 和 Protobuf 中作为文本携带的那段 JSON。字段只会新增，并带默认值，所以设为向后兼容的注册表会一直接受它们。

Avro 是 HotLoop 在 [hamba/avro](https://github.com/hamba/avro)（MIT）之上自己实现的编码器；Protobuf 使用 Go protobuf 库的线路编码写出。

**读数主题里落下的内容。**HotLoop 为每条读数写一个 JSON 对象。键是 `deviceId/tag`，所以同一个变量的读数在一个分区里保持顺序：

```json
{"ts":"2026-10-31T12:00:00.123456Z","deviceId":"press-01","tag":"Zone1_Temp","value":21.5,"quality":"good","unit":"°C"}
{"ts":"2026-10-31T12:00:00Z","deviceId":"press-01","tag":"Program","value":null,"text":"Grade A","quality":"good"}
{"ts":"2026-10-31T12:00:00Z","deviceId":"press-01","tag":"Speed","value":null,"nonFinite":"NaN","quality":"bad"}
```

数字是 `value`，文本是 `text`，此时 `value` 为 null。JSON 无法表示 NaN 或无穷大，所以这些用 `nonFinite`（`NaN`、`+Inf`、`-Inf`）表示，`value` 为 null。HotLoop 只会给它增加字段，从不更改已有字段。消息头是 `hotloop-type: reading` 和 `content-type: application/json`。记录自己的时间戳是它生成的时间，读数的时间是 `ts`。

**事件主题里落下的内容。**HotLoop 为每一行系统日志写一个 JSON 对象。键是它的主体，没有主体时是它的类别，消息头是 `hotloop-type: event`：

```json
{"at":"2026-10-31T12:00:00.456Z","severity":"warning","category":"alarm","subject":"press-01/Zone1_Temp",
 "actor":"system","message":"Zone 1 is over 250","detail":{"limit":250,"value":251.5}}
```

`detail` 是这一行所带的 JSON，以 JSON 的形式给出，不是 JSON 时则是文本。HotLoop 会略去关于历史库目标本身的行，因为停机的代理会向它自己报告自己停机了。

**读数至少送达一次，事件尽力而为。**

- 读数：代理的所有同步副本都确认送达。停机之后的追赶会与之前已发出的重叠，所以一条读数可能到达两次。`deviceId`、`tag` 和 `ts` 标明重复，在意的消费者会丢掉重复的。一条没有到达代理的读数是待发送的，会像数据库那样，从 HotLoop 自己的历史里发送。
- 事件是实时的信息流，没有可追赶的历史。代理不在期间，或缓冲区已满时产生的事件会丢失。目标的状态会计数（`eventsLost`），Settings 的卡片会说明。
- 写入过程中消失的代理，会在 25 秒内让目标**停机**。那次写入里的读数是待发送的。否则 franz-go 会永远等待一次无法证明没有落地的写入。HotLoop 让它放弃，这就是重复可能出现的原因。
- 比一条消息所能容纳的更大的读数，代理永远不会接收。HotLoop 自己拒绝它，计数，并在系统日志里点名。同一批里的其余读数照常发送。

## Azure Event Hubs 和 Microsoft Fabric

把读数发送到 Azure Event Hubs，或通过自定义端点发送到 Microsoft Fabric Eventstream。两者都在端口 9093 上应答 Kafka API。它们是两种类型，`eventhubs` 和 `fabric`。上面说的一切对它们都成立。主题上的 JSON、队列、追赶和至少送达一次的保证都相同。这两种类型替您确定的是登录方式。

```json
{"id":"cloud","name":"Plant to Azure","kind":"eventhubs",
 "password":"Endpoint=sb://plant.servicebus.windows.net/;SharedAccessKeyName=send;SharedAccessKey=...;EntityPath=press-line"}
```

- 密码是 Azure 给出的事件中心的**连接字符串**。它在 Settings 的 Shared access policies 下。对于 Fabric，它在 Eventstream 的自定义端点的 Kafka 标签页。HotLoop 从 `Endpoint=` 读取命名空间，从 `EntityPath=` 读取中心，所以单凭这个字符串就是一个完整的目标。当字符串是命名空间的、没有 `EntityPath` 时，还要给出 `address`（`name.servicebus.windows.net`）和 `table`（中心）。
- TLS 已开启，登录是用户为 `$ConnectionString` 的 SASL PLAIN，端口是 9093。这些类型里没有一项可以更改，`insecureSkipVerify` 会被忽略。
- **事件中心必须已经存在。**Kafka 客户端请求时，Azure 不会创建中心，所以 HotLoop 也不尝试。不存在的中心会使目标停机，并显示“there is no event hub named ...”。中心建好之后，它会自己连上。
- 系统日志信息流（`eventsTopic`）默认关闭，除非您通过 API 把它指向您创建的第二个中心。
- 生产者要求每个副本确认，不要求幂等写入。一次重试可能落两次，这一点信息流本身已经说明：`deviceId`、`tag` 和 `ts` 标明重复。
- 带 **Send** 权限的共享访问策略就够了。基本层的命名空间根本没有 Kafka 端点（Azure 的限制），所以请使用标准层或更高。

**已验证：**登录、连接字符串、缺失的中心和目标契约，均已对照 Apache Kafka 4.4.0 验证。该契约涵盖停机、重启、代理挂起和保留。代理运行时开启了 TLS 和 `$ConnectionString` 登录，并关闭了主题自动创建。**下一步：**对 Azure Event Hubs 命名空间和 Fabric Eventstream 运行同样的契约。

## Amazon S3 和兼容 S3 的存储

您可以把读数作为对象写入 Amazon S3，或任何说它的 API 的存储。这包括 Garage（EmberNET 自己运行的存储）、MinIO、Ceph、Wasabi 和 Cloudflare R2。每个批次是一个以换行分隔的 JSON 对象，每行一条读数。它与 Kafka 类型放在主题上的 JSON 相同（见上文）。所以能读其中一个的，也能读另一个，Athena、Fabric、Spark 和 DuckDB 都能直接读取。

```json
{"id":"archive","name":"Plant archive","kind":"s3","address":"","database":"plant-archive","table":"hotloop",
 "username":"AKIA...","password":"<secret access key>","options":{"region":"us-east-2"}}
```

- `address` 是端点。留空表示 `options.region` 里的 Amazon S3（`s3.us-east-2.amazonaws.com`，走 TLS）。您自己的存储是 `host:port`，`useTls` 按它的设置开或关。Amazon 自己的端点把存储桶放在主机名里。其他所有端点把它放在路径里，Garage 和 MinIO 需要的就是这种。
- `database` 是存储桶，`table` 是其中的文件夹（不另行指定时为 `hotloop`）。存储桶必须存在，因为 HotLoop 不创建。
- `username` 是访问密钥 id，`password` 是秘密访问密钥。该密钥需要 `s3:PutObject` 和 `s3:ListBucket`，因为 HotLoop 连接时会查看存储桶，并写入。
- `options.region` 是请求签名所用的区域，不另行指定时为 `us-east-1`。Garage 只应答它设置时的那一个，并会说明。
- 带有自有证书的存储的 CA，像 Kafka 那样放在 `options.caCert` 里。

**键的样子：**`hotloop/dt=2026-12-06/hh=14/20261206T143000.123456Z-1a2b3c4d.jsonl`。文件夹和小时取自批次里第一条读数（UTC）。末尾是批次自身哈希的八位十六进制数。同一个批次发送两次，键相同，会替换它自己。停机之后的追赶会与实时发出的重叠。只是重叠的批次是另一个对象，所以与 Kafka 类型一样，这个流是至少送达一次。`deviceId`、`tag` 和 `ts` 标明重复。`dt=` 和 `hh=` 文件夹是 Athena 和 Spark 当作分区读取的。

错误的密钥会让目标停机。错误的机密、错误的区域和不存在的存储桶也一样。状态里会写 S3 说了什么。HotLoop 里没有 Amazon SDK。HotLoop 自己用 Signature Version 4 给请求签名，它的测试把签名器对照 Amazon 自己给出的示例。

**已验证：**整个目标契约、登录和区域的拒绝、以及写入的每个对象的读回，均已对照 Garage 2.4.1 验证。该契约涵盖停机、重启、存储挂起和保留。签名器对照 Amazon 文档里的两个示例验证过。**下一步：**对 Amazon S3 本身运行同样的契约。

HotLoop 通过 [franz-go](https://github.com/twmb/franz-go)（BSD-3-Clause）使用 Kafka API，Kerberos 包基于 [gokrb5](https://github.com/jcmturner/gokrb5)（宽松许可），OAuth 令牌使用 golang.org/x/oauth2（BSD-3-Clause），全部在 `NOTICE` 中注明。它使二进制文件增加了约 5 MiB。

## 它在什么环境下跑过

每一种目标都针对真实的数据库或 broker 运行过，并经历了真正切断再恢复的中断：目标最终持有的内容与 HotLoop 持有的完全一致，目标停止期间重启会在下次启动时追平，而卡住的目标既不会拖住轮询，也不会拖住内置历史库。

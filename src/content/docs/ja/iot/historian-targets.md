---
title: "ヒストリアンのターゲット"
description: "HotLoopが保持するすべての測定値を、工場のPostgreSQL、TimescaleDB、SQL Server、InfluxDB、MySQL、MariaDBにも書き出せます。"
---

HotLoopは自前の履歴を保持しており、それは変わりません。ただ、工場にはすでにデータベースがあります。ITがバックアップし、パッチを当て、Power BIをつなぎ、監査で責任を負っているデータベースです。トレンドを見るためだけに当社のものへ乗り換える人はいません。だからHotLoopは履歴を相手側のデータベースにも書き出します。

内蔵ヒストリアンが保持するすべての測定値は、すべてのターゲットに送られます。同じ測定値が、同じ不感帯を通り、同じ品質で届きます。多くも少なくもありません。ターゲットから描いたトレンドとHotLoopで描いたトレンドは同じ行なので一致します。

ターゲットはHotLoop IoT、Edge、Gatewayにあります。Relayにはありません。Relayにはターゲットに追いつかせるための自前の履歴がなく、リレーの役目は測定値をどこにでも書き出せるGatewayへ届けることだからです。

HotLoopが書き込めるデータベース:

| 種類 | 動作確認したバージョン | <span class="sr-only">詳細</span> |
|---|---|---|
| PostgreSQLとTimescaleDB | PostgreSQL 16とTimescaleDB 2.30 | [下記](#postgresqlとtimescaledb) |
| Microsoft SQL Server | SQL Server 2025 CU9 | [下記](#microsoft-sql-server) |
| InfluxDB 2と3 | InfluxDB 2.9.1とInfluxDB 3 Core 3.12.0 | [下記](#influxdb-2と3) |
| MySQLとMariaDB | MySQL 26.7.0とMariaDB 13.0.2 | [下記](#mysqlとmariadb) |
| Kafka API(イベントストリーム) | Apache Kafka 4.4.0 と Redpanda 26.2.6。Apache Kafka 4.4.0 では相互 TLS、Kerberos、OAuth、Avro・JSON Schema・Protobuf のレジストリに対応 | [下](#kafka-apiイベントストリーム) |
| Amazon S3 と S3 互換ストア | Garage 2.4.1(独自のリージョンで署名)。Amazon S3 そのものは次に | [下記](#amazon-s3-と-s3-互換ストア) |
| Azure Event Hubs と Microsoft Fabric Eventstream | Apache Kafka 4.4.0 とそれらのサービスのログイン。Azure のサービス自体は次に | [下記](#azure-event-hubs-と-microsoft-fabric) |

## ターゲットを追加する

**設定、ヒストリアンのターゲット、ターゲットを追加**から、または`POST /api/historian/targets`で追加します([HTTP API](/ja/iot/api/#ヒストリアンターゲット)を参照)。ターゲットは工場のデータの行き先であり、行き先を決めるのは管理者の仕事なので、管理者のみが行えます。設定を読める人なら誰でも、ターゲットと各ターゲットの状態を確認できます。

ターゲットは、種類、アドレス(`host`または`host:port`)、データベース、テーブル、ログインで構成されます。パスワードはデバイスの認証情報と同じキーで封印され(`HOTLOOP_SECRET_KEY_FILE`、[バックアップと復元](/ja/iot/backup/)を参照)、APIから取り出されることはありません。キーがない場合、パスワード付きのターゲットは拒否されます。データベースのログインが平文でバックアップに残るのを防ぐために、このキーがあるからです。

テーブルがなければHotLoopが作成します。テーブルがあってもHotLoopが作ったものでない場合(下記の6列がない場合)、ターゲットは停止状態になり、測定値を1件ずつ拒否する代わりに、どの列が足りないかを知らせます。

## ターゲットのテーブルに入ったものを確認する

HotLoop自身の履歴と同じ6列なので、一方向けに書いたクエリがもう一方でもそのまま読めます。

| 列 | <span class="sr-only">詳細</span> |
|---|---|
| `ts` | 測定値を取得した時刻、UTC、マイクロ秒単位 |
| `device_id` | デバイス |
| `tag_name` | タグ |
| `value` | 数値、テキストの測定値の場合は空 |
| `string_val` | テキスト、数値の場合は空 |
| `quality` | `good`、`bad`、`uncertain` |

主キーは`(device_id, tag_name, ts)`で、トレンドは1つのタグを時間順に求めるため、デバイスとタグが先頭に来ます。この主キーのおかげで、同じ測定値を2回送っても1行になるだけで問題ありません。下記の追いつき処理は、これを利用しています。

## ターゲットが止まっている間、読み取り値はどうなるか

ここが肝心な部分なので、何が起きるかを正確に説明します。

**ポーリングはターゲットを待ちません。** 測定値はメモリ内のキューを通ってターゲットに送られ、そのサイズは内蔵ヒストリアンのキューと同じです(`HOTLOOP_HISTORIAN_QUEUE_SIZE`)。測定値を渡す処理がブロックされることはありません。キューが満杯になると最も古い測定値を捨てて空きを作ります。内蔵ヒストリアンと同じルールで、理由も同じです。メモリ上限のあるpodで無制限のキューを持つとOOM killになり、滞留分、ライブデータ、プロセスのすべてを失うからです。パケットをすべて飲み込むファイアウォールの向こうのターゲットでも、ポーリング、内蔵ヒストリアン、シャットダウンのいずれも妨げないことが試験されています。

**復旧したら追いつきます。** キューで待っていたものが先に送られます。キューが捨てざるを得なかった分は、その後でHotLoop自身の履歴から送られます。そこにはそれらの測定値がすべて残っています。サイズを決めたり埋めたりする2つ目のディスクコピーはなく、追いつきはバッファが持つ間ではなく、HotLoopが履歴を保持する間(`HOTLOOP_HISTORIAN_RETENTION_DAYS`、変更しなければ90日)は機能します。

**途中で再起動しても忘れません。** ターゲットに送るべき分は、メモリ上の測定値の山ではなく、その行に書かれた時間範囲です。正常に停止した場合は、送るべき分を正確に書き留めます。クラッシュではそれができないため、ターゲットが停止したり捨て始めたりした瞬間に、HotLoopは始まった位置を終端なしで書き留めます。次の起動で、そこからすべてを送ります。

**送れないものははっきり知らせます。** 追いつけないものは2つあり、どちらも件数と取得時刻とともにシステムログに記録されます。

- ターゲットが戻るまでに、HotLoop 自身の保持期間より古くなった読み取り値。HotLoop からも消えており、ログには正確な範囲が記録されます。 - ターゲットのデータベースが受け付けない読み取り値。列に収まらない値や、誰かがテーブルに付けたチェック制約に反する値です。バッチは、受け付けられない読み取り値が見つかるまで分割されるので、1 つの不良な値が残りを止めることはなく、拒否された分として数えられます。データベースが保持できないタグはポーリングのたびに拒否されるため、これは 1 分に 1 回までしか通知されません。

HotLoopをまったく受け入れないデータベース(パスワードの誤り、挿入権限なし、テーブルに列が不足)は**停止**であり、「拒否」にはなりません。測定値は待機し、誰かが直した瞬間に書き込まれます。測定値そのものに対する拒否だけが、あきらめの対象になります。

各ステップは、`historian/<id>`という件名でシステムログに記録されます。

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

設定カードにも同じ内容がリアルタイムで表示されます。状態(`writing`、`catching up`、`down`、`off`)、停止している理由、待機中の量、まだ送るべき分です。

追いつき処理は、送るべき最新の測定値より1分遅れて進み、内蔵ヒストリアンが追いつくのを待ちます。そのキューにまだある測定値は、まだデータベースにないからです。それより先を読むと、その測定値を永久に飛ばしてしまいます。

## ターゲットを無効にする、変更する、削除する

オフにしたターゲットには何も送られず、オフの間の分も送るべき対象になりません。すでに送るべきだった分はそのまま残ります。変更(新しいパスワード、新しいアドレス)すると新しい設定で最初から始まり、送るべきだった分は引き続き残ります。削除すると、送るべきだった分の記録は消えます。すでに入っているデータは、ターゲットのデータベースに残ります。

ターゲットに書き込むのは、UIを提供しているHotLoopだけです。その隣で動く`--mcp-stdio`ヘルパーは書き込みません。そうしないと、すべてが2回送られてしまいます。

## PostgreSQLとTimescaleDB

```json
{"id":"plant-pg","name":"Plant historian","kind":"postgres","address":"db.plant.local","database":"plant",
 "username":"hotloop","password":"...","useTls":true}
```

- ポートの既定は 5432、テーブルは `hotloop_history` です。テーブルにはスキーマを付けられます(`history.hotloop`)。スキーマは存在している必要があります。 - データベースに TimescaleDB 拡張があれば、HotLoop が作るテーブルは `ts` のハイパーテーブルになります。ハイパーテーブルにできなかった場合、テーブルは通常のままで、すべての読み取り値を受け付け、システムログが理由を記録します。 - ログインに必要なのは、接続、初回のテーブル作成(または上の 6 列でご自身が作成)、そして挿入だけです。それ以外は不要です。テーブルを読めても挿入できないログインは、読み取り値を拒否するターゲットではなく、停止しているターゲットです。 - `useTls` はサーバー証明書を確認します(`sslmode=verify-full`)。`insecureSkipVerify` は確認せずに暗号化します(`sslmode=require`)。`useTls` がなければ接続は暗号化されません(`sslmode=disable`)。 - NaN と無限大はそのまま入ります。`double precision` が保持できるからです。 - ステートメントは準備されないので、データベースの前にトランザクションモードの PgBouncer があっても問題ありません。

テーブルを自分で作成する場合は次のとおりです。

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

- ポートの既定は 1433、テーブルは `dbo` スキーマの `hotloop_history` です。前にスキーマを付けた名前(`history.hotloop`)はそのまま使われ、スキーマは存在している必要があります。 - データベースは存在している必要があります。HotLoop が作るのはテーブルで、データベースではありません。 - HotLoop が作るテーブルは、`ts` が `datetime2(6)`、名前が `nvarchar`、`value` が `float`、`string_val` が `nvarchar(max)` で、主キーは `(device_id, tag_name, ts)` です。この主キーのため、タグ名は最大 380 文字で、それより長いものは読み取り値として拒否され、その旨が通知されます。クラスター化キーは 900 バイトまでだからです。 - ログインに必要なのは、接続、初回のテーブル作成(またはその 6 列でご自身が作成)、そして挿入です。テーブルを読めても挿入できないログインは、読み取り値を拒否するターゲットではなく、停止しているターゲットです。 - **NaN と無限大は、時刻と品質つきで、数値なしで入ります。**SQL Server の `float` は保持できないので、読み取り値は存在し、`value` は NULL です。 - SQL Server はログイン自体を暗号化するので、パスワードが平文で流れることはありません。`useTls` は読み取り値も暗号化し、サーバー証明書を確認します。`insecureSkipVerify` は確認せずに暗号化します。 - すでにある読み取り値はスキップされるので、2 回送っても 1 行です。

テーブルを自分で作成する場合は次のとおりです。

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

## MySQLとMariaDB

```json
{"id":"plant-mysql","name":"Plant historian","kind":"mysql","address":"mysql.plant.local","database":"plant",
 "username":"hotloop","password":"...","useTls":true}
```

両方で1つの種類です。同じプロトコルを話し、ここでは同じステートメントを受け付け、どちらもテストスイートで実行されています。

- ポートの既定は 3306、テーブルは `hotloop_history` です。前にデータベースを付けた名前(`other.hotloop`)はそのまま使われます。データベースは存在している必要があり、HotLoop が作るのはテーブルで、データベースではありません。 - HotLoop が作るテーブルは InnoDB で、`ts` は UTC の `DATETIME(6)`、`value` は `DOUBLE`、`string_val` は `LONGTEXT`、主キーは `(device_id, tag_name, ts)` です。名前は `utf8mb4_bin` です。HotLoop のタグ名は大文字小文字を区別しますが、サーバーの既定の照合順序は区別せず、`Temp` と `TEMP` が 1 つのキーになってしまうからです。このキーのため、タグ名は最大 512 文字で、それより長いものは読み取り値として拒否され、その旨が通知されます。 - **テーブルができていれば、必要な権限は INSERT だけです。**HotLoop にテーブルを作らせたいなら、初回だけ CREATE も必要です。テーブルは読まず、UPDATE も要求してしまう `ON DUPLICATE KEY UPDATE` も使いません。すでにある読み取り値は主キーの重複になり、それはスキップされます。 - **NaN と無限大は、時刻と品質つきで、数値なしで入ります。**`DOUBLE` は保持できないので、`value` は NULL です。 - 誰かが追加した別の一意インデックスでの重複は、同じ読み取り値ではありません。チェック制約と同じく、拒否され、その旨が通知されます。 - `useTls` は暗号化し、サーバー証明書を確認します。`insecureSkipVerify` は確認せずに暗号化します。`useTls` がなくても、パスワードは平文で流れません(MySQL 8 の既定のログインは、サーバーの鍵で暗号化して送ります)。ただし途中の誰かがその鍵をすり替えられるので、プラント自身の回線にないものには `useTls` を指定してください。

テーブルを自分で作成する場合は次のとおりです。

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

## InfluxDB 2と3

```json
{"id":"plant-influx","name":"Plant historian","kind":"influxdb","address":"influx.plant.local:8086",
 "org":"plant","database":"hotloop","password":"<an API token>","useTls":true}
```

同じターゲットが、通常のHTTP(`/api/v2/write`、line protocol、マイクロ秒のタイムスタンプ)でInfluxDB 2ともInfluxDB 3とも通信します。どちらも応答するため、固定するドライバーも選ぶものもありません。

- ポートの既定値はInfluxDB 2の8086です。InfluxDB 3は変更していなければ8181で待ち受けるため、ポートを指定してください。
- `database`はbucketです。`org`はInfluxDB 2の組織で、InfluxDB 2では必須です。ないとすべての書き込みがその旨の400になり、ターゲットはそのメッセージとともに停止します。InfluxDB 3には組織がないため、省略してください。
- `password`はAPIトークンです。bucket(InfluxDB 2)またはデータベース(InfluxDB 3)への書き込み権限が必要です。HotLoopはbucketを作成しません。bucketがなければ404となり、これは測定値の拒否ではなくターゲットの停止です。InfluxDB 3は、書き込まれるとデータベースを作成します。
- `table`はmeasurementで、指定しなければ`hotloop_history`です。
- 測定値は1つのポイントです。デバイスとタグはtagなので、HotLoopのタグ1つが1つのseriesになります。数値(`value`)またはテキスト(`string_val`)と品質(`quality`)はfieldです。同じ測定値を2回送ると上書きされます。
- **NaNと無限大は、時刻と品質はそのままに、`value`フィールドなしで入ります。** Line protocolではこれらを書く方法がありません。
- InfluxDBはフィールドの型を恒久的に固定します(2ではshardごと、3では列ごと)。ほかのものがすでに`string_val`に数値、`value`にテキストを書いていた場合、もう一方の種類のHotLoopの測定値は拒否され、カウントされ、システムログに名前が記録され、残りは書き込まれます。
- 401または403(認識できないトークン、または書き込めないトークン)は拒否ではなくターゲットの停止です。何も捨てられず、トークンが正しくなった瞬間に測定値が書き込まれます。
- `useTls`は`https`に切り替えて証明書を検証します。`insecureSkipVerify`は検証しません。

### チャートから

デプロイは自分の InfluxDB を名前で指定して、誰も設定で追加しなくて済むようにできます。チャートでは `historian.influx` で、`address`(host:port)、`database`(バケット)、`org`、API トークンを保持する `existingSecret` から成ります。既定でオンで、エッジパブリッシャーがブローカーを待つのと同じように、アドレスを待ちます。起動時に HotLoop は `historian.influx.id` の名前でターゲットを作ります。変更しなければ `influxdb` です。ターゲットがすでにあれば、HotLoop が更新します。チャートが指定するアドレス、バケット、組織、トークンはチャートが管理します。設定で誰かがオフにしたターゲットはオフのままです。EmberNET App Store の Unified namespace スターターがこれらを入力します。HotLoop と Grafana の隣にインストールする InfluxDB を使います。そのため、履歴は Grafana が読む場所に蓄積されます。

## Kafka API(イベントストリーム)

データベースではなくストリームです。ヒストリアンが保持するすべての測定値がKafkaのトピックに送られ、2つ目のトピックを指定すれば、HotLoopが自身のシステムログに書くすべての行(アラーム、デバイスの接続と切断、構成の変更)も送られます。Kafka APIを話すので、Apache Kafka、Redpanda、そのプロトコルに応答するほかのものも受け取れます。キューも、HotLoop自身の履歴からの追いつきも、「停止したブローカーは何も遅らせない」という点も、ほかのすべてのターゲットと同じです。

```json
{"id":"plant-stream","name":"Plant event stream","kind":"kafka","address":"kafka1.plant.local:9093,kafka2.plant.local:9093",
 "table":"hotloop.tags","username":"hotloop","password":"...","useTls":true,
 "options":{"sasl":"scram-sha-512","caCert":"-----BEGIN CERTIFICATE-----...","eventsTopic":"hotloop.events"}}
```

- `address`はカンマ区切りのブローカーの一覧で、指定がなければポート9092です。開始には1つで十分です。残りがどこにあるかはブローカーが教えてくれます。
- `table`は測定値用のトピックです(指定しなければ`hotloop.tags`)。`options.eventsTopic`はイベント用のトピックで、フォームからターゲットを追加した場合やAPI呼び出しで省略した場合は`hotloop.events`、空にするとイベントなしです。2つを同じトピックにすることはできません。
- トピックがなければ、HotLoopがブローカー自身の既定のパーティションとレプリケーションで作成します。トピックを作れないログインは、ブローカーが示す理由とともに停止したターゲットになるため、そのログインで作れない場合は先に作成しておいてください。
- `options.sasl`は`scram-sha-512`、`scram-sha-256`、`plain`のいずれかで、`username`と`password`を使います。PLAINはパスワードをそのまま送るため、HotLoopは`useTls`なしでは拒否します。ブローカーが断ったログインは**停止**で、状態に「the broker refused the login」と表示され、「測定値の拒否」と表示されることはありません。
- `useTls`はブローカーの証明書を検証します。自前のCAで署名された場合は、そのCAをPEMとして`options.caCert`に指定してください。`insecureSkipVerify`は検証せずに暗号化します。
- 相互 TLS、Kerberos、OAuth、スキーマレジストリも同じ方法で設定します。すぐ下のセクションを参照してください。

### サインイン

この一覧のものはすべて、ほかと同じフォーム(設定、ヒストリアンターゲット)と同じ API ボディにあります。シークレットは書き込まれるだけで読み戻されません。API は保存されているものを示し(`secretsSet`)、更新で省いたシークレットはそのまま残り、`""` を指定すると消えます。パスワードと同じく、`HOTLOOP_SECRET_KEY_FILE` の鍵で封印されます。

**相互 TLS。** すべてのクライアントに証明書を求めるブローカー(`ssl.client.auth=required`)向けです。クライアント証明書とその後ろのチェーンを PEM で `options.clientCert` に、鍵を `secrets.clientKey` に入れてください。SASL ログインを重ねても重ねなくても動作し、`useTls` が必要です。証明書を求めたのに受け取れなかったブローカーは、ブローカー自身の言葉(`tls: certificate required`)とともに **down** になります。

```json
{"kind":"kafka","address":"kafka.plant.local:9095","useTls":true,
 "options":{"caCert":"-----BEGIN CERTIFICATE-----...","clientCert":"-----BEGIN CERTIFICATE-----..."},
 "secrets":{"clientKey":"-----BEGIN PRIVATE KEY-----..."}}
```

**Kerberos (SASL/GSSAPI)。** `options.sasl` は `gssapi` です。`username` はプリンシパルで、`user` または `user@REALM` です。realm は `options.kerberosRealm` に指定し(またはプリンシパルに書き)、KDC は `options.kerberosKdc` に `host` または `host:port`(指定がなければ 88)で指定すると、HotLoop が `krb5.conf` を書きます。あるいは自前の `krb5.conf` 全体を `options.kerberosConfig` に貼り付けると、それが優先されます。ブローカーのサービス名は、`options.kerberosService` が別のものを指定しない限り `kafka` で、HotLoop が要求するチケットは `service/broker-host` です。ホストは、ブローカーが通知するとおりの表記になります。`password` か、`secrets.keytab`(keytab ファイル、base64)の keytab でサインインします。TLS 上(`SASL_SSL`)でも、なし(`SASL_PLAINTEXT`)でも動作します。KDC がプリンシパルを拒否すると、ターゲットは KDC の理由とともに **down** になります。

```json
{"kind":"kafka","address":"kafka.plant.local:9093","username":"hotloop","useTls":true,
 "options":{"sasl":"gssapi","kerberosRealm":"PLANT.EXAMPLE","kerberosKdc":"kdc.plant.local"},
 "secrets":{"keytab":"BQIAAAA..."}}
```

**OAuth (SASL/OAUTHBEARER)。** `options.sasl` は `oauthbearer` です。HotLoop は、お使いの ID プロバイダー(Keycloak、Entra ID、Okta など、クライアントクレデンシャルグラントを持つもの)のクライアントです。`username` はクライアント id、`options.oauthTokenUrl` はトークンエンドポイント、`secrets.oauthSecret` はクライアントシークレット、`options.oauthScope` は省略可能なスコープです。HotLoop は接続がサインインするときにトークンを取得し、期限が近づくまで保持します。ベアラートークンは読んだ人にとってパスワードと同じ価値があるため、`useTls` が必要です。ID プロバイダーが拒否したシークレットは、その応答とともにターゲットを **down** にし、ブローカーが受け付けないトークンはブローカー側の問題です。

```json
{"kind":"kafka","address":"kafka.plant.local:9096","username":"hotloop-kafka","useTls":true,
 "options":{"sasl":"oauthbearer","oauthTokenUrl":"https://idp.plant.local/realms/plant/protocol/openid-connect/token"},
 "secrets":{"oauthSecret":"..."}}
```

### スキーマレジストリ経由で書き込む

`options.registryUrl` を指定すると、レコードは Confluent のシリアライザーが書くのと同じ方式でスキーマを番号で持つため、Confluent 自身のコンシューマー、ksqlDB、Flink、Spark、kcat が、こちらのコードなしで読めます。Confluent の REST API を話すあらゆるレジストリで動作します。Confluent Schema Registry、Apicurio Registry(`/apis/ccompat/v7` のアドレス)、Karapace、Redpanda のレジストリです。

- `options.registryFormat` は `avro`(レジストリ URL があれば既定)、`json`(JSON Schema)、`protobuf` のいずれかです。
- `options.registryUser` と `secrets.registryPassword` は、レジストリにある場合の基本ログインです。
- HotLoop は、ターゲットが接続するたびに、スキーマを `<topic>-value`(レジストリの既定のサブジェクト名)の下に登録します。レジストリにすでにあるものを登録しても何も起きません。サブジェクトにこのスキーマと互換性のないスキーマがある場合、誰も読めないレコードを書くのではなく、レジストリの言葉とともにターゲットが **down** になります。
- `https` の場合、ターゲットの `caCert` と `insecureSkipVerify` はレジストリにも適用されます。

各レコードの値はワイヤーフォーマットです。バイト `0`、レジストリからの 4 バイトのスキーマ id(ビッグエンディアン)、Protobuf ならメッセージインデックス `0`、そしてペイロード(Avro バイナリ、Protobuf、JSON Schema の場合は上と同じ JSON)です。キーは引き続き `deviceId/tag` です。`content-type` は `application/avro`、`application/x-protobuf`、`application/json` のいずれかです。

スキーマは、フィールドごとに JSON と同じ内容を表します。読み取り値は `ts`(Avro では `timestamp-micros`、Protobuf では `ts_micros`、JSON Schema では日時文字列)、`deviceId`、`tag`、`value`(null 可)、`text`(null 可)、`nonFinite`、`quality`、`unit` で、イベントは `at`、`severity`、`category`、`subject`、`actor`、`message`、`detail` です。最後のフィールドは、Avro と Protobuf でその行がテキストとして持っていた JSON です。フィールドは既定値付きで追加されるだけなので、後方互換に設定されたレジストリは受け付け続けます。

Avro は [hamba/avro](https://github.com/hamba/avro)(MIT)の上に作った HotLoop 独自のエンコーダーで、Protobuf は Go の protobuf ライブラリのワイヤーエンコーディングで書き出します。

**測定値のトピックに入る内容。** 測定値1件につきJSONオブジェクト1つで、キーは`deviceId/tag`です。これにより1つのタグの測定値が1つのパーティション内で順序を保ちます。

```json
{"ts":"2026-10-31T12:00:00.123456Z","deviceId":"press-01","tag":"Zone1_Temp","value":21.5,"quality":"good","unit":"°C"}
{"ts":"2026-10-31T12:00:00Z","deviceId":"press-01","tag":"Program","value":null,"text":"Grade A","quality":"good"}
{"ts":"2026-10-31T12:00:00Z","deviceId":"press-01","tag":"Speed","value":null,"nonFinite":"NaN","quality":"bad"}
```

数値は`value`、テキストは`text`で`value`はnullです。JSONはNaNや無限大を表せないため、それらは`nonFinite`(`NaN`、`+Inf`、`-Inf`)で示され、`value`はnullです。この形式には項目が追加されるだけで、変更されることはありません。ヘッダーは`hotloop-type: reading`と`content-type: application/json`です。レコード自体のタイムスタンプは生成された時刻で、測定値の時刻は`ts`です。

**イベントのトピックに入る内容。** システムログ1行につきJSONオブジェクト1つで、キーはその件名(件名がなければカテゴリ)、`hotloop-type: event`です。

```json
{"at":"2026-10-31T12:00:00.456Z","severity":"warning","category":"alarm","subject":"press-01/Zone1_Temp",
 "actor":"system","message":"Zone 1 is over 250","detail":{"limit":250,"value":251.5}}
```

`detail`は、その行が持っていたJSONをそのままJSONとして、JSONでなかった場合はテキストとして入れたものです。ヒストリアンのターゲット自体に関する行は除外されます。そうしないと、停止したブローカーが自分自身の停止を自分に報告することになるからです。

**少なくとも1回の配信であり、イベントはベストエフォートです。**
- 測定値: 配信は同期済みのすべてのレプリカが確認し、停止後の追いつきはすでに送った分と重なるため、測定値が2回届くことがあります。`deviceId`、`tag`、`ts`で重複を特定でき、気になるコンシューマーは繰り返しを捨てます。ブローカーに届かなかった測定値は送るべき分として残り、データベースの場合と同様に、HotLoop自身の履歴から送られます。
- イベントはライブのフィードです。追いつくための履歴はないため、ブローカーが不在の間や、バッファが満杯になった後に生成されたイベントは失われ、ターゲットの状態がそれをカウントし(`eventsLost`)、設定カードに表示されます。
- 書き込みの途中でブローカーが消えると、25秒以内にターゲットが**停止**となり、その書き込みに含まれていた測定値は送るべき分として残ります。(franz-goは、届かなかったことを証明できない書き込みを永遠に待つことになるため、HotLoopはあきらめさせています。そのため重複が起こりえます。)
- ブローカーが決して受け付けない測定値(メッセージの上限を超える大きさ)は単独で拒否され、カウントされ、システムログに名前が記録され、同じバッチの残りはそのまま送られます。

## Azure Event Hubs と Microsoft Fabric

Azure Event Hubs へ、またカスタムエンドポイント経由で Microsoft Fabric Eventstream へ読み取り値を送ります。どちらもポート 9093 の Kafka API で応答します。種類は `eventhubs` と `fabric` の 2 つです。上記のすべてがそのまま当てはまります。トピック上の同じ JSON、同じキュー、同じキャッチアップ、同じ at-least-once です。これらが代わりに決めてくれるのはログインです。

```json
{"id":"cloud","name":"Plant to Azure","kind":"eventhubs",
 "password":"Endpoint=sb://plant.servicebus.windows.net/;SharedAccessKeyName=send;SharedAccessKey=...;EntityPath=press-line"}
```

- パスワードは、Azure がイベントハブ用に発行する**接続文字列**です。Settings、Shared access policies にあります。Fabric の場合は Eventstream のカスタムエンドポイント、Kafka タブです。HotLoop は `Endpoint=` から名前空間を、`EntityPath=` からハブを読むため、文字列だけでターゲットが完成します。文字列が名前空間のものであるときは、`address`(`name.servicebus.windows.net`)と `table`(ハブ)も指定してください。その文字列には `EntityPath` がありません。
- TLS はオン、ログインはユーザー `$ConnectionString` での SASL PLAIN、ポートは 9093 です。これらの種類ではどれも変更できず、`insecureSkipVerify` は無視されます。
- **イベントハブが存在している必要があります。** Kafka クライアントが要求しても Azure はハブを作らないため、HotLoop も作ろうとしません。ハブがなければターゲットは「there is no event hub named ...」を示してダウンします。ハブを作れば自動的につながります。
- システムログのフィード(`eventsTopic`)は、API で自分で作った 2 つ目のハブを指定しない限りオフです。
- プロデューサーはすべてのレプリカに確認を求め、冪等な書き込みは求めません。再試行は 2 回届くことがあり、ストリームがすでにそう示しています。`deviceId`、`tag`、`ts` がそれを特定します。
- **Send** を持つ共有アクセスポリシーがあれば十分です。Basic 層の名前空間には Kafka エンドポイントがそもそもありません(Azure の制限)。Standard 以上を使ってください。

**検証済み:** ログイン、接続文字列、存在しないハブ、そしてターゲット契約の全体(停止、再起動、ハングしたブローカー、保持)。根拠は、TLS、`$ConnectionString` ログイン、トピック自動作成オフの実際の Apache Kafka 4.4.0 です。**次に:** 同じ契約を Azure Event Hubs の名前空間と Fabric Eventstream で実行します。

## Amazon S3 と S3 互換ストア

読み取り値を、Amazon S3 またはその API を話すものにオブジェクトとして書き込みます。EmberNET が自前で運用するストアの Garage、MinIO、Ceph、Wasabi、Cloudflare R2 が対象です。バッチごとに 1 オブジェクト、改行区切りの JSON で、1 行に 1 件の読み取り値です。Kafka の種類がトピックに載せるものと同じ JSON です(上を参照)。そのため、一方を読めるものは他方も読めます。Athena、Fabric、Spark、DuckDB は、そのまま読み取れます。

```json
{"id":"archive","name":"Plant archive","kind":"s3","address":"","database":"plant-archive","table":"hotloop",
 "username":"AKIA...","password":"<secret access key>","options":{"region":"us-east-2"}}
```

- `address` はエンドポイントです。空にすると `options.region` の Amazon S3(`s3.us-east-2.amazonaws.com`、TLS)になります。自前のストアは `host:port` で、構成に合わせて `useTls` をオンまたはオフにします。Amazon のエンドポイントはバケットをホスト名に入れて指定します。それ以外のエンドポイントはパスに入れ、Garage と MinIO が求めるのはこの形です。
- `database` はバケット、`table` はその中のフォルダーです(指定しなければ `hotloop`)。バケットは存在している必要があります。HotLoop はバケットを作りません。
- `username` はアクセスキー id、`password` はシークレットアクセスキーです。キーには `s3:PutObject` と `s3:ListBucket` が必要です(HotLoop は接続時にバケットを確認し、書き込みます)。
- `options.region` はリクエストに署名するリージョンで、指定しなければ `us-east-1` です。Garage は設定されたリージョンにしか応答せず、そのことを伝えます。
- 独自の証明書を持つストアの CA は、Kafka と同じく `options.caCert` に入れます。

**キーの形:** `hotloop/dt=2026-12-06/hh=14/20261206T143000.123456Z-1a2b3c4d.jsonl`。フォルダーと時間はバッチの最初の読み取り値のものです(UTC)。末尾はバッチ自身のハッシュの 16 進 8 桁です。同じバッチを 2 回送ると、同じキーになり、自分自身を置き換えます。停止後のキャッチアップは、ライブで送られた分と重なります。重なるだけのバッチは別のオブジェクトになります。そのため、Kafka の種類と同じく、ストリームは at-least-once です。重複は `deviceId`、`tag`、`ts` で特定できます。`dt=` と `hh=` のフォルダーは、Athena と Spark がパーティションとして読むものです。

誤ったキーは、ターゲットがダウンした状態です。誤ったシークレット、誤ったリージョン、存在しないバケットも同じです。ステータスに S3 が返した内容が表示されます。HotLoop に Amazon SDK は入っていません。リクエストは HotLoop 自身が Signature Version 4 で署名します。テストで、署名処理を Amazon 自身の計算例と照合します。

**検証済み:** ターゲット契約の全体(停止、再起動、ハングしたストア、保持)、ログインとリージョンの拒否、読み戻した全オブジェクトです。根拠は Garage 2.4.1 です。署名処理は Amazon のドキュメントにある 2 つの例で確認しました。**次に:** 同じ契約を Amazon S3 そのもので実行します。

HotLoop は [franz-go](https://github.com/twmb/franz-go)(BSD-3-Clause)を通じて Kafka API を話します。Kerberos は [gokrb5](https://github.com/jcmturner/gokrb5)(寛容なライセンス)上のパッケージ、OAuth トークンは golang.org/x/oauth2(BSD-3-Clause)を使い、すべて `NOTICE` に明記されています。バイナリは約 5 MiB 増えました。

## 何に対して実行してきたか

すべての種類のターゲットが、実際のデータベースまたはブローカーに対して、実際に切断して復旧した停止を経て実行されています。ターゲットは最終的にHotLoopが保持するものと完全に同じ内容を持ち、停止中の再起動は次の起動で追いつき、ハングしたターゲットはポーリングも内蔵ヒストリアンも止めません。

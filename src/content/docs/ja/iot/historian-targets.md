---
title: "ヒストリアンのターゲット"
description: "HotLoopが保持するすべての測定値を、工場のPostgreSQL、TimescaleDB、SQL Server、InfluxDB、MySQL、MariaDBにも書き出せます。"
---

プラントにはすでにデータベースがあります。IT がバックアップし、パッチを当て、Power BI をつなぎ、監査で責任を持ちます。HotLoop も自分の履歴を持っており、それはそのまま残ります。トレンドのために 2 つ目のデータベースを導入する必要はないので、HotLoop は履歴をお使いのデータベースにも書き出します。

内蔵ヒストリアンが保持するすべての読み取り値は、すべてのターゲットに届きます。同じ読み取り値で、同じデッドバンドを通り、同じ品質です。ターゲットから描いたトレンドと HotLoop で描いたトレンドは、同じ行なので一致します。

ターゲットは HotLoop IoT、Edge、Gateway にあります。Relay には、ターゲットに追いつかせるための自前の履歴がありません。Relay の仕事は、読み取り値を Gateway に届けることで、Gateway はそれをどこにでも書けます。

HotLoop は次のデータベースに書き込みます。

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

**Settings、Historian targets、Add a target** に進むか、`POST /api/historian/targets` を呼びます([HTTP API](/ja/iot/api/#ヒストリアンターゲット)を参照)。追加できるのは管理者だけです。ターゲットはプラントのデータの送り先で、どこにするかを決めるのは管理者です。設定を読めるすべての人が、ターゲットと、それぞれの状況を見られます。

ターゲットは、種類、アドレス(`host` または `host:port`)、データベース、テーブル、ログインからなります。HotLoop は、デバイスの認証情報と同じ鍵(`HOTLOOP_SECRET_KEY_FILE`、[バックアップと復元](/ja/iot/backup/)を参照)でパスワードを封印します。API がそれを返すことはありません。鍵がなければ、パスワードのあるターゲットは拒否されます。バックアップの中に平文のデータベースのログインがあることを、まさにこの鍵が防ぎます。

テーブルがなければ、HotLoop が作ります。テーブルがあり、HotLoop が作ったものではなく、下の 6 列がないとします。そのときターゲットは停止し、どの列が足りないかを伝えます。読み取り値を 1 つずつ拒否するよりも、そのほうがよいからです。

## ターゲットのテーブルに入ったものを確認する

テーブルには、HotLoop 自身の履歴と同じ 6 列があるので、一方に書いたクエリがもう一方も読めます。

| 列 | <span class="sr-only">詳細</span> |
|---|---|
| `ts` | 測定値を取得した時刻、UTC、マイクロ秒単位 |
| `device_id` | デバイス |
| `tag_name` | タグ |
| `value` | 数値、テキストの測定値の場合は空 |
| `string_val` | テキスト、数値の場合は空 |
| `quality` | `good`、`bad`、`uncertain` |

主キーは `(device_id, tag_name, ts)` です。トレンドは 1 つのタグを時間で尋ねるので、デバイスとタグが先に来ます。このキーのおかげで、読み取り値を 2 回送っても無害で、1 行のままです。下の追いつきは、これに頼っています。

## ターゲットが止まっている間、読み取り値はどうなるか

ターゲットが止まったときに何が起きるかを、正確に説明します。ここが大事なところだからです。

**ポーリングがターゲットを待つことはありません。**読み取り値は、内蔵ヒストリアンと同じ大きさ(`HOTLOOP_HISTORIAN_QUEUE_SIZE`)のメモリ内のキューを通ってターゲットへ行きます。読み取り値を渡す処理が止まることはありません。キューが満杯になると、最も古い読み取り値を落として場所を空けます。内蔵ヒストリアンも、同じ理由で同じルールに従います。メモリ制限のあるポッドで上限のないキューは、OOM キルになります。溜まった分、ライブのデータ、プロセスのすべてを失います。すべてのパケットを飲み込むファイアウォールの向こうのターゲットでも、何も止めないことをテストしています。ポーリング、内蔵ヒストリアン、シャットダウンは、どれも続きます。

**戻ったら追いつきます。**キューで待っていたものが先に出ます。次に、キューが落とさざるをえなかった読み取り値が、HotLoop 自身の履歴から取られます。履歴にはそのすべてがあります。ディスクに 2 つ目のコピーを用意する必要も、埋める必要もありません。追いつきは、HotLoop が履歴を保持する間は機能します(`HOTLOOP_HISTORIAN_RETENTION_DAYS`、既定は 90 日)。

**途中で再起動しても忘れません。**ターゲットに届けるべきものは、メモリの中の読み取り値の山ではなく、その行に書かれた時間範囲です。正常に停止すれば、届けるべき範囲が正確に書き込まれます。クラッシュでは書けないので、HotLoop は、ターゲットが停止したときや落とし始めたときに、問題の始まりを終わりのない範囲として書き込みます。次の起動で、そこからのすべてが送られます。

**送れないものを、はっきり伝えます。**追いつけないものが 2 つあり、どちらも件数と時刻とともにシステムログに残ります。

- ターゲットが戻るまでに、HotLoop 自身の保持期間より古くなった読み取り値。HotLoop からも消えており、ログには正確な範囲が記録されます。
- ターゲットのデータベースが受け付けない読み取り値。たとえば、列に収まらない値や、誰かがテーブルに付けたチェック制約に反する値です。HotLoop は、データベースが受け付けない読み取り値を見つけるまでバッチを分割します。不良な読み取り値が 1 つあっても残りを止めることはなく、HotLoop はそれらを拒否された分として数えます。データベースが保持できないタグはポーリングのたびに拒否されるため、これを通知するのは 1 分に 1 回までです。

HotLoop を一切受け付けないデータベースは、**停止**であり、「拒否」ではありません。誤ったパスワード、挿入権限がない、列が足りないテーブルがそれにあたります。読み取り値は待ち、誰かが直した瞬間に届きます。HotLoop が読み取り値をあきらめるのは、拒否の理由がその読み取り値自身にあるときだけです。

接続は受け付けるのに一切応答しないデータベースも**停止**で、HotLoop はそれに対する待機中の試行を最大 3 つまでしか抱えません。状態が理由を示し、3 つのうち 1 つが終わった瞬間に次の試行が始まります。1 日じゅう固まるデータベースを持つプラントのボックスでも、開いている接続は常に 3 つで、溜まっていくものはありません。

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

Settings のカードは、同じことをライブで表示します。状態(`writing`、`catching up`、`down`、`off`)と、停止している理由を示します。待っている量と、まだ届けるべきものも示します。

追いつきは、届けるべき最新の読み取り値の 1 分後ろで待ちます。内蔵ヒストリアンが追いつくのも待ちます。そのキューにまだある読み取り値は、まだデータベースにありません。それを越えて読むと、その読み取り値は永久に飛ばされてしまいます。

## ターゲットをオフにする、変更する、削除する

オフにしたターゲットには何も届かず、オフの間の分は届ける対象にもなりません。すでに届けるべきだったものは、そのまま残ります。変更(新しいパスワード、新しいアドレス)は、新しい設定でターゲットをやり直します。届けるべきだったものは、そのまま残ります。ターゲットを削除すると、届けるべきだったものは忘れられ、すでに保持しているものはそのデータベースに残ります。

ターゲットに書き込むのは、UI を提供する HotLoop だけです。そのそばで動く `--mcp-stdio` ヘルパーは書き込みません。すべてが 2 回出てしまうからです。

## PostgreSQLとTimescaleDB

```json
{"id":"plant-pg","name":"Plant historian","kind":"postgres","address":"db.plant.local","database":"plant",
 "username":"hotloop","password":"...","useTls":true}
```

- ポートの既定は 5432、テーブルは `hotloop_history` です。テーブルにはスキーマを付けられます(`history.hotloop`)。スキーマは存在している必要があります。
- データベースに TimescaleDB 拡張があれば、HotLoop が作るテーブルは `ts` のハイパーテーブルになります。ハイパーテーブルにできなかった場合も、テーブルは通常のままですべての読み取り値を受け付け、システムログが理由を記録します。
- ログインに必要なのは、接続、初回のテーブル作成、そして挿入です。上の 6 列で、ご自身でテーブルを作ることもできます。ログインにそれ以上は要りません。テーブルを読めても挿入できないログインは、停止しているターゲットです。読み取り値を拒否するターゲットではありません。
- `useTls` はサーバー証明書を確認し(`sslmode=verify-full`)、`insecureSkipVerify` は確認せずに暗号化します(`sslmode=require`)。`useTls` がなければ接続は暗号化されません(`sslmode=disable`)。
- NaN と無限大はそのまま入ります。`double precision` が保持できるからです。
- ステートメントは準備されないので、データベースの前にトランザクションモードの PgBouncer があっても問題ありません。

ご自身でテーブルを作りたい場合は、次のとおりです。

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

- ポートの既定は 1433、テーブルは `dbo` スキーマの `hotloop_history` です。前にスキーマを付けた名前(`history.hotloop`)はそのまま使われ、スキーマは存在している必要があります。
- データベースは存在している必要があります。HotLoop が作るのはテーブルで、データベースではありません。
- HotLoop が作るテーブルは、`ts` が `datetime2(6)`、名前が `nvarchar` です。`value` は `float`、`string_val` は `nvarchar(max)` で、主キーは `(device_id, tag_name, ts)` です。この主キーのため、タグ名は最大 380 文字です。それより長いものは、HotLoop が読み取り値として拒否し、その旨を通知します。クラスター化キーは 900 バイトまでだからです。
- ログインに必要なのは、接続、初回のテーブル作成、そして挿入です。その 6 列で、ご自身でテーブルを作ることもできます。テーブルを読めても挿入できないログインは、停止しているターゲットで、読み取り値を拒否するターゲットではありません。
- **NaN と無限大は、時刻と品質つきで、数値なしで入ります。**SQL Server の `float` は保持できないので、読み取り値は存在し、`value` は NULL です。
- SQL Server はログイン自体を暗号化するので、パスワードが平文で流れることはありません。`useTls` は読み取り値も暗号化し、サーバー証明書を確認します。`insecureSkipVerify` は確認せずに暗号化します。
- すでにある読み取り値はスキップされるので、2 回送っても 1 行です。

ご自身でテーブルを作りたい場合は、次のとおりです。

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

1 つの種類が両方をカバーします。同じプロトコルを話し、ここでは同じステートメントを受け付け、どちらもテストスイートで実行されています。

- ポートの既定は 3306、テーブルは `hotloop_history` です。前にデータベースを付けた名前(`other.hotloop`)はそのまま使われます。データベースは存在している必要があります。HotLoop が作るのはテーブルで、データベースではありません。
- HotLoop が作るテーブルは InnoDB です。`ts` は UTC の `DATETIME(6)`、`value` は `DOUBLE`、`string_val` は `LONGTEXT` で、主キーは `(device_id, tag_name, ts)` です。名前は `utf8mb4_bin` です。HotLoop のタグ名は大文字小文字を区別しますが、サーバーの既定の照合順序は区別せず、`Temp` と `TEMP` が 1 つのキーになってしまうからです。このキーのため、タグ名は最大 512 文字です。それより長いものは、HotLoop が読み取り値として拒否し、その旨を通知します。
- **テーブルができていれば、必要な権限は INSERT だけです。**HotLoop にテーブルを作らせたいなら、初回だけ CREATE も加えてください。HotLoop はテーブルを読まず、UPDATE も要求してしまう `ON DUPLICATE KEY UPDATE` も使いません。すでにある読み取り値は主キーの重複で、HotLoop はそれをスキップします。
- **NaN と無限大は、時刻と品質つきで、数値なしで入ります。**`DOUBLE` は保持できないので、`value` は NULL です。
- 誰かが追加した別の一意インデックスでの重複は、同じ読み取り値ではありません。HotLoop はチェック制約と同じく、それを拒否し、その旨を通知します。
- `useTls` は暗号化し、サーバー証明書を確認します。`insecureSkipVerify` は確認せずに暗号化します。`useTls` がなくても、パスワードは平文で流れません。MySQL 8 の既定のログインは、サーバーの鍵で暗号化して送ります。ただし途中の誰かがその鍵をすり替えられるので、プラント自身の回線にないものには `useTls` を指定してください。

ご自身でテーブルを作りたい場合は、次のとおりです。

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

1 つのターゲットで InfluxDB 2 と InfluxDB 3 に、通常の HTTP(`/api/v2/write`、ラインプロトコル、マイクロ秒のタイムスタンプ)で接続します。どちらもこれに答えるので、固定するドライバーも、選ぶものもありません。

- ポートの既定は 8086 で、InfluxDB 2 のものです。InfluxDB 3 は変更しなければ 8181 で待ち受けるので、ポートを指定してください。
- `database` はバケットです。`org` は InfluxDB 2 の組織で、InfluxDB 2 には必要です。なければすべての書き込みが 400 でその旨を返し、ターゲットはそのメッセージとともに停止します。InfluxDB 3 に組織はないので、省略してください。
- `password` は API トークンで、バケット(InfluxDB 2)またはデータベース(InfluxDB 3)への書き込み権限が必要です。HotLoop はバケットを作りません。バケットがなければ 404 で、読み取り値の拒否ではなく、ターゲットの停止です。InfluxDB 3 は、書き込まれるとデータベースを作ります。
- `table` は測定名で、指定しなければ `hotloop_history` です。
- 1 つの読み取り値は 1 つのポイントです。デバイスとタグはタグなので、HotLoop のタグ 1 つが 1 つの系列になります。数値(`value`)またはテキスト(`string_val`)と品質(`quality`)はフィールドです。同じ読み取り値を 2 回送っても、自分自身を上書きします。
- **NaN と無限大は、時刻と品質つきで、`value` フィールドなしで入ります。**ラインプロトコルでは書けないからです。
- InfluxDB はフィールドの型をずっと保持します(2 ではシャードごと、3 では列ごと)。別のものがすでに `string_val` に数値を、または `value` にテキストを書いていたとします。すると、もう一方の種類の HotLoop の読み取り値は拒否され、数えられ、システムログに名前が出ます。残りは入ります。
- 401 または 403 は、拒否ではなく、ターゲットの停止です。HotLoop が知らないトークンか、書き込めないトークンという意味です。HotLoop は何も捨てず、トークンが正しくなった瞬間に読み取り値が入ります。
- `useTls` は `https` に切り替えて証明書を確認し、`insecureSkipVerify` は確認しません。

### チャートから

デプロイで InfluxDB を指定できるので、誰も Settings で追加する必要はありません。チャートでは `historian.influx` で、`address`(host:port)、`database`(バケット)、`org`、API トークンを持つ `existingSecret` です。既定でオンで、エッジパブリッシャーがブローカーを待つのと同じく、アドレスを待ちます。起動時に、HotLoop は `historian.influx.id` で名付けたターゲットを作ります。変えなければ `influxdb` です。ターゲットがすでにあれば、HotLoop はそれを更新します。

チャートは、名前を付けたもの、つまりアドレス、バケット、組織、トークンを管理します。Settings で誰かがオフにしたターゲットは、オフのままです。EmberNET App Store の Unified namespace スターターがこれらを埋めます。HotLoop と Grafana の隣にインストールされる InfluxDB を使うので、履歴は Grafana が読む場所に届きます。

## Kafka API(イベントストリーム)

Kafka ターゲットはデータベースではなくストリームです。ヒストリアンが保持するすべての読み取り値が、Kafka のトピックに届きます。2 つ目のトピックを与えれば、HotLoop が自身のシステムログに書くすべての行もそこに届きます。アラーム、デバイスの上下、設定変更が含まれます。Kafka API を話すので、Apache Kafka、Redpanda、そのプロトコルに答えるものなら何でも受け付けます。ほかのすべてのターゲットと同じキューと、HotLoop 自身の履歴からの同じ追いつきを使い、約束も同じです。ブローカーが止まっても、何も遅くなりません。

```json
{"id":"plant-stream","name":"Plant event stream","kind":"kafka","address":"kafka1.plant.local:9093,kafka2.plant.local:9093",
 "table":"hotloop.tags","username":"hotloop","password":"...","useTls":true,
 "options":{"sasl":"scram-sha-512","caCert":"-----BEGIN CERTIFICATE-----...","eventsTopic":"hotloop.events"}}
```

- `address` はブローカーのカンマ区切りの一覧で、指定しなければポートは 9092 です。ブローカーが残りの場所を教えてくれるので、出発点は 1 つで足ります。
- `table` は読み取り値のトピックです(指定しなければ `hotloop.tags`)。`options.eventsTopic` はイベントのトピックです。フォームからターゲットを追加するか、API 呼び出しで省略すると `hotloop.events` です。空にするとイベントなしです。2 つを同じトピックにはできません。
- トピックがなければ HotLoop が作ります。パーティションとレプリケーションはブローカー自身の既定です。トピックを作れないログインは、ブローカーの理由とともに停止したターゲットです。作れない場合は、先にトピックを作ってください。
- `options.sasl` は `scram-sha-512`、`scram-sha-256`、`plain` のいずれかで、`username` と `password` を伴います。PLAIN はパスワードをそのまま送るので、HotLoop は `useTls` なしでは拒否します。ブローカーが断ったログインは**停止**で、ステータスに「the broker refused the login」と出ます。「読み取り値の拒否」にはなりません。
- `useTls` はブローカーの証明書を確認し、自前の CA の証明書は `options.caCert` に PEM で入れます。`insecureSkipVerify` は確認せずに暗号化します。
- 相互 TLS、Kerberos、OAuth、スキーマレジストリは、以下のセクションで同じように設定します。

### サインイン

ここにあるものはすべて、ほかと同じフォーム(Settings、Historian targets)と、同じ API ボディにあります。HotLoop はシークレットを書き込み、読み返すことはなく、API は保存されているものを示します(`secretsSet`)。更新で省略したシークレットはそのままで、`""` で消えます。HotLoop は、パスワードと同じく、`HOTLOOP_SECRET_KEY_FILE` の鍵でそれらを封印します。

**相互 TLS。**すべてのクライアントに証明書を求めるブローカー(`ssl.client.auth=required`)に使います。クライアント証明書と、その背後のチェーンを、PEM で `options.clientCert` に入れ、その鍵を `secrets.clientKey` に入れます。SASL ログインの有無にかかわらず動き、`useTls` が必要です。証明書を求めるのに受け取れないブローカーは、そのブローカー自身の言葉(`tls: certificate required`)とともに**停止**です。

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

**OAuth(SASL/OAUTHBEARER)。**`options.sasl` を `oauthbearer` にします。HotLoop はお使いの ID プロバイダーのクライアントで、クライアントクレデンシャルグラントに対応するものなら動きます(Keycloak、Entra ID、Okta)。`username` はクライアント ID、`options.oauthTokenUrl` はトークンエンドポイントです。`secrets.oauthSecret` はクライアントシークレットで、`options.oauthScope` は任意のスコープです。HotLoop は接続がサインインするときにトークンを取得し、期限が近づくまで保持します。ベアラートークンは読んだ人にとってパスワードと同じなので、`useTls` が必要です。ID プロバイダーが断ったシークレットは、その答えとともに**停止**です。ブローカーが受け付けないトークンは、ブローカー側の問題です。

```json
{"kind":"kafka","address":"kafka.plant.local:9096","username":"hotloop-kafka","useTls":true,
 "options":{"sasl":"oauthbearer","oauthTokenUrl":"https://idp.plant.local/realms/plant/protocol/openid-connect/token"},
 "secrets":{"oauthSecret":"..."}}
```

### スキーマレジストリ経由で書き込む

`options.registryUrl` を指定すると、レコードは Confluent のシリアライザーが書くのと同じ方式でスキーマを番号で持つため、Confluent 自身のコンシューマー、ksqlDB、Flink、Spark、kcat が、こちらのコードなしで読めます。Confluent の REST API を話すあらゆるレジストリで動作します。Confluent Schema Registry、Apicurio Registry(`/apis/ccompat/v7` のアドレス)、Karapace、Redpanda のレジストリです。

- `options.registryFormat` は `avro`(レジストリの URL があれば既定)、`json`(JSON Schema)、`protobuf` のいずれかです。
- `options.registryUser` と `secrets.registryPassword` は、レジストリにあればその基本ログインです。
- HotLoop は、ターゲットが接続するたびに、スキーマを `<topic>-value`(レジストリの既定のサブジェクト名)で登録します。レジストリがすでに持っているものを登録しても、何も起きません。サブジェクトが、このスキーマと衝突するスキーマを持っていれば、ターゲットはレジストリの言葉とともに**停止**です。誰も読めないレコードは書きません。
- `https` では、ターゲットの `caCert` と `insecureSkipVerify` はレジストリにも適用されます。

各レコードの値はワイヤーフォーマットです。バイト `0`、レジストリからの 4 バイトのスキーマ id(ビッグエンディアン)、Protobuf ならメッセージインデックス `0`、そしてペイロード(Avro バイナリ、Protobuf、JSON Schema の場合は上と同じ JSON)です。キーは引き続き `deviceId/tag` です。`content-type` は `application/avro`、`application/x-protobuf`、`application/json` のいずれかです。

スキーマは、フィールドごとに JSON と同じ内容を表します。読み取り値は `ts`(Avro では `timestamp-micros`、Protobuf では `ts_micros`、JSON Schema では日時文字列)、`deviceId`、`tag`、`value`(null 可)、`text`(null 可)、`nonFinite`、`quality`、`unit` で、イベントは `at`、`severity`、`category`、`subject`、`actor`、`message`、`detail` です。最後のフィールドは、Avro と Protobuf でその行がテキストとして持っていた JSON です。フィールドは既定値付きで追加されるだけなので、後方互換に設定されたレジストリは受け付け続けます。

Avro は [hamba/avro](https://github.com/hamba/avro)(MIT)の上に作った HotLoop 独自のエンコーダーで、Protobuf は Go の protobuf ライブラリのワイヤーエンコーディングで書き出します。

**読み取り値のトピックに届くもの。**HotLoop は、読み取り値ごとに JSON オブジェクトを 1 つ書きます。キーは `deviceId/tag` なので、1 つのタグの読み取り値は 1 つのパーティションで順序が保たれます。

```json
{"ts":"2026-10-31T12:00:00.123456Z","deviceId":"press-01","tag":"Zone1_Temp","value":21.5,"quality":"good","unit":"°C"}
{"ts":"2026-10-31T12:00:00Z","deviceId":"press-01","tag":"Program","value":null,"text":"Grade A","quality":"good"}
{"ts":"2026-10-31T12:00:00Z","deviceId":"press-01","tag":"Speed","value":null,"nonFinite":"NaN","quality":"bad"}
```

数値は `value` で、テキストは `text` で `value` は null です。JSON は NaN や無限大を運べないので、それらは `nonFinite`(`NaN`、`+Inf`、`-Inf`)で示され、`value` は null です。HotLoop はここにフィールドを足すだけで、変えることはありません。ヘッダーは `hotloop-type: reading` と `content-type: application/json` です。レコード自身のタイムスタンプは作られた時刻で、読み取りの時刻は `ts` です。

**イベントのトピックに届くもの。**HotLoop は、システムログの 1 行ごとに JSON オブジェクトを 1 つ書きます。キーはそのサブジェクトで、なければカテゴリーです。ヘッダーは `hotloop-type: event` です。

```json
{"at":"2026-10-31T12:00:00.456Z","severity":"warning","category":"alarm","subject":"press-01/Zone1_Temp",
 "actor":"system","message":"Zone 1 is over 250","detail":{"limit":250,"value":251.5}}
```

`detail` は、その行が運んでいた JSON をそのまま JSON として、JSON でなければテキストとして入れたものです。HotLoop は、ヒストリアンのターゲット自身についての行を除きます。止まったブローカーが、自分自身に自分の停止を報告することになるからです。

**読み取り値は少なくとも 1 回、イベントはベストエフォートです。**

- 読み取り値:ブローカーの同期レプリカがすべて配信を確認します。停止後の追いつきは、先に出たものと重なるので、読み取り値が 2 回届くことがあります。`deviceId`、`tag`、`ts` が重複を示し、気にする消費者は繰り返しを捨てます。ブローカーに届かなかった読み取り値は未送信として残り、データベースと同じく、HotLoop 自身の履歴から送られます。
- イベントはライブのフィードで、追いつくための履歴がありません。ブローカーが不在の間、またはバッファが満杯のときに作られたものは失われます。ターゲットのステータスが数え(`eventsLost`)、Settings のカードがそう伝えます。
- 書き込みの途中で消えたブローカーは、25 秒以内にターゲットを**停止**にします。その書き込みの読み取り値は未送信です。そうでなければ franz-go は、届かなかったと証明できない書き込みを永遠に待ちます。HotLoop はそれをあきらめさせるので、重複がありえます。
- メッセージより大きな読み取り値は、ブローカーが決して受け付けません。HotLoop は自分で拒否し、数え、システムログに名前を出します。同じバッチの残りは送られます。

## Azure Event Hubs と Microsoft Fabric

読み取り値を Azure Event Hubs に、またはカスタムエンドポイント経由で Microsoft Fabric Eventstream に送れます。どちらもポート 9093 の Kafka API で答えます。種類は `eventhubs` と `fabric` の 2 つです。上に書いたことはすべて当てはまります。トピック上の JSON、キュー、追いつき、少なくとも 1 回の約束は同じです。これらの種類が代わりに決めるのは、ログインです。

```json
{"id":"cloud","name":"Plant to Azure","kind":"eventhubs",
 "password":"Endpoint=sb://plant.servicebus.windows.net/;SharedAccessKeyName=send;SharedAccessKey=...;EntityPath=press-line"}
```

- パスワードは、Azure がイベントハブに対して出す**接続文字列**です。Settings の Shared access policies にあります。Fabric では、Eventstream のカスタムエンドポイントの Kafka タブです。HotLoop は `Endpoint=` から名前空間を、`EntityPath=` からハブを読むので、文字列だけで 1 つのターゲットになります。文字列が名前空間のもので `EntityPath` がないときは、`address`(`name.servicebus.windows.net`)と `table`(ハブ)も指定してください。
- TLS はオン、ログインはユーザー `$ConnectionString` の SASL PLAIN、ポートは 9093 です。これらの種類では、どれも変えられず、`insecureSkipVerify` は無視されます。
- **イベントハブは存在している必要があります。**Kafka クライアントが求めても Azure は作らないので、HotLoop も作ろうとしません。ハブがなければ、ターゲットは「there is no event hub named ...」とともに停止です。ハブを作れば、自動的に接続します。
- システムログのフィード(`eventsTopic`)は、作った 2 つ目のハブを API で指定しない限りオフです。
- プロデューサーはすべてのレプリカに確認を求めます。冪等な書き込みは求めません。再試行は 2 回届くことがあり、ストリームはそれをすでに示しています。`deviceId`、`tag`、`ts` が重複を示します。
- **Send** 権限の共有アクセスポリシーがあれば足ります。Basic 階層の名前空間には Kafka エンドポイントがまったくない(Azure の制限)ので、Standard 以上を使ってください。

**確認済み:**ログイン、接続文字列、存在しないハブ、ターゲットの契約を、Apache Kafka 4.4.0 に対して確認しました。契約は、停止、再起動、ハングしたブローカー、保持期間をカバーします。ブローカーは、TLS、`$ConnectionString` ログイン、トピックの自動作成オフで動かしました。**次:**同じ契約を Azure Event Hubs の名前空間と Fabric Eventstream に対して実行します。

## Amazon S3 と S3 互換ストア

読み取り値を、Amazon S3 またはその API を話すものにオブジェクトとして書き込めます。Garage(EmberNET が自前で運用するストア)、MinIO、Ceph、Wasabi、Cloudflare R2 を含みます。各バッチは、1 行に 1 つの読み取り値の、改行区切り JSON の 1 オブジェクトです。Kafka の種類がトピックに置くのと同じ JSON です(上を参照)。そのため、一方を読むものは他方も読み、Athena、Fabric、Spark、DuckDB はどれもそのまま読めます。

```json
{"id":"archive","name":"Plant archive","kind":"s3","address":"","database":"plant-archive","table":"hotloop",
 "username":"AKIA...","password":"<secret access key>","options":{"region":"us-east-2"}}
```

- `address` はエンドポイントです。空なら、`options.region` の Amazon S3(`s3.us-east-2.amazonaws.com`、TLS 経由)です。自前のストアは `host:port` で、`useTls` はその設定どおりにオンかオフにします。Amazon 自身のエンドポイントは、バケットをホスト名に入れます。ほかのエンドポイントはパスに入れ、Garage と MinIO はそれを求めます。
- `database` はバケット、`table` はその中のフォルダーです(指定しなければ `hotloop`)。バケットは存在している必要があります。HotLoop は作りません。
- `username` はアクセスキー ID、`password` はシークレットアクセスキーです。キーには `s3:PutObject` と `s3:ListBucket` が必要です。HotLoop は接続時にバケットを確認し、書き込むからです。
- `options.region` は、リクエストを署名するリージョンで、指定しなければ `us-east-1` です。Garage は、設定されたものにしか答えず、そう伝えます。
- 自前の証明書を持つストアの CA は、Kafka と同じく `options.caCert` に入れます。

**キーの形:**`hotloop/dt=2026-12-06/hh=14/20261206T143000.123456Z-1a2b3c4d.jsonl`。フォルダーと時間は、バッチの最初の読み取り値のもの(UTC)です。末尾は、バッチ自身のハッシュの 16 進数 8 桁です。同じバッチを 2 回送れば同じキーで、自分自身を置き換えます。停止後の追いつきは、ライブで出たものと重なります。重なるだけのバッチは別のオブジェクトなので、Kafka の種類と同じく、ストリームは少なくとも 1 回です。`deviceId`、`tag`、`ts` が重複を示します。`dt=` と `hh=` のフォルダーは、Athena と Spark がパーティションとして読むものです。

間違ったキーは、ターゲットの停止です。間違ったシークレット、間違ったリージョン、存在しないバケットも同じです。ステータスには S3 が言ったことが出ます。HotLoop に Amazon SDK は入っていません。HotLoop は Signature Version 4 で自分でリクエストに署名し、そのテストは署名器を Amazon 自身の例と突き合わせています。

**確認済み:**ターゲットの契約全体、ログインとリージョンの拒否、書き込まれたすべてのオブジェクトの読み戻しを、Garage 2.4.1 に対して確認しました。契約は、停止、再起動、ハングしたストア、保持期間をカバーします。署名器は、Amazon のドキュメントにある 2 つの例で確認しました。**次:**同じ契約を Amazon S3 自体に対して実行します。

HotLoop は [franz-go](https://github.com/twmb/franz-go)(BSD-3-Clause)を通じて Kafka API を話します。Kerberos は [gokrb5](https://github.com/jcmturner/gokrb5)(寛容なライセンス)上のパッケージ、OAuth トークンは golang.org/x/oauth2(BSD-3-Clause)を使い、すべて `NOTICE` に明記されています。バイナリは約 5 MiB 増えました。

## 何に対して実行してきたか

すべての種類のターゲットが、実際のデータベースまたはブローカーに対して、実際に切断して復旧した停止を経て実行されています。ターゲットは最終的にHotLoopが保持するものと完全に同じ内容を持ち、停止中の再起動は次の起動で追いつき、ハングしたターゲットはポーリングも内蔵ヒストリアンも止めません。

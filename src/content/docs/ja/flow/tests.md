---
title: "フローの隣に置くテスト"
description: "フローの隣にテストファイルを書き、模擬クロックで実行し、デプロイをその結果に結び付けます。テストの外には何も出ません。"
---

「自分の変更でラインが止まるのでは」という問いは、デプロイの前に、変更する本人が答えを得るべきもので、午前 3 時に当番の人が得るものではありません。だから、フローにはテストを置けます。テストは、フローファイルの隣に置かれる YAML で、同じレビューを通ります:

```yaml
# line3.test.yaml
flows: line3.json            # relative to this file; flows.json if you leave it out
tests:
  - name: a high reading raises the alarm and nothing else
    inject:
      - node: reading                  # by name or by id
        msg: {topic: line3/temp, payload: 92.5}
    expect:
      - node: over limit?              # the Switch
        port: 1
        msg: {payload: 92.5}
        within: 500ms
      - node: over limit?
        port: 2
        nothing: true
      - node: alarm out                # a Debug: checked on what it received
        msg: {payload: HIGH}

  - name: a negative reading is caught, not alarmed on
    inject:
      - node: reading
        msg: {payload: -4}
    expect:
      - node: errors                   # a Catch node
        error: "out of range"
```

```bash
hotloop-flow test -junit report.xml line3.test.yaml
```

```
--- PASS: a high reading raises the alarm and nothing else (0.00s)
--- PASS: a negative reading is caught, not alarmed on (0.00s)
ok	line3.test.yaml	2 passed, 0 failed, 0 errors (0.00s)
```

これは実際のランタイムと実際のノードで、プロセスの中で動き、サーバーもエディターも要りません。すべてのテストが専用のランタイムを持つので、あるテストが Delay やコンテキストに残したものが、次のテストに漏れることはありません。

- **`inject`** はメッセージを順番に入れ、次のメッセージが入る前に 1 つずつ処理します。入力のあるノードはそこで受け取ります。Inject や MQTT In のようなソースは、自分が作ったかのように最初の出力から送り出します。メッセージを指定しない Inject ノードは、ボタンが押されます。
- **`expect`** はノードの出力を見張ります。ポートはエディタと同じく1から数えます。Debug のように出力のないノードは、受け取った内容で確認します。サブフローのインスタンスは、内部のどこから出てきたものでも、そのインスタンス自身の出力で見張ります。
- **`msg`** は、メッセージが含んでいなければならない内容です。指定したプロパティはすべて、その値で、深いところまで存在していなければなりません。メッセージのそれ以外は無視されるので、誰かが `msg.topic` を設定し始めても、ペイロードに関するテストは通り続けます。**`assert`** は、リテラルでは行えない検査のための、真になるべき JSONata 式です。**`error`** は、Catch ノードが捕まえたエラーが含んでいなければならないテキストです。
- **`within`** は期限です。遅れて届いたメッセージは失敗し、失敗にはどれだけ遅れたかが示されます。**`nothing: true`** と **`count: N`** は、フローが静かになってから検査されます。そのときはじめて「何も出てこなかった」に意味があるからです。1 つのポートに 2 つの期待があれば、その順序で 2 つのメッセージです。

テストは、待っていたことがすべて起き、フローがもうやることがなくなった時点で終わります。`timeout` は指定しなければ5秒で、次の節で説明するテスト自身のクロックで数えます。

失敗すると、代わりに何が出たか、どこが違うかが示されます。

```
--- FAIL: the alarm says LOW (0.00s)
    expect 1: debug "alarm out" (alarm-out): 1 message(s) received and none matched; the first one differs at msg.payload: wanted "LOW", got "HIGH"
      at 0s: {"payload":"HIGH","topic":"line3/temp"}
```

実行できないテストは、合格ではなくエラーです。原因は、フローにないノードを指名している、2 つのノードが名前を共有している、ノードにないポートを指定している、フロー内のノードが起動しない、のいずれかです。綴りの誤ったキーも同じです。`expcet:` はファイルを読む時点で拒否されます。黙ってスキップされた打ち間違いは、検査するものがないテストを残し、検査するものがないテストは通ってしまうからです。すべて合格でない場合は終了ステータス 1 になり、`-junit` はあらゆる CI システムが読むレポートを書き出します。

## テストのクロック上で

5 分の Delay を待つテストスイートは誰も回さないので、テストは待ちません。テストは自分のクロックを持ち、フロー内の何かが待っている次の対象へ、クロックを直接進めます。それは、解放される Delay、Trigger の 2 つ目のメッセージ、間隔や crontab の Inject、タイムアウトする Join や Batch、あきらめる Link Call などです。タイマーが発火し、フローはそれが送ったものを処理します。そのあとはじめて、クロックは次に期限が来るものを探します。順序は、本物の分が辿ったものと同じです。5 分の Delay は 1 ステップで、約 1 ミリ秒です。

```yaml
  - name: a reading at 4m pushes the watchdog's off out to 9m
    clock: 2026-10-05T06:00:00Z     # when the test starts; the real time if you leave it out
    timeout: 20m
    inject:
      - {node: watchdog, msg: {payload: reading}}
      - {node: watchdog, msg: {payload: reading}, at: 4m}   # at: on the test's clock
    expect:
      - {node: watchdog, msg: {payload: "on"}}
      - {node: watchdog, msg: {payload: "off"}, within: 9m}

  - name: and not a moment before
    timeout: 8m59s
    inject:
      - {node: watchdog, msg: {payload: reading}}
      - {node: watchdog, msg: {payload: reading}, at: 4m}
    expect:
      - {node: watchdog, count: 1}  # the "on", and nothing else yet
```

**`at`** は、テストのクロック上の一瞬に注入を置き、その前に期限が来るものがすべて先に起こります。**`within`** と **`timeout`** も、そのクロックで動きます。10 分ごとに Inject があるフローでの `timeout: 1h` は、6 ティックと数ミリ秒です。**`clock`** は、時刻を気にするフローのために、テストの開始時刻を設定します。6 時半に発火する crontab は、テストのクロックが 6 時半を示したときに発火します。Function ノードの `Date`、Inject のタイムスタンプ、日付を設定する Change ノード、クッキーの `Expires` は、すべて同じクロックを読みます。そのため、時刻を記録して比較するフローは、テストの中でも自分自身と一致します。

スイートは、パレットのあらゆるタイミングノードを、これを使ってミリ秒単位で検証します。対象は、固定、ランダム、レート、時刻指定の各モードの Delay、延長付きの Trigger、間隔、起動時に 1 回、crontab の Inject、Join と Batch のタイムアウト、応答が来ない Link Call です。現場の 1 時間分を含めて、そのすべてが 1 秒よりずっと短い時間で動きます。クロックは CPU を使わないので、実時間で 1 分たっても忙しいままのフローは、スイートを固まらせる代わりにテストを失敗させます。JSONata の `$now()` と `$millis()` は、引き続き壁時計を読みます。

## エディタからのテスト

動いているフローのためにテストを書く人はいません。止まった日に書きますが、それでは1日遅れです。そこでエディタは、フローがいま行ったことから、2クリックでテストを作ります。

デバッグサイドバーのすべてのメッセージには **Test** ボタンがあります。クリックすると、エディターがそのメッセージそのものからテストの下書きを作ります。ソースに入ってきたものをもう一度入れ、この Debug ノードが示したものを期待します。好きなように変えてください。タイムスタンプのある値は、ミリ秒で固定するより `assert` で確認するほうが適しています。**Add to tests** をクリックすると、フローファイルの隣のスイートの末尾に入ります。そこにすでに書かれていたものは、コメントを含めて、そのまま残ります。スイートにすでにある名前には、何かを置き換える代わりに、末尾に番号が付きます。

エディターが何が入ってきたかを知っているのは、ランタイムが、ソースからフローに入った直近 64 件のメッセージと、Debug ノードに届いた直近 64 件を保持しているからです。メッセージがノードからノードへ運ぶ ID で整理します。これはサイズ上限のあるリングで、64 KB を超えるメッセージは保持されないので、ポッドを膨らませることはありません。押し出されたメッセージや、途中でノードが新しいものに置き換えたメッセージは、下書きにできません。エディターは、何が入ったかを推測せず、そのことを伝えます。

**Tests** パネルは、デプロイ済みかどうかにかかわらず、作業コピーに対してスイートを実行するので、デプロイの前に分かります。合格したテストが通ったすべてのノードにはチェックマークが付きます。失敗が関係するすべてのノードには、ホバーで理由が出る×印が付き、失敗をクリックするとそのノードに移動します。何かを編集するとマークは消えます。もう存在しないフローを表しているからです。**Edit** はスイート全体を YAML として開きます。[ゲート](#デプロイゲート)が拒否したデプロイも同じパネルに表示され、失敗はノードに付きます。

これらすべてが、プルリクエストのたびに本物のブラウザで本物のバイナリを相手に実行されます。

## デプロイゲート

誰かのノートパソコンでのテストは、その人がノートパソコンで持っていたフローを証明します。ゲートは、デプロイされるフローを証明します。スイートは、テスト対象のフローファイルの隣、つまりインスタンス上に置いてください。`data/flows.json` の隣の `data/flows.test.yaml` で、`PUT /tests` かエディターを通して扱います。`tests.gate` をオンにすると、すべてのデプロイが、これから置くフローに対してスイートを実行します。通らなかったものは、レポート全体を付けた 422 で拒否されます:

```
$ hotloop-flow deploy -file flows.json -note "raise the alarm at 95"
1 changed

Tab "Line 3" (t1)
  ~ switch "over limit?" (chk)
      rules[0].v: "80" -> "95"
hotloop-flow: the deploy was refused: 1 of 2 flow tests didn't pass, and the flows already running are untouched; "a high reading raises the alarm and nothing else": expect 1: switch "over limit?" (chk): nothing sent from port 1

--- FAIL: a high reading raises the alarm and nothing else (0.00s)
    expect 1: switch "over limit?" (chk): nothing sent from port 1
    expect 2: switch "over limit?" (chk): expected nothing, and 1 message(s) sent from port 2
      at 0s: {"payload":92.5,"topic":"line3/temp"}
    expect 3: debug "alarm out" (alarm-out): nothing received
--- PASS: a negative reading is caught, not alarmed on (0.00s)
FAIL	flows.test.yaml	1 passed, 1 failed, 0 errors (0.00s)
```

これは実際の実行で、バイナリを使い、ゲートをオンにし、このセクションの冒頭のスイートをフローファイルの隣に置き、デプロイトークンを使っています。

**すでに動いているフローは気づきません。** ゲートは 1 バイトも書かれる前に動くので、フローファイルの変更も、認証情報の変更も、デプロイ記録も、再起動もありません。拒否は、テストが失敗したと伝える `deploy.refused` として監査証跡に残ります。そして、テストはサーバープロセスの中ではまったく動きません。同じバイナリを `hotloop-flow test -stdin` として動かす子プロセスで動き、候補のフローとスイートが stdin で渡されます。テストはフロー内のすべてのノードを起動し、その一部は、ID による Link In やパスによる HTTP ルートのように、プロセス全体が共有する場所に登録します。ここで動かすと、候補の Link In は、起動した瞬間に稼働中のものの代わりに応答してしまいます。子プロセスなら、テストはラインが使うものには一切触れません。自前のゴルーチンでパニックを起こしたノードが落とすのはテストであって現場ではなく、子プロセスが終了すればメモリも戻ります。テストはそれを厳しい形で証明します。拒否された候補にも同じ Link In があり、拒否のあとも、稼働中のフローのリンクを通るメッセージはちゃんと届きます。

知っておくべき決定が 3 つあります。**既定でオンです。** フローファイルの隣にスイートがなければ失敗するものがないので、デプロイは通り、検査されなかったと伝えます。誰かがスイートを書いた日から、すべてのデプロイがそれを実行し、`tests.gate: false` は検査なしでデプロイします。**実行できないテストは合格になりません。** 起動しない子プロセス、または `tests.timeout` より長い実行は、デプロイを拒否し、そのどちらかを伝えます。**ロールバックはゲートを通りません。** ロールバックは、悪い状態から、すでに動いたことのある状態へ戻る手段であり、今日のテストで足止めすれば障害が長引きます。ゲートがオンでスイートがなければ、失敗するものはありません。デプロイは通り、ログが検査されなかった理由を示します。

## コンテキストと認証情報

すべてのテストは、前のテストが何を残していようと、空のコンテキストで始まります。あるテストが 42 まで進めたカウンターは、次のテストの出発点ではありません。2 つ目のテストが、1 つ目が先に動いたときだけ通るスイートは、誰かがテストを 1 つだけ実行する日に誤解を招きます。そのため、カウンターが 41 でなければならないテストは、そう明記し、終わったときにコンテキストが何を保持していなければならないかも明記します:

```yaml
  - name: picks up where the line left off
    context:                        # what the test starts with
      global: {limit: 90}
      flow: {Line 3: {count: 41}}   # flow context, by tab label or id
    credentials:                    # by node name or id; never the real ones
      historian: {token: test-token}
      plc api: {password: s3cret}
    inject: [{node: count, msg: {payload: 95}}]
    expect:
      - {node: out, msg: {count: 42}}
      - context:                    # what it holds at the end
          global: {alarm: true}
          flow: {Line 3: {count: 42}}
          node: {count: {last: 95}} # node context, by node name or id
```

期待の中の `context` は `msg` と同じように照合され、`null` はそのキーが設定されていてはならないことを意味します。よくある原因は打ち間違いなので、失敗は、そのスコープが実際に何を保持しているかを伝えます: `flow context of "Line 3" (t1): cuont: not set; it holds count`。

テストは本物の認証情報を見ることがありません。自分が指定したものだけで動き、だからこそテストをコミットしても安全です。認証情報は、本物と同じようにノードに届きます。HTTP リクエストのパスワードは、そのリクエストが送ったはずの `Authorization` ヘッダーに現れ、トークンなしでは起動しない InfluxDB の設定は、テストのトークンで起動します。`ew_credentialFiles` を通じてマウントされたファイルからパスワードを読むノードは、そのフィールドに対して、代わりにテストの認証情報を受け取ります。テストはディスクから何も読まないからです。テストが何も指定していなければ、空のものを受け取ります。

テストの間、コンテキストはメモリ上にあり、状態データベースには決して置かれません。したがってテストは、稼働中のフローが残したものを読まず、彼らに何も残しません。フィクスチャーはテスト内の YAML であり、データベースのふりをしたファイルではありません。

## テストの外には何も出ません

MQTT Out を本当に実行するテストは、現場のブローカーに公開してしまい、その時点でそれはテストではなくデプロイです。そのため、テストの間、プロセスの外の世界と通信するすべてのノードには代役が付きます。対象は、MQTT の入力と出力、HTTP の入力、応答、リクエスト、PostgreSQL、InfluxDB、TCP と UDP の入力、出力、リクエスト、WebSocket の入力と出力およびその背後のリスナーとクライアント、ファイルノード、`exec`、`scan`、`netinfo` です。

ノードは、ワイヤーの直前まで、自分の仕事をすべて行います。MQTT Out はトピック、QoS、バイト列を割り出します。HTTP Request は URL を組み立て、ボディを作り、リダイレクトを追い、PostgreSQL ノードは SQL とそのパラメーターを組み立てます。そのうえでそれを代役に渡し、代役はそれを記録して、テストが用意したとおりに応答します。用意がなければ、応答は「何もなし」と成功です。行なし、空の 200、0 で終了したコマンドです。ソース(MQTT In、HTTP In、TCP と UDP の In、WebSocket In、Watch)は購読も待ち受けもポーリングもしないので、届くのはテストが注入したものです。

```yaml
  - name: the limit comes from the database and the alarm goes to the broker
    inject:
      - node: reading
        msg: {topic: "3", payload: 92.5}
    replies:
      - node: lookup limit                   # a PostgreSQL query
        reply: {rows: [{limit_c: 90}]}
      - node: maintenance api                # an HTTP Request
        reply: {statusCode: 503, payload: {error: down for maintenance}}
      - node: historian                      # InfluxDB, and it's down
        error: connection refused
    expect:
      - node: lookup limit
        sent: {query: "select limit_c from limits where line = $1", params: ["3"]}
      - node: to the plant                   # an MQTT Out
        sent: {topic: line3/alarm, payload: HIGH, qos: 1, retain: true}
      - node: errors
        error: connection refused
```

**`sent`** は、ノードが送ったはずの内容で、`msg` と同じように照合します。**`replies`** は、返ってくるものを台本にします。ノードに列挙された最初の応答が最初の呼び出しに、次の応答が 2 回目の呼び出しに答え、最後の応答が答え続けるので、「答えて、それから止まった」は 2 行です。**`error`** は、本物と同じように呼び出しを失敗させるので、ヒストリアンが止まったときにフローが辿る経路を、ヒストリアンが実際に止まる前にテストできます。

| ノード | `sent` | `reply` |
|---|---|---|
| MQTT Out | `topic`, `payload`, `qos`, `retain` | |
| HTTP Request | `method`, `url`, `headers`, `payload` | `statusCode` (200), `headers`, `payload` |
| HTTP Response | `statusCode`, `headers`, `payload` | |
| PostgreSQL | `query`, `params` | クエリは `rows`、insert は `rowCount` |
| InfluxDB | `line`、ラインプロトコル | |
| TCP Out, UDP Out | `host`, `port`, `payload` (返信時は `session`) | |
| TCP Request | `host`, `port`, `payload` | `payload`、ノードが本物の応答を読むのと同じ方法で読む |
| WebSocket Out | `payload` (返信時は `session`) | |
| File | `filename`, `action`, `payload` | |
| File In | `filename` | `payload`、内容 |
| exec | `command`, `args` | `stdout`, `stderr`, `code` (0) |
| scan | `range`, `ports` | `devices` |
| netinfo | | `interfaces` |

一部のものはフローではなくボックスに属するので、テストはそれらをデプロイに任せます。`exec` の許可リスト、パスと探索のスコープ、`tls-config` の証明書です。テストの間は何も実行せず、開かず、探らず、ダイヤルしないので、囲い込むものも暗号化するものもありません。デプロイは、着地したボックスで、これらすべてに引き続き応答します。

実証は、これらすべてのノードを、テストが保持する TCP ポート、UDP ポート、ディレクトリに向けるテストです。すべてのノードに 1 つの値を通し、それぞれが送ったはずの内容をバイト単位で確認します。そのあとで数えます。接続ゼロ、データグラムゼロ、書き込まれたファイルなし、実行されたものなし。外に出ていくのに代役がないノードは、何かが動く前に名前を挙げて拒否されます。誰かが 1 つ追加すると、パレットテストは失敗します。

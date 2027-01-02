---
title: "アラーム通知"
description: "ntfy、Gotify、Discord、Webhook、メールにアラームを送り、署名付きの1回限りのリンクでスマートフォンから確認応答できます。"
---

午前 3 時に画面を見ている人はいないので、HotLoop は対応できる人に連絡します。アラームが**発生**すると、そのアラームが優先度の下限を満たす有効なチャネルのすべてに通知を送ります。アラームの通知は 4.10.0 から提供されており、4.23.6 からは Helm チャートでオンです(`HOTLOOP_NOTIFY_ENABLED`)。チャネルに宛先を与えるまでは何も送りません。連絡する相手がいないデプロイには、設定するものがありません。

## 発生したときだけ電話に連絡する理由

アラームエンジンは、ISA-18.2 のあらゆる遷移で動作します。発生、復帰、確認、保留、保留解除です。このパッケージはそのすべてを聞き、実際に動くのはそのうちの 1 つだけです。遷移のたびに連絡すれば、オペレーターが自分のアラームを確認したときにスマホが鳴ります。アラームが復帰したときも、誰かが保留にしたときも、また鳴ります。それでは、誤動作するアラームがアラームを無視させるのと同じように、連絡を読まずに払いのける癖がついてしまいます。発生は、画面の前にいない人が必要な、ただ 1 つのイベントです。だから連絡するのはそれだけです。

もう 1 つの連絡はエスカレーションです。誰もアラームを確認せず、ポリシーが次の人に伝えるよう言っているとき、同じアラームが別の人に届きます。「エスカレーション」を参照してください。

保留解除に見えて、実は発生というケースが 1 つあります。アラームが保留されている間に条件が成立しても、誰にも伝わっていません。保留がタイムアウトか手動で終わると、エンジンは保留解除を記録し、続いて発生を記録します。この発生が連絡します。保留されたときにアラーム状態で、今もそうであるアラームは、未確認のまま戻り、2 回目の連絡はありません。最初に連絡済みだからです。

## ベンダー SDK も有料アカウントも不要で、電話に連絡する 6 つのチャネル

提供されるチャネルは 6 つで、これがすべてです。やらないこととその理由は、[HotLoop ロードマップ](/ja/roadmap/)の「通知」を参照してください。どれもベンダー SDK も有料アカウントも要りません。クラウド連携は、オペレーターが設定する、任意の外向き接続で、アプリの動作に必要になることはありません。

- **ntfy**:スマホへのプッシュで、アラームをそのまま HotLoop に確認する **Acknowledge** ボタンがあります。無料で、サーバーはインターネットなしでプラントネットワーク上で動かせます。「Acknowledge ボタン付きの ntfy プッシュを設定する」を参照してください。
- **Gotify**:インターネットなしで動く、無料でセルフホストのプッシュです。ボタンも iPhone アプリもないので、連絡するだけで、返信は受けません。「インターネットのないプラントで Gotify プッシュを設定する」を参照してください。
- **テキストメッセージ**:EmberNET の電話システム(Rung)を通した SMS です。一覧にした各番号に、アラームの優先度、名前、メッセージ、発生源を含む短いテキストが 1 通届きます。ボタンはないので、連絡するだけです。「すでに運用している電話システムでアラームのテキストを送る」を参照してください。
- **Discord webhook**:Discord チャネルの埋め込みで、優先度で色分けされ、タグ、値、上限、エリア、ラインが入ります。URL を貼るだけで動き、Critical のアラームではロールにメンションできます。ボタンはありません。「Discord はチャネルに連絡し、Acknowledge と Shelve の操作を受け付ける」を参照してください。
- **Discord ボット**:同じメッセージに、アラームに作用して、押した人を記録する **Acknowledge** と **Shelve** のボタンが付きます。押した操作は、HotLoop が Discord に開く接続で戻るので、プラントに公開アドレスは要りません。「Discord はチャネルに連絡し、Acknowledge と Shelve の操作を受け付ける」を参照してください。
- **Webhook**:設定された URL への、HotLoop 独自の JSON 本文の POST です。フィールドは `alarmId`、`name`、`priority`、`priorityLabel`、`message`、`deviceId`、`tagName`、`raisedAt`、`event` です。`event` は `raised`、エスカレーションでは `escalated` です。送った JSON を受け取るものなら何でも動きます。小さな HTTP リスナーの後ろの独自スクリプト、Node-RED、ワークフローツールの「任意の webhook を受け取る」トリガーなどです。ntfy のトピックに向けると、生の JSON をテキストにして連絡するので、代わりに ntfy チャネルを使ってください。サマリー(「レート制限とサマリー」を参照)では `event` が `summary` で、その中のすべてのアラームを示す `alarms` のリストがあります。

Webhook は、自分の形の本文を求めるサービスには合いません。Discord は `content` も `embeds` もないので 400 を返します。Slack、Teams、Google Chat は独自のテキストフィールドを求めます。Pushover は `token`、`user`、`message` のフィールドを、PagerDuty の Events API は `routing_key`、`event_action`、`payload` を求めます。Discord には、Discord が期待する本文を作る Discord チャネルを使ってください。

- **SMTP によるメール**:すでに運用しているリレーを通して送ります。社内のメールサーバー、プロバイダーの SMTP エンドポイント、セルフホストのリレーのどれでも構いません。API キーもベンダーのライブラリも要らず、HotLoop 自身が作るプレーンテキストのメッセージだけです。多くのスマホは、メールをそれだけでプッシュとして表示します。多くの連絡ツールは、メールから SMS へのブリッジアドレスも連絡先として受け付けるので、このチャネル 1 つで、購入するものなしに「電話に連絡する」の大部分をカバーします。

## アラームの送り先：設定

どのチャネルも既定でオンで、送り先ができるまで待機しています。宛先のない有効なチャネルが、HotLoop の起動を止めることは決してなく、待機してそう伝えます。管理者は、Settings の「Where alarms and readings go」で、各チャネルの宛先を設定します。

- webhook の URL
- メールのリレーと受信者
- ntfy のサーバーとトピック
- Gotify のサーバーとトークン
- Discord の webhook の URL
- Discord ボットのトークンとチャネル
- エッジパブリッシャーのブローカーと Sparkplug グループ

各チャネルは、何をしているか(送信中、宛先待ち、オフ)と、何が足りないかを表示します。

- アラームチャネルは、設定を保存した瞬間に反映されます。ディスパッチャーがその場で作り直され、古いチャネルが保留していたものが先に送られ、Discordボットの接続は新しい接続を開く前に閉じられます。その後、**テスト送信**（`POST /api/notify/test`）は、保存したばかりのチャネルに届きます。
- エッジパブリッシャーはキューのファイルとSparkplugノードを所有しているため、その送り先はHotLoopの起動時に読み込まれます。画面には「Saved, applies when HotLoop restarts」と表示されます。
- そこに保存された内容は、初期値を与えるだけのチャートや環境変数より優先されます。空のままの値は保存済みの値を保持し、クリアはそれを削除します。シークレット（WebhookのURL、ntfyのトピック、トークン、パスワード）は二度と表示されず、設定済みかどうかだけが表示され、HotLoopにシークレットキーがあればデータベース内で封印されます。
- 送り先は、何かを保存する前に、起動時に環境変数を検証するのと同じ方法で検証され、誤った送り先は何が悪いか（値は決して表示しない）を示して拒否されます。
- チャネルごとのスイッチで、そのチャネルを完全にオフにできます。オフはチャネルなし、送信なしを意味します。
- `GET /api/destinations`と`PUT /api/destinations/{kind}`がルートで、PUTには`settings.write`が必要です。[HTTP API](/ja/iot/api/)を参照してください。

## webhook の URL をどのログにも出さない

多くの受信側では、URL はパスワードです。Discord はトークンをパス(`/api/webhooks/{id}/{token}`)に入れ、ntfy は `?auth=` で受け取り、Google Chat は `?key=` と `?token=` です。URL を持つ人は誰でも、あなたのチャネルに投稿できます。そのため、送信に失敗したとき、エラーにはスキームとホストだけが示され、それ以外は出ません。

```
webhook request to https://discord.com failed: context deadline exceeded
webhook https://ntfy.example.com returned 401 Unauthorized
```

同じ文言が、ログ、監査イベント、`POST /api/notify/test` のレスポンスに出ます。ホストがあれば、どの受信側が壊れたかはわかり、パスとクエリがプロセスの外に出ることはありません。起動時の検証に失敗した URL も、そのエラーでは繰り返されません。URL を見るには、設定した場所の `HOTLOOP_NOTIFY_WEBHOOK_URL` を読んでください。

## Acknowledge ボタン付きの ntfy プッシュを設定する

[ntfy](https://ntfy.sh) はパブリッシュ/サブスクライブ型のプッシュサーバーです。HotLoop は各アラームをトピックに発行し、スマホの ntfy アプリがそれを購読します。

1. サーバーを動かすか、ntfy.sh を使います。プラントネットワークでは自前で動かし(`binwiederhier/ntfy`、コンテナ 1 つ)、固く守ってください。`auth-default-access: deny-all` を設定し、HotLoop がトピックに書き込めるユーザーと、各人がそれを読めるユーザーを作ります。ntfy.sh や誰でも届くサーバーでは、**トピック名がパスワードです**。推測した人は誰でもアラームを読めるからです。長くランダムにしてください。
2. HotLoop に、そのユーザーのアクセストークン(`ntfy token add hotloop`)か、ユーザー名とパスワードを与えます。
3. `HOTLOOP_PUBLIC_URL` を、スマホが HotLoop に届くアドレスにします。たとえば `https://hotloop.plant.example` です。これがないと、通知は届きますが、Acknowledge ボタンもタップして開く操作もありません。スマホには、どちらの送り先もないからです。
4. 設定して再起動します。

```
HOTLOOP_NOTIFY_ENABLED=true
HOTLOOP_NOTIFY_NTFY_ENABLED=true
HOTLOOP_NOTIFY_NTFY_URL=https://ntfy.plant.example
HOTLOOP_NOTIFY_NTFY_TOPIC=boiler-house-alarms
HOTLOOP_NOTIFY_NTFY_TOKEN=tk_...
HOTLOOP_PUBLIC_URL=https://hotloop.plant.example
```

5. `POST /api/notify/test` はテスト通知を送ります。確認するアラームがないので、Acknowledge ボタンはありません。

URL はサーバーだけです。トピックは別の設定に入れ、URL には入れません。これで、どの部分が秘密かが HotLoop にわかり、すべてのエラー、ログの行、監査イベントから除かれます。

届く内容は次のとおりです。

| <span class="sr-only">詳細</span> | <span class="sr-only">詳細</span> |
|---|---|
| タイトル | アラーム名 |
| 本文 | アラームのメッセージ、優先度、発生元(`device/tag`)、発生時刻 |
| 優先度 | 重大は5(最大。Androidでは、許可していればサイレントモードを突破できます)、高は4、中は3、低は2 |
| タグ | 重大度別の絵文字と、単語で表した優先度。スマートフォンの一覧をざっと見分けられます |
| タップ | `HOTLOOP_PUBLIC_URL`が設定されていれば、HotLoopのアラーム一覧を開きます |
| ボタン | `HOTLOOP_PUBLIC_URL`が設定されていれば**確認応答**。「確認応答リンク」を参照してください |

### インターネットのないプラントでの iPhone と ntfy

Android は、インターネットなしでも動きます。ntfy アプリは、お使いのサーバーへの自前の接続を保ち、プラントの Wi-Fi ですべてのメッセージを即座に受け取ります。

iPhone には、もう 1 つ手順があります。Apple は、プッシュを自社のサーバー(APNs)経由でしか通さず、APNs と話せるのは ntfy.sh だけです。セルフホストのサーバーに `upstream-base-url: https://ntfy.sh` を設定します。すると、サーバーはメッセージの内容を含まない、「このトピックに何かが届いた」というだけのポーリング要求を ntfy.sh に転送します。ntfy.sh がスマホを起こし、スマホはメッセージをお使いのサーバーから取得します。インターネットのないプラントでは、iPhone はアプリを開いたときに、セルフホストの ntfy のメッセージを見ます。エアギャップのプラントで iPhone を持ち歩く人がいますか。その場合は、リレー経由のメールか、プラントが届くなら Discord で連絡してください。Gotify には iPhone アプリがまったくありません。

Acknowledge ボタンは、スマホから `HOTLOOP_PUBLIC_URL` への要求です。スマホには、プラントの Wi-Fi か VPN 経由で、そのアドレスへの経路が必要です。どちらのプラットフォームでも同じように動きます。

## インターネットのないプラントで Gotify プッシュを設定する

[Gotify](https://gotify.net) は、Android アプリを持つ小さなセルフホストのプッシュサーバーです。インターネットも、どこのアカウントも要りません。

1. `gotify/server`を起動し、そのWeb UIにログインします。
2. **Apps**の下で、HotLoopという名前のアプリケーションを作成します。そのトークンをコピーします。
3. 設定して再起動します。

```
HOTLOOP_NOTIFY_ENABLED=true
HOTLOOP_NOTIFY_GOTIFY_ENABLED=true
HOTLOOP_NOTIFY_GOTIFY_URL=https://gotify.plant.example
HOTLOOP_NOTIFY_GOTIFY_TOKEN=A...
HOTLOOP_PUBLIC_URL=https://hotloop.plant.example
```

トークンは `X-Gotify-Key` ヘッダーに入ります。`?token=` として URL に入ることは決してありません。そこではすべてのプロキシのアクセスログに残ってしまうからです。

優先度は、Android アプリがそれをどう扱うかに対応します。Critical の 10 と High の 8 は高い重要度で、音とヘッドアップのポップアップが付きます。Medium の 5 は音の付く通常の通知で、Low の 2 は無音です。メッセージは Markdown で、アラームの名前は太字、詳細は一覧です。アラーム自身のテキストはエスケープされるので、アスタリスクを含む名前は、その名前のまま読めます。`HOTLOOP_PUBLIC_URL` が設定されていれば、タップすると HotLoop のアラーム一覧が開きます。

**HotLoop での確認。**Gotify の通知にはアクションボタンがなく、通常の GET で確認するリンクで偽のボタンを作ることもしません。リンクのプレビューやセキュリティスキャナーは、勝手にリンクを開きます。ロボットがアラームを確認してはなりません。Gotify には**iPhone アプリもありません**。

## すでに運用している電話システムでアラームのテキストを送る

HotLoop は、すでに運用している電話システムの Rung を通してテキストを送り、通信事業者と自分で話すことはありません。**Settings > Where alarms and readings go** で **Text message** を開き、3 つを入力します。

- **Phone system endpoint**:お使いの Rung のテキストのエンドポイントです。EmberNET では、ポッドは Flux の名前の DNS を持たないので、HotLoop は EmberNET の Flux トンネルをアプリの隣で動かします(チャートの Flux サイドカーで、既定でオン、Store がそのリリースの Flux ID を作ると起動します)。ID のないインストールは、いつもどおり起動して動作し、トンネルもテキストもありません。
- **Token**:Rung がこのデプロイのために発行したトークンです。シークレットで、二度と表示されません。
- **Phone numbers**:カンマ区切りで、米国またはカナダの番号を、どんな書き方でも構いません(`216-555-0100`、`+1 216 555 0100`)。

チャネルの優先度(既定は High)以上のアラームごとに、すべての番号へ 1 通のテキストが送られます。例は `Critical: Battery voltage very low, Battery at 41.20 V, below 42 V (shunt/battery_voltage)` です。テキストは 450 文字で切られ、サマリーは最初の 3 つのアラームを挙げて、残りを数えます。Rung が拒否した番号が、ほかを止めることはありません。エラーは、何件失敗したかを示し、どの番号かは示しません。チャートは同じ設定を `notify.sms`(`url`、`token` または `existingSecret`、`to`、`minPriority`)で受け取ります。環境では `HOTLOOP_NOTIFY_SMS_URL`、`_TOKEN`、`_TO`、`_MIN_PRIORITY`、`_ENABLED` です。

## Discord はチャネルに連絡し、Acknowledge と Shelve の操作を受け付ける

Discord には 2 通りあります。webhook はポケベルで、URL を貼るとアラームがチャネルに届きます。ボットは双方向で、同じメッセージに **Acknowledge** と **Shelve** のボタンが付き、監査記録には誰が押したかが残ります。どちらも、プラントがインターネット経由で Discord に届く必要があります。つまり `discord.com` への外向き HTTPS で、ボットでは `*.discord.gg` への WebSocket です。Discord がプラントに届く必要はありません。

### Discord チャネルに届くもの

| <span class="sr-only">詳細</span> | <span class="sr-only">詳細</span> |
|---|---|
| テキスト | `[Critical] Boiler Trip`。スマートフォンのプッシュ通知に表示される内容です。重大なアラームでは、その前に設定したロールへのメンションが付きます |
| 埋め込みタイトル | 同じ内容で、`HOTLOOP_PUBLIC_URL`が設定されていればHotLoopのアラーム一覧へのリンクになります |
| 色 | 重大は赤、高はオレンジ、中は黄、低は青 |
| 説明 | アラームのメッセージ |
| フィールド | タグ(`device/tag`)、値(アラームを発生させた測定値)、限界値(定義にある`hi 90`)、エリア / ライン(デバイスから)、発生(各閲覧者のタイムゾーンで) |
| フッター | `HotLoop | <HOTLOOP_PLANT_NAME>`。複数のプラントがあるサーバーで区別できます(プラント名が未設定なら`HotLoop`のみ) |
| ボタン(ボットのみ) | 確認応答、1時間保留、HotLoopで開く |

大量に発生すると、ほかのすべてのチャネルと同じくサマリーになります。最初の 5 件が送られ、そのあと 1 つのメッセージが残りを一覧にし、ほかの件数を示すので、件数が切れることはありません。

Discord は長すぎるメッセージを拒否します。テキスト 2000 文字、タイトル 256、説明 4096、フィールド 25、全体で 6000 です。拒否されたメッセージは、出ていかなかった連絡です。そのため HotLoop は、文字の境界で収まるように切り、切ったところを `...` で示します。

### 誤ってメンションされる人はいません

すべてのメッセージは `allowed_mentions: {"parse": []}` つきで送られます。これがないと、Discord はテキストがメンションするものにメンションを送るので、誰かが「@everyone tank overflow」と名付けたアラームが、サーバー全体を起こしてしまいます。これがあれば、テキストの中の何も誰にもメンションを送りません。唯一の例外は、Critical 用に設定したロール(`..._CRITICAL_ROLE`)です。これは許される唯一のメンションで、Critical のアラームか、それを含むサマリーにだけ送られます。テスト通知はメンションを送りません。アラーム自身のテキストも Markdown でエスケープされます。`*` を含む名前は、その名前のまま読め、名前の中の `<@&role>` は表示されるだけで、使われることはありません。

メンションが働くには、そのロールがメンション可能である必要があります。サーバーのロール設定で、**Allow anyone to @mention this role** をオンにしてください。または、ボットに **Mention @everyone, @here, and All Roles** の権限を与えます。

### Discordのレート制限とBAN

Discord は「速すぎる」ときに 429 で答え、どれだけ待つかを伝えます。時間は、本文(`retry_after`、ミリ秒まで)と `X-RateLimit-Reset-After` に入っています。HotLoop は、通常の 3 回の試行と 30 秒の範囲内で、再試行の前にその時間だけ待ちます(「再試行」を参照)。Discord が、拒否する前に上限を使い切ったと伝えたとき(`X-RateLimit-Remaining: 0`)は、次の送信がリセットを待つので、429 を受けることはありません。

Discord は、10 分間に 10,000 件の拒否されたリクエスト(401、403、429)を重ねたものの、アドレスを禁止します。禁止は、そのアドレスのすべての Discord 連携を巻き込みます。そのため、Discord が **401、403、404** で答えたとき、HotLoop は、その 1 回のリクエストのあとに**そのチャネルをオフにします**。それらの答えは、webhook の間違いか削除、ボットのトークンの誤り、ボットが見えないチャネルを意味します。HotLoop は 1 回だけログに書きます。そのあとのすべてのアラームは、リクエストなしで拒否され、未送信として監査されます。そのため、「誰かに伝わったか」には、これまでどおり答えがあります。チャネルは、理由と時刻とともに、`GET /api/diagnostics` の `notify.channels` に表示されます。

```json
{"channel": "discord-webhook", "broken": true,
 "reason": "discord webhook https://discord.com returned 404 Not Found: Unknown Webhook (Discord error 10015)",
 "since": "2026-09-27T03:00:01Z"}
```

設定を直して、HotLoop を再起動してください。500 や応答なしでは何もオフにならず、HotLoop はそれらをほかのチャネルと同じように再試行します。

### Discord webhook を設定する

1. Discord でチャネルの設定(歯車)を開き、**Integrations**、**Webhooks**、**New Webhook** を選びます。名前を HotLoop にして、**Copy Webhook URL** を選びます。
2. 任意:Critical でメンションするロールを選びます。**Developer Mode**(User Settings、Advanced)をオンにして、Server Settings、Roles でそのロールを右クリックし、**Copy Role ID** を選びます。名前ではなく、数字です。
3. 設定して再起動します。

```
HOTLOOP_NOTIFY_ENABLED=true
HOTLOOP_NOTIFY_DISCORD_WEBHOOK_ENABLED=true
HOTLOOP_NOTIFY_DISCORD_WEBHOOK_URL=https://discord.com/api/webhooks/1234.../AbCd...
HOTLOOP_NOTIFY_DISCORD_WEBHOOK_CRITICAL_ROLE=123456789012345678
HOTLOOP_PUBLIC_URL=https://hotloop.plant.example
```

4. `POST /api/notify/test`はテストメッセージを送ります。

**URL 全体がパスワードです。**それを持つ人は誰でも、webhook としてあなたのチャネルに投稿できます。HotLoop はそれを決して出力しないので、ログ、すべてのエラー、すべての監査イベント、すべての API レスポンスに出ません。起動時の検証に失敗した URL も、そのエラーでは繰り返されません。Helm チャートでは Secret に入ります。漏れたときは、Discord で webhook を削除して、新しく作ってください。

webhook は、何かをするボタンを持てないので、Acknowledge はありません。タイトルは HotLoop のアラーム一覧へのリンクです。ボタンが必要なら、ボットを使ってください。

### Acknowledge と Shelve のボタン用に Discord ボットを設定する

1. [Discord developer portal](https://discord.com/developers/applications) で **New Application** を選び、HotLoop と名付けます。General Information ページの **Application ID** が、招待リンクに必要なものです。
2. **Bot** タブで **Reset Token** を選んでコピーします。Discord は 1 回しか表示しないからです。これが `HOTLOOP_NOTIFY_DISCORD_BOT_TOKEN` です。同じページで **Public Bot** をオフにして、あなただけがサーバーに追加できるようにし、3 つの **Privileged Gateway Intents** はすべてオフのままにします。HotLoop は Discord にイベントをまったく求めず(intents 0)、ボタンの操作は関係なく届きます。
3. 必要最小限で、サーバーに招待します。View Channels、Send Messages、Embed Links(権限 `19456`)で、スコープは `bot` だけです。

```
https://discord.com/oauth2/authorize?client_id=<APPLICATION ID>&scope=bot&permissions=19456
```

   Critical のロールがメンション可能でなく、そのままにしておきたい場合は、**Mention @everyone, @here, and All Roles**(`permissions=150528`)を加えます。操作のあとの自分のメッセージの編集には、権限は要りません。操作そのものを通るからです。
4. チャネル ID をコピーします。Developer Mode をオンにして、チャネルを右クリックし、**Copy Channel ID** を選びます。チャネルが非公開なら、ボットのロールを追加します。
5. ボタンを押せるロールを指定します。たとえば「Alarm ack」というロールを作り、Discord から確認できる人に与え、その ID をコピーします。保留はアラームを 1 時間一覧から外すので、専用の設定があります。同じロールでも、もっと絞ったロールでも構いません。
6. 設定して再起動します。

```
HOTLOOP_NOTIFY_ENABLED=true
HOTLOOP_NOTIFY_DISCORD_BOT_ENABLED=true
HOTLOOP_NOTIFY_DISCORD_BOT_TOKEN=MTIz...
HOTLOOP_NOTIFY_DISCORD_BOT_CHANNEL=223456789012345678
HOTLOOP_NOTIFY_DISCORD_BOT_ACK_ROLES=323456789012345678
HOTLOOP_NOTIFY_DISCORD_BOT_SHELVE_ROLES=423456789012345678
HOTLOOP_NOTIFY_DISCORD_BOT_CRITICAL_ROLE=323456789012345678
HOTLOOP_PUBLIC_URL=https://hotloop.plant.example
```

7. ログに `connected to the Discord Gateway; Discord buttons work` が出て、`GET /api/diagnostics` は `discord` チャネルの下に `"gateway": {"connected": true}` を示します。`POST /api/notify/test` は、ボタンのないテストメッセージを投稿します。その裏にアラームがないからです。

**ロールを設定するまで、誰も何も押せません。**`HOTLOOP_NOTIFY_DISCORD_BOT_ACK_ROLES` または `_SHELVE_ROLES` が空なら、そのボタンの操作はすべて拒否されます。押した人には、どの設定が空かが伝えられ、HotLoop は起動時にもそう伝えます。

```
WARN NOBODY can acknowledge alarms from Discord, because HOTLOOP_NOTIFY_DISCORD_BOT_ACK_ROLES is empty...
```

サーバーの誰でも押せるボタンは、出荷する既定にはなりません。サーバーには人が集まるからです。

**誰が押したか。**Discord からの確認は、`discord:<username>#<user id>` のもとに、「acknowledged from Discord by alice (1010...)」というメモとともに記録されます。Discord のユーザー名は変わっても ID は変わらないので、ID を使います。HotLoop のユーザーとして記録したいときは、対応づけます:`HOTLOOP_NOTIFY_DISCORD_BOT_USERS=101010101010101010=alice,202020202020202020=bob`。対応づけは、アクターの名前を決めるだけです。押せる人は Discord のロールが決めるので、HotLoop のユーザーの権限は確認しません。

**Shelve** は `HOTLOOP_NOTIFY_DISCORD_BOT_SHELVE` の間、保留します。既定は 1 時間で、最大 24 時間、ほかの保留と同じです。メニューではなく、固定の時間です。午前 3 時には、決まったことを 1 つだけするボタンが、ドロップダウンよりも優れています。正常に戻ったアラームは拒否します。保留すると次の発生を隠してしまうからです。すでに保留されているアラームも拒否します。

押したあと、メッセージには誰が何をいつしたかが表示され、2 つのボタンは灰色になります。次にチャネルを開いた人は、対応済みだとわかります。拒否された操作には、押した人だけに理由つきで答えます。HotLoop はシステムログにも記録します。

### ボタンの操作が認可される仕組み

操作は、ntfy の 確認応答リンク(「確認応答リンク」を参照)と同じ仕組みに、誰が押したかについての Discord 自身の言葉を加えて使います。

- **ボタンは署名されています。**各ボタンは、確認リンクと同じシークレットで署名されたトークンを持ち、そのアクション、そのアラーム、その発生の時点に対するものです。アクション(確認か保留)が署名に入っているので、一方を他方として再生することはできません。Discord はボタンに 100 文字のデータを許し、アラーム ID は 64 文字に達することがあるので、これは同じ主張のコンパクトな形です。発生時刻 8 バイト、期限 4 バイト、96 ビットの HMAC です。偽造するには 96 ビットを当てる必要があり、1 回の推測ごとに、正しいロールを持つサーバー内から、Discord の操作が 1 回必要です。
- **押す人が、指定したロールを持っています。**Discord は、押した人のロールを、ボット自身の認証済み接続で、操作とともにボットに伝えます。サーバーでロールを与えられる人は誰でも、このロールも与えられるので、それらのロールは、実際の権限として扱ってください。
- **その発生が、まだ現在のものです。**エンジンは自身のロックのもとで、アラームの現在の発生が、ボタンのものであることを確認するので、昨日のメッセージが今日のトリップを確認することはありません。
- **1 回だけ。**通知からの、ntfy でも Discord でも、ある発生に対する最初のアクションが記録され、以降のものは拒否されます。2 人が同時に押すと、1 人が成功し、もう 1 人にそう伝えられます。
- **期限があります。**`HOTLOOP_NOTIFY_ACK_TTL`(12 時間)後、ボタンは動かなくなるので、代わりに HotLoop で対応します。

ボットのトークンは、ボット全体の認証情報です。HotLoop はそれを決してログに出さず、エラーにも API レスポンスにも入れません。Helm チャートでは Secret に入ります。各操作自身のインタラクショントークンも同じで、Discord はボットに、答えるための 15 分を与えます。ボットのトークンが漏れたときは、developer portal でリセットしてください。

### 操作を運ぶ Discord Gateway 接続

操作は Discord Gateway を通って届きます。これは HotLoop が Discord に開いて開き続ける WebSocket です。クライアントは HotLoop 自前で、[gorilla/websocket](https://github.com/gorilla/websocket)(v1.5.3、固定)の上にあります。このモジュールの依存関係にすでにあり、小さく、Go で最もよく使われる WebSocket ライブラリです。discordgo のような Discord ライブラリは使いませんでした。Discord SDK 全体は、必要な 1 つのイベントよりはるかに大きいからです。このプロジェクトはベンダー SDK を持ちません。クライアントは次のことをします。

- intents 0 で識別するので、Discord は操作以外何も送りません。
- Discord が示す間隔でハートビートを送り、ハートビート要求にはすぐ答えます。確認されないハートビートは、接続が死んだものとして数えます。
- 切断、Reconnect(op 7)、再開可能な Invalid Session(op 9)のあと、セッションを再開します。再接続中に行われた操作は再生され、失われません。再開できないセッションは、1 秒から 5 秒待って、新しいものを始めます。
- 識別は 5 秒に 1 回より多くはしません。Discord が 1 日のセッション開始を使い切ったと言うときは、リセットを待ちます。
- 1 秒から 1 分まで倍になるバックオフで再接続します。
- トークンが拒否されたか intents が拒否されたときは、完全に停止し、チャネルをオフにして `/api/diagnostics` に表示します。永遠に再接続することはありません。

Discord は、ボットに操作へ答える 3 秒を与えます。HotLoop はまず「受け取った」(遅延更新)と答えて、そのあと処理をします。この答えは、2 つの HotLoop レプリカが 1 つの操作に両方とも作用するのも防ぎます。両方が受け取り、Discord は最初の答えを採用して 2 つ目を拒否し、拒否されたレプリカは止まります。MCP ヘルパー(`--mcp-stdio`)として動くときは、HotLoop は Gateway 接続をまったく開かず、本物が操作を処理します。

## レート制限とサマリーが、大量発生が重要な 1 つのアラームを埋もれさせるのを防ぎます

電源の瞬断や PLC の再起動は、1 秒で 40 のアラームを発生させます。アラームごとに 1 回送ると、Discord の webhook の IP が禁止され、ntfy の IP ごとの制限に達します。重要な 1 つのアラームが、重要でない 39 に埋もれます。そのため、すべてのチャネルに予算、つまりトークンバケットがあります。バーストは一度に出て、あとは補充ごとに 1 つずつです。

| チャンネル | 既定のバースト | その後の間隔 |
|---|---|---|
| ntfy | 10 | 5 s(ntfy.sh自身の上限である60未満、その後はIPごとに5 sに1件) |
| Gotify | 10 | 5 s |
| テキストメッセージ | 5 | 30 秒 (サマリーが連続発生の代わりになる) |
| Webhook | 10 | 5 s |
| SMTP | 5 | 12 s |
| Discord Webhook | 5 | 2 s(Discordは、Webhookに約2 sあたり5リクエスト、チャンネルに毎分30メッセージを許します) |
| Discordボット | 5 | 2 s |

`HOTLOOP_NOTIFY_<CHANNEL>_BURST`と`HOTLOOP_NOTIFY_<CHANNEL>_REFILL`でチャンネルごとに変更できます(`WEBHOOK`、`SMTP`、`NTFY`、`GOTIFY`、`DISCORD_WEBHOOK`、`DISCORD_BOT`)。

予算が許す分は、すぐにそのまま送られます。HotLoop は残りを保持し、次の送信の時間が来ると、保持したすべてが **1 つ**のサマリーとして送られます。

```
7 more alarms raised in the last 12 s:
- [High] Line 3 Stopped
- [Critical] Boiler Trip
...
```

落とされるアラームはありません。サマリーは、最大 25 件まですべてを挙げ、残りを数えます(「...and 13 more」)。重大度は、その中で最悪のアラームと同じです。そのための監査イベントは、それが代表したすべてのアラーム ID を一覧にします。確認する単一のアラームがないので、Acknowledge ボタンはありません。保持されたアラームが 1 つだけなら、ボタンも含めて、そのアラームとして送られます。アラームが保持されている間は、予算が戻っても、新しいものはバッチに加わります。サマリーが、その中のどれよりもあとに発生したアラームのあとに届くことはありません。シャットダウン時には、まだ保持されているものが、予算を超えても、すぐに送られます。送りすぎの 1 回は、誰にも知られないアラームよりもましです。

予算はチャネルごとなので、SMTP リレーが詰まるほどの大量発生が、ntfy を止めることはありません。各チャネルの下限もそのまま適用されます。Low のアラームが、High 以上に設定されたチャネルのサマリーに入ることはありません。

## 再試行は 30 秒以内に終わり、失敗を報告します

429、5xx、または応答なし(拒否、リセット、タイムアウト)になった送信は、再試行されます。最大 3 回で、すべて最初から 30 秒以内です。受信側は待つ時間を伝えられます(`Retry-After`、秒数か日時)。HotLoop はちょうどその時間だけ待ちます。そうでなければ、1 秒、次に 2 秒待ちます。残りの 30 秒より長い待機を求める受信側は、待ちません。すぐに失敗を報告し、理由を伝えます。30 秒たっても送れていない連絡は、ログと監査記録で失敗として報告されます。アラームが放置されたまま何分も静かに再試行するよりも、そのほうがよいからです。

それ以外の 4xx(誤ったトークン、ユーザーが書き込めないトピック、不正な要求)は、再試行されません。誰かが設定を直すまで、毎回同じ答えが返るからです。Discord は、すでに拒否されたリクエストを送り続けるアドレスも禁止します。

`POST /api/notify/test` は、チャネルごとにちょうど 1 回だけ試みます。テストは、チャネルが今何をするかを尋ねるもので、再試行をすると、不安定な受信側が正常に見えてしまうからです。

## 確認応答リンク

ntfy 通知の Acknowledge ボタンは、`HOTLOOP_PUBLIC_URL` の `POST /api/notify/ack/{token}` へのリクエストです。午前 3 時にそれを押す人は、何にもサインインしていないので、**トークンが認可のすべてです**。それが成り立つのは、トークンが偽造できず、範囲が狭く、1 回限りで、短命だからで、HotLoop はそのそれぞれを強制します。

- **偽造できません。**トークンは、主張(どのアラームか、いつ発生したか、どのチャネルか、リンクがいつ期限切れになるか)と、それをサーバーのシークレットで HMAC-SHA256 にしたものです。1 バイトでも変えるか、ほかの鍵で署名すると、拒否されます。シークレットは、設定すれば `HOTLOOP_NOTIFY_ACK_SECRET` です(32 文字以上、`openssl rand -hex 32`)。設定しなければ、HotLoop が必要になった最初のときにランダムな 32 バイトを生成し、データベースに保持します(`settings` テーブル、キー `notify.ackSecret`)。リンクは再起動をまたいで動き続け、すべてのレプリカが同じものを使います。設定画面にも API レスポンスにも表示されません。データベースのほかのすべてと同じく、データベースのバックアップに入ります。データベースに入れたくなければ、Kubernetes Secret から変数を設定してください(チャートの `notify.ackSecret.existingSecret`)。シークレットを変えると、すでに送ったすべてのリンクが無効になり、それがすべてを一度に取り消す方法でもあります。
- **範囲が狭いです。**主張は 1 つのアラームと**それが発生した瞬間**を指名します。同じアラームの昨日のトリップのボタンは、まだ誰も見ていない今日のものを確認できません。エンジンは、確認と同じロックのもとで、アラームの現在の発生が、主張にあるものだと確認します(`alarm.Engine.AckOccurrence`)。リンクができるのは確認だけです。保留、クリア、タグへの書き込み、何かの読み取りはできないので、漏れたリンクができるのは、ボタンを押したのとまったく同じことだけです。
- **1 回限りです。**ある発生に対するリンクの最初の使用がデータベースに記録され(`notify_ack_links`)、以降の使用はすべて拒否されます。新たな発生なしに、アラームが再び確認を必要とするときも同じです。これは、アラームがアラーム状態のまま保留され、保留解除され、未確認で戻ってきたときに起こります。これにはアラーム自身の状態では足りないので、記録が決めます。
- **短命です。**既定では送信の 12 時間後に期限切れになります(`HOTLOOP_NOTIFY_ACK_TTL`、最大 168h)。「着いたら見る」には十分に長く、スクリーンショットが常設の認証情報にならない程度に短い時間です。

成功した操作は、アラームエンジンを通る通常の ISA-18.2 の確認です。アラーム画面からのものとまったく同じく、アラームイベントとシステムログの項目とともに監査されます。アクターは `notify:ntfy` で、メモは「acknowledged from the ntfy notification」です。ntfy は、どのスマホがボタンを押したかを教えません。複数の人がトピックを共有していると、監査記録には人ではなくスマホが残ります。Discord ボットはユーザーを知っていて、人を記録します(「Discord はチャネルに連絡し、Acknowledge と Shelve の操作を受け付ける」を参照)。

すべての拒否には、何が悪かったかが答えられます。システムログにも `notify:<channel>` のもとで記録され、どのチャネルが送ったかも言えないほど壊れたトークンは `notify:ack-link` のもとです。黙って何もしなかったボタンは、誰も押さなかったボタンと同じに見えるので、各拒否は理由を伝えます。

| 応答 | 理由 |
|---|---|
| 403 | 偽造、改ざん、または別の秘密鍵で署名された |
| 410 | 本物だが期限切れ |
| 409 | すでに使用済み、またはそれ以降にアラームが再度発生した、または確認応答するものが残っていない |
| 404 | アラームがもう存在しない、または確認応答リンクがオフ |

トークンは、有効な間は認証情報です。HotLoop はそれを決してログに出さず、監査イベントに入れず、どの API からも返しません。ntfy のメッセージには必然的に入っているので、ntfy のトピックを読める人は誰でもボタンを押せます。トピックを固く守ってください。

エンドポイントは `Access-Control-Allow-Origin: *` で答えます。これにより、ntfy の Web アプリからも、自身のオリジンからそれを押せるので、ボタンが動きます。このルートでは、クッキーもセッションも読まないので、何も渡すことにはなりません。

## エスカレーション

N 分たっても誰もアラームを確認しなければ、次の人に届きます。最初の連絡は、これまでどおり、そのアラームが下限を満たすすべてのチャネルに出ます。エスカレーションは、そのあと、アラームが未確認のまま残っている間に起こることです。誰も持っていないスマホに届いた連絡は、これが防ぐ失敗です。午前 3 時には、当番の人は眠っていて、アラームは待ってくれません。

設定は **Settings、Alarm escalation** で、または API(`GET` と `PUT /api/notify/escalation`)で行います。人々の ntfy トピックを保持し、誰を起こすかを決めるので、管理者専用です。HotLoop はチャネルを起動時に環境から読みます。ポリシーは編集するデータで、保存すると有効になります。デプロイがすでに設定したチャネル、つまり 4 つのプッシュチャネルと webhook とメールを使います。

### ポリシー

| フィールド | <span class="sr-only">詳細</span> |
|---|---|
| `enabled` | オンにするまではオフです。オフのポリシーは何もエスカレーションしません |
| `minPriority` | エスカレーションする最も軽いアラーム: `critical`、`high`、`medium`、`low`。既定は`high`。1時間放置された中のアラームは、午前3時の電話ではなく作業指示です |
| `contacts` | 担当者。それぞれに`name`と、`ntfyTopic`、`emails`、またはその両方があります。最大50件 |
| `steps` | 最大10件。それぞれに`afterMinutes`(1から1440)と、通知先があります。名前で指定する`contacts`、名前で指定する`channels`、またはその両方 |
| `repeatEveryMinutes`、`repeatTimes` | 最後のステップのあと、この間隔でこの回数だけ追加で再送します(最大20)。両方0なら繰り返しません |

**人**には、その人自身の通知が届きます。`ntfyTopic` は、この HotLoop がすでに発行している ntfy サーバー上の、同じログインのトピックです。その人のスマホは、その人だけのトピックを購読します。`emails` は、HotLoop がすでに持つ SMTP リレーを通ります。トピックを持つ人には ntfy の設定が、アドレスを持つ人にはメールの設定が必要です。どちらかがないとき、HotLoop はポリシーを拒否し、そう伝えます。誰でも届くサーバーでは、トピックはパスワードなので、長くランダムにしてください。API がトピックを見せるのは管理者だけです。ログブック、システムログ、エラーには決して出ません。

ステップの**チャネル**は、デプロイ自身のもの(`ntfy`、`gotify`、`smtp`、`webhook`、`discord-webhook`、`discord`)のいずれかです。そこにいる全員に届きます。共有の Discord チャネル、チームが共有する Gotify アプリ、連絡する何かへの webhook などです。設定していないチャネルをステップが指名すると、HotLoop はポリシーを拒否します。答えには、持っているものの一覧が入ります。

### 各エスカレーションステップが出るタイミング

ステップは、その前のものから `afterMinutes` 後に期限が来ます。最初のステップは、アラームが発生してから `afterMinutes` 後です。これは発生時点からの合計で、最後の送信が終わった時点からではありません。遅いリレーや再起動が、書いたスケジュールを延ばすことはありません。ステップが 5 と 10 で、15 分の繰り返しが 2 回の場合は次のとおりです。

```
 0 min  alarm raised: the first page, as always
 5 min  step 1
15 min  step 2
30 min  step 2 again (repeat 1)
45 min  step 2 again (repeat 2), and that is the last
```

### エスカレーションが止まる条件

チェーンは、1 つのアラームの 1 回の発生を対象にします。次のどれかが起きると、理由を記した行とともに止まります。

- **誰かが確認した。**どこからでも、アラーム画面、ntfy や Discord の Acknowledge ボタン、API、オートメーションです。すべてアラームエンジンに行き着き、各ステップが出る前に、エスカレーターはエンジンに、この発生がまだ未確認かを尋ねます。遅れて届くフックが、すでに誰かが対応したアラームに連絡することはありません。
- **正常に戻った。**アラームは、誰かが確認するまでアラーム一覧に残り、自然に直ったもののために誰かが起こされることはありません。この判断は私たちのもので、別のものにしたいなら、下限かステップを変えてください。
- **保留された。**
- **再び発生した。**これは独自のチェーンを持つ新しい発生で、その発生から数えるので、昨日のチェーンが今日のアラームに連絡することはありません。

ステップ 1 の期限が来る前に誰かが対応したアラームは、エスカレーションの記録に何も残しません。それは、仕組みが働いているということです。

### スマホでのエスカレーションの見え方

エスカレーションは、タイトルを変更して1行を加えた、アラーム自身の通知です。

```
NOT ACKNOWLEDGED 15 min: Boiler Trip
Nobody has acknowledged this alarm in 15 minutes (step 2 of 4). boiler/Pressure hi 90 (now 95)
```

アラームの優先度を保つので、Critical は Android では今も最大優先度です。ntfy と Discord では、最初の連絡と同じ署名つき Acknowledge ボタンが付きます(「確認応答リンク」を参照)。起こされた人は、知らされた場所から確認します。Gotify とメールにはボタンがありません。webhook には、`event` を `escalated` にした、HotLoop の通常の JSON が届きます。

共有チャネルは、ほかと同じく間隔が調整されます(「レート制限とサマリー」を参照)。40 のアラームを未確認のままにする電源の瞬断は、「40 alarms nobody has acknowledged」という 1 つのサマリーとしてエスカレーションされます。40 回の連絡と禁止になることはありません。個人の通知は、それ自身の送信です。

### すべてのエスカレーションの監査記録

すべてのエスカレーションは、アラーム自身の記録の 1 行で、[ログブック](/ja/iot/logbook/)が読むものです。追加の設定なしで、アクター `escalation` として、アラームの下に記録されて表示されます。

```
alarm Boiler Trip escalated: boiler/Pressure hi 90 (now 95) (note: step 1 of 2: nobody acknowledged it in 5 min; notified Ana (email), Ana (ntfy))
alarm Boiler Trip escalation-ended: boiler/Pressure hi 90 (now 95) (note: escalation stopped after 1 sent: acknowledged by notify:ntfy)
```

`GET /api/alarms/events` とログブックの `alarm` の種類は、同じ行を `escalated` と `escalation-ended` という種類で持ちます。誰にも届かなかったステップは、それを大文字(`NOBODY WAS REACHED`)で示し、そのあとに各失敗を並べます。それでもチェーンは次のステップへ進みます。1 つの死んだリレーが、別の経路で出る連絡を止めることはありません。ポリシーの保存は、トピックを除いてシステムログに残ります。

### エスカレーションは再起動を越えて続きます

チェーンはメモリの中にあり、午前 3 時にチェーンの途中で再起動しても、失われてはなりません。HotLoop は起動時に、まだ未確認のすべてのアラームを調べます。監査の行から、その発生に対して何ステップが出たかを読み取ります。そこから続けるので、ステップ 1 を再び送ることも、ステップ 2 を飛ばすこともありません。HotLoop が止まっている間に期限が来たステップは、復帰後の数秒で送られます。プロセスが強制終了されたときに送信中だったステップは、2 回出ることがあります。アラームにとって、間違えるならこちらの向きが正しい側です。

保存したポリシーは、保存後に発生したアラームに適用されます。再起動すると、いつ発生したかにかかわらず、まだ未確認のすべてのアラームを引き継ぎます。

エスカレーションは Gateway が動かします。`--mcp-stdio` のヘルパーは動かさないので、1 つのアラームを 2 つのプロセスがエスカレーションすることはありません。

## SMTP によるメールは、自動で TLS にアップグレードします

リレーがその拡張を通知すれば、以下の設定にかかわらず、チャネルは STARTTLS で自動的に TLS にアップグレードします。Go 自身のメールライブラリは、すでに TLS になっていない接続でユーザー名とパスワードを送ることを拒否します。`localhost` という名前そのもののサーバーも拒否します。認証を要するほぼすべての実在のプロバイダーは、ポート 587 の STARTTLS か、465 の暗黙の TLS(下記)を要求します。Gmail、SendGrid、Mailgun、ISP のリレーが含まれます。隔離されたネットワーク上の認証なしのリレーは、STARTTLS を省けて、このチャネルはそこで要求しません。

`HOTLOOP_NOTIFY_SMTP_TLS` は、アップグレードをオンにするものではありません。アップグレード*がないこと*を、致命的な失敗にします。これを設定して STARTTLS が通知されなければ、`Send` は `AUTH` を試みる前に拒否します。HotLoop は、たまたま `localhost` として答えるリレーに対して、平文で認証することは決してありません。`HOTLOOP_NOTIFY_SMTP_TLS_SKIP_VERIFY` は、自己署名証明書を提示するリレーのために、アップグレードでの証明書の検証を省きます。`HOTLOOP_EDGE_PUBLISH_TLS_SKIP_VERIFY` と `HOTLOOP_FLEET_TLS_SKIP_VERIFY` は、それぞれの MQTT 接続について同じことをします。

### 暗黙的TLS、ポート465

ポート 465 のリレーは、最初のバイトから TLS を期待し(RFC 8314)、平文の挨拶もアップグレードもありません。以前の HotLoop はアップグレードだけを行っていました。465 では、TLS ハンドシェイクを待つリレーに平文で話しかけ、送信は失敗しました。今は**ポート 465 が暗黙の TLS** で、ほかのすべてのポートは以前どおり STARTTLS で、触れる設定はありません。

```
HOTLOOP_NOTIFY_SMTP_PORT=465
```

自前のポートで暗黙の TLS を行うリレーや、465 で STARTTLS を話すリレーには、`HOTLOOP_NOTIFY_SMTP_IMPLICIT_TLS` を使います。そこに `true` か `false` を設定すると、ポートより優先されます。Helm チャートでは `extraEnv` の下に設定します。ほかはすべて両方で同じです。ユーザー名とパスワードは、暗号化された接続を通ります。`HOTLOOP_NOTIFY_SMTP_TLS` はそれで満たされるので、要求するものはありません。`HOTLOOP_NOTIFY_SMTP_TLS_SKIP_VERIFY` は、そのハンドシェイクでの証明書の確認を省き、オフにしない限り、リレーの証明書は確認されます。スケジュールされたレポートは、同じリレー設定と同じルールを使います。

ハンドシェイクが失敗すると、エラーがそう伝え、`HOTLOOP_NOTIFY_SMTP_IMPLICIT_TLS=false` を名指しします。平文で始まるリレーには、その設定が必要です。

TLS のみのリスナーを持つ実際の SMTP サーバーライブラリに対して確認しました。固定したラボのバージョン v1.31.2 の Mailpit を `--smtp-require-tls` で動かしたものに対しても確認しました。商用プロバイダーの 465 のエンドポイントに対しては確認していません。

## アラームメールとスケジュールレポートは、1 つの SMTP コードパスを共有します

4.14.0 以降、アラームチャネルは 1 つの共通のメール関数を通して送ります。任意の添付ファイルつきの 1 通のメッセージを、受信者のリストに送ります。スケジュールレポート([スケジュールレポート](/ja/gateway/reports/)を参照)は、CSV と HTML のファイルを同じ関数で送ります。同じリレー設定(`HOTLOOP_NOTIFY_SMTP_HOST`、`_PORT`、`_USERNAME`、`_PASSWORD`、`_FROM`、`_TLS`、`_TLS_SKIP_VERIFY`)を使います。接続、STARTTLS へのアップグレード、認証、ヘッダーに入れてよいものの判断は、1 か所で行われます。共有されるのはリレーだけです。`HOTLOOP_NOTIFY_ENABLED`、`HOTLOOP_NOTIFY_SMTP_ENABLED`、`HOTLOOP_NOTIFY_SMTP_TO` はアラームに関するもので、レポート用に設定したリレーが、アラームチャネルをオンにすることはありません。

アラームメールの 2 つの動作が変わり、どちらも安全の方向です。HotLoop は、何かに接続する前に、送信者とすべての受信者をプレーンなアドレスとして検証します。不正なものは、以前はリレーで失敗していました。非 ASCII 文字を含む件名は、生の UTF-8 ではなく RFC 2047 のエンコード語として送られます。制御文字を含むアラーム名は、スペースに平らにされ、拒否されることはありません。アラームがどんな名前でも、連絡は出なければならないからです。

## 優先度の下限で、チャネルごとに異なるアラームを監視できます

各チャネルには独自の `MinPriority` があります。そのチャネルがまだ発火する、最も低い重大度の優先度です。アラームの優先度は 1(Critical、最も重大)から 4(Low)までなので、「High 以上」は `MinPriority = 2` です。アラーム自身の優先度の数値が下限以下のとき、そのアラームはチャネルの下限を満たします。Critical だけに設定した webhook と、Medium 以上に設定した SMTP リレーは、同じアラームエンジンを見ています。発火するアラームの集合は違い、それらを一致させるものはありません。

## アラームの連絡がお任せするもの

**Settings に保存したチャネルは、すぐに適用されます。**管理者が Settings に宛先を保存すると、アラームチャネルはその場で作り直されます。次のアラームは、再起動なしで新しい宛先を使います。`HOTLOOP_NOTIFY_*` は、起動時にそれらのチャネルの初期値を与え、Settings に保存されたものが優先されます。環境変数の変更には、今も再起動が必要です。`HOTLOOP_NOTIFY_ENABLED` が false のまま起動したあとで通知をオンにする場合にも、再起動が必要です。HotLoop は、起動時に通知がオンだったときだけディスパッチャーを作ります。エッジパブリッシャーの宛先は、キューファイルと Sparkplug ノードを持つので、再起動で適用されます。エスカレーションのポリシーは、編集するデータで、保存すると有効になります(「エスカレーション」を参照)。

**専用のテーブルはありません。**HotLoop は、成功も失敗も、すべての通知の試みを監査イベントとして書きます。すべてのアラームとフリート操作がすでに記録に使っているのと同じ仕組みです。この規模の機能に、専用の `notifications` テーブルは要りません。システムログが、「通知は送られたか、うまくいったか」にすでに答えています。

**永続的なキューはありません。**再試行は上限があり(3 回、30 秒、「再試行」を参照)、保持されたアラームは、そのサマリーが出るまでメモリにあります。それでも失敗する連絡は、記録され、監査され、ディスパッチャーは次へ進みます。誰も確認していないアラームは、連絡が届いたかどうかにかかわらず、アラーム画面とアラームイベント履歴に表示され続けます。通知はアラームシステムの上の利便性であり、その代わりになることはありません。

## 設定

| 変数 | 既定値 | <span class="sr-only">詳細</span> |
|---|---|---|
| `HOTLOOP_NOTIFY_ENABLED` | `false` | これを設定するまで機能はオフです |
| `HOTLOOP_NOTIFY_WEBHOOK_ENABLED` | `false` | |
| `HOTLOOP_NOTIFY_WEBHOOK_URL` | n/a | Webhookチャンネルを有効にする場合は必須。`http://`または`https://`であること |
| `HOTLOOP_NOTIFY_WEBHOOK_MIN_PRIORITY` | `high` | `critical`、`high`、`medium`、`low`、または`1`-`4` |
| `HOTLOOP_NOTIFY_SMTP_ENABLED` | `false` | |
| `HOTLOOP_NOTIFY_SMTP_HOST` | n/a | SMTPチャンネルを有効にする場合は必須 |
| `HOTLOOP_NOTIFY_SMTP_PORT` | `25` | |
| `HOTLOOP_NOTIFY_SMTP_USERNAME` / `_PASSWORD` | n/a | 任意。匿名リレーなら両方省略します |
| `HOTLOOP_NOTIFY_SMTP_FROM` | n/a | SMTPチャンネルを有効にする場合は必須 |
| `HOTLOOP_NOTIFY_SMTP_TO` | n/a | SMTPチャンネルを有効にする場合は必須。カンマ区切りのアドレス |
| `HOTLOOP_NOTIFY_SMTP_TLS` | `false` | リレーがSTARTTLSを提供することを要求します。上の「SMTP によるメールは、自動で TLS にアップグレードします」を参照してください。STARTTLSは、この設定に関係なく、提供されていれば自動的に使われます |
| `HOTLOOP_NOTIFY_SMTP_TLS_SKIP_VERIFY` | `false` | STARTTLSへの切り替え時、または暗黙的TLSのハンドシェイク時の証明書検証を省略します。環境ごとの任意設定で、既定では設定しないでください |
| `HOTLOOP_NOTIFY_SMTP_IMPLICIT_TLS` | ポート465なら`true`、それ以外は`false` | STARTTLSではなく最初のバイトからTLS。「暗黙的TLS、ポート465」を参照してください。ポートによる判定を上書きするときに設定します |
| `HOTLOOP_NOTIFY_SMTP_MIN_PRIORITY` | `high` | Webhookと同じ値 |
| `HOTLOOP_NOTIFY_SMS_ENABLED` | `true` | URL、トークン、番号がそろうまで、このチャンネルは待機したままです |
| `HOTLOOP_NOTIFY_SMS_URL` | なし | 必須。電話システムのテキストエンドポイント、`http://` または `https://` |
| `HOTLOOP_NOTIFY_SMS_TOKEN` | なし | 必須。電話システムがこのデプロイ用に発行したベアラートークン |
| `HOTLOOP_NOTIFY_SMS_TO` | なし | 必須。カンマ区切りの電話番号 |
| `HOTLOOP_NOTIFY_SMS_MIN_PRIORITY` | `high` | Webhook と同じ値 |
| `HOTLOOP_NOTIFY_NTFY_ENABLED` | `false` | |
| `HOTLOOP_NOTIFY_NTFY_URL` | none | 必須。サーバーのみ、`https://ntfy.example.com`、パスなし |
| `HOTLOOP_NOTIFY_NTFY_TOPIC` | none | 必須。英字、数字、`-`、`_`で1文字から64文字。公開サーバーではパスワードです |
| `HOTLOOP_NOTIFY_NTFY_TOKEN` | none | ntfyのアクセストークン(`tk_...`)。bearerトークンとして送られます |
| `HOTLOOP_NOTIFY_NTFY_USERNAME` / `_PASSWORD` | none | トークンの代わりにBasic認証。両方は不可 |
| `HOTLOOP_NOTIFY_NTFY_ACK` | `true` | すべてのアラームに確認応答ボタンを付けます(`HOTLOOP_PUBLIC_URL`が必要) |
| `HOTLOOP_NOTIFY_NTFY_MIN_PRIORITY` | `high` | Webhookと同じ値 |
| `HOTLOOP_NOTIFY_GOTIFY_ENABLED` | `false` | |
| `HOTLOOP_NOTIFY_GOTIFY_URL` | none | 必須。`https://gotify.example.com` |
| `HOTLOOP_NOTIFY_GOTIFY_TOKEN` | none | 必須。GotifyがHotLoop用に発行したアプリケーショントークン |
| `HOTLOOP_NOTIFY_GOTIFY_MIN_PRIORITY` | `high` | Webhookと同じ値 |
| `HOTLOOP_NOTIFY_DISCORD_WEBHOOK_ENABLED` | `false` | |
| `HOTLOOP_NOTIFY_DISCORD_WEBHOOK_URL` | none | 必須。DiscordのCopy Webhook URLが返すURL。全体がパスワードです |
| `HOTLOOP_NOTIFY_DISCORD_WEBHOOK_CRITICAL_ROLE` | none | 重大なアラームでメンションするロールID |
| `HOTLOOP_NOTIFY_DISCORD_WEBHOOK_MIN_PRIORITY` | `high` | Webhookと同じ値 |
| `HOTLOOP_NOTIFY_DISCORD_BOT_ENABLED` | `false` | |
| `HOTLOOP_NOTIFY_DISCORD_BOT_TOKEN` | none | 必須。ボットのトークンのみ、先頭に`Bot `を付けない |
| `HOTLOOP_NOTIFY_DISCORD_BOT_CHANNEL` | none | 必須。投稿先のチャンネルID |
| `HOTLOOP_NOTIFY_DISCORD_BOT_ACK_ROLES` | none | 確認応答を押せるメンバーのロールIDをカンマ区切りで。**空は誰もいないという意味** |
| `HOTLOOP_NOTIFY_DISCORD_BOT_SHELVE_ROLES` | none | 保留について同様。**空は誰もいないという意味** |
| `HOTLOOP_NOTIFY_DISCORD_BOT_USERS` | none | カンマ区切りの`discordUserId=hotloopUser`。操作をHotLoopの名前で記録する対象 |
| `HOTLOOP_NOTIFY_DISCORD_BOT_SHELVE` | `1h` | 保留する時間。最大`24h` |
| `HOTLOOP_NOTIFY_DISCORD_BOT_CRITICAL_ROLE` | none | 重大なアラームでメンションするロールID |
| `HOTLOOP_NOTIFY_DISCORD_BOT_MIN_PRIORITY` | `high` | Webhookと同じ値 |
| `HOTLOOP_NOTIFY_DISCORD_API_URL` | `https://discord.com/api/v10` | ボットのリクエストをプロキシ経由にする場合のみ |
| `HOTLOOP_NOTIFY_<CHANNEL>_BURST` / `_REFILL` | チャンネルごと | レート制限。「レート制限とサマリー」を参照してください。`<CHANNEL>`は`WEBHOOK`、`SMTP`、`NTFY`、`GOTIFY`、`DISCORD_WEBHOOK`、`DISCORD_BOT`のいずれかです |
| `HOTLOOP_PUBLIC_URL` | none | スマートフォンがHotLoopに到達するアドレス(ベースパスを含む)。タップで開く機能と確認応答ボタンに必要です |
| `HOTLOOP_NOTIFY_ACK_SECRET` | 自動生成 | 確認応答リンクに署名します。32文字以上。未設定の場合は、一度だけ生成されてデータベースに保存されます |
| `HOTLOOP_NOTIFY_ACK_TTL` | `12h` | 確認応答リンクが有効な時間。最大`168h` |

Helm チャートでは、これらは `notify.ntfy`、`notify.gotify`、`notify.discordWebhook`、`notify.discordBot`、`notify.ackSecret`、`notify.ackTtl`、最上位の `publicUrl` の下にあります。トークン、パスワード、Discord の webhook の URL は、チャートが管理する Secret に入るか、`existingSecret` で自分のものを指定します。

## API

| ルート | 権限 | <span class="sr-only">詳細</span> |
|---|---|---|
| `POST /api/notify/test` | `notify.test` | 設定済みのすべてのチャンネルへ、疑似のテスト通知をいますぐ送ります |
| `POST /api/notify/ack/{token}` | なし。トークンが認可です | トークンが発行されたアラームの発生を確認応答します。「確認応答リンク」を参照してください |
| `GET /api/notify/escalation` | `notify.escalation` | エスカレーションのポリシー、ステップが指定できるチャンネル、いま開いているチェーン。「エスカレーション」を参照してください |
| `PUT /api/notify/escalation` | `notify.escalation` | ポリシー全体を置き換えます。ステップが誰も指定していない場合、または設定されていないチャンネルを指定している場合は、理由とともに拒否されます |
| `GET /api/diagnostics` | `status.read` | `notify.channels`の下に、各チャンネルの状態を表示します。Discordに拒否されたか(その理由といつから)、Discordボットのゲートウェイ接続です |

`notify.escalation` は同じく管理者専用で、ポリシーの読み取りにも必要です。ポリシーには人々の ntfy トピックが入っているからです。

`notify.test` は管理者専用です。管理者ロールがすでに持つワイルドカードがそれを与え、オペレーターロールの権限リストには意図的にありません。実際の外部メッセージを送ると、連絡サービスや SMTP リレーが許す枠を消費します。そのため、読み取りよりも `fleet.restart` や `fleet.config` に近いものです。この 2 つも管理者専用で、どちらも今この瞬間に外の世界へ何かをします。

レスポンスは、リクエストの合否 1 つではなく、各チャネル自身の結果を報告します。

```json
{
  "results": [
    {"channel": "webhook", "success": true},
    {"channel": "smtp", "success": false, "error": "dial smtp server mail.example.com:587: i/o timeout"}
  ]
}
```

## 動かした相手

HotLoopは、実際の機器と実際のサーバーに対して、2026-11-17にはベアメタル上でも実行されています。

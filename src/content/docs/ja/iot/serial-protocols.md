---
title: "シリアル・テキスト機器"
description: "AVレシーバー、プロジェクター、ディスプレイ、マトリクス、照明、プール機器を1つのドライバーでつなぎます。定義は自分で書き、テストし、共有できます。"
---

AV レシーバー、プロジェクター、プールのコントローラーは、どれも独自のテキストプロトコルを話すので、ブランドごとにドライバーを作っていてはきりがありません。HotLoop には、そのすべてに対応するドライバーが 1 つあり、`serialdef` といいます。プロトコルはドライバーの外にあり、HotLoop の中で書く**定義**です。小さな YAML ファイルがフレーミングを保持し、任意のサンドボックス化された Lua スクリプトが、テンプレートでは表現できないものを保持します。定義を保存する前に、テストベクターが通らなければなりません。約 25 のファミリーが同梱されており、誰でも書き、追加し、共有できます。

このドライバーは、ソケットまたはシリアルポート上で、テキストの行や単純なフレームを話す設備に対応します。AV レシーバー、プロジェクター、ディスプレイ、マトリクススイッチャー、照明プロセッサー、プールやアラームのコントローラーが含まれます。

## 4 つのステップで、テキストプロトコルのデバイスをオンラインにする

1. プロトコル `serialdef` でデバイスを追加します。
2. アドレスは、この表のように、どこへどうつなぐかを示します。

| アドレス | 動作 |
|---|---|
| `192.168.1.40` または `192.168.1.40:23` | ソケット上のテキストプロトコル。ポートの指定がなければ定義のポートを使用 |
| `tcp://host:4999` | 同じものを明示した書き方。シリアルアダプターの通常のソケットモードも同様 |
| `rfc2217://host:4001` | RFC 2217を話すネットワークアダプター上のシリアルポート。ボーレート、データビット、パリティ、ストップビットがアダプターに送られるので、定義の設定が回線に届く |
| `serial:/dev/ttyUSB0`、`/dev/ttyUSB0`、`COM3` | USBアダプターなど、このマシンのシリアルポート |

3. オプションを選びます。たとえば `{"definition":"denon-avr-telnet"}` です。手順 3 のすべてのオプションは次のとおりです。

* `definition` は ID です。
* `version` はバージョンを固定し、空なら最新です。
* `transport`(`type`、`port`、`baud`、`dataBits`、`parity`、`stopBits`)は、定義自身の回線設定を上書きします。
* `username`、`password`、`setId` は定義のスクリプトに渡され、スクリプトは `opts.username`、`opts.password`、`opts.id` として読みます。
* `staleSeconds` は、それより古い状態を不良として読み取らせます。

4. タグを追加します。タグのアドレスは、定義が読み取る**状態**(`power`、`volume`)です。定義が送る**アクション**にもできます。`action:power_on` や、固定パラメーター付きの `action:output_set?id=3` がその例です。定義の中のアクションが、その状態を `sets` すると宣言していない限り、状態は読み取り専用です。宣言があれば、タグに書き込むと、書き込んだ値でそのアクションが送られます。Browse は、定義のすべての状態とアクションを一覧にします。

同じ定義が、ソケット、ネットワークシリアルアダプター、USB シリアルポートのどれでも、そのまま動きます。変わるのは、アドレスと回線設定だけです。回線は生きたまま、デバイスが沈黙することがあります。HotLoop は、デバイスが最も遅いポーリングの 3 倍の間、何も言わなかった場合に、回線がダウンしたとみなします。すると、ランタイムは、どのドライバーでも同じく、再接続します。

Modbus はテキストプロトコルではありません。HotLoop の Modbus ドライバーは、すでに Modbus TCP、RTU、TCP でトンネルされた RTU を話します。そのため、Modbus モードのアダプター(USR-W610、Waveshare のゲートウェイ、Elfin EW11)は、Modbus デバイスです。アダプターの raw モードと RFC 2217 モードには、テキストドライバーを使います。

## 定義は、独自の証明を持つ YAML ファイルです

```yaml
id: denon-avr-telnet            # lower case; the name a device's options use
version: 1.0.0                  # semver; every save is a new version, never a replacement
label: Denon AVR (telnet or RS-232)
transport: { type: tcp, port: 23, baud: 9600 }     # tcp, rfc2217 or serial; the device can override
framing:
  encoding: ascii               # ascii, utf8 or binary
  terminator: "\r"              # ends a frame, both ways; send_terminator to differ
  idle_timeout_ms: 200          # or end a frame after this much silence
  gap_ms: 50                    # least time between two commands sent
checksum: none                  # none, sum8, neg8, xor8, crc16-modbus, crc16-xmodem, crc32
polling:
  - { command: "PW?", every_s: 30 }
map:
  - action: power_on
    format: "PWON"
  - action: volume_set
    format: "MV{volume:02d}"    # {name:03d}, {name:02x}, {name:.1f}, {name:s}; {{ and }} are braces
    param: volume               # what the one value written to a tag is called in the format
    sets: volume                # writing the tag called volume sends this
  - state: power
    match: "^PW(ON|STANDBY)$"   # a regular expression (Go's syntax)
    value: "$1"                 # default: group 1, or the whole match
tests:
  - { in: "PWON\r", state: { power: "ON" } }
  - { action: power_on, out: "PWON\r" }
```

定義が言えることのすべて：

* **transport**:`type`、`port`、`baud`、`data_bits`、`parity`(`none`、`even`、`odd`)、`stop_bits`。
* **framing**:`encoding`、`terminator`、`send_terminator`、`fixed_length`、`idle_timeout_ms`、`max_frame`、`gap_ms`、`reply_timeout_ms`。`max_frame` の既定は 4096 で、終わらない行はそこで切られます。`reply_timeout_ms` の既定は 2000 で、これらのキーで表せないフレーミングは、スクリプトの `frame()` が行います。
* **checksum**:名前、または `{type, encode: raw|hex, lower}`。チェックサムは、送信するものの末尾に、ターミネーターの前に付けられます。受信したものでは、確認されて取り除かれます。チェックが間違っているフレームは破棄されて数えられ、その状態は読み取られません。`verify: false` は、取り除くことは続け、確認をやめます。
* **connect**:セッションが開くたびに送るコマンド。
* **chat**:行を終えずに残すプロンプト(`login:`)に答える `{match, send}` の組で、セッションごとに 1 回です。
* **keepalive**:静かな回線でだけ送るポーリング。
* **polling**：`command`（チェックサムとターミネーターが付く文字列そのまま）または `action`（マップのアクション）、`every_s`、そして `reply`。`reply` は応答が一致しなければならない式です。
* **map**:`action` のルール(`format`、`param`、`sets`、`reply`)と、`state` のルール(`match`、`value`、`lookup`)。状態の名前には、マッチが見つけたものが入ります。`state: "zone${1}_volume"` のようにです。フレームに一致するすべての state ルールがその状態を設定するので、1 つのフレームで複数の状態が設定されます。
* **ref**(ポーリングエントリまたはマップルールに): メーカーの文書がコマンドを示している場所で、`p.<page>: <text>` の形です。ドキュメント用で、AI ビルダーが埋めます。
* **discovery**:デバイスの見つけ方について分かっていること(`method`、`name`)。デバイスを説明するもので、接続するのはアドレスです。
* **tests**：テストベクター。`{in, state}` ベクターはバイトを入力し（バイナリは `in_hex`）、得られる状態を検査します。`{in, ignored: true}` ベクターは状態が得られないことを示します。`{in, dropped: true}` ベクターはフレームが拒否されること（誤ったチェックサム）を示します。`{action, params, out}` ベクターはアクションが送るバイトを検査します。
* **script**：Lua、下記。

HotLoop は、最初の 1 つだけでなく、すべての問題を一度に報告します。次のものがエラーです。

* 未知のキー。
* コンパイルできない正規表現。
* 埋められないフィールドを持つ書式。
* HotLoop が持たないチェックサム。
* テストベクターのない定義。

## YAML で表せないものは、Lua スクリプトで補います

長さを前置したヘッダー、フレームの一部に対するチェックサム、バイナリの応答、JSON は、すべてスクリプトが必要です。スクリプトは Lua 5.3 で、Go で書かれた Lua が実行し、cgo も C ライブラリもありません。Lua 5.3 には、プロトコルに必要な 64 ビット整数とビット演算子があります。`string.pack` と `string.unpack` もあります。

スクリプトへの呼び出しには、すべて、CPU ティック、メモリ、実時間の予算が与えられます。どれかを使い切ると、VM はスクリプトが今どこにいても止めます。`while true do end`、終わらないパターンマッチ、機器が尽きるまで倍にされる文字列を、止められます。エラーには、どれかが書かれます。フレームは失われますが、ドライバーとほかのすべての接続は動き続けます。

スクリプトに見えるのは、`base`、`string`、`table`、`math`、`utf8` だけで、ほかには何もありません。`io`、`os`、`package`、`debug`、`coroutine` はありません。`load`、`dofile`、`loadfile`、`require`、`print` もありません。ファイルも、プロセスも、ネットワークもなく、コードをさらに読み込むこともできません。外に出る唯一の道は `hl` で、`hl.sum8`、`hl.neg8`、`hl.xor8` があります。`hl.crc16_modbus`、`hl.crc16_xmodem`、`hl.crc32` もあり、それぞれ生のチェックバイトを返します。`hl.md5`、`hl.sha256`、`hl.hex`、`hl.unhex`、`hl.json_decode`、`hl.json_encode`、`hl.log` もあります。デバイスは、`opts`(`opts.username`、`opts.password`、`opts.id`)としてスクリプトに届きます。

フックはすべて任意で、すべてグローバル関数です。

| フック | 呼ばれるとき | 戻り値 |
|---|---|---|
| `frame(buf)` | ここまでに受信したバイトとともに | `buf` の何バイトが完全な1フレームか。`0` はさらに必要、負の数はその分を捨てる |
| `parse(frame)` | 各フレームとともに（チェックサムは検査・除去済み） | `state = value` のテーブル、または何もなし |
| `format(action, params)` | マップの項目に `format` がないアクションに対して | 送るバイト、そのとおりに（フレーミングはスクリプトが担当） |
| `on_connect()` | セッションが開いたとき | 送るバイト列のリスト |
| `prepare(text)` | 送り出すテキストに対して、チェックサムとターミネーターの前に | 送るテキスト：長さ接頭辞、ログイントークン |

呼び出しごとの上限：5,000,000ティック、16 MiB、250 ms。

## 定義を書き、実際のデバイスに対して動くのを見る

**Build, Serial protocols** がライブラリです。何が同梱されているか、この工場が何を書き、何をインストールしたか、それぞれが何を話し、誰が使っているかが表示されます。開いて編集します。定義は入力しながら確認されます。すべての問題が表示され、すべてのテストベクターが、ドライバーの中で実行されるのと同じように実行されます。**テストベクターが通るまで、定義は保存できません**。保存すると必ず新しいバージョンができ、ファイル内のバージョンは最新より高くなければなりません。同梱のものは読み取り専用なので、変更するにはコピーします。

コンソールは、エディターの右側にあります。アドレスを指定すると、下書きで接続します。送受信されたすべてのバイト(テキストと 16 進数)、フレームから得られたすべての状態、すべてのエラーが表示されます。ターミネーターとチェックサムを付けたテキスト、入力したままのテキスト、16 進数のいずれでも送れます。アクションをパラメーター付きで送ります。指定した式に一致する応答を待ちます。すでにその定義を動かしているデバイスに接続し、そのデバイス自身のセッションで監視と送信をすることもできます。シリアルポートや、クライアントを 1 つしか受け付けないデバイスは、二重に開けません。コンソールは設備にバイトを送るので、`protocols.console` で、admin です。

## 定義を署名付きバンドルとして共有する

定義は**バンドル**として渡され、バンドルには署名者の署名が付きます。`GET /api/protocols/defs/{id}/bundle` がファイルを作り、`POST /api/protocols/defs/import` がインストールします。ノードが信頼する署名者は、`HOTLOOP_PROTOCOL_SIGNERS` が指すファイルにあります。1 行に `name base64-ed25519-public-key` が 1 つ入っています。

署名が確認できたバンドルは**署名済み**としてインストールされ、同梱のものと同じ信頼で動作します。署名のないバンドルは**コミュニティ**としてインストールされます。それでも動きますが、予算が半分のサンドボックスの中で、資格情報なしです(`opts` には `id` だけが入ります)。レビュー担当者が署名するまで、そのバッジが付きます。署名があって間違っている場合は拒否されます。ここで保存した定義は工場自身のものなので、ユーザーは常に定義を非公開にできます。

### App Store ライブラリからレビュー済みの定義をインストールする

EmberNET App Store は、定義の**カタログ**を公開しています。インデックスは `https://hotloop.io/protocols/index.json` で、各定義には `bundles/` の下にバンドルが 1 つあります。ストアは、それぞれに **ML-DSA-87**(FIPS 204)で署名します。ストアの公開鍵はすべての HotLoop に組み込まれているので、署名されたものは、設定なしで信頼されます。`HOTLOOP_PROTOCOL_SIGNERS` にある従来の Ed25519 の署名者も、フォールバックとして使えます。署名の種類は、その長さでわかります。

**Build, Serial protocols, App Store library** は、カタログを一覧します。各項目について、同梱か、インストール済みか、更新があるか、利用できるかが示されます。管理者は、クリックでインストールします。ノードは、何かを保存する前に、バンドルのチェックサムをインデックスに照らし、署名も確認します。保存時と同じテストベクターを実行します。`HOTLOOP_PROTOCOL_CATALOGUE` で、ノードをミラーに向けられます。

カタログには、同梱されているすべての定義が含まれるので、遅れているノードでも、ストアに何があるかがわかります。カタログにだけある定義(リポジトリの `protocols/`、たとえば `atlona-matrix`)も含まれます。同梱の ID は読み取り専用なので、その更新は次のリリースで届きます。カタログにだけある定義は、自動で更新されます。

`protopublish publish` がカタログを書き出します。すべての定義のすべてのテストベクターを実行し、失敗したものは拒否します。署名し、作った署名を確認して、ファイルを書き出し、ストアのサイトとともに公開されます。

共有は逆向きにも行えます。どの定義でも **Bundle** でファイルが書き出されます。ストアのレビューが署名の段階なので、レビュー済みの定義は、ほかのものと同じようにカタログに届きます。

### メーカーのプロトコル文書から定義の下書きを作る

**Build, Serial protocols** で、**Draft with AI** を選び、その定義が何のためのものかを伝えます。メーカーのプロトコル文書(PDF かテキストファイル)を選びます。ノードは、コマンドリファレンスに最も近い内容のページを読みます。モデルに定義とテストベクターを求め、人が作った下書きと同じ確認を、その下書きにも行います。下書きは解析でき、矛盾がなく、すべてのベクターが通ります。

文書が優先されます。下書きのすべてのコマンド、クエリ、ポーリングの項目は、元のページを `ref: "p.8: MV80"` のように引用します。どの定義にもこのキーを付けられ、ドライバーの動作は何も変わりません。下書きは、モデルに渡したテキストに照らして確認されます。次のどれかに当てはまると、コマンドの名前を添えてモデルに戻されます。

* コマンドに引用がない。
* コマンドが、モデルに見せていないページを引用している。
* 引用されたテキストが、そのページにない。
* コマンド自身のテキストが、そのページにない。
* ターミネーターが文書と矛盾する。たとえば、コマンドが CR で終わり、どこにも LF がないのに、ターミネーターが CR LF になっている場合です。

どれかの確認に失敗した下書きは、何が失敗したかを添えてモデルに戻され、最大 3 回まで繰り返されます。エディターに開くのは最後の下書きで、まだ問題があれば、その問題も表示されます。それは、人が引き継ぐ出発点です。保存する前に、ライブコンソールで実機に対して試してください。

3 つの設定が、モデルを決めます。

* `HOTLOOP_AI_KEY`(または `HOTLOOP_AI_KEY_FILE`)がキーです。
* `HOTLOOP_AI_BASE_URL` は、OpenAI 互換の API で、既定は DeepInfra のものです。
* `HOTLOOP_AI_MODEL` がモデルです。文書はそのサービスに送られ、送られるのは、誰かが下書きを求めたときだけです。

## テストベクターつきの約 25 のファミリーから始める

すべての定義は、合格しなければならないテストベクターとともに同梱されています。約25のファミリーが入っています。

| ファミリー | 通信方式 |
|---|---|
| Denon AVR (`denon-avr-telnet`) | ASCII、CR、TCP 23、`PW`、`MV` とそのハーフステップ、`MU`、`SI`、`ZM`、`MS` |
| Marantz AVR (`marantz-avr-telnet`) | Denonと同じコマンドセット |
| Onkyo, Integra, Pioneer (`onkyo-eiscp`) | eISCP、TCP 60128、16バイトのヘッダー、短いスクリプト |
| Yamaha YNCA (`yamaha-ynca`) | `@SUBUNIT:FUNCTION=VALUE`, CRLF, TCP 50000 |
| PJLink (`pjlink`) | ASCII、TCP 4352、md5 のパスワードハンドシェイク、`POWR`、`AVMT`、`ERRA` のエラー応答 |
| Epson ESC/VP21 (`epson-escvp21`) | ASCII, CR, RS-232 |
| Sony ADCP (`sony-adcp-projector`) | ASCII, TCP 53595 |
| BenQ (`benq-projector-rs232`) | `\r*pow=on#\r` |
| Sony Bravia (`sony-bravia-simple-ip`) | Simple IP、24バイトの行、TCP 20060 |
| LG業務用 (`lg-commercial-display`) | `ka 00 01`、応答は `x` で終わる |
| Samsung MDC (`samsung-mdc`) | バイナリ、0xAA、合計値、スクリプト |
| Lutron Integration (`lutron-integration`) | `#OUTPUT,3,1,75`、telnetログイン |
| Global Cache iTach (`globalcache-itach`) | ASCII, TCP 4998 |
| Russound RIO (`russound-rio`) | `GET`/`SET`/`WATCH`, TCP 9621 |
| Nuvo Grand Concerto (`nuvo-grand-concerto`) | `*Z1VOL33`, `#Z1,ON,SRC4,VOL60`, 57600 |
| Pentair IntelliCenter (`pentair-intellicenter`) | 改行区切りのJSON、TCP 6681、スクリプト |
| Jandy AquaLink RS (`jandy-aqualink-rs`) | RS Serial Adapter上の `#POOLTMP ?` と `!00 POOLTMP = 75 F` |
| CoolMasterNet (`coolmasternet`) | `ls2`, `on L1.100` |
| Elk M1 (`elk-m1`) | `06as0066`、長さと2桁のチェック、スクリプト |
| DSC IT-100 (`dsc-it100`) | 3桁のコマンド、2桁のチェック |
| Extron SIS (`extron-sis`) | `2!`, `In2 All` |
| Kramer Protocol 3000 (`kramer-protocol-3000`) | `#ROUTE 1,1,2`, `~01@ROUTE 1,1,2 OK` |
| Victron VE.Direct (`victron-vedirect`) | テキストモード、1行に1フィールド |
| Anthem MRX (`anthem-mrx`) | `Z1POW1;` |
| Rotel (`rotel-ascii`) | `power_on!`, `power=on$` |

テキストや単純なフレームで通信するそのほかの機器は、エディターで機器に向き合って自分で書く定義になります。トランスポートは、他の人が書いたソフトウェアを相手に動かしてあります。[テキストとシリアルのプロトコル](/ja/iot/protocols/)をご覧ください。

## アダプターの検出と回線の共有

**見つける。**ネットワークでアクティブプロービングをオンにすると、HotLoop はシリアルサーバー自身の検索を送ります。設定は `HOTLOOP_NETDISC_PROBE_NETWORKS` で、[ネットワークディスカバリー](/ja/iot/network-discovery/)で説明しています。検索は、そのネットワークのブロードキャストアドレスのポート 48899 に UDP で送られます。応答したものは、Discovered 画面の発見になります。1 つは USR IoT の USR-W610(キーワード `www.usr.cn`、マニュアルより)です。もう 1 つは、Elfin シリーズの元になっている Hi-Flying のモジュールです(`HF-A11ASSISTHREAD`)。HotLoop は、スキャンすることも、指定されていないネットワークに問い合わせることも、決してありません。

発見は提案です。HotLoop には、アダプターのシリアル回線に何があるかがわからないので、発見を承認してもデバイスは作られません。カードには、プロトコル `serialdef`、アダプターのアドレス、その設備の定義で追加するよう書かれています。ルーターのポートを開くものは何もありません。ノードは LAN の内側からアダプターに接続するので、アダプターの通信は LAN の中にとどまります。

**回線を共有する。**シリアルサーバーの TCP ポートとシリアルポートは、一度に 1 つのプログラムしか使えず、そのプログラムは HotLoop です。デバイスのオプションに `"virtualTty": "/run/hotloop/tty/avr"` を設定すると、HotLoop がそのパスにシリアルデバイスを作ります。

* 疑似端末へのリンクで、Linux だけです。
* ノード上のほかのプログラムが、`/dev/ttyUSB0` と同じように開けます。
* デバイスが回線で言うことは、HotLoop だけでなく、それらにも届きます。
* それらが書き込んだものは、同じ回線から出ていきます。

回線は、共有されるものであり、占有されるものではありません。

* 書き込むプログラムは、HotLoop のポーリングの最中にデバイスに話しかけることになります。
* HotLoop への応答も聞こえます。
* デバイスは、HotLoop が再接続するたびに、同じパスに作り直されます。
* デバイスが閉じられると、削除されます。
* この種のリンクでないパスは、決して置き換えられません。
* コンテナでは、ほかのプログラムに同じディレクトリを与えてください。

---
title: "シリアル・テキスト機器"
description: "AVレシーバー、プロジェクター、ディスプレイ、マトリクス、照明、プール機器を1つのドライバーでつなぎます。定義は自分で書き、テストし、共有できます。"
---

多くの機器は、ソケットやシリアルポートでテキストの行や単純なフレームを使って通信します。AVレシーバー、プロジェクター、ディスプレイ、マトリクススイッチャー、照明プロセッサー、プールや警報のコントローラーなどです。HotLoopにはそのすべてに共通のドライバー `serialdef` が1つあり、プロトコルはドライバーの中にはありません。プロトコルはHotLoopの中で書く**定義**です。フレーミング用の小さなYAMLファイルがあります。テンプレートでは言えないことのための任意のサンドボックス化されたLuaスクリプトがあります。保存前に合格しなければならないテストベクターがあります。約25のファミリーが同梱されています。誰でも1つ書いて、追加し、共有できます。

## デバイスを追加する

1. プロトコル `serialdef` でデバイスを追加します。
2. アドレスは、この表のように、どこへどうつなぐかを示します。

| アドレス | 動作 |
|---|---|
| `192.168.1.40` または `192.168.1.40:23` | ソケット上のテキストプロトコル。ポートの指定がなければ定義のポートを使用 |
| `tcp://host:4999` | 同じものを明示した書き方。シリアルアダプターの通常のソケットモードも同様 |
| `rfc2217://host:4001` | RFC 2217を話すネットワークアダプター上のシリアルポート。ボーレート、データビット、パリティ、ストップビットがアダプターに送られるので、定義の設定が回線に届く |
| `serial:/dev/ttyUSB0`、`/dev/ttyUSB0`、`COM3` | USBアダプターなど、このマシンのシリアルポート |

3. オプション：`{"definition":"denon-avr-telnet"}`。すべてを以下に示します。`definition` はidです。`version` はバージョンを固定し、空なら最新です。`transport`（`type`、`port`、`baud`、`dataBits`、`parity`、`stopBits`）は、定義自身の回線設定を上書きします。`username`、`password`、`setId` は定義のスクリプトに渡されます。スクリプトはそれらを `opts.username`、`opts.password`、`opts.id` として読みます。`staleSeconds` は、それより古い状態を不良として読ませます。
4. タグ。タグのアドレスは、定義が読む**状態**（`power`、`volume`）です。または、定義が送れる**アクション**です。例は `action:power_on` と、固定パラメーター付きの `action:output_set?id=3` です。状態は、定義内のアクションがそれを `sets` すると言わない限り読み取り専用です。その場合はタグに書くと、書いた値でそのアクションが送られます。Browseは定義のすべての状態とアクションを一覧にします。

同じ定義が、ソケット、ネットワークシリアルアダプター、USBシリアルポートのどれでも変更なしで動きます。変わるのはアドレス（と回線設定）だけです。回線は上がっているのに機器が黙った場合は、切断と判断されます。機器が最も遅いポーリングの3倍の間何も言わなければそうなります。するとランタイムは、すべてのドライバーと同じように再接続します。

Modbusはテキストプロトコルではありません。HotLoopのModbusドライバーはすでにModbus TCP、RTU、TCPでトンネルしたRTUを話します。そのため、Modbusモードのアダプター（USR-W610、Waveshareゲートウェイ、Elfin EW11）はModbusデバイスです。テキストドライバーは、アダプターのrawモードとRFC 2217モード用です。

## 定義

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

* **transport**：`type`、`port`、`baud`、`data_bits`、`parity`（`none`、`even`、`odd`）、`stop_bits`。
* **framing**：`encoding`、`terminator`、`send_terminator`、`fixed_length`、`idle_timeout_ms`、`max_frame`、`gap_ms`、`reply_timeout_ms`。`max_frame` の既定は4096で、終わらない行はそこで切られます。`reply_timeout_ms` の既定は2000です。スクリプトの `frame()` は、これらでは扱えないものをフレーミングできます。
* **checksum**：名前、または `{type, encode: raw|hex, lower}`。送るものには（ターミネーターの前に）付加し、受け取るものでは検査して取り除きます。チェックが誤ったフレームは捨てられて数えられ、その状態は読まれません。`verify: false` は、取り除きは残して検査をやめます。
* **connect**：セッションが開くたびに送るコマンド。**chat**：行を終えずに機器が残すプロンプト（`login:`）に、セッションごとに1回答える `{match, send}` の組。**keepalive**：回線が静かなときだけ送るポーリング。
* **polling**：`command`（チェックサムとターミネーターが付く文字列そのまま）または `action`（マップのアクション）、`every_s`、そして `reply`。`reply` は応答が一致しなければならない式です。
* **map**：`action` ルール（`format`、`param`、`sets`、`reply`）と `state` ルール（`match`、`value`、`lookup`）。状態名には、一致で見つかったものを含められます：`state: "zone${1}_volume"`。フレームに一致するすべての状態ルールがその状態を設定するので、1つのフレームで複数を設定できます。
* **ref**(ポーリングエントリまたはマップルールに): メーカーの文書がコマンドを示している場所で、`p.<page>: <text>` の形です。ドキュメント用で、AI ビルダーが埋めます。
* **discovery**：機器の見つけ方について分かっていること（`method`、`name`）。説明であり、接続するのはアドレスです。
* **tests**：テストベクター。`{in, state}` ベクターはバイトを入力し（バイナリは `in_hex`）、得られる状態を検査します。`{in, ignored: true}` ベクターは状態が得られないことを示します。`{in, dropped: true}` ベクターはフレームが拒否されること（誤ったチェックサム）を示します。`{action, params, out}` ベクターはアクションが送るバイトを検査します。
* **script**：Lua、下記。

定義が使うキーをHotLoopが知らなければエラーです。コンパイルできない正規表現もエラーです。埋められないフィールドを持つフォーマットもエラーです。持っていないチェックサムもエラーです。テストベクターのない定義もエラーです。最初の1つだけでなく、すべての問題が報告されます。

## Lua側

YAMLでは言えないことのための部分です。長さ接頭辞のヘッダー、フレームの一部に対するチェックサム、バイナリの応答、JSONなどです。スクリプトはGoで書かれたLuaが実行するLua 5.3で、cgoもCライブラリも使いません。Lua 5.3にはプロトコルに必要な64ビット整数とビット演算子があります。`string.pack` と `string.unpack` もあります。スクリプトへの呼び出しごとに、CPUティック、メモリ、実時間の予算が与えられます。VMは、どれか1つでも使い切った瞬間に、どこにいても止めます。`while true do end` や、終わらないパターンマッチがその例です。マシンのメモリが尽きるまで倍々になる文字列も同じです。エラーはどれかを示します。フレームは失われますが、ドライバーとほかのすべての接続は動き続けます。

スクリプトから見えるのは `base`、`string`、`table`、`math`、`utf8` だけで、ほかには何もありません。`io`、`os`、`package`、`debug`、`coroutine` はありません。`load`、`dofile`、`loadfile`、`require`、`print` もありません。ファイルもプロセスもネットワークもなく、コードを追加で読み込む方法もありません。外へ出る唯一の道は `hl` です。`hl.sum8`、`hl.neg8`、`hl.xor8` を提供します。`hl.crc16_modbus`、`hl.crc16_xmodem`、`hl.crc32` を提供します。それぞれ生のチェックバイトを返します。`hl.md5`、`hl.sha256`、`hl.hex`、`hl.unhex`、`hl.json_decode`、`hl.json_encode`、`hl.log` も提供します。機器の情報は `opts`（`opts.username`、`opts.password`、`opts.id`）として渡されます。

フックはすべて任意で、すべてグローバル関数です。

| フック | 呼ばれるとき | 戻り値 |
|---|---|---|
| `frame(buf)` | ここまでに受信したバイトとともに | `buf` の何バイトが完全な1フレームか。`0` はさらに必要、負の数はその分を捨てる |
| `parse(frame)` | 各フレームとともに（チェックサムは検査・除去済み） | `state = value` のテーブル、または何もなし |
| `format(action, params)` | マップの項目に `format` がないアクションに対して | 送るバイト、そのとおりに（フレーミングはスクリプトが担当） |
| `on_connect()` | セッションが開いたとき | 送るバイト列のリスト |
| `prepare(text)` | 送り出すテキストに対して、チェックサムとターミネーターの前に | 送るテキスト：長さ接頭辞、ログイントークン |

呼び出しごとの上限：5,000,000ティック、16 MiB、250 ms。

## エディターとライブコンソール

**Build, Serial protocols** がライブラリです。同梱されているもの、このプラントが書いたりインストールしたりしたもの、それぞれが何と通信するか、誰が使っているかを表示します。1つを開いて編集します。定義は入力しながら検査されます。すべての問題が表示され、すべてのテストベクターが、ドライバーで動くのと同じように実行されます。**テストベクターが合格するまで定義は保存できません**。保存すると常に新しいバージョンが作られ、ファイル内のバージョンは最新より高くなければなりません。同梱のものは読み取り専用なので、変更するにはコピーしてください。

コンソールはエディターの右側にあります。アドレスを渡すと、ドラフトで接続します。送受信したすべてのバイト（テキストと16進）、フレームが示したすべての状態、すべてのエラーを表示します。テキストを送ります（ターミネーターとチェックサムが付く。「入力どおり」と16進もある）。パラメーター付きのアクションを送ります。指定した式に一致する応答を待ちます。あるいは、すでに定義を実行しているデバイスにアタッチして、そのセッションを通して観察・送信できます。シリアルポートや、クライアントを1つしか許さないデバイスは、2回開けません。コンソールは機器にバイトを送るので、`protocols.console`、管理者用です。

## 共有

定義は**バンドル**として持ち運ばれます。`GET /api/protocols/defs/{id}/bundle` がファイルを作ります。`POST /api/protocols/defs/import` が1つをインストールします。バンドルには署名者の署名が入っています。ノードが信頼する署名者は、`HOTLOOP_PROTOCOL_SIGNERS` が指すファイルにあります。そこには1行に `name base64-ed25519-public-key` が1つ入っています。署名が確認できるバンドルは**signed**としてインストールされ、同梱のものと同じ信頼で動きます。署名のないバンドルは**community**としてインストールされます。それでも動きますが、予算が半分のサンドボックスの中で、認証情報なし（`opts` には `id` だけ）で動きます。レビュアーが署名するまでバッジが付きます。署名があって誤っている場合は拒否されます。定義はいつでも非公開にできます。ここに保存した定義はプラント自身のものです。

### App Store ライブラリ

EmberNet App Store は、定義の**カタログ**を公開します。`https://hotloop.io/protocols/index.json` と、`bundles/` 以下の定義ごとに 1 つのバンドルです。ストアがそれぞれを **ML-DSA-87**(FIPS 204)で署名します。ストアの公開鍵はすべての HotLoop に組み込まれているため、署名されたものは設定なしで信頼されます。`HOTLOOP_PROTOCOL_SIGNERS` の従来の Ed25519 署名者も代替として引き続き動作します。署名の種類は長さで判別します。**Build, Serial protocols, App Store library** がそれを一覧します。各エントリが含まれているか、インストール済みか、更新があるか、利用可能かを示します。管理者はクリックひとつでインストールできます。ノードは、何かを保存する前にバンドルのチェックサムをインデックスと、署名を照合します。保存時と同じテストベクターを実行します。`HOTLOOP_PROTOCOL_CATALOGUE` は、ノードをミラーに向けます。

カタログには、同梱されるすべての定義が含まれ、遅れているノードもストアに何があるかを確認できます。カタログにしかない定義(リポジトリの `protocols/`、たとえば `atlona-matrix`)も含まれます。同梱の id は読み取り専用なので、その更新は次のリリースとともに届きます。カタログ専用の定義は自動で更新されます。`protopublish publish` がカタログを書き出します。すべての定義のすべてのテストベクターを実行し、失敗したものは拒否します。署名し、いま作った署名を検証します。ファイルを書き出し、ファイルはストアのサイトとともに公開されます。

逆方向の共有は次のとおりです。どの定義でも **Bundle** でファイルが書き出されます。ストアの審査が署名の手順です。審査を終えた定義はほかと同じようにカタログに載ります。

### AI による定義ビルダー

**Build, Serial protocols, Draft with AI**: メーカーのプロトコル文書を選び、何のためのものかを伝えます。PDF でもテキストファイルでも構いません。ノードは、コマンドリファレンスに最も近いページを読みます。モデルに定義とテストベクターを求めます。人が作った草案と同じ検査を草案にかけます。草案は解析でき、まとまっていて、すべてのベクターが通ります。文書が優先されます。草案のすべてのコマンド、クエリ、ポーリングエントリは、出典となったページを `ref: "p.8: MV80"` のように引用します。どの定義もそのキーを持て、ドライバーの動作は何も変えません。草案はモデルに渡したテキストと照合されます。引用のないコマンドは、コマンド名を挙げてモデルに差し戻されます。モデルに見せていないページを引用するコマンドも同様です。そのページにない引用文も同様です。自身のテキストがページにないコマンドも同様です。文書と矛盾する終端文字も差し戻されます。たとえば、CR で終わるコマンド、どこにも改行がない、かつ CR LF の終端文字です。どれかの検査に落ちた草案は、落ちた内容とともに最大 3 回までモデルに差し戻されます。エディターで開くのは最後の草案で、問題が残っていればそれも表示されます。人が所有する出発点です。保存する前にライブコンソールでデバイスに対して試してください。モデルは 3 つの設定で決まります。`HOTLOOP_AI_KEY`(または `HOTLOOP_AI_KEY_FILE`)、`HOTLOOP_AI_BASE_URL`、`HOTLOOP_AI_MODEL` です。ベース URL は OpenAI 互換の任意の API で、既定は DeepInfra のものです。文書はそのサービスに送られますが、誰かが草案を要求したときだけです。

## 同梱されているもの

すべての定義は、合格しなければならないテストベクターとともに同梱されています。約25のファミリーが入っています。

| ファミリー | 通信方式 |
|---|---|
| Denon AVR (`denon-avr-telnet`) | ASCII, CR, TCP 23 |
| Marantz AVR (`marantz-avr-telnet`) | Denonと同じコマンドセット |
| Onkyo, Integra, Pioneer (`onkyo-eiscp`) | eISCP、TCP 60128、16バイトのヘッダー、短いスクリプト |
| Yamaha YNCA (`yamaha-ynca`) | `@SUBUNIT:FUNCTION=VALUE`, CRLF, TCP 50000 |
| PJLink (`pjlink`) | ASCII、TCP 4352、md5パスワードハンドシェイク付き |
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

**検出。** ネットワークでアクティブプロービングをオンにすると([ネットワーク探索](/ja/iot/network-discovery/)を参照)、HotLoop はシリアルサーバー独自の検索を送ります。設定は `HOTLOOP_NETDISC_PROBE_NETWORKS` です。検索は UDP で、そのネットワークのブロードキャストアドレスのポート 48899 に送られます。応答したものが Discovered 画面の発見項目になります。ひとつは USR IoT の USR-W610(キーワード `www.usr.cn`、マニュアルより)です。もうひとつは、Elfin シリーズの元になっている Hi-Flying のモジュール(`HF-A11ASSISTHREAD`)です。HotLoop は決してスキャンせず、指示されていないネットワークには問い合わせません。発見は提案です。アダプターのシリアル回線に何があるかは HotLoop には分からないため、受け入れてもデバイスは作られません。カードが、プロトコル `serialdef`、アダプターのアドレス、機器の定義でデバイスを追加するよう案内します。ルーターのポートを開くものはありません。ノードが LAN の内側からアダプターに接続し、アダプターのトラフィックはそこにとどまります。

**回線の共有。** シリアルサーバーの TCP ポートやシリアルポートは一度に 1 つのプログラムしか受け付けず、HotLoop がそのプログラムです。デバイスのオプションに `"virtualTty": "/run/hotloop/tty/avr"` を設定します。HotLoop はそのパスにシリアルデバイスを作ります。疑似端末へのリンクで、Linux のみです。ノード上の他のプログラムは、それを `/dev/ttyUSB0` のように開けます。デバイスが回線上で発する内容は、HotLoop だけでなくそれらにも届きます。それらが書き込む内容は同じ回線から出ていきます。回線は共有されており、誰のものでもありません。回線に書き込むプログラムは、HotLoop のポーリングの最中にデバイスと会話します。HotLoop への応答も聞くことになります。デバイスは、HotLoop が再接続するたびに同じパスに作り直され、デバイスが閉じられると削除されます。この種のリンクではないパスは、決して置き換えられません。コンテナの下では、他のプログラムに同じディレクトリを渡してください。

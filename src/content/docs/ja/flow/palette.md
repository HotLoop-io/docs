---
title: "ノードパレット"
description: "Flow が備えるすべてのノード種別を、完全、一部、相違あり、Flow 独自に分類し、Node-RED との違いを文書にしています。"
---

**メッセージ用のノード種別が 117、FlowLab ダイアグラム用がさらに 39 あります。**

| カテゴリ | ノード |
|---|---|
| 共通 | inject, debug, complete, catch, status, link in, link out, comment, junction |
| 関数 | function, switch, change, range, template, delay, trigger, exec, rbe |
| ネットワーク | ntfy out, gotify out, discord out, discord bot out, kafka out, mqtt in/out, http in, http response, http request, websocket in/out, tcp in/out, tcp request, udp in/out, modbus read/write, s7 read/write, ethernetip read/write, opcua read/write/subscribe, sparkplug in/out/command, hotloop in/state/script/recipe, mcp tool/result/client, e-mail, および Node-RED の modbus-read/getter/flex-getter/write/flex-write/server ノード |
| シーケンス | split, join, sort, batch |
| パーサー | csv, html, json, xml, yaml |
| ストレージ | file, file in, watch, influxdb out, postgres, postgresql |
| Glass(Node-RED のダッシュボードノード) | ui_text, ui_numeric, ui_button, ui_switch, ui_text_input, ui_led, ui_gauge, ui_chart, ui_template、およびページを構成する ui_base, ui_tab, ui_group, ui_link, ui_spacer |
| ディスカバー | scan, netinfo、OT セグメントの棚卸し用 |
| 設定 | hotloop-flow-ntfy, hotloop-flow-gotify, hotloop-flow-discord-bot, hotloop-flow-kafka, mqtt-broker, websocket-listener, websocket-client, influxdb, postgres, modbus, s7, ethernetip, opcua, sparkplug, hotloop, mcp-server, modbus-client, postgreSQLConfig |
| FlowLab | constant, math, compare, logic, wait, bundle, field, build array, while loop, for loop, body in, body out, serial port, serial read, serial write, parse reading, stable value, log to text file, log to TDMS file, statistics, integral, derivative, filter, read DAQ task, mqtt out, postgres out, control, indicator, chart |

FlowLab の行は、別の種類のノードです。ダイアグラムであるタブ上で動作し、すべての入力に値が入ったときにノードが1回実行されます。メッセージは受け取りません。FlowLab とは何か、そのループ、エラーワイヤー、パネル、デバッガーがどう動くかは [FlowLab](/ja/flow/flowlab/) にあります。1つのフローファイル、つまり1組のダイアグラムを、テナントが EmberNET で動かすすべての Flow インストールにプッシュできます。それぞれ検査され、失敗したものは元に戻されます。[テナントのステーションへのプッシュ](/ja/flow/stations/)を参照してください。2つのインストールで1つの仕事を分担することもでき、設備へのすべての書き込みにリースとフェンスを置いて、書き込むのは1つだけにします。[リース付きのウォームスタンバイ](/ja/flow/failover/)を参照してください。

## 人への通知と Kafka

5つのノードが、メッセージが運ぶものを別の場所に送り、メッセージはそのまま渡します。**ntfy out**、**gotify out**、**discord out**(Webhook)、**discord bot out**、**kafka out** です。HotLoop core がアラームとイベントを送るときと同じ設定を使います。すでに ntfy のトピック、Gotify のアプリケーション、Discord の Webhook、Kafka クラスターを持つプラントは、Flow を同じものに向けるだけです。

- **ntfy.** サーバー設定ノードがアドレスを持ち、続いてアクセストークン、またはユーザー名とパスワードを持ちます。誰でも投稿できるサーバーなら、どちらも不要です。各ノードは、トピック、タイトル、優先度(min から max、または `msg.priority`)、タグ、クリック先アドレスを加えます。トピックやタイトルが空なら `msg.topic` や `msg.title` を使います。公開サーバーではトピックが唯一の秘密なので、Flow はあらゆるエラーとステータスにトピックを出しません。
- **Gotify.** サーバー設定ノードがアプリケーションのトークンを持ち、各ノードがタイトルと 0 から 10 の優先度を加えます。
- **Discord Webhook.** Webhook URL がノード上の認証情報のすべてです。ステータス、ログ、エラーのどこにも表示されず、アドレスを示すネットワークエラーにも出ません。タイトルか色があれば、メッセージは埋め込みになります。内容は 2,000 文字、埋め込みの説明は 4,096 文字で切り詰められ、Discord と同じ数え方で数えます。メッセージの中の何も、誰かにメンションを送ることはできません。
- **Discord ボット.** トークンを持つボット設定ノードと、ノードごとのチャンネル ID(または `msg.channel`)です。ボットとして投稿し、ボットがチャンネルに参加していて送信権限を持っている必要があります。
- **Kafka out.** クラスター設定ノードが、ブローカー、SASL PLAIN または SCRAM-SHA-256 または SCRAM-SHA-512、TLS を持ちます。各ノードは、トピックと任意のキーを加えます。値は `msg.payload` で、テキストならテキストとして、テキストでなければ JSON として送ります。メッセージは、クラスターがすべての同期レプリカから確認したあとで次に渡されます。core の Kafka 出力が使うクライアント、franz-go を使用します。

拒否するサーバーは、送った内容を含めずに、ノードのエラーで理由を示します。レート制限は、サーバーが示す時間(最大1分)だけ1回待ち、その後はメッセージが失敗します。Slack ノードも Teams ノードも UADP ノードもありません。HotLoop が UADP を受け取り、Flow はそれらの値を HotLoop ノード経由で読みます。

本物の ntfy、本物の Gotify、本物の Redpanda に対して検証しています。ノードが発行し、サーバーに何を保持しているかを尋ねます。Discord ノードは、Webhook とボットに関する Discord の公開 API に従っています。

`scan` は CIDR 範囲をスキャンして、Modbus と EtherNet/IP のエンドポイントを識別します。`netinfo` は、ランタイムが実際に見えているインターフェースを報告し、macvlan モードでは、フローが OT VLAN 上の自分のアドレスを見つける方法になります。Modbus TCP、S7、EtherNet/IP、OPC UA、Sparkplug B のノードは、`scan` が見つけたものと通信でき、次のセクションにあります。

ノードタイプごとに1つの Go 記述子が、プロパティ、ポート、既定値、ヘルプテキストを宣言します。エディターはそこからダイアログを描くので、ランタイムと食い違うダイアログを持ったノードが出荷されることはありません。

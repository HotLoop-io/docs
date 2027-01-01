---
title: "Shellyデバイス"
description: "どの世代のShellyでも、アドレスだけで追加できます。すべてのスイッチ、照明、シャッター、入力、電力計、センサーが、クラウドなしでタグになります。"
---

Shelly を差し込んで、HotLoop にそのアドレスを伝えるだけです。スイッチ、照明、シャッター、入力、電力メーター、センサーのすべてが、タグとして現れます。間にブローカーもクラウドもありません。壁のリレーを切り替えれば、HotLoop は同じ瞬間にそれを見ます。

どの世代でも動きます。Gen2、Gen3、Gen4 のデバイスは HotLoop のネイティブ接続、つまり HTTP 呼び出しとライブのウェブソケットで通信します。初代の Gen1 デバイスは、それ自身の HTTP インターフェースで読み取ります。Shelly 1、1PM、2.5、Plug S、Dimmer など、最初のシリーズが対象です。

## 3 つの手順で Shelly を追加する

1. プロトコル `shelly` とShellyのホスト名またはIPアドレスでデバイスを追加します。
2. ログインを設定している場合は、デバイスのオプションに `{"password":"..."}` を入れます。ユーザーは `admin` です。Gen2 以降のデバイスには、そのデバイス独自の Digest ログインで、Gen1 には Basic で応答します。
3. タグは次のポーリングで自動的に追加されます。人が許可するまで、書き込み用に許可されたものは何もありません。

## すべてのコンポーネントが、期待どおりのタグになります

| コンポーネント | タグ |
|---|---|
| スイッチ（Gen2+） | `switch:0.output`, `.apower`, `.voltage`, `.current`, `.freq`, `.pf`, `.aenergy.total`, `.temperature.tC` |
| リレー（Gen1） | `relay:0.output`, `.overpower` |
| 電力計 | `meter:0.power`、`.total`（Gen1）、`pm1:0.apower` と `em:0.total_act_power`（Gen2+）、Gen1のEMまたは3EMの `emeter:0.power` |
| 照明とディマー | `light:0.output`, `.brightness` |
| カバーまたはシャッター | `cover:0.current_pos`（Gen2+）、`roller:0.current_pos`（Gen1） |
| 入力 | `input:0.state`。Gen1では `event_cnt` も |
| センサー | `temperature`, `humidity`, `illuminance`, `smoke`, `flood`、電池残量 |
| デバイス本体 | `sys.uptime`, `wifi.rssi` |

デバイスが送ってこない項目はタグになりません。そのため、電力計のないShellyには電力のタグがありません。

Gen1 デバイスのエネルギーカウンターはワット分で数えますが、ほかのすべてと同じく Wh で提供されます。

## タグを許可すれば、HotLoop は Safe writes を通してコマンドを送ります

タグの書き込みを許可すると、HotLoop はほかの書き込みと同じように、Safe writes を通してコマンドを送ります。スイッチやリレーの `output`、照明の `output` と `brightness` が対象です。カバーの `current_pos` とサーモスタットの目標値も含みます。明るさ 140 のように、デバイスが拒否する値の書き込みは、送信する前に拒否されます。

## 変化は、起きた瞬間にタグへ届きます

Gen2以降のShellyは、HotLoopへのWebSocketを開いたままにします。どのコンポーネントの変化もすぐタグに届きます。ボタンの押下（"input:0 double push"）はデバイスの下のログブックに残ります。WebSocketが生きている間は、定期ポーリングがShellyに負担をかけません。WebSocketが切れた場合は、復旧するまでHotLoopがHTTPでデバイスを読みます。そのため、誰も気づかない理由でタグが古いままになることはありません。

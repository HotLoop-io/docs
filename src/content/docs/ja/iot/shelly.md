---
title: "Shellyデバイス"
description: "どの世代のShellyでも、アドレスだけで追加できます。すべてのスイッチ、照明、シャッター、入力、電力計、センサーが、クラウドなしでタグになります。"
---

Shellyをつないでアドレスを教えるだけで、持っているすべてのスイッチ、照明、シャッター、入力、電力計、センサーが、ブローカーもクラウドも介さずにタグとして現れます。壁のリレーを切り替えると、HotLoopは同じ瞬間にそれを知ります。

すべての世代が使えます。Gen2、Gen3、Gen4のデバイスはHotLoopのネイティブ接続（HTTP呼び出しとライブのWebSocket）で通信し、初期のGen1デバイス（Shelly 1、1PM、2.5、Plug S、Dimmerなど最初の製品群）は専用のHTTPインターフェースで読み取ります。

## Shellyを追加する

1. プロトコル `shelly` とShellyのホスト名またはIPアドレスでデバイスを追加します。
2. ログインを設定している場合は、デバイスのオプションに `{"password":"..."}` を入れます。ユーザーは `admin` です。Gen2以降のデバイスは独自のdigestログイン、Gen1デバイスはBasicで応答します。
3. タグは次のポーリングで自動的に追加されます。人が許可するまで、書き込みが許可されるものはありません。

## 得られるもの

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

デバイスが送ってこない項目はタグにならないので、電力計のないShellyには電力のタグがありません。

Gen1デバイスのエネルギーカウンター（ワット分で計数）は、ほかのすべてと同じようにWhで提供されます。

## 制御

タグに書き込みを許可すると、HotLoopはほかの書き込みと同じくSafe writesを通してコマンドを送ります。対象は、スイッチやリレーの `output`、照明の `output` と `brightness`、カバーの `current_pos`、サーモスタットの目標値です。デバイスが拒否する値（明るさ140など）は、送られる前に拒否されます。

## 起きたその瞬間

Gen2以降のShellyは、HotLoopへのWebSocketを開いたままにします。どのコンポーネントの変化もすぐタグに届き、ボタンの押下（"input:0 double push"）はデバイスの下のログブックに残り、WebSocketが生きている間は定期ポーリングがShellyに負担をかけません。WebSocketが切れた場合は、復旧するまでHotLoopがHTTPでデバイスを読むので、誰も気づかない理由でタグが古いままになることはありません。

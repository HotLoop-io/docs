---
title: "HotLoop ロードマップ"
description: "HotLoop core が今日提供するものと次にすること: ドライバー、Glass 画面、Edge、フリート管理、OPC UA PubSub。"
---

HotLoop core は IoT、Edge、Gateway、Edge Relay です。コードベースは 1 つ、バージョンは 1 つ、4 製品まとめて 1 回のリリースです。「現在提供中」にあるものはすべて、今日すでに製品に入っています。「次に」は、各項目が届いたときに何をするかを示します。

ほかのラインにはそれぞれのロードマップがあります。<a href="/ja/flow/roadmap/">Flow</a>、<a href="/ja/cascade/roadmap/">Cascade</a>、<a href="/ja/codesys/roadmap/">HotLoop for CODESYS</a>、<a href="/ja/transmitter/roadmap/">Transmitter</a>。<a href="/ja/products/">製品ラインアップ</a>では 8 製品を並べて見られます。

## 現在提供中

- **1 つのプログラムに 19 のネイティブドライバー。** OPC UA、Modbus TCP/RTU、MQTT と Sparkplug B、EtherNet/IP、S7comm、MTConnect、HTTP と REST、UniFi Network、SNMP、BACnet/IP、CODESYS、OPC UA PubSub、Shelly、Firmata、ONVIF、UniFi Protect、UniFi Access、テキストおよびシリアルプロトコル、Box health。インストールするプラグインも、購入するドライバーパックもありません。
- **すべてのタグにエンティティがあるプラントツリー。** 1 本の ISA-95 ツリー、決して変わらない ID、そして実際にそれを構成するタグから作ったモーター、バルブ、PID ループ。ルールも画面もエージェントも、プラントのように読めます。
- **ヘルパー、スクリプト、設定値レシピ、ルールのブループリント、ログブック。** 保存時にコンパイルされるルール、名前付きシーケンス、検査して読み戻す 1 つのステップとして適用される品種切り替え、起きたことすべての 1 本のタイムライン、ボックス上で計算する太陽。
- **パネル、壁、携帯電話向けの Glass 画面。** ロールごとの画面、配管でつながれたプロセスシンボル、ハイパフォーマンスビュー、共有パネルの PIN またはバッジによるサインイン、Glass 画面として取り込んだ CODESYS 画面、インストール間を移動する画面ファイル。
- **ガイド付きインテグレーションとディスカバリー。** MQTT 上の ESPHome、Zigbee2MQTT、Tasmota、Shelly デバイスと、mDNS、SSDP、DHCP で自ら名乗るデバイス。すべて、有効にするまで読み取り専用で届きます。
- **エネルギー、天気、アラームの通知。** 料金表とデマンド料金つきでエネルギーとして読むメーター、1 つのエンティティとしての屋根の観測所、電話を鳴らす ISA-18.2 アラーム。
- **UniFi の読み取りと操作。** Network、Protect、Access、電源。MAC で識別するクライアント、新しいものすべてでアラームを上げる OT 監視、クールダウンと保護されたアップリンクつきのポート電源サイクル、応答しないデバイスのポートを 1 回サイクルしてからアラームを上げる自己修復ブループリント。
- **ヒストリアンの出力先。** 履歴を自分のデータベースに書き出すか、Kafka のイベントストリームとして送り出します。
- **OPC UA PubSub。** UADP での購読と発行、署名・暗号化されたメッセージ、マルチキャストルーターをまたぐ通信。
- **Ignition との相互運用。** 保護されたチャネルで Ignition 8.3.9 と双方向に読み取る OPC UA。
- **Edge。** すでにお使いの SCADA 向けの OPC UA サーバーと、アップリンクが切れてもプラントを動かし続けるストアアンドフォワード付きの Sparkplug パブリッシュ。
- **Edge Relay とフリート管理。** データベースも画面もない小さな転送役と、登録済みのすべてのリレーを追跡して指令する Gateway。
- **エージェントアクセス。** エージェントがプラントを読み取り、有効にしたものだけに触れるための、Safe writes を通る 170 を超えるツール。
- **Safe updates と Safe writes。** ボックスは `:stable` に追従し、アップデートが起動しなければ自分で元に戻ります。すべての書き込みは監査記録の残る 1 つの関門を通ります。

## 次に

- **OPC UA PubSub の鍵ローテーション。** Security Key Service により、署名・暗号化された PubSub の鍵が固定されたままにならず、ローテーションします。
- **Siemens と Beckhoff との PubSub。** HotLoop が発行するデータの配列と構造体のフィールド、送信と応答のできるディスカバリー要求、Siemens と Beckhoff のパブリッシャーとの実行。
- **設定画面のスイッチ。** 設定から OPC UA サーバー、ストアアンドフォワード、MQTT ブローカー、バックアップをオンオフし、それぞれが動いているかを確認し、再起動やアップグレードをまたいで選択を保持します。14 言語すべてで。
- **より多くのサーバーとの OPC UA。** KEPServerEX、WinCC、Siemens、Beckhoff、各結果を公開します。
- **読む場所に届くレポート。** 実際のメールプロバイダー経由の配信、Excel と Google スプレッドシートへの出力、携帯電話のブラウザーでの表示。

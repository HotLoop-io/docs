---
title: "HotLoop IoT の概要"
description: "HotLoop IoT はオートメーションの基盤です。エンティティ、オートメーション、Glass画面、アラーム、MQTT、全ネイティブドライバーを Go で実装し、SQLite か Postgres で動きます。"
sidebar:
  label: "概要"
---

:::note[IoT が公開されました。最初のリリースは 4.18.10 です]
イメージは amd64、arm64、arm/v7 向けにビルドされた `ghcr.io/hotloop-io/hotloop-iot:{{hotloop}}` で、amd64 で約 31 MB、ボード で約 29 MB です。チャートは `https://hotloop.io/hotloop` の `hotloop-iot` です。どちらもログインなしで取得できます。Quadlet ユニットは [Podman Quadlet](/ja/install/quadlet/) の `iot/` ディレクトリにあります。[インストールしてください](/ja/iot/install/)。このセクションの各ページには、各機能を何に対して実行したかが書かれており、ページがリリースではなく `main` に従っている場合は、それも書かれています。
:::

IoT は、Edge と Gateway が土台にしている基盤です。目の前のボックスが ボード、押し入れの NUC、スマートプラグとセンサーのラック、あるいは作業台の PLC 1 台なら、これを使います。完全な 3 製品の中で最小のイメージですが、HotLoop を役立つものにするすべて、つまりエンティティ、ルール、アラーム、そして何も迂回できない 1 つの書き込みゲートを備えています。

上位の製品がここから何かを取り去ることはありません。[Edge](/ja/edge/overview/) は IoT に機械レイヤーを加えたもの、[Gateway](/ja/gateway/overview/) は Edge にサイトレイヤーを加えたものです。これらのページにあるものはすべて、どちらにも入っています。

## IoT にあるもの

- **エンティティとプラントツリー。** すべてのタグは、決して変わらない ID を持つエンティティになり、1 本の ISA-95 ツリーにぶら下がります。[エンティティ](/ja/iot/entities/)、[プラントツリー](/ja/iot/equipment/)。
- **オートメーション、ルールのブループリント、スクリプト、設定値レシピ。** 保存時にコンパイルされるルール、名前付きシーケンス、書き込みゲートを通る設定値セットです。[オートメーション](/ja/iot/automations/)、[ルールのブループリント](/ja/iot/blueprints/)、[スクリプト](/ja/iot/scripts/)、[設定値レシピ](/ja/iot/recipes/)。
- **ヘルパー、ログブック、太陽。** 現場の人が持つ値、起きたことすべての 1 本のタイムライン、ボックス上で計算する日の出です。[ヘルパー](/ja/iot/helpers/)、[ログブック](/ja/iot/logbook/)、[太陽](/ja/iot/sun/)。
- **Glass、通知、エージェントアクセス。** ロールごとに作る HotLoop Glass 画面、電話を鳴らすアラーム、プラントを読み取り、有効にしたものだけに触れるエージェントです。[HotLoop Glass](/ja/iot/dashboards/)、[通知](/ja/iot/notifications/)、[エージェントアクセス](/ja/iot/mcp/)。
- **すべてのネイティブドライバー(シンボル名による CODESYS ランタイムと UADP 上の OPC UA PubSub を含む)、ディスカバリー付き MQTT、組み込みブローカー。** [ネイティブドライバー](/ja/iot/protocols/)、[ブローカー](/ja/iot/broker/)、[MQTT ディスカバリー](/ja/iot/mqtt-discovery/)、[ネットワークディスカバリー](/ja/iot/network-discovery/)。
- **そのままつながるデバイスと、いま使っているものからの取り込み。** シリアル・テキスト機器、Arduinoボード、ONVIFカメラ、Shellyデバイスが、クラウドを介さずにタグになります。Home AssistantのバックアップとIgnition Perspectiveのプロジェクトは、ルール、スクリプト、Glass画面として移行し、CODESYS PLC自身のアラームはアラーム一覧に入ります。[シリアル・テキスト機器](/ja/iot/serial-protocols/)、[Arduino](/ja/iot/firmata/)、[ONVIFカメラ](/ja/iot/onvif/)、[Shelly](/ja/iot/shelly/)、[ホームパック](/ja/iot/home-pack/)、[Home Assistantの取り込み](/ja/iot/home-assistant-import/)、[Perspectiveインポート](/ja/iot/perspective-import/)、[CODESYSアラーム](/ja/iot/codesys-alarms/)。
- **コマンドを有効にするまで読み取り専用の UniFi、** そして **自分のデータベースや Kafka ブローカーへ書き出す履歴。** UniFi はネットワークを読み取ります。コマンドにあたるいくつかのポイント(位置確認 LED、再起動、PoE の電源サイクル、無線ネットワークのオンとオフ、クライアントのブロック)は、誰かがそのタグを書き込み可能にするまで何もしません。[UniFi](/ja/iot/unifi/)、[ヒストリアンの出力先](/ja/iot/historian-targets/)。
- **天気、エネルギー、持ち運べる画面、さらに 13 言語。** 屋根の観測所は 1 つのエンティティです。メーターは使用エネルギーとして読み取るタグで、料金表とデマンド料金つきで 15 分ごとに蓄積されます。Glass画面はファイルに書き出して別のインストールに取り込め、CODESYS のビジュアライゼーションは画面として取り込めます。Web UI は英語とさらに 13 言語に対応しています。[エネルギー](/ja/iot/energy/)、[天気](/ja/iot/weather/)、[画面ファイル](/ja/iot/screen-file/)、[CODESYS 画面のインポート](/ja/iot/codesys-screen-import/)、[言語](/ja/iot/languages/)。
- **ユーザー、バックアップ、追加しかしないマイグレーション。** [認証](/ja/iot/authentication/)、[バックアップ](/ja/iot/backup/)、[マイグレーション](/ja/iot/migrations/)、[HTTP API](/ja/iot/api/)。

[書き込みゲート](/ja/gateway/write-gate/)は、実際の工場がこれらを使う前に必ず読むべき 1 ページです。すべての製品に適用されます。

## 持っていないもの

OPC UA サーバー、蓄積転送付きの Sparkplug 発行、フリート、マルチサイト、スケジュールレポートはありません。IoT ではこれらは無効になっているのではなくバイナリに入っていないので、環境変数でも、運の悪い日でも、有効にはなりません。それでも API はすべてのルートを持ち、IoT にない機能のルートは `404` を返し、その機能を持つ製品の名前を示します。

## データベース

SQLite または PostgreSQL です。チャートと Quadlet ユニットは既定で PostgreSQL 17 を動かし、履歴を 30 日保持します。`HOTLOOP_DB_TYPE=sqlite` にすると、データベースコンテナなしですべてがファイル 1 つで動きます。チャートでは `database.type` で、IoT のチャートに `timescaledb` を指定するとインストールは失敗します。別のデータベースへ移るにはバックアップと復元が必要です。表は[製品ラインナップ](/ja/products/)に、復元は[バックアップ](/ja/iot/backup/)にあります。

## インストール

Helm または Podman Quadlet で、ほかの製品と同じ 2 通りです。両方のコマンドは [IoT のインストールページ](/ja/iot/install/)にあります。ボックスは `:stable` に従って自分で更新され、更新が起動できなかったときの動作は[そのページ](/ja/install/auto-update/)にあります。

工場で使いますか。[企業での HotLoop の利用](/ja/business/)で、ライセンスと連絡方法を説明しています。

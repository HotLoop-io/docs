---
title: "HotLoop IoT:1 台の自動化基盤"
description: "エンティティ、オートメーション、Glass 画面、アラーム、MQTT ディスカバリー、ネイティブドライバーを 1 台で実行します。HotLoop IoT は SQLite または Postgres で動きます。"
sidebar:
  label: "概要"
---

:::note[IoT が公開されました。最初のリリースは 4.18.10 です]
イメージは `ghcr.io/hotloop-io/hotloop-iot:{{hotloop}}` です。amd64、arm64、arm/v7 向けにビルドされ、サイズは amd64 で約 63 MB、低コストの機器で約 58 MB です。チャートは `https://hotloop.io/hotloop` の `hotloop-iot` です。どちらもログインなしで取得できます。Quadlet ユニットは、[Podman Quadlet](/ja/install/quadlet/)の `iot/` ディレクトリにあります。[インストールする](/ja/iot/install/)。このセクションの各ページは、それぞれの機能を何に対して動かして確認したかを示します。ページがリリースではなく `main` に従っている場合も、そう書いてあります。
:::

読み取った値はすべて残り、アラームはすべて上がり、うっかり動くものは何もない。小さな機器でそれを実現したい。そのための土台が IoT です。Edge と Gateway は IoT の上に作られています。エンティティ、ルール、アラーム、そして誰も迂回できない 1 つの書き込みゲートを備えています。3 つのフル製品のなかで最小のイメージです。低コストの ARM ボード、押入れの NUC、スマートプラグとセンサー、PLC 1 台なら、IoT を選びます。

[Edge](/ja/edge/overview/) は IoT に機械レイヤーを足したもの、[Gateway](/ja/gateway/overview/) は Edge にサイトレイヤーを足したものです。大きな製品が IoT から何かを取り去ることはないので、これらのページにあるものはすべて両方に入っています。

## IoT で手に入るものすべて

- **エンティティとプラントツリー。** すべてのタグは、決して変わらない ID を持つエンティティになり、1 本の ISA-95 ツリーにぶら下がります。[エンティティ](/ja/iot/entities/)、[プラントツリー](/ja/iot/equipment/)。
- **オートメーション、ルールのブループリント、スクリプト、設定値レシピ。** 保存時にコンパイルされるルール、名前付きシーケンス、書き込みゲートを通る設定値セットです。[オートメーション](/ja/iot/automations/)、[ルールのブループリント](/ja/iot/blueprints/)、[スクリプト](/ja/iot/scripts/)、[設定値レシピ](/ja/iot/recipes/)。
- **ヘルパー、ログブック、太陽。** 現場の人が持つ値、起きたことすべての 1 本のタイムライン、ボックス上で計算する日の出です。[ヘルパー](/ja/iot/helpers/)、[ログブック](/ja/iot/logbook/)、[太陽](/ja/iot/sun/)。
- **Glass、通知、エージェントアクセス。**Glass 画面はロールごとに作られ、アラームはスマートフォンを呼び出します。エージェントは工場を読み取り、有効にしたものにだけ触れます。[HotLoop Glass](/ja/iot/dashboards/)、[通知](/ja/iot/notifications/)、[エージェントアクセス](/ja/iot/mcp/)。
- **すべてのネイティブドライバー(シンボル名による CODESYS ランタイムと UADP 上の OPC UA PubSub を含む)、ディスカバリー付き MQTT、組み込みブローカー。** [ネイティブドライバー](/ja/iot/protocols/)、[ブローカー](/ja/iot/broker/)、[MQTT ディスカバリー](/ja/iot/mqtt-discovery/)、[ネットワークディスカバリー](/ja/iot/network-discovery/)。
- **そのままつながるデバイスと、今使っているものからのインポート。**シリアルとテキストのデバイス、Arduino ボード、ONVIF カメラ、Shelly デバイスは、クラウドを経由せずにタグになります。Home Assistant のバックアップと Ignition Perspective のプロジェクトは、ルール、スクリプト、Glass 画面として移行できます。CODESYS PLC 自身のアラームは、アラーム一覧に入ります。[シリアルとテキストのデバイス](/ja/iot/serial-protocols/)、[Arduino](/ja/iot/firmata/)、[ONVIF カメラ](/ja/iot/onvif/)、[Shelly](/ja/iot/shelly/)、[ホームパック](/ja/iot/home-pack/)、[Home Assistant インポート](/ja/iot/home-assistant-import/)、[Perspective インポート](/ja/iot/perspective-import/)、[CODESYS アラーム](/ja/iot/codesys-alarms/)。
- **コマンドを有効にするまで読み取り専用の UniFi**と、**自分のデータベースまたは Kafka ブローカーに書き込まれる履歴。**UniFi はネットワークを読み取ります。コマンドにあたるいくつかのポイント(ロケート LED、再起動、PoE の電源の入れ直し、無線ネットワークのオンとオフ、クライアントのブロック)は、誰かがそのタグを書き込み可能にするまで何もしません。[UniFi](/ja/iot/unifi/)、[ヒストリアンターゲット](/ja/iot/historian-targets/)。
- **天気、エネルギー、持ち運べる画面、そして 13 の追加言語。**屋根の気象ステーションは 1 つのエンティティです。メーターは、使用エネルギーとして読み取るタグで、料金表と需要料金つきで 15 分単位に保存されます。Glass 画面はファイルにエクスポートでき、別のインストールにインポートできます。CODESYS のビジュアライゼーションは画面としてインポートされます。Web UI は、英語と 13 の追加言語で表示されます。[エネルギー](/ja/iot/energy/)、[天気](/ja/iot/weather/)、[画面ファイル](/ja/iot/screen-file/)、[CODESYS 画面のインポート](/ja/iot/codesys-screen-import/)、[言語](/ja/iot/languages/)。
- **ユーザー、バックアップ、追加しかしないマイグレーション。** [認証](/ja/iot/authentication/)、[バックアップ](/ja/iot/backup/)、[マイグレーション](/ja/iot/migrations/)、[HTTP API](/ja/iot/api/)。

[書き込みゲート](/ja/gateway/write-gate/)は、実際の工場がこれらを使う前に必ず読むべき 1 ページです。すべての製品に適用されます。

## IoT は小さいまま:機械とサイトのレイヤーは Edge と Gateway にあります

Edge と Gateway には、OPC UA サーバーと、蓄積転送つきの Sparkplug パブリッシュがあります。フリート、マルチサイト、定期レポートもあります。IoT では、これらのどれもオフになっているのではなく、バイナリの中にありません。環境変数でも、不具合の起きた日でも、オンにすることはできません。API はすべてのルートをそのまま持ち、IoT にないものへのルートは `404` を返し、それを持つ製品の名前を伝えます。

## 機器に合わせて SQLite か PostgreSQL を選ぶ

IoT は SQLite でも PostgreSQL でも動きます。チャートと Quadlet ユニットは、既定で PostgreSQL 17 を実行し、履歴を 30 日間保持します。`HOTLOOP_DB_TYPE=sqlite` にすると、データベースのコンテナなしで、すべてが 1 つのファイルに収まります。チャートでは `database.type` で、IoT のチャートに `timescaledb` を指定するとインストールが失敗します。別のデータベースへの移行は、バックアップと復元です。[製品ラインナップ](/ja/products/)に表があり、[バックアップ](/ja/iot/backup/)に復元の手順があります。

## Helm または Podman Quadlet でインストールする

2 つの方法は、ラインナップのほかの製品と同じです。[IoT のインストールページ](/ja/iot/install/)に、両方のコマンドがあります。機器は `:stable` に従って自動で更新され、更新が開始しなかったときの動作は[そのページ](/ja/install/auto-update/)にあります。

[無料デモを設定する](https://hotloop.io/free-demo/)と、同じ 1 時間のうちに最初のデバイスを読み取れます。

工場で使いますか。[企業での HotLoop の利用](/ja/business/)で、ライセンスと連絡方法を説明しています。

---
title: "Sparkplug B の統合ネームスペース"
description: "MQTT Sparkplug B の上に統合ネームスペースを構築します。Relay が機械から発行し、ブローカーがハブになり、Gateway が primary host を務めます。"
sidebar:
  label: "統合ネームスペース"
---

統合ネームスペースとは、すべての機械が一貫した名前でデータを発行する 1 か所のことで、多くは MQTT ブローカーです。値が必要なものはそこから読み、デバイスまで取りに行くことはありません。HotLoop は、すでに提供されている部品で各役割を用意します。

| 役割 | HotLoop の部品 | できること |
|---|---|---|
| エッジノード | [Relay](/ja/relay/overview/) | 機械をポーリングして Sparkplug B として発行し、停止に備えたディスクキューを持ちます。 |
| ハブ | [内蔵ブローカー](/ja/iot/broker/)、または自前のもの | ネームスペースを運びます。 |
| primary host | [Gateway](/ja/gateway/overview/) | birth と death を追跡し、履歴を保持し、アラームを発生させ、読み取り値をデータベースに書き込みます。 |

## 21 のネイティブドライバーが供給する Unified Namespace ソフトウェア

データを別々の流れに置きっぱなしにするのはやめましょう。HotLoop は、それらをあなたが所有する 1 つのネームスペースに書き込みます。[無料デモを設定する](https://hotloop.io/free-demo/)。

## 仕様どおりに実装した MQTT Sparkplug B の primary host

HotLoop は、仕様が求めていながら多くの連携が省いていることを実行します。対応する will を持つ retained の STATE birth を発行するので、エッジノードはタイムアウトを待たずにホストの停止に気づけます。各ノードのシーケンスを追跡し、番号が飛んだときやホストが再接続したときに、ノードに改めて名乗るよう求めます。各 death を正しい birth に対応させるため、古い death 証明書が現在のセッションを落とすことはありません。

[無料デモを設定して、最初のノードをつなぎましょう。](https://hotloop.io/free-demo/)

## 今日すでに提供されている部品で作る統合ネームスペースソフトウェア

すべての機械のデータが、名前と状態を持って 1 か所に集まります。HotLoop がすべての部品を用意します。Relay が機械から発行し、MQTT ブローカーがハブになり、Gateway が Sparkplug の primary host として履歴とアラームを保持します。内蔵ブローカーを使うことも、Mosquitto、EMQX、その他のブローカーにすべてを向けることもできます。インストールは Helm または Podman Quadlet です。

[統合ネームスペースを、手順を追って構築しましょう。](https://hotloop.io/unified-namespace/)

## ステップ 1: プラントに合ったブローカーを選ぶ

relay が数台のプラントなら、既定で有効な内蔵ブローカー（ポート 1883）で足ります。独立した Sparkplug ホスト、非常に多いファンアウト、サイト間のブリッジ、クラスタリングが必要なら、Mosquitto、EMQX などの専用ブローカーを選びます。Gateway と relay をそちらに向けてください。境界線は[ブローカーのページ](/ja/iot/broker/)に引いてあります。

## ステップ 2: 機械ごとに Relay を置き、ネームスペースに名前を付ける

[relay をインストール](/ja/relay/install/)し、`edgePublish.broker`、プラント用の `edgePublish.group`、機械ごとに固定した `edgePublish.node` を設定します。グループ名とノード名は、すべてのトピックの先頭部分になります。ネームスペースをどう読ませたいかを考えて名前を選んでください。

各 relay は、Gateway 自身と同じドライバー（OPC UA、Modbus、EtherNet/IP、S7comm、MTConnect、HTTP など）でポーリングし、すべての値を Sparkplug B のエッジノードとして転送します。デバイスファイルは、[Modbus から MQTT へ](/ja/guides/modbus-to-mqtt/)と [OPC UA から MQTT へ](/ja/guides/opc-ua-to-mqtt/)にあります。

## ステップ 3: Gateway を primary host にして、ネームスペースを読む

ブローカーを MQTT デバイスとして追加し、`spb:` アドレスでネームスペースを読みます。

```
spb:Plant|press-line-3||Node/Uptime       a node-level metric
spb:Plant|press-line-3|press-01|Zone1_Temp   a device metric
```

retained の `STATE` birth には対応する will が付いているので、エッジノードはタイムアウトを待たずにホストの停止を知れます。各ノードの循環するシーケンス番号を追跡し、欠けたときは rebirth を要求します。詳細は[プロトコルのページ](/ja/iot/protocols/#mqtt-と-sparkplug-b)にあります。

## ネットワークが落ちてもネームスペースを欠けさせない

relay は読み取り値をディスクのキューに溜めます。ブローカーが戻ると、順番どおりに再送し、それぞれに `is_historical` を付けるので、ネームスペースは空いた区間を埋め戻します。キューは既定で最大 64 MiB です。

## 現地に行かず、Gateway から次の機械を追加する

Gateway から送ったデバイスファイルは、再起動なしで relay にそのまま反映されます。デバイスの追加は、現地に行くことではなく、Gateway での変更です。relay の登録とファイルの送信については[フリート管理](/ja/gateway/fleet/)を参照してください。

## 導入を検討する方が最初に尋ねる質問への答え

### MQTT Sparkplug B とは何ですか。

Sparkplug B は、MQTT のトピックとペイロードに構造を与えます。birth はノードが持つものを知らせ、death はノードが消えたことを知らせます。シーケンス番号により、ホストは欠落に気づいて rebirth を要求できます。HotLoop は両側を実装しています。

### HotLoop は Sparkplug B の primary host として動きますか。

はい。HotLoop は、完全な primary host application として動作します。対応する will を持つ retained の STATE birth を発行し、各ノードのシーケンスを追跡します。rebirth の要求も行い、各 death を正しい birth に対応させます。

### HotLoop は統合ネームスペースのソフトウェアですか。

はい。Relay が Sparkplug B のエッジノード、MQTT ブローカーがハブで、履歴とアラームを保持する primary host が Gateway です。

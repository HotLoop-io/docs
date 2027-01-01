---
title: "Modbus TCP から MQTT へ"
description: "PLC、ドライブ、メーター向けの Modbus TCP ゲートウェイ。4 種類のワード順序、40001 番号付け、Modbus から MQTT への 1 ステップ変換に対応。無料、ライセンスキー不要です。"
sidebar:
  label: "Modbus から MQTT へ"
---

メーター、ドライブ、PLC は Modbus を話し、上位のシステムはその値を MQTT で欲しがっています。HotLoop は最短の経路で、ネットワークが落ちても動き続けます。機器の用途に合わせて 3 つの方法から選んでください。

| 方法 | こんなときに使います |
|---|---|
| [Relay](/ja/relay/overview/) | 機械のそばに置いて、ポーリングして転送するだけの、画面のない機器がほしいとき。データベースも画面もありません。 |
| [Gateway、Edge、IoT](/ja/gateway/overview/) | ポーリングに加えて、画面、アラーム、ヒストリアンがほしく、同じプロセス内にブローカーも置きたいとき。 |
| [Flow](/ja/flow/overview/) | レジスターとトピックの間に変換を挟んで、自分で配線したいとき。 |

## 今動いているラインのための Modbus から MQTT へのゲートウェイ

Modbus を 1 ステップで MQTT に載せ替え、タグはあなたが所有するネームスペースに置きます。[無料デモを設定する](https://hotloop.io/free-demo/)。

## Modbus TCP ゲートウェイ: マニュアルに書かれたワード順序をそのまま選ぶ

メーカーによって、float32 でどのレジスターが先に来るかは異なります。HotLoop は、ABCD、CDAB、BADC、DCBA の 4 種類のワード順序すべてに、メーカーのマニュアルに書かれた名前のまま対応します。デバイスの既定値を設定し、タグごとに上書きできます。結果は、最初の読み取りからデバイスが持つとおりの float です。

[ワード順序のデモで、手持ちの 2 つのレジスターを試しましょう。](https://hotloop.io/integrations/modbus/#wo-title)

## Modbus から MQTT へ、1 ステップで

HotLoop は Modbus TCP と RTU のデバイスを読み、通常のトピックまたは Sparkplug B として MQTT ブローカーに発行します。同じ値を OPC UA でも提供します。機械のそばの低価格な機器に、画面のない Relay を載せてください。アップリンクが切れると読み取り値はディスクに溜まり、復旧すると再送されます。データは手元に残り、つなぎのコードは不要になります。

[Modbus から MQTT への変換を、手順を追って進めましょう。](https://hotloop.io/modbus-to-mqtt/)

## プラント全体のための PLC ゲートウェイ

Modbus は 1979 年から、プラントデータを支え続けてきた主力のプロトコルです。HotLoop は、ネイティブドライバー 20 個を備えた PLC ゲートウェイです。同じ機器が、Modbus のほかに OPC UA、EtherNet/IP、S7comm、MTConnect なども読みます。Modbus ドライバーは、ベアメタル上で TCP 経由の実際の Modbus サーバーを相手に検証しました（テスト日は 2026-11-17）。どのドライバーにも、何を相手にテストしたかが書かれています。HotLoop Gateway で履歴とアラームを加えれば、1 つのツールでサイト全体をカバーできます。

[HotLoop Gateway を見る。](https://hotloop.io/gateway/)

## デバイスファイル 1 つで、Relay から Modbus を発行する

relay に、発行先のブローカーと Sparkplug のグループ ID を指定します。relay は 1 つのデバイスファイルを読み、`protocol` と `address` によってそのデバイスが Modbus デバイスになります。

```json
{
  "devices": [
    {
      "id": "meter-01",
      "name": "Line meter",
      "protocol": "modbus",
      "address": "10.0.1.50:502",
      "enabled": true,
      "pollIntervalMs": 1000
    }
  ],
  "tags": [
    {
      "deviceId": "meter-01",
      "name": "Voltage",
      "address": "holding:100:float32:CDAB",
      "dataType": "float",
      "enabled": true
    }
  ]
}
```

[Helm または Podman Quadlet](/ja/relay/install/) で relay をインストールし、ブローカーを指定します。すると、すべての読み取り値が、仕様どおりの birth、シーケンス番号、death を伴う Sparkplug B のエッジノードとして出ていきます。

## マニュアルに書かれたとおりにレジスターアドレスを書く

Modbus のミスは静かに起こります。ワード順序を誤った 2 レジスター分の float は、もっともらしいのに真実ではない数値になります。画面を信用する前に、次の 4 行を読んでください。

```
holding:100:float32:CDAB    a float across registers 100-101, word-swapped
holding:40:bit3             bit 3 of register 40
input:12:int16              a signed input register
coil:5                      a single coil
```

- **ワード順序。** `ABCD`、`CDAB`、`BADC`、`DCBA` の 4 種類すべてに対応しています。`byteOrder` でデバイスの既定値を決め、タグごとに 4 番目のフィールドで上書きします。
- **番号付け。** アドレスは加工されていない、0 始まりの値です。図面が 40001 形式の番号を使っている場合は、`oneBased: true` を設定して、図面の番号をそのまま書きます。
- **ブロック。** 隣り合う、またはほぼ隣り合うレジスターは 1 つのリクエストにまとめられるので、タグ 60 個でも読み取りは数回で済みます。

完全なリファレンスと、ドライバーが何を相手に動作確認されたかは、[プロトコルのページ](/ja/iot/protocols/#modbus-tcprtu)にあります。

## アップリンクが切れても、すべての読み取り値を残す

relay は読み取り値をディスク上のファイルにキューとして溜めます。ブローカーが戻ると、ライブの読み取り値が出ていく前に、古いものからキューを空にします。再送された読み取り値にはすべて `is_historical` が付くので、上位のホストが再送をタグの現在値と取り違えることはありません。キューは既定で最大 64 MiB です。配信は少なくとも 1 回なので、再送の途中でクラッシュしたあとに重複が来ても受け付けられる相手に渡してください。

## 追加のデプロイなしで、Gateway 自身のブローカーから発行する

HotLoop は同じプロセス内で MQTT ブローカーを動かし、既定で有効で、ポート 1883 で待ち受けます。Gateway に Modbus デバイスを追加し、[エッジ発行](/ja/edge/edge-publish/)でそのブローカーに発行します。小規模な導入なら、追加でデプロイするものはありません。多数のサイトや大きなファンアウトの場合は、Mosquitto、EMQX などの専用ブローカーに向けてください。どちらを使うべきかは[内蔵ブローカーのページ](/ja/iot/broker/)に書かれています。

## 値がトピックに届く前に、Flow で整える

Flow には、Modbus の読み取りノードと書き込みノード、そして MQTT 5 ノードがあります。Modbus の読み取りを MQTT 出力につなぎ、間に Function ノードか Change ノードを入れて値を整形します。Flow を動かし始めるには[クイックスタート](/ja/flow/quick-start/)を参照してください。

## 統合ネームスペース、OPC UA、Relay へ進む

- 同じ relay で [Sparkplug B 上の統合ネームスペースを構築](/ja/guides/unified-namespace/)します。
- [OPC UA から MQTT へ](/ja/guides/opc-ua-to-mqtt/): OPC UA を話すデバイス向け。
- [Relay をインストールする](/ja/relay/install/)。

## 導入を検討する方が最初に尋ねる質問への答え

### Modbus TCP ゲートウェイとは何ですか。

Modbus TCP ゲートウェイは、PLC、ドライブ、メーターのレジスターを読み、その値を必要とする相手に渡します。HotLoop は、ネイティブの Modbus ドライバーでそれを行い、値を OPC UA、MQTT、Sparkplug B で提供します。

### Modbus を MQTT に載せるにはどうしますか。

HotLoop は Modbus TCP と RTU のデバイスをポーリングし、通常のトピックまたは Sparkplug B として MQTT ブローカーに発行します。画面のない Relay は、機械のそばの低価格な機器で同じ仕事をし、アップリンクが戻るまで読み取り値をディスクに溜めます。

### HotLoop は Modbus 以外にも対応する PLC ゲートウェイですか。

はい。HotLoop には、ネイティブドライバーが 20 個あります。OPC UA、Modbus TCP と RTU、MQTT と Sparkplug B、EtherNet/IP、S7comm、MTConnect、BACnet/IP、SNMP などを含みます。どのドライバーにも、何を相手にテストしたかが書かれています。

---
title: "OPC UA から MQTT へ"
description: "OPC UA サーバーを MQTT Sparkplug B に変換し、OPC UA として再び提供します。ポーリングせず購読で動くゲートウェイで、無料、ライセンスキー不要です。"
sidebar:
  label: "OPC UA から MQTT へ"
---

機械では OPC UA サーバーが動いていて、プラントのほかの部分はその値を MQTT で受け取りたがっています。HotLoop はサーバーを購読し、すべての値を Sparkplug B として再発行し、OPC UA としても再び提供します。

20 個のネイティブドライバーが、OPC UA、Modbus、Sparkplug B を、あなたが所有する 1 つのネームスペースにまとめます。無料で、ライセンスキーも不要です。自分の OPC UA サーバーで[無料デモを設定する](https://hotloop.io/free-demo/)。

## OPC UA PubSub もプラントのほかのデータと同じ流れに載せる

OPC UA PubSub も、ほかのすべてのドライバーと同じ流れに合流するので、1 つのネームスペースがプラント全体を運びます。[無料デモを設定する](https://hotloop.io/free-demo/)。

## Relay をサーバーに向けて、最初のノードを読む

サーバーとノード ID を 1 つのデバイスファイルに書けば、Relay が読み取ります。

```json
{
  "devices": [
    {
      "id": "press-01",
      "name": "Press 1",
      "protocol": "opcua",
      "address": "opc.tcp://press-01.local:4840",
      "enabled": true,
      "pollIntervalMs": 1000
    }
  ],
  "tags": [
    {
      "deviceId": "press-01",
      "name": "Zone1_Temp",
      "address": "ns=2;s=Zone1.Temp",
      "dataType": "float",
      "enabled": true
    }
  ]
}
```

Helm または Podman Quadlet で [Relay をインストール](/ja/relay/install/)し、ブローカーとグループを指定します。すると、タグが Sparkplug B のエッジノードとして現れます。

## スキャンのたびにポーリングせず、サーバーから変化を送らせる

OPC UA ドライバーは、値が変わったときに送るようサーバーに求めます。サーバーが維持できる速度を決めるので、スキャンのたびに同じ問い合わせを繰り返すことがありません。

サーバーが購読を拒否した場合は、まとめ読みに切り替わり、デバイスは動き続けます。購読が何も届けない場合は、デバイスが再接続するまでドライバーが読み取ります。最初の発行を取りこぼしても、設定値が bad のまま残ることはありません。

## ユーザー名とパスワードで、保護されたサーバーに接続する

このドライバーは、保護されたチャネル上のユーザー名とパスワードで、Ignition 8.3.9 と双方向に動かして確認しました。保護されたサーバーの証明書と信頼ストアは relay のデータボリュームにあり、Pod が移動しても残ります。そのほかに動作を確認した相手は、[プロトコルのページ](/ja/iot/protocols/#opc-ua)に一覧があります。

## 値を OPC UA として SCADA へ返す

HotLoop Edge と Gateway は、それぞれ独自の [OPC UA サーバー](/ja/edge/opc-ua-server/)を動かします。SCADA は、OPC UA を話さなかったデバイスの分も含めて、それらが集めた値を読めます。Gateway をライン全体の唯一の OPC UA エンドポイントとして使えます。

## Modbus、統合ネームスペース、蓄積転送へ進む

- [Modbus から MQTT へ](/ja/guides/modbus-to-mqtt/): Modbus を話すデバイス向け。
- [Sparkplug B 上の統合ネームスペース](/ja/guides/unified-namespace/)。
- [エッジ発行と蓄積転送](/ja/edge/edge-publish/)。

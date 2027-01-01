---
title: "プロファイル: 1つのファイルで画面を設定"
description: "リビジョン、デバイスと変数、アラーム、画面1つを書いたJSONファイル1つをHotLoop for CODESYSに渡せば、設定を作って保ちます。"
sidebar:
  label: "プロファイル"
---

PLCはプロファイルに一度記述すれば、残りはHotLoopが作ります。プロファイルは、導入のネームスペースにあるSecretの中の、キー`profile.json`のJSONファイル1つです。チャートとプロビジョナーイメージの外にあるので、どちらも汎用で公開のままで、誰の変数も名指ししません。アプリを導入する人が提供します。EmberNETでは、Storeが`<release>-profile`として書き込みます。

プロビジョナーはパスのたびにプロファイルを読み直すので、新しいプロファイルは再起動なしで稼働中のインストールに届きます。

## 4つのキーで設定全体を記述する

| キー | 内容 |
|---|---|
| `revision` | 1から始まる整数。画面とアラームは、この値がそれらを作ったリビジョンより大きいときだけ置き換えられます。 |
| `device` | `id`、`name`、`options`(`browseRoot`、`arrayElements`、`browseMaxNodes`などのコネクターのオプション)、そしてHotLoopがPLCから保持する変数名である`points`。 |
| `alarms` | HotLoopのアラーム定義。それぞれに`id`があります。 |
| `dashboard` | `id`を持つHotLoopの画面1つ。[Glass画面](/ja/iot/dashboards/)はカードの一覧です。 |

1つのプロファイルは画面1つを作ります。`device`からデバイス1つを、または次に説明する`devices`から複数を作ります。

## リスナーと複数プロトコル用にデバイスの一覧を加える

プロファイルは、`device`のほかに、またはその代わりに`devices`を持てます。各項目は、HotLoopの`POST /api/devices`の本文(`id`、`name`、`protocol`、`address`、`enabled`、`pollIntervalMs`、`timeoutMs`、およびプロトコル固有のブロックである`config`)に、HotLoopがデバイス用に取り込むディスクリプターである`tags`を加えたものです。ディスクリプターには`name`、`address`、`dataType`があり、任意で`unit`、`description`、`deviceClass`があります。これにより、RawDataの`dataSets`を持つOPC UA PubSub(UADP)リスナー、OPC UAクライアント、1つのプロファイル内の複数デバイスを扱えます。パスのたびに次のことを行います。

- HotLoopにないデバイスは作られ、すでにあるデバイスはそのままにされるので、人が行った編集は、プロファイルの`revision`がそのデバイスを作ったものより大きくなるまで残ります。
- デバイスにないプロファイルのすべてのタグが、読み取り専用で取り込まれます。
- これらのどれもノードのOPC UAサーバーを待たないので、リスナーはリッスンするだけで、ランタイムが停止中や再起動中でも、ほかのものは止まりません(単一の`device`は引き続きランタイムを読みます。ランタイムが停止中のパスは、その旨を示して再試行します)。
- `devices`がなければ、プロファイルはこれまでとまったく同じように動き、両方があれば両方が適用されます。

つまり、[HotLoop Transmitter](/ja/transmitter/overview/)が送り込むようなPubSubリスナーは、読み取るPLCがなくても、自動で設定された状態で戻ってきます。

## そのままコピーできる動作例

[概要](/ja/codesys/overview/)のスクリーンショットの元になっているプロファイルで、HotLoopのデモプログラムを対象としています。`GVL_Demo`はデモプログラムの変数リストで、ラベルは架空のものです。

```json
{
  "revision": 2,
  "device": {
    "id": "line-2",
    "name": "Line 2 PLC",
    "options": {"browseRoot": "Application.GVL_Demo", "arrayElements": 4, "browseMaxNodes": 500},
    "points": ["GVL_Demo.bRun", "GVL_Demo.rTemp", "GVL_Demo.udiCycles", "GVL_Demo.nEcho", "GVL_Demo.rEcho", "GVL_Demo.rReadOnly"]
  },
  "alarms": [
    {"id": "line-2-mixer-hot", "name": "Mixer temperature high", "tagName": "GVL_Demo.rTemp", "condition": "hi", "limit": 20, "deadband": 0.5, "priority": 2, "message": "{device}/{tag} at {value}, limit {limit}"}
  ],
  "dashboard": {
    "id": "line-2-screen", "name": "Line 2", "description": "The Line 2 screen.", "kind": "cards", "roles": [], "homeFor": [], "screens": [],
    "cards": [
      {"id": "t", "type": "value", "title": "Mixer temperature", "w": 3, "h": 2, "config": {"tag": "line-2/GVL_Demo.rTemp", "decimals": 1}},
      {"id": "tr", "type": "trend", "title": "Mixer temperature, last 15 minutes", "w": 6, "h": 3, "config": {"tags": ["line-2/GVL_Demo.rTemp"], "minutes": 15}},
      {"id": "al", "type": "alarms", "title": "Line 2 alarms", "w": 6, "h": 3, "config": {"outstanding": true, "limit": 8}}
    ]
  }
}
```

カードの`tag`は、デバイスid、スラッシュ、ポイントの名前です。カードの種類、アラームの条件、画面のその他のキーは、HotLoopの[Glass画面](/ja/iot/dashboards/)と[HTTP API](/ja/iot/api/)と同じです。

## プロビジョナーがあなたに代わって行うこと

- **デバイスがなければ作成し**、PLCにはあってデバイスにない`points`の変数を追加します。
- **PLCを読み取り専用に保ちます。** 作るすべてのタグは読み取り専用で、プロファイルには書き込み可能と印を付ける手段がありません。
- **アラームと画面がなければ作成し**、`revision`がそれらを作ったものより大きいときだけ置き換えます。したがって、人がHotLoopで画面に加えた変更は、新しいプロファイルが出荷されるまで残ります。
- **見続けます。** 5分ごとに確認し、ランタイムやHotLoopがまだ応答せず完了しなかったパスのあとは、それより早く確認します。

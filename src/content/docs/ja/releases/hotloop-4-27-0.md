---
title: "core 4.27.0 リリースノート"
description: "HotLoop core 4.27.0 の内容、アップグレードで変わる点、稼働中のプラントに触れる前に読んでおくことをまとめています。"
sidebar:
  label: "4.27.0"
---

家には人がいます。4.27.0 では世帯のロール(adult、kid、guest)が加わります。音声アシスタントが、話した人として行う呼び出しが加わります。スマートフォンが持ち主の居場所を知らせるプレゼンスが加わります。Glass のカードは、タグツリーからタグを選びます。InfluxDB ヒストリアンはチャートから設定します。チャートはサイドカーを受け付けます。

## 変更点

- **世帯のロール。** kid は照明、ファン、スイッチを操作し、部屋を読み取れます。guest は照明を操作できます。adult は operator ができることをして、世帯がどこにいるかが分かります。
- **話した人としての呼び出し。** 音声アシスタントは、その人の権限でその人のために動き、その人の名前が監査に残ります。
- **プレゼンス。** `person` と `zone` エンティティが各スマートフォンに追従し、「Kim が帰宅したとき」のようなルールに使えます。
- **Glass カードのタグツリー。** 値、ゲージ、設定値、トレンドのカードは、タグを選んで結び付けます。
- **チャートから設定する InfluxDB と、ツリーのパスを `uns` タグとして。**
- **チャートのサイドカー。** `extraContainers`、`extraVolumes`、`shareProcessNamespace`。

## API の変更

新しいルート: `GET /api/presence`、`PUT /api/presence/zones`、`PUT /api/presence/persons`、`POST /api/presence/report`。新しい権限: `presence.read`、`presence.report`、`presence.write`、`users.actas`、`values.write.<domain>`。[HTTP API](/ja/iot/api/)を参照してください。

## 4.26.5 からのアップグレード

通常の `helm upgrade` で済みます。移行も、新しいシークレットも、既存アカウントの既定値の変更もありません。

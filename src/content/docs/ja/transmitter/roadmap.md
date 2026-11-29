---
title: "Transmitter ロードマップ"
description: "HotLoop Transmitter が今日提供するものを、最初のパブリッシャーブロックからデルタフレームまで、バージョンごとに。"
---

HotLoop Transmitter が今日提供するものを、バージョンごとにまとめました。

## 1.3.0 でリリース

* 時計の高分解能時刻によるミリ秒単位のタイムスタンプ。`bHighResTimestamp` で整数秒に戻せます。
* Variant と RawData で UTF-8 として送られる WSTRING フィールド(`AddWString`)。
* フィールドごとのステータス。Bad の値を Bad として送れます(`SetStatus`)。
* Sizes 配列を使い、1 つの NetworkMessage に複数の DataSetMessage を載せることで、1 つのデータグラムが複数の writer を運べます(`AddDataSet`)。
* ほとんど変化しないデータセットのバイト数を減らす Data Delta Frame と KeepAlive メッセージ。設定 `bDeltaFrames` でオンにします。

## 1.2.0 でリリース

* HotLoop Alarms (`alarms/`) は、CODESYS アラームマネージャの有効、待機、確認済みのアラームを単純な変数に読み込み、HotLoop が書き戻す確認応答を実行するライブラリです。実際の 4.22.0.0 ランタイムで実行し、HotLoop のアラーム一覧がこれを読みました。

## 1.1.0 でリリース

* DataSetMessage と NetworkMessage のタイムスタンプを PLC のリアルタイムクロックから取得。既定でオン、`bTimestamp` でオフにできます。
* ライブラリを CODESYS の `.package` として提供し、CODESYS Installer でインストールします。

## 1.0.0 でリリース

* パブリッシャーブロック `FB_HLTX_Publisher` 1 つ。発行間隔ごとに NetworkMessage 1 つ、DataSetMessage 1 つ、Data Key Frame、UDP 上の UADP を SysSocket 上の Structured Text で実現。
* Variant と RawData のフィールドエンコーディング。
* BOOL、SINT、USINT、INT、UINT、DINT、UDINT、LINT、ULINT、REAL、LREAL、STRING、TIME のフィールドと、STRING を除くすべての配列。両方のエンコーディングに対応。
* ユニキャストとマルチキャストの宛先、publisher id、writer group id、dataset writer id、発行間隔、グループバージョン、構成バージョン。すべてブロックの入力で設定します。
* ノンブロッキング送信、呼び出しごとの上限付きコスト、送信数・拒否数・スキップ数のカウンター、そしてアプリケーションをフォールトさせないエラー状態。

## 次に

- **ARM64 の CODESYS ランタイム。** Transmitter が CODESYS Control for Linux ARM64 ランタイム上のアプリとして動き、IDE から arm64 デバイスにダウンロードされます。
- **より多くの CODESYS ランタイムと CPU。** パブリッシャーが、今日動いている Control for Linux SL 4.22.0.0 ランタイムに加えて、より多くの CODESYS ランタイムとプロセッサーファミリーで動きます。
- **ビッグエンディアン CPU。** Transmitter がビッグエンディアンのプロセッサーから正しい値を発行します。
- **プラントネットワークをまたぐマルチキャスト。** パブリッシャーが、ほかのホストやほかのセグメントの受信側が読むマルチキャストグループに送信します。
- **お客様自身のノード。** Transmitter がお客様の PLC ノードで動き、そのプラントの値を HotLoop に発行します。

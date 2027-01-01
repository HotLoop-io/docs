---
title: "HotLoop Transmitter の概要"
description: "Structured Text で書かれた CODESYS ライブラリ 1 つで、PLC の値を OPC UA PubSub (UADP) としてネットワークへ送ります。他のライブラリも設定ツールも不要です。"
---

HotLoop Transmitter は、PLC の値を Part 14 に沿った OPC UA PubSub としてネットワークに送ります。CODESYS プロジェクトに入れるだけのライブラリです。計装ループでいう伝送器と同じ役割で、プロセス値を伝送路に載せ、誰でも読めるようにします。

`SysSocket` の UDP 上で Structured Text により書かれています。他のライブラリも追加ライセンスも設定ツールも要りません。ライブラリを追加し、ファンクションブロックをサイクルごとに 1 回呼び出すだけです。すると発行間隔ごとに UADP NetworkMessage が、ユニキャストアドレスまたはマルチキャストグループへ送られます。

Structured Text を数行書くだけで、CODESYS PLC が HotLoop を含むすべての OPC UA PubSub サブスクライバーに値を供給できます。すべてのメッセージには PLC のクロックによるタイムスタンプが付き、`bTimestamp` でオフにできます。

## PLC 自身のスキャンの中で、Structured Text として動きます

ライブラリは PLC 自身のスキャンの中、IEC 61131-3 ランタイム上で動き、プロジェクトがそれを参照します。CODESYS ランタイムは Structured Text を実行するので、ライブラリも Structured Text で書かれています。周辺のテストやツール（キャプチャツール、ベリファイア）は Go 製です。

## 2 ステップで最初の値を発行する

1. Tools, Library Repository, Install から `HotLoopTransmitter-1.3.0.library` をインストールするか、CODESYS Installer で `HotLoopTransmitter-1.3.0.package` をインストールします。そのあと、プロジェクトの Library Manager に追加します。ダウンロードと詳細は[インストールのページ](/ja/transmitter/install/)にあります。
2. パブリッシャーを宣言し、発行したい変数を起動時に一度だけ追加して、毎サイクル呼び出します。

```iecst
PROGRAM PLC_PRG
VAR
    pub : HLTX.FB_HLTX_Publisher;
    bInit : BOOL;
END_VAR

IF NOT bInit THEN
    bInit := TRUE;
    pub.sDestination := '239.0.0.22';        // a unicast host or a multicast group
    pub.uiPort := 4840;
    pub.uiPublisherId := 1;
    pub.uiWriterGroupId := 1;
    pub.uiDataSetWriterId := 1;
    pub.tPublishingInterval := T#100MS;
    pub.AddReal(ADR(GVL.rTemperature));
    pub.AddBool(ADR(GVL.bRunning));
    pub.AddArray(ADR(GVL.aValues), HLTX.E_HLTX_Type.REAL_T, 250);
END_IF
pub.bEnable := TRUE;
pub();
```

[API のページ](/ja/transmitter/api/)には、すべての入力、出力、メソッドが載っています。[ワイヤーフォーマットのページ](/ja/transmitter/wire-format/)では、パケットをバイト単位で示し、各バイトを定めた仕様の節も併せて示します。

## スキャン時間はそのまま保たれます

* ブロックしません。ソケットはノンブロッキングで、メッセージは固定バッファの中で組み立てます。
* 呼び出しのコストはメッセージ 1 件の組み立てで、送信するサイクルでだけ発生します。パブリッシャー 2 つ、タイムスタンプありの 20 ms タスクでは、サイクルあたり平均で約 9.6 us 増えます。送信するサイクルでは 10〜100 us 増え、この実行で最も長かったサイクルは 81 us でした。負荷の高いホストでは、1 回の送信がミリ秒単位まで伸びたこともあります。測定値とその限界は[タイミングのページ](/ja/transmitter/timing/)にあります。
* ソケットエラー、誤ったアドレス、大きすぎるフィールドリストがあっても、アプリケーションがフォルトになることはありません。ブロックが `eState` と `eError` を報告し、失敗を数え、プログラムはスキャンを続けます。
* すべてのメッセージは 1 パケット、最大 1472 バイトに収まるので、分割されることはありません。収まらないフィールドリストでは、ブロックが `ConfigError` になり、何も送信しません。

## 実証: CODESYS Control for Linux とベアメタルで動かしました

CODESYS Control for Linux SL 4.22.0.0 とベアメタルで動かしました（2026-11-17）。何を実行し、何を読み戻したかは、[タイミングのページ](/ja/transmitter/timing/)と[実証のページ](/ja/transmitter/proof/)にあります。

工場で使いますか。[ビジネスでの HotLoop の利用](/ja/business/)で、ライセンスと連絡方法を説明しています。

## ライセンス

すべての HotLoop 製品と同じ HotLoop Source License Agreement 1.0 です。HotLoop Source License Agreement 1.0 の下で、無料で使え、ソースが公開されています。各バージョンはリリースの 4 年後に AGPL-3.0 以降へ移ります。第 5 条により、ライブラリを自社の PLC プロジェクトに組み込み、コンパイル済みの成果物を納品または販売できます。ライブラリそのものは対象外です。全文は[ライセンスのページ](https://hotloop.io/license/)にあります。

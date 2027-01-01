---
title: "Transmitter のインストール"
description: "ライブラリを CODESYS のライブラリリポジトリにインストールしてプロジェクトに追加し、表を見てブロックのエラーを解消します。"
---

CODESYS 3.5 SP22 以降と、ターゲットに SysSocket と SysTimeRtc のコンポーネントがあるランタイムが必要です。Linux SL 向けの CODESYS Control ランタイムには両方あります。SysTimeRtc は 1.1.0 で追加され、タイムスタンプに使われます。

## CODESYS Installer で一度にインストールする

1.1.0 から、リリースには `HotLoopTransmitter-1.3.0.package` も含まれており、入手先は次のとおりです: https://hotloop.io/hotloop-transmitter/1.3.0/HotLoopTransmitter-1.3.0.package. IDE の CODESYS Installer でインストールします: Tools, CODESYS Installer。画面を使わず、コマンドラインでも実行できます。`PackageManagerCLI.exe --profile="<your profile>" --install=<file>.package --targetProfiles="<your profile>"` です。Installer は、そのプロファイルのライブラリリポジトリに、会社名 HotLoop でライブラリを置きます。そのあとは下の手順 3 に進みます。パッケージは `.library` ファイルと同じライブラリを Installer が読める ZIP に入れたものなので、どちらの方法でも同じライブラリになります。

## ライブラリファイルから手順どおりにインストールする

1. https://hotloop.io/hotloop-transmitter/1.3.0/HotLoopTransmitter-1.3.0.library から `HotLoopTransmitter-1.3.0.library` をダウンロードし、同じフォルダの `SHA256SUMS` と照合します (`sha256sum -c SHA256SUMS`)。
2. CODESYS IDE で Tools, Library Repository, Install を開き、ファイルを選びます。これでリポジトリに HotLoop という会社名で入ります。
3. プロジェクトでアプリケーションの Library Manager を開き、Add Library で HotLoop Transmitter を選びます。SysSocket、SysTimeRtc とそのインターフェースライブラリは依存関係として一緒に入るので、何もする必要はありません。
4. `HLTX.FB_HLTX_Publisher` を宣言し、フィールドを追加して、毎サイクル呼び出します(例は README にあります)。
5. コントローラにダウンロードします。宛先はコントローラのネットワークから到達できる必要があります。マルチキャストの場合は、ネットワークのスイッチがそのグループを通す必要があります。

`.compiled-library` ファイルは、ソースを含まない同じライブラリです。Library Manager で Structured Text を隠したいときは、こちらをインストールします。同じフォルダーに `HotLoopTransmitter-1.3.0.compiled-library` として入っています。

宛先ポートで待ち受ける UDP リスナーなら、届いたものを確認できます。小さな Go プログラムで十分です。ポートで待ち受けるか、マルチキャストグループに参加するからです。各データグラムを 16 進表記付きの JSON 1 行として出力します。

## PLC 自身のアラームには HotLoop Alarms を追加する

1.2.0 から、同じフォルダーに `HotLoopAlarms-1.0.0.0.library` と `HotLoopAlarms-1.0.0.0.compiled-library` も入っています。PLC 自身のアラームのためのライブラリです。どちらか一方を Transmitter ライブラリと同じ方法でインストールし、アプリケーションの Library Manager に追加します。プロジェクトには Alarm Configuration が必要で、HotLoop 4.23.6 以降がこのブロックを読み取ります。

## 表を見てブロックのエラーを解消する

| `eError` | 意味 | 対処 |
|---|---|---|
| `NoFields` | フィールドが追加されていない | 有効にする前に `Add` メソッドを呼ぶ |
| `BadInterval` | `tPublishingInterval` が 1 ms 未満 | 値を設定する |
| `BadAddress` | `sDestination` がドット区切りの IPv4 アドレスではない | 修正する |
| `SocketCreate`, `SocketOption` | ランタイムがソケット呼び出しを拒否した。コードは `diLastSocketResult` にある | `tRetry` の後、ブロックが自分で再試行する |
| `TooBig` | フィールドが 1472 バイトに収まらない | 発行するフィールドを減らすか、writer id の異なるパブリッシャーを 2 つ使う |
| `BadField` | 保存されていたアドレスが消去された | `Clear()` を呼び、フィールドを追加し直す |

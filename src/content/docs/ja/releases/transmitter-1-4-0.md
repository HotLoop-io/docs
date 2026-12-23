---
title: "Transmitter 1.4.0 リリースノート"
description: "プログラム内のブロック1つで、すべての CODESYS ランタイムのすべてのタスクの実行時間が分かります。現在、平均、最長、ジッターを EmberCORE の画面で確認できます。"
---

## 新機能

- FB_HLTX_TaskInfo はタスク自身の統計を通常の変数に読み込みます。CODESYS のタスクモニターが示す数値です。

- インスタンスを `HLTX_Task<name>` と名付ければ、HotLoop for CODESYS がプロファイルを変えずに保持します。

- EmberCORE は各タスクをそのランタイムのスキャンタイムの下に一覧します。現在、平均、最長のサイクルとジッターです。

- 1.3.0 のプロジェクトはこれまで通り動きます。ブロックは宣言したときだけ存在します。

トレースセッションなしで、すべての CODESYS ランタイムの各タスクの実行時間が見えるようになりました。1つのブロックがランタイム自身のタスク統計を通常の変数に入れ、HotLoop と EmberCORE が読みます。1.3.0 のプロジェクトはこれまでと同じバイトを送ります。

新しい`.library`をインストールするか、CODESYS Installerで`.package`を開いてください。プロジェクトのLibrary Managerでライブラリのバージョンを1.4.0.0に変えてコンパイルします。HotLoop Alarms 1.0.0.0は変更なしで付属します。

Transmitterの`.library`、`.compiled-library`、`.package`をダウンロードしてください。HotLoop Alarmsの`.library`または`.compiled-library`を追加します。どちらも次の場所にあります: [hotloop.io/hotloop-transmitter/1.4.0/](https://hotloop.io/hotloop-transmitter/1.4.0/HotLoopTransmitter-1.4.0.library). 同じフォルダーの`SHA256SUMS`でファイルを確認してください。 残りは[インストールページ](https://hotloop.io/docs/transmitter/install/)にあります。

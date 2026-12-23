---
title: "CODESYS 0.3.15 リリースノート"
description: "CODESYS ランタイムのスキャンタイムが、プロファイルを変えずに EmberCORE に届きます。"
sidebar:
  label: "0.3.15"
---

## 変更点

- プロビジョナー 0.5.0 は、PLC が持つすべての HLTX_Task 変数をプロファイル自身の変数と並べて保持します。

- EmberCORE はタスクをそのランタイムのスキャンタイムとして一覧します。現在、平均、最長のサイクルとジッターです。

- チャートは引き続き HotLoop 4.28.0 を包みます。

CODESYS ランタイムの各タスクの実行時間を確認できます。HotLoop Transmitter の FB_HLTX_TaskInfo ブロックを呼ぶプログラムは、プロファイルを編集せずにスキャンタイムを表示します。

手で足すものはありません。プロビジョナーが PLC のエクスポートする HLTX_Task 変数を見つけてデバイスに保持し、EmberCORE が表示します。HotLoop 4.28.0 の隣で実際の CODESYS ランタイムに対して動かしました。

hotloop.io/hotloop-codesys/ または EmberCORE App Store からインストールしてください。

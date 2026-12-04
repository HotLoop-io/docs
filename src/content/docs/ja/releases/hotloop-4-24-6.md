---
title: "core 4.24.6 リリースノート"
description: "HotLoop core 4.24.6 の内容、アップグレードで変わる点、稼働中のプラントに触れる前に読んでおくことをまとめています。"
sidebar:
  label: "4.24.6"
---

機能ごとに名前は1つで、メニュー、画面、ヘルプ文、hotloop.ioのどこでも同じ名前です。

## 変更点

- **メニューでは機能ごとに名前が1つ。** Alarm management、Automation rules、Rule blueprints、Procedures、Setpoint recipes、Energy monitoring、Equipment entities、Plant tree、Multi-site roll-up、Agent access、The Board。Devices画面のDiscoveredビューはDevice discoveryです。
- **機能の中の部品も同じ名前を使います。** スクリプトは、選ぶ、実行する、作るのどの場面でもprocedureです。ヘルパーはoperator valueです。設備ツリーは、画面が触れるどこでもplant treeです。Alarm shelvingとAlarm pagingはヘルプ文でこの2つの部分に名前を付け、すべての書き込みは、書き込みゲートがあらゆる確認で答える名前であるSafe writesを通ります。
- **オペレーターログの1行。** デバイス設定で最初のGlass画面が保存できなかったときに残るメモはGlass画面と表示され、古い言葉が残っていた最後の場所でした。
- **OPC UA Servicesは4840のままです。** EdgeとGatewayのチャートは、リリースのServiceと`opcuaServer.service.port`(デフォルト4840)の`<release>-opcua`を通してOPC UAサーバーを公開し、ターゲットポートはコンテナの名前付きポートに置きます。4840を使うCODESYSランタイムの隣で、ノードのネットワーク上のサーバーを4850に移しても、ダッシュボードのTask Managerが空になることはなくなりました。チャート値のブローカーに関するコメントも、ブローカーがユーザーなしで起動すると書くようになりました。
- **14言語すべて。** 各名前のまわりの言葉は、HotLoop共通の用語集から、スペイン語、フランス語、イタリア語、ドイツ語、ノルウェー語、ブルガリア語、ギリシャ語、韓国語、日本語、ベトナム語、ヒンディー語、中国語、アラビア語にわかりやすく訳しています。GlassがGlassのままであるように、Safe writesもすべての言語でSafe writesのままです。

## マイグレーション

ありません。

## API の変更

なし。ルート、権限、設定、データベーステーブル、MCPツール名、画面ファイル、設定キーはどれも変わっていません。`/api/scripts`、`scripts.run`、`/api/equipment`、`call_script`、`script:<id>`、`HOTLOOP_NOTIFY_ENABLED`などはそのままなので、すべてのスクリプト、ブックマーク、エージェント、保存済みファイルがそのまま動きます。

## 4.24.5からのアップグレード

通常の `helm upgrade` です。マイグレーションも新しい secret もありません。

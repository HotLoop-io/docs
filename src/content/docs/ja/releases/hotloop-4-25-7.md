---
title: "core 4.25.7 リリースノート"
description: "HotLoop core 4.25.7 の内容、アップグレードで変わる点、稼働中のプラントに触れる前に読んでおくことをまとめています。"
sidebar:
  label: "4.25.7"
---

[4.25.6](/ja/releases/hotloop-4-25-6/)のマルチアーキテクチャビルドです。製品コードは4.25.6と同じです。パネルPCは、画面が90あるプラントでもGlass画面を数秒で開き、画面は下部のバーも欠けずにディスプレイに収まり、再起動は迷子のMQTTクライアントを待たなくなりました。

4.25.7は全構成をビルドします。Gatewayはamd64とarm64向け、Edge、IoT、Edge Relayはamd64、arm64、arm/v7向けです。変更点のすべては[4.25.6のノート](/ja/releases/hotloop-4-25-6/)をお読みください。

- 4つのチャート(`hotloop`、`hotloop-iot`、`hotloop-edge`、`hotloop-edge-relay`)はすべて4.25.7で、以前のバージョンもすべてインデックスに残っています。

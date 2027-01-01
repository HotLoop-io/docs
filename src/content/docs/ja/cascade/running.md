---
title: "Podmanまたはk3sでCascadeを動かす"
description: "Podman Quadletまたはk3sのHelmでCascadeを実行します。SQLiteでもPostgresでも動き、ユニットとチャートのプローブが使うヘルスチェックを備えています。"
---

現場に合うインストールを選びましょう。1台なら Podman Quadlet、k3sなら Helm チャートです。Podmanホストでは、`deploy/quadlet` にsystemdユニットがあります。ファイル1つとボリューム1つで、SQLite上のCascadeになります。`deploy/quadlet/postgres` には、サーバー、ワーカー、PostgreSQLが専用ネットワークにまとまっています。どちらも起動時に立ち上がり、失敗すると再起動し、読み取り専用のnonrootで、すべてのcapabilityを外して動きます。READMEに手順があります。

バージョンを手動で取得するには次のようにします。

```sh
podman pull ghcr.io/hotloop-io/hotloop-cascade:1.9.7
```

ユニットは`:stable`に従い、Podmanの自動更新タイマーがそれを更新します。

k3sでは、`charts/hotloop-cascade`がHelmチャートです。

```sh
helm install cascade oci://ghcr.io/hotloop-io/charts/hotloop-cascade --version 1.9.7
```

チャートは、EmberNETダッシュボードが読むラベルをServiceとエディタのPodに付けます。そのため、ストアから展開したCascadeは、Running AppsにLAUNCHボタン付きで表示されます。表示内容を変えるには、`gui.appName`、`gui.port`、`gui.displayName` を設定します。

これはSQLiteとボリュームを備えたPod1つです。PostgreSQLとあわせて `--set split=true` を付けると、API、Webhook、ワーカーのPodに分かれ、それぞれ別にスケールできます。チャートが動かすデータベースには `--set postgresql.enabled=true`、お手持ちのデータベースには `externalDatabase.existingSecret` を使います。保存した認証情報を封じるキーは、最初のインストールで作られます。キーが失われると、残したデータベースの認証情報がすべて使えなくなるため、キーはリリースより長く残ります。必ずバックアップしてください。

`hotloop-cascade healthcheck`は、実行中のサーバー自身のヘルスエンドポイントに問い合わせ、0または1で終了します。Quadletのユニットもチャートのプローブも、その背後にあるエンドポイントを使います。

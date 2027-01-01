---
title: "HotLoop CODESYS導入"
description: "EmberCOREのApp StoreまたはHelmでHotLoop for CODESYSを導入し、ノードに必要なもの、自動で行うこと、確認方法をご覧ください。"
sidebar:
  label: "インストール"
---

1回の導入で、CODESYSランタイムのそばに画面を置けます。HotLoop for CODESYSは、ランタイムと同じノードにHotLoop Edgeとプロビジョナーを導入するHelmチャート`hotloop-codesys`です。チャートは`{{codesysChartRepo}}`で公開されており最新は{{codesys}}で、プロビジョナーイメージはログインなしで取得できます。EmberNETではApp Storeのアプリで、それ以外ではk3s上のHelmです。

## 導入前にノードで4つのことを確認する

- **同じノード上で、ポート4840でOPC UAサーバーを公開するCODESYSランタイム。** プロビジョナーはノード自身のアドレスをKubernetesから取得し、`<node address>:4840`を読みます。ランタイム自身のチャートが、そのポートをホストに公開します。
- **PLCプログラムのSymbol Configuration**で*Support OPC UA features*をオンにして、見たい変数を並べるか、宣言でそれらに`{attribute 'symbol' := 'read'}`を付けてください。Symbol ConfigurationのないPLCは、追加するよう促すメッセージをセットアップに返します。これがPLCプロジェクトへの唯一の変更です。
- **HotLoop {{codesysNeeds}}**。チャートがこれを包んでいます。CODESYSコネクターはHotLoop 4.19.4で加わりました。チャートは`~{{codesysNeeds}}`系列の`hotloop-edge`チャートに依存します。
- **プロファイル。** キーが1つのSecretが1つです。[プロファイルのページ](/ja/codesys/profile/)に形式があります。

## EmberCORE App Storeから

このチャートはスタッフ向けの印が付いているので、StoreはEmberNETのスタッフに一覧表示し、スタッフがお客様のテナントに導入します。テナントの担当者に頼めば、代わりに行います。Storeは、プロファイルをテナントのネームスペースに`<release>-profile`として書き込みます。選んだノードとテナントのラベル、サインイン用のダッシュボードの公開鍵もチャートに渡します。その後にやることは残りません。

## k3s上のHelmで導入する

```bash
kubectl -n <namespace> create secret generic <release>-profile --from-file=profile.json
helm repo add hotloop-codesys {{codesysChartRepo}}
helm repo update
helm install <release> hotloop-codesys/hotloop-codesys --version {{codesys}} -n <namespace>
```

Secretの名前を`<release>-profile`にするか、チャートが探す名前を`profile.existingSecret`(Secret)と`profile.key`(キー、既定は`profile.json`)で変更します。インストールをランタイムのノードに固定するには、`nodeSelector`を設定します。プロファイルなしでHotLoopだけを入れて手動でセットアップする場合は、`--set provisioner.enabled=false`でインストールします。

## ランタイムをノードのネットワークで動かす

`network.hostNetwork=true`でチャートから導入したランタイムは、WebVisu用にホストのポート8080を占有するため、HotLoopのページは同じ8080で待ち受けられません。このチャートは、HotLoopのページをポッド内で8090で待ち受けさせます。Serviceは8080のままなので、App Storeのタイルとプロビジョナーは以前と同じように到達します。両方でホストネットワークをオンにして導入してください。

```bash
helm install <release> hotloop-codesys/hotloop-codesys --version {{codesys}} -n <namespace> \
  --set hotloop-edge.hostNetwork=true --set hotloop-edge.service.targetPort=8090
```

HotLoopのOPC UA PubSubリスナーはUDPポートを排他的にバインドするため、1つのポートで2つのリスナーが同時に接続することはできません。プロビジョナーはそれを求めるプロファイルを拒否し、理由を示します。

## 導入が自分で整うのを見守る

1. HotLoop Edgeがそのノードで、ノードのlocal-pathストレージ上のSQLiteで起動します。データベースのPodはなく、レプリカは1つで、更新戦略は`Recreate`です。
2. プロビジョナーが同じノードで起動します。マウントされたプロファイルをパスのたびに読むので、新しいプロファイルは稼働中のインストールにも届きます。HotLoopとノード自身のCODESYSランタイムを待ってから、プロファイルのデバイス、変数、アラーム、画面を設定します。
3. 5分ごとに再確認し、PLCのプログラムが変わるのに合わせてデバイスを正しく保ちます。プロファイルが列挙していて、PLCが新たに持った変数は追加され、PLCがもう持たない変数は、サーバーが示す理由とともに不良として読まれます。
4. 両方のPodは`tolerationSeconds`なしで`node.kubernetes.io/unreachable`と`not-ready`を許容するので、コントロールプレーンを失ったノードもPodを保持します。チャートがこれを自前で持ち、クラスターの設定には依存しません。

OPC UAサーバー、組み込みブローカー、蓄積転送付きのエッジ配信、バックアップは、すべて最初の起動からオンです。HotLoop Edgeのすべての機能がランタイムのそばにあり、`hotloop-edge`の値でどれでも変更できます。

## PLCを読み取っていることを確認する

```bash
kubectl -n <namespace> logs deploy/<release>-provision
```

正常に起動すると、デバイスが変数とともにセットアップされ、書き込み可能なものはなく、アラームと画面が作られたと表示されます。HotLoopのサービスを開き、`admin`でサインインして、デバイスとGlassを確認します。adminのパスワードは、ほかのHotLoopチャートと同じく、リリースのSecretにあります。

## ダッシュボードから人をサインインさせる

HotLoop 4.19から、EdgeチャートはEmberCOREダッシュボードの署名付きアサーションで人をサインインさせます(`embernetSignin`の値、4つの`HOTLOOP_AUTH_ASSERTION_*`変数、Serviceアノテーション`embernet.ai/signin: assertion`)。このチャートはそのすべてを`hotloop-edge`サブチャートから継承し、Storeが公開鍵を渡します。プロビジョナーは、ローカルログインが引き続き許可しているチャートの管理者アカウントを使います。テストクラスターでは、正しいアサーションが人をオペレーターまたは管理者としてサインインさせました。誤ったアプリ、誤ったテナント、期限切れ、誤った発行者、改ざんされたものは、それぞれ拒否されました。

## ベアメタルで動かし、ライブインデックスから生成する

実機で実行されており(2026-11-17)、チャートはHelmでライブのインデックスからレンダリングされます。[現在の状況](/ja/codesys/where-it-stands/)。


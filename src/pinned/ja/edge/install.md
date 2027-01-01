---
title: "HotLoop Edge {{hotloop}}の導入"
description: "Helmでk3sに、またはPodman Quadletで産業用PCにHotLoop Edgeを導入できます。OPC UAサーバーとSparkplug配信は初回起動から有効です。"
sidebar:
  label: "インストール"
---

同じ時間のうちにEdgeに機械を読み取らせることができ、2つの導入方法は起動したシェルが終了したあとも動き続けます。HotLoop Edgeは4.18.10で初めて出荷されました。イメージはamd64、arm64、arm/v7向けにビルドされた`ghcr.io/hotloop-io/hotloop-edge:{{hotloop}}`で、チャートは製品群のほかと同じHelmリポジトリにある`hotloop-edge`です。どちらもログインなしで取得できます。単純な`podman run`は手早く試す方法で、動き続ける導入は下の2つの方法です。

クラスターにはHelm、クラスターのない産業用PCや低価格の機器にはPodman Quadletを使います。データベースは一度だけ選びます。TimescaleDB(既定)、通常のPostgreSQL、またはデータベースコンテナを一切使わないSQLiteファイルです。

## Helmでクラスターに導入する

```bash
helm repo add hotloop https://hotloop.io/hotloop
helm repo update
helm install hotloop hotloop/hotloop-edge --version {{hotloop}} \
  --namespace hotloop --create-namespace
```

製品が何であっても、リリース名は`hotloop`にしてください。データベースのボリューム、Secret、Serviceはリリース名にちなんで名付けられるため、名前を保つことで、あとでサイトを上位製品へ移行できます。

これで Edge と、その隣の PostgreSQL 17 上の TimescaleDB 2.30.1 が 20 Gi のボリュームにデプロイされ、履歴は 90 日間保持されます。チャートはデータベースのパスワード、MCP トークン、管理者パスワードをリリースの Secret に生成し、アップグレードのたびに再利用します。HotLoop が保持するすべてのデバイスのパスワードを暗号化する鍵、`<release>-secret-key` も生成します。この鍵はデータの一部です。理由とバックアップ方法は [Gateway のインストールページ](/ja/gateway/install/#必要になる前にキーをバックアップする)にあります。同じ鍵です。

通常の PostgreSQL や SQLite ファイルを使うには、インストール時に `database.type` を `postgresql` または `sqlite` にします。SQLite ファイルは 1 つのローカルディスクに書き込む 1 つのライターなので、レプリカは 1 つで、NFS は使えません。後でデータベースを切り替えるにはバックアップと復元が必要です。新しいデータベースは空で始まるためです。復元は[バックアップ](/ja/iot/backup/)にあります。

### サインインして最初の画面を開く

ユーザーは `admin` です。インストールのメモには、パスワードを読み出すコマンドが表示されます。

```bash
kubectl -n hotloop get secret hotloop \
  -o jsonpath='{.data.admin-password}' | base64 -d
kubectl -n hotloop port-forward svc/hotloop 8080:8080
```

`http://localhost:8080`を開きます。すべてのタグは、誰かがアームするまで読み取り専用で始まり、この機器が機械を動かしてよいと判断するまで`safety.allowWrites`は`false`のままです。すべてのチェックは[書き込みゲート](/ja/gateway/write-gate/)に順番に載っています。

### OPC UAサーバーとSparkplug配信をプラントに向ける

どちらも初回の導入から有効です。それぞれ必要なものがそろうまで待機するので、導入も起動も止まりません。どちらかを`false`にすると、リスナー、Service、ボリューム、Ingressは作られません。

**OPC UAサーバー**はオン（`opcuaServer.enabled`）で、ポート4840、認証オン、管理者が設定で確認できる自動生成の`opcua-reader`ログイン付きです。証明書が一致するように、`opcuaServer.endpointHost`にはクライアントが機器に接続する名前を設定してください。[OPC UAサーバー](/ja/edge/opc-ua-server/)にセキュリティモデルがあり、クライアントは Safe writes で武装したタグを書き込めます。

**ボックスの状態とホストのマウント。** チャートの OPC UA サーバーは、EmberNET ダッシュボード向けにこのボックス自身の状態(CPU、メモリ、ディスク、エージェントがファイルを書き込む場合はリアルタイムジッター)も提供し、ダッシュボード用にタグと値だけを読めるログインを作ります。これは既定で有効です。チャートはホストのルートを `/host` に、`/proc` を `/host/proc` に、どちらも読み取り専用でマウントし、権限は追加しません。制限付き Pod Security プロファイルを適用するクラスターは hostPath を拒否するため、そこでは、デバイスもマウントも不要なら `opcuaServer.dashboard.boxHealth.enabled: false` を、デバイスは残しつつディスクと CPU の値を不良として表示し何をマウントすべきか示すなら `opcuaServer.dashboard.boxHealth.hostMount: false` を設定します。残りは [OPC UA サーバー](/ja/edge/opc-ua-server/#embernet-ダッシュボード向けのボックスの状態)にあります。

**Sparkplugパブリッシュ**はオン（`edgePublish.enabled`）で、送り先が指定されるのを待ちます。`edgePublish.broker`と`edgePublish.group`を設定するか、管理者に設定の「アラームと測定値の送り先」へ入力してもらいます（そこに保存された内容は値より優先され、エッジパブリッシャーは次の再起動で反映します）。`edgePublish.node`も設定してください。設定しない場合、ノードIDはリリース名になります。転送キューは1 Giのボリューム上にあり、`edgePublish.queueMaxBytes`のデフォルトは64 MiB（約248,000件の測定値。1秒あたり2,000件なら約2分、1件約240バイト）で、それを超えると古い測定値から破棄されて数えられます。`0`は無制限で、障害が十分長いとボリュームが満杯になります。エッジパブリッシュには`replicaCount`が1である必要があり、そうでないとチャートはレンダリングを拒否します。[エッジパブリッシュとストアアンドフォワード](/ja/edge/edge-publish/)に、アップリンクが切れたときの動作があります。

### 本番のプラントがEdgeに頼る前にこれらの値を設定する

| 値 | 既定 | 変更する理由 |
|---|---|---|
| `plant.name`, `plant.siteId` | `HotLoop`、空 | 画面、ページ、ほかのサイトで工場がどう呼ばれるかです。 |
| `global.timezone` | `America/New_York` | スケジュールと交代時刻がこれに従います。実在するタイムゾーン名でなければなりません。 |
| `publicUrl` | 空 | 工場の Wi-Fi 上のスマートフォンが HotLoop に接続するアドレスです。ないと通知に戻るリンクがありません。 |
| `safety.allowWrites` | `false` | マスタースイッチです。オフなら、どこからも機械には何も書き込まれません。 |
| `historian.retentionDays` | `90` | 履歴を保持する日数です。 |
| `database.postgresql.persistence.size` | `20Gi` | 履歴はここに保存されます。タグ数と上の保持期間に合わせてサイズを決めてください。 |
| `opcuaClient.persistence.enabled` | `false` | セキュアな OPC UA デバイスを追加する前に有効にし、再起動後もクライアントの証明書が残るようにします。 |
| `secretKey.existingSecret` | 空 | デバイスパスワードの鍵を保持する、自分で管理する Secret です。`helm template` でチャートをレンダリングする場合に設定します。 |

## Podman QuadletでPCに導入する

Quadletはコンテナを本物のsystemdサービスにします。誰もログインしていなくても起動時に立ち上がり、停止すれば再起動し、ログはジャーナルに残ります。**Podman 5.0以降**が必要です。Debian BookwormにはQuadletのないPodman 4.3が付属するため、低価格の機器はTrixie以降にしてください。データベースのボリュームはSDカードではなくUSB SSDに置いてください。

ユニットは HotLoop リポジトリの `deploy/quadlet/` 以下の `edge/` ディレクトリにあり、IoT や Gateway のユニットと同じ名前です。各ファイルの説明は [Podman Quadlet](/ja/install/quadlet/) にあります。

```bash
sudo cp hotloop.network hotloop.container hotloop-db.container \
  hotloop-db.volume hotloop-data.volume /etc/containers/systemd/

openssl rand -hex 24 | sudo podman secret create hotloop-db-password -
sudo podman run --rm ghcr.io/hotloop-io/hotloop-edge:stable gen-secret-key \
  | sudo podman secret create hotloop-secret-key -
printf '%s' 'a long admin password' \
  | sudo podman run --rm -i ghcr.io/hotloop-io/hotloop-edge:stable hash-password \
  | sudo podman secret create hotloop-admin-password-hash -

sudo systemctl daemon-reload
sudo systemctl start hotloop.service
sudo systemctl status hotloop.service hotloop-db.service
curl -s localhost:8080/api/status
```

次に`http://<this box>:8080`を開き、`admin`でログインします。キーのコピーはこの機器の外に保管してください。キーがあれば、デバイスのパスワードを入力し直す必要はありません。

ユニットはポート8080を公開します。OPC UAサーバー(4840)と組み込みMQTTブローカー(1883)はコンテナ内で有効で、`hotloop.container`の`PublishPort=`行を加えると、機器の外からどちらにも届きます。Quadletユニットは、チャートと同じく既定で90日分の履歴を保持します。

通常のPostgreSQLにするには、TimescaleDBユニットを使い、`hotloop.container`に`Environment=HOTLOOP_HISTORIAN_TIMESCALE=false`を追加します。SQLiteファイルにするには、`edge/sqlite/`のファイルだけを使い、上のディレクトリのものは使わないでください。ユニット名が同じだからです。`hotloop.container`、`hotloop-data.volume`、そして2つのシークレット`hotloop-secret-key`と`hotloop-admin-password-hash`です。

ユニットは `:stable` に追従し、タイマーを有効にすると Podman が更新します。

```bash
sudo systemctl enable --now podman-auto-update.timer
```

新しいイメージは立ち上がる際にデータベースを移行し、起動できなければPodmanが前のイメージに戻します。データベースコンテナは`:stable`に追従しないので、データベースのアップグレード時期は自分で決められます。[安全なアップデート](/ja/install/auto-update/)では、アップデートの動作、ロールバックで元に戻せないもの、指示するまでアップデートを保留する方法を説明しています。アップデートを有効にする前にバックアップを取ってください。

## 履歴を失わずに上位製品へ移る

IoTからEdge、Gatewayへ移っても、すべてのデバイス、タグ、エンティティ、オートメーション、アラーム、ユーザー、そして全時間の履歴が残ります。Quadletでは、上位製品の`hotloop.container`と`hotloop-db.container`を手元のものに上書きコピーするだけで、Helmの手順は[製品ラインナップ](/ja/products/)にあります。この移行は、Quadletでは1つのデータベースボリュームでIoT、Edge、Gatewayの順に、実際のクラスターでは`helm upgrade`として実行済みです。先にバックアップを取り、移行後は機器をその製品のまま使ってください。

## systemdと実機で動作を確認済み

EdgeのQuadletユニットは、systemdのrootlessで実行しており、移行し、起動できず、ロールバックされるアップデートも含みます。実際の低価格機器でのsystemd rootと32ビットarmイメージも、ベアメタルの実機で実行しました(2026-11-17)。

## HotLoop Source LicenseでEdgeを無料で使う

HotLoop Edge は HotLoop Source License Agreement 1.0 の下にあります。HotLoop Source License Agreement 1.0 の下で、無料で使え、ソースが公開されています。各バージョンはリリースの 4 年後に AGPL-3.0 以降へ移ります。家庭や実験室での利用は無料で、学校、非営利団体、官公庁が自らの業務に使う場合も無料です。[ライセンスページ](/ja/license/)と[企業での HotLoop の利用](/ja/business/)をご覧ください。

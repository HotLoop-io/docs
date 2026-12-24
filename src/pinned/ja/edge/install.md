---
title: "HotLoop Edge {{hotloop}} 導入"
description: "HotLoop Edge を Helm で k3s に、または Podman Quadlet で産業用 PC にインストールします。OPC UA サーバーと Sparkplug 発行は最初の起動からオンです。"
sidebar:
  label: "インストール"
---

HotLoop Edge は 4.18.10 で初めて公開されました。イメージは amd64、arm64、arm/v7 向けにビルドされた `ghcr.io/hotloop-io/hotloop-edge:{{hotloop}}` で、チャートはほかの製品と同じ Helm リポジトリにある `hotloop-edge` です。どちらもログインなしで取得できます。Docker や Compose の経路は用意していません。セッションとともに終了するシェルから実行しただけの `podman run` は、インストールとは言えません。

クラスターには Helm を使います。クラスターのない産業用 PC や低価格の ARM ボードには Podman Quadlet を使います。データベースは一度だけ選びます。TimescaleDB(既定)、通常の PostgreSQL、またはデータベースコンテナを一切使わない SQLite ファイルです。

## Helm

```bash
helm repo add hotloop https://hotloop.io/hotloop
helm repo update
helm install hotloop hotloop/hotloop-edge --version {{hotloop}} \
  --namespace hotloop --create-namespace
```

どの製品でもリリース名は `hotloop` にします。データベースのボリューム、Secret、Service はリリース名から名前が付き、リリース名を保つことで、後からサイトを上位の製品へ移せます。

これで Edge と、その隣の PostgreSQL 17 上の TimescaleDB 2.30.1 が 20 Gi のボリュームにデプロイされ、履歴は 90 日間保持されます。チャートはデータベースのパスワード、MCP トークン、管理者パスワードをリリースの Secret に生成し、アップグレードのたびに再利用します。HotLoop が保持するすべてのデバイスのパスワードを暗号化する鍵、`<release>-secret-key` も生成します。この鍵はデータの一部です。理由とバックアップ方法は [Gateway のインストールページ](/ja/gateway/install/#必要になる前にキーをバックアップする)にあります。同じ鍵です。

通常の PostgreSQL や SQLite ファイルを使うには、インストール時に `database.type` を `postgresql` または `sqlite` にします。SQLite ファイルは 1 つのローカルディスクに書き込む 1 つのライターなので、レプリカは 1 つで、NFS は使えません。後でデータベースを切り替えるにはバックアップと復元が必要です。新しいデータベースは空で始まるためです。復元は[バックアップ](/ja/iot/backup/)にあります。

### サインイン

ユーザーは `admin` です。インストールのメモには、パスワードを読み出すコマンドが表示されます。

```bash
kubectl -n hotloop get secret hotloop \
  -o jsonpath='{.data.admin-password}' | base64 -d
kubectl -n hotloop port-forward svc/hotloop 8080:8080
```

`http://localhost:8080` を開きます。書き込みは無効の状態で出荷されます。誰かが有効にするまですべてのタグは読み取り専用で、このボックスに機械を動かさせると決めるまで `safety.allowWrites` は `false` のままです。[書き込みゲート](/ja/gateway/write-gate/)にすべてのチェックが順番に載っています。

### Edgeが加えるものと、その向け先

どちらもインストール直後からオンで、それぞれ必要なものが揃うまで待機するため、インストールや起動を妨げません。どちらかを`false`にすると、リスナー、Service、ボリューム、Ingressは作られません。

**OPC UAサーバー**はオン（`opcuaServer.enabled`）で、ポート4840、認証オン、管理者が設定で確認できる自動生成の`opcua-reader`ログイン付きです。証明書が一致するように、`opcuaServer.endpointHost`にはクライアントが機器に接続する名前を設定してください。[OPC UAサーバー](/ja/edge/opc-ua-server/)にセキュリティモデルがあり、クライアントは Safe writes で武装したタグを書き込めます。

**ボックスの状態とホストのマウント。** チャートの OPC UA サーバーは、EmberNet ダッシュボード向けにこのボックス自身の状態(CPU、メモリ、ディスク、エージェントがファイルを書き込む場合はリアルタイムジッター)も提供し、ダッシュボード用にタグと値だけを読めるログインを作ります。これは既定で有効です。チャートはホストのルートを `/host` に、`/proc` を `/host/proc` に、どちらも読み取り専用でマウントし、権限は追加しません。制限付き Pod Security プロファイルを適用するクラスターは hostPath を拒否するため、そこでは、デバイスもマウントも不要なら `opcuaServer.dashboard.boxHealth.enabled: false` を、デバイスは残しつつディスクと CPU の値を不良として表示し何をマウントすべきか示すなら `opcuaServer.dashboard.boxHealth.hostMount: false` を設定します。残りは [OPC UA サーバー](/ja/edge/opc-ua-server/#embernet-ダッシュボード向けのボックスの状態)にあります。

**Sparkplugパブリッシュ**はオン（`edgePublish.enabled`）で、送り先が指定されるのを待ちます。`edgePublish.broker`と`edgePublish.group`を設定するか、管理者に設定の「アラームと測定値の送り先」へ入力してもらいます（そこに保存された内容は値より優先され、エッジパブリッシャーは次の再起動で反映します）。`edgePublish.node`も設定してください。設定しない場合、ノードIDはリリース名になります。転送キューは1 Giのボリューム上にあり、`edgePublish.queueMaxBytes`のデフォルトは64 MiB（約248,000件の測定値。1秒あたり2,000件なら約2分、1件約240バイト）で、それを超えると古い測定値から破棄されて数えられます。`0`は無制限で、障害が十分長いとボリュームが満杯になります。エッジパブリッシュには`replicaCount`が1である必要があり、そうでないとチャートはレンダリングを拒否します。[エッジパブリッシュとストアアンドフォワード](/ja/edge/edge-publish/)に、アップリンクが切れたときの動作があります。

### 本番の工場に見せる前に設定すること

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

## Podman Quadlet

Quadlet はコンテナを本物の systemd サービスにします。誰もログインしていなくても起動時に開始し、終了すれば再起動し、ジャーナルにログを残します。**Podman 5.0 以降**が必要です。Debian Bookworm には Quadlet のない 4.3 が入っているため、ボードには Debian Trixie 以降が必要です。データベースのボリュームは SD カードではなく USB SSD に置いてください。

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

続いて `http://<this box>:8080` を開き、`admin` でログインします。鍵のコピーは、このボックス以外の場所に保管してください。失うと、すべてのデバイスのパスワードを入力し直すことになります。

ユニットが公開するのはポート8080だけです。OPC UAサーバー（4840）と組み込みのMQTTブローカー（1883）はコンテナ内でオンになっています。機器の外からどちらかに接続するには、`hotloop.container`にそのための`PublishPort=`行を追加します。Quadletユニットは、チャートと同じく既定で90日分の履歴を保持します。

Edge で通常の PostgreSQL を使いたい場合は、TimescaleDB のユニットの `hotloop.container` に `Environment=HOTLOOP_HISTORIAN_TIMESCALE=false` を追加します。SQLite ファイルを使いたい場合は、`edge/sqlite/` のファイルだけを使い、上のディレクトリのものは使わないでください。ユニット名が同じだからです。`hotloop.container` と `hotloop-data.volume`、それに 2 つのシークレット `hotloop-secret-key` と `hotloop-admin-password-hash` です。

ユニットは `:stable` に追従し、タイマーを有効にすると Podman が更新します。

```bash
sudo systemctl enable --now podman-auto-update.timer
```

新しいイメージは起動時にデータベースを移行し、起動できなければ Podman が前のイメージに戻します。データベースのコンテナは，そのためデータベースのアップグレードは常に自分で行う手順です `:stable` に追従しません。更新が何をするか、ロールバックで元に戻せないもの、指示するまで更新を保留する方法は [安全なアップデート](/ja/install/auto-update/)にあります。更新を有効にする前にバックアップを取ってください。

## 上位の製品へ移る

IoT から Edge、さらに Gateway へ移しても、すべてのデバイス、タグ、エンティティ、オートメーション、アラーム、ユーザー、履歴が残ります。Quadlet では、上位の製品の `hotloop.container` と `hotloop-db.container` を手元のファイルに上書きコピーします。Helm の場合は[製品ラインナップ](/ja/products/)にあります。この移行は、1 つのデータベースボリュームで IoT、Edge、Gateway の順に Quadlet 上で実行済みで、実際のクラスターでは `helm upgrade` としても実行済みです。下位の製品へ戻すのは、大事なボックスでやる移行ではないので、先にバックアップを取ってください。

## どこまで実行したか

Edge の Quadlet ユニットは、ルートなしの systemd で実行しています。移行し、起動できずにロールバックされる更新も含みます。実際のボードをルート権限の systemd で動かした実行と、32 ビット arm イメージの実行は、実機のベアメタルで行いました(2026-11-17)。

## ライセンス

HotLoop Edge は HotLoop Source License Agreement 1.0 の下にあります。HotLoop Source License Agreement 1.0 の下で、無料で使え、ソースが公開されています。各バージョンはリリースの 4 年後に AGPL-3.0 以降へ移ります。家庭や実験室での利用は無料で、学校、非営利団体、官公庁が自らの業務に使う場合も無料です。[ライセンスページ](/ja/license/)と[企業での HotLoop の利用](/ja/business/)をご覧ください。

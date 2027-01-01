---
title: "HotLoop IoT {{hotloop}} 導入"
description: "HotLoop IoT を Helm で k3s に、または Podman Quadlet で小型 PC にインストールします。PostgreSQL も SQLite ファイルも使え、ライセンスキーは不要です。"
sidebar:
  label: "インストール"
---

今日のうちに、ログインもライセンスキーもなしで、HotLoop IoT を 1 台の機器で動かしたい。そのための手順です。4.18.10 で初めて出荷されました。イメージは `ghcr.io/hotloop-io/hotloop-iot:{{hotloop}}` で、amd64、arm64、arm/v7 向けにビルドされています。チャートは `hotloop-iot` で、ラインナップのほかの製品と同じ Helm リポジトリにあります。どちらもログインなしで取得できます。導入方法は Helm と Podman Quadlet の 2 つで、セッションとともに終わるシェルからの素の `podman run` は、インストールではありません。

クラスターには Helm、クラスターを持たない低コストの機器、NUC、小型の産業用 PC には Podman Quadlet を使います。どちらの場合も、データベースは一度だけ選びます。PostgreSQL 17(既定)か、データベースコンテナのない SQLite ファイルです。

## Helm でクラスターにインストールする

```bash
helm repo add hotloop https://hotloop.io/hotloop
helm repo update
helm install hotloop hotloop/hotloop-iot --version {{hotloop}} \
  --namespace hotloop --create-namespace
```

どの製品でもリリース名は `hotloop` にします。データベースのボリューム、Secret、Service はリリース名から名前が付き、リリース名を保つことで、後からサイトを上位の製品へ移せます。

これで IoT と、その隣の PostgreSQL 17.11 が 10 Gi のボリュームにデプロイされ、履歴は 30 日間保持されます。チャートはデータベースのパスワード、MCP トークン、管理者パスワードをリリースの Secret に生成し、アップグレードのたびに再利用するので、`helm upgrade` が知らないうちにパスワードを入れ替えることはありません。

SQLite ファイルを使い、データベースの Pod を置かない場合は、インストール時に指定します。

```bash
helm install hotloop hotloop/hotloop-iot --version {{hotloop}} \
  --namespace hotloop --create-namespace \
  --set database.type=sqlite
```

SQLite は 1 つのローカルディスクに書き込む 1 つのライターなので、レプリカは 1 つで、ボリュームはローカルストレージに置き、NFS には置きません。1 秒間隔の履歴が何年分もあるサイトには PostgreSQL が向いています。IoT のチャートは `postgresql` か `sqlite` だけを受け付け、`timescaledb` を指定するとインストールは失敗します。後で両者を移るには、値の変更ではなくバックアップと復元が必要です。新しいデータベースは空で始まるためです。復元は[バックアップ](/ja/iot/backup/)にあります。

### 鍵をバックアップしてください

チャートは `<release>-secret-key` も生成します(上のコマンドでは `hotloop-secret-key`)。これは、HotLoop がデバイスごとに保持するすべてのパスワードを暗号化する鍵を保持します。この鍵はデータベースにもバックアップにも含まれないので、データの一部です。バックアップは、その鍵がマウントされている場所でしか認証情報を復元しません。チャートは `helm uninstall` の後も Secret を残します。バックアップの隣ではない別の場所に保管してください。守るべきバックアップのすぐ隣にある鍵は、何も守りません。詳しい経緯は [Gateway のインストール](/ja/gateway/install/#必要になる前にキーをバックアップする)にあり、同じ鍵です。

### admin でサインインして UI を開く

ユーザーは `admin` です。インストールのメモには、パスワードを読み出すコマンドが表示されます。

```bash
kubectl -n hotloop get secret hotloop \
  -o jsonpath='{.data.admin-password}' | base64 -d
kubectl -n hotloop port-forward svc/hotloop 8080:8080
```

`http://localhost:8080` を開きます。この管理者アカウントは初期設定用で、リセットのスイッチではありません。一度作られた後は、`auth.admin.password` を変えてアップグレードしても何も起きないので、UI で誰かが設定したパスワードが次のデプロイで上書きされることはありません。

次に、デバイスを追加して、そのタグを検出します。書き込みは、出荷時はオフです。誰かが有効にするまで、すべてのタグは読み取り専用で、この環境で機械を動かしてよいと判断するまで、`safety.allowWrites` は `false` のままです。すべての確認を順に並べたものは、[書き込みゲート](/ja/gateway/write-gate/)にあります。

### 本番の工場に見せる前に設定すること

これらを values ファイルに書き、`-f` を付けてインストールします。

| 値 | 既定 | 変更する理由 |
|---|---|---|
| `plant.name`, `plant.siteId` | `HotLoop`、空 | 画面、ページ、ほかのサイトで工場がどう呼ばれるかです。 |
| `plant.latitude`, `plant.longitude` | 空 | 工場の場所で、十進法の度です。[太陽](/ja/iot/sun/)の時刻はこれからボックス上で計算します。両方を指定するか、どちらも指定しません。 |
| `global.timezone` | `America/New_York` | スケジュールと交代時刻がこれに従います。読み込めない名前だと起動が止まるため、実在するタイムゾーン名でなければなりません。 |
| `publicUrl` | 空 | 工場の Wi-Fi 上のスマートフォンが HotLoop に接続するアドレスです。ないと通知に戻るリンクがなく、ntfy に確認ボタンも付きません。 |
| `safety.allowWrites` | `false` | マスタースイッチです。オフなら、どこからも機械には何も書き込まれません。 |
| `safety.allowMcpWrites` | `true` | エージェントが同じゲートを通して書き込めるようにする設定で、4.19.4 からオンです。マスタースイッチに従います。`safety.allowWrites` がオフなら、エージェントを含め何も書き込みません。`false` にすると、エージェントは工場全体を読み取れても、書き込みは決してできません。 |
| `historian.retentionDays` | `30` | 履歴を保持する日数です。ボードのディスクは小さいため、Gateway と Edge は 90 日保持します。 |
| `logbook.retentionDays` | `90` | [ログブック](/ja/iot/logbook/)が保持するエンティティの状態変化の日数です。 |
| `database.postgresql.persistence.size` | `10Gi` | 履歴はここに保存されます。タグ数と上の保持期間に合わせてサイズを決めてください。 |
| `secretKey.existingSecret` | 空 | デバイスパスワードの鍵を保持する、自分で管理する Secret です。安定した鍵を生成できない `helm template` でチャートをレンダリングする場合に設定します。 |
| `opcuaClient.persistence.enabled` | `false` | セキュアな OPC UA デバイスを追加する前に有効にし、再起動後もクライアントの証明書が残るようにします。 |
| `ingress` | オン、任意のホスト | Ingressは、お使いのingressクラスが扱うあらゆるホストに応答します。1つの名前に固定するには`ingress.hosts[0].host`を設定し、使わない場合は`ingress.enabled: false`を設定します。 |

## Podman Quadlet で機器にインストールする

クラスターにないボックス向けです。Quadlet はコンテナを本物の systemd サービスにします。誰もログインしていなくても起動時に開始し、終了すれば再起動し、ジャーナルにログを残します。**Podman 5.0 以降**が必要です。Debian Bookworm には Quadlet のない 4.3 が入っているため、ボードには Debian Trixie 以降が必要です。履歴は一日中書き込まれ、SD カードはまさにそれで壊れるので、データベースのボリュームは SD カードではなく USB SSD に置いてください。

ユニットは HotLoop リポジトリの `deploy/quadlet/` 以下の `iot/` ディレクトリにあります。各ファイルの説明は [Podman Quadlet](/ja/install/quadlet/) にあります。PostgreSQL の場合の要点は次のとおりです。

```bash
sudo cp hotloop.network hotloop.container hotloop-db.container \
  hotloop-db.volume hotloop-data.volume /etc/containers/systemd/

openssl rand -hex 24 | sudo podman secret create hotloop-db-password -
sudo podman run --rm ghcr.io/hotloop-io/hotloop-iot:stable gen-secret-key \
  | sudo podman secret create hotloop-secret-key -
printf '%s' 'a long admin password' \
  | sudo podman run --rm -i ghcr.io/hotloop-io/hotloop-iot:stable hash-password \
  | sudo podman secret create hotloop-admin-password-hash -

sudo systemctl daemon-reload
sudo systemctl start hotloop.service
sudo systemctl status hotloop.service hotloop-db.service
curl -s localhost:8080/api/status
```

続いて `http://<this box>:8080` を開き、`admin` でログインします。3 つのシークレットは、データベースのパスワード、デバイスのパスワードを暗号化する鍵(失うとすべてを入力し直すことになるので、このボックス以外の場所にコピーを保管してください)、そして管理者パスワードの bcrypt ハッシュで、パスワードそのものではありません。

代わりに SQLite ファイルを使うには、`iot/sqlite/` のファイルだけを使い、上のディレクトリのものは使わないでください。ユニット名が同じなので、どちらか一方のセットで、両方は使えません。ファイルは `hotloop.container` と `hotloop-data.volume` の 2 つ、シークレットは `hotloop-secret-key` と `hotloop-admin-password-hash` の 2 つです。データベースは `hotloop-data` ボリューム上の `/data/hotloop.db` です。

ユニットは `:stable` に追従し、タイマーを有効にすると Podman が更新します。

```bash
sudo systemctl enable --now podman-auto-update.timer
```

新しいイメージは、起動する途中でデータベースを移行します。起動できない場合は、Podman が前のイメージに戻します。データベースのコンテナは `:stable` に従わないので、データベースのアップグレードは、常に自分で行う手順です。更新が何をするか、ロールバックで元に戻せないこと、更新を止めておく方法は、[安全な更新](/ja/install/auto-update/)にあります。更新をオンにする前に、バックアップを取ってください。

## 1 つ上の製品に移り、履歴を 1 時間分も失わない

IoT から Edge、Gateway へと移っても、すべてのデバイス、タグ、エンティティ、オートメーション、アラーム、ユーザー、そして履歴の 1 時間分まで、そのまま保たれます。手順は[製品ラインナップ](/ja/products/)にあります。この移行は、Quadlet と、実際のクラスター上の `helm upgrade` の両方で実行済みです。1 つ下の製品に戻すのは予備の機器で行う移行なので、先にバックアップを取ってください。

## 確認:systemd と、実際の低コストの機器で動作

IoT の SQLite と PostgreSQL の Quadlet ユニットは、コミットされたファイルから、ルートレスで systemd の下で実行されています。実際の低コストの機器でも、root として systemd の下で動作しました。32 ビットの arm イメージは、実機のベアメタルで動作しています(2026-11-17)。

## ライセンス

HotLoop IoT は HotLoop Source License Agreement 1.0 の下にあります。HotLoop Source License Agreement 1.0 の下で、無料で使え、ソースが公開されています。各バージョンはリリースの 4 年後に AGPL-3.0 以降へ移ります。家庭や実験室での利用は無料で、学校、非営利団体、官公庁が自らの業務に使う場合も無料です。[ライセンスページ](/ja/license/)と[企業での HotLoop の利用](/ja/business/)をご覧ください。

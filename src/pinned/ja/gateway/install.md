---
title: "Gateway {{hotloop}} Helm 導入"
description: "公開されている Helm チャートから HotLoop Gateway を k3s や任意の Kubernetes にインストールし、サインインして、実際の工場に見せる前に大事な設定を済ませます。"
sidebar:
  label: "インストール"
---

HotLoop Gateway {{hotloop}} は、amd64 と arm64 向けのコンテナイメージ(amd64 で約 69 MB、arm64 で約 65 MB)と Helm チャートとして提供されます。どちらもログインなしで取得できます。4.17.0 まで使ってきた名前、イメージ `ghcr.io/hotloop-io/hotloop` とチャート `hotloop` をそのまま保つので、すでに運用している方は何も変える必要がありません。古いリリースがすでに動いていますか。その上にはインストールしないでください。[アップグレード](/ja/gateway/upgrading/)に、4.17.0 からの道筋(ただの `helm upgrade`)と、4.16.0 と 4.3.1 から段階を踏んで進む道筋があります。

本番で動かす方法は 2 つあります。k3s を含むあらゆる Kubernetes 上の Helm チャートと、クラスターのないボックス向けの Podman Quadlet(後述)です。Docker や Compose の経路は用意していません。セッションとともに終了するシェルから実行しただけの `podman run` は、インストールとは言えません。

## Helm

```bash
helm repo add hotloop https://hotloop.io/hotloop
helm repo update
helm install hotloop hotloop/hotloop --version {{hotloop}} \
  --namespace hotloop --create-namespace
```

これで Gateway が展開され、横に 20 Gi のボリュームで TimescaleDB 2.30.1 も入り、90 日分の履歴を保持します。データベースは設定 `database.type` で選びます。`timescaledb` が既定、`postgresql` はプレーンな PostgreSQL 17 を動かし、`sqlite` はデータベース用 Pod なしでファイル 1 つの上で Gateway を動かします(レプリカは 1 つ、ローカルストレージのみで、NFS は使いません)。あとで切り替えるにはバックアップとリストアが必要です。新しいデータベースは空で始まるからです。すでに PostgreSQL 16 のデータを持つボックスは、何もしなくても次のアップグレードで 17 に移るので、稼働中の工場に触れる前に[その流れを読んでください](/ja/gateway/upgrading/#41810-からのアップグレード)。チャートはデータベースのパスワード、MCP トークン、管理者パスワードを生成してリリースの Secret に入れ、アップグレードのたびに再利用します。そのため `helm upgrade` が知らないうちにパスワードを変えたり、自分の工場からログアウトさせたりすることはありません。

## 必要になる前にキーをバックアップする

チャートは 2 つ目の Secret `<release>-secret-key`(上のコマンドでは `hotloop-secret-key`)も生成します。ここには、HotLoop が機器ごとに保存するすべてのパスワードを暗号化するキーが入っています。OPC UA、MQTT、HTTP、MTConnect、UniFi の機器の `password`、API キーなどの HTTP と MTConnect のヘッダー値、ディスカバリーが待ち受けるほかの MQTT ブローカーそれぞれのパスワード、各ヒストリアン宛先のパスワードです。キーはデータベースにも、バックアップにも入りません。ノートパソコンに入って外に出たダンプにあるのは暗号文であり、工場の鍵ではありません。

チャートはこの Secret をアップグレードをまたいで保持し、`helm uninstall` の後も残します。ボリュームに残ったデータベースは、このキーがなければ認証情報が使えないからです。つまり、**キーはあなたのデータの一部です。** キーなしで Gateway を起動すると、封印されたパスワードを持つ機器はすべて停止したまま再試行を続け、必要なキーの名前を示すエラーを出します。バックアップはそのキーがマウントされている場所でしかリストアできず、ほかの場所では `--restore-from` がキーの名前を挙げて拒否します。

ですから、クラスターのほかのシークレットをバックアップするのと同じようにこの Secret もバックアップし、バックアップの隣ではない別の場所に保管してください。守る対象のバックアップのそばにあるキーは、何も守りません。

**インストールせずにチャートをレンダリングするだけですか。自前のキーを持ち込んでください。** キーは、本物の `helm install` か `helm upgrade` にしかできない `lookup` で生成されます。`helm template` を実行してその結果を適用する方法では、レンダリングのたびに新しいキーができ、次の同期で封印されたパスワードがすべて開かなくなります。`hotloop gen-secret-key` でキーを作り、自分で管理する Secret のキー `secret.key` に入れて、その Secret を `secretKey.existingSecret` に指定してください。Helm、Fleet、EmberNet の App Store はいずれも実際にインストールするので、これは不要です。

URL(`mqtt://user:pass@host`)や自由記述の中に書いた認証情報は平文のままです。`password` に入れてください。何が暗号化されるかの一覧は[機器の認証情報](/ja/iot/protocols/#デバイスの認証情報)にあります。

## サインイン

ユーザーは `admin` です。インストールのメモには、パスワードを読み出すコマンドが表示されます。

```bash
kubectl -n hotloop get secret hotloop \
  -o jsonpath='{.data.admin-password}' | base64 -d
kubectl -n hotloop port-forward svc/hotloop 8080:8080
```

`http://localhost:8080` を開きます。その admin アカウントは初期用で、リセットスイッチではありません。いったん作られると、`auth.admin.password` を変えてアップグレードしても何も起きないので、UI で誰かが設定したパスワードが次のデプロイで上書きされることはありません。

では機器を追加し、タグを検出して、どれかに書き込んでみてください。書き込めません。すべてのタグは読み取り専用で始まり、1 つずつ有効にします。`safety.allowWrites` も、この Pod が機械を動かしてよいとあなたが決めるまでオフのままです。HotLoop を使い始めた初日が、誰も頼んでいない動きをプレスがして終わる、ということがあってはなりません。

## ボックスの状態とホストのマウント

チャートの OPC UA サーバーは、このボックス自身の状態(CPU、メモリ、ディスク、エージェントがファイルを書き込む場合はリアルタイムのジッター)も EmberNet ダッシュボードに提供し、タグと値の読み取りだけができるダッシュボード用のログインを作ります。そのパスワードはアップグレードをまたいで Secret `<release>-opcua-dashboard` に保持されます。マウントは既定でオンです。チャートはホストのルートを `/host` に、`/proc` を `/host/proc` に、どちらも読み取り専用でマウントし、権限は追加しません。制限付きの Pod Security プロファイルを強制するクラスターは hostPath を拒否するので、その場合は、デバイスもマウントも不要なら `opcuaServer.dashboard.boxHealth.enabled: false` を、デバイスは残してディスクと CPU を無効値として表示し何をマウントすべきかを伝えさせるなら `opcuaServer.dashboard.boxHealth.hostMount: false` を設定します。Quadlet のドロップインは `deploy/quadlet/opcua-dashboard.conf` です。

## 実際の工場に見せる前に設定すること

これらを values ファイルに書き、`-f` を付けてインストールしてください。次のアップグレードでも必要になる値を `--set` に頼らないでください。あなたは覚えておらず、アップグレードも覚えていません。

| 値 | 既定 | 変更する理由 |
|---|---|---|
| `plant.name`, `plant.siteId` | `HotLoop`、空 | 画面、ページ、ほかのサイトで工場がどう呼ばれるかです。 |
| `global.timezone` | `America/New_York` | スケジュール、レポート、シフト交代がこれに従って動きます。実在するゾーン名(`CST` ではなく `America/Chicago`)でなければなりません。読み込めないタイムゾーンは、黙って UTC で動くのではなく、起動を止めます。 |
| `publicUrl` | 空 | 工場の Wi-Fi 上のスマートフォンが HotLoop に接続するアドレスです。ないと通知に戻るリンクがなく、ntfy に確認ボタンも付きません。 |
| `safety.allowWrites` | `false` | マスタースイッチです。オフなら、どこからも機械には何も書き込まれません。デプロイを確認し終えたらオンにしてください。 |
| `safety.allowMcpWrites` | `true` | エージェントが同じゲートを通して書き込めるようにします。4.19.4 からオンです。マスタースイッチに従い、`safety.allowWrites` がオフなら、エージェントを含めて何も書き込まれません。`false` にすると、エージェントは工場全体を読めるまま、書き込みはしません。チャートは必ず MCP トークンを設定するので、`/mcp` が開いたままになることはありません。 |
| `database.postgresql.persistence.size` | `20Gi` | 履歴が置かれる場所です。タグ数と `historian.retentionDays`(90)に合わせてサイズを決めてください。 |
| `logbook.retentionDays` | `90` | [ログブック](/ja/iot/logbook/)が保持するエンティティの状態変化の日数です。`0` はボリュームが埋まるまですべて保持し、Gateway は起動時にそれを警告します。 |
| `secretKey.existingSecret` | 空 | 機器パスワードのキーを入れた、自分で管理する Secret です。空のままならチャートが作ります。`helm template` でチャートをレンダリングする場合は設定してください。 |
| `database.type` | `timescaledb` | アプリが使うデータベースです。`timescaledb`、`postgresql`、`sqlite` から選びます。別のイメージではなく設定です。 |
| `plant.latitude`, `plant.longitude` | 空 | 工場の位置(10 進の度)です。[太陽](/ja/iot/sun/)の位置をボックス上で計算するために使います。両方設定するか、どちらも設定しません。 |
| `edgePublish.queueMaxBytes` | `67108864` | Sparkplug で上位へ公開する際の、断線時キューの上限で 64 MiB です。超えると古い読み取り値から捨てられ、数えられます。`0` は無制限で、十分長い断線ではボリュームが埋まります。 |
| `database.postgresql.enabled` | `true` | `false` にして `database.external` を埋めると、自前の PostgreSQL を使います。TimescaleDB 拡張があればハイパーテーブル、なければネイティブのパーティショニングになります。 |
| `opcuaClient.persistence.enabled` | `false` | セキュリティ付きの OPC UA 機器を追加する前にオンにしてください。オフだとクライアント証明書が再起動を越えて残る場所がなく、機器は再デプロイのたびに両側で信頼を承認し直させる代わりに、接続を拒否します。 |
| `ingress` | オン、任意のホスト | Ingressは、お使いのingressクラスが扱うあらゆるホストに応答します。1つの名前に固定するには`ingress.hosts[0].host`を設定し、使わない場合は`ingress.enabled: false`を設定します。 |

書き込みはオフの状態で出荷されます。それが狙いです。`safety.allowWrites` をオンにしても、タグは個別に有効にするまで読み取り専用で、すべての値はタグの範囲と照合され、範囲外なら拒否されて、丸め込まれることはありません。[書き込みゲート](/ja/gateway/write-gate/)に、すべてのチェックが順番に載っています。

## Podman Quadlet

クラスターに入っていないボックス向けです。Quadlet はコンテナを本物の systemd サービスにします。誰もログインしていなくても起動時に立ち上がり、落ちれば再起動し、ログはジャーナルに出ます。**Podman 5.0 以降**が必要です。Debian Bookworm には Quadlet のない 4.3 が入っているので、ボードには Debian Trixie 以降が必要です。データベースのボリュームは SD カードではなく USB SSD に置いてください。

ユニットは HotLoop リポジトリの `gateway/` ディレクトリ、`deploy/quadlet/` の下にあります。各ファイルは [Podman Quadlet](/ja/install/quadlet/) で説明しています。

```bash
sudo cp hotloop.network hotloop.container hotloop-db.container \
  hotloop-db.volume hotloop-data.volume /etc/containers/systemd/

openssl rand -hex 24 | sudo podman secret create hotloop-db-password -
sudo podman run --rm ghcr.io/hotloop-io/hotloop:stable gen-secret-key \
  | sudo podman secret create hotloop-secret-key -
printf '%s' 'a long admin password' \
  | sudo podman run --rm -i ghcr.io/hotloop-io/hotloop:stable hash-password \
  | sudo podman secret create hotloop-admin-password-hash -

sudo systemctl daemon-reload
sudo systemctl start hotloop.service
sudo systemctl status hotloop.service hotloop-db.service
curl -s localhost:8080/api/status
```

そのあと `http://<this box>:8080` を開き、`admin` でログインします。3 つのシークレットは、データベースのパスワード、機器パスワードのキー(上と同じ理由で、このボックス以外の場所にバックアップしてください)、そして管理者パスワードの bcrypt ハッシュで、パスワードそのものではありません。ユニットは 90 日分の履歴を保持し、`:stable` に追従します。

TimescaleDB の代わりにプレーンな PostgreSQL を使うなら、同じユニットの `hotloop.container` に `Environment=HOTLOOP_HISTORIAN_TIMESCALE=false` を加えます。SQLite のファイルは `gateway/sqlite/` のファイルだけを使い、上のディレクトリのものは使いません。ユニット名が同じだからです。`hotloop.container` と `hotloop-data.volume`、そして 2 つのシークレット `hotloop-secret-key` と `hotloop-admin-password-hash` です。

ボックスごとに一度 Podman のタイマーを有効にすれば、Gateway は自分で更新します。

```bash
sudo systemctl enable --now podman-auto-update.timer
```

データベースのコンテナは，そのためデータベースのアップグレードは常に自分で行う手順です `:stable` に追従せず、起動できない更新はロールバックされます。更新が何をするか、ロールバックで戻せないものは何か、あなたが言うまで更新を止めておく方法は、[安全なアップデート](/ja/install/auto-update/)にあります。これらは実際に実行したユニットです。systemd のもとでのルートレス実行で、マイグレーションしたあと起動できずロールバックされる更新も含みます。その後、ベアメタルでも実行しました(2026-11-17)。

## そのあと

機器を追加し、タグを検出して、値が入ってくるのを確かめてください。[プロトコル](/ja/iot/protocols/)に、各ドライバーがどこまで検証されたかが載っています。2026-11-17 にベアメタルで実行した 2 つ、S7comm と EtherNet/IP も含みます。EmberCORE の下で動かす場合は、EmberCORE が自動で見つけてクラスター内のアドレスでプロキシするので、イングレスは不要です。

## ライセンス

HotLoop Gateway は HotLoop Source License Agreement 1.0 の下にあります。HotLoop Source License Agreement 1.0 の下で、無料で使え、ソースが公開されています。各バージョンはリリースの 4 年後に AGPL-3.0 以降へ移ります。家庭や実験室での利用は無料で、学校、非営利団体、官公庁が自らの業務に使う場合も無料です。[ライセンスページ](/ja/license/)と[企業での HotLoop の利用](/ja/business/)をご覧ください。

---
title: "Gateway {{hotloop}} Helm 導入"
description: "k3sやあらゆるKubernetesにHelmチャートでHotLoop Gatewayを導入し、サインインして、本番のプラントが頼る前に重要な少数の値を設定します。"
sidebar:
  label: "インストール"
---

Gatewayのヒストリアンを、今日のうちにクラスターで動かせます。HotLoop Gateway {{hotloop}}は、amd64とarm64向けのコンテナイメージ(amd64で約70 MB、arm64で約65 MB)とHelmチャートで提供されます。どちらもログインなしで取得できます。4.17.0まで使っていた名前をそのまま維持しており、イメージは`ghcr.io/hotloop-io/hotloop`、チャートは`hotloop`なので、すでに使っている方は何も変える必要がありません。古いリリースを使っている場合は、上書きインストールせず[アップグレード](/ja/gateway/upgrading/)に従ってください。4.17.0からは通常の`helm upgrade`で、4.16.0と4.3.1からは段階的に進めます。

起動したシェルが終了したあともGatewayを動かし続ける導入方法は2つです。k3sを含むあらゆるKubernetesのHelmチャートと、クラスターに入っていない機器向けの、下にあるPodman Quadletです。単純な`podman run`は手早く試す方法で、導入はこの2つです。

## Helmでクラスターに導入する

```bash
helm repo add hotloop https://hotloop.io/hotloop
helm repo update
helm install hotloop hotloop/hotloop --version {{hotloop}} \
  --namespace hotloop --create-namespace
```

これでGatewayがデプロイされ、横に20 Giのボリュームを持つTimescaleDB 2.30.1が並んで90日分の履歴を保持します。データベースは`database.type`という設定です。`timescaledb`が既定で、`postgresql`は通常のPostgreSQL 17を動かし、`sqlite`はデータベースのポッドなしでファイル1つでGatewayを動かします。この場合はレプリカ1つとローカルストレージで、NFSは使いません。あとで切り替えるにはバックアップと復元が必要です。新しいデータベースは空で始まるためです。PostgreSQL 16のデータがある機器は、何も実行しなくても次のアップグレードで17に移るので、稼働中のプラントに触れる前に[その流れをお読みください](/ja/gateway/upgrading/#41810-からのアップグレード)。チャートはデータベースのパスワード、MCPトークン、管理者パスワードをリリースのSecretに生成し、アップグレードのたびに再利用するので、`helm upgrade`してもすべてのパスワードが保たれ、自分のプラントへのログインも維持されます。

## 必要になる前にキーをバックアップする

チャートは2つ目のSecret、`<release>-secret-key`(上のコマンドでは`hotloop-secret-key`)も生成します。ここには、HotLoopがデバイスのために保管するすべてのパスワードを暗号化するキーが入っています。OPC UA、MQTT、HTTP、MTConnect、UniFiの`password`、APIキーなどのHTTPとMTConnectのヘッダー値、ディスカバリーが待ち受ける他のMQTTブローカーそれぞれのパスワード、ヒストリアンの各ターゲットのパスワードが対象です。キーはデータベースの外、すべてのバックアップの外にあるため、ノートPCに入って持ち出されたダンプにあるのは暗号文であり、プラントの鍵ではありません。

チャートはアップグレードをまたいでこのSecretを保持し、`helm uninstall`のあとも残します。ボリュームに残ったデータベースは、このキーがなければ認証情報を使えないからです。つまり**キーはデータの一部**でもあります。キーなしでGatewayを起動すると、パスワードが封印されたデバイスはすべて、必要なキーを名指しするエラーとともに再試行を繰り返して停止したままになります。バックアップはそのキーがマウントされた場所で復元され、ほかの場所では`--restore-from`が名前を挙げて拒否します。

ですから、このSecretはクラスターのほかのシークレットと同じようにバックアップし、バックアップ本体とは離して保管してください。守るべきバックアップのすぐ隣にあるキーは、何も守りません。

**インストールせずにチャートをレンダリングするだけですか。自前のキーを持ち込んでください。** キーは、本物の `helm install` か `helm upgrade` にしかできない `lookup` で生成されます。`helm template` を実行してその結果を適用する方法では、レンダリングのたびに新しいキーができ、次の同期で封印されたパスワードがすべて開かなくなります。`hotloop gen-secret-key` でキーを作り、自分で管理する Secret のキー `secret.key` に入れて、その Secret を `secretKey.existingSecret` に指定してください。Helm、Fleet、EmberNET の App Store はいずれも実際にインストールするので、これは不要です。

認証情報を暗号化するには`password`に入れてください。URL(`mqtt://user:pass@host`)や自由入力のテキストに書いた認証情報は平文のまま残ります。暗号化される項目の全一覧は[デバイスの認証情報](/ja/iot/protocols/#デバイスの認証情報)にあります。

## サインインして最初の画面を開く

ユーザーは `admin` です。インストールのメモには、パスワードを読み出すコマンドが表示されます。

```bash
kubectl -n hotloop get secret hotloop \
  -o jsonpath='{.data.admin-password}' | base64 -d
kubectl -n hotloop port-forward svc/hotloop 8080:8080
```

`http://localhost:8080`を開きます。管理者アカウントは初期設定用であり、リセットスイッチではありません。一度作られたあとは、`auth.admin.password`を変えてアップグレードしても何も変わらないため、UIで設定したパスワードは次のデプロイでも残ります。

次にデバイスを追加し、タグを検出して、1つに書き込んでみましょう。すべてのタグは読み取り専用で始まり、1つずつアームされ、このポッドが機械を動かしてよいと判断するまで`safety.allowWrites`はオフのままです。HotLoopとの初日は、どの機械も頼んだことだけをする状態で終わります。

## ボックスの状態とホストのマウント

チャートの OPC UA サーバーは、このボックス自身の状態(CPU、メモリ、ディスク、エージェントがファイルを書き込む場合はリアルタイムのジッター)も EmberNET ダッシュボードに提供し、タグと値の読み取りだけができるダッシュボード用のログインを作ります。そのパスワードはアップグレードをまたいで Secret `<release>-opcua-dashboard` に保持されます。マウントは既定でオンです。チャートはホストのルートを `/host` に、`/proc` を `/host/proc` に、どちらも読み取り専用でマウントし、権限は追加しません。制限付きの Pod Security プロファイルを強制するクラスターは hostPath を拒否するので、その場合は、デバイスもマウントも不要なら `opcuaServer.dashboard.boxHealth.enabled: false` を、デバイスは残してディスクと CPU を無効値として表示し何をマウントすべきかを伝えさせるなら `opcuaServer.dashboard.boxHealth.hostMount: false` を設定します。Quadlet のドロップインは `deploy/quadlet/opcua-dashboard.conf` です。

## 本番のプラントがGatewayに頼る前にこれらの値を設定する

値ファイルに入れて`-f`でインストールしてください。`--set`で渡したものは次のアップグレードで消えるため、再び必要になる設定は値ファイルに置きます。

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

すべてのタグは読み取り専用で始まり、それが機械を守ります。`safety.allowWrites`がオンでも、タグは個別にアームするまで読み取り専用で、すべての値はタグの範囲と照合され、範囲外は丸められずに拒否されます。すべてのチェックは[書き込みゲート](/ja/gateway/write-gate/)に順番に載っています。

## Podman Quadletで機器に導入する

クラスターに入っていない機器にはQuadletを使います。コンテナを本物のsystemdサービスにして、誰もログインしていなくても起動時に立ち上がり、停止すれば再起動し、ログはジャーナルに残ります。**Podman 5.0以降**が必要です。Debian BookwormにはQuadletのないPodman 4.3が付属するため、低価格の機器はTrixie以降にしてください。データベースのボリュームはSDカードではなくUSB SSDに置いてください。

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

次に`http://<this box>:8080`を開き、`admin`でログインします。3つのシークレットは、データベースのパスワード、デバイスパスワードのキー(上と同じ理由でこの機器の外にバックアップしてください)、そしてパスワード本体の代わりになる管理者パスワードのbcryptハッシュです。ユニットは90日分の履歴を保持し、`:stable`に追従します。

TimescaleDBの代わりに通常のPostgreSQLにするには、`hotloop.container`に`Environment=HOTLOOP_HISTORIAN_TIMESCALE=false`を追加します。SQLiteファイルにするには、`gateway/sqlite/`のファイルだけを使い、上のディレクトリのものは使わないでください。ユニット名が同じだからです。`hotloop.container`と`hotloop-data.volume`、そして2つのシークレット`hotloop-secret-key`と`hotloop-admin-password-hash`です。

ボックスごとに一度 Podman のタイマーを有効にすれば、Gateway は自分で更新します。

```bash
sudo systemctl enable --now podman-auto-update.timer
```

データベースコンテナは`:stable`に追従しないので、データベースのアップグレード時期は自分で決められ、起動できないアップデートはロールバックされます。[安全なアップデート](/ja/install/auto-update/)では、アップデートの動作、ロールバックで元に戻せないもの、指示するまでアップデートを保留する方法を説明しています。実際に動かしたユニットはsystemdのrootlessで、移行し、起動できず、ロールバックされるアップデートも含みます。その後、ベアメタルでも実行しました(2026-11-17)。

## 最初のデバイスを追加して、タグが届くのを見る

機器を追加し、タグを検出して、値が入ってくるのを確かめてください。[プロトコル](/ja/iot/protocols/)に、各ドライバーがどこまで検証されたかが載っています。2026-11-17 にベアメタルで実行した 2 つ、S7comm と EtherNet/IP も含みます。EmberCORE の下で動かす場合は、EmberCORE が自動で見つけてクラスター内のアドレスでプロキシするので、イングレスは不要です。

## HotLoop Source LicenseでGatewayを無料で使う

HotLoop Gateway は HotLoop Source License Agreement 1.0 の下にあります。HotLoop Source License Agreement 1.0 の下で、無料で使え、ソースが公開されています。各バージョンはリリースの 4 年後に AGPL-3.0 以降へ移ります。家庭や実験室での利用は無料で、学校、非営利団体、官公庁が自らの業務に使う場合も無料です。[ライセンスページ](/ja/license/)と[企業での HotLoop の利用](/ja/business/)をご覧ください。

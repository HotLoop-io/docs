---
title: "Flow のデプロイ"
description: "Helm で Kubernetes に、Podman と Quadlet のあるマシンに、または単純な podman run で Flow をデプロイする方法と、バックアップ、失ってはならない 1 つのシークレット。"
---

入り口は 3 つあり、どれも amd64 と arm64 向けにビルドされた同じイメージ `ghcr.io/hotloop-io/hotloop-flow` を使います。

| お使いの環境 | 使うもの |
|---|---|
| Kubernetes クラスター(ボード上の k3s を含む) | [Helm](#kubernetes) |
| systemd が動く Linux マシン 1 台 | [Quadlet 付きの Podman](#quadlet-付きの-podman) |
| 10 分と好奇心 | [`podman run`](#podman-run) |

Docker Compose ファイルはなく、今後もありません。Quadlet はコンテナを systemd に任せます。systemd は、再起動、ネットワークの後への順序付け、ログの保持をすでにこなせます。その上にもう1つ監視役を載せても、必要なときに止まっているかもしれないものが1つ増えるだけです。

## すべてのインストールに必要なもの

どの方法でも、Flow は 3 つのものがなければ起動しません:

- **管理者アカウント。** ユーザー名と、そのパスワードの **bcrypt ハッシュ** です。パスワード自体は使いません。`hotloop-flow hash-password -password '...'` で作れます。イメージが代わりに実行することもできます。bcrypt ハッシュ以外はすべて起動エラーになるため、平文のパスワードが誤って設定ファイルに入ることはありません。
- **資格情報シークレット。** フローが保持するすべてのブローカーのパスワードとデータベースのログインを暗号化します。**失うとそれらの資格情報は消え**、MQTT が認証を止めるまでは、まったく問題ない起動に見えます。一度だけ生成し、マシンより長く残る場所に保管し、何にも再生成させないでください。
- **`/data` が置かれる場所。** フロー、資格情報、3 世代のバックアップがそこに入ります。ボリュームのないコンテナは、再起動するまでは問題なく動きます。

コンテキスト(フロー、グローバル、ノード)は、同じボリュームの SQLite ファイル `state.db` に保存されます。どの方法でデプロイしても、再起動後も残ります。永続ワイヤーの背後のキューも同じです。ボリュームのないコンテナは、コンテナが置き換えられるまでしかコンテキストを保持しません。何がどのくらいの頻度で書かれ、フラッシュカードにどれだけの負担がかかるかは、[永続状態の実測](/ja/flow/durable-state/)にあります。

---

## Kubernetes

```bash
helm repo add hotloop-flow https://hotloop.io/hotloop-flow/
helm install line3-flows hotloop-flow/hotloop-flow
```

これでどのクラスターでもインストールは完了です。チャートは初回インストール時に管理者パスワードと認証情報シークレットを生成し、リリース名を冠した Secret に両方を保存します。パスワードは次のコマンドで読み戻せます。

```bash
kubectl get secret line3-flows-auth -o jsonpath='{.data.admin-password}' | base64 -d
```

**アップグレード時は、新しく作らずにその Secret から両方を読み直します。** そのため PVC 上のすべての認証情報が、アップグレード後も読めるままです。

代わりに自分で選ぶには:

```bash
helm install line3-flows hotloop-flow/hotloop-flow \
  --set auth.passwordHash="$(podman run --rm ghcr.io/hotloop-io/hotloop-flow:2.23.2 hash-password -password 'something-long')" \
  --set hotloopFlow.credentialSecret="$(openssl rand -hex 32)"
```

`auth.password` は平文のパスワードを受け取り、インストール時にハッシュします。そのほうがよければこちらを使ってください。両方が設定されている場合は `auth.passwordHash` が優先されます。

### 1 インスタンス、1 ポッド

マルチインスタンスとは、レプリカを増やすことではなく**リリース**を増やすことです。チャートは `replicaCount: 1` に固定し、インスタンスの信頼できる情報源を1つに保ちます。Flow はフローの状態と、ブローカーや PLC への開いた接続を保持します。1つの Service の背後に2つのポッドがあると、両方が購読して両方が書き込み、ヒストリアンにはすべてが2回届きます。もっと必要ですか。専用のフローを持つ2つ目のリリースをインストールしてください。

### リソース

生の数値ではなくプリセットです。`resources.preset` は `small`(既定)、`medium`、`large`、`custom` のいずれかです。

| プリセット | リクエスト | 制限 |
|---|---|---|
| `small` | 10m CPU, 64Mi | 500m CPU, 256Mi |
| `medium` | 50m CPU, 128Mi | 1 CPU, 512Mi |
| `large` | 200m CPU, 512Mi | 2 CPU, 2Gi |

アイドル時、プロセスの常駐メモリは約 16.6 MiB です(方法とコマンドは [docs/bench/](/ja/flow/benchmarks/#メモリ) にあります)。そのため `small` は、64Mi の余裕があるエッジノードにスケジュールできます。

Flow は起動時にコンテナのメモリ制限を読み取り、Go ランタイムにヒープをその 85% 未満に保つよう求めます。するとヒープが倍に膨らんで強制終了される代わりに、ヒープが制限に近づくほどコレクターが強く働きます。ログは起動時にそれを知らせます(`memory limit for the collector`)。`GOMEMLIMIT` を自分で設定した場合は、そちらが優先されます。制限には、使用中のデータのための余地が必要です。約 13,000 ノードのフローファイルは約 800 MiB を使うため、その規模のプラントは `custom` で 3Gi 以上に設定してください。

### ネットワークモード

これが、Flow が工場の現場に居場所を得る理由です。クラスターが経路を渡したものしか見えないフローエンジンでは、OT セグメントの棚卸しはできません。

| `network.mode` | 得られるもの | ノードあたりのインスタンス数 |
|---|---|---|
| `cluster` | ClusterIP。クラスターが経路を渡すもの。既定で、L2 が必要でなければこれが正解です。 | 無制限 |
| `host` | ノードのインターフェース、ARP テーブル、ブロードキャストドメイン。 | 1 つ、ポートはノードのもの |
| `macvlan` | 対象 VLAN 上の**独自の MAC と IP**で、PLC のいるセグメントに直接つながります。Multus が必要です。 | 無制限 |

1つのノード**かつ** OT セグメントに複数のインスタンスを置くなら `macvlan` です。インスタンスごとに固有のアドレスがあるため、ポートの衝突はありません。`network.macvlan.master` をその VLAN 上のノードのインターフェースに設定し、`network.macvlan.ipam` を記入してください。

### ポッドに許されること

uid 65532 の distroless 非 root で、読み取り専用のルートファイルシステム、権限昇格なし、`RuntimeDefault` の seccomp、すべてのケーパビリティを削除しています。discovery も含まれます。`scan` はケーパビリティ不要の TCP 接続だけを行い、PLC にハーフオープンの接続を残さずにハンドシェイクを最後まで終えます。

ケーパビリティを追加する値は1つだけで、設定したときに限ります: `bindToInterface.netRaw`。ノードは接続を1つのネットワークインターフェース(`SO_BINDTODEVICE`)に結び付けられます。1つのポートが機械ごとの VLAN を運び、すべてが同じサブネットを使う機器のための機能です。Linux 5.7 以降ではケーパビリティは不要で、値は `false` のままです。それより古いカーネルでは `CAP_NET_RAW` が必要です。`true` にすると、ポッドはそのケーパビリティだけを追加し、ほかはすべて削除されたままです。ポッドからホストのインターフェースが見える必要もあり、それが `network.mode: host` です。タブがインターフェースを選ぶ方法は node-red-types.md にあります。

### 機械ごとに VLAN がある工場

1台の機器、1つのポート、乾燥機ごとに1つの VLAN、どの VLAN も同じ `192.168.1.0/24` と同じデバイスアドレスです。`network.mode: host` で Flow を1つ動かし、各乾燥機のタブに環境変数 `FLOW_NETWORK_INTERFACE`(`enp2s0.14`、`enp2s0.15` など)を与えます。そのタブ上のすべてのクライアントは、自分の VLAN にだけ届きます。Podman と Quadlet では `Network=host` を使い、`AddCapability=NET_RAW` は 5.7 より古いカーネルでのみ使います。詳細、ノードがインターフェースを選ぶ順序、検証済みの内容は node-red-types.md にあります。

### EmberCORE ダッシュボードからのサインイン

ダッシュボードがアプリストアから Flow をデプロイするとき、チャートに自身の公開鍵(`embernetSignin.publicKey`)を渡します。それ以降、入り口はダッシュボードです。ダッシュボードは、中継するすべてのリクエスト(エディターの WebSocket を含む)に、自分で署名したトークンを `X-Embernet-Assertion` に入れます。Flow はその鍵で4つを確認します。署名(ES256)、発行者(`embernet-dashboard`)、このテナントのこのアプリ向けに作られたこと、そして有効期限です。オーディエンスは `<tenant>/<release>` なので、別のアプリ向けのトークンではここは何も開きません。有効期限は約1分のため、取り消すものはなく、ダッシュボードで変更したロールは次のリクエストから反映されます。

権限は、ダッシュボードにあるテナントのロールマップから決まります。`*` は完全なアクセスです。`read` は読み取り専用で、フロー、パレット、設定、ステータスを対象とし、どれも変更できず、デプロイログも inject もありません。どちらでもないロール、またはロールなしはアクセスできません。この方法でサインインした人は、デプロイログと監査記録に `dashboard:<email>` として残ります。

鍵を設定しなければオフです。鍵がなければ、Flow はヘッダーを無視して従来どおり動作します。鍵があれば、不正なトークンは即座に拒否され、リクエストの他の何もそれを救いません。管理者ログインと bearer トークンは並行して使え続け、スタッフと自動化のための非常用手段になります。エディターは自前のサインインフォームの代わりに「EmberCORE ダッシュボードから開いてください」と表示します(`embernetSignin.hideLoginForm`)。

自分で動かすポッドでは、PEM をマウントして `HOTLOOP_FLOW_ASSERTION_PUBLIC_KEY_FILE` と `HOTLOOP_FLOW_ASSERTION_AUDIENCE` を設定してください。読み取れない鍵、またはオーディエンスがない場合、Flow は起動を拒否します。

### 実際に触る値

| 値 | 既定値 | 用途 |
|---|---|---|
| `image.tag` | チャートのアプリバージョン | 固定してください。明示的なタグが更新の仕組みです。 |
| `persistence.size`, `persistence.storageClass` | `2Gi`、クラスターの既定 | `/data` の置き場所。 |
| `store.context.persist`, `store.context.flushInterval` | オン、`30s` | 再起動をまたぐコンテキストと、変更された値が書き込まれるまで待つ時間。kill -9 ではその分が失われます。 |
| `store.durable.maxBytes`, `store.durable.ackFlush` | 256 MiB、`100ms` | 耐久ワイヤーのディスククォータと、配信済みメッセージが完了としてマークされるまで待つ時間。 |
| `store.synchronous` | `normal` | `full` は、すべてのコミットを fsync します。停電に強く、カードには負担が大きくなります。 |
| `trace.enabled`, `trace.perSecond` | オン、`1000` | メッセージトレースで、デバッグメッセージをクリックしてどこへ行ったかを見られる機能の土台です。`perSecond` は 1 秒あたりの新しいトレース数を制限し、速いラインがそのコストを払わないようにします。`0` はすべてのメッセージをトレースします。 |
| `trace.traces`, `trace.maxHops`, `trace.maxMessageBytes`, `trace.maxBytes` | `256`, `512`, `16384`, `16777216` | メモリ上に保持するトレースの量で、それ以上は決して保持しません。再起動するとリストは最初からになります。 |
| `trace.otlp.endpoint` | 空 | OpenTelemetry コレクターの OTLP/HTTP アドレス(例: `http://collector:4318`)。空ならエクスポートしません。`trace.otlp.serviceName` と `trace.otlp.interval` がこれに付属します。 |
| `trace.otlp.headersSecret.name`, `.key` | 空、`headers` | コレクターのヘッダーを、カンマ区切りの `Name=value` の組で収めた Secret で、ホスト型コレクターの API キー用です。ポッドには環境変数として渡され、ConfigMap には決して触れません。 |
| `history.retain` | `100` | `/data/deployments` に保持するデプロイ記録の数。`0` はすべて保持し、各記録がフローファイルのコピーなので、ディスクに関する判断になります。 |
| `history.git.url` | 空 | すべてのデプロイを、デプロイした人のコミットとして git リポジトリにミラーします。空ならオフです。`history.git.branch`、`.path`、`.emailDomain`、`.username` が付属し、空のままならバイナリ自身の既定値になります。 |
| `history.git.passwordSecret.name`, `.key` | 空、`password` | そのリポジトリのアクセストークンを収めた Secret。ポッドには `HOTLOOP_FLOW_GIT_PASSWORD` として渡され、ConfigMap には決して触れません。 |
| `stations.dashboardUrl`, `stations.tenant`, `stations.dashboardTokenSecret.name`, `.key`, `stations.deployTokenSecret.name`, `.key` | 空、空、空、`token`、空、`token` | 1 つのフローファイルを、テナントが EmberNET で動かしているすべての Flow に、毎回確認しながらプッシュします([テナントのステーションへプッシュ](/ja/flow/stations/))。ダッシュボード、テナント、2 つの Secret 名の 4 つの値はすべて設定するか、すべて設定しないかで、一部だけ設定したレンダリングは拒否されます。各 Secret にはトークンが 1 つ入り、ファイルとしてマウントされ、ConfigMap には決して入れません。デプロイトークンはステーションが受け付けるもので、`flows.read`、`flows.write`、`status.read` が必要です。 |
| `failover.urlSecret.name`, `.key`, `failover.name`, `failover.ttl`, `failover.renewEvery`, `failover.writeMargin` | 空、`url`、`flow`、`15s`、ttl の 3 分の 1、`5s` | フェイルオーバーのペアです。2 つのインストールが PostgreSQL のリースを共有し、1 つは設備に書き込み、もう 1 つは引き継ぐまで書き込みを保留します([リースによるウォームスタンバイ](/ja/flow/failover/))。Secret に名前を付けるまではオフです。Secret のキーに PostgreSQL URL が入り、ファイルとしてマウントされ、ConfigMap には決して入れません。 |
| `audit.maxBytes`, `audit.keep` | 16 MiB、`4` | `/data/audit.log` がローテーションする条件と、その横に残るローテーション済みファイルの数。 |
| `tests.gate`, `tests.timeout` | オン、`2m` | `true`は、フローが`/data/flows.test.yaml`に合格しないデプロイを拒否します。スイートがなければ失敗するものがなくデプロイは進みます。`false`は確認せずにデプロイします。 |
| `discovery.enabled`, `discovery.allowedCIDRs` | オン、プライベート範囲 | スキャンノード。リストで範囲が決まります。自分のネットワークを指定すると置き換わります。空のリストでオンにすると起動を拒否します。 |
| `exec.enabled`, `exec.allowedCommands` | オフ、チャートに入っている短い現場ツールの一覧 | exec ノードはオフの状態で提供されます。オンにして、フローが実行してよいコマンドを指定してください。一覧が空のままオンにすると、起動しません。 |
| `files.allowedPaths` | 空 | ファイルノードが `/data` を超えて到達できる追加のツリー。 |
| `secrets.mounts` | 空 | 読み取り専用でマウントする Secret で、それぞれ `{secretName, mountPath}`、tls-config のファイルと `ew_credentialFiles` 用です。各パスはシークレットの範囲に入り、ファイルノードの範囲には決して入りません。 |
| `plugins.enabled` | オン | [プラグイン](/ja/flow/plugins/)。オンで`plugins.trustedKeys`が空なら、すべてのプラグインが拒否されます。 |
| `plugins.trustedKeys`, `plugins.grants` | 空 | 信頼する発行者キーと、各プラグインが名前で使えるもの(`clock`、`random`、`context.flow`、`context.global`)。より多くを求めるプラグインを使うフローは、デプロイに失敗します。 |
| `plugins.maxMemoryMiB`, `plugins.maxTimeout` | `64`, `5s` | 1 つのプラグインノードに与えられる最大のメモリと最長の時間。 |
| `plugins.volume`, `plugins.mountPath`, `plugins.dir` | 空、`/etc/hotloop-flow/plugins`、空 | プラグインファイルの届け方。ボリュームなし: データボリューム上の `plugins/` にコピーします。ボリュームは Kubernetes の任意のボリュームソース(既存のクレーム、ConfigMap、Secret)で、`mountPath` に読み取り専用でマウントされ、`dir` がそれに続きます。 |
| `metrics.serviceMonitor.enabled` | オフ | Prometheus Operator によるスクレイピング。 |
| `ingress.enabled` | オフ | クラスターの外から到達できるようにしたい場合。 |

すべての `trace.*`、`store.*`、`history.*`、`audit.*`、`tests.*` の値は、`config.yaml` の同名のフィールドに反映される必要があります。既定のレンダリングもバイナリ自身の既定値と一致する必要があるため、`values.yaml` の設定は常にプロセス内で書かれたとおりに働きます。

Service は 8080 で待ち受け、バイナリの 1880 に転送します。そのほかはすべて、`charts/hotloop-flow/values.yaml` の値の横に記載されています。

---

## Quadlet 付きの Podman

Kubernetes を使わない1台の機器向けです。産業用 PC、ゲートウェイ、ヒストリアンの隣の VM などが該当します。Quadlet は短いユニットファイルを、コンテナを実行する systemd サービスに変えます。すると Flow は起動時に始まり、落ちれば再起動し、機器上のほかのものと同じようにジャーナルにログを残します。

Quadlet を同梱する Podman が必要です(`/usr/libexec/podman/quadlet` が存在します)。以下の手順は、Podman 4.9.3 と 2.0.5 イメージで、root として、書かれたとおりに実行しました。Flow は起動し、ログインとデプロイを受け付け、`systemctl restart` の後もフローと暗号化された認証情報を保ったまま戻りました。

**1. 2 つのシークレットをユニットファイルの外に置きます。** Podman のシークレットはその外にあるので、重要なものを含まないまま、ユニットをコピーし、コミットし、レビューできます。

```bash
printf '%s' "$(podman run --rm ghcr.io/hotloop-io/hotloop-flow:2.23.2 \
  hash-password -password 'something-long')" | podman secret create hotloop-flow-admin-hash -
printf '%s' "$(openssl rand -hex 32)" | podman secret create hotloop-flow-credential-secret -
```

`printf '%s' "$(...)"` は末尾の改行を取り除きます。これがないと改行がシークレットの一部になり、末尾に改行のあるハッシュは何にも一致しません。

**2. ユニット。** `/etc/containers/systemd/hotloop-flow.container`:

```ini
[Unit]
Description=HotLoop Flow
Wants=network-online.target
After=network-online.target

[Container]
ContainerName=hotloop-flow
Image=ghcr.io/hotloop-io/hotloop-flow:2.23.2
PublishPort=1880:1880
Volume=hotloop-flow-data:/data
Environment=HOTLOOP_FLOW_ADMIN_USER=admin
Environment=HOTLOOP_FLOW_LOG_FORMAT=json
Secret=hotloop-flow-admin-hash,type=env,target=HOTLOOP_FLOW_ADMIN_PASSWORD_HASH
Secret=hotloop-flow-credential-secret,type=env,target=HOTLOOP_FLOW_CREDENTIAL_SECRET
ReadOnly=true
NoNewPrivileges=true
DropCapability=ALL

[Service]
Restart=always
TimeoutStopSec=30

[Install]
WantedBy=multi-user.target
```

**3. 起動します。**

```bash
systemctl daemon-reload
systemctl start hotloop-flow.service
journalctl -u hotloop-flow -f
```

Quadlet は `daemon-reload` でサービスを生成し、起動時に開始させるのは `[Install]` セクションです。`systemctl enable` の手順は不要です。Podman の公式ドキュメントには、生成されたユニットは enable できないと書かれており、ジェネレーターが `[Install]` を自ら適用します。

rootless も同様に動きます。ファイルは `~/.config/containers/systemd/` に置き、`systemctl` の代わりに `systemctl --user` を使い、`WantedBy=default.target` にします。`loginctl enable-linger <user>` も実行してください。そうしないと、そのユーザーがログアウトしたときに systemd がサービスを止め、Flow も止まります。これは [Podman](https://docs.podman.io/en/latest/markdown/podman-systemd.unit.5.html) と systemd のドキュメントどおりの動作です。上の rootful のユニットが、私たちが実行したものです。

このユニットから**テナントの他のステーションへプッシュする**には、4つの設定と、ファイルとしてマウントする2つの Podman シークレットが必要です([テナントのステーションへのプッシュ](/ja/flow/stations/)を参照)。`podman secret create` でシークレットを作り、`[Container]` に次を追加します。

```ini
Environment=HOTLOOP_FLOW_STATIONS_DASHBOARD_URL=https://dashboard.example
Environment=HOTLOOP_FLOW_STATIONS_TENANT=acme
Environment=HOTLOOP_FLOW_STATIONS_DASHBOARD_TOKEN_FILE=/run/secrets/stations-dashboard-token
Environment=HOTLOOP_FLOW_STATIONS_DEPLOY_TOKEN_FILE=/run/secrets/stations-deploy-token
Secret=hotloop-flow-dashboard-token,type=mount,target=stations-dashboard-token
Secret=hotloop-flow-station-token,type=mount,target=stations-deploy-token
```

4つの設定はすべて必要で、一部だけでは Flow は起動を拒否します。`hotloop-flow token` でデプロイトークンを作り、`flows.read`、`flows.write`、`status.read` を持つ API トークンとして各ステーションに渡してください。

**フェイルオーバーペア**は、このようなユニットが2つで、それぞれ専用のボリュームを持ち、各 `[Container]` セクションに同じ3行を置きます([リース付きのウォームスタンバイ](/ja/flow/failover/)を参照)。2つ目のユニットのホスト名はそれ自身のものなので、2つが保持者名を共有することはありません。

```ini
Environment=HOTLOOP_FLOW_FAILOVER_URL_FILE=/run/secrets/flow-lease-url
Environment=HOTLOOP_FLOW_FAILOVER_NAME=line3
Secret=hotloop-flow-lease-url,type=mount,target=flow-lease-url
```

**アップグレード**は、`Image=` のタグを変え、`daemon-reload` と `restart` を行うことです。フロー、資格情報、シークレットは元の場所に残ります。タグは固定してください。工場の現場で `:latest` は、何が変わったかを壊れたときに知ることを意味します。

**機能をオンにする**には、`Environment=` の行を追加します。`HOTLOOP_FLOW_EXEC_ENABLED` と `HOTLOOP_FLOW_EXEC_ALLOWED_COMMANDS`、`HOTLOOP_FLOW_DISCOVERY_ENABLED` と `HOTLOOP_FLOW_DISCOVERY_CIDRS`、そして[README](/ja/flow/configuration/#環境変数による上書き)の表の残りです。ファイルのみの設定(セッション TTL、バックアップ世代、タイムアウト)は、YAML ファイルをマウントして `HOTLOOP_FLOW_CONFIG` をそれに向けます。

OT セグメントでのディスカバリーでは、`Network=host` がコンテナにマシン自身のインターフェースを与えます。Kubernetes の `host` モードと同じトレードオフで、ポートごとにインスタンスは 1 つです。

---

## `podman run`

試すためのもので、ラインを運用するためのものではありません。

```bash
podman run --rm -p 1880:1880 -v hotloop-flow-data:/data \
  -e HOTLOOP_FLOW_ADMIN_USER=admin \
  -e HOTLOOP_FLOW_ADMIN_PASSWORD_HASH="$(podman run --rm ghcr.io/hotloop-io/hotloop-flow:2.23.2 hash-password -password 'something-long')" \
  -e HOTLOOP_FLOW_CREDENTIAL_SECRET="$(openssl rand -hex 32)" \
  ghcr.io/hotloop-io/hotloop-flow:2.23.2
```

次に <http://localhost:1880> を開きます。その認証情報シークレットはコマンドを実行するたびに新しくなるため、ある実行で保存した認証情報は次の実行では読めません。ちょっと試すには十分です。だからこそ、Quadlet のインストールではそれを Podman シークレットに保持します。

イメージはシェルのない distroless 非 root なので、`exec` で入る先も、そこから横へ移る足がかりもありません。

---

## バックアップ

残す価値のあるものはすべて `/data` にあります。`flows.json`、`credentials.json`、`flows.json.bak.1` から `.bak.3`、`deployments/` のデプロイログ(デプロイごとに1ファイル)、`audit.log` の監査記録、`mfa.json` の2要素認証の登録、`sessions.json` のサインインセッションです。ログの記録と登録情報は認証情報と同じシークレットで暗号化され、セッションはハッシュです。`git-mirror/` はクローンにすぎず、失ってもリポジトリから再構築されます。ディレクトリと認証情報シークレットは、**別々に**バックアップしてください。認証情報ファイルはシークレットがなければ役に立たず、それが狙いです。両方を1か所に置いたバックアップは、盗んだ人に両方を渡してしまいます。

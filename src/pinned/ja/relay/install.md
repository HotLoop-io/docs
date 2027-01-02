---
title: "HotLoop Relayの導入"
description: "クラスターではHelmで、低価格の機器や産業用PCではPodman QuadletでHotLoop Relayを動かします。ユニットファイル付きです。"
sidebar:
  label: "インストール"
---

インストール方法は 2 つあり、アップリンクが落ちても、マシンの読み取り値は転送され続けます。HotLoop Relay は、クラスター上では Helm チャートから動きます。クラスターの外のボックスでは、Podman Quadlet ユニットから動きます。どちらも起動時に始まり、死ねば再起動します。SSH セッションからの素の `podman run` は、Relay を手早く試す方法です。誰かがログアウトすると、コンテナはセッションと一緒に消えます。すると、ヒストリアンに、誰も気づかない穴が空きます。だから、大事な Relay には Helm か Quadlet を使ってください。

どちらの方法でも、Relayに必要なものは2つです。発行先のブローカーと、Sparkplugのグループidです。イメージはログインなしで取得できます。

## 既存のEdge Relayをそのままアップグレードする

Edge RelayはHotLoop Relayになりました。すでに動いている導入は動き続けます。イメージ`ghcr.io/hotloop-io/hotloop-edge-relay`は、`:stable`を含めて同じイメージです。ポッドのセレクターが変わらないよう、既存のHelmリリースはチャート`hotloop-edge-relay`でアップグレードしてください。新規導入は`hotloop-relay`を使います。`/edge-relay`バイナリは`/relay`と同じファイルです。`HOTLOOP_RELAY_*`が未設定のとき、`HOTLOOP_EDGE_RELAY_*`が読まれます。Quadletファイル`edge-relay.container`は、今も`edge-relay.service`を導入します。`edge-relay.container`と`relay.container`のどちらか1つだけを導入してください。設定トピック`hotloop/edge-relay-config/<group>/<node>`は変わりません。

:::note[4.17.0 または 4.16.0 から移行する場合]
チャートのアップグレードは `--reset-then-reuse-values` で行います。Quadlet の利用者は、リリースを固定する代わりに `:stable` に追従する新しい `relay.container` を取り込みます。[4.18.10 からのアップグレード](/ja/gateway/upgrading/#quadlet-と-relay)に、Relay の分があります。
:::

## デバイスとタグを1つのデバイスファイルに記述する

どちらの方法も同じ文書を読みます。ポーリングするデバイスと、そのデバイスで読み取るタグです。

```json
{
  "devices": [
    {
      "id": "press-01",
      "name": "Press 1",
      "protocol": "opcua",
      "address": "opc.tcp://press-01.local:4840",
      "enabled": true,
      "pollIntervalMs": 1000
    }
  ],
  "tags": [
    {
      "deviceId": "press-01",
      "name": "Zone1_Temp",
      "address": "ns=2;s=Zone1.Temp",
      "dataType": "float",
      "enabled": true
    }
  ]
}
```

これらは、Gateway の API が取るのと同じデバイスとタグの形で、同じルールで確認されます。デバイスには HotLoop が知っているプロトコルが必要で、タグには存在するデバイスが必要です。さらに Relay は、手で編集したファイルが起こす 2 つの間違いを捕まえます。データベースなら捕まえていたはずのものです。2 回宣言されたデバイス ID と、宣言されたことのないデバイスを指すタグを、拒否します。

Relay は、起動時と、プッシュがクリアされたときに、ローカルのファイルを読みます。変更したら Relay を再起動してください。Gateway からプッシュされたデバイスファイルは、その場で適用されます。存在する間は、ローカルのファイルより優先されます。

ファイルには、MQTT ブローカーの `discovery` リストも持たせられます。Relay は、名乗り出るデバイスのために、読み取り専用でそれらを待ち受けます。形式は[リファレンス](/ja/relay/reference/)にあります。

デバイスの `config` ブロックには、OPC UA の `username` と `password` のような認証情報を入れられます。それらは、そのファイルに平文で入ります。Relay には、それを隠せる API がないので、ファイルの置き場所が大切です。以下の 2 つの方法は、どちらもそれに対応しています。

## Helmでクラスターに導入する

```bash
helm repo add hotloop https://hotloop.io/hotloop
helm repo update
helm install press-line-3 hotloop/hotloop-relay \
  --version {{hotloop}} --namespace hotloop --create-namespace \
  --set edgePublish.broker=tcp://gateway.plant.local:1883 \
  --set edgePublish.group=Plant1 \
  --set edgePublish.node=press-line-3 \
  -f devices.yaml
```

`edgePublish.broker` と `edgePublish.group` を設定してください。チャートは、これがないとレンダリングを拒否します。`edgePublish.node` も設定してください。空のままだと、ポッドのホスト名になり、Deployment がポッドを置き換えるたびに変わります。次のノードのドレイン後に、Gateway のフリートと、上流のすべての Sparkplug ホストが、新しいエッジノードを見ることになります。登録したものはオフラインに見えます。

ブローカーのパスワードは `edgePublish.password` に入れるか、`edgePublish.existingSecret` に `password` キーを持つ Secret の名前を指定します。ブローカーが TLS を使う場合は `edgePublish.tls` をオンにしてください。

`devices.yaml` には、デバイスファイルと同じ 2 つのリストが `devices:` と `tags:` の下に入ります。

```yaml
devices:
  - id: press-01
    name: Press 1
    protocol: opcua
    address: "opc.tcp://press-01.local:4840"
    enabled: true
    pollIntervalMs: 1000
tags:
  - deviceId: press-01
    name: Zone1_Temp
    address: "ns=2;s=Zone1.Temp"
    dataType: float
    enabled: true
```

これらは ConfigMap と Helm のリリース記録に入ります。名前空間で ConfigMap を読める人は、誰でも読めます。デバイスにパスワードがあるなら、デバイスファイル全体を、キー `devices.json` で Secret に入れてください。代わりにその Secret の名前を指定します。Secret は ConfigMap の代わりにマウントされ、`devices` と `tags` は無視されます。

```bash
kubectl -n hotloop create secret generic press-devices --from-file=devices.json
helm upgrade press-line-3 hotloop/hotloop-relay --version {{hotloop}} \
  --reset-then-reuse-values --set devicesSecret=press-devices
```

`--reset-then-reuse-values` を使い、`--reuse-values` は使わないでください。後者は、リリースがすでに持つ値を再生し、新しいチャートが加えた既定値を飛ばします。4.16.0 でインストールした Relay では、`pushedDevicesFile` が落ちます。すると、プッシュは読み取り専用のマウントで死ぬ状態に戻り、何も失敗を知らせません。

そのあと、インストールの注意書きが、デバイスが設定されていないと警告します。それは、空のままにしたチャートの `devices` リストを数えています。代わりに `/status` を確認してください。

```bash
kubectl -n hotloop logs deploy/press-line-3
kubectl -n hotloop port-forward svc/press-line-3 8081:8081
curl localhost:8081/status
```

### 転送キューとそのボリューム

転送キューは専用のPVCにあり、既定は256Mi(`persistence.size`)なので、バッファされた値は、ポッドが移動しても残ります。同じボリュームが、`/data/opcua-client-pki`にOPC UAクライアント証明書とその信頼ストアを保持します。そのため、セキュアなサーバーは再起動のたびにではなく、1回だけRelayを信頼します。

`edgePublish.queueMaxBytes` の既定は 64 MiB(`67108864`)で、以前は `0`、つまり無制限でした。上限を超えると、最も古い読み取り値が落とされ、数えられます。それは約 248,000 件の読み取り値で、毎秒 2,000 件なら約 2 分です。ご自身の速度から決めてください。読み取り値は、短いタグ名で約 240 バイトで、Edge 4.21.1 の同じキューで測りました。`persistence.size` を十分に下回らせてください。`0` にすると、再び無制限です。ブローカーの停止が十分に長いと、古い読み取り値を落とす代わりに、ボリュームが埋まります。ボリュームが満杯になるのは、最初の障害に重なる 2 つ目の障害で、インストールの注意書きもそう伝えます。`--reuse-values` でアップグレードした Relay は、持っていた値のままです。

4.17.0 から `persistence.enabled=false` で動かせます(4.16.0 では起動時に Relay が死にました)。その場合、Relay は `/data` に、`persistence.size` を上限とする emptyDir を使います。ポッドが置き換わるたびに、転送キューと、そこに溜まったすべての読み取り値が失われます。ノードのドレイン、退避、`kubectl delete pod`、ポッドを入れ替える `helm upgrade` は、どれもポッドを置き換えます。置き換わると、プッシュされたデバイスファイルも失われるので、Relay はチャートの `devices` に戻ります。OPC UA クライアント証明書も失われるので、保護されたすべてのサーバーが、Relay を最初から信頼し直します。インストールの注意書きが、その警告を出します。試用には向き、読み取り値が大切な Relay は PVC を保ちます。

プッシュされたデバイスファイルは、同じボリュームの `/data/pushed-devices.json`(チャートの値の `pushedDevicesFile`)にあります。存在する間は、チャートの `devices` より優先されます。それは、再起動、再スケジュール、`devices` を変える `helm upgrade` をまたいで続きます。Relay は、どのファイルから起動したかをログに出します。チャートの一覧に戻すには、Relay が接続されている間にプッシュをクリアします。Gateway に `DELETE /api/fleet/{id}/config` を送ります。その場でチャートの一覧に切り替わります。プッシュも、再起動なしでその場で適用されます。

## Podman Quadletで機器に導入する

クラスターの外にある低価格の機器や産業用PCには、Quadletを使います。コンテナを本物のsystemdサービスにします。サービスは誰もログインしていなくても起動時に立ち上がり、停止すれば再起動し、ログはジャーナルに残ります。このユニットはPodman 4.9.3で動かし、そのキーはPodman 5.8.6の`quadlet`バイナリで確認しました。Debian BookwormにはQuadletのないPodman 4.3が付属するので、Trixie以降を使ってください。

ユニットとそのデータボリュームは、HotLoop リポジトリの `deploy/quadlet/` に `devices.example.json` と並んでいます。まずディレクトリを作成します。

```bash
sudo mkdir -p /etc/containers/systemd /etc/relay
```

これを `/etc/containers/systemd/relay.container` として保存し、このマシン用にブローカー、グループ、ノードを変更します。

```ini
[Unit]
Description=HotLoop Relay
Documentation=https://hotloop.io/docs/relay/reference/
After=network-online.target
Wants=network-online.target

[Container]
# Every box tracks :stable, so this line never needs editing.
Image=ghcr.io/hotloop-io/hotloop-relay:stable
AutoUpdate=registry
ContainerName=relay

# The image has no shell or curl, so the binary asks itself. A JSON array,
# not a string, because a string runs through /bin/sh -c and there isn't one.
HealthCmd=["/relay", "--healthcheck"]
HealthInterval=10s
HealthRetries=3
HealthStartPeriod=20s
Notify=healthy
# Podman 4.9 reads Notify=healthy as plain true. Without this line a broken
# release is not rolled back there.
PodmanArgs=--sdnotify=healthy

# The image digest, written by the ExecStartPre below, for the Gateway's fleet list.
EnvironmentFile=/run/relay/relay.env

Environment=HOTLOOP_EDGE_PUBLISH_BROKER=tcp://gateway.example.local:1883
Environment=HOTLOOP_EDGE_PUBLISH_GROUP=Plant1
Environment=HOTLOOP_EDGE_PUBLISH_NODE=press-line-3
# The outage queue's limit, 64 MiB.
Environment=HOTLOOP_EDGE_PUBLISH_QUEUE_MAX_BYTES=67108864
Environment=HOTLOOP_RELAY_DEVICES_FILE=/etc/relay/devices.json
# Where a pushed device file lands, instead of failing on the read-only
# mount below. It wins over the file above for as long as it exists.
Environment=HOTLOOP_RELAY_PUSHED_FILE=/data/pushed-devices.json
Environment=HOTLOOP_LOG_LEVEL=info

# Delete this line if the broker takes anonymous connections.
Secret=relay-broker-password,type=env,target=HOTLOOP_EDGE_PUBLISH_PASSWORD

Volume=/etc/relay/devices.json:/etc/relay/devices.json:ro,Z
Volume=relay-data.volume:/data

# Only reachable from this host, so /status needs no auth.
PublishPort=127.0.0.1:8081:8081

User=65532:65532
ReadOnly=true
Tmpfs=/tmp
NoNewPrivileges=true
DropCapability=all

[Service]
Restart=always
RestartSec=5
# Exit status 75 is a relay stopping because an operator approved an update.
SuccessExitStatus=75

RuntimeDirectory=relay
ExecStartPre=/bin/sh -c '/usr/bin/podman image exists ghcr.io/hotloop-io/hotloop-relay:stable || /usr/bin/podman pull ghcr.io/hotloop-io/hotloop-relay:stable'
ExecStartPre=/bin/sh -c 'echo HOTLOOP_IMAGE_DIGEST=$$(/usr/bin/podman image inspect --format "{{.Digest}}" ghcr.io/hotloop-io/hotloop-relay:stable) > /run/relay/relay.env'

# A bad image fails three healthchecks in about a minute, and then it is rolled back.
TimeoutStartSec=120

[Install]
WantedBy=multi-user.target
```

そして、これを `/etc/containers/systemd/relay-data.volume` として置きます。転送キューと、プッシュされたデバイスファイルを保持します。名前つきボリュームなので、`podman system prune` をまたいで残ります。所有者は、chown なしで、コンテナの非 root ユーザーに合います。

```ini
[Volume]
```

デバイスファイルを `/etc/relay/devices.json` に置いてから、次を実行します。

```bash
printf '%s' 'your-broker-password' | \
  sudo podman secret create relay-broker-password -
sudo systemctl daemon-reload
sudo systemctl start relay.service
sudo systemctl status relay.service
curl localhost:8081/status
```

ブローカーが匿名接続を受け付けるなら、シークレットを省いて`Secret=`の行を削除してください。隔離されたOTネットワークに向いています。デバイスファイルのマウントの`:Z`はSELinux用で、ない環境でも害はありません。

ボックスからデバイスを変えるには、ファイルを編集して `sudo systemctl restart relay.service` を実行します。Gateway からプッシュされたデバイスファイルには、それは要りません。その場で適用されるからです。プッシュがある間は、それが Relay の動かすもので、起動元です。ローカルのファイルへの編集は、Gateway で `DELETE /api/fleet/{id}/config` でプッシュをクリアしてから有効になります。何かおかしいときは、まず `sudo journalctl -u relay.service` を見てください。Relay は、どのファイルを使っているか、デバイスファイルやプッシュをなぜ拒否したかを伝えます。それを読むほうが、JSON を疑うより早く済みます。

### Podmanに、Relayの更新と不良イメージのロールバックを任せる

ユニットは `:stable` に追従し、タイマーがオンになれば Podman が更新します。

```bash
sudo systemctl enable --now podman-auto-update.timer
```

タイマーが動くと、Podman は `:stable` を取得し、ダイジェストが変わっていれば、新しいイメージでユニットを再起動します。Relay 自身のヘルスチェックが通るまで、ユニットは起動した扱いになりません。新しいイメージが通らなければ、Podman は前のものに戻して、それを起動します。起動できないリリースが 1 台のボックスに与えるのは数分で、Relay は止まったままになりません。転送キューとプッシュされたデバイスファイルはデータボリュームにあり、新しいイメージは触れません。Gateway のフリート一覧は、各 Relay のバージョンとイメージのダイジェストを示し、変わったときにログを 1 行残します。

Podman は、動くときに、このマシン上のラベル付きコンテナをすべて更新します。このコンテナだけではありません。いつかを人に決めさせたいサイトには、`deploy/quadlet/` に 2 つのオプトインがあります。`relay-hold.conf` は、Gateway の管理者が `POST /api/fleet/{id}/update` で承認するまで、更新を保留します。マシン全体でタイマーをオフにする必要があります。`update-window.conf` は、日曜 03:00 のような時間帯にだけ、タイマーを動かします。Gateway は、各 Relay が今動かしているものを一覧にします。保留は、実際の更新を 30 秒保留し、そのあと承認で取り込む形で試しました。リファレンスページの[Relay の更新](/ja/relay/reference/#relay-の更新)に、できることとできないことのすべてがあります。

## 1つのGatewayからすべてのRelayを管理する

Fleet management は Gateway で既定でオンです。`HOTLOOP_FLEET_BROKER` がなければ、Gateway 自身の組み込みブローカーで待ち受けます。Gateway を指す Relay は、何も設定しなくても現れます。別のブローカーを使うには、`HOTLOOP_FLEET_BROKER` を、Relay が発行するブローカーに向けます。必要なら `HOTLOOP_FLEET_USER`、`HOTLOOP_FLEET_PASSWORD`、`HOTLOOP_FLEET_TLS` を加えます。Gateway のチャートには独自のフリートの値がないので、`extraEnv` に入れます。

```yaml
extraEnv:
  - name: HOTLOOP_FLEET_ENABLED
    value: "true"
  - name: HOTLOOP_FLEET_BROKER
    value: tcp://gateway.plant.local:1883
```

次に、各Relayをグループとノードで登録します。ブローカーに現れたRelayは、登録するとフリートの一員になります。`fleet.write`を持つユーザーとして、次を`/api/fleet`に`POST`します。

```json
{
  "id": "press-line-3",
  "name": "Press line 3",
  "group": "Plant1",
  "nodeId": "press-line-3",
  "statusUrl": "http://press-line-3.hotloop.svc:8081"
}
```

`statusUrl`は任意です。なければ、Gatewayはbirthとdeathからオンラインとオフラインを知ります。あれば、Gatewayは、キューの深さとデバイス数のためにRelayの`/status`もポーリングします。届かないRelayは、健全なゼロではなく、到達不能として表示されます。上のQuadletユニットは8081を`127.0.0.1`に公開します。別の機器のGatewayが`/status`に届くよう`PublishPort=`を変えると、そのネットワーク上の誰でも届くようになります。

それ以降、Gateway は Relay を追跡します。`POST /api/fleet/{id}/rebirth`、`POST /api/fleet/{id}/restart`、`POST /api/fleet/{id}/update`、`POST /api/fleet/{id}/config` を送れます。最後のものがプッシュで、4.17.0 から使え、4.18.10 からその場で適用されます。`DELETE /api/fleet/{id}/config` はプッシュをクリアし、Relay はその場でローカルのファイルに戻ります。これらすべてを、API と MCP で操作します。どれかに頼る前に、ブローカーの ACL を絞ってください。コマンドとデバイスファイルを発行できるのは、Gateway だけにします。[概要](/ja/relay/overview/#誰が命令できるか)に、その理由があります。

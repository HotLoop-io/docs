---
title: "Relay の Helm・Quadlet 導入"
description: "HotLoop Relay を、クラスターでは Helm で、低価格のボックスや産業用 PC では Podman Quadlet の systemd サービスとして動かします。ユニットファイルを全文掲載。"
sidebar:
  label: "インストール"
---

## 稼働中の Edge Relay を上げる

Edge Relay は HotLoop Relay になりました。すでに動いているインストールはそのまま動きます。イメージ `ghcr.io/hotloop-io/hotloop-edge-relay` は `:stable` を含めて同じイメージです。Pod のセレクタを変えないため、既存の Helm リリースはチャート `hotloop-edge-relay` でアップグレードします。新規のインストールは `hotloop-relay` を使います。`/edge-relay` は `/relay` と同じバイナリで、対応する `HOTLOOP_RELAY_*` が未設定のとき `HOTLOOP_EDGE_RELAY_*` を読みます。Quadlet ファイル `edge-relay.container` は引き続き `edge-relay.service` をインストールします。`relay.container` と並べてインストールしないでください。設定トピック `hotloop/edge-relay-config/<group>/<node>` は変わりません。

サポートする方法は 2 つで、どちらもコンテナで、起動時に立ち上がり、落ちたら再起動します。クラスターでは Helm チャート、クラスターのないマシンでは Podman Quadlet ユニットです。SSH セッションから実行するだけの `podman run` はそのどちらでもありません。誰かがログアウトしてコンテナが一緒に消えると、エッジのマシンは静かに転送をやめ、ヒストリアンに穴が空くまで誰も気づきません。Docker を使う方法もありません。

どちらの方法でも、リレーには 2 つのものが必要です。発行先のブローカーと、Sparkplug のグループ id です。イメージはログインなしで取得できます。

:::note[4.17.0 または 4.16.0 から移行する場合]
4.17.0 以降は、チャートを `--reset-then-reuse-values` でアップグレードしてください。Quadlet を使っている場合は、4.17.0 に固定せず `:stable` に追従する新しい `relay.container` を使います。リレーに関する部分は[4.17.0 からのアップグレード](/ja/gateway/upgrading/#relay-と-quadlet)にあります。4.16.0 のリレーは、以下のどちらの導入方法でも、プッシュされたデバイスファイルを受け取れませんでした。Gateway は `config pushed` と表示するのに、プッシュは読み取り専用のマウントで失敗し、`persistence.enabled=false` は起動すらしませんでした。4.17.0 で両方を修正しており、初回起動時にブローカーが返すことのある古いプッシュを含むその部分は、[4.16.0 からのアップグレード](/ja/gateway/upgrading/#relay)にあります。
:::

## デバイスファイル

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

これは Gateway の API が受け付けるのと同じデバイスとタグの形で、同じルールで検査されます。デバイスには HotLoop が知っているプロトコルが必要で、タグには存在するデバイスが必要です。さらにリレーは、2 回宣言されたデバイス id と、一度も宣言されていないデバイスを指すタグを拒否します。手で編集したファイルが犯すこの 2 つの誤りは、データベースなら代わりに見つけてくれたはずのものです。

ローカルファイルは起動時と、プッシュが消去されたときに読み込まれます。変更したらリレーを再起動してください。Gateway からプッシュされたデバイスファイルが、すぐに反映されるもので、存在する間はこのファイルより優先されます。

このファイルには、自分から名乗り出るデバイスを探すためにリレーが待ち受ける MQTT ブローカーの `discovery` リストも入れられます。読み取り専用です。形式は[リファレンス](/ja/relay/reference/)にあります。

デバイスの `config` ブロックには、OPC UA の `username` と `password` のような認証情報を入れられます。これらはそのファイルに平文で置かれ、リレーにはそれを隠す API がないため、ファイルをどこに置くかが重要です。以下の 2 つの方法のどちらでもこれに対処しています。

## Helm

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

`edgePublish.broker` と `edgePublish.group` は必須で、なければチャートはレンダリングを拒否します。`edgePublish.node` も設定してください。空のままだと Pod のホスト名になり、Deployment の Pod は置き換えのたびに新しい名前になります。次のノードのドレインの後、Gateway のフリートと上流のすべての Sparkplug ホストは真新しいエッジノードを目にし、登録したノードはオフラインと表示されます。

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

これらは ConfigMap と Helm リリース記録に残り、名前空間で ConfigMap を読める人なら誰でも読めます。デバイスにパスワードがある場合は、デバイスファイル全体を `devices.json` というキーの Secret に入れ、代わりにそれを指定してください。Secret が ConfigMap の代わりにマウントされ、`devices` と `tags` は無視されます。

```bash
kubectl -n hotloop create secret generic press-devices --from-file=devices.json
helm upgrade press-line-3 hotloop/hotloop-relay --version {{hotloop}} \
  --reset-then-reuse-values --set devicesSecret=press-devices
```

`--reuse-values` ではなく `--reset-then-reuse-values` です。通常のものは、リリースがすでに持っている値をそのまま適用し、新しいチャートが追加したデフォルトを飛ばします。4.16.0 でインストールしたリレーでこれを実行すると `pushedDevicesFile` が失われ、プッシュが再び読み取り専用のマウントで失敗しますが、何も失敗せず、知らせてもくれません。

その後、インストールのメモは、デバイスが設定されていないと警告します。空のままにしたチャートの `devices` リストを数えているからです。代わりに `/status` を確認してください。

```bash
kubectl -n hotloop logs deploy/press-line-3
kubectl -n hotloop port-forward svc/press-line-3 8081:8081
curl localhost:8081/status
```

### 転送キューとそのボリューム

転送キューは専用の PVC にあり、デフォルトは 256Mi(`persistence.size`)なので、Pod が移動してもバッファされた値は残ります。同じボリュームには OPC UA クライアント証明書とその信頼ストアが `/data/opcua-client-pki` に保存されるため、セキュアなサーバーは再起動のたびにではなく、1 回だけリレーを信頼すれば済みます。

`edgePublish.queueMaxBytes` のデフォルトは 64 MiB(`67108864`)で、以前は無制限の `0` でした。上限を超えると、最も古い値が破棄されて数えられます。これは約 248,000 件で、毎秒 2,000 件なら約 2 分に当たるので、実際の速度からサイズを決めてください。短いタグ名で 1 件あたり約 240 バイトで(Edge 4.21.1 の同じキューで測定)、`persistence.size` よりも十分小さくしておきます。`0` にすると再び無制限になり、ブローカーの障害が十分に長ければ古い値を破棄する代わりにボリュームが満杯になります。満杯のボリュームは 1 つ目の障害の上に重なる 2 つ目の障害で、インストールのメモもそう述べています。`--reuse-values` でアップグレードしたリレーは、それまでの値を保ちます。

`persistence.enabled=false` は 4.17.0 から起動します(4.16.0 では起動時にリレーが落ちました)。`/data` に `persistence.size` で上限を付けた emptyDir ができます。選ぶ前にその代償を知っておいてください。Pod が置き換えられるたび(ノードのドレイン、退避、`kubectl delete pod`、Pod をロールする `helm upgrade`)に、転送キューとそこにバッファされたすべての値、プッシュされたデバイスファイル(リレーは静かにチャートの `devices` に戻ります)、OPC UA クライアント証明書を失い、すべてのセキュアなサーバーがリレーをもう一度信頼する必要があります。インストールのメモはその警告を表示します。試用なら問題ありません。値が重要なリレーなら、PVC を残してください。

プッシュされたデバイスファイルは同じボリュームの `/data/pushed-devices.json`(チャートの値の `pushedDevicesFile`)にあり、存在する間は、再起動、再スケジュール、`devices` を変える `helm upgrade` をまたいで、チャートの `devices` より優先されます。リレーはどのファイルから起動したかをログに出します。チャートのリストに戻すには、リレーが接続されている間に Gateway で `DELETE /api/fleet/{id}/config` を実行してプッシュを消去すると、その場でチャートのリストに切り替わります。プッシュは再起動なしですぐに反映もされます。

## Quadlet

クラスターの外にある Pi や産業用 PC 向けです。Quadlet はコンテナを本物の systemd サービスにします。誰もログインしていなくても起動時に立ち上がり、落ちたら再起動し、ジャーナルにログを出します。このユニットは Podman 4.9.3 で実行し、キーは Podman 5.8.6 の `quadlet` バイナリで確認しました。Raspberry Pi OS Bookworm には Quadlet が全くない 4.3 が入っているので、Trixie 以降を使ってください。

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

そしてこれを `/etc/containers/systemd/relay-data.volume` として保存します。転送キューとプッシュされたデバイスファイルを保持します。`podman system prune` を生き延びるように、また chown なしで所有者がコンテナの非 root ユーザーと一致するように、名前付きボリュームにしています。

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

ブローカーが匿名接続を受け付けますか。それならシークレットを省き、`Secret=` の行を削除してください。隔離された OT ネットワークではそれは回避すべき誤りではなく、本物の構成です。デバイスファイルのマウントの `:Z` は SELinux 用で、SELinux のないディストリビューションでは無害です。

マシンからデバイスを変更するには、ファイルを編集してから `sudo systemctl restart relay.service` を実行します。Gateway からプッシュされたデバイスファイルには、そのどれも不要です。すぐに反映されるからです。プッシュがある間は、それがリレーの実行と起動の基準なので、Gateway で `DELETE /api/fleet/{id}/config` を実行してプッシュを消去するまで、ローカルファイルの編集は何も変えません。何かおかしいと思ったら、まず `sudo journalctl -u relay.service` を見てください。リレーはどのファイルを使っているか、デバイスファイルやプッシュをなぜ拒否したかを伝えます。それを読むほうが、自分の JSON を疑うより早く済みます。

### アップデート

ユニットは `:stable` に追従し、タイマーがオンになれば Podman が更新します。

```bash
sudo systemctl enable --now podman-auto-update.timer
```

タイマーが発火すると、Podman は `:stable` を取得し、ダイジェストが変わっていれば新しいイメージでユニットを再起動します。リレー自身のヘルスチェックが通るまでユニットは起動したとみなされないので、新しいイメージが通らなければ、Podman は前のイメージに戻して起動します。起動できないリリースの代償は 1 台で数分で、ダウンしたままのリレーにはなりません。転送キューとプッシュされたデバイスファイルは、新しいイメージが触れないデータボリュームにあります。Gateway のフリート一覧には各リレーのバージョンとイメージのダイジェストが表示され、変わるとログに 1 行残ります。

Podman は実行時に、このコンテナだけでなく、マシン上のラベル付きコンテナをすべて更新します。いつ更新するかを人が決めたいサイトには、どちらも `deploy/quadlet/` にある 2 つの選択肢があります。`relay-hold.conf` は、Gateway の管理者が `POST /api/fleet/{id}/update` で承認するまで更新を保留し、マシン全体でタイマーをオフにする必要があります。`update-window.conf` は、日曜 03:00 のような時間帯にだけタイマーを発火させます。Gateway は更新が待機中であることは伝えられず、各リレーがいま何を実行しているかだけを伝えます。保留は、実際の更新を 30 秒保留してから承認で適用する形で実行して確かめており、できることとできないことのすべては、リファレンスページの[リレーの更新](/ja/relay/reference/#relay-の更新)にあります。

## その次に: Gateway から管理する

フリート管理は、オンにするまで Gateway ではオフです。リレーのない Gateway には指し示すブローカーがないからです。`HOTLOOP_FLEET_ENABLED` を `true` にし、リレーが発行するのと同じブローカーを `HOTLOOP_FLEET_BROKER` に指定します。必要なら `HOTLOOP_FLEET_USER`、`HOTLOOP_FLEET_PASSWORD`、`HOTLOOP_FLEET_TLS` も指定します。Gateway のチャートにはフリート専用の値がないので、`extraEnv` に入れます。

```yaml
extraEnv:
  - name: HOTLOOP_FLEET_ENABLED
    value: "true"
  - name: HOTLOOP_FLEET_BROKER
    value: tcp://gateway.plant.local:1883
```

次に、各リレーをグループとノードで登録します。ブローカーにただ現れたリレーは、誰かがそう言うまでフリートのメンバーではありません。`Fleet.write` を持つユーザーとして、これを `/api/fleet` に `POST` します。

```json
{
  "id": "press-line-3",
  "name": "Press line 3",
  "group": "Plant1",
  "nodeId": "press-line-3",
  "statusUrl": "http://press-line-3.hotloop.svc:8081"
}
```

`statusUrl` は省略できます。なければ、Gateway は誕生と死亡のメッセージからオンラインかオフラインかを知ります。あれば、Gateway はリレーの `/status` もポーリングしてキューの深さとデバイス数を取得し、届かないリレーは健全なゼロではなく到達不能として表示されます。上の Quadlet ユニットは 8081 を `127.0.0.1` にしか公開しないので、別のマシンの Gateway は `PublishPort=` を変更するまで `/status` に届かず、変更すればそのネットワークの誰からも届くようになります。

それ以降、Gateway はリレーを追跡し、`POST /api/fleet/{id}/rebirth`、`POST /api/fleet/{id}/restart`、`POST /api/fleet/{id}/update`、`POST /api/fleet/{id}/config` を送れます。最後のものがプッシュで、4.17.0 から届き、4.16.0 では一度も届かず、4.18.10 からすぐに反映されます。`DELETE /api/fleet/{id}/config` はプッシュを消去し、リレーはその場でローカルファイルに戻ります。これらはすべて API と MCP で、Gateway の UI にフリート画面はありません。これらのどれかに頼る前に、Gateway だけがコマンドとデバイスファイルを発行できるよう、ブローカーの ACL を固めてください。理由は[概要](/ja/relay/overview/#誰が命令できるか)に書かれています。

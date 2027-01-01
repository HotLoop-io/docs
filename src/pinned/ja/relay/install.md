---
title: "HotLoop Relayの導入"
description: "クラスターではHelmで、低価格の機器や産業用PCではPodman QuadletでHotLoop Relayを動かします。ユニットファイル付きです。"
sidebar:
  label: "インストール"
---

2つの導入方法が、アップリンクが切れても機械の値を転送し続けます。HotLoop Relayは、クラスターではHelmチャートから、クラスターのない機器ではPodman Quadletユニットから動きます。どちらも起動時に立ち上がり、停止すれば再起動します。SSHセッションからの単純な`podman run`は、Relayを手早く試す方法です。誰かがログアウトするとコンテナもセッションとともに消え、ヒストリアンには誰も気づかない穴が残るので、重要なRelayにはHelmかQuadletを使ってください。

どちらの方法でも、Relayに必要なものは2つです。発行先のブローカーと、Sparkplugのグループidです。イメージはログインなしで取得できます。

## 既存のEdge Relayをそのままアップグレードする

Edge RelayはHotLoop Relayになりました。すでに動いている導入は動き続けます。イメージ`ghcr.io/hotloop-io/hotloop-edge-relay`は、`:stable`を含めて同じイメージです。ポッドのセレクターが変わらないよう、既存のHelmリリースはチャート`hotloop-edge-relay`でアップグレードしてください。新規導入は`hotloop-relay`を使います。`/edge-relay`バイナリは`/relay`と同じファイルです。`HOTLOOP_RELAY_*`が未設定のとき、`HOTLOOP_EDGE_RELAY_*`が読まれます。Quadletファイル`edge-relay.container`は、今も`edge-relay.service`を導入します。`edge-relay.container`と`relay.container`のどちらか1つだけを導入してください。設定トピック`hotloop/edge-relay-config/<group>/<node>`は変わりません。

:::note[4.17.0 または 4.16.0 から移行する場合]
チャートは`--reset-then-reuse-values`でアップグレードし、Quadletを使う方は、リリースを固定せず`:stable`に追従する新しい`relay.container`を使ってください。[4.18.10からのアップグレード](/ja/gateway/upgrading/#quadlet-と-relay)にRelayの部分があります。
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

これらはGatewayのAPIが受け付けるのと同じデバイスとタグの形で、同じルールで検査されます。デバイスにはHotLoopが知っているプロトコルが必要で、タグには存在するデバイスが必要です。加えて、Relayは手で編集したファイルが起こしがちな、データベースなら捕まえていた2つの間違いを捕まえます。2回宣言されたデバイスidと、宣言されたことのないデバイスを指すタグを拒否します。

Relayは起動時と、プッシュが解除されたときにローカルファイルを読むので、変更したらRelayを再起動してください。Gatewayからプッシュされたデバイスファイルが即時に適用されるもので、存在する間はローカルファイルより優先されます。

ファイルには、自ら名乗り出るデバイスを探すためにRelayが待ち受けるMQTTブローカーの`discovery`リストも入れられます。読み取り専用です。形式は[リファレンス](/ja/relay/reference/)にあります。

デバイスの`config`ブロックには、OPC UAの`username`と`password`のような認証情報を入れられます。それらはそのファイルに平文で置かれ、Relayにはそれを隠すAPIがないので、ファイルをどこに置くかが重要です。下の2つの方法はどちらもそれに対応しています。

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

`edgePublish.broker`と`edgePublish.group`を設定してください。チャートはこれらがないとレンダリングを拒否します。`edgePublish.node`も設定してください。空のままだとポッドのホスト名になり、Deploymentのポッドは置き換えられるたびに新しい名前になります。次のノードのドレインのあと、Gatewayのフリートと上流のすべてのSparkplugホストには、まったく新しいエッジノードに見え、登録したノードはオフラインに見えます。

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

これらはConfigMapとHelmのリリース記録に残ります。ネームスペースのConfigMapを読める人なら誰でも読めます。デバイスにパスワードがある場合は、デバイスファイル全体をキー`devices.json`でSecretに入れ、その名前を指定してください。SecretはConfigMapの代わりにマウントされ、`devices`と`tags`は無視されます。

```bash
kubectl -n hotloop create secret generic press-devices --from-file=devices.json
helm upgrade press-line-3 hotloop/hotloop-relay --version {{hotloop}} \
  --reset-then-reuse-values --set devicesSecret=press-devices
```

`--reuse-values`は使わず、`--reset-then-reuse-values`を使ってください。通常のものは、リリースがすでに持つ値をそのまま再適用し、新しいチャートが追加した既定値を飛ばします。4.16.0で導入したRelayでは`pushedDevicesFile`が落ち、プッシュがまた読み取り専用マウントで失敗し、知らせる失敗は何も出ません。

導入メモは、そのあとデバイスが設定されていないと警告します。空のままにしたチャートの`devices`リストを数えているからです。代わりに`/status`を確認してください。

```bash
kubectl -n hotloop logs deploy/press-line-3
kubectl -n hotloop port-forward svc/press-line-3 8081:8081
curl localhost:8081/status
```

### 転送キューとそのボリューム

転送キューは専用のPVCにあり、既定は256Mi(`persistence.size`)なので、バッファされた値は、ポッドが移動しても残ります。同じボリュームが、`/data/opcua-client-pki`にOPC UAクライアント証明書とその信頼ストアを保持します。そのため、セキュアなサーバーは再起動のたびにではなく、1回だけRelayを信頼します。

`edgePublish.queueMaxBytes`は既定で64 MiB(`67108864`)で、以前は無制限の`0`でした。上限を超えると、最も古い値が破棄されて数えられます。約248,000個の値で、毎秒2,000個なら約2分なので、ご自身の速度から見積もってください。短いタグ名で1つの値は約240バイト(Edge 4.21.1の同じキューで測定)で、`persistence.size`より十分小さくします。`0`にすると再び無制限になり、十分に長いブローカー停止は、古い値を捨てる代わりにボリュームを満たします。満杯のボリュームは最初の停止に重なる2つ目の停止で、導入メモがそう伝えます。`--reuse-values`でアップグレードしたRelayは、持っていた値を保ちます。

4.17.0から`persistence.enabled=false`で動かせます(4.16.0では起動時にRelayが落ちました)。その場合Relayは、`persistence.size`で上限を決めた`/data`のemptyDirを使います。ポッドが置き換わるたびに、転送キューとそこにバッファされたすべての値が失われます。ノードのドレイン、エビクション、`kubectl delete pod`、ポッドを入れ替える`helm upgrade`はどれも置き換えにあたります。置き換わったポッドは、プッシュされたデバイスファイルも失うため、Relayはチャートの`devices`に戻り、OPC UAクライアント証明書も失うため、すべてのセキュアなサーバーがRelayを一から信頼し直します。導入メモがこの警告を表示します。試用には十分で、値が重要なRelayにはPVCを保ってください。

プッシュされたデバイスファイルは、同じボリュームの`/data/pushed-devices.json`(チャート値の`pushedDevicesFile`)にあります。存在する間は、再起動、再スケジュール、`devices`を変える`helm upgrade`を経ても、チャートの`devices`より優先されます。Relayは、どのファイルから起動したかをログに出します。チャートのリストに戻すには、Relayが接続している間にGatewayで`DELETE /api/fleet/{id}/config`を実行してプッシュを解除すると、その場でチャートのリストに切り替わります。プッシュは再起動なしで即時にも適用されます。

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

ブローカーが匿名接続を受け付けるなら、シークレットを省いて`Secret=`の行を削除してください。隔離されたOTネットワークに向いています。デバイスファイルのマウントの`:Z`はSELinux用で、ない環境でも害はありません。

機器の側でデバイスを変えるには、ファイルを編集して`sudo systemctl restart relay.service`を実行します。Gatewayからプッシュしたデバイスファイルは、即時に適用されるため、そのような作業は不要です。プッシュがある間は、それがRelayの実行と起動の対象なので、ローカルファイルの編集は、Gatewayで`DELETE /api/fleet/{id}/config`を実行してプッシュを解除したあとに有効になります。おかしいと思ったら、何よりも先に`sudo journalctl -u relay.service`を見てください。Relayは、どのファイルを使っているか、デバイスファイルやプッシュをなぜ拒否したかを伝え、それを読むほうが、JSONを疑うより早く済みます。

### Podmanに、Relayの更新と不良イメージのロールバックを任せる

ユニットは `:stable` に追従し、タイマーがオンになれば Podman が更新します。

```bash
sudo systemctl enable --now podman-auto-update.timer
```

タイマーが動くと、Podmanは`:stable`を取得し、ダイジェストが変わっていれば、新しいイメージでユニットを再起動します。Relay自身のヘルスチェックが通るまでユニットは起動済みとみなされないので、新しいイメージが通らなければ、Podmanは前のイメージを戻して起動します。起動できないリリースは、機器1台で数分を失うだけで、Relayは止まったままにはなりません。転送キューとプッシュされたデバイスファイルはデータボリュームにあり、新しいイメージは触れません。Gatewayのフリート一覧は、各Relayのバージョンとイメージダイジェストを表示し、変わると1行をログに出します。

Podmanは動くとき、その機械のラベル付きコンテナをすべて更新します。このコンテナだけではありません。人がタイミングを決めたい現場には、どちらも`deploy/quadlet/`にある2つのオプトインがあります。`relay-hold.conf`は、Gatewayの管理者が`POST /api/fleet/{id}/update`で承認するまで更新を保留し、機械全体でタイマーをオフにする必要があります。`update-window.conf`は、日曜03:00のような時間帯にだけタイマーが動くようにします。Gatewayは、各Relayがいま何を動かしているかを一覧します。保留は、実際の更新を30秒間保留してから承認で取り込む形で動かしました。リファレンスページの[Relayの更新](/ja/relay/reference/#relay-の更新)に、できることとできないことがすべてあります。

## 1つのGatewayからすべてのRelayを管理する

GatewayではFleet managementが既定でオンです。`HOTLOOP_FLEET_BROKER`がなければ、Gateway自身の組み込みブローカーで待ち受けるので、Gatewayを指すRelayは、何も設定しなくても現れます。別のブローカーを使うには、`HOTLOOP_FLEET_BROKER`をRelayが発行するブローカーに向け、必要なら`HOTLOOP_FLEET_USER`、`HOTLOOP_FLEET_PASSWORD`、`HOTLOOP_FLEET_TLS`も設定します。Gatewayのチャートには専用のフリート値がないので、`extraEnv`に入れます。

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

それ以降、GatewayがRelayを追跡します。`POST /api/fleet/{id}/rebirth`、`POST /api/fleet/{id}/restart`、`POST /api/fleet/{id}/update`、`POST /api/fleet/{id}/config`を送れます。最後のものがプッシュで、4.17.0から使え、4.18.10から即時に適用されます。`DELETE /api/fleet/{id}/config`はプッシュを解除し、Relayはその場でローカルファイルに戻ります。これらはすべてAPIとMCPで操作します。どれかに頼る前に、ブローカーのACLを固めて、Gatewayだけがコマンドとデバイスファイルを発行できるようにしてください。[概要](/ja/relay/overview/#誰が命令できるか)がその理由を説明しています。

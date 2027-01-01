---
title: "Podman と Helm で Flow を導入"
description: "HotLoop Flow を Podman、Quadlet、Helm、またはソースから実行します。ロックされた状態で起動するので、先に管理者パスワードを設定してください。"
sidebar:
  label: "インストール"
---

HotLoop Flow を、1台の機器でもクラスター全体でも、管理者アカウントと認証情報シークレットを設定済みの状態で動かせます。現行版は HotLoop Flow {{flow}} です。`ghcr.io/hotloop-io/hotloop-flow:{{flow}}` として提供され、amd64 と arm64 のイメージがあります(amd64 イメージは 2.8.0 で Podman 表示 45.64 MB でした)。Helm チャートと、自分でビルドできるソースも付属します。

イメージは distroless で、非 root ユーザーとして動作し、シェルを含みません。入り込むべきでない人には足がかりがありません。経路を選んでください。1台なら Podman、サービス化するなら Quadlet、クラスターなら Helm です。

Flow はロックされた状態で起動します。フローがコマンドを実行できるため、管理者アカウントが必要です。フローと一緒に保存されるブローカーとデータベースのパスワードをすべて暗号化する、認証情報シークレットも必要です。以下のどの経路でも両方を設定します。

コンテキストと永続ワイヤーはデータボリューム上の SQLite ファイル `state.db` にあるため、再起動しても残ります。このボリュームは保持してください。チャートで `persistence.enabled` を false にすると、コンテナの再起動には耐えますが、ポッドの入れ替えには耐えません。

## Podman

まずパスワードのハッシュを作ります。イメージにはシェルがないため、ハッシュ化はバイナリ自体のサブコマンドです。8文字未満は拒否されます。

```bash
podman run --rm ghcr.io/hotloop-io/hotloop-flow:{{flow}} hash-password -password 'something-long'
```

次に認証情報のシークレットを作り、1年後にも見つかる場所に保存します。

```bash
openssl rand -hex 32
```

次に実行します。両方の値を一重引用符で囲んでください。bcrypt ハッシュにはドル記号が多く含まれ、そのままだとシェルに消されてしまいます。

```bash
podman run -d --name hotloop-flow -p 1880:1880 -v hotloop-flow-data:/data \
  -e HOTLOOP_FLOW_ADMIN_USER=admin \
  -e HOTLOOP_FLOW_ADMIN_PASSWORD_HASH='<the hash>' \
  -e HOTLOOP_FLOW_CREDENTIAL_SECRET='<the secret>' \
  ghcr.io/hotloop-io/hotloop-flow:{{flow}}
```

`http://localhost:1880/` を開き、`admin` でサインインします。`/health` はプロセスが立ち上がるとバージョンを返し、`/ready` はランタイムが実際に起動したかどうかを返します。

このシークレットは保管してください。Flow がボリュームに暗号化して保存するものは、これでしか読めません。別のシークレットでコンテナを作り直すと、保存済みのブローカーのパスワードはすべて失われます。MQTT の認証が通らなくなるまでは、正常な起動に見えます。

## Quadlet

起動時に立ち上がり、自分で再起動するサービス向けです。Podman 4.4 以降が必要です。シークレットは、自分だけが読めるファイルに置きます。

```bash
mkdir -p ~/.config/hotloop-flow ~/.config/containers/systemd
umask 077
cat > ~/.config/hotloop-flow/hotloop-flow.env <<'EOF'
HOTLOOP_FLOW_ADMIN_USER=admin
HOTLOOP_FLOW_ADMIN_PASSWORD_HASH=<the hash>
HOTLOOP_FLOW_CREDENTIAL_SECRET=<the secret>
EOF
```

次に、コンテナを systemd に記述します。これを `~/.config/containers/systemd/hotloop-flow.container` として保存します。

```ini
[Unit]
Description=HotLoop Flow
After=network-online.target
Wants=network-online.target

[Container]
Image=ghcr.io/hotloop-io/hotloop-flow:{{flow}}
ContainerName=hotloop-flow
PublishPort=1880:1880
Volume=hotloop-flow-data:/data
EnvironmentFile=%h/.config/hotloop-flow/hotloop-flow.env

[Service]
Restart=always

[Install]
WantedBy=default.target
```

```bash
systemctl --user daemon-reload
systemctl --user start hotloop-flow
```

アカウントで lingering を有効にしていれば、ユーザーサービスは起動時に始まり、ログインが終わっても動き続けます: `loginctl enable-linger`。lingering が有効なら、ログアウト後も再起動後も動き続けます。

## Helm

このチャートは k3s を含むどの Kubernetes でも動きます。

```bash
helm repo add hotloop-flow https://hotloop.io/hotloop-flow/
helm install line3-flows hotloop-flow/hotloop-flow
```

チャートは初回インストール時に管理者パスワードと認証情報シークレットを生成します。アップグレードのたびに既存の Secret から両方を読み直すため、保存済みの認証情報は読めたままです。パスワードの読み取り方法はインストールノートに表示されます。上記のリリースの場合:

```bash
kubectl get secret line3-flows-auth -o jsonpath='{.data.admin-password}' | base64 -d
kubectl port-forward svc/line3-flows 1880:8080
```

ユーザーは `admin` です。

1リリースが1インスタンスで、チャートは `replicaCount: 1` に固定し、インスタンスの信頼できる情報源を1つに保ちます。各インスタンスはフローの状態と、ブローカーや PLC への稼働中の接続を保持します。1つの Service の背後に2つのポッドがあると、両方が購読して両方が書き込み、InfluxDB はすべての測定値を2回保存します。増やすには、専用のフローを持つ別のリリースをインストールしてください。2つのリリースで1つの仕事を分担することもでき、リース機構によって一度に1つだけが設備へ書き込めます。[リース付きのウォームスタンバイ](/ja/flow/failover/)がその例です。

小さく動くのも特長です。既定の `resources.preset` は `small` で、CPU 10m とメモリ 64Mi を要求します。Flow のプロセスはアイドル時の常駐メモリが 16.6 MiB だったので、64Mi の余裕があるエッジノードにスケジュールできます。node-red チャートの既定の 512Mi の要求では、そこでは Pending のままになります。

ポッドは読み取り専用のルートファイルシステム上で uid 65532 として動作し、権限昇格はなく、seccomp は `RuntimeDefault`、discovery を含むすべての Linux ケーパビリティが削除されています。

チャートにはネットワークモードが3つあります。

| モード | 得られるもの | ノードあたりのインスタンス数 |
|---|---|---|
| `cluster` | ClusterIP と、クラスタがルーティングするすべて。既定で、レイヤー2が必要でない限りこれが正解です。 | 無制限 |
| `host` | ホストのインターフェース、ARP テーブル、ブロードキャストドメイン。 | 1つ。ポートがノードのものだからです |
| `macvlan` | 対象 VLAN 上の専用の MAC と IP で、PLC のいるセグメントにそのまま置かれます。Multus が必要です。 | 無制限 |

モードが存在する理由が `macvlan` です。クラスターがルーティングしたものしか見えないポッドは、PLC ネットワークをスキャンできません。各インスタンスが固有のアドレスを持つため、ポートの衝突なしに1つのセグメントを共有できます。モードとリソースプリセットの詳細は [Flow の README](https://github.com/HotLoop-io/hotloop-flow#deploying-on-kubernetes) にあります。

:::note[チャートを動かした場所]
チャートは4ノードの k3s クラスターに、既定の `cluster` ネットワークモードでインストールし、動作を確認しています。ログイン、API 経由でデプロイしたフロー、ポッド再起動後もそのフローが残ること、アップグレード、Fleet 経由の EmberNET アプリストアからのデプロイまでを対象にしました。`host` と `macvlan` のモードはレンダリングと lint を通り、設定を誤ると拒否され、実機でも動作しています(2026-11-17)。
:::

## タブごとに VLAN を1つ

タブ、サブフロー、または単一のノードが、接続をネットワークインターフェースに結び付けられます。そのため、1つのポートが機械ごとの VLAN を運ぶ機器でも、すべての VLAN が同じサブネットと同じデバイスアドレスを持っていても、1つの Flow に機械ごとのタブを置けます。タブで環境変数 `FLOW_NETWORK_INTERFACE` を設定すると、そのタブ上のクライアントノードすべてが継承します。`modbus-server` ノードにも同じフィールドがあるため、2台のサーバーが VLAN ごとに同じアドレスとポートで待ち受けられます。

ポッドから VLAN インターフェースが見える必要があるため、ホストのネットワークで実行します。チャートでは `network.mode: host`、Quadlet ユニットでは `Network=host` です。ソケットをインターフェースに結び付けるのに、Linux 5.7 以降ではケーパビリティは不要です。それより古いカーネルでは `CAP_NET_RAW` が必要で、チャートの値 `bindToInterface.netRaw`(既定値 `false`)がそのケーパビリティだけを追加します。ラボでの検証では、`192.168.1.0/24` を共有する2つのネットワーク名前空間を使いました。

## EmberNET App Store から

Flow の実行に EmberNET の手順は不要です。チャートには EmberNET アプリストアが探すラベルが含まれているため、すでに EmberCORE を使っていれば、Flow はそのカタログに載り、タイルとして表示されます。

専用クラスター上のテナントには、EmberCORE が Fleet 経由でデプロイします。これには EmberCORE 4.9.37 以降が必要です。チャートは、作成するすべてのものに EmberCORE のテナントラベルを付けます。

デプロイされたタイルには、名前とアイコンが正しく表示されます。ポッドと Service には `embernet.ai/app-icon` アノテーションがあり、既定ではチャート自身のアイコンを指すため、EmberCORE がリリース名からアイコンを推測する必要はありません。自分のアイコンを使うには `embernet.appIcon` を設定し、`Access-Control-Allow-Origin` 付きで配信してください。そうしないとタイルは空白になります。`embernet.ai/app-name` ラベルはチャート名です。インスタンスは `app.kubernetes.io/instance` と Service 名にあり、セレクターは変わっていないため、そのままのアップグレードでも問題ありません。

[リリースノート](https://hotloop.io/releases/flow/)には、0.1.0 までのすべてのバージョンがあります。

## ソースから

Go と Node が必要です。エディターを先にビルドして `go:embed` でバイナリに埋め込むため、Go のビルドが生成するバイナリにはすべてエディターが入っています。

```bash
git clone https://github.com/HotLoop-io/hotloop-flow.git
cd hotloop-flow
(cd web && npm ci && npm run build)
go build -o hotloop-flow ./cmd/hotloop-flow
```

既定のデータディレクトリは、コンテナに合う `/data` です。ノート PC では別の場所を指定してください:

```bash
export HOTLOOP_FLOW_DATA_DIR=./data
export HOTLOOP_FLOW_ADMIN_USER=admin
export HOTLOOP_FLOW_ADMIN_PASSWORD_HASH="$(./hotloop-flow hash-password -password 'something-long')"
export HOTLOOP_FLOW_CREDENTIAL_SECRET='<the secret>'
./hotloop-flow
```

## Emberwire 0.1.0 から移る場合

2.x は 0.1.0 との完全な切り替えです。`EMBERWIRE_*` 変数は `HOTLOOP_FLOW_*` になりました。データベース設定ノードの2種類は `hotloop-flow-influxdb` と `hotloop-flow-postgres`、WASM モジュールは `hotloop_flow_*` をエクスポートし、メトリクスは `hotloop_flow_*`、デプロイヘッダーは `HotLoop-Flow-Deployment-Rev` です。

Flow は 0.1.0 の認証情報ファイルを読めません。起動時にそのファイル名を示し、Emberwire が書いたものだと伝え、脇に移して認証情報を入力し直すよう案内します。0.1.0 のイメージは今も `ghcr.io/embernet-ai/emberwire:0.1.0` にあり、[リリースノート](https://hotloop.io/releases/flow/)にすべての非互換変更が載っています。

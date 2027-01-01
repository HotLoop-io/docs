---
title: "Podman と Helm で Flow を導入"
description: "HotLoop Flow を Podman、Quadlet、Helm、またはソースから実行します。ロックされた状態で起動するので、先に管理者パスワードを設定してください。"
sidebar:
  label: "インストール"
---

HotLoop Flow {{flow}} が現行版です。`ghcr.io/hotloop-io/hotloop-flow:{{flow}}` として提供され、amd64 と arm64 向けのイメージ(amd64 のイメージは 2.8.0 で Podman の表示で 45.64 MB でした)に加えて、Helm チャートと、ご自身でビルドできるソースがあります。2.9.0、2.9.1、2.10.0、2.11.0、2.12.0、2.13.0、2.14.0、2.15.0、2.16.0、2.16.2、2.16.3、2.16.4、2.16.5、2.16.6、2.18.7、2.19.0、2.20.0、2.22.0 は amd64 のみで、2.10.2、2.11.1、2.12.1、2.13.1、2.14.1、2.15.1、2.16.1、2.18.8、2.19.1、2.20.1、2.23.2 は amd64 と arm64 向けにビルドされます(2.10.1 にはチャートがあってイメージがないため、固定しないでください)。そのため、2.13.1 にとどまっていたボードや arm64 のマシンは 2.23.2 に移れます。イメージは distroless で、非 root ユーザーとして動き、中にシェルがないため、ご自身にとっても、そこにいるべきでない誰かにとっても、入り込む先がありません。このページには Docker や Compose の手順はありません。1台なら Podman、サービスにするなら Quadlet、クラスタなら Helm です。

Flow はロックされた状態で起動します。フローはコマンドを実行できるので、管理者アカウントがなければ起動を拒否します。また、フローとともに保存されるすべてのブローカーとデータベースのパスワードを暗号化する認証情報のシークレットがなくても、起動を拒否します。以下のどの手順でも、この2つを設定します。

2.2.0 以降、コンテキストと永続配線はデータボリューム上の SQLite ファイル `state.db` に保存されるため、再起動しても消えません。そのボリュームは残してください。チャートで `persistence.enabled` が false の場合、コンテナの再起動には耐えますが、ポッドの入れ替えには耐えません。

## Podman

まずパスワードのハッシュを作ります。イメージにはシェルがないので、ハッシュ化はバイナリ自身のサブコマンドで行い、8文字未満は拒否します。

```bash
podman run --rm ghcr.io/hotloop-io/hotloop-flow:{{flow}} hash-password -password 'something-long'
```

次に認証情報のシークレットを作り、1年後にも見つかる場所に保存します。

```bash
openssl rand -hex 32
```

そして実行します。bcrypt のハッシュはドル記号だらけで、そのままだとシェルに食われてしまうため、2つの値はどちらもシングルクォートで囲みます。

```bash
podman run -d --name hotloop-flow -p 1880:1880 -v hotloop-flow-data:/data \
  -e HOTLOOP_FLOW_ADMIN_USER=admin \
  -e HOTLOOP_FLOW_ADMIN_PASSWORD_HASH='<the hash>' \
  -e HOTLOOP_FLOW_CREDENTIAL_SECRET='<the secret>' \
  ghcr.io/hotloop-io/hotloop-flow:{{flow}}
```

`http://localhost:1880/` を開き、`admin` でサインインします。`/health` はプロセスが立ち上がるとバージョンを返し、`/ready` はランタイムが実際に起動したかどうかを返します。

そのシークレットは保管してください。Flow がボリュームに暗号化して書いたものは、それでしか読めません。別のシークレットでコンテナを作り直すと、保存されたブローカーのパスワードがすべて失われ、MQTT の認証が通らなくなるまではクリーンな起動とまったく同じに見えます。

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

ユーザーサービスは、アカウントで lingering が有効なときだけ、起動時に立ち上がり、ログアウト後も生き残ります。`loginctl enable-linger` です。これを省くと、ログアウトするかマシンが再起動するまでは問題なく動きます。

## Helm

このチャートは k3s を含むどの Kubernetes でも動きます。

```bash
helm repo add hotloop-flow https://hotloop.io/hotloop-flow/
helm install line3-flows hotloop-flow/hotloop-flow
```

チャートは初回のインストール時に管理者パスワードと認証情報のシークレットを生成し、アップグレードのたびに既存の Secret から両方を読み戻すので、アップグレードで保存済みの認証情報の下でシークレットが入れ替わることはありません。インストールノートにパスワードの読み方が表示されます。上記のリリースの場合は次のとおりです。

```bash
kubectl get secret line3-flows-auth -o jsonpath='{.data.admin-password}' | base64 -d
kubectl port-forward svc/line3-flows 1880:8080
```

ユーザーは `admin` です。2.0.2 より前は、アプリが確認するハッシュがチャートの保存したものとは別のランダムなパスワードから作られていたため、生成されたパスワードは一度も機能しませんでした。そのようにインストールされたリリースをアップグレードすると、その場で直り、パスワードも認証情報のシークレットも変わりません。

リリース1つがインスタンス1つで、チャートは，これによりインスタンスの信頼できる情報源が 1 つに保たれます `replicaCount: 1` に固定しています。各インスタンスはフローの状態と、ブローカーや PLC へのライブ接続を保持します。1つの Service の裏に2つのポッドがあると、両方が購読し、両方が書き込み、InfluxDB はすべての読み取りを黙って二重に保存します。増やしたい場合は、独自のフローを持つ別のリリースをインストールしてください。2つのリリースで1つの仕事を共有することもでき、リースによって一度に1つだけが機器に書き込めます。[リース付きのウォームスタンバイ](/ja/flow/failover/)です。

これも小さいです。既定の `resources.preset` は `small` で、CPU 10m とメモリ 64Mi を要求します。Flow のプロセスはアイドル時に常駐 16.6 MiB と計測されたので、64Mi の空きがあるエッジノードにもスケジュールされますが、node-red チャートの既定の要求 512Mi では Pending のままになります。

ポッドは読み取り専用のルートファイルシステム上で uid 65532 として動き、特権昇格はなく、seccomp は `RuntimeDefault`、ディスカバリを含めてすべての Linux ケーパビリティが外されています。2.0.4 までは、ディスカバリが有効なときにチャートが `NET_RAW` と `NET_ADMIN` を追加していましたが、それは誰も書いたことのない ARP スイープのためでした。2.0.5 でやめており、設定済みの内容を変える必要はありません。

チャートにはネットワークモードが3つあります。

| モード | 得られるもの | ノードあたりのインスタンス数 |
|---|---|---|
| `cluster` | ClusterIP と、クラスタがルーティングするすべて。既定で、レイヤー2が必要でない限りこれが正解です。 | 無制限 |
| `host` | ホストのインターフェース、ARP テーブル、ブロードキャストドメイン。 | 1つ。ポートがノードのものだからです |
| `macvlan` | 対象 VLAN 上の専用の MAC と IP で、PLC のいるセグメントにそのまま置かれます。Multus が必要です。 | 無制限 |

`macvlan` がモードの存在理由です。クラスタがルーティングしてくるものしか見えないポッドから PLC ネットワークをスキャンしても意味がないからです。複数インスタンスでも安全で、そのセグメントの上に直接置かれ、インスタンスごとに専用のアドレスを持つのでポートの衝突はありません。[Flow の README](https://github.com/HotLoop-io/hotloop-flow#deploying-on-kubernetes) に、モードとリソースのプリセットがすべて載っています。

:::note[チャートを動かした場所]
チャートは4ノードの k3s クラスタに、既定の `cluster` ネットワークモードでインストールして確認しました。ログイン、API 経由でデプロイしたフロー、ポッドの再起動後も残るそのフロー、アップグレード、そして Fleet 経由の EmberNET App Store からのデプロイです。`host` と `macvlan` のモードはレンダリングでき、lint を通り、設定を誤ると拒否され、実機で動作を確認しました(2026-11-17)。
:::

## タブごとに VLAN を1つ

2.9.0 では、タブ、サブフロー、または単一のノードが、接続をネットワークインターフェースに結び付けられます。そのため、1つのポートがマシンごとに VLAN を運ぶボックスで、1つの Flow がマシンごとにタブを持てます。すべての VLAN が同じサブネットと同じデバイスアドレスでも同様です。タブ単位の方法は、タブに `FLOW_NETWORK_INTERFACE` 環境変数を設定することで、その上のすべてのクライアントノードがそれを継承します。2.9.1 では同じフィールドが `modbus-server` ノードにも加わり、2つのサーバーが同じアドレスとポートで、VLAN ごとに1つずつ待ち受けられます。

ポッドは VLAN インターフェースが見える必要があるため、ホストのネットワークで実行してください。チャートなら `network.mode: host`、Quadlet のユニットなら `Network=host` です。ソケットをインターフェースに結び付けるのに、Linux 5.7 以降ではケーパビリティは要りません。それより古いカーネルでは `CAP_NET_RAW` が必要で、チャートの値 `bindToInterface.netRaw`(既定は `false`)がそのケーパビリティだけを追加します。`192.168.1.0/24` を共有する2つのネットワーク名前空間の実験環境で検証しており、現場自身のネットワークでは何も動かしていません。

## EmberNET App Store から

これは必要ありません。Flow を動かすのに EmberNET の手順はどこにもありません。ただ、チャートには EmberNET App Store が探すラベルが付いているので、すでに EmberCORE を運用している場合、Flow はそのカタログに載り、タイルとして表示されます。

自分のクラスタを持つテナントの場合、EmberCORE は Fleet を通じてデプロイし、EmberCORE 4.9.37 以降が必要です。それ以前のバージョンは、何もインストールしない Fleet バンドルを作っていました。Flow 2.0.3 以降、チャートは作成するすべてのものに EmberCORE のテナントラベルを付けます。

2.0.4 以降、デプロイされたタイルに名前とアイコンが正しく表示されます。ポッドと Service には `embernet.ai/app-icon` アノテーションが付き、既定はチャート自身のアイコンなので、EmberCORE がリリース名からアイコンを推測することはなくなりました。その推測は一度も合いませんでした。ご自身のアイコンを使うには `embernet.appIcon` を設定し、`Access-Control-Allow-Origin` を付けて配信してください。付けないとタイルが空白になります。`embernet.ai/app-name` ラベルは、いまはリリース名ではなくチャート名です。インスタンスは引き続き `app.kubernetes.io/instance` と Service 名にあり、セレクターは何も変わっていないので、その場でのアップグレードで問題ありません。

[リリースノート](https://hotloop.io/releases/flow/)には、0.1.0 までのすべてのバージョンがあります。

## ソースから

Go と Node が必要です。エディタが先にビルドされ、`go:embed` でバイナリに埋め込まれるため、これなしで Go をビルドすると、エディタのないバイナリが渡されるのではなく、パターンが見つからずに失敗します。

```bash
git clone https://github.com/HotLoop-io/hotloop-flow.git
cd hotloop-flow
(cd web && npm ci && npm run build)
go build -o hotloop-flow ./cmd/hotloop-flow
```

既定のデータディレクトリは `/data` で、コンテナでは正しいものの、ノート PC ではおそらく望ましくないので、別の場所を指定してください。

```bash
export HOTLOOP_FLOW_DATA_DIR=./data
export HOTLOOP_FLOW_ADMIN_USER=admin
export HOTLOOP_FLOW_ADMIN_PASSWORD_HASH="$(./hotloop-flow hash-password -password 'something-long')"
export HOTLOOP_FLOW_CREDENTIAL_SECRET='<the secret>'
./hotloop-flow
```

## Emberwire 0.1.0 から移る場合

2.x はきれいな断絶です。0.1.0 には壊れる利用者がおらず、利用者のいない互換レイヤーは、バグが住み着く場所でしかありません。`EMBERWIRE_*` 変数は `HOTLOOP_FLOW_*` になり、2つのデータベース設定ノードタイプは `hotloop-flow-influxdb` と `hotloop-flow-postgres`、WASM モジュールは `hotloop_flow_*` をエクスポートし、メトリクスは `hotloop_flow_*`、デプロイヘッダーは `HotLoop-Flow-Deployment-Rev` です。

0.1.0 の認証情報ファイルは読み込めません。2.0.1 以降、Flow は起動時にそれを伝えます。ファイル名を挙げ、Emberwire が書いたものだと述べ、脇によけて認証情報を入力し直すよう案内します。0.1.0 のイメージは今も `ghcr.io/embernet-ai/emberwire:0.1.0` にあり、[リリースノート](https://hotloop.io/releases/flow/)にすべての断絶が載っています。

---
title: "Podman QuadletでCascade"
description: "Podman QuadletでCascadeをsystemdサービスとして実行します。SQLiteまたはPostgresと別ワーカーで、更新の時間帯も自分で決められます。"
---

実行方法は2つあります。どちらもPodman 5.0以降とrootでのインストールが必要で、誰もログインしていなくても起動時に始まります。どちらも`ghcr.io/hotloop-io/hotloop-cascade:stable`に追従し、読み取り専用でrootなしにすべてのケイパビリティを外して実行し、再起動はsystemdに任せます。更新とそのロールバックについては最後に書いています。

## 1台、SQLite

`hotloop-cascade.container`と`hotloop-cascade-data.volume`。データベースはボリューム内のファイルで、保存した認証情報を暗号化するキーのすぐ隣にあります。

```sh
sudo cp hotloop-cascade.container hotloop-cascade-data.volume /etc/containers/systemd/
sudo install -D -m 600 /dev/null /etc/hotloop-cascade/cascade.env
sudo systemctl daemon-reload
sudo systemctl start hotloop-cascade
```

`http://this-box:8080`を開きます。最初に開いた人が最初のアカウントを作るので、アドレスを共有する前に自分で作ってください。

## PostgreSQL、サーバー、ワーカー

`postgres/`。データベース、サーバー、そして必要ならワーカーを増やせます。Postgresがキューなので、ワーカーは同じ場所から仕事を受け取ります。データベースは専用のネットワークに置かれ、ポートは公開しません。

まず、一度だけ作る 3 つのシークレットです。コマンドは `postgres/hotloop-cascade.container` の先頭にあります。キーが最も重要です。失うと、保存されているすべての認証情報が読めなくなるからです。コピーは、このマシン以外の場所に保管してください。

```sh
cd postgres
sudo cp hotloop-cascade.network hotloop-cascade-db.container hotloop-cascade-db.volume \
  hotloop-cascade-data.volume hotloop-cascade.container /etc/containers/systemd/
sudo install -D -m 600 /dev/null /etc/hotloop-cascade/cascade.env
sudo systemctl daemon-reload
sudo systemctl start hotloop-cascade
```

ワーカーを増やすには`hotloop-cascade-worker.container`を使います。ワーカーはデータボリュームを共有するので、同じ機器上に置く必要があります。1台を超える場合はHelmチャートを使います。

## 設定

`/etc/hotloop-cascade/cascade.env` は、1 行に `NAME=value` を 1 つずつ書きます。空でも存在している必要があり、`install` の行が作成します。よく使うものは次のとおりです。

| 設定 | 内容 |
|---|---|
| `HOTLOOP_CASCADE_PUBLIC_URL` | 人がCascadeにアクセスするアドレスです。WebhookとOAuthコールバックのリンクはこれから作られます。設定するまでは`http://localhost:8080`で、機器自身からしか使えません。 |
| `HOTLOOP_CASCADE_METRICS_TOKEN` | `/metrics`に`Authorization: Bearer`を必須にします。 |
| `HOTLOOP_CASCADE_FILES_DIR` | このディレクトリでファイルステップを有効にします。コンテナにもマウントしてください。 |

ユニットが設定するのは、データディレクトリ、ポート、キーだけです。ユニットに設定した値は env ファイルの値より優先されるので、それらには触れないでください。変更後は `sudo systemctl restart hotloop-cascade` を実行します。

## 確認

```sh
sudo podman healthcheck run hotloop-cascade
curl -s http://127.0.0.1:8081/readyz
sudo podman exec hotloop-cascade /usr/local/bin/hotloop-cascade workflows import - < workflow.yaml
```

ヘルスとメトリクスはポート8081にあり、ループバックだけに公開されています。8080や8081をすでに別のものが使っている場合は、`PublishPort=`の行の左側を変更してください。

## アップグレード

アプリのユニットは`:stable`に追従し、`AutoUpdate=registry`を持っています。Podmanのタイマーを機器ごとに一度だけ有効にします。

```sh
sudo systemctl enable --now podman-auto-update.timer
```

起動すると、Podman は `:stable` を取得し、ダイジェストが変わっていれば新しいイメージでユニットを再起動します。コンテナがヘルスチェック(`Notify=healthy`)を通過するまで、ユニットは起動したとは見なされません。チェックは、バイナリが自分の `/readyz` に問い合わせるもので、イメージにシェルがないため JSON 配列として実行します。新しいイメージがそこに到達しなければ、Podman は前のイメージを `:stable` の下に戻して起動します。新しいイメージは立ち上がる途中でデータベースをマイグレーションするため、待機は最大 15 分です。

こちらから指示するまで更新を止めておくには、タイマーをオフのままにして、準備ができたら`sudo podman auto-update`を実行します。決まった時間帯にだけ更新したい場合は`update-window.conf`をインストールしてください(使い方はファイルの冒頭にあります)。

ロールバックでは元に戻せないことが 2 つあります。マイグレーションは前にしか進まないので、更新を有効にする前にバックアップを取ってください。古いバージョンが読めない形でテーブルを変えるリリースは、リリースノートにそう書かれます。もう 1 つはデータベースです。そのイメージは正確なタグに固定されていて更新ラベルもないため、データベースのアップグレードは常にあなたが行うステップです。起動できない新しいサーバーイメージは、古いイメージを戻すことで取り消せます。新しいデータベースイメージは、起動してデータディレクトリを変更したあとで初めて間違いだったと分かることがあります。PostgreSQL 18 の範囲内なら、リリースノートを読みバックアップを取ったうえでタグを編集します。

PostgreSQL 構成では、サーバーと各ワーカーは別々のユニットです。起動できない更新は、そのユニットだけをロールバックし、隣のユニットには及びません。

## 検証した内容

ユニットは、systemd のもとで rootless の Podman 6.1.3 で実際に動かしました。ローカルレジストリが ghcr.io の代わりになり、提供されるユニットはホストのポート以外、編集していません。スタンドアロンと PostgreSQL の両方で、3 つの確認を行いました。最初の起動は、コンテナが正常になるのを待ちました。新しいダイジェストへの更新は、データが無事のまま正常に戻り、PostgreSQL 版ではデータベースのコンテナに手が触れませんでした。起動時に終了するイメージへの更新は、`podman auto-update` が `rolled back` と報告し、前のダイジェストが再び正常に動き、以前のワークフローも動き続けました。Podman 4.9.3 の root インストールとしては、以前のバージョンのユニットが systemd のもとで起動し、再起動しました。更新の経路はそこでは実行しておらず、`Notify=healthy` は 4.9 の Quadlet では解釈されません。そのため、ユニットには `--sdnotify=healthy` も付いています。

その後、両方の構成をルートインストールとして再度実行しました。これはユニットが案内する実行方法で、使い捨ての特権コンテナ内の systemd の下で Podman 5.8.7 を使いました。同じローカルレジストリが ghcr.io のミラーとして働き、ユニットは編集していません。スタンドアロンでは、起動は正常なコンテナになるまで待ち、強制終了したコンテナは正常に戻りました。正常なイメージへの更新は新しいダイジェストで正常に立ち上がり、起動時に終了するイメージへの更新は `rolled back` と報告されて、正常なものが再び動作しました。それぞれの後にワークフローを実行しました。サーバーと追加ワーカー 1 つの PostgreSQL では、サーバーへの `systemctl start` はデータベース、次にサーバーが正常になるまで待ち、強制終了したサーバーは戻りました。正常なイメージへの更新はサーバーとワーカーを移し、データベースコンテナには触れませんでした。起動時に終了するイメージへの更新は `rolled back` で戻り、両方とも正常なイメージに戻り、データベースは手つかずのままでした。ワークフローは前、途中、後に実行しました。その出力を読むときに知っておくべき点は、サーバーとワーカーが 1 つのイメージを共有していることです。片方が先にロールバックしたとき、もう片方は代わりに再起動つきで `true` を表示し、結局どちらも正常なイメージに落ち着きました。どちらが先にロールバックするかは実行ごとに変わりました。

ベアメタルで実行しました(2026-11-17)。実機の低価格の ARM ボードで、ghcr.io そのものに対するQuadletの自動更新も行っています。

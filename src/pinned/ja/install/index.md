---
title: "HotLoop のインストール"
description: "すべての HotLoop 製品のインストール方法:k3s などの Kubernetes 上の Helm、または機器上の Podman Quadlet。stable タグに追従して自動で更新される機器。"
sidebar:
  label: "インストール"
---

HotLoop 製品を本番で動かす方法は 2 つです。k3s など任意の Kubernetes 上で Helm を使うか、クラスターにない機器で Podman と Quadlet を使います。Docker も Compose も使いません。セッションと一緒に消えるシェルからの単発の `podman run` もだめです。試すだけなら素の `podman run` でも構わず、Flow のページにもそう書いてありますが、それはインストールではありません。

## 方法を選ぶ

| 環境 | 使うもの | ページ |
|---|---|---|
| k3s または Kubernetes クラスター | Helm | [k3s と Helm](/ja/install/helm/) |
| クラスターのない Pi、NUC、または小型の産業用 PC | Podman Quadlet | [Podman Quadlet](/ja/install/quadlet/) |
| どちらでも、アップデートの挙動を知りたい場合 | | [安全なアップデート](/ja/install/auto-update/) |

## 今日インストールできるもの

| 製品 | 最新リリース | Helm | Quadlet | はじめに |
|---|---|---|---|---|
| [HotLoop IoT](/ja/iot/overview/) | {{hotloop}} | 可 | 可 | [IoT をインストール](/ja/iot/install/) |
| [HotLoop Edge](/ja/edge/overview/) | {{hotloop}} | 可 | 可 | [Edge をインストール](/ja/edge/install/) |
| [HotLoop Gateway](/ja/gateway/overview/) | {{hotloop}} | 可 | 可 | [Gateway をインストール](/ja/gateway/install/) |
| [HotLoop Edge Relay](/ja/edge-relay/overview/) | {{hotloop}} | 可 | 可 | [Edge Relay をインストール](/ja/edge-relay/install/) |
| [HotLoop Flow](/ja/flow/overview/) | {{flow}} | 可 | 可 | [Flow をインストール](/ja/flow/install/) |
| [HotLoop Cascade](/ja/cascade/overview/) | {{cascade}} | 可、ログイン不要 | 可、ログイン不要, 参照: [Podman Quadlet での Cascade](/ja/cascade/quadlet/) | [Cascade を実行](/ja/cascade/running/) |
| [HotLoop for CODESYS](/ja/codesys/overview/) | {{codesys}} | 可、または EmberCORE App Store | 不可 | [HotLoop for CODESYS をインストール](/ja/codesys/install/) |
| [HotLoop Transmitter](/ja/transmitter/overview/) | 1.3.0 | 不可、CODESYS ライブラリです | 不可、CODESYS ライブラリです | [Transmitter をインストール](/ja/transmitter/install/) |

HotLoop IoT、Edge、Gateway、Edge Relay は 1 つのタグから同時に出るため、同じバージョン番号を共有します。Flow、Cascade、HotLoop for CODESYS、Transmitter はそれぞれ独自のバージョンです。IoT、Edge、Gateway の Quadlet ユニットには Podman 5.0 以降が必要で、リレーのユニットは Podman 4.9.3 で動作確認しました。Raspberry Pi OS Bookworm には Quadlet が全くない 4.3 が入っているので、Pi には Trixie 以降が必要です。

## EmberNet App Store からインストールする

EmberNet では、インストールは App Store です。選んだノードに、同じ Helm チャートを代わりに入れるので、チャートの追加も、値ファイルも、コマンドラインも要りません。実機のノードで計ったところ、App Store を開いてからボードにライブの値が出るまで1分25秒でした。

<figure>
<video controls preload="none" playsinline width="1920" height="1080" poster="/embernet-install/poster.webp" aria-label="EmberNet App Store から HotLoop Gateway をインストールする様子。開始からライブデータまで1分25秒" style="width:100%;height:auto;aspect-ratio:16/9">
<source src="/embernet-install/install-hotloop-on-embernet.mp4" type="video/mp4" />
<source src="/embernet-install/install-hotloop-on-embernet.webm" type="video/webm" />
お使いのブラウザではこの動画を再生できません。 <a href="/embernet-install/install-hotloop-on-embernet.mp4">ダウンロード</a>.
</video>
<figcaption>ワンテイク、実時間です。時計は App Store を開いた時点から HotLoop がデータを読むまで進み、インストールの待ち時間は4倍速で見せています。</figcaption>
</figure>

1. EmberCORE で **App Store** を開きます。

   ![カテゴリ、公開元、並べ替えのフィルターがある EmberCORE の App Store](/embernet-install/hotloop-install-01-app-store.webp)

2. **HotLoop** カテゴリを選び、HotLoop Gateway の **デプロイ** を押します。このカテゴリには HotLoop の各製品が専用のカードで並びます。

   ![HotLoop カテゴリで絞り込んだ App Store。HotLoop Cascade、Edge、Edge Relay、Flow、Gateway、IoT のカードが並ぶ](/embernet-install/hotloop-install-02-hotloop-apps.webp)

3. ノードを選んで、もう一度 **デプロイ** を押します。

   ![ノードを選んだ HotLoop Gateway のデプロイ画面](/embernet-install/hotloop-install-03-choose-node.webp)

4. EmberCORE がインストールを知らせ、HotLoop Gateway がバージョンと Flux アドレスとともに **実行中のアプリ** に現れます。

   ![HotLoop Gateway がノードにインストールされていることを知らせる EmberCORE のメッセージ](/embernet-install/hotloop-install-04-installing.webp)

   ![HotLoop Gateway が実行中の「実行中のアプリ」画面。バージョン、オンラインの Flux アドレス、起動、開く、Pod シェル、デバイスシェル、削除のボタンが見える](/embernet-install/hotloop-install-05-running.webp)

5. **起動** を押します。EmberCORE がサインインさせ、ボックス自身の状態がすでに読み取られた状態で HotLoop が開くので、最初に見えるのはライブデータです。

   ![EmberCORE の中でサインイン済みで開いた HotLoop Gateway。デバイス1台、4 タグ中 4 つが報告中、アラームなし、メニューに Glass がある](/embernet-install/hotloop-install-06-hotloop-signed-in.webp)

6. 気になるタグをピン留めすると、ボード上のライブゲージになります。

   ![ノードの CPU、メモリ、ディスクのタグが並ぶ、ボードへのタグのピン留め画面](/embernet-install/hotloop-install-07-pin-a-tag.webp)

   ![ノードの CPU、メモリ、ディスク使用率のライブゲージが並ぶ HotLoop のボード、メニューに Glass がある](/embernet-install/hotloop-install-08-board-live.webp)

EmberNet のドキュメントでも、同じインストールをページごとに順に説明しています。[EmberNet 上の HotLoop Gateway](https://docs.embernet.ai/docs/app-store/hotloop)

## 実際の工場に入れる前に

- [書き込みゲート](/ja/gateway/write-gate/)を読んでください。どの製品でも同じで、あなたが許可していない機械を何も動かせない理由です。
- Pi の場合、データベースは SD カードではなく USB SSD に置いてください。履歴は毎日一日中書き込まれ、SD カードはまさにそれで壊れます。
- デバイスパスワードのキーをバックアップしてください。データベースにもバックアップにも入っていないので、データの一部です。方法は[バックアップ](/ja/iot/backup/)にあります。
- サイトを上位の製品に上げる前や、リリースをまたいでアップグレードする前にバックアップを取り、機器の外にコピーしてください。

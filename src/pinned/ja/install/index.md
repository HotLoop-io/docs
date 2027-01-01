---
title: "HotLoopを導入して今日PLCを読み取る"
description: "Helmでk3sに、またはPodman Quadletで機器に、どのHotLoop製品も導入できます。各機器はstableタグに従い、自動で更新されます。"
sidebar:
  label: "インストール"
---

長いセットアップなしでHotLoopに設備を読ませたい。その願いをかなえる本格的な導入方法が2つあります。k3sやあらゆるKubernetesにはHelmを、クラスターに入っていない機器にはPodmanとQuadletを使ってください。どちらも、起動したシェルが終了したあとも動き続けます。単純な`podman run`は手早く試すには便利で、Flowのページでもそう案内していますが、導入ではありません。

## 機器に合った導入方法を選ぶ

| 環境 | 使うもの | ページ |
|---|---|---|
| k3s または Kubernetes クラスター | Helm | [k3s と Helm](/ja/install/helm/) |
| クラスターのない低価格の ARM ボード、NUC、または小型の産業用 PC | Podman Quadlet | [Podman Quadlet](/ja/install/quadlet/) |
| どちらでも、アップデートの挙動を知りたい場合 | | [安全なアップデート](/ja/install/auto-update/) |

## 8製品のどれでも今日導入できます

| 製品 | 最新リリース | Helm | Quadlet | はじめに |
|---|---|---|---|---|
| [HotLoop IoT](/ja/iot/overview/) | {{hotloop}} | 可 | 可 | [IoT をインストール](/ja/iot/install/) |
| [HotLoop Edge](/ja/edge/overview/) | {{hotloop}} | 可 | 可 | [Edge をインストール](/ja/edge/install/) |
| [HotLoop Gateway](/ja/gateway/overview/) | {{hotloop}} | 可 | 可 | [Gateway をインストール](/ja/gateway/install/) |
| [HotLoop Relay](/ja/relay/overview/) | {{hotloop}} | 可 | 可 | [Relay をインストール](/ja/relay/install/) |
| [HotLoop Flow](/ja/flow/overview/) | {{flow}} | 可 | 可 | [Flow をインストール](/ja/flow/install/) |
| [HotLoop Cascade](/ja/cascade/overview/) | {{cascade}} | 可、ログイン不要 | 可、ログイン不要, 参照: [Podman Quadlet での Cascade](/ja/cascade/quadlet/) | [Cascade を実行](/ja/cascade/running/) |
| [HotLoop for CODESYS](/ja/codesys/overview/) | {{codesys}} | 可、または EmberCORE App Store | 不可 | [HotLoop for CODESYS をインストール](/ja/codesys/install/) |
| [HotLoop Transmitter](/ja/transmitter/overview/) | 1.3.0 | 不可、CODESYS ライブラリです | 不可、CODESYS ライブラリです | [Transmitter をインストール](/ja/transmitter/install/) |

HotLoop IoT、Edge、Gateway、Relayは1つのタグからそろって出るため、バージョン番号を共有します。Flow、Cascade、HotLoop for CODESYS、Transmitterはそれぞれ独自の番号を持ちます。IoT、Edge、GatewayのQuadletユニットにはPodman 5.0以降が必要で、RelayのユニットはPodman 4.9.3で動作を確認しました。Debian BookwormにはQuadletのないPodman 4.3が付属するので、低価格の機器はTrixie以降にしてください。

## EmberNETのApp Storeから1分7秒で導入

EmberNETでは、App Storeがそのまま導入になります。選んだノードで同じHelmチャートを代わりに実行するので、チャートも値ファイルもコマンドラインも不要です。実機のノードで計測したところ、App Storeを開いてからボードにライブの値が出るまで1分7秒でした。

<figure>
<video controls preload="none" playsinline width="1920" height="1080" poster="/embernet-install/poster.webp" aria-label="Installing HotLoop Gateway from the EmberNET App Store, start to live data in 1 minute 7 seconds" style="width:100%;height:auto;aspect-ratio:16/9">
<source src="/embernet-install/install-hotloop-on-embernet.mp4" type="video/mp4" />
<source src="/embernet-install/install-hotloop-on-embernet.webm" type="video/webm" />
お使いのブラウザではこの動画を再生できません。 <a href="/embernet-install/install-hotloop-on-embernet.mp4">ダウンロード</a>.
</video>
<figcaption>One take, real time. The clock runs from the moment the App Store opens until HotLoop is reading data, and the wait for the install is shown at four times speed.</figcaption>
</figure>

1. EmberCORE で **App Store** を開きます。

   ![カテゴリ、公開元、並べ替えのフィルターがある EmberCORE の App Store](/embernet-install/hotloop-install-01-app-store.webp)

2. **HotLoop** カテゴリを選び、HotLoop Gateway の **デプロイ** を押します。このカテゴリには HotLoop の各製品が専用のカードで並びます。

   ![HotLoop カテゴリで絞り込んだ App Store。HotLoop Cascade、Edge、Relay、Flow、Gateway、IoT のカードが並ぶ](/embernet-install/hotloop-install-02-hotloop-apps.webp)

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

EmberNET のドキュメントでも、同じインストールをページごとに順に説明しています。[EmberNET 上の HotLoop Gateway](https://embernet.ai/docs/app-store/hotloop)

## 本番のプラントが頼る前にデータを守る

- [書き込みゲート](/ja/gateway/write-gate/)をお読みください。全製品で共通で、アームしていない機械は何も動かない理由がここにあります。
- 低価格の機器では、データベースをSDカードではなくUSB SSDに置いてください。履歴は毎日終日書き込まれ、SDカードはまさにそれで消耗します。
- デバイスパスワードのキーをバックアップしてください。データベースの外、バックアップの外にあるため、データの一部です。方法は[バックアップ](/ja/iot/backup/)で説明しています。
- サイトを上位の製品に上げる前や、リリースをまたいでアップグレードする前にバックアップを取り、機器の外にコピーしてください。

---
title: "npm のないプラグイン"
description: "プラグインは、メモリ上限、タイムアウト、ディスクリプターを持つ署名済みの WebAssembly モジュールで、許可しない限りホストには触れません。"
---

Node-REDのコミュニティノードはnpmパッケージです。機器にNode.jsが必要で、インストールされるとランタイム自身のプロセスの中で、そのプロセスが届くものすべてとともに動きます。Flowは別の種類のプラグインを実行します。プラグインは、メモリ上限とタイムアウトを持つサンドボックス内のWebAssemblyモジュールです。エディターがダイアログを描くためのディスクリプターが付属し、署名されています。ホストへのアクセスは、プラグインが求め、あなたが許可したときだけ得られます。

これはあなたにとって3つのことを意味します。プラグインが動く前に、その契約の全体を1つのJSONファイルで読めます。機器は、あなたが選んだ鍵で署名されていないものをすべて拒否します。不具合のあるプラグインが起こす最悪の事態は、自分のメッセージを失敗させることだけです。

## プラグインとは

`<data.dir>/plugins/`(または `plugins.dir`)の下にある、プラグイン名のディレクトリで、3つのファイルが入ります。

```
plugins/
  moving-average/
    plugin.wasm     the module
    plugin.json     the descriptor: name, dialog, capabilities, limits
    plugin.sig      an ed25519 signature over both
```

各プラグインは、パレットの Function セクションにノードタイプ `wasm-<name>` として1つ現れます。プラグインは Flow の起動時に読み込まれるので、追加や変更には再起動が必要です。メッセージ処理時には何も読み込みません。

### モジュール

ABIは[README](/ja/flow/sandboxes/)にあるものと同じです。`hotloop_flow_process` と `hotloop_flow_alloc` は必須、`hotloop_flow_free` は任意で、すべてJSONでやり取りされます。ゲストは `{"msg": {...}, "config": {...}}` を受け取り、`{"send": [[msgs for output 0], [msgs for output 1]], "status": {...}, "error": "...", "logs": [...]}` を返します。ゲストは、HTTP Inノードが付けるレスポンスハンドルやバイナリバッファのような、素のJSONではないメッセージプロパティを受け取りません。ノードがそれを保持し、ゲスト自身がそのプロパティを設定しない限り、ゲストが送るすべてのメッセージに戻します。そのため、プラグインはHTTP InとHTTP Responseの間に置けます。`config` はノードのダイアログが保持している内容です。`error` はメッセージをCatchノードへ失敗させ、それ以前に送ったものはそのまま送られます。

モジュールはWASIをインポートでき、コンテキスト機能を宣言していれば、下の2つのコンテキスト関数もインポートできます。それ以外のインポートは、プラグインの読み込み時に拒否され、拒否にはそのインポート名が示されます。

### ディスクリプター

`plugin.json` は厳密に読み込まれます。Flowが知らないフィールドは拒否されるため、綴りを誤った `"capabilites"` は見つかり、黙って何も要求しないプラグインになることはありません。

| フィールド | <span class="sr-only">詳細</span> |
|---|---|
| `format` | `1`。必須。 |
| `name` | 小文字、数字、ハイフン、40文字まで、先頭は英字。`plugins.grants` とフローファイルが使う名前なので、ディレクトリ名と一致している必要があります。 |
| `version` | 必須。ノードのヘルプと `GET /plugins` に表示されます。 |
| `label`, `description`, `help` | パレットのラベル、1行の説明、情報サイドバー用の Markdown。 |
| `inputs`, `outputs` | 入力は 1 でなければなりません。出力は 0 から 16、既定は 1。 |
| `props` | ダイアログ。組み込みノードが使うのと同じプロパティ宣言で、種類は `string`、`text`、`number`、`bool`、`select`、`json`、`list` です。認証情報、設定ノードへの参照、コードエディターの種類は拒否されます。プラグインが関わるべきものではないからです。 |
| `capabilities` | 要求するホストへのアクセス。 |
| `limits` | 既定で望む `memoryMiB` と `timeoutMs`。 |

エディターは、ブラウザーにプラグインのコードを一切置かずに、`props` からダイアログを描きます。すべてのプラグインノードには、名前、メモリ制限、タイムアウトのフィールドも付きます。この3つの名前は予約されています。

## 制限と、トラップの様子

プラグインノードごとに、独自のメモリ上限とタイムアウトがあります。プラグインのディスクリプターが既定値を決め、何も書かれていなければ16 MiBと1秒です。ノードはダイアログで変更できます。`plugins.maxMemoryMiB`(64)と `plugins.maxTimeout`(5s)は、機器が許す最大値です。機器が許す以上を求めるノードはデプロイを失敗させ、どの設定を上げるべきかを示します。

上限を超えて増えたゲストはトラップされます。タイムアウトの時点でまだ動いているゲストは停止されます。どちらの場合も、メッセージは最も近いCatchノードへ行きます。インスタンスは破棄されて次のメッセージはクリーンな状態で始まり、他のノードには触れません。Catchノードが `msg.error.message` で見る内容は次のとおりです。

```
plugin hog: wasm guest exceeded its memory limit (calling hotloop_flow_process): wasm error: out of bounds memory access
plugin spin: wasm guest timed out while calling hotloop_flow_process
```

上限はあらかじめ確保されます。上限64 MiBのノードは、インスタンスが存在する間、ゲストが触れるかどうかにかかわらず、Goヒープの64 MiBを計上します。バッファをコピーして拡大すると、ホストが一時的に上限の数倍を抱えることになります。これを証明するテストは、1回の呼び出しが合計で割り当てた量を測ります(上限256 MiBなら256 MiB)。トラップ後にヒープが開始時点に戻っていることも確認します。そのため上限は、入力できる最大の数値ではなく、プラグインが必要とする値に設定してください。

## Capability

機能がなければアクセスもありません。各機能は、ディスクリプターが求め、`plugins.grants` がそのプラグインに名前で与えたときに接続されます。

| Capability | 与えるもの | ないとき |
|---|---|---|
| `clock` | 実際の壁時計と単調時計。 | ゲストには、2022-01-01 から始まる、プラントの時計とは無関係な代用の時計が見えます。 |
| `random` | オペレーティングシステムの乱数バイト。 | 毎回同じ固定の並び。 |
| `context.flow` | そのノード自身のフローのフローコンテキストの読み書き。 | コンテキスト関数が存在しません。 |
| `context.global` | グローバルコンテキストの読み書き。 | 同上。 |

```yaml
plugins:
  trustedKeys: ["ed25519:..."]
  grants:
    stamp: [clock]
    remember: [context.flow]
```

許可されていないものを求めても、メッセージの処理時には失敗せず、デプロイが失敗します。何かが書き込まれる前にフローが422で拒否され、稼働中のフローは気づかず、メッセージにはノードと追加すべき行が示されます。

```
the deploy was refused because of its plugins: node stamp (n1) is a wasm-stamp: the plugin asks for host access the operator has not granted: clock. Add it to plugins.grants.stamp, or remove the capability from the plugin
```

ロールバックもデプロイなので、その後に許可が取り消されたプラグインを使うフローへのロールバックも、同じように拒否されます。インストール済みでも許可されていないプラグインは、パレットには表示され、ヘルプにその機能が載ります。

### コンテキスト関数

コンテキスト機能を宣言したゲストは、モジュール `hotloop_flow` から次をインポートできます。値はJSONでやり取りされます。

```
context_get(scope i32, keyPtr i32, keyLen i32, outPtr i32, outCap i32) -> i32
context_set(scope i32, keyPtr i32, keyLen i32, valPtr i32, valLen i32) -> i32
```

スコープはフローが `0`、グローバルが `1` です。`context_get` はJSONの長さを返し、`outCap` に収まるときはそれを書き込みます。提示した量より多く返されたゲストは、より大きなバッファで再試行します。存在しないキーは `-1` で、`-2` は拒否を意味します。拒否には、許可されていないスコープ、不正なキーやJSON、ストアが拒んだ場合が含まれます。ゲストは、許可されていないスコープを試行だけで読むことはできません。

## 署名と、発行者を信頼すること

プラグインはed25519鍵で署名されます。署名はモジュールだけでなく両方のファイルを対象とします。プラグインがアクセスを求めるのはディスクリプターだからです。モジュールだけを署名すると、ディレクトリへの書き込み権限を持つ誰でも、署名済みのプラグインに機能を追加できてしまいます。署名されるメッセージは次のとおりです。

```
hotloop-flow-plugin-v1
module sha256 <hex of plugin.wasm>
descriptor sha256 <hex of plugin.json>
```

プラグインの読み込み時には何も問い合わせません。ネットワークも、透明性ログも、証明書チェーンもありません。確認するのは、署名、それが指す鍵、そしてあなたの鍵リストです。外への経路がない場合もある工場ネットワーク上の機器のための、意図した選択です。失効サービスもないということでもあり、鍵を失効させるとは、`plugins.trustedKeys` から削除して再起動することです。

### 発行者として

```bash
hotloop-flow plugin keygen -out acme            # acme.key (private) and acme.pub
hotloop-flow plugin sign -key acme.key plugins/moving-average
hotloop-flow plugin verify -trust acme.pub plugins/moving-average
```

`keygen` はPKCS #8の秘密鍵とPKIXの公開鍵をPEMで書き出します。`openssl genpkey -algorithm ed25519` と `openssl pkey -pubout` が作るのと同じファイルです。どちらも上書きせず、鍵idと公開鍵の1行形式を表示します。秘密鍵はgitに入れないでください。どの鍵もコミットされません。

### オペレーターとして

Helm チャートでは `plugins.trustedKeys`、`plugins.grants`、`plugins.volume` で、[Flow のデプロイ](/ja/flow/deploying/)にあります。

発行元を信頼するには、その公開鍵を `plugins.trustedKeys`、またはカンマ区切りの `HOTLOOP_FLOW_PLUGIN_TRUSTED_KEYS` に入れます。各エントリは `ed25519:<base64>` の行、PEM公開鍵、または公開鍵を含むファイルのパスです。マウントしたSecretやConfigMapはパスで取り込まれます。

```yaml
plugins:
  trustedKeys:
    - ed25519:/iYdLE7lAGb2YFglPYjhoPItgdiQ9xEPVMqQNrD8Hqg=
    - /etc/hotloop-flow/keys/acme.pub
```

信頼する鍵がなければ、すべてのプラグインが拒否されます。解析できない鍵は起動エラーです。信頼はプラグイン単位ではなく鍵単位なので、発行元を信頼することは、その発行元が署名したすべてを信頼することです。そのうえでプラグインが何を使えるかは、`plugins.grants` で名前ごとに行う別の決定です。

## 拒否されるとき

読み込めなかったプラグインは起動時にログに記録され、理由とともに `GET /plugins` に一覧されます。パレットには表示されず、それを使うフローをデプロイすると拒否メッセージにその名前が出ます。問題のあるプラグイン1つがFlowの他の部分の起動を止めることはありません。`hotloop-flow plugin verify` は同じ検査を実行するので、発行元は運用担当者が見るものをそのまま確認できます。

| 問題 | 表示される内容 |
|---|---|
| `plugin.sig` がない | `unsigned: plugin.sig is missing` |
| 署名後にモジュールまたはディスクリプターが編集された | `signature does not match: plugin.wasm or plugin.json was changed after it was signed with key <id>, or the signature is damaged` |
| 信頼していない鍵で署名されている | `signing key is not trusted: it was signed with key <id>, which is not in plugins.trustedKeys` |
| 鍵がまったく設定されていない | `signing key is not trusted: no trusted keys are configured, so no plugin can load (plugins.trustedKeys)` |
| 署名ファイルが壊れている | `signature file is malformed: ...` |
| 未知のフィールド、不正な種類、不正な capability を持つディスクリプター | フィールド名を示す `plugin.json is not valid: ...` |
| モジュールがホストの提供しないものをインポートしている | `the module is not usable: guest imports env.reach_out, which the host does not provide` |
| capability を宣言せずにコンテキスト関数を使うモジュール | `the module is not usable: guest imports hotloop_flow.context_set but was not given a context capability` |
| ディレクトリ名と `name` が違う | `the directory is called "x" and plugin.json says the plugin is "y"; they have to match` |

署名は、ディスクリプターを解析する前、モジュールをコンパイルする前に確認されるため、署名のないコードがコンパイルされることはありません。

## 2つの例

* `moving-average` は Rust です。直近 N 件のメッセージにわたって測定値を平均し、ウィンドウを自分のメモリに保持します。何も要求しません。`cargo build --locked --release --target wasm32-wasip1` を実行すると、`plugin.wasm` はビルドされた `moving_average.wasm` です。
* `stamp` は TinyGo です。各メッセージに時刻を追加するので、`clock` を要求します。TinyGo 自身のコンテナを使い、Podman でビルドします。`podman run --rm -v "$PWD/stamp:/src:ro" -v "$PWD/out:/out" -w /src docker.io/tinygo/tinygo:0.43.0 tinygo build -target=wasip1 -buildmode=c-shared -o /out/plugin.wasm .`

そのうち1つを改ざんして拒否されることを確認し、それらを読み込むテストがスキップされていれば失敗します。

FlowはGoの家です。ホスト、署名、CLI、すべてのテストがGoで、TinyGoの例もGoです。Rustの例があるのは、1つの言語でしか動かないプラグイン形式はプラグイン形式とは言えないからです。信号処理ライブラリも、たいていすでにRustで書かれています。これが、Goではない唯一の例についての文書化された理由です。ビルドに使うクレートは `serde` と `serde_json` で、どちらも許諾的なライセンスです。これらはFlowではなく、例のモジュールにコンパイルされます。

## プラグインの実際

* プラグインはベアメタルで実行されています(2026-11-17)。
* Kubernetesでは、プラグインファイルは `plugins.volume` を通じて、どのボリュームソースからでも届きます。ConfigMapは1 MiBの上限までプラグインを保持できるので、TinyGoの例ほどの大きさのプラグインにはclaimが必要です。
* プラグインにはネットワーク機能がなく、リクエストを送れません。
* Flow のテストは、他のすべてのノードと同じ子プロセスでプラグインを実際に実行します。プラグインの capability は、デプロイが与えるものと同じです。
* シェルから手で実行した `hotloop-flow test` はプラグインを読み込みません。デプロイゲートとエディターのテスト実行は読み込みます。

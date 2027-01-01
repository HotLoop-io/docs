---
title: "コネクター SDK"
description: "Web API を 1 つのファイルで記述すれば、すべての呼び出しがステップになります。公開仕様、作成とテストのツール、共有用インデックスを備えています。"
---

コネクターは、Web API の呼び出し方を記したファイルです。API の場所、サインインの方法、各呼び出しが受け取るもの、返すものを記します。Cascade は各オペレーションをステップに変えるので、書いたり実行したりするコードはありません。形式は公開されており(`connector schema` がその JSON Schema を出力します)、バージョン管理されています。そのため、誰が書いたコネクターでも、同じバージョンを読む Cascade であれば同じように動き、バイナリにはコネクターの作成、テスト、公開、インストールのためのツールが入っています。

コネクターは、HTTP ステップにできること、つまり 1 つのログインで 1 つの API を呼び出すことができます。それに加えて、名前のついた呼び出し、エディターでフォームになる入力、独自の認証情報タイプになるログイン、ファイルとしての共有があります。

## 置き場所

コネクターファイルは、起動時に一度だけ `HOTLOOP_CASCADE_CONNECTORS_DIR`(既定ではデータディレクトリ内の `connectors` フォルダー)から読み込まれます。読み込めないファイルは、何が問題かを示す警告をログに出してスキップされ、残りは読み込まれます。変更を反映するには再起動してください。`hotloop-cascade connector list` は、フォルダーの中身を示します。各オペレーションは `<connector>.<operation>` という名前のステップタイプです。コネクターに認証情報がある場合、それは Credentials 画面の独自の認証情報タイプになります。

すべての呼び出しは送信ポリシーを通るので、工場ネットワーク上の API は許可されている必要があります(`HOTLOOP_CASCADE_EGRESS_ALLOW`)。コネクターは自分で指定した 1 つのベースアドレスにしか到達できず、パスがそこから外れることはできません。

## ファイル

```yaml
connector: 1                 # the spec version; a build refuses one it doesn't read
name: acme-erp               # lowercase letters, digits, dashes; the steps are acme-erp.<operation>
title: Acme ERP
version: 1.2.0
description: Orders and parts from the Acme ERP.
credential:                  # optional: the login the steps use
  title: Acme ERP login
  fields:
    - {name: baseUrl, title: Base URL, required: true}
    - {name: token, title: API token, secret: true, required: true}
base: credential.baseUrl     # an https:// address, or credential.<field>
auth: {type: bearer, field: token}
headers: {X-Client: cascade} # sent on every call
operations:
  - name: getOrder
    title: Get an order
    method: GET              # GET, POST, PUT, PATCH or DELETE
    path: /orders/{id}
    params:
      - {name: id, title: Order id, in: path, required: true}
      - {name: expand, in: query, kind: boolean}
  - name: listOrders
    title: List orders
    method: GET
    path: /orders
    result: {path: data, each: true}
    paginate: {type: cursor, param: cursor, next: meta.next}
  - name: createOrder
    title: Create an order
    method: POST
    path: /orders
    params:
      - {name: customer, in: body, required: true}
      - {name: quantity, in: body, kind: integer}
      - {name: Idempotency-Key, in: header}
```

**auth** は `none`、`bearer`(`field` がトークンを保持)、`header`(`name` と `field`)、`query`(`name` と `field`)、または `basic` です。最後の場合は、`username` と `password` が認証情報のフィールドを指します。シークレットは認証情報の中に残り、ファイルには決して含まれません。

**params** はオペレーションの入力で、ステップのフォームになります。`in` は各入力の送り先を示します。`path` はパス内の `{name}` をエスケープして埋め、必須でなければなりません。ほかの送り先は `query`、`header`、`body` で、最後のものは送信される JSON オブジェクトのフィールドです。`kind` は `string`(既定)、`text`、`number`、`integer`、`boolean`、`object`、`list`、または `options`(`options: [a, b]` とともに)です。オブジェクトまたはリストは本文に入ります。型に合わない値や、空の必須値は、何かが送信される前にステップを停止します。ほかのステップ入力と同様、パラメーターは式にできます。

**result** は項目の場所を示します。`result` がなければ、応答が項目です。単なる値は `{"value": ...}`、テキストは `{"body": ...}`、空の応答は `{"status": 204}` です。`path` は応答の中へのドット区切りのパスです。`each: true` を指定すると、そこのリストは要素ごとに 1 項目になり、これがステップが多くの項目を出力する方法です。リストがあるべき場所が `null` の応答は、空のリストです。

**paginate** は、`result.each` を持つ GET で、リストを代わりにたどります。`type: cursor` はクエリパラメーター `param` でカーソルを送り、次のカーソルを応答の `next` から読みます。それが空または存在しなければ停止します。`type: page` は `start`(1)から数え上げ、項目のないページで停止します。どちらも `maxPages`(100)で停止します。

失敗した呼び出しは、API が返した内容を持つ失敗したステップで、組み込みコネクターと同じ方法で分類されます。ステップのリトライポリシーは 429 や 5xx を再試行し、4xx はそのままにし、`Retry-After` を尊重します。URL はキーを含むことがあるため、メッセージには決して入れません。

## 書き方

```bash
hotloop-cascade connector init acme -o acme.yaml     # a starting point
hotloop-cascade connector validate acme.yaml         # everything wrong with it, in one list
hotloop-cascade connector call acme.yaml getOrder \
    --param id=7 --credential baseUrl=https://erp.plant.lan --credential token=... \
    --allow erp.plant.lan                            # try one operation against the real API
hotloop-cascade connector schema > connector.schema.json   # for your editor
```

`call` は、ステップが行うのと同じコードでオペレーションを実行し、項目ごとに JSON を 1 行出力します。

## 公開とインストール

インデックスは、誰でもコネクターファイルの隣にホストできる静的ファイルで、背後で動くものは何もありません。

```bash
hotloop-cascade connector index ./published -o ./published/index.yaml
```

`index` は、フォルダー内のすべてのコネクターファイルを読み、それぞれを検査して、SHA-256 とともに一覧にします。フォルダーを任意の Web サーバーに置いてください。Cascade ホストでは次のようにします。

```bash
hotloop-cascade connector install acme --index https://plant.example/connectors/index.yaml
hotloop-cascade connector install acme --index ... --version 1.1.0
```

`install` は、インデックスを取得し、バージョン(既定では最新)を選び、インデックスの隣にあるファイルを取得します。ハッシュがインデックスのものと違う場合、または名前とバージョンが要求したものと違う場合、ファイルを拒否します。その後、ファイルを仕様に照らして検査し、それからはじめてコネクターディレクトリに書き込みます。読み込むには Cascade を再起動してください。インデックスは `install` を実行するときに一度指定し、Cascade が自分からインデックスを取得することは決してありません。

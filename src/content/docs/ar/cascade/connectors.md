---
title: "SDK الموصّلات"
description: "صِف واجهة API ويب في ملف واحد فيصبح كل استدعاء خطوة: المواصفة المنشورة وأدوات لتجربتها وفهرس لمشاركتها."
---

الموصّل ملف يقول كيف تستدعي واجهة API ويب. يقول أين توجد الواجهة، وكيف تسجّل الدخول، وماذا يقبل كل استدعاء وبماذا يجيب. يحوّل Cascade كل عملية إلى خطوة، دون شيفرة لتكتبها أو تشغّلها. والصيغة منشورة (يطبع `connector schema` مخطط JSON Schema الخاص بها) ولها إصدارات. لذلك يعمل موصّل كتبه أي شخص بالطريقة نفسها على أي Cascade يقرأ الإصدار نفسه، ويحوي الملف التنفيذي أدوات لكتابة موصّل وتجربته ونشره وتثبيته.

يستطيع الموصّل أن يفعل ما تفعله خطوة HTTP: أن يستدعي واجهة API واحدة بتسجيل دخول واحد. وما يضيفه هو استدعاء مسمّى، ومدخلات هي نموذج في المحرر، وتسجيل دخول هو نوع بيانات اعتماد قائم بذاته، والمشاركة كملف.

## أين توجد

تُقرأ ملفات الموصّلات مرة واحدة، عند البدء، من `HOTLOOP_CASCADE_CONNECTORS_DIR` (افتراضيًا المجلد `connectors` داخل مجلد البيانات). والملف الذي لا يُقرأ يُتخطى مع تحذير في السجل يقول ما الخطأ فيه، بينما يُحمَّل الباقي. أعد التشغيل لتطبيق تغيير. يقول `hotloop-cascade connector list` ما في المجلد. وكل عملية هي نوع خطوة اسمه `<connector>.<operation>`. وبيانات اعتماد الموصّل، إن كانت له، هي نوع بيانات اعتماد قائم بذاته في شاشة Credentials.

يمر كل استدعاء عبر سياسة الخروج، لذا يجب السماح بواجهة API على شبكة مصنعك (`HOTLOOP_CASCADE_EGRESS_ALLOW`). ولا يستطيع الموصّل بلوغ إلا العنوان الأساسي الواحد الذي يسمّيه، ولا يستطيع أي مسار مغادرته.

## الملف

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

**auth** هو `none` أو `bearer` (يحمل `field` الرمز) أو `header` (`name` و`field`) أو `query` (`name` و`field`) أو `basic`. وفي الأخير يسمّي `username` و`password` حقلي بيانات الاعتماد. تبقى الأسرار في بيانات الاعتماد؛ ولا يحتوي الملف أيًّا منها أبدًا.

**params** هي مدخلات العملية وتصبح نموذج الخطوة. يقول `in` أين يذهب كل واحد. يملأ `path` القيمة `{name}` في المسار، بعد تهريبها، ويجب أن يكون مطلوبًا. والأماكن الأخرى هي `query` و`header` و`body`، وهو حقل في كائن JSON المرسَل. و`kind` هو `string` (الافتراضي) أو `text` أو `number` أو `integer` أو `boolean` أو `object` أو `list` أو `options` (مع `options: [a, b]`). ويذهب الكائن أو القائمة في الجسم. والقيمة التي لا تناسب نوعها، أو المطلوبة الفارغة، توقف الخطوة قبل إرسال أي شيء. وكأي مدخل خطوة، يمكن أن يكون المعامل تعبيرًا.

يقول **result** أين العناصر. وبدون `result` تكون الإجابة هي العنصر. والقيمة المجردة هي `{"value": ...}` والنص هو `{"body": ...}` والإجابة الفارغة هي `{"status": 204}`. و`path` مسار منقّط داخل الإجابة. ومع `each: true` تصبح القائمة هناك عنصرًا لكل مدخل، وهكذا تُخرج الخطوة عناصر كثيرة. والإجابة التي هي `null` حيث يجب أن تكون قائمة هي قائمة فارغة.

يتجوّل **paginate** في قائمة نيابة عنك، لطلب GET مع `result.each`. يرسل `type: cursor` المؤشر في معامل الاستعلام `param` ويقرأ التالي من الإجابة عند `next`. ويتوقف عندما يكون فارغًا أو مفقودًا. ويعدّ `type: page` تصاعديًا من `start` (1) ويتوقف عند صفحة بلا عناصر. ويتوقف كلاهما عند `maxPages` (100).

الاستدعاء الفاشل هو خطوة فاشلة مع ما قالته واجهة API، مصنّفة كما تصنّف الموصّلات المدمجة. وتعيد سياسة إعادة المحاولة للخطوة محاولة 429 أو 5xx، وتترك 4xx، وتحترم `Retry-After`. ولا يوضع عنوان URL في رسالة أبدًا، لأنه قد يحمل مفتاحًا.

## كتابة موصّل

```bash
hotloop-cascade connector init acme -o acme.yaml     # a starting point
hotloop-cascade connector validate acme.yaml         # everything wrong with it, in one list
hotloop-cascade connector call acme.yaml getOrder \
    --param id=7 --credential baseUrl=https://erp.plant.lan --credential token=... \
    --allow erp.plant.lan                            # try one operation against the real API
hotloop-cascade connector schema > connector.schema.json   # for your editor
```

يشغّل `call` العملية كما ستفعل خطوة، عبر الشيفرة نفسها، ويطبع سطر JSON واحدًا لكل عنصر.

## النشر والتثبيت

الفهرس ملف ثابت يستطيع أي شخص استضافته بجانب ملفات الموصّلات، دون أن يعمل شيء خلفه:

```bash
hotloop-cascade connector index ./published -o ./published/index.yaml
```

يقرأ `index` كل ملف موصّل في المجلد، ويفحص كل واحد، ويسردها مع SHA-256 لكل منها. ضع المجلد على أي خادم ويب. على مضيف Cascade:

```bash
hotloop-cascade connector install acme --index https://plant.example/connectors/index.yaml
hotloop-cascade connector install acme --index ... --version 1.1.0
```

يجلب `install` الفهرس، ويختار الإصدار (الأحدث افتراضيًا)، ويجلب الملف من جوار الفهرس. ويرفض الملف إذا لم يكن تجزئته هي تجزئة الفهرس أو لم يكن اسمه وإصداره ما طُلب. ثم يفحص الملف مقابل المواصفة، وعندها فقط يكتبه في مجلد الموصّلات. أعد تشغيل Cascade لتحميله. تسمّي الفهرس مرة واحدة، عندما تشغّل `install`، ولا يجلب Cascade فهرسًا من تلقاء نفسه أبدًا.

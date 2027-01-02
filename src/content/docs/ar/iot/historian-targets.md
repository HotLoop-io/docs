---
title: "وجهات أرشيف البيانات"
description: "اكتب كل قراءة يحتفظ بها HotLoop أيضًا في PostgreSQL أو TimescaleDB أو SQL Server أو InfluxDB أو MySQL أو MariaDB الخاصة بالمصنع."
---

لدى مصنعك قاعدة بيانات أصلًا. يأخذ قسم IT نسخها الاحتياطية ويرقّعها ويوجّه Power BI إليها ويجيب عنها في التدقيق. ويحتفظ HotLoop بسجله الخاص أيضًا، وهذا يبقى. ولا ينبغي لأحد أن يتبنى قاعدة بيانات ثانية ليحصل على اتجاه، فيكتب HotLoop السجل في قاعدتك أيضًا.

كل قراءة يحتفظ بها المؤرشف المدمج تذهب إلى كل هدف. وهي القراءات نفسها، بعد المنطقة الميتة نفسها، بالجودة نفسها. والاتجاه المرسوم من الهدف والمرسوم في HotLoop يتفقان، لأنهما الصفوف نفسها.

الأهداف في HotLoop IoT وEdge وGateway. ليس لدى Relay سجل خاص به يلحق منه هدفًا. وعمله كله إيصال القراءات إلى Gateway، الذي يستطيع كتابتها في أي مكان.

يكتب HotLoop في قواعد البيانات هذه:

| النوع | الإصدارات التي جُرّب عليها | <span class="sr-only">التفاصيل</span> |
|---|---|---|
| PostgreSQL وTimescaleDB | PostgreSQL 16 مع TimescaleDB 2.30 | [أدناه](#postgresql-وtimescaledb) |
| Microsoft SQL Server | SQL Server 2025 CU9 | [أدناه](#microsoft-sql-server) |
| InfluxDB 2 و3 | InfluxDB 2.9.1 وInfluxDB 3 Core 3.12.0 | [أدناه](#influxdb-2-و3) |
| MySQL وMariaDB | MySQL 26.7.0 وMariaDB 13.0.2 | [أدناه](#mysql-وmariadb) |
| Kafka API (تدفق الأحداث) | Apache Kafka 4.4.0 وRedpanda 26.2.6؛ وTLS المتبادل وKerberos وOAuth وسجلات Avro وJSON Schema وProtobuf على Apache Kafka 4.4.0 | [أدناه](#واجهة-kafka-api-تدفق-الأحداث) |
| Amazon S3 والمخازن المتوافقة مع S3 | Garage 2.4.1 (موقَّع في منطقة خاصة به)؛ وAmazon S3 نفسه هو التالي | [أدناه](#amazon-s3-والمخازن-المتوافقة-مع-s3) |
| Azure Event Hubs وMicrosoft Fabric Eventstream | Apache Kafka 4.4.0 مع تسجيل الدخول الخاص بالخدمتين؛ وخدمات Azure نفسها هي التالية | [أدناه](#azure-event-hubs-وmicrosoft-fabric) |

## أضف وجهة

اذهب إلى **Settings, Historian targets, Add a target**، أو استدعِ `POST /api/historian/targets` (راجع [واجهة HTTP API](/ar/iot/api/#وجهات-المؤرشف)). والمسؤول وحده يستطيع إضافة هدف. والهدف مكان تذهب إليه بيانات المصنع، وتحديد المكان قرار المسؤول. ويرى كل من يستطيع قراءة الإعدادات الأهداف وحال كل واحد منها.

الهدف نوع وعنوان (`host` أو `host:port`) وقاعدة بيانات وجدول وتسجيل دخول. ويختم HotLoop كلمة المرور بالمفتاح نفسه الذي تُختم به بيانات اعتماد الأجهزة (`HOTLOOP_SECRET_KEY_FILE`، راجع [النسخ الاحتياطي والاستعادة](/ar/iot/backup/)). ولا تعيدها الـAPI أبدًا. ومن دون مفتاح يُرفض الهدف الذي له كلمة مرور. فتسجيل دخول قاعدة بيانات بنص صريح في نسخة احتياطية هو بالضبط ما وُجد المفتاح ليمنعه.

ينشئ HotLoop الجدول إن لم يكن موجودًا. لنفترض أن الجدول موجود ولم ينشئه HotLoop، فينقصه الأعمدة الستة أدناه. عندئذ يتوقف الهدف ويقول أي الأعمدة ناقصة. وهذا أفضل من رفض كل قراءة على حدة.

## تحقّق مما وصل إلى جدول الوجهة

للجدول الأعمدة الستة نفسها التي في سجل HotLoop الخاص، فيقرأ الاستعلام المكتوب لأحدهما الآخر:

| العمود | <span class="sr-only">التفاصيل</span> |
|---|---|
| `ts` | وقت أخذ القراءة، بالتوقيت العالمي UTC، حتى الميكروثانية |
| `device_id` | الجهاز |
| `tag_name` | الوسم |
| `value` | الرقم، أو فارغ إذا كانت القراءة نصية |
| `string_val` | النص، أو فارغ إذا كانت القراءة رقمية |
| `quality` | `good` أو `bad` أو `uncertain` |

المفتاح الأساسي هو `(device_id, tag_name, ts)`. والجهاز والوسم أولًا، لأن الاتجاه يسأل عن وسم واحد عبر الزمن. والمفتاح هو أيضًا سبب أن إرسال قراءة مرتين غير ضار: فهي صف واحد. وتعتمد المطابقة اللاحقة أدناه على ذلك.

## ماذا يحدث للقراءات حين تتوقف وجهة

هذا بالضبط ما يحدث حين يتوقف هدف، لأن هذا هو الجزء المهم.

**الاستقصاء (polling) لا ينتظر هدفًا أبدًا.** تذهب القراءات إلى الهدف عبر طابور في الذاكرة، بحجم طابور الـhistorian المدمج (`HOTLOOP_HISTORIAN_QUEUE_SIZE`). وتسليم القراءة لا يحجب أبدًا. والطابور الممتلئ يُسقط أقدم قراءة فيه ليفسح مكانًا. ويتبع الـhistorian المدمج القاعدة نفسها للسبب نفسه. فالطابور غير المحدود على pod له حد ذاكرة هو OOM kill. وتخسر المتراكم والبيانات الحية والعملية. والهدف خلف جدار حماية يبتلع كل حزمة يُختبر على ألا يعطّل شيئًا. والاستقصاء والـhistorian المدمج والإيقاف كلها تمضي.

**يلحق بما فاته حين يعود.** ما انتظر في الطابور يخرج أولًا. ثم تأتي القراءات التي اضطر الطابور إلى إسقاطها، مأخوذة من سجل HotLoop الخاص، الذي يحتفظ بها كلها. فلا تحدّد حجم نسخة ثانية على القرص ولا تملأ واحدة. ويعمل اللحاق ما دام HotLoop يحتفظ بسجله (`HOTLOOP_HISTORIAN_RETENTION_DAYS`، 90 يومًا افتراضيًا).

**إعادة التشغيل في المنتصف لا تنسى.** ما يستحقه الهدف نطاق زمني مكتوب في صفه. وليس كومة قراءات في الذاكرة. والإيقاف النظيف يكتب بالضبط ما هو مستحق. أما الانهيار فلا يستطيع، فيكتب HotLoop أين بدأت المشكلة، دون نهاية. ويفعل ذلك لحظة يتوقف الهدف أو يبدأ الإسقاط. ويرسل البدء التالي كل شيء من هناك.

**يقول بصوت عالٍ ما لا يستطيع إرساله.** هناك أمران لا يمكن اللحاق بهما، ويدخل كلاهما في سجل النظام، مع العدد والوقت:

- قراءات أقدم من احتفاظ HotLoop نفسه حين يعود الهدف. وقد ضاعت من HotLoop أيضًا، ويسمّي السجل النطاق بالضبط.
- قراءات ترفضها قاعدة بيانات الهدف رفضًا قاطعًا. ومثال ذلك قيمة لا يتسع لها عمودها، أو قيد check وضعه أحدهم على الجدول. ويقسّم HotLoop الدفعة حتى يجد القراءات التي لا تقبلها القاعدة. ولا تعطّل قراءة سيئة واحدة الباقي أبدًا، ويعدّها HotLoop مرفوضة. ويقول ذلك مرة واحدة في الدقيقة على الأكثر، لأن الوسم الذي لا تتسع له القاعدة يُرفض في كل poll.

قاعدة البيانات التي لا تسمح لـHotLoop بالدخول أصلًا **متوقفة**، ولا تكون "رافضة" أبدًا. ويشمل ذلك كلمة مرور خاطئة وعدم وجود إذن إدراج وجدولًا ينقصه عمود. وتنتظر القراءات، وفي اللحظة التي يصلح فيها أحدهم الأمر تصل. ولا يتخلى HotLoop عن قراءة إلا حين يكون الرفض عن القراءة نفسها.

قاعدة البيانات التي تقبل الاتصال ولا تجيب أبدًا **متوقفة** أيضًا، ويحتفظ HotLoop بثلاث محاولات منتظرة على الأكثر عليها. وتقول الحالة السبب، وتبدأ المحاولة التالية لحظة تنتهي واحدة من الثلاث. وصندوق المصنع الذي تعلق قاعدة بياناته يومًا كاملًا يحتفظ بثلاثة اتصالات مفتوحة ثابتة ولا يتراكم لديه شيء.

تُسجَّل كل خطوة في سجل النظام، تحت الموضوع `historian/<id>`:

```
warning  Historian target plant-pg (Plant historian) is down: dial tcp 10.20.0.9:5432: connect: connection refused.
         Readings wait in memory, up to 50000 of them; past that they're sent from HotLoop's own history when it's back.
info     Historian target plant-pg is back after 41m12s down. What waited in memory goes first.
warning  Historian target plant-pg couldn't keep up, and its queue dropped readings taken between
         2026-10-03T10:12:40Z and 2026-10-03T10:43:19Z (182211 readings dropped since HotLoop started).
         They go out from HotLoop's own history next.
info     Historian target plant-pg caught up: 182211 readings taken between 2026-10-03T10:12:40Z and
         2026-10-03T10:43:19Z went out from HotLoop's own history.
```

تعرض بطاقة Settings الأمر نفسه حيًّا. وتعرض الحالة (`writing` و`catching up` و`down` و`off`) ولماذا توقف. وتعرض كم ينتظر وما لا يزال مستحقًا.

ينتظر اللحاق دقيقة خلف أحدث قراءة مستحقة. وينتظر أيضًا أن يلحق الـhistorian المدمج. فالقراءة التي لا تزال في ذلك الطابور ليست في قاعدة البيانات بعد. والقراءة بعدها ستتخطاها إلى الأبد.

## أوقف هدفًا أو غيّره أو أزله

عند إيقافه لا يتلقى الهدف شيئًا ولا يستحق شيئًا عن مدة إيقافه. وما كان مستحقًا أصلًا يبقى مستحقًا. والتغيير (كلمة مرور جديدة، عنوان جديد) يبدأ الهدف من جديد بالإعدادات الجديدة. وما كان مستحقًا يبقى مستحقًا. وإزالة الهدف تنسى ما كان مستحقًا، وما يحمله أصلًا يبقى في قاعدة بياناته.

HotLoop الذي يخدم الواجهة وحده يكتب إلى الأهداف. أما المساعد `--mcp-stdio` الذي يعمل بجانبه فلا يكتب، لأن كل شيء سيخرج مرتين.

## PostgreSQL وTimescaleDB

```json
{"id":"plant-pg","name":"Plant historian","kind":"postgres","address":"db.plant.local","database":"plant",
 "username":"hotloop","password":"...","useTls":true}
```

- المنفذ الافتراضي 5432، والجدول `hotloop_history`. ويمكن للجدول أن يحمل schema (`history.hotloop`)، ويجب أن تكون موجودة.
- إن كان في قاعدة البيانات امتداد TimescaleDB، يكون الجدول الذي ينشئه HotLoop hypertable على `ts`. وإن فشل جعله كذلك، يبقى الجدول عاديًا ويقبل كل قراءة، ويقول سجل النظام لماذا.
- يحتاج تسجيل الدخول إلى الاتصال، وإنشاء الجدول أول مرة، والإدراج فيه. ويمكنك إنشاء الجدول بنفسك، بالأعمدة الستة أعلاه. ولا يحتاج تسجيل الدخول إلى أكثر من ذلك. وتسجيل الدخول الذي يقرأ الجدول ولا يدرج فيه هو هدف متوقف. وليس هدفًا يرفض القراءات.
- يفحص `useTls` شهادة الخادم (`sslmode=verify-full`)، بينما يشفّر `insecureSkipVerify` دون فحصها (`sslmode=require`). وبدون `useTls` لا يكون الاتصال مشفّرًا (`sslmode=disable`).
- تدخل NaN واللانهايات كما هي، لأن `double precision` يحملها.
- لا تُجهَّز العبارات مسبقًا، فـPgBouncer بوضع transaction أمام قاعدة البيانات لا بأس به.

هذا هو الجدول، إن فضّلت أن تنشئه بنفسك:

```sql
CREATE TABLE hotloop_history (
    ts         timestamptz      NOT NULL,
    device_id  text             NOT NULL,
    tag_name   text             NOT NULL,
    value      double precision,
    string_val text,
    quality    text             NOT NULL,
    PRIMARY KEY (device_id, tag_name, ts)
);
```

## Microsoft SQL Server

```json
{"id":"plant-sql","name":"Plant historian","kind":"sqlserver","address":"sql.plant.local","database":"plant",
 "username":"hotloop","password":"...","useTls":true}
```

- المنفذ الافتراضي 1433، والجدول `hotloop_history` في schema `dbo`. وتُستخدم schema مسبوقة (`history.hotloop`) كما هي، ويجب أن تكون موجودة.
- يجب أن تكون قاعدة البيانات موجودة، لأن HotLoop ينشئ الجدول لا قاعدة البيانات.
- الجدول الذي ينشئه HotLoop فيه `ts` بصيغة `datetime2(6)` والأسماء `nvarchar`. وفيه `value` بصيغة `float` و`string_val` بصيغة `nvarchar(max)`. والمفتاح الأساسي `(device_id, tag_name, ts)`. وذلك المفتاح هو سبب أن اسم الوسم يمكن أن يبلغ 380 حرفًا على الأكثر. ويرفض HotLoop الأطول كقراءة ويقول ذلك، لأن المفتاح clustered قد يبلغ 900 بايت.
- يحتاج تسجيل الدخول إلى الاتصال، وإنشاء الجدول أول مرة، والإدراج فيه. ويمكنك إنشاء الجدول بنفسك، بتلك الأعمدة الستة. وتسجيل الدخول الذي يقرأ الجدول ولا يدرج هو هدف متوقف. وليس هدفًا يرفض القراءات.
- **تدخل NaN واللانهايات بوقتها وجودتها ودون رقم.** فـ`float` في SQL Server لا يحملها، فتكون القراءة موجودة و`value` هو NULL.
- يشفّر SQL Server تسجيل الدخول بنفسه، فلا تعبر كلمة المرور بنص صريح أبدًا. ويشفّر `useTls` القراءات أيضًا ويفحص شهادة الخادم. ويشفّر `insecureSkipVerify` دون فحصها.
- القراءة الموجودة أصلًا تُتخطى، فإرسالها مرتين صف واحد.

هذا هو الجدول، إن فضّلت أن تنشئه بنفسك:

```sql
CREATE TABLE dbo.hotloop_history (
    ts         datetime2(6)  NOT NULL,
    device_id  nvarchar(64)  NOT NULL,
    tag_name   nvarchar(380) NOT NULL,
    value      float         NULL,
    string_val nvarchar(max) NULL,
    quality    varchar(16)   NOT NULL,
    CONSTRAINT PK_hotloop_history PRIMARY KEY CLUSTERED (device_id, tag_name, ts)
);
```

## MySQL وMariaDB

```json
{"id":"plant-mysql","name":"Plant historian","kind":"mysql","address":"mysql.plant.local","database":"plant",
 "username":"hotloop","password":"...","useTls":true}
```

نوع واحد يغطي الاثنين. فهما يتحدثان البروتوكول نفسه ويقبلان العبارات نفسها هنا، وكلاهما يعمل في مجموعة الاختبار.

- المنفذ الافتراضي 3306، والجدول `hotloop_history`. والاسم الذي يسبقه اسم قاعدة البيانات (`other.hotloop`) يُستخدم كما هو. ويجب أن تكون قاعدة البيانات موجودة، لأن HotLoop ينشئ الجدول لا قاعدة البيانات.
- الجدول الذي ينشئه HotLoop هو InnoDB. و`ts` فيه `DATETIME(6)` بتوقيت UTC، و`value` هو `DOUBLE` و`string_val` هو `LONGTEXT`. والمفتاح الأساسي `(device_id, tag_name, ts)`. والأسماء `utf8mb4_bin`. فأسماء وسوم HotLoop حساسة لحالة الأحرف والترتيب الافتراضي للخوادم ليس كذلك، فـ`Temp` و`TEMP` سيكونان مفتاحًا واحدًا. وذلك المفتاح هو سبب أن اسم الوسم يمكن أن يبلغ 512 حرفًا على الأكثر. ويرفض HotLoop الأطول كقراءة ويقول ذلك.
- **INSERT هو الامتياز الوحيد الذي يحتاجه** متى وُجد الجدول. أضف CREATE أول مرة إن فضّلت أن ينشئ HotLoop الجدول. ولا يقرأ HotLoop الجدول، ولا يستخدم `ON DUPLICATE KEY UPDATE`، الذي كان سيطلب UPDATE أيضًا. والقراءة الموجودة أصلًا تكرار على المفتاح الأساسي، ويتخطاها HotLoop.
- **تدخل NaN واللانهايات بوقتها وجودتها ودون رقم.** فـ`DOUBLE` لا يحملها، فيكون `value` هو NULL.
- والتكرار على فهرس فريد آخر أضافه أحدهم ليس القراءة نفسها. يرفضه HotLoop ويقول ذلك، كقيد check.
- يشفّر `useTls` ويفحص شهادة الخادم، بينما يشفّر `insecureSkipVerify` دون فحصها. وبدون `useTls` لا تعبر كلمة المرور بنص صريح مع ذلك. فتسجيل الدخول الافتراضي في MySQL 8 يرسلها مشفّرة بمفتاح الخادم. لكن من في المنتصف يستطيع استبدال ذلك المفتاح. فقل `useTls` لأي شيء ليس على سلك المصنع نفسه.

هذا هو الجدول، إن فضّلت أن تنشئه بنفسك:

```sql
CREATE TABLE hotloop_history (
    ts         DATETIME(6)  NOT NULL,
    device_id  VARCHAR(64)  CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL,
    tag_name   VARCHAR(512) CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL,
    value      DOUBLE       NULL,
    string_val LONGTEXT     CHARACTER SET utf8mb4 NULL,
    quality    VARCHAR(16)  NOT NULL,
    PRIMARY KEY (device_id, tag_name, ts)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
```

## InfluxDB 2 و3

```json
{"id":"plant-influx","name":"Plant historian","kind":"influxdb","address":"influx.plant.local:8086",
 "org":"plant","database":"hotloop","password":"<an API token>","useTls":true}
```

يتحدث هدف واحد مع InfluxDB 2 وInfluxDB 3، عبر HTTP عادي (`/api/v2/write`، line protocol، طوابع زمنية بالميكروثانية). وكلاهما يجيب عنه، فلا برنامج تشغيل لتثبيته ولا شيء لتختاره.

- المنفذ الافتراضي 8086، منفذ InfluxDB 2. ويستمع InfluxDB 3 على 8181 ما لم تغيّره، فاذكر المنفذ.
- `database` هو الـbucket. و`org` هي مؤسسة InfluxDB 2، وInfluxDB 2 يريد واحدة. وبدونها تكون كل كتابة 400 تقول ذلك، ويتوقف الهدف بتلك الرسالة. ولا مؤسسات في InfluxDB 3، فاتركها.
- `password` هو رمز API، ويحتاج إلى كتابة على الـbucket (InfluxDB 2) أو على قاعدة البيانات (InfluxDB 3). ولا ينشئ HotLoop الـbucket. والـbucket غير الموجود هو 404، أي هدف متوقف لا قراءات مرفوضة. وينشئ InfluxDB 3 قاعدة بيانات حين يُكتب إليها.
- `table` هو القياس (measurement)، `hotloop_history` ما لم تقل غير ذلك.
- القراءة نقطة. والجهاز والوسم هما tags، فكل وسم في HotLoop سلسلة واحدة. والرقم (`value`) أو النص (`string_val`) والجودة (`quality`) هي الحقول. وإرسال قراءة مرتين يكتب فوق نفسها.
- **تدخل NaN واللانهايات بوقتها وجودتها ودون حقل `value`.** فـline protocol لا يستطيع كتابتها.
- يحتفظ InfluxDB بنوع الحقل إلى الأبد (لكل shard في 2، ولكل عمود في 3). افترض أن شيئًا آخر كتب رقمًا في `string_val` أو نصًا في `value`. فتُرفض حينئذ قراءات HotLoop من النوع الآخر، وتُعدّ وتُسمّى في سجل النظام. وتدخل البقية.
- 401 أو 403 هدف متوقف لا رفض. يعني رمزًا لا يعرفه HotLoop، أو رمزًا لا يستطيع الكتابة. ولا يرمي HotLoop شيئًا، وتدخل القراءات لحظة يصحّ الرمز.
- يحوّل `useTls` إلى `https` ويفحص الشهادة، ولا يفحصها `insecureSkipVerify`.

### من الـ chart

يمكن للنشر أن يسمّي InfluxDB الخاص به، فلا يحتاج أحد إلى إضافته في Settings. وفي الـchart هو `historian.influx`: `address` (host:port) و`database` (الـbucket) و`org` و`existingSecret` الذي يحمل رمز API. وهو مفعّل افتراضيًا وينتظر عنوانًا، كما ينتظر ناشر edge broker. وعند البدء ينشئ HotLoop هدفًا اسمه `historian.influx.id`. وهو `influxdb` ما لم تغيّره. وإن كان الهدف موجودًا أصلًا، يحدّثه HotLoop.

يملك الـchart ما يسمّيه: العنوان والـbucket والمؤسسة والرمز. والهدف الذي أوقفه أحدهم في Settings يبقى متوقفًا. ويملؤها Unified namespace starter في EmberNET App Store. ويستخدم InfluxDB الذي يثبّته بجانب HotLoop وGrafana، فيقع السجل حيث يقرأ Grafana.

## واجهة Kafka API (تدفق الأحداث)

هدف Kafka تدفق لا قاعدة بيانات. كل قراءة يحتفظ بها المؤرشف تذهب إلى topic في Kafka. أعطه topic ثانيًا فيذهب إليه أيضًا كل سطر يكتبه HotLoop في سجل النظام الخاص به. ويشمل ذلك الإنذارات وصعود الأجهزة وهبوطها وتغييرات الإعداد. وهو يتحدث Kafka API، فيقبله Apache Kafka وRedpanda وأي شيء آخر يجيب عن ذلك البروتوكول. ويستخدم الطابور نفسه واللحاق نفسه من سجل HotLoop الخاص كأي هدف آخر. ويعد الوعد نفسه أيضًا: الـbroker المتوقف لا يبطّئ شيئًا.

```json
{"id":"plant-stream","name":"Plant event stream","kind":"kafka","address":"kafka1.plant.local:9093,kafka2.plant.local:9093",
 "table":"hotloop.tags","username":"hotloop","password":"...","useTls":true,
 "options":{"sasl":"scram-sha-512","caCert":"-----BEGIN CERTIFICATE-----...","eventsTopic":"hotloop.events"}}
```

- `address` قائمة brokers، مفصولة بفواصل، والمنفذ 9092 ما لم يُذكر. وواحد يكفي للبدء، لأن الـbroker يقول أين الباقي.
- `table` هو الـtopic للقراءات (`hotloop.tags` ما لم تقل غير ذلك). و`options.eventsTopic` هو الـtopic للأحداث. وهو `hotloop.events` حين تضيف الهدف من النموذج أو تتركه خارج استدعاء الواجهة البرمجية. وهو فارغ لعدم وجود أحداث. ولا يمكن أن يكون الاثنان الـtopic نفسه.
- ينشئ HotLoop الـtopics إن لم تكن موجودة، بالـpartitions والنسخ الافتراضية للـbroker نفسه. وتسجيل الدخول الذي لا يستطيع إنشاءها هدف متوقف بسبب الـbroker. أنشئ الـtopics أولًا إن كان لا يستطيع.
- `options.sasl` هو `scram-sha-512` أو `scram-sha-256` أو `plain`، مع `username` و`password`. ويرسل PLAIN كلمة المرور كما هي، فيرفضه HotLoop بدون `useTls`. وتسجيل الدخول الذي يرفضه الـbroker **متوقف**، مع "the broker refused the login" في الحالة. ولا يكون أبدًا "refusing readings".
- يفحص `useTls` شهادة الـbroker، والشهادة من CA الخاص بك توضع في `options.caCert` بصيغة PEM. ويشفّر `insecureSkipVerify` دون فحص.
- Mutual TLS وKerberos وOAuth وschema registry تُعدّ بالطريقة نفسها، في الأقسام أدناه.

### تسجيل الدخول

كل ما هنا على النموذج نفسه مع البقية (Settings, Historian targets)، وفي جسم الواجهة البرمجية نفسه. يكتب HotLoop الأسرار ولا يقرؤها أبدًا، وتقول الواجهة البرمجية أيها مخزَّن (`secretsSet`). والسر المتروك خارج تحديث يبقى كما هو، و`""` يمسحه. ويختمها HotLoop بالمفتاح في `HOTLOOP_SECRET_KEY_FILE`، كما كلمة المرور.

**Mutual TLS.** استخدمه لـbroker يطلب شهادة من كل عميل (`ssl.client.auth=required`). ضع شهادة العميل، وأي سلسلة وراءها، في `options.clientCert` بصيغة PEM. وضع مفتاحها في `secrets.clientKey`. وهو يعمل مع تسجيل دخول SASL فوقه أو بدونه، ويحتاج إلى `useTls`. والـbroker الذي يريد شهادة ولا يحصل على أي شهادة **متوقف**، بكلماته هو (`tls: certificate required`).

```json
{"kind":"kafka","address":"kafka.plant.local:9095","useTls":true,
 "options":{"caCert":"-----BEGIN CERTIFICATE-----...","clientCert":"-----BEGIN CERTIFICATE-----..."},
 "secrets":{"clientKey":"-----BEGIN PRIVATE KEY-----..."}}
```

**Kerberos (SASL/GSSAPI).** `options.sasl` هو `gssapi`. `username` هو الـ principal، `user` أو `user@REALM`. أعطِ الـ realm في `options.kerberosRealm` (أو اكتبه في الـ principal) والـ KDC في `options.kerberosKdc`، `host` أو `host:port` (88 إن لم يُذكر)، ويكتب HotLoop الملف `krb5.conf`؛ أو الصق `krb5.conf` كاملًا من عندك في `options.kerberosConfig`، وهو ما له الأولوية. اسم خدمة الوسيط هو `kafka` ما لم يقل `options.kerberosService` غير ذلك، والتذكرة التي يطلبها HotLoop هي `service/broker-host`، والمضيف تمامًا كما يعلنه الوسيط. سجّل الدخول بـ `password` أو بـ keytab في `secrets.keytab` (ملف keytab بترميز base64). وهو يعمل عبر TLS (`SASL_SSL`) ودونه (`SASL_PLAINTEXT`). والـ KDC الذي يرفض الـ principal يجعل الوجهة **down** مع سبب الـ KDC.

```json
{"kind":"kafka","address":"kafka.plant.local:9093","username":"hotloop","useTls":true,
 "options":{"sasl":"gssapi","kerberosRealm":"PLANT.EXAMPLE","kerberosKdc":"kdc.plant.local"},
 "secrets":{"keytab":"BQIAAAA..."}}
```

**OAuth (SASL/OAUTHBEARER).** اضبط `options.sasl` على `oauthbearer`. وHotLoop عميل لمزوّد الهوية لديك، وأي شيء فيه client credentials grant يعمل (Keycloak وEntra ID وOkta). و`username` هو client id، و`options.oauthTokenUrl` هو نقطة نهاية الرمز. و`secrets.oauthSecret` هو client secret، و`options.oauthScope` نطاق اختياري. ويأخذ HotLoop رمزًا حين يسجّل الاتصال الدخول ويحتفظ به حتى يكاد ينتهي. ويحتاج إلى `useTls`، لأن رمز bearer بمنزلة كلمة مرور لمن يقرؤه. والسر الذي يرفضه مزوّد الهوية **متوقف** بجوابه. والرمز الذي لا يقبله الـbroker شأن الـbroker.

```json
{"kind":"kafka","address":"kafka.plant.local:9096","username":"hotloop-kafka","useTls":true,
 "options":{"sasl":"oauthbearer","oauthTokenUrl":"https://idp.plant.local/realms/plant/protocol/openid-connect/token"},
 "secrets":{"oauthSecret":"..."}}
```

### الكتابة عبر سجل المخططات

حدّد `options.registryUrl` فتحمل السجلات مخططها برقمه، كما تكتبها مسلسِلات Confluent، فيقرؤها مستهلكو Confluent أنفسهم وksqlDB وFlink وSpark وkcat دون أي شيفرة منا. وهو يعمل مع أي سجل يتحدث واجهة REST الخاصة بـ Confluent: Confluent Schema Registry وApicurio Registry (عنوانه `/apis/ccompat/v7`) وKarapace وسجل Redpanda.

- `options.registryFormat` هو `avro` (الافتراضي متى وُجد عنوان registry) أو `json` (JSON Schema) أو `protobuf`.
- `options.registryUser` و`secrets.registryPassword` هما تسجيل الدخول الأساسي للـregistry، حين يكون له.
- يسجّل HotLoop مخططاته تحت `<topic>-value` (تسمية الـsubject الافتراضية في الـregistry) كل مرة يتصل الهدف. وتسجيل ما يحتفظ به الـregistry أصلًا لا يفعل شيئًا. وإن كان الـsubject يحمل مخططًا يتعارض هذا معه، يتوقف الهدف **متوقفًا** بكلمات الـregistry. ولا يكتب سجلات لا يستطيع أحد قراءتها.
- مع `https`، يسري `caCert` و`insecureSkipVerify` الخاصان بالهدف على الـregistry أيضًا.

قيمة كل سجل هي صيغة السلك: البايت `0`، ثم معرّف المخطط ذو 4 بايتات من السجل (big endian)، وفي Protobuf فهرس الرسالة `0`، ثم الحمولة: Avro ثنائي أو Protobuf أو، في JSON Schema، JSON نفسه الوارد أعلاه. ويبقى المفتاح `deviceId/tag`. ويذكر `content-type` القيمة `application/avro` أو `application/x-protobuf` أو `application/json`.

تقول المخططات الشيء نفسه الذي يقوله JSON، حقلًا بحقل. القراءة هي `ts` (`timestamp-micros` في Avro، و`ts_micros` في Protobuf، وسلسلة تاريخ ووقت في JSON Schema) و`deviceId` و`tag` و`value` (يقبل القيمة الفارغة) و`text` (يقبل الفارغة) و`nonFinite` و`quality` و`unit`؛ والحدث هو `at` و`severity` و`category` و`subject` و`actor` و`message` و`detail`، وهو JSON الذي كان السطر يحمله نصًّا في Avro وProtobuf. ولا يُضاف الحقل إلا مع قيمة افتراضية، فيواصل السجل المضبوط على التوافق مع الإصدارات السابقة قبولها.

Avro هو مرمّز HotLoop الخاص فوق [hamba/avro](https://github.com/hamba/avro) (MIT)؛ ويُكتب Protobuf بترميز السلك في مكتبة protobuf الخاصة بـ Go.

**ما يصل إلى topic القراءات.** يكتب HotLoop كائن JSON واحدًا لكل قراءة. والمفتاح هو `deviceId/tag`، فتبقى قراءات وسم واحد بالترتيب على partition واحد:

```json
{"ts":"2026-10-31T12:00:00.123456Z","deviceId":"press-01","tag":"Zone1_Temp","value":21.5,"quality":"good","unit":"°C"}
{"ts":"2026-10-31T12:00:00Z","deviceId":"press-01","tag":"Program","value":null,"text":"Grade A","quality":"good"}
{"ts":"2026-10-31T12:00:00Z","deviceId":"press-01","tag":"Speed","value":null,"nonFinite":"NaN","quality":"bad"}
```

الرقم هو `value`، والنص هو `text` مع `value` بقيمة null. ولا يستطيع JSON حمل NaN أو لانهاية، فتقول هذه `nonFinite` (`NaN` و`+Inf` و`-Inf`) ويكون `value` بقيمة null. ولا يفعل HotLoop سوى إضافة حقل إلى هذا ولا يغيّر حقلًا أبدًا. والترويسات هي `hotloop-type: reading` و`content-type: application/json`. وطابع السجل الزمني نفسه هو وقت إنتاجه، ووقت القراءة هو `ts`.

**ما يصل إلى topic الأحداث.** يكتب HotLoop كائن JSON واحدًا لكل سطر في سجل النظام. والمفتاح هو موضوعه، أو فئته حين لا موضوع له، والترويسة هي `hotloop-type: event`:

```json
{"at":"2026-10-31T12:00:00.456Z","severity":"warning","category":"alarm","subject":"press-01/Zone1_Temp",
 "actor":"system","message":"Zone 1 is over 250","detail":{"limit":250,"value":251.5}}
```

`detail` هو JSON الذي حمله السطر، بصيغة JSON، أو نص حين لا يكون JSON. ويترك HotLoop السطور التي عن أهداف المؤرشف نفسها، لأن broker متوقفًا كان سيبلّغ عن توقفه لنفسه.

**القراءات مرة واحدة على الأقل، والأحداث بأفضل جهد.**

- القراءات: تقرّ كل النسخ المتزامنة لدى الـbroker التسليم. واللحاق بعد انقطاع يتداخل مع ما خرج قبله، فقد تصل قراءة مرتين. و`deviceId` و`tag` و`ts` تسمّي التكرار، والمستهلك الذي يهتم يُسقط المكرَّر. والقراءة التي لا تصل إلى الـbroker أبدًا مستحقة وتُرسل من سجل HotLoop الخاص، كما في قاعدة بيانات.
- الأحداث هي التدفق الحي، بلا سجل يُلحَق منه. والحدث الذي يُنتَج بينما الـbroker غائب، أو بعد امتلاء المخزن المؤقت، يضيع. وتعدّه حالة الهدف (`eventsLost`)، وتقول بطاقة Settings ذلك.
- الـbroker الذي يختفي في منتصف كتابة يجعل الهدف **متوقفًا** خلال 25 ثانية. والقراءات في تلك الكتابة مستحقة. وكان franz-go سينتظر إلى الأبد كتابة لا يستطيع إثبات أنها لم تصل. ويتركه HotLoop يستسلم، ولهذا يمكن أن يحدث تكرار.
- القراءة الأكبر من أن تكون رسالة هي قراءة لن يقبلها الـbroker أبدًا. يرفضها HotLoop بنفسه ويعدّها ويسمّيها في سجل النظام. وبقية دفعتها ما زالت تذهب.

## Azure Event Hubs وMicrosoft Fabric

أرسل القراءات إلى Azure Event Hubs، أو إلى Microsoft Fabric Eventstream عبر نقطة نهايته المخصصة. وكلاهما يجيب على Kafka API عند المنفذ 9093. وهما نوعان، `eventhubs` و`fabric`. وكل ما سبق ينطبق عليهما. فـJSON على الـtopic والطابور واللحاق والوعد بمرة واحدة على الأقل كلها نفسها. وما يثبّتانه لك هو تسجيل الدخول.

```json
{"id":"cloud","name":"Plant to Azure","kind":"eventhubs",
 "password":"Endpoint=sb://plant.servicebus.windows.net/;SharedAccessKeyName=send;SharedAccessKey=...;EntityPath=press-line"}
```

- كلمة المرور هي **connection string** الذي تعطيه Azure للـevent hub. وهو تحت Settings, Shared access policies. وفي Fabric هو نقطة النهاية المخصصة لـEventstream، تبويب Kafka. ويقرأ HotLoop الـnamespace من `Endpoint=` والـhub من `EntityPath=`، فالسلسلة وحدها هدف كامل. وأعطِ `address` (`name.servicebus.windows.net`) و`table` (الـhub) أيضًا حين تكون السلسلة للـnamespace. وليس فيها `EntityPath`.
- TLS مفعّل، وتسجيل الدخول SASL PLAIN بالمستخدم `$ConnectionString`، والمنفذ 9093. ولا شيء من ذلك يتغير في هذين النوعين، ويُتجاهل `insecureSkipVerify`.
- **يجب أن يكون الـevent hub موجودًا.** لا تنشئ Azure واحدًا حين يطلب عميل Kafka، فلا يحاول HotLoop. والـhub غير الموجود هو الهدف متوقفًا، مع "there is no event hub named ...". ويتصل بنفسه متى أُنشئ الـhub.
- تدفق سجل النظام (`eventsTopic`) متوقف ما لم تضبطه عبر الواجهة البرمجية على hub ثانٍ أنشأته.
- يطلب الـproducer من كل نسخة أن تؤكد. ولا يطلب كتابة idempotent. وقد تصل إعادة المحاولة مرتين، وهو ما يقوله التدفق أصلًا: `deviceId` و`tag` و`ts` تسمّيه.
- تكفي سياسة shared access بصلاحية **Send**. والـnamespace في الفئة Basic ليس فيه نقطة Kafka إطلاقًا (حد Azure)، فاستخدم Standard أو أعلى.

**جرى التحقق من:** تسجيل الدخول وconnection string والـhub المفقود وعقد الهدف، مقابل Apache Kafka 4.4.0. ويغطي العقد الانقطاع وإعادة التشغيل والـbroker المعلّق والاحتفاظ. وعمل الـbroker مع TLS وتسجيل الدخول `$ConnectionString` وإنشاء الـtopics التلقائي متوقفًا. **التالي:** العقد نفسه على namespace في Azure Event Hubs وFabric Eventstream.

## Amazon S3 والمخازن المتوافقة مع S3

يمكنك كتابة القراءات كائنات في Amazon S3 أو أي شيء يتحدث واجهته البرمجية. ويشمل ذلك Garage (المخزن الذي يشغّله EmberNET نفسه) وMinIO وCeph وWasabi وCloudflare R2. وكل دفعة كائن JSON مفصول بأسطر جديدة، بقراءة في كل سطر. وهو JSON نفسه الذي يضعه نوع Kafka على topic (راجع أعلاه). فما يقرأ أحدهما يقرأ الآخر، ويقرؤه Athena وFabric وSpark وDuckDB كما هو.

```json
{"id":"archive","name":"Plant archive","kind":"s3","address":"","database":"plant-archive","table":"hotloop",
 "username":"AKIA...","password":"<secret access key>","options":{"region":"us-east-2"}}
```

- `address` هو نقطة النهاية. والفارغ يعني Amazon S3 في `options.region` (`s3.us-east-2.amazonaws.com`، عبر TLS). والمخزن الخاص بك `host:port`، مع `useTls` مفعّلًا أو متوقفًا بحسب إعداده. وتضع نقاط نهاية Amazon نفسها الـbucket في اسم المضيف. وكل نقطة نهاية أخرى تضعه في المسار، وهو ما يريده Garage وMinIO.
- `database` هو الـbucket و`table` هو المجلد فيه (`hotloop` ما لم تقل غير ذلك). ويجب أن يكون الـbucket موجودًا، لأن HotLoop لا ينشئ أيًّا منها.
- `username` هو access key id و`password` هو secret access key. ويحتاج المفتاح إلى `s3:PutObject` و`s3:ListBucket`، لأن HotLoop ينظر في الـbucket حين يتصل، ويكتب.
- `options.region` هي المنطقة التي يُوقَّع الطلب لها، `us-east-1` ما لم تقل غير ذلك. ولا يجيب Garage إلا عن المنطقة التي أُعدّ بها، ويقول ذلك.
- وCA المخزن ذي الشهادة الخاصة يوضع في `options.caCert`، كما في Kafka.

**كيف تبدو المفاتيح:** `hotloop/dt=2026-12-06/hh=14/20261206T143000.123456Z-1a2b3c4d.jsonl`. والمجلد والساعة هما لأول قراءة في الدفعة (UTC). والذيل ثمانية أرقام سداسية عشرية من تجزئة الدفعة نفسها. والدفعة نفسها المرسلة مرتين هي المفتاح نفسه وتستبدل نفسها. واللحاق بعد الانقطاع يتداخل مع ما خرج مباشرة. والدفعة التي تتداخل فقط كائن آخر، فالتدفق مرة واحدة على الأقل، كما في نوع Kafka. و`deviceId` و`tag` و`ts` تسمّي التكرار. والمجلدان `dt=` و`hh=` هما ما يقرؤه Athena وSpark كـpartitions.

المفتاح الخاطئ هو الهدف متوقفًا. وكذلك السر الخاطئ والمنطقة الخاطئة والـbucket غير الموجود. وتقول الحالة ما قاله S3. ولا يوجد Amazon SDK في HotLoop. فيوقّع HotLoop الطلبات بـSignature Version 4 بنفسه، ويُلزم اختباره الموقِّع بأمثلة Amazon المحلولة نفسها.

**جرى التحقق من:** عقد الهدف كله، ورفض تسجيل الدخول والمنطقة، وكل كائن قُرئ من جديد، مقابل Garage 2.4.1. ويغطي العقد الانقطاع وإعادة التشغيل والمخزن المعلّق والاحتفاظ. وفُحص الموقِّع مقابل مثالين من وثائق Amazon. **التالي:** العقد نفسه على Amazon S3 نفسه.

يتحدث HotLoop واجهة Kafka عبر [franz-go](https://github.com/twmb/franz-go) (BSD-3-Clause)، مع حزمة Kerberos فيها فوق [gokrb5](https://github.com/jcmturner/gokrb5) (برخصة متساهلة) وgolang.org/x/oauth2 (BSD-3-Clause) لرمز OAuth، وكلها مذكورة في `NOTICE`. وقد زادت حجم الملف التنفيذي نحو 5 MiB.

## ما الذي شُغّل عليه

جُرّب كل نوع من الوجهات على قاعدة البيانات أو الوسيط الحقيقيين، عبر انقطاع قُطع وأُعيد فعلًا: تنتهي الوجهة إلى أنها تحتفظ بالضبط بما يحتفظ به HotLoop، وإعادة التشغيل أثناء توقفها تلحق في التشغيل التالي، والوجهة التي تتعلق لا تعطّل الاستقصاء ولا أرشيف البيانات المدمج.

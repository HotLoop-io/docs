---
title: "وجهات أرشيف البيانات"
description: "اكتب كل قراءة يحتفظ بها HotLoop أيضًا في PostgreSQL أو TimescaleDB أو SQL Server أو InfluxDB أو MySQL أو MariaDB الخاصة بالمصنع."
---

يحتفظ HotLoop بسجله التاريخي الخاص، ولن يتغير ذلك. لكن المصنع لديه قاعدة بيانات بالفعل. فريق تقنية المعلومات ينسخها احتياطيًا ويحدّثها ويربط بها Power BI ويُسأل عنها في أي تدقيق، ولن يتبنى أحد قاعدتنا لمجرد عرض اتجاه. لذلك يكتب HotLoop السجل التاريخي في قاعدتهم أيضًا.

كل قراءة يحتفظ بها أرشيف البيانات المدمج تذهب إلى كل وجهة: القراءات نفسها، بعد النطاق الميت نفسه، وبالجودة نفسها. لا أكثر ولا أقل. الاتجاه المرسوم من الوجهة والاتجاه المرسوم في HotLoop متطابقان، لأنهما الصفوف نفسها.

الوجهات متاحة في HotLoop IoT وEdge وGateway. وليست في Relay: فليس له سجل تاريخي خاص يلحق منه الوجهة، وكل مهمة المرحّل هي إيصال القراءات إلى Gateway، الذي يستطيع كتابتها في أي مكان.

قواعد البيانات التي يكتب فيها HotLoop:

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

**الإعدادات، وجهات أرشيف البيانات، إضافة وجهة**، أو `POST /api/historian/targets` (انظر [واجهة HTTP API](/ar/iot/api/#وجهات-المؤرشف)). هذا للمسؤولين فقط، لأن الوجهة مكان تذهب إليه بيانات المصنع، وتحديد هذا المكان قرار المسؤول. كل من يستطيع قراءة الإعدادات يرى الوجهات وحالة كل منها.

الوجهة هي نوع وعنوان (`host` أو `host:port`) وقاعدة بيانات وجدول وحساب دخول. تُحكم كلمة المرور بالمفتاح نفسه الذي تُحكم به بيانات اعتماد الأجهزة (`HOTLOOP_SECRET_KEY_FILE`، انظر [النسخ الاحتياطي والاستعادة](/ar/iot/backup/)) ولا تخرج من الواجهة مرة أخرى. وبلا مفتاح تُرفض الوجهة التي لها كلمة مرور: فحساب دخول قاعدة البيانات بنص صريح داخل نسخة احتياطية هو بالضبط ما وُجد هذا المفتاح لمنعه.

ينشئ HotLoop الجدول إن لم يكن موجودًا. وإن كان موجودًا ولم ينشئه HotLoop (أي ليست فيه الأعمدة الستة أدناه)، تتوقف الوجهة وتذكر الأعمدة الناقصة، بدلًا من رفض كل قراءة على حدة.

## تحقّق مما وصل إلى جدول الوجهة

الأعمدة الستة نفسها الموجودة في سجل HotLoop التاريخي، فيقرأ استعلام كُتب لأحدهما الآخر:

| العمود | <span class="sr-only">التفاصيل</span> |
|---|---|
| `ts` | وقت أخذ القراءة، بالتوقيت العالمي UTC، حتى الميكروثانية |
| `device_id` | الجهاز |
| `tag_name` | الوسم |
| `value` | الرقم، أو فارغ إذا كانت القراءة نصية |
| `string_val` | النص، أو فارغ إذا كانت القراءة رقمية |
| `quality` | `good` أو `bad` أو `uncertain` |

المفتاح الأساسي هو `(device_id, tag_name, ts)`، الجهاز والوسم أولًا لأن الاتجاه يطلب وسمًا واحدًا عبر الزمن. وهذا المفتاح هو أيضًا سبب أن إرسال القراءة مرتين لا يضر: تبقى صفًا واحدًا. وآلية اللحاق أدناه تعتمد على ذلك.

## ماذا يحدث للقراءات حين تتوقف وجهة

هذا هو الجزء المهم، ولذلك إليك ما يحدث بالضبط.

**الاستقصاء لا ينتظرها أبدًا.** تصل القراءات إلى الوجهة عبر طابور في الذاكرة، بحجم طابور أرشيف البيانات المدمج (`HOTLOOP_HISTORIAN_QUEUE_SIZE`). تسليم القراءة لا يحجب أبدًا. والطابور الممتلئ يُسقط أقدم قراءة فيه ليفسح مكانًا، وهي القاعدة نفسها التي يتبعها أرشيف البيانات المدمج، للسبب نفسه: طابور بلا حد على pod له حد للذاكرة ينتهي بإيقاف OOM kill، وعندها تخسر المتراكم والبيانات المباشرة والعملية. والوجهة خلف جدار حماية يبتلع كل حزمة جُرّبت لئلا تعطّل شيئًا: لا الاستقصاء ولا أرشيف البيانات المدمج ولا الإيقاف.

**تلحق بالركب عندما تعود.** ما كان ينتظر في الطابور يذهب أولًا. وما اضطر الطابور إلى إسقاطه يذهب بعده، من سجل HotLoop التاريخي نفسه الذي يحتوي أصلًا على كل واحدة من تلك القراءات. لا توجد نسخة ثانية على القرص تحتاج إلى تحديد حجم أو ملء، ويعمل اللحاق ما دام HotLoop يحتفظ بسجله (`HOTLOOP_HISTORIAN_RETENTION_DAYS`، أي 90 يومًا ما لم تغيّره)، لا ما دام مخزن مؤقت يكفي.

**إعادة التشغيل في المنتصف لا تنسى.** ما تُدين به الوجهة هو مدى زمني مكتوب في صفّها، لا كومة قراءات في الذاكرة. الإيقاف السليم يدوّن بدقة ما هو مستحق. أما الانهيار فلا يستطيع، فلحظة تتوقف الوجهة أو تبدأ بالإسقاط يدوّن HotLoop أين بدأ ذلك، بنهاية مفتوحة. ويرسل التشغيل التالي كل شيء من هناك.

**تقول بصوت عالٍ ما لا تستطيع إرساله.** هناك أمران لا يمكن اللحاق بهما، وكلاهما يذهب إلى سجل النظام، مع عددهما ووقت أخذهما:

- قراءات أقدم من مدة الاحتفاظ في HotLoop عند عودة الوجهة. وقد زالت من HotLoop أيضًا. يذكر السجل المدى بدقة.
- قراءات ترفضها قاعدة بيانات الوجهة رفضًا قاطعًا: قيمة لا يتسع لها العمود، أو قيد check وضعه أحدهم على الجدول. تُقسَّم الدفعة حتى تُعثر القراءات التي لا تقبلها، فلا تعطّل قراءة سيئة واحدة بقية القراءات، وتُحتسب هذه على أنها مرفوضة. ويُذكر ذلك مرة واحدة في الدقيقة على الأكثر، لأن الوسم الذي لا تتسع له القاعدة يُرفض في كل استقصاء.

قاعدة البيانات التي لا تسمح لـ HotLoop بالدخول أصلًا (كلمة مرور خاطئة، لا إذن إدراج، نقص عمود في الجدول) **متوقفة**، وليست "رافضة" أبدًا. تنتظر القراءات، وفي اللحظة التي يصلح فيها أحدهم الأمر تُكتب. والرفض المتعلق بالقراءات نفسها وحده هو ما يُتخلى عنه.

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

تعرض بطاقة الإعدادات الأمر نفسه مباشرة: الحالة (`writing` و`catching up` و`down` و`off`)، وسبب التوقف، وكم ينتظر، وما لا يزال مستحقًا.

ينتظر اللحاق دقيقة خلف أحدث قراءة مستحقة، وينتظر لحاق أرشيف البيانات المدمج، لأن القراءة التي لا تزال في ذلك الطابور ليست في القاعدة بعد. والقراءة إلى ما بعدها كانت ستتخطاها إلى الأبد.

## أوقف وجهة أو غيّرها أو أزلها

عند إيقافها لا تستلم الوجهة شيئًا ولا يُستحق لها شيء عن مدة الإيقاف. وما كان مستحقًا لها قبل ذلك يبقى مستحقًا. والتغيير (كلمة مرور جديدة أو عنوان جديد) يبدأها من جديد بالإعدادات الجديدة، وما كان مستحقًا لها يبقى مستحقًا. وحذفها ينسي ما كان مستحقًا لها. وما تحتويه أصلًا يبقى في قاعدة بياناتها.

نسخة HotLoop التي تخدم الواجهة وحدها تكتب في الوجهات. ومساعد `--mcp-stdio` الذي يعمل بجانبها لا يفعل، وإلا خرج كل شيء مرتين.

## PostgreSQL وTimescaleDB

```json
{"id":"plant-pg","name":"Plant historian","kind":"postgres","address":"db.plant.local","database":"plant",
 "username":"hotloop","password":"...","useTls":true}
```

- المنفذ الافتراضي 5432. والجدول الافتراضي `hotloop_history`، ويمكن أن يحمل مخططًا (`history.hotloop`). ويجب أن يكون المخطط موجودًا.
- إذا كانت قاعدة البيانات تحتوي على إضافة TimescaleDB، فإن الجدول الذي ينشئه HotLoop هو hypertable على `ts`. وإذا فشل تحويله إلى ذلك، يبقى الجدول عاديًا، ويظل يقبل كل قراءة، ويذكر سجل النظام السبب.
- يحتاج حساب الدخول إلى الاتصال، وإنشاء الجدول في المرة الأولى (أو تنشئه أنت بالأعمدة الستة أعلاه)، والإدراج فيه. لا شيء آخر. وحساب الدخول الذي يستطيع قراءة الجدول لكن لا يستطيع الإدراج فيه هو وجهة متوقفة، لا وجهة ترفض القراءات.
- يتحقق `useTls` من شهادة الخادم (`sslmode=verify-full`). ويشفّر `insecureSkipVerify` دون التحقق منها (`sslmode=require`). وبدون `useTls` لا يكون الاتصال مشفرًا (`sslmode=disable`).
- تدخل NaN وقيم اللانهاية كما هي: يتسع لها `double precision`.
- لا تُجهَّز العبارات مسبقًا، فلا بأس بوضع PgBouncer بنمط المعاملات أمام قاعدة البيانات.

الجدول، إن أردت إنشاءه بنفسك:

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

- المنفذ الافتراضي 1433، والجدول `hotloop_history` في المخطط `dbo`. والمخطط المكتوب قبله (`history.hotloop`) يُستخدم كما هو، ويجب أن يكون موجودًا.
- يجب أن تكون قاعدة البيانات موجودة. ينشئ HotLoop الجدول لا قاعدة البيانات.
- الجدول الذي ينشئه HotLoop فيه `ts` من النوع `datetime2(6)`، والأسماء `nvarchar`، و`value` من النوع `float`، و`string_val` من النوع `nvarchar(max)`، والمفتاح الأساسي `(device_id, tag_name, ts)`. وهذا المفتاح هو سبب أن اسم الوسم لا يتجاوز 380 حرفًا، وأن الاسم الأطول يُرفض كقراءة ويُذكر ذلك: فالمفتاح المجمّع قد يبلغ 900 بايت.
- يحتاج حساب الدخول إلى الاتصال، وإنشاء الجدول في المرة الأولى (أو تنشئه أنت بهذه الأعمدة الستة)، والإدراج فيه. وحساب الدخول الذي يستطيع قراءة الجدول لكن لا يستطيع الإدراج هو وجهة متوقفة، لا وجهة ترفض القراءات.
- **تدخل NaN وقيم اللانهاية بوقتها وجودتها ودون رقم.** لا يتسع لها `float` في SQL Server. القراءة موجودة، و`value` هي NULL.
- يشفّر SQL Server عملية الدخول نفسها، فلا تعبر كلمة المرور أبدًا كنص صريح. ويشفّر `useTls` القراءات أيضًا ويتحقق من شهادة الخادم؛ ويشفّر `insecureSkipVerify` دون التحقق.
- القراءة الموجودة أصلًا تُتخطى، فإرسالها مرتين يعطي صفًا واحدًا.

الجدول، إن أردت إنشاءه بنفسك:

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

نوع واحد للاثنين: يتكلمان البروتوكول نفسه ويقبلان هنا العبارات نفسها، وكلاهما يُشغَّل في مجموعة الاختبارات.

- المنفذ الافتراضي 3306، والجدول `hotloop_history`. والاسم المسبوق بقاعدة البيانات (`other.hotloop`) يُستخدم كما هو. ويجب أن تكون قاعدة البيانات موجودة؛ ينشئ HotLoop الجدول لا قاعدة البيانات.
- الجدول الذي ينشئه HotLoop هو InnoDB فيه `ts` من النوع `DATETIME(6)` بالتوقيت العالمي UTC، و`value` من النوع `DOUBLE`، و`string_val` من النوع `LONGTEXT`، والمفتاح الأساسي `(device_id, tag_name, ts)`. والأسماء `utf8mb4_bin`، لأن أسماء الوسوم في HotLoop حساسة لحالة الأحرف بينما الترتيب الافتراضي collation في الخوادم ليس كذلك: فكان `Temp` و`TEMP` سيصيران مفتاحًا واحدًا. وهذا المفتاح هو سبب أن اسم الوسم لا يتجاوز 512 حرفًا، وأن الاسم الأطول يُرفض كقراءة ويُذكر ذلك.
- **INSERT هو الصلاحية الوحيدة التي يحتاجها** متى وُجد الجدول، وCREATE في المرة الأولى إن أردت أن ينشئه HotLoop. لا يقرأ الجدول، ولا يستخدم `ON DUPLICATE KEY UPDATE` الذي كان سيطلب UPDATE أيضًا: فالقراءة الموجودة أصلًا تكرار للمفتاح الأساسي، وتُتخطى.
- **تدخل NaN وقيم اللانهاية بوقتها وجودتها ودون رقم.** لا يتسع لها `DOUBLE`. و`value` هي NULL.
- التكرار على فهرس فريد آخر أضافه أحدهم ليس القراءة نفسها: تُرفض ويُذكر ذلك، كما في قيد check.
- يشفّر `useTls` ويتحقق من شهادة الخادم؛ ويشفّر `insecureSkipVerify` دون التحقق. وبدون `useTls` لا تعبر كلمة المرور أيضًا كنص صريح (تسجيل الدخول الافتراضي في MySQL 8 يرسلها مشفرة بمفتاح الخادم)، لكن أي طرف في المنتصف قد يستبدل ذلك المفتاح، فحدد `useTls` لكل ما ليس على شبكة المصنع الخاصة.

الجدول، إن أردت إنشاءه بنفسك:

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

الوجهة نفسها تتحدث مع InfluxDB 2 ومع InfluxDB 3 عبر HTTP العادي (`/api/v2/write`، line protocol، طوابع زمنية بالميكروثانية). كلاهما يستجيب لها، فلا يوجد مشغّل يُثبَّت ولا شيء يُختار.

- المنفذ الافتراضي 8086، منفذ InfluxDB 2. ويستمع InfluxDB 3 على 8181 ما لم تغيّره، فحدد المنفذ.
- `database` هو الـ bucket. و`org` هي مؤسسة InfluxDB 2، وInfluxDB 2 يريد واحدة: بدونها تكون كل كتابة خطأ 400 يقول ذلك، وتتوقف الوجهة بهذه الرسالة. أما InfluxDB 3 فلا مؤسسات فيه، فاتركها.
- `password` هو رمز API. يحتاج إلى صلاحية كتابة على الـ bucket (InfluxDB 2) أو على قاعدة البيانات (InfluxDB 3). لا ينشئ HotLoop الـ bucket. والـ bucket غير الموجود يعطي 404، وهذا يعني الوجهة متوقفة، لا قراءات مرفوضة. وينشئ InfluxDB 3 قاعدة بيانات عندما يُكتب فيها.
- `table` هو القياس measurement، و`hotloop_history` ما لم تحدد غير ذلك.
- القراءة نقطة. الجهاز والوسم هما tags، فكل وسم في HotLoop سلسلة series واحدة. والرقم (`value`) أو النص (`string_val`) والجودة (`quality`) هي حقول fields. وإرسال القراءة مرتين يكتب فوق نفسها.
- **تدخل NaN وقيم اللانهاية بوقتها وجودتها ودون حقل `value`.** لا توجد في line protocol طريقة لكتابتها.
- يثبّت InfluxDB نوع الحقل نهائيًا (لكل shard في الإصدار 2، ولكل عمود في الإصدار 3). فإذا كتب شيء آخر رقمًا في `string_val` أو نصًا في `value`، تُرفض قراءات HotLoop من النوع الآخر وتُحتسب وتُذكر في سجل النظام، وتدخل البقية.
- الخطأ 401 أو 403 (رمز لا يعرفه أو رمز لا يستطيع الكتابة) يعني الوجهة متوقفة، لا رفضًا: لا يُرمى شيء، وتدخل القراءات لحظة يصبح الرمز صحيحًا.
- يحوّل `useTls` إلى `https` ويتحقق من الشهادة؛ ولا يتحقق `insecureSkipVerify` منها.

### من الـ chart

يمكن لأي نشر أن يسمّي InfluxDB الخاص به حتى لا يضطر أحد إلى إضافته في الإعدادات. وهو في الـ chart `historian.influx`: `address` (المضيف:المنفذ) و`database` (الـ bucket) و`org` و`existingSecret` الذي يحمل رمز API. وهو مفعّل افتراضيًا وينتظر عنوانًا، كما ينتظر ناشر الحافة وسيطًا. عند البدء ينشئ HotLoop هدفًا باسم `historian.influx.id`. وهو `influxdb` ما لم تغيّره. وإذا كان الهدف موجودًا يحدّثه HotLoop. وما يسمّيه الـ chart، العنوان والـ bucket والمؤسسة والرمز، يملكه الـ chart. والهدف الذي أطفأه أحدهم في الإعدادات يبقى مطفأً. ويملأ مُبتدئ Unified namespace في متجر تطبيقات EmberNET هذه القيم. ويستخدم InfluxDB الذي يثبّته بجوار HotLoop وGrafana. وهكذا يصل السجل إلى حيث يقرؤه Grafana.

## واجهة Kafka API (تدفق الأحداث)

ليست قاعدة بيانات: بل تدفق. كل قراءة يحتفظ بها أرشيف البيانات تذهب إلى topic في Kafka، وإذا أعطيته topic ثانيًا فكذلك كل سطر يكتبه HotLoop في سجل النظام الخاص به (الإنذارات، وارتفاع الأجهزة وانقطاعها، وتغييرات الإعدادات). يتكلم واجهة Kafka API، فيقبله Apache Kafka وRedpanda وأي شيء آخر يجيب عن ذلك البروتوكول. الطابور نفسه، واللحاق نفسه من سجل HotLoop التاريخي، ومبدأ "الوسيط broker المتوقف لا يبطّئ شيئًا" نفسه كما في كل وجهة أخرى.

```json
{"id":"plant-stream","name":"Plant event stream","kind":"kafka","address":"kafka1.plant.local:9093,kafka2.plant.local:9093",
 "table":"hotloop.tags","username":"hotloop","password":"...","useTls":true,
 "options":{"sasl":"scram-sha-512","caCert":"-----BEGIN CERTIFICATE-----...","eventsTopic":"hotloop.events"}}
```

- `address` قائمة وسطاء مفصولة بفواصل، والمنفذ 9092 ما لم يُذكر. يكفي واحد للبدء: يخبرك الوسيط بمكان البقية.
- `table` هو topic القراءات (`hotloop.tags` ما لم تحدد غير ذلك). و`options.eventsTopic` هو topic الأحداث، وهو `hotloop.events` عندما تضيف الوجهة من النموذج أو تتركه خارج استدعاء API، وفارغ إن لم تُرِد أحداثًا. ولا يجوز أن يكون الاثنان topic واحدًا.
- ينشئ HotLoop الـ topics إن لم تكن موجودة، بالأقسام والنسخ المتماثلة الافتراضية للوسيط نفسه. وحساب الدخول الذي لا يستطيع إنشاءها وجهة متوقفة مع سبب الوسيط، فأنشئها أولًا إن كان حسابك لا يستطيع.
- `options.sasl` هو `scram-sha-512` أو `scram-sha-256` أو `plain`، مع `username` و`password`. يرسل PLAIN كلمة المرور كما هي، ولذلك يرفضه HotLoop بدون `useTls`. وحساب الدخول الذي يرفضه الوسيط **متوقف**، مع "the broker refused the login" في الحالة، وليس "يرفض القراءات" أبدًا.
- يتحقق `useTls` من شهادة الوسيط. فإذا وقّعتها جهة إصدار الشهادات CA الخاصة بك، فضع الـ CA في `options.caCert` بصيغة PEM. ويشفّر `insecureSkipVerify` دون التحقق.
- يُضبط TLS المتبادل وKerberos وOAuth وسجل المخططات بالطريقة نفسها، في الأقسام التالية مباشرة.

### تسجيل الدخول

كل ما في هذه القائمة موجود في النموذج نفسه مع بقية الإعدادات (الإعدادات، وجهات المؤرشف) وفي جسم API نفسه. تُكتب الأسرار ولا تُقرأ أبدًا: تذكر API أيّها محفوظ (`secretsSet`)، والسر الذي يُحذف في تحديث يبقى كما هو، بينما تمسحه القيمة `""`. وتُختم بالمفتاح الموجود في `HOTLOOP_SECRET_KEY_FILE`، مثل كلمة المرور.

**TLS المتبادل.** لوسيط يطلب شهادة من كل عميل (`ssl.client.auth=required`). ضع شهادة العميل وأي سلسلة خلفها في `options.clientCert` بصيغة PEM ومفتاحها في `secrets.clientKey`. وهو يعمل مع تسجيل دخول SASL فوقه أو من دونه، ويحتاج إلى `useTls`. والوسيط الذي يريد شهادة ولا يحصل عليها يصبح **down**، مع كلمات الوسيط نفسه (`tls: certificate required`).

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

**OAuth (SASL/OAUTHBEARER).** `options.sasl` هو `oauthbearer`. HotLoop عميل لمزوّد الهوية لديك (Keycloak أو Entra ID أو Okta أو أي نظام فيه منح بيانات اعتماد العميل): `username` هو معرّف العميل، و`options.oauthTokenUrl` نقطة نهاية الرمز، و`secrets.oauthSecret` سر العميل، و`options.oauthScope` نطاق اختياري. يأخذ HotLoop رمزًا عند تسجيل دخول الاتصال ويحتفظ به حتى يوشك على الانتهاء. ويحتاج إلى `useTls`، لأن رمز الحامل يعادل كلمة مرور لمن يقرؤه. والسر الذي يرفضه مزوّد الهوية يجعل الوجهة **down** مع ردّه؛ والرمز الذي لا يقبله الوسيط شأن الوسيط.

```json
{"kind":"kafka","address":"kafka.plant.local:9096","username":"hotloop-kafka","useTls":true,
 "options":{"sasl":"oauthbearer","oauthTokenUrl":"https://idp.plant.local/realms/plant/protocol/openid-connect/token"},
 "secrets":{"oauthSecret":"..."}}
```

### الكتابة عبر سجل المخططات

حدّد `options.registryUrl` فتحمل السجلات مخططها برقمه، كما تكتبها مسلسِلات Confluent، فيقرؤها مستهلكو Confluent أنفسهم وksqlDB وFlink وSpark وkcat دون أي شيفرة منا. وهو يعمل مع أي سجل يتحدث واجهة REST الخاصة بـ Confluent: Confluent Schema Registry وApicurio Registry (عنوانه `/apis/ccompat/v7`) وKarapace وسجل Redpanda.

- `options.registryFormat` هو `avro` (الافتراضي متى وُجد عنوان URL للسجل) أو `json` (JSON Schema) أو `protobuf`.
- `options.registryUser` و`secrets.registryPassword` هما تسجيل الدخول الأساسي للسجل، إن كان له.
- يسجّل HotLoop مخططاته تحت `<topic>-value` (تسمية الموضوع الافتراضية في السجل) في كل مرة تتصل فيها الوجهة. وتسجيل ما يحتويه السجل أصلًا لا يفعل شيئًا. وإذا كان الموضوع يحتوي مخططًا لا يتوافق معه هذا المخطط، تصبح الوجهة **down** مع كلمات السجل، بدلًا من كتابة سجلات لا يستطيع أحد قراءتها.
- مع `https` تنطبق `caCert` و`insecureSkipVerify` الخاصتان بالوجهة على السجل أيضًا.

قيمة كل سجل هي صيغة السلك: البايت `0`، ثم معرّف المخطط ذو 4 بايتات من السجل (big endian)، وفي Protobuf فهرس الرسالة `0`، ثم الحمولة: Avro ثنائي أو Protobuf أو، في JSON Schema، JSON نفسه الوارد أعلاه. ويبقى المفتاح `deviceId/tag`. ويذكر `content-type` القيمة `application/avro` أو `application/x-protobuf` أو `application/json`.

تقول المخططات الشيء نفسه الذي يقوله JSON، حقلًا بحقل. القراءة هي `ts` (`timestamp-micros` في Avro، و`ts_micros` في Protobuf، وسلسلة تاريخ ووقت في JSON Schema) و`deviceId` و`tag` و`value` (يقبل القيمة الفارغة) و`text` (يقبل الفارغة) و`nonFinite` و`quality` و`unit`؛ والحدث هو `at` و`severity` و`category` و`subject` و`actor` و`message` و`detail`، وهو JSON الذي كان السطر يحمله نصًّا في Avro وProtobuf. ولا يُضاف الحقل إلا مع قيمة افتراضية، فيواصل السجل المضبوط على التوافق مع الإصدارات السابقة قبولها.

Avro هو مرمّز HotLoop الخاص فوق [hamba/avro](https://github.com/hamba/avro) (MIT)؛ ويُكتب Protobuf بترميز السلك في مكتبة protobuf الخاصة بـ Go.

**ما يصل إلى topic القراءات.** كائن JSON لكل قراءة، بالمفتاح `deviceId/tag` ليبقى ترتيب قراءات الوسم الواحد في قسم واحد:

```json
{"ts":"2026-10-31T12:00:00.123456Z","deviceId":"press-01","tag":"Zone1_Temp","value":21.5,"quality":"good","unit":"°C"}
{"ts":"2026-10-31T12:00:00Z","deviceId":"press-01","tag":"Program","value":null,"text":"Grade A","quality":"good"}
{"ts":"2026-10-31T12:00:00Z","deviceId":"press-01","tag":"Speed","value":null,"nonFinite":"NaN","quality":"bad"}
```

الرقم هو `value`؛ والنص هو `text` مع `value` فارغة null؛ ولا يستطيع JSON حمل NaN أو اللانهاية، فتُكتب `nonFinite` (`NaN` و`+Inf` و`-Inf`) وتكون `value` فارغة null. وهذه الصيغة تُضاف إليها حقول فقط ولا تتغير أبدًا. الترويسات: `hotloop-type: reading` و`content-type: application/json`. والطابع الزمني للسجل نفسه هو وقت إنتاجه؛ أما وقت القراءة فهو `ts`.

**ما يصل إلى topic الأحداث.** كائن JSON لكل سطر في سجل النظام، مفتاحه موضوعه (أو فئته إن لم يكن له موضوع)، `hotloop-type: event`:

```json
{"at":"2026-10-31T12:00:00.456Z","severity":"warning","category":"alarm","subject":"press-01/Zone1_Temp",
 "actor":"system","message":"Zone 1 is over 250","detail":{"limit":250,"value":251.5}}
```

`detail` هو JSON الذي حمله السطر، كما هو بصيغة JSON، أو نص إذا لم يكن JSON. أما الأسطر المتعلقة بوجهات أرشيف البيانات نفسها فتُستبعد، وإلا أبلغ الوسيط المتوقف نفسه بأنه متوقف.

**التسليم مرة واحدة على الأقل، والأحداث بأفضل جهد.**
- القراءات: يؤكد التسليم كل نسخة متماثلة متزامنة، ويتداخل اللحاق بعد الانقطاع مع ما خرج فعلًا، فقد تصل القراءة مرتين. تحدد `deviceId` و`tag` و`ts` التكرار؛ والمستهلك الذي يهمه الأمر يُسقط المكرر. والقراءة التي لا تصل إلى الوسيط أبدًا تبقى مستحقة وتُرسل من سجل HotLoop التاريخي، كما في قاعدة البيانات.
- الأحداث هي التدفق المباشر. ولا يوجد سجل تاريخي لها يُلحق منه، فالحدث الذي يُنتج بينما الوسيط غائب، أو بعد امتلاء المخزن المؤقت، يضيع، وتحتسبه حالة الوجهة (`eventsLost`) وتذكره بطاقة الإعدادات.
- الوسيط الذي يختفي في منتصف كتابة يجعل الوجهة **متوقفة** خلال 25 ثانية، وتبقى القراءات في تلك الكتابة مستحقة. (وإلا انتظر franz-go إلى الأبد كتابة لا يستطيع إثبات أنها لم تصل؛ ويتركه HotLoop يستسلم، ولهذا يمكن أن يحدث تكرار.)
- القراءة التي لن يقبلها الوسيط أبدًا (أكبر مما يجوز للرسالة أن تكون) تُرفض وحدها، وتُحتسب وتُذكر في سجل النظام، ويخرج باقي دفعتها.

## Azure Event Hubs وMicrosoft Fabric

قراءات إلى Azure Event Hubs، وإلى Microsoft Fabric Eventstream عبر نقطته الطرفية المخصصة. كلاهما يستجيب على واجهة Kafka API عند المنفذ 9093. هما نوعان، `eventhubs` و`fabric`. وكل ما سبق ينطبق عليهما. هو JSON نفسه على الموضوع، والطابور نفسه، واللحاق نفسه، ومرة واحدة على الأقل نفسها. وما يضبطانه لك هو تسجيل الدخول.

```json
{"id":"cloud","name":"Plant to Azure","kind":"eventhubs",
 "password":"Endpoint=sb://plant.servicebus.windows.net/;SharedAccessKeyName=send;SharedAccessKey=...;EntityPath=press-line"}
```

- كلمة المرور هي **سلسلة الاتصال** التي يعطيها Azure لمركز الأحداث. تجدها في Settings وShared access policies. وفي Fabric هي نقطة Eventstream الطرفية المخصصة، تبويب Kafka. يقرأ HotLoop الـ namespace من `Endpoint=` والمركز من `EntityPath=`، فتكون السلسلة وحدها وجهة كاملة. أعطِ أيضًا `address` (`name.servicebus.windows.net`) و`table` (المركز) حين تكون السلسلة للـ namespace. ليس فيها `EntityPath`.
- TLS مفعّل، وتسجيل الدخول هو SASL PLAIN بالمستخدم `$ConnectionString`، والمنفذ 9093. لا يمكن تغيير أي من ذلك في هذين النوعين، ويُتجاهل `insecureSkipVerify`.
- **يجب أن يكون مركز الأحداث موجودًا.** لا ينشئ Azure واحدًا حين يطلبه عميل Kafka، لذا لا يحاول HotLoop ذلك. المركز غير الموجود يعني أن الوجهة متوقفة، مع «there is no event hub named ...». وتتصل من تلقاء نفسها حالما يُنشأ المركز.
- موجز سجل النظام (`eventsTopic`) متوقف ما لم تضبطه عبر API على مركز ثانٍ أنشأتَه.
- يطلب المنتِج من كل نسخة متماثلة أن تؤكد، ولا يطلب كتابة متكافئة (idempotent). قد تصل إعادة المحاولة مرتين، وهو ما يقوله التدفق أصلًا: `deviceId` و`tag` و`ts` تسمّيه.
- تكفي سياسة وصول مشترك بصلاحية **Send**. لا تملك مساحة الأسماء من المستوى Basic نقطة Kafka طرفية أصلًا (حدّ من Azure): استخدم Standard أو أعلى.

**تم التحقق:** من تسجيل الدخول وسلسلة الاتصال والمركز الناقص وكامل عقد الوجهة (الانقطاع وإعادة التشغيل والوسيط العالق والاحتفاظ). والدليل هو Apache Kafka 4.4.0 حقيقي مع TLS وتسجيل الدخول `$ConnectionString` وتعطيل الإنشاء التلقائي للمواضيع. **التالي:** تشغيل العقد نفسه على namespace من Azure Event Hubs وFabric Eventstream.

## Amazon S3 والمخازن المتوافقة مع S3

تُكتب القراءات كائناتٍ في Amazon S3، أو في أي شيء يتحدث واجهته. ذلك هو Garage (المخزن الذي تشغّله EmberNET بنفسها) وMinIO وCeph وWasabi وCloudflare R2. كائن لكل دفعة، بصيغة JSON مفصولة بأسطر جديدة، قراءة واحدة في كل سطر. هو JSON نفسه الذي يضعه نوع Kafka على موضوع (انظر أعلاه). فما يقرأ أحدهما يقرأ الآخر. وتقرؤه Athena وFabric وSpark وDuckDB كما هو.

```json
{"id":"archive","name":"Plant archive","kind":"s3","address":"","database":"plant-archive","table":"hotloop",
 "username":"AKIA...","password":"<secret access key>","options":{"region":"us-east-2"}}
```

- `address` هو النقطة الطرفية. الفارغ يعني Amazon S3 في `options.region` (`s3.us-east-2.amazonaws.com`، عبر TLS). والمخزن الخاص بك هو `host:port`، مع `useTls` مفعّلًا أو معطّلًا بحسب إعداده. تُعنوَن نقاط Amazon الطرفية بوضع الـ bucket في اسم المضيف. وكل نقطة أخرى تضعه في المسار، وهو ما يريده Garage وMinIO.
- `database` هو الـ bucket و`table` هو المجلد داخله (`hotloop` ما لم تحدد غير ذلك). يجب أن يكون الـ bucket موجودًا: لا ينشئ HotLoop أي واحد.
- `username` هو معرّف مفتاح الوصول و`password` مفتاح الوصول السري. يحتاج المفتاح إلى `s3:PutObject` و`s3:ListBucket` (ينظر HotLoop في الـ bucket عند الاتصال، ويكتب).
- `options.region` هي المنطقة التي يُوقَّع الطلب لها، `us-east-1` ما لم تحدد غير ذلك. لا يستجيب Garage إلا للمنطقة التي أُعدّ بها، ويقول ذلك.
- تُوضع CA الخاصة بمخزن له شهادة خاصة في `options.caCert`، كما في Kafka.

**شكل المفاتيح:** `hotloop/dt=2026-12-06/hh=14/20261206T143000.123456Z-1a2b3c4d.jsonl`. المجلد والساعة هما لأول قراءة في الدفعة (UTC). والذيل ثمانية أرقام سداسية عشرية من تجزئة الدفعة نفسها. الدفعة نفسها المرسلة مرتين هي المفتاح نفسه وتستبدل نفسها. واللحاق بعد انقطاع يتداخل مع ما خرج مباشرة. أما الدفعة التي تتداخل فقط فهي كائن آخر. فالتدفق إذن مرة واحدة على الأقل، كما في نوع Kafka. `deviceId` و`tag` و`ts` تسمّي المكرَّر. ومجلدا `dt=` و`hh=` هما ما تقرؤه Athena وSpark أقسامًا.

المفتاح الخاطئ يجعل الوجهة متوقفة. وكذلك السر الخاطئ والمنطقة الخاطئة والـ bucket غير الموجود. وتعرض الحالة ما قاله S3. لا يوجد Amazon SDK في HotLoop. يوقّع HotLoop الطلبات بنفسه بـ Signature Version 4. ويقيس الاختبار المُوقِّع بأمثلة Amazon المحلولة.

**تم التحقق:** من كامل عقد الوجهة (الانقطاع وإعادة التشغيل والمخزن العالق والاحتفاظ) ورفض تسجيل الدخول والمنطقة وكل كائن قُرئ مرة أخرى. والدليل هو Garage 2.4.1. ويُفحص المُوقِّع على مثالين من توثيق Amazon. **التالي:** تشغيل العقد نفسه على Amazon S3 نفسه.

يتحدث HotLoop واجهة Kafka عبر [franz-go](https://github.com/twmb/franz-go) (BSD-3-Clause)، مع حزمة Kerberos فيها فوق [gokrb5](https://github.com/jcmturner/gokrb5) (برخصة متساهلة) وgolang.org/x/oauth2 (BSD-3-Clause) لرمز OAuth، وكلها مذكورة في `NOTICE`. وقد زادت حجم الملف التنفيذي نحو 5 MiB.

## ما الذي شُغّل عليه

جُرّب كل نوع من الوجهات على قاعدة البيانات أو الوسيط الحقيقيين، عبر انقطاع قُطع وأُعيد فعلًا: تنتهي الوجهة إلى أنها تحتفظ بالضبط بما يحتفظ به HotLoop، وإعادة التشغيل أثناء توقفها تلحق في التشغيل التالي، والوجهة التي تتعلق لا تعطّل الاستقصاء ولا أرشيف البيانات المدمج.

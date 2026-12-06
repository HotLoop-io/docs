---
title: "خادم OPC UA"
description: "انشر الأجهزة والوسوم المهيأة كمساحة عناوين OPC UA للقراءة فقط، ليرى نظام SCADA الذي تملكه كل وسم دون برنامج تشغيل جديد."
---

يقوم خادم OPC UA في HotLoop، منذ الإصدار 4.13.0، بنشر الأجهزة والوسوم المهيأة في Gateway كمساحة عناوين OPC UA. وهكذا يستطيع عميل OPC UA من طرف ثالث، أو حزمة SCADA، أو HMI، أو أرشيف بيانات تاريخية، أو أداة اختبار مثل UaExpert أن يقرأ الوسوم الحية في Gateway دون أن يكتب أحد برنامج تشغيل لـ HotLoop للطرف الآخر.

On by default (`HOTLOOP_OPCUA_SERVER_ENABLED`), in the binary and in the Helm chart. It comes up with HotLoop authentication on and a login of its own, `opcua-reader`, which HotLoop makes with a generated password that Settings shows an admin (`GET /api/opcua/server`); it can read tags and values and nothing else. With HotLoop authentication off there are no users to log in as, so the server idles and says so (it does not refuse to start). If 4840 is taken by another OPC UA server on the box it idles and says so; a port you chose that cannot be bound is an error: opening a listener on a plant network is something a deployment does. Default port 4840. In the Helm charts the Services always publish 4840 (`opcuaServer.service.port`) and point at the container's named port, so a pod on the node's network that has to listen elsewhere (`opcuaServer.port`, because a CODESYS runtime holds the node's 4840) is still dialed on 4840 through its Service.

**It reads and writes.** A client whose user holds `values.write` writes a tag marked writable, through Safe writes: see [Writing a tag](#writing-a-tag). It serves the history of every tag as well: see [History](#السجل).

## ما الذي يُعرض

عقدة **Object** واحدة لكل جهاز مفعّل، تحت المجلد القياسي *Objects* مباشرة، وعقدة **Variable** واحدة لكل وسم مفعّل تحت جهازه. لا تُنشر الأجهزة والوسوم المعطّلة: ليس لها عامل ولا قراءة، ونشرها لن يضع أمام العميل سوى عقدة Bad دائمة. مساحة العناوين هي بالضبط ما يستطلعه وقت التشغيل.

كل شيء يعيش في مساحة أسماء واحدة، `urn:hotloop:ua:gateway`. معرّف URI لمساحة الأسماء ثابت، ولا يُشتق من اسم المضيف ولا من معرّف URI للتطبيق: يخزّن العميل العقدة على أنها URI زائد معرّف ويعيد إيجاد فهرس مساحة الأسماء عند كل اتصال، وURI يتغير مع اسم الـ pod كان سيجعل كل اشتراك مهيأ في مشروع SCADA يتيمًا. حدّد الفهرس من مصفوفة مساحات الأسماء في الخادم بواسطة URI، كما يفعل عميل حقيقي، ولا تفترض `ns=2`.

### NodeIds

المعرّفات سلاسل نصية وهي ثابتة:

| العقدة | معرّف NodeId |
|---|---|
| جهاز | `<deviceId>` |
| وسم | `<deviceId>/<tagName>` |
| خاصية `EngineeringUnits` / `EURange` لوسم | `~EngineeringUnits/<deviceId>/<tagName>` و`~EURange/…` |

شكل الوسم هو `model.TagKey.String()`، أي كتابة `device/tag` التي يستخدمها بقية الشيفرة أصلًا، فيتحول NodeId ومفتاح الوسم أحدهما إلى الآخر بواسطة `model.ParseTagKey`. لم يكن الفاصل `.` ليصلح: قد تحتوي معرّفات الأجهزة على نقاط، فقد يكون `a.b.c` الجهاز `a` مع الوسم `b.c` أو الجهاز `a.b` مع الوسم `c`. لا يمكن أن يحتوي معرّف الجهاز على شرطة مائلة، فأول شرطة مائلة هي دائمًا الحد، ويظل اسم الوسم الذي يحتوي على شرطات مائلة (مسارات التصفح في OPC UA ومواضيع MQTT فيها شرطات) يُحلّ إلى الجهاز الصحيح. تبدأ معرّفات الخصائص بـ `~`، وهو ما لا يستطيعه معرّف جهاز، فلا تتعارض خاصية مع وسم أبدًا، أيًّا كان اسم الوسم.

### السمات

| السمة | القيمة |
|---|---|
| `BrowseName` | معرّف الجهاز / اسم الوسم، في مساحة أسماء HotLoop |
| `DisplayName` | اسم الجهاز / اسم الوسم |
| `Description` | وصف الجهاز أو الوسم |
| `DataType` | انظر أدناه |
| `ValueRank` | قياسي (-1) |
| `AccessLevel`, `UserAccessLevel` | `CurrentRead` فقط (0x01) |
| `MinimumSamplingInterval` | فاصل الاستطلاع الفعلي للجهاز بالمللي ثانية؛ لا يمكن أن تتغير القيم أسرع مما يستطلعها وقت التشغيل، فيُرفع طلب العميل لمعدل أخذ عينات أسرع إلى هذا الفاصل |
| `Historizing` | false |

يحصل الوسم الذي له وحدة على خاصية `EngineeringUnits` (`EUInformation`، معرّف الوحدة -1 = "ليس رمز UNECE"، ونص الوحدة في `DisplayName`)، ويحصل الوسم الذي له نطاق على خاصية `EURange`. والوسم الذي ليس له أيٌّ منهما ليس له أيٌّ من الخاصيتين.

### أنواع البيانات

يختزل وقت التشغيل كل قراءة رقمية إلى float64 بالوحدات الهندسية، فالنوع المعلن هو خيار عرض يُتخذ في `kindForTag`، ويجب أن يكون نوعًا يمكن التعبير عن القيمة به دائمًا:

| `dataType` للوسم | نوع OPC UA |
|---|---|
| `bool`, `boolean`, `bit`, `coil`, `discrete` | Boolean |
| `string`, `text`, `char` | String |
| `int16` | Int16 |
| `uint16`, `word` | UInt16 |
| `int32`, `dint` | Int32 |
| `uint32`, `dword` | UInt32 |
| `uint64` | UInt64 |
| `int`, `int64` | Int64 (أعرض نوع بإشارة، فلا يفيض شيء) |
| أي شيء آخر، بما في ذلك `float` | Double |
| **أي نوع عدد صحيح له معامل قياس أو إزاحة** | **Double** |

الصف الأخير مهم: سجل `int16` بمعامل قياس 0.1 يقرأ 23.4، وقصّه إلى Int16 كان سيعطي العميل 23 بحالة Good. القيمة التي لا تتسع في نوعها المعلن، كوسم `int16` يسلّم 70000، تُبلَّغ بـ `BadOutOfRange` دون قيمة، ولا تُلَفّ أو تُقصّ أبدًا إلى شيء يبدو معقولًا. والوسم الرقمي الذي تحمل قراءته نصًا هو `BadTypeMismatch`.

### القيمة والجودة والطوابع الزمنية

تُجاب كل قراءة (وكل عينة اشتراك) من الذاكرة المؤقتة الحية لوقت التشغيل، وهي المصدر نفسه الذي يخدم `/api/values`، ولا تُجاب أبدًا من قاعدة البيانات. ويُشتق رمز الحالة من تلك القراءة **ومن حالة رابط الجهاز خلفها**، لأن الذاكرة المؤقتة وحدها لا تكفي: فهي تحتفظ بآخر قراءة أعادها الجهاز، والجهاز الذي سقط بعدها من الشبكة لا تزال له آخر قراءة تبدو جيدة تمامًا.

| رابط الجهاز | القراءة | الحالة | القيمة |
|---|---|---|---|
| متصل، سُلّم استطلاع واحد على الأقل في هذه الجلسة | جيدة | **Good** | مُرسلة |
| | غير مؤكدة | Uncertain | مُرسلة |
| | سيئة، أو جودة غير معروفة | Bad | لا شيء |
| متصل، لم يُسلَّم أي استطلاع بعد في هذه الجلسة | أي | BadWaitingForInitialData | لا شيء |
| متصل، لا شيء في الذاكرة المؤقتة إطلاقًا | n/a | BadWaitingForInitialData | لا شيء |
| أداء منخفض (الجلسة قائمة، والاستطلاعات تفشل أو ناقصة) | جيدة | **UncertainLastUsableValue** | مُرسلة |
| | غير مؤكدة | Uncertain | مُرسلة |
| | سيئة | Bad | لا شيء |
| منقطع الاتصال، أو قيد الاتصال، أو معطّل | أي | **BadNoCommunication** | لا شيء |
| لا عامل للجهاز | أي | BadOutOfService | لا شيء |
| وسم أو جهاز أُزيل | n/a | BadNodeIdUnknown | لا شيء |

لا يُبلَّغ Good إلا لجهاز متصل، في استطلاع من الجلسة الحالية، وقراءته جيدة. والوسم على جهاز منقطع الاتصال يقرأ Bad، وليس آخر قيمة له بحالة Good.

العمر غير داخل في الحساب عمدًا. فالمصادر المدفوعة بالأحداث (وسم MQTT/Sparkplug، واشتراك OPC UA) تحتفظ بقيمة لساعات بشكل مشروع لأن شيئًا لم يتغير، ووصفها بأنها قديمة بحسب الساعة سيكون خطأ؛ أما إن كان الجهاز لا يزال يسلّم البيانات فهذا شأن الرابط.

**الطابع الزمني للمصدر** هو الطابع الزمني للقراءة نفسها، وقت آخر مرة سُمع فيها من الجهاز، ويُبلَّغ حتى مع حالة Bad. **الطابع الزمني للخادم** هو وقت الإجابة عن القراءة. وكلاهما بالتوقيت العالمي المنسق UTC.

## الاشتراكات

يستطيع العملاء إنشاء اشتراكات وعناصر مراقَبة على متغيرات الوسوم وتلقي إشعارات تغيّر البيانات، وهكذا يستهلك عملاء SCADA الوسوم فعلًا. المراقبة في هذه المكتبة تتم بأخذ العينات: يقرأ الخادم كل عنصر مراقَب بفاصل أخذ العينات الخاص به (100 مللي ثانية على الأقل، وفاصل استطلاع الجهاز على الأقل) عبر المعالج نفسه الذي تستخدمه القراءة، ويُشعِر عندما تتغير القيمة أو الحالة. فتغيّر *الجودة*، كسقوط جهاز، يُعلَن بالطريقة نفسها التي يُعلَن بها تغيّر القيمة.

العنصر المراقَب على وسم أُزيل لا يُترك معلّقًا: يتلقى `BadNodeIdUnknown`.

## ما يراه العميل أثناء تغيّر التهيئة

عند إزالة وسم، تتلقى القراءات والعناصر المراقَبة عليه `BadNodeIdUnknown` فورًا، ويختفي فورًا من تصفح جهازه. وتبقى العقدة نفسها في جدول عقد الخادم نحو 5 ثوانٍ بعد ذلك، غير قابلة للوصول، ثم تُحذف. والجهاز المُزال يعمل بالطريقة نفسها تحت مجلد Objects.

التعديل لا يترك فجوة أبدًا. فالوسم أو الجهاز المعدَّل يُستبدل بنسخته الجديدة تحت NodeId نفسه في خطوة واحدة، فتتراءى لقراءة أو تصفح في تلك اللحظة النسخة القديمة أو الجديدة، ولا تتراءى "مجهول" أبدًا. وتستمر الاشتراكات عليه.

التأخير قبل الحذف ليس زينة. فـ Browse في المكتبة يقرأ قائمة مراجع العقدة ثم يبحث عن كل هدف دون إمساك قفل بين الخطوتين، وإذا اختفى هدف في الأثناء يفشل تصفح *الأب* بـ `BadNodeIdUnknown`، وكأن الجهاز أو مجلد Objects غير موجود. كنا نحذف العقد فورًا في السابق، وكان العميل الذي يتصفح جهازًا أثناء إزالة وسم، أو يقرأ وسمًا أثناء تعديل جهازه، قد يُقال له إن عقدة حقيقية تمامًا غير موجودة.

## Writing a tag

A client writes a tag's value the way it writes any OPC UA variable. The write goes through the same Safe writes gate every other door uses (the web UI, the API, an automation, MCP), so there is one set of rules and one audit trail. (The one other method the server answers is GetSecurityKeys, for the account that holds `pubsub.keys`: see [Security Key Service](#security-key-service). It returns keys and writes nothing.)

- the session's user must hold `values.write`, as `POST /api/write` needs. Such   a user is given the Operator role as well as Observer, and the node's   `UserAccessLevel` for that session then includes `CurrentWrite`. A viewer's   write is refused `BadUserAccessDenied`, and so is an anonymous session's;
- the tag must be marked `writable`. A writable tag's node says so in its   `AccessLevel` (`CurrentWrite`) before a client tries, and any other tag   answers `BadNotWritable`;
- `safety.allowWrites` decides whether anything can write at all (refused   `BadUserAccessDenied` when it is off), and the tag's range applies   (`BadOutOfRange`, never clamped);
- a device that is not connected answers `BadNoCommunication`, and one that   takes the write and fails it answers `BadCommunicationError`;
- every attempt, refused or not, is a row in the write audit with the user as   the actor and `opcua` as the source, and a certificate session writes as the   user its certificate is attached to.

Values are in engineering units, as they are read: a tag scaled by 0.1 takes `80.5` and the device gets register 805. The property nodes (engineering units and range) and the history cannot be written.

## Security Key Service

The server is also a Security Key Service for OPC UA PubSub (OPC 10000-14, section 8). A publisher or a subscriber, HotLoop's or anyone's, calls `GetSecurityKeys` on the PublishSubscribe object (`ns=0;i=14443`, method `ns=0;i=15215`) with a SecurityGroupId, a StartingTokenId (0 for the current key) and how many future keys it wants, and gets the policy, the first SecurityTokenId, the keys and the time to the next one. The keys rotate on their lifetime; see [Native drivers](/ar/iot/protocols/#opc-ua-pubsub-uadp) for the groups (`HOTLOOP_UADP_SKS_ENABLED`, on, and `HOTLOOP_UADP_SKS_GROUPS`) and for how a HotLoop publisher and subscriber fetch them.

Who may call it:

- a session on a **Sign and Encrypt** channel, as the specification asks; any other channel   gets `BadSecurityModeInsufficient`;
- a HotLoop user who can sign in over OPC UA (tags.read and values.read) **and** holds   `pubsub.keys`. The admin role holds every permission; any other user is given   `pubsub.keys` in an explicit permission list (`users.manage`). The user's session has   the SecurityKeyServerAccess role, which holds Call and nothing else; the account is an   Observer besides, so it browses and reads what an Observer does;
- for the groups the group's `users` list names, or any group when it names none. A group   that does not exist is answered `BadUserAccessDenied`, the same as one the user may not   have.

This is the one method the server answers. Every call that returns keys is in the system log with the user and the group.

## السجل

كل عقدة وسم تُؤرشَف تاريخيًا وتحمل مستوى الوصول HistoryRead. ويجيب الخادم عن خدمة HistoryRead في OPC UA من سجل HotLoop نفسه، وهي القراءات نفسها التي يخدمها `/api/history`، فيقرأ العميل على الطرف الآخر من اتصال OPC UA ما احتفظ به Gateway دون قاعدة بيانات ثانية. يحتاج المستخدم إلى ما تحتاجه قراءة القيمة (`tags.read` و`values.read`)، ويُتحقق منه كما يُتحقق في قراءة القيمة، لمستخدم الجلسة، وليس مرة واحدة عند تسجيل الدخول.

- **Raw** (`ReadRawModifiedDetails`): القراءات في نافذة، لكل منها جودتها الخاصة كحالة وطابعها الزمني الخاص. البداية قبل النهاية تقرأ للأمام، والبداية بعد النهاية تقرأ للخلف، الأحدث أولًا. تُدرج البداية وتُستثنى النهاية (OPC UA 10000-11، القسم 4.6)، إلا إذا طلب العميل الحدود، فتُضاف القراءة عند البداية أو قبلها وأول قراءة خارج النافذة عند النهاية. `NumValuesPerNode` هو عدد ما يعيده استدعاء واحد لعقدة؛ وما زاد على ذلك، أو على 10,000، يأتي في صفحات، لكل صفحة نقطة متابعة صالحة خمس دقائق ولاستخدام واحد (يُحتفظ بحد أقصى 1,000 في وقت واحد). والنافذة التي لا شيء فيها هي `Good_NoData`. ويُرفض السجل المعدَّل (`BadHistoryOperationUnsupported`): لا يُعدَّل هنا شيء ولا يُحذف أبدًا.
- **Processed** (`ReadProcessedDetails`): Average, Minimum, Maximum, Count,   Start, End and Total, over intervals of `ProcessingInterval` from the start   time, by Reading quality (README, "Reading quality"): only good readings   with a finite number count. An interval with none is `Good_NoData` (Count   says 0), and one with readings left out reads `Uncertain_DataSubNormal`, so   the number is never better than what was in it. Another aggregate is refused   for that node (`BadAggregateNotSupported`), a string tag has none, and a   window of more than 10,000 intervals or 500,000 readings is refused   (`BadTooManyOperations`) rather than cut short. Only a forward window with   both ends is answered.
- **At time** (`ReadAtTimeDetails`): ما كان يحمله الوسم في كل وقت، أي آخر قراءة له عند ذلك الوقت أو قبله، مختومة بالوقت المطلوب. لا يستكمل أبدًا، لأن القراءة قيمة أخذها شخص ما؛ والوقت الذي يسبق أول قراءة للوسم هو `Bad_NoData`.
- **الأحداث** لا تُخدَّم: `BadHistoryOperationUnsupported`. وليس للجهاز أو أي كائن آخر سجل كذلك، وعقدة الخاصية (`EngineeringUnits`، `EURange`) لا تحمل HistoryRead.

يحتفظ أرشيف البيانات التاريخية بقراءة عندما تتجاوز النطاق الميت، وليس عند كل استطلاع، فالوسم الهادئ له صفوف قليلة: اقرأ At time، أو نافذة Processed حول آخر قراءة لوسم، عندما تحتاج ما كان يحمله وليس فقط متى تغيّر. ويذكر `HistoryServerCapabilities` أن السجل يمكن قراءته وأن الاستدعاء يعيد 10,000 قيمة كحد أقصى.

## صحة الجهاز، للوحة تحكم EmberNet

يقرأ مدير المهام في لوحة التحكم المعالج والذاكرة والقرص واهتزاز الزمن الحقيقي لجهاز من الجهاز نفسه: ينشرها HotLoop كجهاز ويخدم الخادم سجلها ([السجل](#السجل))، فلا تقرأ لوحة التحكم قاعدة بياناتها لهذا الغرض أبدًا. ما الذي بُني، وكيف يُفعَّل:

* **الجهاز.** عند ضبط `HOTLOOP_BOX_HEALTH_NODE` (يضبطه الـ chart على اسم عقدة Kubernetes) ينشئ HotLoop جهازًا معرّفه هو هذا الاسم بالضبط، بالبروتوكول `boxhealth` ([برامج التشغيل الأصلية](/ar/iot/protocols/#صحة-الجهاز)). وسومه هي `cpu_util_pct` و`mem_util_pct` و`disk_util_pct` (القرص الخاص بالجهاز) و`data_util_pct` (وحدة التخزين التي يحتفظ HotLoop ببياناته عليها) و، فقط عندما يشير `HOTLOOP_BOX_HEALTH_JITTER_FILE` إلى ملف JSON الذي يكتبه وكيل زمن حقيقي، `rtos_jitter_core1_us` و`rtos_jitter_core2_us` و`rtos_jitter_core3_us`. ومعرّفات عقد OPC UA الخاصة بها في مساحة الأسماء `urn:hotloop:ua:gateway` بالمعرّف النصي `<device id>/<tag>`.
* **أرقام الجهاز.** يركّب الـ chart جذر المضيف على `/host` و`/proc` الخاص به على `/host/proc`، كلاهما للقراءة فقط، ويضبط اسم العقدة، **افتراضيًا** (`opcuaServer.dashboard.boxHealth.enabled: true`)، فيعمل مدير المهام في لوحة التحكم بمجرد تثبيت HotLoop. لا يُقرأ سوى statfs لـ `/host` وعدّادات المعالج والذاكرة، ولا تُضاف أي صلاحية. والعنقود الذي يفرض ملف Pod Security المقيَّد يرفض hostPath: اضبط هناك `enabled: false` (لا جهاز ولا تركيبات) أو `hostMount: false` (الجهاز موجود، لكن قرص الجهاز والمعالج يقرآن Bad ويقولان ما يجب تركيبه). ولا يحتاج الجهاز إلى خادم OPC UA.
* **تسجيل دخول يقرأ فقط ولا شيء غير ذلك.** ينشئ الـ chart المستخدم `embernet-dashboard-read` بـ `tags.read` و`values.read` بالضبط (قائمة صلاحيات صريحة، وليست دورًا أبدًا) عند أول تثبيت، ويحتفظ بكلمة مروره المولَّدة في الـ Secret `<release>-opcua-dashboard` (المفاتيح `username` و`password` و`password-hash`). والترقية لا تدوّرها أبدًا. والحساب الموجود لا تغيّره إعادة التشغيل أبدًا.
* **شهادة لوحة التحكم.** تنشئ لوحة التحكم الـ Secret `<release>-opcua-trust`، مفتاح واحد لكل شهادة باسم `<sha1 thumbprint>.crt`. يركّبه الـ chart، اختياريًا، على `/etc/hotloop/opcua-trust`، ويحتفظ الخادم بتلك الملفات في `trusted/` (`HOTLOOP_OPCUA_SERVER_TRUST_DIR`): عند البدء وكل 30 ثانية يُضاف الملف الجديد ويُعاد كتابة الملف المتغير ويُزال مجددًا الملف الذي يغادر الـ Secret. والملف الذي وضعه مشغّل في `trusted/` لا يُمس أبدًا، وهو يتقدم على مفتاح الـ Secret الذي يحمل الاسم نفسه.
* **المنفذ.** يسرد الـ Service الخاص بالإصدار نفسه (الذي تكتشفه لوحة التحكم) منفذ OPC UA 4840 عندما يكون الخادم مفعّلًا، بجانب الـ Service الخاص بخادم OPC UA.

يبقى الخادم كما كان: Basic256Sha256 SignAndEncrypt، دون جلسات مجهولة، ودون الثقة بكل شيء.

## نموذج الأمان

### النقل

تستخدم القنوات الآمنة سياسات المكتبة في Sign وSignAndEncrypt. **تُقدَّم `Basic256Sha256` في الوضعين**، وهذا ما ينبغي للعميل أن يختاره.

**سياسة الأمان None اختيار صريح** (`HOTLOOP_OPCUA_SERVER_ALLOW_INSECURE`، الافتراضي false)، مع تحذير عند البدء إذا كانت مفعّلة. وعندما تكون معطّلة لا تُعلَن أي نقطة نهاية None، والعميل الذي يفتح قناة None على أي حال لا يستطيع سوى الاكتشاف: تُرفض كل خدمة أخرى. وحتى عند تفعيلها يظل اسم المستخدم وكلمة المرور يسافران داخل رمز مشفّر (سياسة الرمز هي `Basic256Sha256`، وليست None أبدًا)، مع أن كل قيمة يقرأها العميل بعد ذلك غير محمية.

**السياسات المهملة معطّلة افتراضيًا.** أهملت OPC Foundation السياستين `Basic128Rsa15` (RSA بحشو PKCS#1 v1.5) و`Basic256` (SHA-1). في الإصدارات السابقة كانت كلتاهما تُقدَّمان في كل قائمة نقاط نهاية دون وسيلة لإزالتهما. ويقرر `HOTLOOP_OPCUA_SERVER_ALLOW_DEPRECATED_POLICIES` (في الـ chart: `opcuaServer.allowDeprecatedPolicies`، الافتراضي `false`) الأمر:

- **معطّل (الافتراضي، في التثبيتات الجديدة والترقيات).** لا تظهر أي من السياستين في أي نقطة نهاية يُخبَر بها العميل، والعميل الذي يفتح قناة آمنة بإحداهما يُرفض عند فتح القناة، قبل أي جلسة أو تسجيل دخول. العملاء الذين يستخدمون `Basic256Sha256` أو `Aes128_Sha256_RsaOaep` أو `Aes256_Sha256_RsaPss` لا يتأثرون.
- **مفعّل.** تُقدَّم كلتاهما مجددًا في Sign وSignAndEncrypt، لعميل قديم لا يتحدث بشيء أحدث، مع تحذير عند البدء. فعّله فقط إلى أن يُحدَّث ذلك العميل.

العميل الذي توقف عن الاتصال بعد الترقية ويستخدم إحدى هاتين السياستين يُظهر أن القناة تُرفض؛ فعّل الإعداد، أو انقل العميل إلى `Basic256Sha256`.

### شهادة الخادم

إذا ضُبط `HOTLOOP_OPCUA_SERVER_CERT_FILE` و`_KEY_FILE`، يُستخدم زوج RSA هذا كما هو. وإلا **تُولَّد عند أول بدء شهادة نسخة تطبيق موقَّعة ذاتيًا وتُحفظ** تحت `HOTLOOP_OPCUA_SERVER_PKI_DIR` (`own/cert.pem` و`own/key.pem`، المفتاح بوضع 0600)، فيقدّم البدء التالي الشهادة نفسها ولا يُسأل العميل الذي قيل له مرة أن يثق بها مرة أخرى. وعند كل بدء، ما دامت الشهادة موقَّعة ذاتيًا، يُسجَّل تحذير مع بصمتها SHA-1، وهي الصيغة التي تعرضها أدوات OPC UA، ليتمكن المشغّل من مقارنتها بما يعرضه العميل.

تذكر الشهادة ما يتحقق منه عملاء OPC UA، وهو ما لا تفعله شهادة TLS العادية: **URI التطبيق** (`HOTLOOP_OPCUA_SERVER_APPLICATION_URI`، الافتراضي `urn:hotloop:gateway`، مع `:<siteId>` عند ضبط موقع) في الأسماء البديلة للموضوع من نوع URI، وأسماء المضيفين والعناوين التي يستخدمها العملاء (مضيف نقطة النهاية، و`HOTLOOP_OPCUA_SERVER_CERT_HOSTS`، و`localhost`، وعنوان الحلقة الراجعة، واسم مضيف هذا الجهاز) كـ DNS وIP SAN، واستخدامات المفتاح التي يسردها الجزء 6 لنسخة تطبيق. RSA-2048، خمس سنوات.

تُستبدل الشهادة المحفوظة، مع تحذير بأن على العملاء أن يثقوا بالجديدة، فقط إذا لم تعد قادرة على أداء عملها: بقي لها أقل من 30 يومًا، أو URI تطبيق لم يعد يطابق التهيئة، أو مضيف مهيأ لا تغطيه، أو مفتاح لا يمكن قراءته.

**اسم مضيف الجهاز ليس مضيفًا مهيأً.** يدخل في شهادة جديدة، لكن الشهادة المحفوظة تبقى عندما يتغير اسم المضيف. ففي الحاوية يكون اسم المضيف معرّف الحاوية، وفي Kubernetes هو اسم الـ pod، فيتغير مع كل إعادة نشر. وإلى أن أُصلح هذا كان يُحتسب، وكانت كل ترقية لـ Gateway في حاوية تنتج شهادة جديدة: فكان Ignition، الذي قيل له أن يثق بالقديمة، يرفض الخادم بـ `Bad_SecurityChecksFailed` حتى يثق به أحد مجددًا، على كل عميل، بعد كل نشر. يصل العملاء إلى الخادم عبر `HOTLOOP_OPCUA_SERVER_ENDPOINT_HOST` و`_CERT_HOSTS`؛ اضبطهما، فتعيش الشهادة حتى يقترب انتهاؤها. (والـ Gateway الذي لم يُضبط له مضيف نقطة نهاية يستخدم اسم مضيف الجهاز كمضيف لنقطة النهاية، وهذا يُحتسب، لأنه ما يُقال للعملاء. سبب آخر لضبطه.)

**قد يكون المفتاح غير صالح للاستخدام، والخادم يرفضه.** نحو مفتاح RSA واحد من كل عشرين لا يستطيع حمل تسجيل دخول OPC UA مشفّر، وكل تسجيل دخول مشفّر بذلك المفتاح يفشل عندئذٍ، في كل مرة، ولا يرى العميل سوى "أُغلقت القناة الآمنة". الجلسات المجهولة وغير المشفّرة لا تتأثر، وهذا ما يجعل تشخيصه خطأً سهلًا. يُسحب المفتاح المولَّد من جديد إلى أن لا يكون من هذه المفاتيح؛ والمفتاح الذي يقدمه مشغّل ويكون منها يُرفض عند البدء بخطأ يذكر السبب.

### شهادات تطبيقات العملاء

يوثّق OPC UA التطبيق كما يوثّق المستخدم. يحتفظ الخادم بقائمة ثقة في `<PKI_DIR>/trusted/`: العميل الذي ليست شهادته هناك يُرفض عند القناة الآمنة، وتُكتب شهادته في `<PKI_DIR>/rejected/`. **للموافقة على عميل، انقل شهادته من `rejected/` إلى `trusted/`**، دون إعادة تشغيل؛ يُقرأ الدليل عند كل اتصال. ويُمرَّر `<PKI_DIR>/issuers/` و`<PKI_DIR>/crl` كما هما لشهادات العملاء التي تصدرها جهة CA.

يتخطى `HOTLOOP_OPCUA_SERVER_TRUST_ALL_CLIENT_CERTS` (الافتراضي false، مع تحذير عند البدء) هذه الخطوة. وهو يزيل توثيق التطبيق فقط: ويظل على المستخدم أن يوثّق نفسه باسم مستخدم وكلمة مرور HotLoop.

### من يستطيع تسجيل الدخول

**اسم المستخدم وكلمة المرور، مقابل مستخدمي HotLoop أنفسهم.** هناك قاعدة بيانات واحدة للمستخدمين، وليس مخزنًا ثانيًا لبيانات الاعتماد: يبحث المصادِق عن المستخدم بـ `store.User` نفسه الذي يستخدمه تسجيل دخول HTTP، ويقارن بتجزئات bcrypt نفسها (`auth.CheckPassword`)، ويوحّد اسم المستخدم بالطريقة نفسها (أحرف صغيرة، دون مسافات في الطرفين)، وينفّذ مقارنة bcrypt واحدة سواء وُجد المستخدم أم لا حتى لا يكشف زمن الاستجابة أي الأسماء حقيقية، ويرفض الحساب المعطّل. والمستخدم المجهول، وكلمة المرور الخاطئة، والمستخدم المعطّل، والمستخدم دون الصلاحية، كلهم يتلقون الإجابة نفسها `BadUserAccessDenied`.

**لا يستطيع المستخدم قراءة الوسوم إلا إذا منح دوره `tags.read` و`values.read`**، وهو الزوج نفسه الذي تحمي به واجهة HTTP البرمجية `/api/tags` و`/api/values`، ويُحسم عبر `auth.Permissions` و`auth.Allows` نفسيهما، فيتصرف الدور المدمج وقائمة الصلاحيات الصريحة تمامًا كما هناك. المطلوب كلاهما لأن عميل OPC UA يتصفح قائمة الوسوم ويقرأ القيم عبر اتصال واحد، والمستخدم الذي مُنح واحدًا فقط كان سيحصل على الآخر مجانًا. وكل دور مدمج يملك `values.read` يملك أيضًا `tags.read`؛ ولهذا أثر فقط على مستخدم له قائمة صلاحيات صريحة.

**تُفحص الصلاحيات عند الاستخدام، وليس عند تسجيل الدخول فقط.** تطلب المكتبة أدوار الجلسة عند كل تصفح وقراءة وعينة اشتراك؛ وتُجاب من ذاكرة مؤقتة قصيرة العمر (10 ث) لقاعدة بيانات المستخدمين. المستخدم الذي يُعطَّل أو يُحذف أو تُسحب صلاحياته يفقد الوصول على جلسة قائمة خلال ذلك الفاصل، وتتحول عناصره المراقَبة إلى Bad، بدل أن يكون ذلك عند إعادة اتصال عميله في المرة التالية. والبحث الذي يفشل يُحتسب "لا".

**Anonymous sessions are off** (`HOTLOOP_OPCUA_SERVER_ALLOW_ANONYMOUS`) and no anonymous token is offered unless opted into, with a startup warning. X.509 user identity tokens are on, and are offered unless `HOTLOOP_OPCUA_SERVER_ALLOW_X509` is set to `false` (see [X.509 user certificates](#x509-user-certificates)). If HotLoop's own authentication is off (`HOTLOOP_AUTH_INSECURE`) there are no users to log in as, and the server refuses to start unless anonymous access is opted into.

يُسجَّل تسجيل الدخول الناجح في سجل النظام كما يُسجَّل تسجيل دخول HTTP. وتُسجَّل محاولات الدخول الفاشلة في سجل العملية فقط، مع السبب، حتى لا يستطيع متصل غير موثَّق أن يملأ مسار التدقيق. تعمل أربعة فحوص لكلمات المرور كحد أقصى في وقت واحد، لأن كل فحص مقارنة bcrypt بطيئة عمدًا ولا يوجد في OPC UA ما يعادل محدِّد المعدل الموضوع أمام HTTP؛ وفيما عدا ذلك لا يوجد قفل ولا تحديد معدل، كما في تسجيل دخول HTTP.

تحتفظ المكتبة بهوية المستخدم المفكوكة التشفير، وكلمة المرور ضمنها، في كائن الجلسة ما دامت الجلسة حية. وهي في الذاكرة فقط ولا تُسجَّل أبدًا، لكن تفريغ heap لـ Gateway قيد التشغيل سيحوي كلمات مرور المستخدمين المتصلين حينها.

**تنجح كلمات المرور بأي طول يقبله HotLoop، حتى 72 بايت (حد bcrypt).** في الإصدارات السابقة كانت كلمة مرور من 65 إلى 72 بايت تسجّل الدخول إلى واجهة الويب ولا تسجّله هنا (`BadIdentityTokenRejected`). كان الطول يحسب كلمة المرور زائد nonce الخادم البالغ 32 بايت، فكانت كلمة المرور تتوقف عند 64 بايت. لا شيء في RSA ولا في المواصفة يطلب ذلك: يُشفَّر الرمز في ما يلزم من كتل ويقرؤها المفكّك كلها أصلًا. والفحص الآن أن يكون الطول 32 على الأقل وألا يزيد على البايتات التي فُكّ تشفيرها فعلًا، وهذا ما كان الفحص موجودًا لضمانه، لأنه يحدد حجم المخزن المؤقت الذي يُنشأ بعده. والطول الذي يدّعي أكثر مما وصل يظل مرفوضًا، فلا يستطيع عميل أن يجعل الخادم يخصص ما لم يرسله. وفرع `main` الأصلي (فُحص في 2026-11-16) لا يزال فيه الحد؛ والتغيير مقترح عليه كطلب سحب من HotLoop-io/opcua.

**RsaEncryptedSecret, the format OPC UA asks for over 64 bytes.** OPC 10000-4 7.40.4 says a client encrypts a password longer than 64 bytes on an RSA security policy as an RsaEncryptedSecret (7.40.2.4), not in the legacy format. The OPC Foundation's own client does exactly that, and so does HotLoop's OPC UA client now. The server reads both. It looks at the start of the token first: an RsaEncryptedSecret is checked for its security policy, its certificate, its signing time, its signature, its padding and the session's nonce, and gives up the password only when all of them hold; anything else goes to the legacy decoder, so a client that sends the legacy format over 64 bytes still signs in. Every RSA policy is covered, `Basic256Sha256`, `Aes128_Sha256_RsaOaep` and `Aes256_Sha256_RsaPss`, and `Basic128Rsa15` and `Basic256` when they are switched on. It is proved against the OPC Foundation's Reference Server and ConsoleReferenceClient (UA-.NETStandard 2.0.2) in both directions, with a user whose password is 10, 64, 65, 72, 100 and 200 bytes.

### X.509 user certificates

A client can sign in with a certificate instead of a password. On by default (`HOTLOOP_OPCUA_SERVER_ALLOW_X509`, chart `opcuaServer.allowX509`): the server offers the Certificate user token on its secured endpoints and says so at start. Set it to `false` and no endpoint offers one and a certificate login is refused.

**How a certificate maps to a user.** An admin attaches the certificate to a HotLoop user: Settings, OPC UA certificates, Attach a certificate (or the API, `POST /api/users/{username}/certificates`, or the `add_user_certificate` MCP tool). The registry keeps the public certificate, its SHA-256 thumbprint, who attached it and when, whether it is revoked, and when it last signed in. A client that presents it and proves it holds the private key signs in **as that user**. Nothing else is configured and nothing about the certificate itself is trusted: the common name is not looked at, there is no CA to operate, and a certificate nobody attached does nothing.

**إثبات المفتاح.** تتحقق المكتبة من توقيع الرمز على شهادة الخادم وnonce الجلسة، وهو ما لا يستطيع صنعه إلا حائز المفتاح الخاص؛ والشهادة المقدَّمة بتوقيع من مفتاح آخر تُرفض.

**Proof of the key.** The library checks the token's signature over the server certificate and the session nonce, which only the holder of the private key can make; a certificate presented with a signature from another key is refused.

**What it may do.** Exactly what the user may do. The sign-in needs the user to be enabled and to hold `tags.read` and `values.read`, the same pair as a password login, and the session is checked every 10 seconds like one: a user who is disabled or loses the permission loses a live certificate session within that interval. It writes like a password session does: as the user, and only where that user holds `values.write` (see [Writing a tag](#writing-a-tag)).

**Refused, with a reason in the log.** A certificate that is not registered, is revoked, has expired, is not valid yet, or whose user is gone, disabled or without the permission gets `BadUserAccessDenied`, the same answer for all of them, so a client learns nothing about which. The reason goes to the process log and the audit trail.

**Revoking.** Revoke it on the same screen (or `POST .../{thumbprint}/revoke`). It stops signing in at once and a session open with it ends within 10 seconds. A revoked certificate stays listed, with who revoked it and when, so a refused login reads "revoked" and not "unknown"; delete it to forget it. Backups carry the registry, revocations included.

**Audit.** Every certificate sign-in is a logbook entry (category auth) naming the user, the certificate's thumbprint and subject, and the client application. Every refusal is one too, with the reason. A client retrying the same refusal writes one entry a minute for that certificate and reason, not one a try; every refusal is still in the process log. Attaching, revoking and deleting a certificate are entries with who did it. The private key is never in any of them, and HotLoop never has one: only public certificates are sent or stored.

**Not the application trust list.** A client application certificate in `<PKI_DIR>/trusted/` lets the client open a secure channel; it is not a login. A user certificate is a different object: a person's, attached to a user. One certificate can serve as both on the client side, but the server treats them as two acts.

**HotLoop's own client** signs in this way too: see `userCertificate` and `userPrivateKey` in [Native drivers](/ar/iot/protocols/#opc-ua).

### تشخيصات الخادم أُزيلت

كانت عقد التشخيص لكل جلسة في المكتبة ستتيح لأي مستخدم مسجّل الدخول تصفح اسم المستخدم وعنوان العميل لكل الجلسات الأخرى، لذلك أُوقفت، وأُزيل الكائن `Server/ServerDiagnostics` من مساحة العناوين (وتكتب المكتبة عدّاداتها أيضًا دون قفل).

## تغييرات مساحة العناوين أثناء التشغيل

تُضاف الأجهزة والوسوم وتُعدَّل وتُزال أثناء عمل Gateway، وتتبعها مساحة العناوين دون إعادة تشغيل. **الآلية: استدعاء راجع من وقت التشغيل، مع مؤقّت كشبكة أمان.**

- يستدعي `runtime.Manager.OnReload` بعد كل `Reload` ناجح. وكل تغيير في جهاز أو وسم تُجريه الواجهة البرمجية ينتهي بـ `Reload`، فيُنشر التغيير الذي يجري عبر الواجهة أو الواجهة البرمجية في لحظات. ولا يفعل الاستدعاء سوى إشارة goroutine للمطابقة؛ ولا يؤدي العمل بنفسه أبدًا، فلا تستطيع مطابقة بطيئة أن تعطّل طلب الواجهة البرمجية الذي أطلقها.
- مطابقة دورية (`HOTLOOP_OPCUA_SERVER_RECONCILE_INTERVAL`، الافتراضي 30 ث) تلتقط كل ما يغيّر التهيئة دون `Reload`.

كلتاهما تشغّلان المقارنة المتساوية الأثر نفسها مقابل الأجهزة والوسوم المفعّلة في قاعدة البيانات. ولا تمسّ إلا ما يختلف: يُستبدل الوسم المعدَّل، ويُحذف المُزال، وكل ما سواه، بما فيه العناصر المراقَبة التي يحتفظ بها العملاء عليه، يبقى كما كان تمامًا. وتدخل عقد الجهاز الجديد إلى المساحة باستدعاء واحد، فيرى العميل الذي يتصفح أثناء المطابقة جهازًا بكل وسومه أو لا شيء.

فُضّل الاستدعاء الراجع على الاستطلاع وحده لأن وقت التشغيل يملك أصلًا الإشارة النظيفة (`Reload`) وهي تجعل التغيير مرئيًا في أجزاء من الثانية بدل فاصل كامل؛ ويبقى المؤقّت لأن مساحة العناوين لا ينبغي أن تعتمد على أن يتذكر كل كاتب مستقبلي للتهيئة إعادة التحميل.

## توصيل عميل

نقطة النهاية هي `opc.tcp://<HOTLOOP_OPCUA_SERVER_ENDPOINT_HOST>:<port>`. وفي عنقود يجعل الـ chart المضيف افتراضيًا اسم DNS لـ Service الإصدار؛ وخارجه اضبطه على الاسم أو العنوان الذي سيستخدمه العملاء فعلًا (عنوان LoadBalancer، سجل DNS): يُعلَن في كل عنوان URL لنقطة نهاية ويُكتب في الشهادة المولَّدة. وهو **ليس** المكان الذي يرتبط به الخادم: تستمع المكتبة على كل الواجهات وتأخذ منفذًا فقط.

مع UaExpert أو أي عميل آخر:

1. أضف الخادم بذلك العنوان واختر `Basic256Sha256` / `Sign & Encrypt`.
2. اختر *Username* وسجّل الدخول بمستخدم HotLoop له `tags.read` و`values.read`؛ أو، مع تفعيل `HOTLOOP_OPCUA_SERVER_ALLOW_X509`، اختر *Certificate* وقدّم شهادة المستخدم ومفتاحها اللذين أرفقهما مسؤول بمستخدم.
3. يُرفض الاتصال الأول لأن الخادم لا يثق بعد بشهادة العميل. جدها في `<PKI_DIR>/rejected/` (على وحدة تخزين PKI في عنقود)، وانقلها إلى `trusted/`، ثم اتصل مجددًا.
4. في المرة الأولى يسأل العميل هل يثق بشهادة الخادم؛ قارن البصمة بتلك التي في سجل البدء.
5. تصفّح *Objects* ← الجهاز ← وسومه، واسحب الوسوم إلى عرض الوصول إلى البيانات؛ فتشترك.

## Ignition 8.3 كعميل

**جرى التحقق في 2026-09-27 مع Ignition 8.3.9**، الإصدار المستقر الحالي، في صورة الحاوية الرسمية من Inductive Automation (`inductiveautomation/ignition:8.3.9`، الإصدار القياسي في الفترة التجريبية)، مقابل Gateway من HotLoop يغذّي جهازه التجريبي `extruder-1` محاكٍ. ما عُرض، من البداية إلى النهاية:

- اتصال OPC UA من Ignition إلى `opc.tcp://<gateway>:4840` بـ `Basic256Sha256` و`SignAndEncrypt`، مسجَّل الدخول بصفة **viewer** في HotLoop؛
- الثقة بالشهادات في الاتجاهين، كما يلي؛
- وسوم OPC في المزوّد `[default]` في Ignition تشير إلى عقد HotLoop، تُقرأ بجودة Good وتتغير مع حركة المحاكي. وكل قيمة عرضها Ignition كانت قيمة احتفظ بها `/api/values` في HotLoop نفسه: يعبر الـ double نفسه السلك دون تغيير، فتُقارن للمساواة، لا للتقارب. ووسم نصي مُعلَن `string` في HotLoop قرأ "RUNNING" في وسم String في Ignition؛
- كتابة من Ignition رُفضت: أرسل Ignition الكتابة، وأجاب HotLoop بـ `Bad_NotWritable` (قُرئ على السلك عبر قناة Sign فقط، حيث الإجابة موقَّعة لكنها غير مشفّرة)، ولم تتحرك قيمة HotLoop؛
- كل سياسة ووضع أمان يقدمهما Ignition، أدناه.

### طريقة الإعداد

في جانب HotLoop، قبل Ignition:

1. فعّل الخادم واضبط `HOTLOOP_OPCUA_SERVER_ENDPOINT_HOST` على الاسم الذي يصل به Ignition إلى Gateway. يظهر هذا الاسم في كل عنوان URL لنقطة نهاية يعلنه الخادم وفي شهادته.
2. Create a HotLoop user for Ignition with the **viewer** role (an admin does it    with `POST /api/users`; see [Authentication and users](/ar/iot/authentication/)). Any role with `tags.read` and    `values.read` signs in. Give it `values.write` as well (the operator role has    it) and Ignition can write the tags marked writable.

في Ignition Gateway (واجهة الويب على المنفذ 8088):

3. في الصفحة **OPC Connections** تحت Connections (`/app/connections/opc-client-connections`)، أنشئ اتصال **OPC UA**. عنوان نقطة النهاية `opc.tcp://<gateway>:4840`؛ اختر نقطة النهاية `Basic256Sha256` / `SignAndEncrypt`؛ التوثيق **Username**، بمستخدم HotLoop وكلمة مروره. يتحول الاتصال إلى Faulted فورًا، وهذا متوقع: الخطوة 4.
4. **وافق على Ignition في HotLoop.** شهادة عميل Ignition موجودة الآن في `<PKI_DIR>/rejected/` في Gateway (`/data/opcua-pki/rejected` في الحاوية والـ chart)، مسمّاة ببصمتها SHA-1، `<thumbprint>.crt`. قارن البصمة بشهادة عميل OPC UA الخاصة بـ Ignition، المعروضة في صفحة شهادات OPC (`/app/connections/opc/security/certificates`). ثم انقل الملف إلى `trusted/`. لا إعادة تشغيل في أي من الجانبين. لا يسجّل HotLoop الرفض؛ والملف هو العلامة الوحيدة.
5. **وافق على HotLoop في Ignition.** يفشل الاتصال الآن في الاتجاه الآخر: تقول الحالة `Bad_SecurityChecksFailed ... unable to find valid certification path`. شهادة HotLoop في شهادات **العميل** المرفوضة في Ignition، في الصفحة نفسها. تحقق من بصمتها بالبصمة التي يسجّلها HotLoop عند البدء (`generated a self-signed OPC UA application certificate ... thumbprint=`) وثق بها. لا إعادة تشغيل؛ ويقوم الاتصال خلال ثوانٍ.
6. **الوسوم.** أنشئ وسوم OPC بالاتصال كخادم OPC ومسارات عناصر بصيغة URI لمساحة الأسماء، وهي صيغة يقبلها Ignition كما هي:

   ```
   nsu=urn:hotloop:ua:gateway;s=extruder-1/Emberburn_Temperature
   ```

   صرّح بكل منها كما ينشره HotLoop (راجع [أنواع البيانات](#أنواع-البيانات)): Float8 لـ float، وBoolean، وString، وInt2 لـ `int16`، وInt4 لـ `uint16` أو `int32`، وInt8 للأعداد الصحيحة الأعرض. تشترك بمعدل مجموعة الوسوم، ويرفع HotLoop معدل أخذ عينات أسرع إلى فاصل استطلاع الجهاز.

الأمر نفسه، كملفات أو عبر واجهة REST البرمجية:

- الاتصال هو المورد `data/config/resources/core/ignition/opc-connection/<name>/config.json`، ونوع الملف الشخصي `com.inductiveautomation.OpcUaServerType`، أو `POST /data/api/v1/resources/ignition/opc-connection`. أمران فيه غير بديهيين. كلمة المرور سر مضمَّن، JWE يصنعه `POST /data/api/v1/encryption/encrypt` من النص الصريح؛ ولا تُقبل سلسلة عادية. وتحتاج الكتلة `security` إلى اسم مستعار لمخزن مفاتيح العميل في gateway وكلمة مروره: إن حذفتها يفشل الاتصال بـ NullPointerException، وإن أعطيت اسمًا مستعارًا فارغًا يفشل بـ `Unable to retrieve KeyPair for alias 'client'`. انسخ الكتلة من اتصال الحلقة الراجعة `Ignition OPC UA Server` المرفق، فهو يحمل الاثنين.
- الشهادات تحت `data/config/local/com.inductiveautomation.opcua/client/security/pki/` (`rejected/certs` و`trusted/certs`)، أو عبر `GET /data/opc-ua/api/v1/client/pki/certificates/rejected` و`POST .../trusted/<sha1>` بالواجهة البرمجية. **لا يسمّي Ignition الملفات بالبصمة**؛ وحقل `signature` في الواجهة البرمجية هو بصمة SHA-1، وهو يطابق ما يسجّله HotLoop.
- تُستورد الوسوم بـ `POST /data/api/v1/tags/import?provider=default&type=json`.
- يحتاج كل استدعاء للواجهة البرمجية إلى مفتاح API (صفحة API Keys، `/app/platform/security/api-keys`)، ولا يمر المفتاح إلا إذا كان أحد مستويات أمانه في صلاحيات القراءة أو الكتابة في gateway (المورد `security-properties`).

### ما يمكن توقعه

- **`Bad_SecurityChecksFailed` تعني شيئين مختلفين.** يعرض Ignition الحالة نفسها عندما يرفض HotLoop شهادة Ignition (الخطوة 4؛ الرسالة بلا سبب) وعندما يرفض Ignition شهادة HotLoop (الخطوة 5؛ تقول الرسالة *unable to find valid certification path*). انظر أولًا في `rejected/` في HotLoop.
- **إعادة نشر HotLoop تحتفظ بشهادتها.** حتى 4.15.3 لم يكن الأمر كذلك: كان على الشهادة أن تغطي اسم مضيف الحاوية، وهو يتغير كلما أُعيد إنشاء الحاوية، فكانت كل ترقية تنتج شهادة جديدة ويرفض Ignition الخادم حتى يثق به أحد مجددًا. راجع [شهادة الخادم](#شهادة-الخادم). وتتغير الشهادة مع ذلك إذا فُقدت وحدة تخزين PKI.
- **الوسم النصي المُعلَن رقميًا يقرأ `Bad_TypeMismatch`.** ينشر HotLoop الوسم بالنوع الذي أُعلن به، والوسم `float` الذي يحمل "RUNNING" لا يمكن أن يكون Double. وكانت الوسوم التي أنشأها Discover tags حتى 4.15.3 كلها مُعلَنة `float`؛ راجع [برامج التشغيل الأصلية](/ar/iot/protocols/#opc-ua). أعلنها `string`.
- **تُرفض الكتابات، ويشوّش Ignition السبب.** يجيب HotLoop بـ `Bad_NotWritable`. أما خادم OPC UA في Ignition نفسه، عند طلب الكتابة إلى الوسم نفسه، فيمرّر `Bad` عامًا فقط (0x80000000). ولا تتغير قيمة وسم Ignition.
- **تعمل السياسات المهملة فقط عند تفعيلها.** يقدّم Ignition `Basic128Rsa15` و`Basic256`. اختر `Basic256Sha256` أو إحدى سياسات `Aes` في الاتصال.
- **الفترة التجريبية.** يعمل gateway 8.3 غير المرخّص ساعتين ثم يتوقف عن التنفيذ حتى تُعاد تهيئة التجربة في واجهة الويب لـ Gateway. وتصبح الوسوم قديمة عندما تنتهي؛ وهذا من Ignition، وليس من الاتصال.

### مصفوفة السياسات

كل صف جلسة جديدة بتلك السياسة والوضع، تقرأ قيمًا حية. قِيس الصفان المهملان مع تفعيل `HOTLOOP_OPCUA_SERVER_ALLOW_DEPRECATED_POLICIES`؛ وعند تعطيله، كما هو افتراضيًا، لا تُقدَّم هاتان السياستان وتُرفض القناة التي تطلب إحداهما:

| السياسة | SignAndEncrypt | Sign |
|---|---|---|
| `Basic256Sha256` | تعمل | تعمل |
| `Aes128_Sha256_RsaOaep` | تعمل | تعمل |
| `Aes256_Sha256_RsaPss` | تعمل | تعمل |
| `Basic256` (مهملة) | تعمل | تعمل |
| `Basic128Rsa15` (مهملة) | تعمل | تعمل |

لا تُقدَّم `None` ما لم يُضبط `HOTLOOP_OPCUA_SERVER_ALLOW_INSECURE`، ولم تُجرَّب.

## Switching it off and on

An admin turns it off or back on from Settings, Built-in services, or with MCP's `save_settings` (`ui.opcuaServerEnabled`, true or false). Off closes the port at once and disconnects every client, and a client that tries is refused; on opens it again and it serves the live tags, with no restart. The choice is kept in the database, wins over `HOTLOOP_OPCUA_SERVER_ENABLED`, and stays through a restart and an upgrade; the variable is only the default for an install that has never chosen. The entry shows whether it is running, and when it is on and not running, why (its port is taken, or HotLoop sign-in is off and there are no users to log in as). Every change is on the record in the system log with who made it.

## الإعداد

| المتغير | الافتراضي | <span class="sr-only">التفاصيل</span> |
|---|---|---|
| `HOTLOOP_OPCUA_SERVER_ENABLED` | `true` | مفعّل في الملف التنفيذي وفي chart؛ والقيمة `false` توقف الخادم |
| `HOTLOOP_OPCUA_SERVER_PORT` | `4840` | منفذ TCP، على كل الواجهات |
| `HOTLOOP_OPCUA_SERVER_ENDPOINT_HOST` | اسم مضيف هذا الجهاز | ما يُقال للعملاء أن يتصلوا به؛ ويُكتب أيضًا في الشهادة المولَّدة. **اضبطه.** |
| `HOTLOOP_OPCUA_SERVER_APPLICATION_URI` | `urn:hotloop:gateway[:<siteId>]` | يجب أن يبقى ثابتًا عبر إعادات التشغيل؛ ويجب أن يكون URI |
| `HOTLOOP_OPCUA_SERVER_PKI_DIR` | `/data/opcua-pki` | الشهادة والمفتاح و`trusted/` و`rejected/`. أسنده بوحدة تخزين |
| `HOTLOOP_OPCUA_SERVER_CERT_FILE` / `_KEY_FILE` | n/a | استخدم زوج RSA هذا بدل توليد زوج؛ اضبط الاثنين أو لا تضبط أيًّا منهما |
| `HOTLOOP_OPCUA_SERVER_CERT_HOSTS` | n/a | أسماء DNS / عناوين IP إضافية للشهادة المولَّدة |
| `HOTLOOP_OPCUA_SERVER_ALLOW_INSECURE` | `false` | يقدّم سياسة الأمان None. يُحذَّر منه عند البدء |
| `HOTLOOP_OPCUA_SERVER_ALLOW_ANONYMOUS` | `false` | يقبل جلسات بلا هوية. يُحذَّر منه عند البدء |
| `HOTLOOP_OPCUA_SERVER_TRUST_ALL_CLIENT_CERTS` | `false` | يتخطى الموافقة على شهادات العملاء. يُحذَّر منه عند البدء |
| `HOTLOOP_OPCUA_SERVER_ALLOW_X509` | `true` | Offer the Certificate user token: a client signs in with a certificate attached to a user ([X.509 user certificates](#x509-user-certificates)). Noted at startup |
| `HOTLOOP_OPCUA_SERVER_ALLOW_DEPRECATED_POLICIES` | `false` | يقدّم السياستين المهملتين `Basic128Rsa15` و`Basic256` لعميل قديم ([النقل](#النقل)). يُحذَّر منه عند البدء |
| `HOTLOOP_OPCUA_SERVER_MAX_SESSIONS` | `20` | 0 = بلا حد |
| `HOTLOOP_OPCUA_SERVER_MAX_SUBSCRIPTIONS` | `200` | 0 = بلا حد |
| `HOTLOOP_OPCUA_SERVER_RECONCILE_INTERVAL` | `30s` | فترة المطابقة كشبكة أمان |

لا يُبدأ الخادم في الوضع `--mcp-stdio`: ففيه يشغّل وكيل هذا الملف الثنائي كمساعد، ولا ينبغي أن يكون ممكنًا أن تتنافس عملية ثانية مع Gateway الحقيقي على المنفذ 4840.

### Helm

`opcuaServer.*` في `charts/hotloop/values.yaml`. يضيف تفعيله Service (`<release>-opcua`، الافتراضي ClusterIP؛ وLoadBalancer أو NodePort خيار مقصود لعميل خارج العنقود)، وPVC لدليل PKI (`opcuaServer.persistence`؛ وفقدانه يعني أن على كل عميل أن يثق بشهادة جديدة)، ومنفذ الحاوية، وحتى لا يترك `networkPolicy.enabled` و`opcuaServer.enabled` معًا خادمًا يستمع بصمت لا يصل إليه شيء، المنفذ في قاعدة ingress لـ NetworkPolicy الافتراضية. وتحل `networkPolicy.ingress` المخصصة محل تلك القاعدة، كما هو الحال مع الوسيط، وعليها حينئذٍ أن تسرد المنفذ بنفسها. ويوفّر `opcuaServer.tls.existingSecret` Secret من نوع `kubernetes.io/tls` بدل شهادة مولَّدة.

## ما شُغّل عليه

شُغّل HotLoop على معدات حقيقية وخوادم حقيقية، وعلى عتاد حقيقي في 2026-11-17.

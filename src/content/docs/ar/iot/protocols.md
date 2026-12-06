---
title: "مشغّلات أصيلة لبوابة PLC"
description: "بوابة PLC بثمانية عشر مشغّلًا أصيلًا: بوابة OPC UA، وبوابة Modbus TCP، وMQTT Sparkplug B، وبوابة EtherNet/IP، وS7comm، وMTConnect، وHTTP."
---

:::note[Covers what is coming]
This page also covers a few things that are newer than HotLoop core 4.25.7, the latest release. Parts of it may not be in what you have installed. The [release notes](/ar/releases/) say what moved.
:::

يوضح هذا المستند بدقة ما يتحدث به البوابة، ومدى التحقق من كل برنامج تشغيل، وما يجب فعله مع كل ما عدا ذلك. إنه أول ما ينبغي قراءته، والمرجع الذي يُعتمد عليه عند أي تعارض معه.

تُشتق قائمة البروتوكولات الأصلية من برامج التشغيل المضمّنة في الملف التنفيذي. وتقرأ `/api/protocols` وشاشة البروتوكولات وأداة MCP `describe_protocol` السجل نفسه، ولذلك لا يمكن للفهرس أن يعلن عن بروتوكول لا يملكه الملف التنفيذي.

## برنامج بوابة EtherNet/IP لأرضية المصنع

اجلب وسوم EtherNet/IP إلى فضاء الأسماء نفسه الذي تستخدمه Modbus وOPC UA وMQTT. [جرّب HotLoop مجانًا](/ar/iot/install/).

## هل HotLoop بوابة PLC لأكثر من Modbus؟

Yes. HotLoop ships nineteen native drivers, including OPC UA, Modbus TCP and RTU, MQTT and Sparkplug B, EtherNet/IP, S7comm, MTConnect, BACnet/IP and SNMP. Each driver lists what it was tested against. As a PLC gateway it is a Modbus TCP gateway, an OPC UA gateway, an MQTT Sparkplug B gateway and a Siemens S7 gateway in one program.

## برامج التشغيل الأصلية

HotLoop speaks nineteen protocols natively, all compiled into the one binary: OPC UA, Modbus TCP/RTU, MQTT and Sparkplug B, EtherNet/IP, S7comm, MTConnect, HTTP and REST, UniFi Network, SNMP, BACnet/IP, CODESYS, OPC UA PubSub, Shelly, Firmata, ONVIF, UniFi Protect, UniFi Access, Box health and the text and serial protocols (one driver for every protocol a definition describes, see [Serial and text protocol devices](/ar/iot/serial-protocols/)). No plugin to install and no driver pack to buy. Eight more protocols (PROFINET, EtherCAT, HART, DNP3, FINS, MELSEC/SLMP, CANopen and FANUC FOCAS) come in through [gateway mode](#كل-ما-عدا-ذلك-وضع-البوابة).

## What each driver has been run against

Every driver has been run against the real protocol, and the core drivers have been run on bare metal (2026-11-17). Kafka goes out as an event stream.

تختلف القيم الافتراضية بين الموردين: أي الشهادات وسياسات الرموز يقدّمها خادم OPC UA، وماذا يضع متحكم BACnet في قائمة كائناته، وأي MIB يخدمها جهاز SNMP، وكيف يرقّم PLC بياناته. ويظل الجهاز الجديد في موقع جديد عملية تشغيل تجريبي، فقارن قيمة معروفة على مسبار التكامل بشاشة الجهاز نفسه قبل أن تثق بأي شاشة.

## البروتوكولات الأصلية

### OPC UA

فضّل هذا البروتوكول عندما يتيح الجهاز الاختيار. فهو يدعم التصفح، ومؤمَّن بشكل سليم، ويدعم الاشتراك.

يعتمد برنامج التشغيل على **الاشتراك بدلاً من الاستطلاع**. يرسل الخادم القيمة عند تغيّرها، بمعدل يستطيع تحمّله، بدلاً من أن يسأله العميل السؤال نفسه عند كل مسح دون أن يعرف هل تحرك شيء. وإذا رفض الخادم اشتراكاً، يعود برنامج التشغيل إلى القراءة المجمّعة بدلاً من إفشال الجهاز.

ويعود كذلك إلى القراءة عندما لا يُسلّم الاشتراك أي شيء. يرسل الخادم القيمة الحالية لكل عقدة في أول publish ولا يعيدها حتى تتغير، فإذا ضاع أول publish بقيت قيمة نقطة الضبط تُقرأ bad ما دامت الجلسة. وإذا مضت عشر فترات نشر (خمس ثوانٍ على الأقل) دون أي قيمة من الاشتراك، يسجّل برنامج التشغيل تحذيراً ويحذف الاشتراك ويقرأ الوسوم في كل استطلاع إلى أن يعيد الجهاز الاتصال. وقد تبدأ مكتبة عميل OPC UA التي بُني عليها هذا البرنامج حلقة النشر متوقفة على مضيف محمَّل ولا ترسل طلب publish أبداً؛ وهذه الحالة هي سبب وجود هذه الآلية.

ويعود إلى القراءة أيضاً عندما يتوقف اشتراك بعد وصول القيم. فالمكتبة تحتفظ بإشارات keep-alive لنفسها، فتبدو حلقة النشر المتوقفة تماماً كمصنع لا يتغير فيه شيء. وبعد أن يظل الاشتراك هادئاً عشر فترات نشر (ثلاثين ثانية على الأقل)، يقرأ برنامج التشغيل كل عقدة مرة واحدة ويقارنها بآخر ما سلّمه الاشتراك. وإذا اختلفت أي عقدة في القيمة أو الجودة، فالخادم يحتفظ بشيء كان سيرسله، فيسجّل برنامج التشغيل تحذيراً ويحذف الاشتراك ويقرأ في كل استطلاع حتى يعيد الجهاز الاتصال. وإذا تطابقت، يواصل ويفحص مجدداً بعد الهدوء نفسه. وكلفة اشتراك سليم وهادئ هي قراءة مجمّعة واحدة كل ثلاثين ثانية.

**عنوِن العقد بواسطة namespace URI.** وهذا أهم مما يبدو:

```
nsu=http://opcua.edge.server;s=Zone1_Temperature    good
ns=3;s=Zone1_Temperature                            works until it doesn't
```

يُسند *فهرس* النطاق الاسمي (namespace) بالترتيب الذي يحمّل به الخادم نطاقاته. أضف نطاقاً أو حدّث البرنامج الثابت فيتحول الفهرس 3 بهدوء إلى شيء آخر، وتصبح كل قراءة خاطئة دون أي خطأ ظاهر. أما URI فجزء من النموذج ولا يتحرك. ولهذا السبب تُرجع `Browse` صيغة URI.

السلسلة المجردة تُرفض كعنوان. فلو قُرئت بصيغة `ns=0;s=Temperature` لحُلّل أي خطأ مطبعي بسلاسة إلى عقدة غير موجودة، ولبقي الوسم يُقرأ bad إلى الأبد. لذلك تلزم صيغة صريحة ليظهر الخطأ عند الحفظ.

**Discover tags يعلن كل وسم بالنوع الذي يقول الخادم إن العقدة تحمله**: Boolean هو `bool`، وأنواع الأعداد الصحيحة تحتفظ بعرضها (`int16` و`uint16` و`int32` و`uint32` و`int64` و`uint64`؛ أما SByte وByte فيأخذان الحجم التالي)، وFloat وDouble هما `float`، وString وDateTime وLocalizedText وغيرها من الأنواع التي يقرأها برنامج التشغيل كنص هي `string`. والنوع الذي لا يذكره الخادم، أو الذي لا اسم أفضل له (تعداد، بنية)، يبقى `float`. وحتى عمل Ignition أدناه كان كل وسم مكتشَف `float`. وكان برنامج التشغيل يقرأ نص عقدة String مع ذلك، لكن الوسم كان يقول float، ويَنشر خادم OPC UA الخاص بالبوابة الوسم بالنوع المعلن، فحصل عميل ذلك الخادم على `Bad_TypeMismatch`. وأظهر Ignition الوسم `System_Status` في Emberburn هكذا تماماً. الوسوم المستوردة قبل الإصلاح تحتفظ بنوعها: غيّر الوسم النصي إلى `string` يدوياً.

الإعداد: خيارات الأمان والهوية والشهادة موصوفة في [OPC UA: الأمان وبيانات الاعتماد](#opc-ua-الأمان-وبيانات-الاعتماد). والباقي هو `subscribe` و`publishIntervalMs` و`samplingIntervalMs` و`queueSize` و`sessionTimeoutMs` و`browseMaxNodes` و`browseRoot` و`browseServerNodes`. اسم الخيار الذي لا يعرفه برنامج التشغيل خطأ يسرد الخيارات التي يعرفها، لا إعداداً يُتجاهل بصمت: فخطأ مطبعي في `securityMode` كان سيتصل بلا أي أمان ويبدو تماماً كجهاز يعمل جيداً.

**Discover tags يتجاهل كائن `Server` الخاص بالخادم** (`i=2253`: حالته وإمكاناته وتشخيصاته ومصفوفة النطاقات الاسمية وإعداده). كل خادم OPC UA يملكه، وقد يكون مئات المتغيرات الممزوجة بمتغيرات المصنع. اضبط `browseServerNodes` على `true` في الجهاز لاستعادتها، أو اضبط `browseRoot` على `i=2253` للنظر داخله؛ والتصفح الذي يبدأ من هناك يجتازه حتى النهاية.

### OPC UA: الأمان وبيانات الاعتماد

حتى 4.15.0 لم يكن برنامج التشغيل قادراً إلا على اتصال مجهول وغير مؤمَّن، ولا يتصل بأي خادم يتبع المواصفة: فهو لم يسأل الخادم عن سياسات رمز الهوية التي يقدّمها، فأرسل معرّف سياسة رمز فارغاً يرفضه الخادم المطابق. وشمل ذلك خادم OPC UA الخاص بـ HotLoop. والآن يكتشف برنامج التشغيل نقاط نهاية الخادم، ويختار نقطة تطابق الجهاز، ويعيد معرّف السياسة الذي ذكرته تلك النقطة.

#### خيارات الجهاز

| الخيار | الافتراضي | ما يفعله |
|---|---|---|
| `securityMode` | `None` | `None` أو `Sign` أو `SignAndEncrypt`. إذا تُرك مع `securityPolicy` غير `None` فهو `SignAndEncrypt`. |
| `securityPolicy` | أفضل ما يقدّمه الخادم للوضع | `None` أو `Basic256Sha256` أو `Aes128_Sha256_RsaOaep` أو `Aes256_Sha256_RsaPss`. يُرفض `Basic128Rsa15` و`Basic256`. |
| `username`, `password` | مجهول | مصادقة باسم المستخدم. |
| `userCertificate`, `userPrivateKey` | لا شيء | مصادقة مستخدم X.509: تسجّل الجلسة الدخول بصفة من يربطه الخادم بهذه الشهادة، دون كلمة مرور. كلاهما بصيغة PEM ويُضبطان معاً. المفتاح RSA (مكتبة OPC UA توقّع بـ RSA فقط؛ ويُرفض مفتاح EC مع ذكر ذلك) وهو سر مثل كلمة المرور: يُختم عند التخزين، ويُحجب في كل استجابة API، ولا يُسجَّل أبداً. الشهادة للمستخدم، وليست شهادة تطبيق العميل في `certFile`. وإذا ضُبط `username` أيضاً فتُستخدم الشهادة. ومع خادم HotLoop نفسه يجب ربط الشهادة بمستخدم أولاً ([خادم OPC UA](/ar/edge/opc-ua-server/#x509-user-certificates)). |
| `allowInsecureCredentials` | `false` | يسمح بإرسال كلمة مرور عبر قناة غير مؤمَّنة (`securityMode` هو `None`)، أو عندما لا يشفّرها أي شيء. |
| `certFile`, `keyFile` | يُنشأ تلقائياً | شهادة تطبيق هذا العميل ومفتاحه RSA، للوضع المؤمَّن. اضبطهما معاً أو لا تضبط أياً منهما. |
| `pkiDir` | `HOTLOOP_OPCUA_CLIENT_PKI_DIR` (`/data/opcua-client-pki`) | موضع الشهادة المُنشأة ومخزنَي `trusted/` و`rejected/`. |
| `serverCertThumbprints` | لا شيء | بصمات SHA-1 (40 رقماً سداسياً عشرياً) أو SHA-256 (64) لشهادات الخوادم الموثوقة دون ملف في `trusted/`. تُتجاهل النقطتان الرأسيتان والمسافات. |
| `insecureSkipVerify` | `false` | يقبل أي شهادة خادم. |

الجهاز الذي لم يُضبط فيه أي من هذه الخيارات يبقى كما كان دائماً: مجهولاً، عبر قناة غير مؤمَّنة.

#### كيف يختار برنامج التشغيل نقطة النهاية

يسأل برنامج التشغيل الخادم عن نقاط نهايته عبر قناة غير مؤمَّنة، وهو ما تشترط المواصفة أن تسمح به الخوادم لأغراض الاكتشاف ولا يحمل أي سر، لأن قائمة نقاط النهاية علنية بالتصميم. ويحتفظ بالنقاط التي يطابق وضع أمانها وسياستها الجهاز، ومن بينها يختار سياسة الرمز لهوية الجهاز (مجهول، أو اسم مستخدم عند ضبط `username`). ويحمل رمز الهوية الذي يرسله بعد ذلك معرّف السياسة الذي ذكرته تلك النقطة؛ ولا يرسل معرّفاً فارغاً أبداً.

- **لا يختار أبداً `Basic128Rsa15` ولا `Basic256`.** كلاهما مهجور لدى OPC Foundation. وهذا يسري حين يكون لأحدهما أعلى مستوى أمان في القائمة، وهو ما تفعله الخوادم عند الترتيب، وحين يكون الوحيد الذي يقدّمه الخادم، وفي هذه الحالة يفشل الاتصال بخطأ يذكر ذلك. ولا يمكن ضبط جهاز على استخدام أحدهما، وتُرفض كذلك سياسة الرمز التي ستشفّر كلمة المرور بأحدهما. يقدّم خادم HotLoop نفسه كليهما إلى جانب السياسات الحديثة ولا يمكنه إيقافهما، ولذلك يُختبر ذلك على خادم حقيقي، وتتحقق الاختبارات من أن URI أياً من السياستين لا يظهر فيما يرسله برنامج التشغيل.
- **حين لا يحدد الجهاز سياسة، يفضّل `Basic256Sha256` ثم `Aes128_Sha256_RsaOaep` ثم `Aes256_Sha256_RsaPss`**، أياً كان مستوى الأمان الذي يمنحه الخادم لها. فالترتيب بحسب مدى انتشار عمل كل منها، لا بحسب قوتها. بعض الخوادم لا تستطيع فتح قناة بـ `Aes256_Sha256_RsaPss` وتغلق الاتصال دون بيان السبب، ولذلك لا تُستخدم إلا حين يسميها الجهاز.
- **إذا لم يتطابق شيء، يسرد الخطأ ما يقدّمه الخادم فعلاً**، مع السياسة ومعرّف سياسة الرمز لكل نقطة نهاية، فيمكن إصلاح الإعداد من الرسالة وحدها.

#### شهادة العميل نفسه

يحتاج أي وضع مؤمَّن إلى شهادة تطبيق. فإذا سمّى الجهاز `certFile` و`keyFile` استُخدما كما هما بعد الفحوص (RSA، 2048 بتاً على الأقل، غير منتهية). وإلا أُنشئت شهادة موقّعة ذاتياً عند أول استخدام وحُفظت في دليل PKI: RSA-2048، خمس سنوات، ومعرّف التطبيق `urn:hotloop:client:<host name>` في الأسماء البديلة للموضوع، والمفتاح بالصلاحية `0600`، والشهادة `0644`، والأدلة `0750`. ويطابق التخطيط تخطيط خادم OPC UA:

```
own/cert.pem, own/key.pem   this client's certificate
trusted/                    server certificates an operator has approved
rejected/                   server certificates the driver turned away
```

لا تُنشأ من جديد عند بدء تشغيل عادي، فلا يُطلب مجدداً من خادم قيل له أن يثق بها أن يفعل ذلك. وتُستبدل، مع تحذير بأن على كل خادم أن يوافق على الجديدة، فقط إذا تعذرت قراءتها، أو لم تكن RSA بطول 2048 بتاً على الأقل، أو بقي لها أقل من 30 يوماً. والأجهزة التي تبدأ في اللحظة نفسها تتشارك شهادة واحدة بدلاً من أن يكتب كل منها شهادته.

يجب أن يكون الدليل قابلاً للكتابة ودائماً. في مخطط Helm هو `opcuaClient.persistence.enabled` (معطّل افتراضياً لأنه يضيف وحدة تخزين إلى تثبيت قائم)؛ وعلى المرحّل الطرفي هو وحدة التخزين `/data` القائمة. ومن دون دليل قابل للكتابة يبلغ الجهاز المؤمَّن عن خطأ يسمّي المتغير الواجب ضبطه، بدلاً من أن يتصل بشهادات ستضيع عند إعادة التشغيل التالية.

يجب أن **يثق الخادم** أيضاً بهذه الشهادة، وهذا إعداد الخادم نفسه. وبالنسبة لخادم HotLoop هو الخطوة نفسها: تظهر شهادة برنامج التشغيل في دليل `rejected/` الخاص بالخادم بعد أول محاولة مرفوضة، ونقلها إلى `trusted/` يوافق عليها. وحين يغلق الخادم الاتصال أثناء فتح القناة الآمنة، وهي الطريقة التي ترفض بها كثير من الخوادم شهادة لا تثق بها، يسمّي الخطأ ملف شهادة هذا العميل وبصمتها ليعرف المشغّل ما يبحث عنه على الخادم.

#### الموافقة على شهادة الخادم

في الوضع المؤمَّن، أو عند كلمة مرور ستُشفَّر بمفتاح الخادم، **لا يقبل برنامج التشغيل أي شهادة يقدّمها الخادم.** فهو يثق بالشهادة فقط إذا كانت مثبتة في `serverCertThumbprints` للجهاز أو كانت الشهادة نفسها في `trusted/`. وأي شيء آخر يُكتب في `rejected/<thumbprint>.der` ويفشل الاتصال قبل إرسال أي بيانات اعتماد، برسالة مثل:

```
opcua: the server at opc.tcp://plc-01:4840 presented a certificate that is not
trusted (subject "CN=PLC01", SHA-1 thumbprint 5A6DB35A..., expires 2031-09-18).
It has been saved to /data/opcua-client-pki/rejected/5A6DB35A....der. To approve
it, first check that the thumbprint matches the one the server shows, then move
that file into /data/opcua-client-pki/trusted (the next connection attempt picks
it up; no restart is needed). Alternatively pin it by adding the thumbprint to
this device's serverCertThumbprints. Until then this device will not connect
```

قارن البصمة بشاشة الخادم نفسه قبل الموافقة: تلك المقارنة هي قرار الثقة كله. ثم انقل الملف بالأمر `mv` إلى `trusted/` (تُقرأ ملفات PEM وDER)، فيتصل الجهاز عند محاولته التالية، وهي ضمن فترة إعادة الاتصال في وقت التشغيل. بعض التفاصيل:

- الثقة بالشهادة نفسها لا بسلسلة. فخادم شهادته صادرة عن CA يُوافَق عليه بوضع شهادة هذا الخادم نفسها في `trusted/`، كما في الشهادة الموقّعة ذاتياً. والثقة بـ CA غير مدعومة.
- الشهادة التي انتهت صلاحيتها لكن وافق عليها مشغّل تبقى موثوقة، مع تحذير في السجل عند كل اتصال. ورفض ما وافق عليه المشغّل لن يدفعه إلا نحو `insecureSkipVerify`.
- الملف في `trusted/` الذي ليس شهادة يُتجاوز ويُبلَّغ عنه، ولا يجعل الخوادم الأخرى الموافَق عليها غير قابلة للوصول.
- يحتفظ `rejected/` بما لا يزيد على 256 ملفاً، فلا يستطيع خادم يقدّم شهادة مختلفة في كل اتصال أن يملأ القرص. وبعد ذلك يظل الاتصال مرفوضاً، وتذكر الرسالة أن الملف لم يُحفظ وكيف توافق على الشهادة رغم ذلك.
- `insecureSkipVerify` يوقف الفحص. وعندها يستطيع طرف في المسار انتحال الخادم وقراءة ما يُرسل إليه، بما في ذلك كلمة المرور. وهو معطّل افتراضياً ويحذّر، مع بصمة الشهادة، عند كل اتصال.

الجهاز المجهول على قناة غير مؤمَّنة لا يحتاج إلى أي من هذا، لأن لا شيء يُوقَّع أو يُشفَّر بمفتاح الخادم.

#### بيانات الاعتماد

تُرفض كلمة المرور قبل إرسالها ما لم تكن القناة مؤمَّنة وهناك ما يشفّر كلمة المرور. وهذا ما يقرره برنامج التشغيل مما يقدّمه الخادم لنقطة النهاية التي طابقها:

| القناة | سياسة رمز اسم المستخدم في الخادم | النتيجة |
|---|---|---|
| `SignAndEncrypt` | تشفّر كلمة المرور (الحالة المعتادة) | يتصل |
| `SignAndEncrypt` | لا تشفّرها | يتصل: القناة المشفّرة تحملها، ويذكر السجل ذلك |
| `Sign` | تشفّر كلمة المرور | يتصل |
| `Sign` | لا تشفّرها | **يُرفض** ما لم يُضبط `allowInsecureCredentials`. `Sign` يصادق على الرسائل لكنه لا يخفيها. |
| `None` | تشفّر كلمة المرور | **يُرفض** ما لم يُضبط `allowInsecureCredentials`. في قناة غير مؤمَّنة يأتي المفتاح الذي تُشفَّر به كلمة المرور من رد لا يصادق عليه شيء، فيستطيع كل من يقدر على تغيير الحركة استرجاعها. ومع الاشتراك الصريح يتصل مع تحذير. |
| `None` | لا تشفّرها | **يُرفض** ما لم يُضبط `allowInsecureCredentials` |

**يُرفض اسم المستخدم عبر `securityMode` بقيمة `None` حتى لو شفّرت سياسة رمز الخادم كلمة المرور.** فالتشفير الذي يستطيع المهاجم اختيار مفتاحه ليس حماية منه، وفي قناة غير مؤمَّنة تؤخذ الشهادة التي تُشفَّر بها كلمة المرور من رد الخادم على `CreateSession`، وهو رد لا يصادق عليه شيء (ويستبدل الاختبار أدناه شهادة ويسترجع كلمة المرور). يذكر الخطأ ذلك ويسمّي الحل، `securityMode` `SignAndEncrypt`. الجلسات المجهولة لا تتأثر.

`allowInsecureCredentials` هو المفتاح الوحيد الذي يتيح خروج كلمة المرور بهذه الشروط. وهو معطّل افتراضياً ويحذّر عند كل اتصال حين يكون هو ما أتاح الاتصال. وحيث تشفّر سياسة الرمز كلمة المرور فهو يغيّر ما يستطيع المتنصت قراءته، لا ما يستطيع من يغيّر الحركة قراءته: انظر [ما يعبر الشبكة](#ما-يعبر-الشبكة). وحتى معه، يجب الموافقة على شهادة الخادم أولاً عندما تُشفَّر كلمة المرور بها.

كلمة المرور سر في كل موضع يتعامل فيه برنامج التشغيل وAPI معها:

- **استجابات API.** تُستبدل بـ `[redacted]` في كل استجابة تُرجع جهازاً (`GET /api/devices` و`GET /api/devices/{id}` واستجابة الحفظ)، فلا يستطيع viewer، الذي يملك `devices.read`، قراءتها. ومنذ 4.15.1 يسري هذا على كل دور، بما فيه المسؤول، وعلى بيانات اعتماد كل بروتوكول، لا هذا وحده. وحفظ جهاز مع العنصر النائب يُبقي كلمة المرور المخزنة؛ والقيمة الجديدة تستبدلها؛ والسلسلة الفارغة تمسحها؛ والعنصر النائب لجهاز بلا كلمة مرور يُرفض بدلاً من أن يُخزَّن. وترك الحقل الآن يُبقيها (في 4.15.0 كان يمسحها). القواعد الكاملة في [المصادقة والمستخدمون](/ar/iot/authentication/#بيانات-اعتماد-الأجهزة-للكتابة-فقط). ويعرض محرر الأجهزة في واجهة الويب الإعداد كما تُرجعه API ويحفظ ما يعرضه، وهذا ما يعالجه الأمر، فلا تضيع كلمة مرور الجهاز عند تعديله. (تجري الاختبارات ذلك عبر API لا عبر متصفح.)
- **السجلات والأخطاء.** لا تحمل سطور سجل برنامج التشغيل ولا أي خطأ يعيده كلمة المرور: تُبنى الرسائل من رموز الحالة وإعدادات الجهاز غير السرية. وتلتقط الاختبارات سجل العملية وسجل الخادم والأخطاء، وتبحث فيها جميعاً عن كلمة المرور.
- **أدوات MCP ومواردها، وتدفق الأحداث المباشر، وسجل النظام.** لا شيء منها يعيد إعداد الجهاز (كل منها يصف الجهاز عبر مجموعة حقول ثابتة)، وتستدعي الاختبارات كل أداة وكل مورد، وتفتح التدفق، وتقرأ سجل النظام مع كلمة مرور مضبوطة، ولا تجدها في أي مكان.
- **قاعدة البيانات والنسخ الاحتياطية.** تُخزَّن كلمة المرور في عمود `config` للجهاز كما في برامج التشغيل الأخرى. وحتى 4.16.0 كانت بنص صريح وتحتويها النسخة الاحتياطية. ومنذ 4.17.0 تُشفَّر بمفتاح محفوظ خارج قاعدة البيانات (انظر "التشفير عند التخزين" أدناه)، فيحتوي الإفراغ أو النسخة الاحتياطية نصاً مشفراً فقط. وفي الحالتين انظر [النسخ الاحتياطي والاستعادة](/ar/iot/backup/#احمِ-ملفات-النسخ-الاحتياطي) واحمِ قاعدة البيانات ووحدة النسخ الاحتياطي وفقاً لذلك.
- **المرحّل الطرفي.** يحمل ملف الجهاز كلمة المرور أيضاً. في مخطط Helm ضع ملف الجهاز الذي يحتوي بيانات الاعتماد في Secret وسمّه في `devicesSecret`؛ أما الأجهزة المضبوطة مباشرة في قيم المخطط فتنتهي في ConfigMap. وملف الجهاز المدفوع عبر دفع إعداد الأسطول يُنشر، بوسم retained، إلى موضوع MQTT، ولذلك يجب أن يستخدم الوسيط TLS ويقيّد من يقرأ ذلك الموضوع.

كلمة المرور الخاطئة خطأ واضح، في محاولة واحدة، دون تعليق ودون إعادة محاولة داخل برنامج التشغيل:

```
opcua: authentication rejected: the server at opc.tcp://plc-01:4840 rejected the
user name and password for "svc-hotloop" (StatusBadUserAccessDenied). ...
```

ثم ينتظر وقت التشغيل **عشر دقائق** (بتفاوت عشوائي بين خمس وعشر) قبل المحاولة التالية، بدلاً من أن يتدرج عبر التراجع المعتاد لإعادة الاتصال (`HOTLOOP_RECONNECT_MAX`، الافتراضي 60 ثانية). وأمران يجعلان تكرار تسجيل دخول مرفوض أكثر كلفة من عطل شبكي. فالخادم الذي يقفل حساباً بعد بضع محاولات فاشلة يحوّل كل إعادة محاولة سريعة إلى انقطاع لكل من يستخدم ذلك الحساب. وكل تسجيل دخول مرفوض قد يترك على الخادم **جلسة أُنشئت ولم تُفعَّل أبداً**، تُحتسب من حد جلساته حتى تنتهي مهلتها (تطلب المكتبة عشرين دقيقة؛ ويغيّرها `sessionTimeoutMs`): فمع خادم HotLoop نفسه، ملأ جهاز بكلمة مرور خاطئة يعيد المحاولة كل بضع ثوانٍ حدّه الافتراضي البالغ عشرين جلسة، وبعدها رفض الخادم كل عميل آخر بـ `BadTooManySessions`. والمتحكم ذو جدول الجلسات الصغير أكثر عرضة من ذلك. ولا يتوقف الجهاز عن إعادة المحاولة، فيتعافى الخادم الذي صُحّحت كلمة مروره من جهته خلال عشر دقائق دون أن يلمس أحد HotLoop؛ وتصحيح كلمة المرور على الجهاز، أو إيقافه وتشغيله، يبدأ عاملاً جديداً يحاول فوراً.

#### ما يعبر الشبكة

قياس لا استنتاج: تضع الاختبارات وسيطاً مسجِّلاً بين برنامج التشغيل والخادم وتبحث في كل بايت في الاتجاهين. ويعثر البحث على بايتات معروف وجودها (قائمة نقاط نهاية الخادم المرسلة بنص صريح)، وهذا ما يبيّن أن الوسيط سجّل المحادثة.

| الإعداد | كلمة المرور | اسم المستخدم | معرّفات عقد الوسوم وقيمها |
|---|---|---|---|
| `SignAndEncrypt` | غير مرئية | غير مرئي | غير مرئية |
| `Sign` | غير مرئية (سياسة الرمز تشفّرها) | **مقروء** | **مقروءة** |
| `None`، اسم مستخدم، سياسة رمز الخادم تشفّر (يلزم `allowInsecureCredentials`) | غير مرئية | **مقروء** | **مقروءة** |
| `None`، مجهول | لا ينطبق | لا ينطبق | **مقروءة** |
| خادم يقدّم كلمة مرور غير مشفّرة، مع `allowInsecureCredentials` | **مقروءة** | **مقروء** | بحسب الوضع |

يُختبر الصف الأخير على خادم لا يقدّم ذلك فعلاً: طرف أمام خادم حقيقي يعيد كتابة قائمة نقاط نهايته ليقول إن كلمة المرور غير مشفّرة، على القناة التي يستخدمها الاكتشاف ولا يصادق عليها شيء. وهكذا تُظهر الاختبارات الرفض أيضاً: فبدون الاشتراك الصريح يرفض برنامج التشغيل، ويفتح اتصال الاكتشاف فقط، ولا تظهر أي بيانات اعتماد على السلك. وقائمة نقاط النهاية هي بالضبط ما يستطيع طرف في المسار إعادة كتابته، ولهذا تُطبَّق قاعدة برنامج التشغيل على ما يُقال له، ولا تُترك لتنفيذ الخادم.

للقناة غير المؤمَّنة مع كلمة مرور حد لا يظهره الجدول، ويظهره اختبار؛ وهو سبب رفض برنامج التشغيل لهذا المزيج دون اشتراك صريح. تُشفَّر كلمة المرور بشهادة الخادم، وهو ما يحجبها عن المتنصت، ولن يرسلها برنامج التشغيل حتى تتم الموافقة على تلك الشهادة. لكن الشهادة التي تشفّر بها مكتبة OPC UA هي التي في رد الخادم عند إنشاء الجلسة، وفي قناة غير مؤمَّنة لا يصادَق على ذلك الرد. فيضع الطرف القادر على تغيير الحركة شهادته فيه، فتُشفَّر كلمة المرور بمفتاحه: وهذا ما يفعله الاختبار، إذ يفك تشفير كلمة المرور بالمفتاح المستبدَل ويستعيدها. **وعبر `Sign` أو `SignAndEncrypt` لا يستطيع الطرف نفسه ذلك**، لأن الرد محمي بمفاتيح لا يملكها. وبدون `allowInsecureCredentials` يرفض برنامج التشغيل إرسال كلمة المرور أصلاً، ويُظهر الاختبار أن الطرف نفسه لا يحصل حينئذٍ على شيء؛ ومعه يحذّر برنامج التشغيل عند كل اتصال. استخدم `SignAndEncrypt` حيثما قدّمه الخادم؛ فالقناة غير المؤمَّنة مع كلمة مرور، بعد الاشتراك الصريح، حماية من المتنصت لا أكثر.

#### إعادة الاتصال

إعادة الاتصال الخاصة بمكتبة OPC UA معطّلة، ووقت التشغيل هو من يعيد الاتصال. فالمكتبة، عند فقدان الجلسة، تفتح جلسة جديدة ببيانات الاعتماد التي أُعطيت، وحين يرفضها الخادم تعيد المحاولة فوراً بلا أي تأخير: قيس نحو عشرين تسجيل دخول مرفوضاً في اثنتي عشرة ثانية، مع خادم غُيّرت كلمة مروره. وهكذا يُقفل حساب على كل من يتشاركه. أما الآن فإن فقدان الجلسة يجعل `Poll` يبلّغ عن خطأ، ويغلق عامل وقت التشغيل برنامج التشغيل ويفتح جديداً، فيكتشف الجديد نقاط النهاية ويفحص شهادة الخادم ويسجّل الدخول من جديد، مع التراجع العشوائي لوقت التشغيل والانتظار عشر دقائق بعد فشل المصادقة. وتُجتاز إعادة تشغيل الخادم بالطريقة نفسها: يقرأ الجهاز القيمة الجديدة بعد إعادة التشغيل وقد سجّل الدخول مجدداً، وتتحقق الاختبارات من ذلك بعدّ مرات تسجيل دخول الخادم وبتغيير القيمة بعد إعادة التشغيل.

الجهاز الذي لا وسوم له لا يملك ما يقرؤه، وحتى 4.15.2 كان ذلك يعني أن استطلاعه لا يرسل شيئاً. فكان الخادم يغلق الجلسة الخاملة بعد مهلة الجلسة، ويظل الجهاز يقول إنه متصل لأن أحداً لم يسأل الخادم عن شيء، وتفشل كل عملية تصفح بـ `BadSessionIDInvalid` حتى تُعاد العملية. وهذا حال كل جهاز في اللحظة التي يضيفه فيها أحد وينقر Discover tags. وقد التقط Ignition ذلك. والآن يقرأ الجهاز الذي لا وسوم له حالة الخادم في كل استطلاع، فتبقى الجلسة حية ويُلاحَظ موتها، وتبلّغ عملية التصفح التي تجد الجلسة قد ذهبت عن ذلك ليعيد وقت التشغيل الاتصال.

الوسم الذي لم يتغير منذ ما قبل بدء الجلسة يقرأ الآن قيمته الحالية بجودة جيدة. وكانت القراءة النائبة المُبلَّغ عنها أثناء انتظار القيمة الأولى أحدث من الطابع الزمني لمصدر القيمة نفسها، فكان وقت التشغيل يحتفظ بأحدث قراءة ويهمل القيمة، فيُقرأ الوسم المستقر bad إلى أن يتغير في المرة التالية.

#### ما اختُبر وما لم يُختبر

شُغّل OPC UA مع Ignition 8.3.9 ومع خوادم OPC UA مستقلة، بتسجيل دخول مجهول وباسم مستخدم وكلمة مرور عبر `None` و`Sign` و`SignAndEncrypt`، وعلى أجهزة فعلية في 2026-11-17. ولكل خادم إنتاجي عاداته في السياسات التي يقدّمها وفي طريقة رفضه لشهادة، ولذلك تعامل مع أول اتصال بخادم مورّد جديد على أنه تشغيل تجريبي.

ما ينبغي معرفته:

- كل اتصال الآن يسأل الخادم عن نقاط نهايته أولاً، والجهاز بلا خيارات أمان يحتاج نقطة نهاية غير مؤمَّنة تسرد سياسة رمز مجهول بمعرّف. والخادم الذي كان يقبل الجلسات المجهولة دون سردها يُرفض بخطأ يسرد ما يقدّمه.
- مصادقة المستخدم بشهادة X.509 وبالرمز المُصدَر (issued-token) غير منفّذة في برنامج التشغيل. و`certFile` للجهاز هو شهادة تطبيقه.
- الثقة بالشهادة نفسها. والثقة بجهة إصدار شهادات وإبطال الشهادات غير مدعومين.
- سياسات الأمان ذات المنحنيات الإهليلجية غير مدعومة، وكذلك الخوادم التي ترفض الاكتشاف على قناة غير مؤمَّنة.
- مسار الشبكة الذي ينقطع دون أن يرى أي من الطرفين إغلاقه يترك الجهاز على آخر قيمه حتى يتخلى نظام التشغيل عن الاتصال.
- بعض الخوادم لا تستطيع فتح قناة بـ `Aes256_Sha256_RsaPss`.
- يقبل خادم HotLoop نفسه كلمات مرور حتى 72 بايتاً. وقد يكون لخادم آخر حده الخاص.

#### Ignition 8.3

جرى التحقق مع **Ignition 8.3.9**، الإصدار المستقر الحالي، في صورة الحاوية الرسمية لشركة Inductive Automation: برنامج تشغيل HotLoop عميلاً، وخادم OPC UA الخاص بـ Ignition في الطرف الآخر، بـ `Basic256Sha256` مع `SignAndEncrypt`، وتسجيل الدخول باسم مستخدم وكلمة مرور. وجد التصفح وسوم Ignition تحت `nsu=urn:inductiveautomation:ignition:opcua:tags`، واستُوردت وسوم الساعة والمعالج والذاكرة ومدة التشغيل في `[System]/Gateway` وقُرئت بجودة جيدة، مدفوعةً بالاشتراك.

ستوقفك بوابة 8.3 الافتراضية أربع مرات قبل أن يتمكن HotLoop من قول كلمة:

1. **يستمع خادم OPC UA فيها على localhost فقط.** فبعد التثبيت مباشرة يربط 8.3 المنفذ 62541 بـ `localhost`، فلا يحصل HotLoop في أي مكان آخر إلا على رفض الاتصال ولا شيء غيره. في البوابة، ضمن إعدادات خادم OPC UA، اضبط Bind Addresses على `0.0.0.0`.
2. **الوسوم ليست على OPC UA افتراضياً.** فعّل Expose Tag Providers، وإلا فكل ما يجده التصفح هو تشخيصات الخادم نفسه ومجلدات الأجهزة.
3. **الشهادات في الاتجاهين.** يرفض HotLoop شهادة Ignition حتى توافق عليها، كما سبق. ويرفض Ignition شهادة HotLoop حتى تثق بها في شهادات خادم OPC UA في البوابة. وعلى القرص يعني ذلك نقلها من `data/config/local/com.inductiveautomation.opcua/server/security/pki/rejected/certs` إلى `.../trusted/certs`، دون إعادة تشغيل. **لا يسمّي Ignition ذلك الملف ببصمة SHA-1 التي يسجّلها HotLoop.** افتح الشهادة وقارن بصمتها؛ ولن يتطابق اسم الملف، وهذا ليس علامة على منتحل.
4. **تسجيل دخول OPC UA هو `opcuauser` / `password`** في مصدر المستخدمين `opcua-module`، في كل تثبيت جديد. غيّره قبل أن يتصل أي شيء حقيقي.

لم يُجرَّب في هذا الاتجاه إلا ما يقدّمه خادم 8.3 افتراضياً: `Basic256Sha256` و`SignAndEncrypt`.

**والاتجاه الآخر موثَّق أيضاً: عميل OPC UA في Ignition 8.3.9 يقرأ خادم OPC UA الخاص بـ HotLoop**، مسجّلاً الدخول بصفة viewer في HotLoop، عبر كل سياسة ووضع أمان يقدّمه Ignition. والإعداد والثقة بالشهادات في الاتجاهين والملاحظات ومصفوفة السياسات في [خادم OPC UA](/ar/edge/opc-ua-server/#ignition-83-كعميل). وقد اكتشف خطأين في HotLoop، أُصلحا كلاهما: كان الخادم يصدر شهادة جديدة في كل مرة تُعاد فيها إنشاء حاويته، مما كسر ثقة Ignition بعد كل ترقية، وكان Discover tags يعلن كل وسم float، فوصل الوسم النصي إلى Ignition بصيغة `Bad_TypeMismatch` (أعلاه).

التالي: ستعمل عقدة الحافة Sparkplug في HotLoop وEdge Relay مع MQTT Engine في Ignition.

### OPC UA PubSub (UADP)

OPC UA آخر: ليس عميلاً يسأل خادماً، بل ناشر يرسل DataSets على هيئة حِزم UDP إلى من يستمع، أحادية البث أو متعددة البث (OPC 10000-14، ترميز UADP). يشترك HotLoop بصفة جهاز، وينشر بصفة إعداد.

**الاشتراك.** أضف جهازاً ببروتوكول `opcua-pubsub`. العنوان هو ما يُستمع عليه: `udp://239.0.0.1:4840` ينضم إلى مجموعة بث متعدد، و`udp://:4840` يستمع إلى بث أحادي. وعنوان الوسم هو `<DataSetWriterId>/<field index>`، أي موضع الحقل في DataSet الناشر بدءاً من 0: `1000/3` هو الحقل الرابع الذي ينشره writer 1000. لا يحمل UADP أسماء حقول (فهي في DataSetMetaData الذي يقدّمه الناشر بوسيلة أخرى، أو لا توجد أصلاً)، فالموضع هو ما تستطيع الحزمة قوله. والحقل الذي هو مصفوفة يُقرأ عنصراً عنصراً: `1000/3[17]` هي القيمة الثامنة عشرة من المصفوفة التي هي الحقل الرابع. ويسرد Browse الحقول التي سُمعت مع أنواعها، والمصفوفة بعناصرها (أول 1000 منها).

```json
{"publisherId":"2234","writerGroupId":100,"interface":"eth0","timeoutMs":30000,
 "dataSets":[{"writerId":62541,"types":["Float","UInt16","Boolean","Int32","Double"]}]}
```

- يحصر `publisherId` و`writerGroupId` الجهاز في ناشر ومجموعة واحدين. والفارغ والصفر يأخذان كل شيء. وبهما تتشارك عدة أجهزة عنواناً واحداً: ناشر يرسل WriterGroup اثنتين إلى `udp://:4840` هو جهازان هناك، أحدهما بـ `"writerGroupId":1` والآخر بـ `"writerGroupId":2`.
- يمكن للأجهزة أن تتشارك العنوان والمنفذ. يفتح HotLoop مقبساً واحداً له (انضماماً واحداً لمجموعة بث متعدد على بطاقة واحدة) ويسلّم كل حزمة إلى كل جهاز عليه. ثم يطبّق كل جهاز `publisherId` و`writerGroupId` و`dataSets` الخاصة به، فيرى كل جهاز تدفق ناشره كاملاً ولا يتقاسم الأجهزة شيئاً. ويُغلق المقبس عند إزالة آخر جهاز عليه أو إيقافه، ويفتحه الجهاز التالي الذي يبدأ من جديد. وتُطابَق الأجهزة على العنوان كما كُتب: `udp://:4840` و`udp://0.0.0.0:4840` و`udp://[::]:4840` ثلاثة عناوين عند HotLoop، وإمكان تعايشها متروك لنظام التشغيل كما كان دائماً. ومجموعة بث متعدد منضم إليها على بطاقتين مختلفتين مقبسان اثنان. ولا يتغير شيء للجهاز الذي ينفرد بعنوانه.
- المجموعة والمنفذ والبطاقة كلها للجهاز: لا شيء ثابتاً في HotLoop. `udp://239.192.0.1:4850` مع `"interface":"eth0"` ينضم إلى تلك المجموعة على تلك البطاقة، و`udp://127.0.0.1:4842` يستمع إلى ناشر واحد على الجهاز نفسه. ويمكن لعدة أجهزة الاستماع إلى مجموعات ومنافذ مختلفة في وقت واحد، أو إلى الشيء نفسه.
- `interface` هي بطاقة الشبكة التي تنضم عليها مجموعة البث المتعدد، بالاسم (`eth0` و`lo`) أو بأحد عناوينها IPv4 (`127.0.0.1`). والجهاز ذو البطاقات المتعددة يحتاج إليها. والناشر على الجهاز نفسه الذي يرسل إلى مجموعة عبر loopback (`IP_MULTICAST_IF` 127.0.0.1 وTTL 0 وloopback مفعّل وبلا مسار) يسمعه جهاز بـ `"interface":"lo"` أو `"127.0.0.1"`؛ وبلا واجهة مسمّاة وبلا مسار يفشل الانضمام بـ `no such device` ويذكر ذلك.
- `dataSets` لـ RawData فقط، الذي لا يحمل أنواعاً على السلك: أنواع حقول الناشر بالترتيب، ليمكن قراءة البايتات. أما رسائل Variant وDataValue فتحمل أنواعها. كل إدخال اسم نوع (`"Float"`)، ويمكنه أيضاً بيان كيفية ترتيب كتلة قيم: `"Float*250"` هي 250 حقلاً الواحد بعد الآخر بلا طول في المقدمة، وهكذا يكتب PLC يرسل كتلة REAL كحقول منفصلة؛ و`"Float[250]"` حقل مصفوفة واحد بحد أقصى 250 قيمة، يُكتب كما تكتب حزمة OPC Foundation مصفوفة RawData (عدّ Int32 ثم القيم ثم حشو بالأصفار حتى 250 منها)؛ و`"String(40)"` هي String محشوة إلى 40 بايتاً، منفردة أو بصيغة `"String(40)[4]"`.
- الإطارات المفتاحية (key frames) تستبدل حقول DataSet؛ والإطارات الفرقية (delta frames) تغيّر الحقول التي تسميها؛ وإشارات keep alive تثبت أن الناشر حي. والرسالة الضائعة (فجوة في أرقام التسلسل) تعلّم وسوم DataSetWriter ذاك **uncertain** حتى إطاره المفتاحي التالي، إذ ربما ضاع معها إطار فرقي. وتغيّر نسخة إعداد DataSet ينسّي كل حقل حتى يبيّن إطار مفتاحي معناها الآن.
- الـ writer الصامت أكثر من `timeoutMs` (30 ثانية ما لم يُضبط) يُقرأ **bad** مع ذكر ذلك، والجهاز الذي لا يُسمع شيء من ناشره خلال المهلة معطّل. والحقل الذي يعلّمه الناشر Bad هو bad، والذي يعلّمه Uncertain هو uncertain؛ والسبب هو رمز الحالة.
- وقت القراءة هو وقت الناشر، من الحقل أو DataSetMessage أو NetworkMessage، حين يكون مضبوطاً وليس متقدماً على هذه الساعة بأكثر من دقيقة، وإلا فوقت وصولها.
- تُقرأ المصفوفات في رسائل Variant وDataValue (عدّ Int32 والقيم، OPC 10000-6 5.2.2.16؛ والمصفوفة متعددة الأبعاد تأتي مسطّحة، صفاً بعد صف) وفي RawData مع تخطيط. والعدّ الذي لا تتسع له الحزمة يُرفض قبل أن يُنشأ له أي شيء.
- A subscriber reads data. What a publisher can be asked, and how a device   asks, is under Metadata and discovery below; a datagram that is not one the   device reads is refused, counted by reason, and never guessed at.

**النشر.** معطّل حتى يُضبط `HOTLOOP_UADP_PUBLISH_ENABLED`، في Edge وGateway (المنتجان اللذان فيهما خادم OPC UA). ويرسل الوسوم التي يسمّيها تخطيط:

```json
{"dataSets":[{"writerId":1,"name":"press","configMajor":1,"fields":[
  {"device":"press-01","tag":"Zone1_Temp","type":"Float"},
  {"device":"press-01","tag":"Cycle","type":"UInt32"}]}]}
```

| المتغير | الافتراضي | <span class="sr-only">التفاصيل</span> |
|---|---|---|
| `HOTLOOP_UADP_PUBLISH_ADDRESS` | | `udp://239.0.0.1:4840` لمجموعة بث متعدد، `udp://host:4840` لمشترك واحد |
| `HOTLOOP_UADP_PUBLISH_LAYOUT_FILE` أو `_LAYOUT` | | التخطيط أعلاه، كملف أو مضمّناً (الملف له الأولوية) |
| `HOTLOOP_UADP_PUBLISH_PUBLISHER_ID` | `1` | رقم أو نص |
| `HOTLOOP_UADP_PUBLISH_WRITER_GROUP_ID` | `1` | |
| `HOTLOOP_UADP_PUBLISH_INTERVAL` | `1s` | |
| `HOTLOOP_UADP_PUBLISH_KEY_FRAME_EVERY` | `10` | على الأكثر هذا العدد من الفترات بين الإطارات المفتاحية |
| `HOTLOOP_UADP_PUBLISH_DATAVALUE` | `false` | حقول DataValue (القيمة والحالة والوقت) بدلاً من Variant |
| `HOTLOOP_UADP_PUBLISH_DELTA_FRAMES` | `false` | يخرج DataSet الذي تغيّر كإطار فرقي (الحقول المتغيرة فقط) بين الإطارات المفتاحية |
| `HOTLOOP_UADP_PUBLISH_METADATA_EVERY` | `10` | تُعلَن أسماء حقول كل DataSet وأنواعها كل هذا العدد من الفواصل؛ و`0` لا يرسل شيئًا |
| `HOTLOOP_UADP_PUBLISH_INTERFACE`, `_TTL` | افتراضي النظام، `1` | البطاقة التي يخرج منها البث المتعدد، وحد القفزات له |

A DataSet field is a tag, an array made of several tags, or a structure whose members are tags. A tag is one number or one text, so an array and a structure are built from tags in the layout:

```json
{"dataSets":[{"writerId":9,"name":"motor","configMajor":1,"fields":[
  {"device":"mtr","tag":"Speed","type":"Float"},
  {"name":"Zones","type":"Float","elements":[{"device":"mtr","tag":"Z1"},{"device":"mtr","tag":"Z2"},{"device":"mtr","tag":"Z3"}]},
  {"name":"Phase","members":[
    {"name":"Volts","device":"mtr","tag":"V","type":"Float"},
    {"name":"Amps","device":"mtr","tag":"A","type":"UInt16"},
    {"name":"Label","device":"mtr","tag":"L","type":"String"}]}]}]}
```

`Zones` goes out as an array Variant of three Floats and its metadata says ValueRank 1 and a dimension of 3; `Phase` goes out as an ExtensionObject in the binary encoding and its metadata carries a StructureDescription (namespace `urn:hotloop:uadp:types`), so a subscriber that has never seen it can lay it out. The status of an array or a structure is the worst of its tags: one that is bad, or has not been read yet, makes the whole field Bad and it goes out as its status and no value; one that is uncertain makes it Uncertain; its time is the newest of its tags. HotLoop's own subscriber addresses the members as `9/1[0]` and `9/2.Volts`.

يخرج كل DataSet على DataSetWriter خاص به، برسالة NetworkMessage واحدة لكل منها. يخرج DataSet تغيّرت قيمه كإطار key frame (كل حقل)، وما لم يتغيّر كإطار keep alive، وإطار key frame مرة كل `KEY_FRAME_EVERY` فاصلًا على الأقل ليتقارب مشترك انضم متأخرًا. إطار key frame كامل، فيكلّف ضياع datagram فاصلًا واحدًا لا قيمة خاطئة. ومع `HOTLOOP_UADP_PUBLISH_DELTA_FRAMES=true` يخرج DataSet تغيّر بدلًا من ذلك كإطار delta frame يحمل فقط الحقول التي تغيّرت منذ الرسالة الأخيرة ومواضعها، ويظل إطار key frame يأتي مرة كل `KEY_FRAME_EVERY` فاصلًا على الأقل؛ فيكلّف ضياع delta حينئذ ما يصل إلى هذا العدد من الفواصل بحقل قديم، وهذا ثمن رسالة أصغر على وصلة بطيئة. ويقرأ المشترك الخاص بـ HotLoop إطارات delta. value. الوسم الرديء يُنشر كحالته ولا يُنشر أبدًا كآخر قيمة له؛ وما لم يُقرأ منه شيء بعد يُنشر كـ `BadWaitingForInitialData`. وتُقيَّد القيم بنوعها المنشور ولا تلتف. أمان الرسائل غير مدعوم، فهذا مكانه شبكة يثق بها المصنع. ويمكن للمشترك الخاص بـ HotLoop على جهاز آخر أن يقرأ وسوم التخطيط نفسه.

**ما جرى إثباته.** تنشر حزمة OPC UA PubSub مستقلة إلى مشترك HotLoop وتشترك في ناشر HotLoop عبر البث المتعدد، ويُقرأ ناشر HotLoop قراءة صحيحة بواسطة مشترك HotLoop نفسه. **أمان الرسائل.** يمكن لجهاز مشترك أن يطلب أن تكون رسائل NetworkMessage الخاصة بناشره موقَّعة، أو موقَّعة ومشفَّرة (OPC 10000-14 7.2.4.4.3)، بالسياستين اللتين تحددهما المواصفة، `PubSub-Aes128-CTR` و`PubSub-Aes256-CTR`:

```json
{"publisherId":"2234","security":{"mode":"signAndEncrypt","policy":"PubSub-Aes128-CTR",
 "keys":[{"keyId":1,"signingKey":"<64 hex digits>","encryptingKey":"<32 hex digits>","keyNonce":"<8 hex digits>"}]}}
```

Keys set by hand are static: set on both sides under a SecurityTokenId (`keyId`), in hex or base64. They are secrets, shown as `[redacted]` and kept on a save. A device that holds two keys takes a publisher that moves from one to the other. With `security` set, a message that is not signed (or not encrypted, under `signAndEncrypt`), that is signed under another key, or that was changed on the way is refused and counted (`unsecured`, `signature`, `security_key`) before anything in it is read. The publisher signs with `HOTLOOP_UADP_PUBLISH_SECURITY_MODE` (`sign` or `signAndEncrypt`), `_POLICY`, `_KEY_ID`, `_SIGNING_KEY`, `_ENCRYPTING_KEY` and `_KEY_NONCE`.

**Security Key Service.** Keys that rotate come from a Security Key Service (OPC 10000-14, section 8), the pull model: a publisher or a subscriber calls `GetSecurityKeys` (the method on the PublishSubscribe object, `i=15215`) over a signed and encrypted OPC UA session with a user name, and gets the keys of a SecurityGroup: the policy, the first SecurityTokenId, a ByteString for each key (the signing key, the encrypting key and the key nonce one after the other), the time to the next key and the key lifetime. A Gateway or an Edge is one: it keeps the groups in `HOTLOOP_UADP_SKS_GROUPS` (a JSON list, one group called `default` if unset; `HOTLOOP_UADP_SKS_ENABLED=false` turns it off):

```json
[{"id":"press","policy":"PubSub-Aes256-CTR","keyLifetime":"30m","maxFutureKeys":2,"maxPastKeys":1,"users":["plc-gw"]}]
```

The service makes a new current key when the lifetime of the old one is over and already holds the future ones, so a client that fetched them keeps going across the change; TokenIds go up by one and start again at 1 after 4294967295. The method is answered only on a Sign and Encrypt channel (`BadSecurityModeInsufficient` otherwise), never to an anonymous session, and only to a HotLoop user who may read tags and holds the permission `pubsub.keys` (the admin role holds every permission; any other user gets it in an explicit permission list), for the groups in the group's `users` or any group when it lists none. Each call is in the system log. The user's session is the SecurityKeyServerAccess role, which holds Call and nothing else; the account is an Observer besides, so it reads what an Observer reads. A group that does not exist is answered as one the user may not have.

A publisher takes its keys from a service with `HOTLOOP_UADP_PUBLISH_SKS_GROUP` and `HOTLOOP_UADP_PUBLISH_SECURITY_MODE`: with `_SKS_ENDPOINT` empty it is this process's own service, otherwise another server's (`_SKS_USER`, `_SKS_PASSWORD`, `_SKS_PKI_DIR`, `_SKS_POLICY_URI`, `_SKS_FUTURE_KEYS`, and `_SKS_INSECURE_SKIP_VERIFY` for a lab). A subscriber device takes them with `"security":{"mode":"signAndEncrypt","sks":{"endpoint":"opc.tcp://gw:4840","username":"plc-gw","password":"...","group":"press"}}`. The client's certificate is the OPC UA driver's (`pkiDir`, made on first use) and has to be trusted by the service; the service's goes in `trusted/` of that directory, or is written to `rejected/` to be approved by moving it. The policy is the group's. A publisher with no key yet sends nothing, and never sends unsecured what it was told to secure. The key client is the OPC UA driver's own (the same endpoint choice and certificate trust list), so no second OPC UA stack is linked into IoT or the relay. The keys are fetched again after each rotation; a failed fetch is tried again with a longer wait up to five minutes, and the keys held go on being used until they run out. The password is a secret, shown as `[redacted]`.

**Metadata and discovery.** A publisher announces what its DataSets are called and made of as a discovery response carrying a DataSetMetaData, in chunks when it is large (7.2.4.4.4, 7.2.4.6). A subscriber device reads them: the fields are named in Browse (`writer1001_<field name>`), a RawData DataSet needs no `dataSets` types in the configuration because the metadata lays it out, and a DataSet that changes its configuration version starts over from its next key frame. The configuration's `dataSets` still win when both are there. **Discovery requests.** A subscriber device asks its publisher, in a discovery request (7.2.4.6), for what it lacks and nothing else: the DataSetMetaData of a DataSetWriter it hears and has no metadata for (or of every writer, before it has heard one), the publisher's OPC UA endpoints, and the configuration of the DataSetWriters it has heard (the WriterGroup, the writers' names, key frame counts and field content). A multicast device asks on its group; a unicast one asks the address its datagrams come from, on port 4840 (`discoveryPort`). Each kind is asked at most every ten seconds, and a publisher that does not answer is asked less often, up to every five minutes. `"discovery":false` in the device's options turns it off. What comes back is in the device's stats (`Endpoints`, `WriterConfigs`). A publisher answers (`HOTLOOP_UADP_PUBLISH_DISCOVERY`, on; `_DISCOVERY_LISTEN` for the unicast address it hears on, `udp://:4840` by default): the metadata of the DataSets asked for, a response that says `BadNotFound` for a DataSetWriterId it has not got, its endpoints (every endpoint of this process's OPC UA server, with its certificate) and a WriterGroupDataType with its DataSetWriters. The answer goes to the address the publisher publishes to, never to whoever asked, so a request cannot point it at someone else, and a request answered a moment ago is not answered again. A secured publisher hears only requests secured the same way. A subscriber seals every request with one sealer, so the message nonce's counter rises from request to request (the OPC Foundation's library drops a counter it has seen). A response is read whether its structures are bare, as a Siemens publisher writes them, or each carries a UInt32 length in front, as the OPC Foundation's library writes them (its framing is not in OPC 10000-14 1.05: 7.2.4.1, 7.2.4.6.4 Table 170 and 7.2.4.6.6 Table 172 give the bare Part 6 encoding); HotLoop writes them bare.

**حقول البنى، والأحداث.** الحقل الذي تقول البيانات الوصفية إنه بنية يُقرأ كأعضائه، ويخاطبها الوسم كـ `1001/0.Value` (و`1001/7[2].Angle` لعنصر في مصفوفة بنى)؛ وتُقرأ البنية المرسلة في Variant عندما تصفها البيانات الوصفية. وتُذكر البنى ذات الحقول الاختيارية والاتحادات بأسمائها، ولا تُخمَّن. ويُطبَّق Event DataSetMessage مثل الحقول التي يحملها ويترك الباقي (`Events` في إحصاءات الجهاز)؛ وتخطيطه هو تخطيط إطار key frame (7.2.4.5.7)، قُرئ من المواصفة ولم يُفحص مقابل حزمة أخرى. وبعض الناشرين يكتبون FieldCount قبل إطار key frame من نوع RawData، وهو ما لا تفعله المواصفة؛ ويُبلَّغ الجهاز بذلك بـ `"rawFieldCount":true`.

### CODESYS

PLC يشغّل بيئة CODESYS Control (Linux SL وARM64 وRaspberry Pi وWindows وPLC الافتراضي)، يُقرأ ويُكتب بالأسماء التي أعطاها المبرمج للمتغيرات: `Application.GVL_Line.rTemp`، لا معرّف عقدة. وهو برنامج تشغيل OPC UA مع ما يحتاجه PLC من CODESYS فوقه، ولذلك فكل ما ورد تحت [OPC UA: الأمان وبيانات الاعتماد](#opc-ua-الأمان-وبيانات-الاعتماد) ينطبق عليه وخياراته هي تلك الخيارات.

**The PLC's own alarms.** A project with an Alarm Configuration keeps its alarms in the PLC's alarm manager. With the HotLoop Alarms library's block in the project (see [CODESYS alarms](/ar/iot/codesys-alarms/)) HotLoop shows those alarms in its alarm list, from the moment the device is connected, and an acknowledge made in HotLoop goes back to the alarm manager. Verified live against a real CODESYS Control for Linux SL 4.22.0.0 runtime: trip, acknowledge, reset and confirm.

**لماذا خادم OPC UA، وما معنى ذلك للـ PLC.** توثّق CODESYS طريقة واحدة لطرف ثالث لقراءة متغيرات متحكم، وهي خادم OPC UA الخاص ببيئة التشغيل: يحدد Symbol Configuration للتطبيق (أو، من CODESYS 3.5 SP18، IEC Symbol Set تحت Communication Manager) أي المتغيرات تُنشر وبأي صلاحية، ويقدّمها الخادم. أما بروتوكول قناة CODESYS Gateway فغير موثّق لأطراف ثالثة ولا يتحدث به برنامج التشغيل هذا. لذلك يجب أن ينشر الـ PLC ما تريد رؤيته:

1. في IDE أضف **Symbol Configuration** إلى التطبيق مع تفعيل *Support OPC UA features*، وعلّم المتغيرات، أو عيّنها في التصريح بـ `{attribute 'symbol' := 'readwrite'}` (و`'read'` للقراءة فقط).
2. نزّل البرنامج. الـ PLC الذي لا يملك Symbol Configuration يرد على الإعداد برسالة تقول أن تضيف واحداً.
3. لا يمكن الكتابة إلى متغير من HotLoop إلا إذا كان رمزه `readwrite` وكان المستخدم الذي يتصل به مسموحاً له بالكتابة (*Symbol Rights* للجهاز). ويقرأ HotLoop مستوى الوصول ويبيّن أي الطرفين رفض الكتابة.

المصادر: [مساعدة CODESYS، Symbol Configuration](https://content.helpme-codesys.com/en/CODESYS%20Communication/_cds_symbolconfiguration.html) و[IEC Symbol Set](https://content.helpme-codesys.com/en/CODESYS%20Communication/_comm_symbol_configuration.html) (اسم الرمز هو `<application>.<POU>.<variable>`، والوصول قراءة أو كتابة أو تنفيذ لكل رمز، وصلاحيات المجموعات في تبويب Symbol Rights للجهاز، ويحتاج OPC UA إلى شهادة على المتحكم)؛ و[نموذج معلومات PLCopen OPC UA لـ IEC 61131-3](https://www.plcopen.org/download_file/view/16bedd4c-ff89-4abd-917a-18f419a7a29e/) (الإصدار 1.02، التخطيط أدناه)؛ وOPC UA Part 5 (OperationLimits). معرّفات العقد هي ما أجابت به بيئة تشغيل 4.22.0.0 التي كُتب برنامج التشغيل هذا عليها؛ وصياغة `|var|` الدقيقة خاصة ببيئة التشغيل وليست عقداً منشوراً، ولهذا يُعنوَن الوسم بالرمز ويبني برنامج التشغيل معرّف العقدة.

**التخطيط.** تنشر بيئة التشغيل، في `DeviceSet` الخاصة بـ OPC UA Device Integration، جهازاً واحداً للـ PLC، وتحته `Resources`، وتحتها التطبيق، وفيه `GlobalVars` (قوائم المتغيرات) و`Programs`. وعقدة المتغير هي `ns=<n>;s=|var|<device>.<application>.<list or program>.<variable>` في النطاق الاسمي `CODESYSSPV3/3S/IecVarAccess`. يجد برنامج التشغيل الجهاز والتطبيق بالتصفح، فيبقى الوسم قائماً إذا أُعيدت تسمية المشروع.

**العناوين.** رمز IEC، مع التطبيق أو بدونه:

```
Application.GVL_Line.rTemp        a variable of a variable list
GVL_Line.rTemp                    the same; the application is assumed
Application.PLC_PRG.nCount        a program's variable
GVL.motors[2].speed               a field of an element of an array of structures
nsu=CODESYSSPV3/3S/IecVarAccess;s=|var|CODESYS Control for Linux SL.Application.GVL.x
                                  a node id, if you have one
```

**Discover tags** يسرد ما يصدّره التطبيق، بأنواعه: STRING هو `string`، وBYTE هو `uint16`، وTIME هو `int64` (بالميلي ثانية)، والتعداد `int32`، وتحتفظ عروض الأعداد الصحيحة بعرضها، وREAL وLREAL هما `float`. وتقول بيئة التشغيل إن STRING أو BYTE أو TIME نوع في نموذج PLCopen (مثل `ns=3;i=3013`)؛ ويتتبع برنامج التشغيل مراجع `HasSubtype` فيها إلى النوع القياسي الذي هي صنف منه، وهكذا تُرسل الكتابة إلى BYTE بصفة Byte أيضاً. ويحمل كل متغير الوصول الذي مُنح لرمزه. وتُستكشف البنية والمصفوفة من الداخل: نقطة لكل حقل ولكل عنصر. ويتجاهل خصائص بيئة التشغيل نفسها (`|vprop|`) وقائمة المهام وكائن Server.

تسرد المصفوفة أول 32 عنصراً منها (`arrayElements`)، لأن مخزناً من ألف عنصر ليس ألف شيء لشاشة Glass، ويستطيع الوسم عنونة أي عنصر برمزه بصرف النظر عن ذلك. وتتوقف القائمة عند `browseMaxNodes` وتذكر ذلك؛ و`browseRoot` المضبوط على رمز (`Application.GVL_Demo`) يسرد جزءاً واحداً من التطبيق. والتصفح بعرض أولاً، فتأتي متغيرات القائمة قبل عناصر مصفوفاتها، وتُبقى الردود بحجم تقبله بيئة التشغيل (فهي تغلق الاتصال عند رد من مئة مصفوفة بألف عنصر لكل منها).

الإعداد: خيارات OPC UA، و`device` (اسم الـ PLC، فقط إذا عرض وقت التشغيل أكثر من واحد)، و`application` (فقط إذا لم يكن أي منها باسم Application)، و`arrayElements`، و`alarmSymbol` (كتلة HotLoop Alarms، فقط لتخطي البحث عنها). والخيار المكتوب خطأ هو خطأ يسرد الخيارات الصحيحة. وكلمة المرور سر، تُخزَّن وتُخفى كأي سر في الأجهزة.

**ما تطلبه بيئة التشغيل من العميل.** تنشر `OperationLimits` بقيمة 100 للقراءات والتصفحات والعناصر المراقَبة في كل طلب، وترفض الطلب الأكبر بـ `BadTooManyOperations`. يقرأ برنامج التشغيل هذه الحدود عند الاتصال ويقطّع كل طلب وفقها، لكل جهاز OPC UA (وكانت بيئة تشغيل CODESYS أول ما جعل ذلك مهماً: قبل ذلك كان برنامج التشغيل يبلغ عن كل وسم مكتشَف أنه float ولا يقرأ أياً من وسوم جهاز فيه أكثر من 100 متغير). والاعتيان الافتراضي ثانية واحدة والطابور عنصر واحد، لأن للـ PLC دورة مسح يجب أن يحافظ عليها، ولا ينبغي أن تُنتزع من بوابة Ignition التي تقرؤه أصلاً؛ اضبط `samplingIntervalMs` لطلب المزيد.

**التنزيلات وإعادة التشغيل وانقطاع الوصلة.** تؤدي إعادة تشغيل بيئة التشغيل، أو تحميل برنامج جديد، إلى إسقاط الجلسة. يصبح الجهاز منقطع الاتصال، وتُقرأ كل الوسوم bad بسبب "بيئة تشغيل الـ PLC لا ترد"، ويعيد HotLoop الاتصال بنفسه مع تراجع ويقرأ الرموز كما هي الآن. والرمز الذي كان يُقرأ ثم رُفض على أنه زال مرتين متتاليتين يُعدّ تنزيلاً أبقت فيه بيئة التشغيل الجلسة، وتُترك الجلسة لإعادة الاتصال نفسها. والوسم لمتغير لا يملكه البرنامج يُقرأ bad بسبب الخادم ولا يسبب إعادة اتصال.

**تأمين خادم OPC UA في بيئة التشغيل.** لا تقدّم بيئة تشغيل CODESYS Control إلا نقاط نهاية غير مؤمَّنة حتى تكون لخادم OPC UA فيها شهادة، وعندها تقدّم أيضاً سياسات `CommunicationPolicy` فيها (AES128-SHA256-RSAOAEP افتراضياً وBasic256Sha256 وAES256-SHA256-RSAPSS) مع Sign وSignAndEncrypt. وتوثّق CODESYS إنشاء تلك الشهادة في Security Screen (CODESYS Security Agent وDevices والمتحكم وOPC UA Server) والوثوق بعميل بنقل شهادته من "Certificates in Quarantine" إلى "Trusted Certificates". ويفعل مفسّر أوامر PLC في بيئة تشغيل Linux الشيء نفسه دون IDE، بأوامر تسردها CODESYS لمفسّر PLC في محرر الجهاز (`cert-getapplist` و`cert-genselfsigned <n>` و`cert-getcertlist quarantine` و`cert-export` و`cert-import trusted`)، عبر مقبس Unix الذي توثّقه بيئة تشغيل Linux لذلك (`/var/opt/codesyscontrolapi/plcshell.sock`، "Accessing the PLC Shell"). اضبط الجهاز على `securityMode` بقيمة `SignAndEncrypt` مع `securityPolicy`، واتصل مرة واحدة (تقع شهادة HotLoop نفسها في quarantine في بيئة التشغيل ويُرفض الاتصال برسالة تذكر ذلك)، ثم ثق بتلك الشهادة، فيقرأ الجهاز.

**بيئة التشغيل بلا ترخيص توقف نفسها.** بيئة تشغيل CODESYS Control التي لا ترخيص لها تعمل في وضع تجريبي وتتوقف بعد نحو ساعتين (يقول سجل بيئة التشغيل `no runtime license - running in demo mode(~2 hours)` عند كل بدء). ومن جهة HotLoop هذه إعادة تشغيل لبيئة التشغيل كأي أخرى: يصبح الجهاز منقطع الاتصال مع "بيئة تشغيل الـ PLC لا ترد" ويعود بنفسه حين يعيد شيء تشغيلها (سياسة إعادة التشغيل في الحاوية، وحدة systemd). ولا شيء في HotLoop يعدّ الساعتين أو يعامل هذا التوقف معاملة مختلفة، ولا شيء يعيد تشغيل بيئة التشغيل عنك؛ وبيئة التشغيل التي لا تُشغَّل من جديد تبقى منقطعة. وقد جرى ذلك مع بيئة تشغيل 4.22.0.0 في حاوية بلا ترخيص: توقفت من تلقاء نفسها بعد ساعتين وخمس دقائق من بدئها، برمز خروج 0؛ وأعادت سياسة إعادة التشغيل في الحاوية تشغيلها بعد 31 ثانية، وكان تطبيقها يعمل بعد 82 ثانية من ذلك، وقرأ الجهاز جيداً من جديد بعد 35 ثانية من بدء التطبيق (دقيقتان و28 ثانية من التوقف)، دون أي خطوة يدوية.

**Writes.** A tag is read-only until someone marks it writable, as for every device, and nothing a setup creates is. Then Safe writes is as for OPC UA, with the PLC's half in front of it: a write to a symbol exported read-only, or one the user may not write, is refused in the PLC's words and never sent.

**Set up from guided integrations** (`codesys`): the runtime's address, the OPC UA security questions, and optionally a first Glass screen of the points kept (the screen WebVisu would have been; see [Guided integrations](/ar/iot/integrations/#codesys)). Verified against a 4.22.0.0 runtime in a container; see the status table for what that is not.

### Modbus TCP/RTU

حصان العمل منذ 1979. PLC ومحركات التردد ومقاييس الطاقة وRTU، وملاذ كل بوابة لا تجد ما هو أفضل.

```
holding:100:float32:CDAB    a float across registers 100-101, word-swapped
holding:40:bit3             bit 3 of register 40
holding:200:string16        16 characters from register 200
input:12:int16              a signed input register
coil:5                      a single coil
```

**ترتيب الكلمات** هو الإعداد الذي يخطئ فيه الناس، والعدد العشري المقروء بترتيب خاطئ ليس خاطئاً بوضوح على الشاشة، بل رقم معقول لكنه غير صحيح. تُدعم كل التبديلات الأربع بالأسماء التي تطبعها كتيبات الموردين: `ABCD` و`CDAB` و`BADC` و`DCBA`. اضبط افتراضي الجهاز بـ `byteOrder` وتجاوزه لكل وسم بالحقل الرابع من العنوان.

**العنونة** خام وتبدأ من الصفر. إذا كانت مخططاتك تستخدم الترقيم التقليدي على نمط 40001 فاضبط `oneBased: true` واكتب الأرقام من المخططات. والخطأ بواحد هنا أقدم خطأ في Modbus.

تُدمج القراءات في كتل: تصبح السجلات المتجاورة وشبه المتجاورة طلباً واحداً. يتحكم `maxGap` في عدد السجلات غير المستخدمة التي تستحق القراءة لتجنب رحلة ذهاب وإياب ثانية (الافتراضي 8)، ويحدد `maxBlock` سقف الطلب الواحد (الافتراضي 120، وسقف البروتوكول 125).

كتابة بت واحد من سجل احتفاظ هي قراءة ثم تعديل ثم كتابة، لأن Modbus لا يملك هناك ضبطاً ذرياً للبت. وتُحفظ البتات الخمس عشرة الأخرى.

### MQTT وSparkplug B

MQTT عادي، أو Sparkplug B **تطبيقاً مضيفاً أساسياً (primary host) كاملاً**.

المواضيع العادية:
```
mqtt:plant/line1/temperature              a scalar payload
mqtt:plant/line1/state|data.temperature   JSON, extracted by path
mqtt:plant/+/flow                         wildcards work
```

مقاييس Sparkplug:
```
spb:GroupId|EdgeNodeId|DeviceId|Metric/Name
spb:Plant|Edge1||Node/Uptime               empty device = a node-level metric
```

بصفته مضيفاً أساسياً يفعل برنامج التشغيل ما تطلبه المواصفة وتتخطاه معظم التكاملات:

- ينشر ولادة `STATE` بوسم retained مع will مطابقة، ليرى عقد الطرف سقوط المضيف بدلاً من استنتاجه من مهلة. والافتراضي صيغة Sparkplug 3.0 (`spBv1.0/STATE/<host>` تحمل JSON)؛ واضبط `legacyState` لسلسلة `ONLINE`/`OFFLINE` السابقة لـ 3.0.
- يتتبع رقم التسلسل الدوار لكل عقدة ويطلب من العقدة إعادة الولادة (rebirth) حين تتخطاه، لأن الفجوة تعني فقدان رسائل ولم يعد جدول الأسماء المستعارة موثوقاً.
- يطلب إعادة الولادة بعد إعادة اتصاله هو. فالمضيف الذي كان غائباً لا يعرف ما تغيّر أثناء غيابه.
- يطابق `NDEATH` مع `NBIRTH` بواسطة `bdSeq`، فلا تستطيع شهادة وفاة متبقية من جلسة سابقة أن تقتل الجلسة الحالية.

ترتيب الرسائل مفروض. فتسليم رسائل Sparkplug بالتزامن يعيد ترتيبها، مما يجعل عقدة سليمة تبدو كأنها تُسقط رسائل ويثير عاصفة من إعادات الولادة.

### EtherNet/IP (CIP)

Allen-Bradley ControlLogix وCompactLogix وMicro820. للوسوم أسماء، فيمكن سؤال المتحكم عمّا يحتويه.

```
Temperature                    type from the tag's declared dataType
Speed:dint                     an explicit type wins
Program:MainProgram.Speed      a program-scoped tag, the colon is part of the path
Zones[0].Heater.On:bool        array elements and UDT members
```

CIP صارم الأنواع ويرفض المتحكم قراءة لا يطابق نوعها المعلن، فلا بد أن يأتي النوع من مكان ما. يؤخذ من `dataType` للوسم، أو من لاحقة `:type` التي لها الغلبة. وعند عدم المعرفة يعود إلى `REAL`، وهو نوع معظم قيم العمليات.

تُجمَّع القراءات في طلبات متعددة الخدمات، وتعود إلى قراءات فردية عند فشل دفعة، حتى لا يُعمي مسار وسم واحد سيئ التسعة عشر الآخرين.

### S7comm

Siemens S7-300 و400 و1200 و1500، عبر ISO-on-TCP بحسب الحامل (rack) والفتحة (slot).

```
db1:0:real        a REAL at DB1.DBD0
db1:4:dint        a DINT at DB1.DBD4
db1:8.3:bool      bit 3 of DB1.DBB8
db2:20:string32   a 32-character STRING
m:10:word         merker word MW10
i:0.1:bool        input I0.1
q:2:byte          output byte QB2
```

النوع مطلوب لأي شيء أعرض من بايت. لا يستطيع البروتوكول أن يخبرك هل أربعة بايتات هي REAL أم DINT، فهذه حقيقة عن برنامج الـ PLC لا عن السلك.

الافتراضي هو الحامل 0 والفتحة 1 (S7-1200/1500). أما S7-300/400 فعادة الفتحة 2. و`connectType` افتراضياً 3 (S7 Basic) حتى لا تشغل البوابة فتحة اتصال PG التي يريدها المهندس لـ TIA Portal.

لا يوجد تصفح. فوحدة S7 المركزية لا تنشر تخطيط كتل بياناتها، فهو موجود في مشروع TIA Portal.

### MTConnect

قياسات عن بُعد لآلات التشغيل، للقراءة فقط. لا توجد قناة أوامر في MTConnect، ولا يتظاهر برنامج التشغيل هذا بغير ذلك.

عنوِن بـ `dataItemId` أو بالاسم؛ فالوكلاء غير متسقين في أيهما ثابت، وتوثيق الآلة يُظهر أحدهما أو الآخر.

تفصيلان يفصلان بين تكامل يعمل وآخر يبدو معقولاً: `UNAVAILABLE` هو قول الوكيل صراحةً إنه لا يملك قراءة، فيصبح جودة bad، لا النص "UNAVAILABLE" ولا صفراً. ومعنى Condition هو اسم عنصره (`Normal` و`Warning` و`Fault` و`Unavailable`)، لا بياناته النصية التي تكون عادة فارغة.

يقرأ `Browse` المسار `/probe` ويجتاز شجرة المكونات إلى أي عمق.

### HTTP / REST

الحل الشامل، لعدادات الطاقة وحساسات البيئة ومتحكمات OEM والجانب REST لبوابة تتحدث ببروتوكول خاص من تحتها.

```
power.kw                      nested fields
readings[0].value             array indexing
zones[name=Zone1].temp        select an array element by a field value
$.data.temperature            a leading $. is accepted
```

الصيغة الثالثة هي المهمة: هذه الواجهات تحب إرجاع مصفوفة غير مرتبة من كائنات `{name, value}`، والفهرسة بالموضع خطأ ينتظر تحديث برنامج ثابت.

طلب واحد يخدم كل وسم في الجهاز. و`Browse` يجتاز المستند ويبلغ عن كل قيمة مفردة مع المسار الذي يصل إليها.

### صحة الجهاز

الجهاز الذي يعمل عليه HotLoop، كجهاز للقراءة فقط: `cpu_util_pct` (زمن المعالج غير الخامل منذ القراءة الأخيرة)، و`mem_util_pct` (MemTotal مقابل MemAvailable)، و`disk_util_pct` (قرص الجهاز، وهو statfs لجذر المضيف المركَّب للقراءة فقط في `diskPath`، والافتراضي `/host`)، و`data_util_pct` (وحدة التخزين في `dataPath`، أي `/data`، أو أقرب مجلد موجود فوقه عندما لا يكون شيء قد رُكِّب هناك بعد)، و`rtos_jitter_core1_us` إلى `core3_us` عندما يسمّي `jitterFile` ملف JSON ‏`{"core1_us":3.2,"core2_us":2.9,"core3_us":4.1}` الذي يعيد وكيل الزمن الحقيقي كتابته (يُقرأ الملف الأقدم من خمس دقائق رديئًا). وتأتي بيانات المعالج والذاكرة من `procRoot` (`/proc`، أو `/host/proc` عندما يكون الخاص بالمضيف مركَّبًا). والقيمة التي لا يمكن قراءتها ذات جودة رديئة مع السبب، ولا تكون صفرًا أبدًا. وينشئ الجهازَ `HOTLOOP_BOX_HEALTH_NODE` ([خادم OPC UA](/ar/edge/opc-ua-server/#صحة-الجهاز-للوحة-تحكم-embernet)).

### Shelly

A Shelly of any generation spoken to directly, with no broker between. See [Shelly devices](/ar/iot/shelly/). Add a device with the protocol `shelly` and the device's address; if it has a login set, `{"password":"..."}` (the user is `admin`; a Gen2 or later device is answered with its SHA-256 digest challenge and a Gen1 device with Basic). `/shelly` says which generation it is. A Gen2, Gen3 or Gen4 device is read with `Shelly.GetStatus` (`POST /rpc`) and every component it reports becomes tags that add themselves, read-only until a person arms them: `switch:0.output`, `switch:0.apower`, `switch:0.aenergy.total`, `switch:0.temperature.tC`, `input:0.state`, `cover:0.current_pos`, `pm1:0.apower`, `em:0.total_act_power`, `temperature:100.tC`, `humidity:100.rh`, and the device's `sys.uptime` and `wifi.rssi`. A field the device did not send is not made a tag. A switch's output (`Switch.Set`), a light's output and brightness, a cover's position (`Cover.GoToPosition`) and a thermostat's target can be armed for writing.

ويحصل جهاز Gen2 فما بعده أيضًا على websocket (`ws://<device>/rpc`): يرسل المشغّل إطار طلب واحدًا فيه `src`، كما تشترط صفحة قناة RPC من Shelly قبل أن يُرسل الجهاز إشعارات، ويجيب عن إطار 401 بالكائن `auth` الموثَّق (SHA-256 على `dummy_method:dummy_uri`)، ويدمج `NotifyStatus` و`NotifyFullStatus` في نسخته من الحالة، فيصل التغيير إلى الوسم فورًا ويقرأ الاستطلاع الذي بينهما النسخة بدلًا من الجهاز. ويُسجَّل `NotifyEvent` (ضغطة زر، تغيير إعداد) في دفتر السجل تحت الجهاز. وعندما يكون websocket متوقفًا، أو لم يؤكد الحالة مؤخرًا (45 ثانية دون إطار أو pong، ودقيقتان دون قراءة كاملة)، يقرأ الاستطلاع الجهاز عبر HTTP.

ويحصل جهاز Gen1 (`/status` ومسارات تحكم GET البسيطة، وتسجيل دخول Basic) على الشكل نفسه من الوسوم بكلماته هو: `relay:0.output` و`meter:0.power` و`meter:0.total` (واط-دقيقة محوَّلة إلى Wh) و`light:0.output` و`.brightness` و`roller:0.current_pos` و`input:0.state` و`temperature:0.tC`، ولعدادات الطاقة والمستشعرات `emeter:0.power` و`humidity:0.rh` و`flood:0.alarm`. ويُكتب المرحّل بـ `/relay/<id>?turn=on|off`، والضوء بـ `/light/<id>?turn=&brightness=`، والستارة بـ `/roller/<id>?go=to_pos&roller_pos=`. بُني من وثائق Shelly المنشورة لـ Gen1 وGen2 وجُرّب مقابل تسجيلات لأجهزة حقيقية (Plus 1 وPlug S ومصباح Vintage)؛ ولم يُجرَّب بعد مقابل جهاز على منضدة الاختبار. وحقول عدّاد الطاقة والرطوبة والبطارية والفيضان في Gen1 من الوثائق وليس وراءها تسجيل.

### Text and serial protocols

Any device that speaks lines of text or simple frames over a socket, an RFC 2217 serial server or a serial port, from a definition written inside HotLoop (YAML, an optional sandboxed Lua script, test vectors). See [Serial and text protocol devices](/ar/iot/serial-protocols/). Add a device with the protocol `serialdef`, an address (`host:port`, `tcp://host:port`, `rfc2217://host:port` or `serial:/dev/ttyUSB0`), and the options `{"definition":"pjlink"}`; `transport` overrides the definition's line settings, `username`, `password` and `setId` reach its script. A tag's address is a state the definition reads or `action:<name>`. About twenty-five families ship; each carries its own test vectors, and `docs/SERIAL-PROTOCOLS.md` says for each what it was built from. Run against ser2net (an RFC 2217 server) in front of a pseudo-terminal line: the baud rate and stop bits the driver sent were read back from the kernel's termios on the line (a pseudo-terminal holds the data bits and parity at 8N whatever it is told, so those cannot be read back there), and a poll, a write and a reconnect worked end to end over RFC 2217, a plain socket and a serial device. Not run against any real device or a physical USB serial adapter.

### Firmata

An Arduino, or any board running a Firmata firmware, over USB serial or TCP, with no host program between. See [Arduino I/O](/ar/iot/firmata/). Add a device with the protocol `firmata` and the serial port (`/dev/ttyACM0`, `serial:/dev/ttyUSB0`) or `host:port`; options `{"baudRate":57600,"samplingMs":19,"bootWaitMs":5000}`. The driver waits for the board's protocol version (asking every 300 ms), asks its firmware, capabilities and analog map, and makes a read-only tag for every digital pin and analog input the board has. A tag's address says what to do with a pin: `D13`, `D2:in`, `D2:pullup`, `D13:out`, `D9:pwm`, `D10:servo`, `A0`, `I2C:0x48:0x00:2`. Digital input is the port report the board sends on a change, analog is the report every sampling interval, and every poll asks for the protocol version so a gone board is seen within one poll; a firmware report that arrives unasked is a board that restarted. A pin the tags do not mention is not touched, and a plain `D<n>` tag sets its pin to input when the driver connects, and to output on its first write. Built from protocol 2.8.0 (protocol.md and i2c.md in github.com/firmata/protocol) and run against StandardFirmata 2.5.9 on a simulated ATmega328P: its digital pins, pull-ups, analog inputs at 0, 2.5 and 5 V, PWM compare registers, a servo's pin and an I2C device's registers were each read back from the chip, not from the driver. Not run on a physical board.

### ONVIF

An IP camera, encoder or NVR. See [ONVIF cameras](/ar/iot/onvif/). Add a device with the protocol `onvif`, the camera's address and `{"username":"...","password":"..."}`. The driver reads GetSystemDateAndTime first and stamps its WS-Security UsernameToken with the camera's own clock (Core Specification 5.12: the digest is `base64(SHA-1(nonce + created + password))`), reads GetDeviceInformation and GetServices (GetCapabilities for an older camera), uses Media2 when the camera lists it and Media when it does not, and reads every profile's encoder, resolution, stream address and snapshot address. A camera that wants HTTP Digest or Basic on the SOAP post is answered with that. Service addresses are reached at the host the device was added with unless `"keepXAddrHosts":true`. A PTZ profile adds `ptz.<token>.pan`, `.tilt`, `.zoom` and `.moving` from GetStatus, and the armable commands `.move` (ContinuousMove, with an optional timeout), `.absolute` (AbsoluteMove), `.goto_preset` (GotoPreset, by token or name), `.stop` and `.home`. Events come from a pull point (CreatePullPointSubscription, PullMessages, Renew, Unsubscribe) and become tags `event.<topic>|<source>|<item>` that add themselves, with every change in the logbook. A snapshot is `GET /api/onvif/<device>/profiles/<token>/snapshot` and discovery is `POST /api/onvif/discover` (WS-Discovery, a multicast Probe for `NetworkVideoTransmitter`).

بُني من مواصفات ONVIF Core وMedia وMedia2 وPTZ وEvent (onvif.org/specs). كل طلب يرسله صالح مقابل ملفات WSDL وXSD الخاصة بـ ONVIF (xmllint، مع تخفيف الأنواع الـ 33 وعنصر واحد ترفضها libxml2 بسبب الإسناد الفريد للجسيمات، ولا يستخدم أي طلب منها شيئًا)، ويُشغَّل مقابل onvif_srvd، وهي حزمة ONVIF مستقلة تحلّل ترويسة WS-Security ولا تتحقق منها، فيُقاس ملخّص تسجيل الدخول بدلًا من ذلك على ملخّص zeep 4.3.3. وليس لخدمة الأحداث وWS-Discovery سوى سكربتات كُتبت من المواصفة لتُشغَّل مقابلها. لم يُشغَّل على كاميرا فعلية.

### UniFi Network

شبكة المصنع بصفتها جهازاً: موقع واحد على وحدة تحكم UniFi واحدة، ومحوّلاتها، وكل منفذ محوّل، واستهلاك PoE، ووصلات WAN، وصحة الموقع، على هيئة وسوم تُنشأ بنفسها مع تبنّي المعدات، وللقراءة فقط حتى يُفعَّل التحكم. تسجيل دخول واحد لكل وحدة تحكم، والشهادة مثبّتة، وكلمة مرور وحدة التحكم مشفّرة في قاعدة البيانات. ولا يغيّر وحدة التحكم إلا عبر الوسوم القليلة للأوامر التي يفعّلها شخص (مصباح تحديد الموقع، وإعادة التشغيل، ودورة طاقة PoE لمنفذ؛ انظر UNIFI.md). كما يستمع إلى websocket الأحداث في وحدة التحكم، فيظهر سقوط محوّل في سجل الأحداث لحظة وقوعه، مع بقاء الاستطلاع هو الحقيقة من تحته، ويرسم تبويب UniFi النظرة العامة والخريطة وواجهات الأجهزة والعملاء والشبكات وWiFi. وكل ما يخصه في [UniFi Network](/ar/iot/unifi/).

### UniFi Protect

كاميرات NVR من Protect ومستشعراته وأضواؤه وصفاراته، عبر Protect Integration API بمفتاح API من صفحة Integrations في وحدة التحكم (يوضع المفتاح في `{"apiKey":"..."}`، مختومًا كما تُختم كلمة مرور وحدة التحكم، وتُثبَّت الشهادة بـ `certFingerprint` كما في UniFi Network). أضف جهازًا بالبروتوكول `unifi-protect` وعنوان وحدة التحكم. تُضاف الوسوم من تلقاء نفسها، للقراءة فقط إلى أن تُسلَّح: `cam.<id>.online` و`.motion`، و`.smart_person` و`.smart_vehicle` و`.smart_package` و`.smart_licensePlate` و`.smart_face` و`.smart_animal` للأنواع التي تدعمها الكاميرا؛ و`sen.<id>.online` و`.open` و`.motion` و`.leak` و`.tamper` و`.temp_c` و`.humidity_pct` و`.light_lux`؛ و`light.<id>.online` و`.on` و`.motion`؛ و`siren.<id>.online`. وتأتي حركة الكاميرا وكشفها الذكي من websocket الأحداث في وحدة التحكم لأن سجل REST لا يحتوي عليهما، فتُقرأ رديئة، لا "بلا حركة" أبدًا، ما دام متوقفًا. وكل حدث في دفتر السجل تحت الجهاز. و`.play` للصفارة مسلَّح للكتابة (`true` يشغّل و`false` يوقف)، وكذلك `alarm.<trigger>.fire` الذي يرسل webhook مدير الإنذارات لمعرّف المشغّل الذي أنشأه الشخص في Protect، فيجعل إنذار HotLoop الذي يكتبه الكاميرات تسجّل. ولقطة الكاميرا هي `GET /api/unifi-protect/<device>/cameras/<camera>/snapshot`، وهي صورة JPEG تُجلب عند طلبها. بُني من وثيقة OpenAPI من Ubiquiti لـ Protect 7.4.102؛ ولم يُشغَّل بعد مقابل وحدة تحكم. انظر [UniFi Network](/ar/iot/unifi/#unifi-protect).

### UniFi Access

An Access console's doors, through the Access developer API on port 12445 with an API token from its Advanced settings (`{"token":"..."}`, sealed). Add a device with the protocol `unifi-access` and the console's address. Per door, `door.<id>.open` (the position sensor; a door with none reads bad, never closed), `door.<id>.unlocked` (the lock relay), and `door.<id>.unlock`, which a person arms and which unlocks the door when written `true`, through Safe writes and audited like any write; the console locks it again by its own rule. The notifications websocket keeps the position and lock current between polls, and every change ("1F - Front: opened", "unlocked") is in the logbook under the device. Built from the API as the maintained open client (py-unifi-access, MIT) speaks it; not yet run against a console. See [UniFi Network](/ar/iot/unifi/#unifi-access).

### SNMP

Anything with an SNMP agent: switches, UPSs, PDUs, power meters, and every Linux box running an SNMP agent. It reads, and it writes: a tag you arm is written with an SNMP SET, through Safe writes, as the type the agent holds at that OID (an Integer32 takes a whole number, a Gauge32 a non-negative one, an OCTET STRING text). A value outside the type is refused before it is sent, and the agent's own access control still decides: a read-only community or v3 user is answered `noAccess` or `authorizationError`, and that is what the operator reads.

```
1.3.6.1.2.1.1.5.0             sysName
.1.3.6.1.2.1.1.3.0            sysUpTime, a leading dot is accepted
1.3.6.1.2.1.2.2.1.8.2         ifOperStatus of the interface with ifIndex 2
```

عنوان الوسم هو OID لمثيل واحد، أرقام تفصل بينها نقاط. وينتهي المفرد بـ `.0`؛ وتنتهي خلية الجدول بفهرس صفها. ويحدد `dataType` للوسم ما يصبح عليه:

* الرقم الذي أرسله الوكيل (Integer وGauge32 وCounter32 وCounter64 وTimeTicks) هو ذلك الرقم. ويُطبَّق المقياس والإزاحة كما في كل مكان.
* OCTET STRING نص، إلا إذا كان الوسم رقماً، فعندها يُحلَّل. وهكذا يصل متوسط الحِمل (`laLoad` هو النص `0.15`) أو درجة حرارة خلف وكيل. والنص الذي ليس رقماً قراءة bad تقول ذلك، ولا تكون صفراً أبداً.
* OCTET STRING غير القابل للطباعة (عنوان MAC) هو `0x` مع سداسي عشري.

**العدّادات خام.** Counter32 أو Counter64 يزداد فقط ويلتف. ويحتفظ الوسم بما أرسله الوكيل، والمعدل شأن من يقرأ الوسم. ويُحفظ Counter64 كـ float، وهو دقيق حتى 2^53؛ ومنفذ بسرعة الخط يحتاج عقوداً ليبلغ ذلك.

**TimeTicks أجزاء من مئة من الثانية**، فيكون `sysUpTime` المقروء كوسم عادي بوحدة 1/100 ثانية. ويحوّله التكامل إلى ثوانٍ عنك؛ والوسم المصنوع يدوياً ينبغي أن يضبط `scale` على `0.01`.

**الكائن الذي لا يملكه الوكيل قراءة bad مع السبب**، وتُقرأ الكائنات الأخرى في الطلب نفسه: يبيّن v2c وv3 أيها كان مفقوداً، وأما v1، الذي يجيب عن كائن مفقود بخطأ للطلب كله، فيزيل برنامج التشغيل ذلك الكائن ويسأل مجدداً عن الباقي. والرد الأكبر مما يحتمله الوكيل يُطلب من جديد على نصفين.

خيارات الجهاز (`config`):

| الخيار | المعنى |
|---|---|
| `version` | `1` أو `2c` أو `3`. الافتراضي `2c` |
| `community` | مجتمع v1 وv2c. مطلوب لهما، و**لا قيمة افتراضية له**: فـ `public` هو الطريقة التي تُقرأ بها محوّلات المصنع من أي سائل. سر |
| `username` | مستخدم v3 |
| `securityLevel` | `noAuthNoPriv` أو `authNoPriv` أو `authPriv`. الافتراضي: `authPriv` مع عبارة مرور للخصوصية، و`authNoPriv` مع عبارة مرور للمصادقة فقط، وإلا `noAuthNoPriv` |
| `authProtocol` | `MD5` أو `SHA` أو `SHA224` أو `SHA256` أو `SHA384` أو `SHA512`. الافتراضي `SHA` |
| `authPassword` | عبارة مرور المصادقة. سر |
| `privProtocol` | `DES` أو `AES` أو `AES192` أو `AES256` أو `AES192C` أو `AES256C`. الافتراضي `AES` |
| `privPassword` | عبارة مرور الخصوصية. سر |
| `contextName` | سياق v3. فارغ في الغالب |
| `transport` | `udp` (الافتراضي) أو `tcp` |
| `retries` | عدد مرات إعادة إرسال الطلب الذي لم يجد رداً، من 0 إلى 10. الافتراضي 1 |
| `maxRepetitions` | عدد الصفوف في كل GETBULK ضمن المرور. الافتراضي 10، وهو ما تجيب به أصغر الوكلاء |
| `browseRoots` | معرّفات OID التي تُجتاز عند اكتشاف النقاط. الافتراضي: system وجداول الواجهات وموارد المضيف وجدول الحِمل ومخرجات extend لوكيل SNMP |
| `browseMaxNodes` | موضع توقف التصفح. الافتراضي 2000 |

العنوان هو `host` أو `host:port`، والمنفذ افتراضياً 161.

**المجتمع الخاطئ لا يُجاب بشيء.** يُسقط وكيل SNMPv1 أو v2c الطلب الذي يحمل مجتمعاً لا يعرفه، فيبدو المجتمع الخاطئ والمنفذ الخاطئ وجدار الحماية والوكيل المتوقف كلها كمهلة منتهية، وتذكر رسالة HotLoop الأربعة جميعاً. أما SNMPv3 فيميّز بينها: تُرفض عبارة المرور الخاطئة أو المستخدم المجهول على هذا الأساس (`ErrAuthRejected`)، وينتظر HotLoop زمناً طويلاً قبل تجربة بيانات الاعتماد نفسها من جديد.

يجتاز `Browse` الأشجار الفرعية التي يستطيع HotLoop تسميتها ويعطي كل كائن اسماً: اسم MIB، كما في `sysName` و`ifOperStatus.2` و`ifHCInOctets.2` و`laLoad.1`، أو OID بصيغة `oid.1.3.6.1...` لما لا يعرفه. وتأتي الأسماء، وما وراءها من OID وأنواع ووحدات، من MIB التي تعرّفها: SNMPv2-MIB (RFC 3418) وIF-MIB (RFC 2863) وHOST-RESOURCES-MIB (RFC 2790) وUCD-SNMP-MIB وNET-SNMP-EXTEND-MIB لوكيل SNMP. وكل شيء آخر لدى الوكيل يُقرأ أيضاً؛ أضفه وسماً بواسطة OID.

يتولى التكامل (انظر [التكاملات الموجَّهة](/ar/iot/integrations/#snmp)) السؤال عنك.

### BACnet/IP

A building automation controller, a meter, a thermostat: anything on the IP network that speaks BACnet. It reads, and it writes: a tag you arm is written with WriteProperty, through Safe writes. A write lands on a commandable output through its priority array, at the priority the tag's address names (`ao:1@8`, and 16 when it names none). Write the text `relinquish` to the tag and HotLoop sends a Null at that priority, which releases it: the output falls back to the next priority down or its relinquish default, so nothing is left holding the equipment after whoever set it has gone home. The value goes as the type the property holds now (Real, Enumerated, Unsigned, Signed, Boolean, character string), read from the device first.

وهو مقيَّد بإطارات سُجّلت من جهاز حقيقي، تفكّها اختبارات تعمل دائماً، وبذلك الجهاز في الاختبار.

```
analog-input:1                present value of analog input 1
ai:1                          the same, abbreviated
av:3.units                    a property other than the present value, by name
analog-input:1.117            or by number
multi-state-value:2           present value of a multi-state value
```

عنوان الوسم هو الكائن، `<type>:<instance>`، ونقطة وخاصية حين لا تكون القيمة الحالية. الأنواع، بالاسم أو الاختصار: `analog-input` (`ai`) و`analog-output` (`ao`) و`analog-value` (`av`) و`binary-input` (`bi`) و`binary-output` (`bo`) و`binary-value` (`bv`) و`multi-state-input` (`msi`) و`multi-state-output` (`mso`) و`multi-state-value` (`msv`) و`accumulator` (`acc`) و`integer-value` (`iv`) و`positive-integer-value` (`piv`) و`large-analog-value` (`lav`) و`characterstring-value` (`csv`). والخصائص بالاسم هي `present-value` و`object-name` و`description` و`units` و`status-flags` و`out-of-service` و`reliability` و`number-of-states` و`state-text` و`object-type` و`object-identifier` و`object-list` و`vendor-name` و`vendor-identifier` و`model-name` و`firmware-revision` و`application-software-version`؛ وأي خاصية أخرى هي رقمها.

ما يصبح عليه الوسم يتبع `dataType` له: الرقم الذي أرسله الجهاز (real وdouble وunsigned وsigned وenumerated وboolean) هو ذلك الرقم، و`active` في الكائن الثنائي هو 1 و`inactive` هو 0؛ وسلسلة الأحرف نص، أو رقم إذا كان الوسم رقماً والنص رقماً؛ والقيمة الحالية `null` قراءة bad تقول إن الجهاز لا شيء لديه ليبلغ عنه. والخاصية التي تحمل أكثر من قيمة (قائمة كائنات) لا يمكن أن تكون وسماً.

**Status flags are part of the reading.** Every poll asks for an object's status flags in the same request as its present value, and an object whose **fault** flag is set reads **bad**, with the reason. One that is **out of service** or **overridden** reads **uncertain**: its present value is something a person or a program put there, not a measurement, and the trend charts and reports leave uncertain readings out like bad ones (Reading quality). **In alarm** alone is a good reading of a point that is in alarm.

**ما لا يملكه الجهاز قراءة bad مع السبب، وتُقرأ البقية.** يجيب ReadPropertyMultiple عن كل خاصية على حدة، فالكائن غير الموجود (`unknown-object`) أو الخاصية التي لا يملكها (`unknown-property`) تُفشل ذلك الوسم ولا غيره. والجهاز الذي يرفض ReadPropertyMultiple يُقرأ خاصية خاصية من حينها.

**لا شيء يُجزَّأ.** يخبر العميل الجهاز أنه لا يستطيع قبول رد مجزّأ. والجهاز الذي لا يتسع رده لإطار واحد يُجهض (`segmentation-not-supported`)، فيطلب HotLoop نصف عدد الكائنات في المرة؛ والجهاز الذي قائمة كائناته أكبر من أن تُرسل كاملة يُقرأ عنصراً عنصراً.

خيارات الجهاز (`config`):

| الخيار | المعنى |
|---|---|
| `deviceInstance` | رقم المثيل المتوقع أن يملكه الجهاز على هذا العنوان. إذا ضُبط وقال الجهاز رقماً آخر يُرفض الاتصال: فجهاز مختلف يرد على عنوان أُعيد استخدامه، أو متحكم استُبدل، هو الطريقة التي يحصل بها المصنع على رقم خاطئ يبدو نظيفاً |
| `localAddress` | عنوان بطاقة شبكة هذا الجهاز التي يُرسل منها، للمضيف ذي البطاقات المتعددة. فارغ عادةً |
| `retries` | عدد مرات إعادة إرسال الطلب الذي لم يجد رداً، من 0 إلى 10. الافتراضي 1 |
| `browseMaxObjects` | موضع توقف التصفح. الافتراضي 1000 |

العنوان هو `host` أو `host:port`، والمنفذ افتراضياً 47808. لا شيء في BACnet/IP من بيانات الاعتماد، فلا شيء يُخفى.

**الاتصال يسأل الجهاز من هو.** يرسل HotLoop إلى الجهاز Who-Is أحادي البث ويأخذ مثيل الجهاز من I-Am. والجهاز الذي لا يرد عليه يُسأل عن كائن الجهاز الخاص به بالمثيل البديل (4194303)، الذي تقول المواصفة إن الجهاز يجيب عنه بصفته نفسه. والجهاز الذي لا يجيب عن أي منهما يُبلَّغ عنه مع ذكر أن الاثنين جُرّبا، لأن الأسباب المعتادة تبدو متشابهة: عنوان أو منفذ خاطئ، أو جدار حماية، أو جهاز متوقف، أو جهاز على شبكة خلف موجّه.

**شبكة BACnet واحدة.** يتحدث HotLoop مع كل جهاز يستطيع إرسال datagram UDP إليه. أما لوحدة تحكم على جذع MS/TP خلف موجّه BACnet فخاطب جانب BACnet/IP في الموجّه نفسه، أو ضع بوابة أمامها: انظر [وضع gateway](#كل-ما-عدا-ذلك-وضع-البوابة).

يقرأ `Browse` كائن الجهاز نفسه (اسمه ومورّده وطرازه وبرنامجه الثابت)، وقائمة كائناته، وكل كائن يقرؤه HotLoop: الاسم والوصف والوحدات والقيمة الحالية وأعلام الحالة، ونص حالة الكائن متعدد الحالات. ويُسمّى الوسم باسم الكائن نفسه، مع إضافة العنوان حين يتشارك كائنان اسماً. وتصبح الوحدات تسمية، وحيث تعني ذلك فئة كيان: الدرجة المئوية هي `°C` و`temperature`، والنسبة المئوية للرطوبة النسبية هي `%` و`humidity`، والكيلوواط ساعة هو `kWh` و`energy`. والوحدة التي لا تسمية لها عند HotLoop تُترك بلا تسمية وتُذكر في الوصف برقمها. وأرقام تلك الوحدات وأسماؤها مقيَّدة بجهاز حقيقي يرسل الرقم الذي يعطيه جدوله لكل اسم. ويتولى التكامل (انظر [التكاملات الموجَّهة](/ar/iot/integrations/#bacnetip)) السؤال عنك.

## الإرسال للخارج: Kafka API

كل ما سبق يُدخل قيم الجهاز. ويستطيع HotLoop أيضاً إرسالها إلى وسيط Kafka كتدفق أحداث: كل قراءة يحتفظ بها أرشيف البيانات التاريخية، وكل سطر في سجل النظام (الإنذارات وصعود الأجهزة وهبوطها والتغييرات)، بصيغة JSON على مواضيع تسمّيها. وهو هدف أرشيف بيانات تاريخية، يُضبط ضمن الإعدادات، أهداف الأرشيف (Historian targets)، ويقبل Apache Kafka وRedpanda وكل ما يتحدث بـ Kafka API، عبر TLS وتسجيل دخول SASL. وصيغ السجلات، وما معنى "at least once" هنا، وما ثبت وما لم يثبت في [أهداف أرشيف البيانات التاريخية](/ar/iot/historian-targets/#واجهة-kafka-api-تدفق-الأحداث). والعميل هو [franz-go](https://github.com/twmb/franz-go).

## كل ما عدا ذلك: وضع البوابة

**PROFINET · EtherCAT · HART · DNP3 · FINS · MELSEC/SLMP · CANopen · FANUC FOCAS**

هذه البروتوكولات لا يُتحدث بها أصلاً ولا برنامج تشغيل لها. وهذا اختيار مقصود، لا فجوة تنتظر أن تُسدّ بشيفرة وهمية.

المواقع التي تشغّل هذه البروتوكولات لديها في الغالب بوابة تعيد النشر عبر OPC UA أو Modbus: متحكم PROFINET IO فيه خادم OPC UA، ومضاعِف HART فيه خريطة Modbus. وجّه جهازاً إلى نقطة النهاية تلك واضبطه على OPC UA أو Modbus.

كتابة ثمانية برامج تشغيل أخرى، يكرر كل منها ما تفعله بوابة الموقع القائمة أصلاً، ستضيف ثمانية أشياء أخرى يسهل أن تُخطئ فيها خطأً دقيقاً، لبروتوكولات تكون المعدات فيها أصعب ما يُختبر عليه. وإذا لم تكن لموقع بوابة فعلاً وكان يحتاج إلى أحدها أصلاً، فهذا عمل حقيقي يُجدوَل، لا ملف يُضاف ويسجّل "not implemented".

**لا توجد برامج تشغيل نائبة في هذه الشجرة.** إما أن يكون للبروتوكول تنفيذ عامل أو يكون في هذا القسم. ويفرض اختبار أن كل بروتوكول يعلنه النموذج له برنامج تشغيل مضمَّن، والعكس.

## بيانات اعتماد الجهاز

`config` و`address` للجهاز هما موضع عثور برنامج التشغيل على ما يسجّل به الدخول. وهذه هي بيانات الاعتماد التي يقرؤها كل بروتوكول، وجميعها للكتابة فقط عبر API (4.15.1): تظهر `[redacted]` لكل دور، والحفظ الذي يرسل العنصر النائب أو يترك المفتاح يُبقي القيمة المخزنة، والسلسلة الجديدة تستبدلها. والقواعد، وما لا يمر عبر API، في [المصادقة والمستخدمون](/ar/iot/authentication/#بيانات-اعتماد-الأجهزة-للكتابة-فقط).

| البروتوكول | بيانات الاعتماد في الإعداد | بيانات الاعتماد في العنوان |
|---|---|---|
| OPC UA | `password` (مع `username`) | لا شيء: معلومات المستخدم في العنوان مخفية ويتجاهلها برنامج التشغيل |
| MQTT / Sparkplug B | `password` (مع `username`) | `mqtt://user:pass@host`، ويستخدمه العميل |
| HTTP / REST | `password` (مع `username`، يُرسل بمصادقة basic)؛ وكل قيمة في `headers` إلا العادية مثل `Accept` و`Content-Type`، وهو موضع مفتاح API أو ترويسة `Authorization`؛ و`body` و`writeBody` إن ذكرا بيانات اعتماد | `http://user:pass@host` وقيم الاستعلام على نمط `?api_key=`، في العنوان وفي `writeUrl` |
| MTConnect | `password` (مع `username`)؛ وكل قيمة في `headers`، بالاستثناءات نفسها | `http://user:pass@host` وقيم الاستعلام |
| UniFi Network | `password` (مع `username`). لا تُخزَّن إلا مشفّرة: بلا مفتاح (أدناه) لا يمكن حفظ الجهاز | لا شيء: العنوان هو عنوان `https://` لوحدة التحكم |
| BACnet/IP | لا شيء | لا شيء: العنوان هو `host` أو `host:port` |
| CODESYS | `password` (مع `username`)، كما في OPC UA | لا شيء: معلومات المستخدم في العنوان مخفية ويتجاهلها برنامج التشغيل |
| SNMP | `community` (v1 وv2c)؛ و`authPassword` و`privPassword` (v3)، مع `username` | لا شيء: العنوان هو `host` أو `host:port` |
| Modbus وS7comm وEtherNet/IP | لا شيء | لا شيء: معلومات المستخدم في العنوان مخفية ويتجاهلها برنامج التشغيل |

**مشفّرة عند التخزين.** عند ضبط `HOTLOOP_SECRET_KEY_FILE` (يضبطه المخطط، بمفتاح ينشئه)، تُشفَّر كل بيانات الاعتماد في عمود الإعداد أعلاه في قاعدة البيانات بذلك المفتاح، المحفوظ خارج قاعدة البيانات، فيحتوي الإفراغ أو النسخة الاحتياطية نصاً مشفراً. ولا يرى بقية HotLoop، ولا برامج التشغيل، أي فرق. وبيانات الاعتماد المكتوبة في عنوان URL (`mqtt://user:pass@host` و`?api_key=`) أو في نص حر مثل `body` في HTTP تُشفَّر أيضاً: يُختم العنوان أو الخيار كله ويعود كما أُدخل تماماً، ويُترك عنوان URL لا سر فيه مقروءاً. وخيار `password` يظل المكان الأنظف لها. انظر [النسخ الاحتياطي والاستعادة](/ar/iot/backup/#بيانات-اعتماد-الأجهزة-والمفتاح-السري).

أي خيار آخر يبدو اسمه كبيانات اعتماد (يحتوي `password` أو `token` أو `secret` أو `apikey` أو `authorization` أو `private` أو `passphrase`، أو ينتهي بـ `key`، أو فيه كلمة كاملة مثل `pass` أو `pw` أو `auth` أو `cred` أو `sig`، وغيرها) يُخفى أيضاً، أياً كان بروتوكوله، فيبقى الخيار الذي يُضاف إلى برنامج تشغيل لاحقاً مخفياً حتى يقرر أحد أنه لا ينبغي إخفاؤه. ويمرّ اختبار على خيارات كل برنامج تشغيل ويفشل حتى يكون كل خيار في قائمة بيانات الاعتماد أو في قائمة الخيارات المعروف أنها ليست كذلك. وانظر [المصادقة والمستخدمون](/ar/iot/authentication/#بيانات-اعتماد-الأجهزة-للكتابة-فقط) للقواعد الكاملة.

## إضافة جهاز

1. **Devices → Add device.** اختر البروتوكول وأعطه عنواناً.
2. **Discover tags** حيث يدعم البروتوكول ذلك: OPC UA وEtherNet/IP وMTConnect وMQTT (بعد ولادة Sparkplug) وHTTP وSNMP وBACnet/IP وCODESYS. لا يستطيع Modbus وS7comm تعداد نقاطهما، فاصرّح بها من وثائق الجهاز.
3. تُنشأ الوسوم المستوردة **للقراءة فقط**. فالنقطة التي يعرضها الجهاز مصادفةً ليست نقطة قرر أحد أنه يجوز إصدار أوامر إليها. علّم الوسوم قابلة للكتابة واحداً واحداً، عن قصد.
4. اضبط `scale` و`offset` للعدّات الخام: `engineering = raw × scale + offset`. وإذا كان الجهاز القياسي يرسل رمزاً عندما تموت قناة أو تخرج عن النطاق، فأدرجه تحت [قيم انعدام البيانات](#قيم-انعدام-البيانات) ليُقرأ bad بدلاً من رقم.
5. اضبط `deadband` على أي شيء مضطرب. فهو يمنع الكتابة إلى أرشيف البيانات التاريخية عن تغييرات أصغر من أن تهم، وبدونه يكتب حساس 12 بتاً يرتجف في بته الأخير صفاً عند كل مسح إلى الأبد.

## قيم انعدام البيانات

المسجِّل الذي احترق مزدوجه الحراري لا يصمت. يواصل الرد، وما يضعه في السجل رمز: 0x8005 لـ "undefined" و0x7FFF لـ "over range". وبقراءته int16 بمقياس 0.1 يكون 0x8005 هو -3276.3 درجة، وحتى أصلحنا هذا كان يعود بجودة **good**، ويدخل أرشيف البيانات التاريخية كدرجة حرارة حقيقية، ويبقى هناك لتحكم عليه الإنذارات. فبدا الحساس الميت كحساس بارد.

لذلك يمكن للوسم أن يسرد القيم الخام التي تعني "لا قياس". ولكل منها سبب. وحين تكون القيمة الخام للقراءة في القائمة، تكون القراءة **bad**، ويلازمها السبب، ولا يمسها المقياس ولا الإزاحة أبداً.

```json
{
  "deviceId": "dx-1", "name": "ch01", "address": "input:1:int16",
  "dataType": "float", "unit": "C", "scale": 0.1, "enabled": true,
  "noData": [
    {"raw": "0x7FFF", "reason": "+over"},
    {"raw": "0x8001", "reason": "-over"},
    {"raw": "0x8002", "reason": "skip"},
    {"raw": "0x8004", "reason": "error"},
    {"raw": "0x8005", "reason": "undefined"},
    {"raw": "0x7F7F", "reason": "power fail"},
    {"raw": "0x7FFA", "reason": "burnout up"},
    {"raw": "0x8006", "reason": "burnout down"}
  ]
}
```

هذه الثمانية هي رموز عائلة Yokogawa DX، من دليل اتصالات DX (IM 04L41B01-17E، القسم 4.3، الصفحة 4-35). وليست خاصة بـ HotLoop: إنه الحقل نفسه على كل وسم في كل بروتوكول، وقائمة DX هي أول ما أصابنا. وكل رمز على الوسم، فقناة مسجِّل تستطيع فعلاً قراءة 0x7F7F بوحدة أخرى تبقيه قراءة.

| الحقل | <span class="sr-only">التفاصيل</span> |
|---|---|
| `raw` | رمز الجهاز، مكتوباً كما يطبعه دليله: `"0x8005"` (سداسي عشري) أو `"-32763"` أو `32773` (عشري). سلسلة أو رقم مجرد. مطلوب |
| `reason` | ما تقوله جودة القراءة. حتى 120 حرفاً. وإذا تُرك فهو `raw value 0x8005 means no measurement`، فلا تصبح قراءة bad دون أن تقول لماذا |

في محرر الوسم هو مربع **قيم انعدام البيانات**: رمز واحد في كل سطر، الرمز ثم مسافة ثم السبب.

### أي رقم تكتب

بالنسبة لنقطة Modbus المعتمدة على سجل، الرمز هو العدد الصحيح الذي يحتفظ به الجهاز، بعد تطبيق ترتيب بايتات النقطة وكلماتها. وهو الرقم نفسه الذي تُفك إليه النقطة، فدليل يقول "يعيد الجهاز 8005h" يعني بالضبط `"0x8005"` هنا.

- **int16 وغيره من الأنواع ذات الإشارة.** `0x8005` و`-32763` السجل نفسه، وكذلك `32773`. اكتب ما يكتبه الدليل؛ فالثلاثة تتطابق. والرمز الذي لا يناسب النوع (`0x10000` على int16) يُرفض عند اتصال الجهاز، لأن قائمة لا يمكن أن تتطابق أبداً أسوأ من خطأ. وكتابتان لقيمة واحدة على وسم واحد تُرفضان أيضاً.
- **uint16 وغيره من الأنواع بلا إشارة.** من `0` إلى أقصى قيمة للنوع. ويُرفض الرقم السالب.
- **int32 وuint32 وint64 وuint64.** القواعد نفسها عند 32 و64 بتاً. و`0x7FFFFFFF` على int32 بترتيب كلمات `CDAB` هو القيمة بعد وضع الكلمات في اتجاهها الصحيح، لا بالترتيب الذي جاءت به من السلك.
- **float32 وfloat64.** الرمز هو نمط بتات السجل، فيجب أن يكون سداسياً عشرياً: `0x7FC00000` لـ NaN الهادئ. ويُرفض العشري، لأن 32773 كـ float و32773 كنمط بتات شيئان مختلفان ولن نخمّن.
- **البتات والملفات (coils) والمدخلات المتقطعة والسلاسل.** لا رقم خاماً للمقارنة، فيُرفض `noData` عليها عند اتصال الجهاز.

الفحص يجري على البتات الخام، قبل فك الترميز وقبل المقياس وقبل الإزاحة.

### بروتوكولات أخرى

كل برنامج تشغيل يسلّم رقماً سبق فكه يفحص القائمة نفسها: S7comm وEtherNet/IP وOPC UA وHTTP وMQTT (بما فيها الأجهزة المكتشفة). وما يقارنونه هو ذلك الرقم المفكوك، كعدد صحيح، فاكتبه كالرقم الذي هو. فـ S7 INT يحمل 0x8005 هو -32763، فاكتب `-32763`. والسداسي العشري هنا مجرد طريقة أخرى لكتابة الرقم نفسه، لأن الرقم المفكوك فقد عرضه ولا يمكن قراءته نمط بتات. والقيمة الكسرية لا تتطابق أبداً. ولا تستحق القائمة الضبط إلا حيث يرسل الجهاز رموزاً كهذه؛ وأغلب ما يبلغ عنه MTConnect وUniFi لا يفعل ذلك أبداً.

### ماذا تفعل قيمة الحارس (sentinel)

- **الجودة** هي `bad` وتحمل القراءة السبب. ويظهر في `GET /api/values` والتدفق المباشر (`reason`)، بجانب الجودة في شاشة الوسوم، وعلى كيانات الوسم بوصفه الخاصية `quality_reason`.
- **القيمة** فارغة، لا صفر ولا الرمز بعد تطبيق المقياس. ولا يُطبَّق المقياس ولا الإزاحة.
- **أرشيف البيانات التاريخية** يسجّل الجودة bad، كأي قراءة bad أخرى، ولا يحتوي عمود قيمته شيئاً ذا معنى. والمجموعة التي لا قراءة جيدة فيها تظهر فجوة في الاتجاه، كما لأي قراءة bad.
- **الإنذارات.** القراءة bad لا تُطلق إنذار قيمة أبداً: فالعالي والمنخفض والمساوي ومعدل التغير تحتفظ كلها بحالتها السابقة، كما لأي قراءة bad. وإنذار `bad-quality` على الوسم يُطلق، وتحمل رسالته الافتراضية السبب (`dx-1/ch01 bad-quality: undefined`). استخدم `{reason}` في رسالتك لوضعه فيها.
- **سجل الأحداث** يسجّل تحول كيان الوسم إلى bad، والسبب هو الخاصية `quality_reason` للكيان.

### أين يوجد

على الوسم، محفوظاً معه. عبر API هو قائمة `noData` على `POST /api/tags` (انظر [HTTP API](/ar/iot/api/#post-apitags))، وفي المحرر هو المربع أعلاه، وفي Edge Relay هو JSON نفسه في وسم ملف الجهاز (انظر [مرجع Edge Relay](/ar/edge-relay/reference/)). وحفظ الوسم يعيد تحميل الجهاز العامل، فيسري التغيير عند الاستطلاع التالي ولا شيء يُعاد تشغيله يدوياً. وإعادة الاكتشاف تترك قائمة الوسم كما هي.

## الجودة

تحمل كل قراءة `good` أو `uncertain` أو `bad`.

**Bad تعني أن القيمة غير معروفة. ولا تعني صفراً.** برنامج التشغيل الذي لا يستطيع قراءة نقطة يصدر مع ذلك قراءة، معلَّمة bad، لأن الصمت لا يُميَّز عن قيمة لم تتغير، وفي اتجاه ما، الفرق بين "الحساس يقرأ 0" و"الحساس توقف عن الرد" هو الفرق بين مشكلة عملية ومشكلة أداة قياس.

يحتفظ تقييم الإنذار بحالته السابقة عند قراءة bad بدلاً من تقييمها. فالحساس الذي يفشل إلى الصفر كان سيُطلق كل إنذار منخفض في الوحدة ويبدو كحدث عملية.

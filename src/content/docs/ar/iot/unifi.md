---
title: "شبكة UniFi"
description: "المبدّلات والمنافذ وPoE والتحويل الاحتياطي لـ WAN والعملاء من وحدة تحكم UniFi كوسوم عادية، مع شاشات وأحداث وأوامر تبقى متوقفة حتى تُفعَّل."
---

شبكة المصنع جزء من المعدات. حين يصمت PLC يكون السؤال الأول: «هل المشكلة في PLC أم في منفذ المبدّل المتصل به؟»، وحتى الآن كانت الإجابة في تطبيق UniFi على هاتف أحدهم. لذلك يقرأ HotLoop وحدة تحكم UniFi نفسها: كل مبدّل وكل منفذ واستهلاك PoE ووصلات WAN وحالة الموقع، كوسوم عادية. وبهذا تعمل الإنذارات والاتجاهات والكيانات والأتمتة وOPC UA وMCP عليها دون أن تعرف بوجود UniFi.

This is the driver, the OT watch on top of it, the screens, the events stream and the first commands (U1 to U5 on the [roadmap](/ar/roadmap/)). **It reads the network, and it changes it only when a person has armed a tag for it.** Every tag is made read-only. The few points that are commands (below, "Commands") go through Safe writes like any tag: nothing sends one until somebody marks that tag writable, and a console account that is View Only is refused by the console itself. For everything except the commands the account it uses can be View Only.

## إضافة وحدة تحكم

جهاز HotLoop واحد هو **موقع واحد على وحدة تحكم واحدة**. Cloud Gateway وExpress خلفه وحدتا تحكم، أي جهازان وتسجيلا دخول، لأن لكل وحدة تحكم حساباتها المحلية الخاصة.

1. **أنشئ حسابًا محليًا على وحدة التحكم.** Settings، Admins & Users، Add Admin، علّم **Restrict to Local Access Only**، والدور **View Only**. حساب Ubiquiti السحابي لا يستطيع تسجيل الدخول إلا من التطبيق: فهو يتطلب MFA، وترد وحدة التحكم على أي سكربت بالرمز 403. اسم حسابنا `hotloop-ro`.
2. **أضف الجهاز.** البروتوكول `unifi`، والعنوان هو عنوان URL لوحدة التحكم: `https://host` لوحدة تحكم تشغّل UniFi OS (Cloud Gateway وDream Machine وUniFi OS Server)، و`https://host:8443` لتطبيق Network Application المستضاف ذاتيًا. فاصل استطلاع قدره 15 ثانية مناسب تقريبًا؛ ولا يقرأ برنامج التشغيل وحدة تحكم أكثر من مرة كل 10 ثوانٍ مهما كان المضبوط.
3. **احفظ دون بصمة.** يفشل الاتصال الأول مع بصمة الشهادة التي قدمتها وحدة التحكم. تأكد أنها وحدة التحكم الخاصة بك (تعرض وحدة التحكم شهادتها، أو أن تمرر ناتج `openssl s_client -connect host:443` عبر `openssl x509 -pubkey -noout | openssl pkey -pubin -outform der
   | sha256sum` يعطي النتيجة نفسها)، والصقها في `certFingerprint`، ثم احفظ.
4. تُنشأ الوسوم من تلقاء نفسها في الاستطلاع التالي. انظر أدناه.

لا يمكن حفظ جهاز UniFi إلا حين يكون لدى HotLoop مفتاح لتشفير كلمة المرور (`HOTLOOP_SECRET_KEY_FILE`، الذي يضبطه المخطط البياني بنفسه). انظر [النسخ الاحتياطي والاستعادة](/ar/iot/backup/#بيانات-اعتماد-الأجهزة-والمفتاح-السري).

| الخيار | الافتراضي | ما يفعله |
|---|---|---|
| `site` | `default` | الاسم المختصر للموقع، وهو الاسم الموجود في عناوين URL لوحدة التحكم. `default` هو أول موقع في كل وحدة تحكم |
| `username`, `password` | مطلوبان | الحساب المحلي. كلمة المرور للكتابة فقط عبر API ومشفّرة في قاعدة البيانات |
| `certFingerprint` | لا شيء | قيمة SHA-256 للمفتاح العام لشهادة وحدة التحكم، بصيغة سداسية عشرية. النقطتان الرأسيتان والمسافات والأحرف الكبيرة مقبولة |
| `caFile` | لا شيء | يثق بجهة CA بدلًا من التثبيت، لوحدات التحكم ذات الشهادات الحقيقية |
| `insecureSkipVerify` | `false` | يثق بأي شهادة. لمنضدة اختبار، وليس لمصنع أبدًا |
| `clientTimeoutSec` | `90` | المدة بعد آخر مرة رأت فيها وحدة التحكم عميلًا والتي يظل خلالها محسوبًا على الشبكة. الحد الأدنى 30. انظر [العملاء](#العملاء-وشبكات-ot-وأين-يتصل-plc) |

### لماذا تُثبَّت الشهادة

تأتي وحدات التحكم بشهادات موقّعة ذاتيًا، والإجابة الكسولة هي تخطي التحقق. هذا مقبول لقراءة عدّاد. لكنه غير مقبول لتسجيل دخول يرى شبكة المصنع كلها، ويستطيع، منذ طلبات الدمج الخاصة بالكتابة، إعادة تدوير منافذها. وحدة التحكم المثبّتة التي تقدّم شهادة مختلفة تُرفض أثناء مصافحة TLS، **قبل إرسال اسم المستخدم أو كلمة المرور**، ويذكر الخطأ البصمتين كلتيهما. التثبيت على المفتاح العام، لذا تستمر وحدة التحكم التي تعيد إصدار شهادتها بالمفتاح نفسه في العمل.

لا يوجد «trust on first use» صامت. اللحظة الوحيدة التي يكون فيها للوثوق بشهادة معنى هي حين يكون شخص ينظر إليها، وعندها يحدث ذلك.

## تسجيلات الدخول: مرة واحدة، ولا تتكرر إلا للضرورة

تسجيل الدخول عند كل فحص جعل Cloud Gateway الخاصة بنا ترد بالرمز 429 وتقفل الحساب. مرتين. لذلك:

- **جلسة واحدة لكل وحدة تحكم في كل عملية.** كل استطلاع، وكل موقع على وحدة التحكم، يستخدم تسجيل الدخول نفسه. جهازان لموقعين على وحدة تحكم واحدة بالحساب نفسه هما جلسة واحدة.
- **لا يسجّل الدخول من جديد إلا حين تقول وحدة التحكم إن الجلسة انتهت** (401)، مستدعٍ واحد في كل مرة، و**لا أكثر من مرة في الدقيقة أبدًا**، مهما حدث. جلسة تموت مرتين خلال دقيقة تجعل الجهاز يقرأ بحالة سيئة حتى تنتهي الدقيقة، وهذه هي المفاضلة التي نريدها.
- **تسجيل الدخول المرفوض لا يُعاد.** كلمة مرور خاطئة أو حساب سحابي أو قفل 429 ينتظر خمس دقائق على الأقل، وأكثر إذا قال `Retry-After` الخاص بوحدة التحكم ذلك، ويذكر خطأ الجهاز أيها كان. إيقاف الجهاز وتشغيله لا يشتري محاولة أخرى: العملية تتذكر.
- **يسجّل الخروج** حين يتوقف آخر جهاز يستخدم وحدة تحكم، حتى لا تتراكم الجلسات على وحدة التحكم بسبب إعادات التشغيل.
- **مساعد `--mcp-stdio` لا يسجّل الدخول أبدًا.** فهو يعمل بجانب Gateway الذي يحمل الجلسة أصلًا، وتسجيل دخول ثانٍ من الجهاز نفسه هو بالضبط ما يجلب 429. تبقى أجهزة UniFi الخاصة به متوقفة هناك بينما تعمل في Gateway.

## الوسوم

كل وسم ينشئه برنامج التشغيل، ويكون للقراءة فقط حتى يفعّله شخص، ويُسمّى من عناوين MAC وأرقام المنافذ، لا من أسماء العرض أبدًا، لذلك لا يؤدي تغيير اسم مبدّل في تطبيق UniFi إلى كسر أي شيء. `<mac>` هو عنوان MAC للجهاز بأحرف صغيرة دون فواصل، و`<nn>` رقم المنفذ من خانتين.

| الوسم | النوع | ما هو |
|---|---|---|
| `d.<mac>.state` | نص | `connected`, `disconnected`, `pending`, `upgrading`, `provisioning`, `heartbeat_missed`, `adopting`, ... |
| `d.<mac>.online` | bool, connectivity | متصل بوحدة التحكم |
| `d.<mac>.uptime_s` | int, s | مدة التشغيل |
| `d.<mac>.cpu_pct`, `.mem_pct` | float, % | المعالج والذاكرة |
| `d.<mac>.temp_c` | float, °C | درجة الحرارة، في الأجهزة التي لها مستشعر |
| `d.<mac>.clients` | int | العملاء المتصلون عبره |
| `d.<mac>.fw` | نص | إصدار البرنامج الثابت |
| `d.<mac>.wan<N>.up` | bool, connectivity | الـ WAN رقم N **حيّ** بحسب فحوص الحالة الخاصة بالبوابة نفسها (`last_wan_interfaces` ثم `last_wan_status`). ليس `up` الخاص بكتلة WAN الذي يعني أنه مُهيّأ. وحدة التحكم التي لا تعطي أيًا منهما تقرأ بحالة سيئة، ولا تكون up أبدًا |
| `d.<mac>.wan<N>.latency_ms` | float, ms | زمن استجابته، جيد فقط ما دام الـ WAN حيًّا |
| `d.<mac>.wan<N>.rx_bps`, `.tx_bps` | float, bit/s | What the WAN is carrying now, download and upload, from the gateway's own `rx_bytes-r` and `tx_bytes-r` on the WAN block. Good only while the WAN is alive. The Overview draws a trace for each |
| `d.<mac>.wan<N>.availability_pct` | float, % | التوفر بحسب مراقبات البوابة نفسها خلال نافذتها (يوم)، حين تبلغ عنه |
| `d.<mac>.wan.active` | نص | أي WAN يحمل الحركة: الـ WAN الخاص بالوصلة الصاعدة إن كان حيًّا، وإلا فأول WAN حيّ، و`none` إن لم يوجد |
| `d.<mac>.wan.failover` | bool, problem | الحركة تمر عبر غير الـ WAN الأول: المصنع يعمل على الاحتياطي |
| `p.<mac>.<nn>.up` | bool, connectivity | وصلة المنفذ |
| `p.<mac>.<nn>.enabled` | bool | The port is turned on. Writable: `false` turns the port off (see Commands) |
| `p.<mac>.<nn>.speed_mbps` | int, Mbit/s | سرعة الوصلة؛ 0، سليم، على منفذ بلا وصلة |
| `p.<mac>.<nn>.rx_bps`, `.tx_bps` | float, bit/s | الحركة |
| `p.<mac>.<nn>.errors` | int | أخطاء الاستقبال زائد الإرسال |
| `p.<mac>.<nn>.poe_w` | float, W, power | استهلاك PoE، على المنافذ القادرة على تزويد PoE |
| `p.<mac>.<nn>.poe_mode` | نص | `auto`, `off`, `pasv24`, `passthrough` |
| `site.<subsystem>.status` | نص | حالة الموقع: `wan`, `www`, `lan`, `wlan`, `vpn` |
| `site.www.latency_ms` | float, ms | زمن استجابة الإنترنت، حين يُبلَّغ عنه |
| `site.network_version` | نص | إصدار Network الذي تشغّله وحدة التحكم |
| `site.events_live` | bool, connectivity | websocket الأحداث في وحدة التحكم متصل. القيمة 0 تعني أن HotLoop يستطلع فقط، وهذا يكلّف السرعة ولا شيء غيرها |
| `site.last_event` | نص | أحدث حدث أبلغت عنه وحدة التحكم للموقع، بكلماتها هي |
| `d.<mac>.last_event` | نص | أحدث حدث عن ذلك الجهاز. فارغ إلى أن يقع له حدث |

تنتقل فئات الأجهزة إلى الكيانات، فتظهر وصلة المنفذ كمستشعر ثنائي للاتصال واستهلاك PoE كمستشعر قدرة دون أن يضبط أحد شيئًا.

**تضيف الوسوم نفسها بنفسها، ولا تختفي من تلقاء نفسها أبدًا.** مبدّل يُعتمد الأسبوع القادم يظهر كوسوم في الاستطلاع التالي، في الجلسة نفسها، دون إعادة تشغيل أي شيء. المبدّل الذي يُفصل تقرأ حالته `online` بالقيمة 0 وتصبح جودة منافذه سيئة، فيقول إنذار عليه ذلك بدل أن يختفي معه. حذف وسومه قرار يعود لشخص. الوسم الذي أوقفه أحدهم يبقى متوقفًا: ليس لبرنامج التشغيل صوت.

الأجهزة المعتمدة فقط تحصل على وسوم. مبدّل وصله أحدهم ولم يعتمده أحد ليس جزءًا من شبكة المصنع بعد. النقطة التي لا تبلغ عنها وحدة التحكم تقرأ بحالة سيئة، ولا تقرأ صفرًا مختلقًا أبدًا: مبدّل لا يبلغ عن استهلاك PoE تقرأ وسوم `poe_w` الخاصة به بحالة سيئة.

يستطيع Edge Relay أيضًا استطلاع وحدة تحكم. هو يقرأ الوسوم التي يعلنها ملف جهازه ولا يضيف أي وسم، لأنه لا يملك مكانًا يحفظها فيه.

## الأوامر

Eight kinds of point are commands. Each is created read-only like every other tag, and does nothing until someone marks it writable. The account HotLoop logs in with has to be a local Administrator for these; as View Only the console answers HTTP 403 and HotLoop says so, and nothing changes.

| الوسم | الكتابة | ما تفعله وحدة التحكم |
|---|---|---|
| `d.<mac>.locate` | `true` أو `false` | تجعل مصباح LED في الجهاز يومض حتى يُطفأ. تقرأ ما تقوله وحدة التحكم. |
| `d.<mac>.restart` | `true` | تعيد تشغيل الجهاز في المرة التالية التي يبلّغ فيها. `false` لا تفعل شيئًا. تقرأ 0. |
| `p.<mac>.<nn>.power_cycle` | `true` | تقطع PoE عن المنفذ ثم تعيده. `false` لا تفعل شيئًا. تقرأ 0. |
| `p.<mac>.<nn>.poe_mode` | `auto` أو `off` أو `pasv24` أو `passthrough` | يضبط وضع PoE للمنفذ. تُقرأ إعدادات المنفذ الأخرى في المبدّل أولًا وتُرسل مرة أخرى مع التغيير، فلا يضيع أي منها. ويُرفض `off` على منفذ يحمل الشبكة، كما تُرفض دورة التغذية. |
| `p.<mac>.<nn>.enabled` | `false` or `true` | Turns the port off, or back on. A port that carries the network (an uplink, or one another piece of equipment hangs off) is never turned off, as for a power cycle. Turning it back on removes what the console added, so a port that had no settings goes back to having none, and a name or any other setting somebody gave the port stays. |
| `n.<network>.unknown_port_enabled` | `false` or `true` | `false` turns off the switch port of the newest unknown wired device on an OT network, so a stranger plugged into the SCADA switch is off it, not just named. It is refused when the stranger is not alone on the port, when it is on a port that carries the network, and when the device is not wired. `true` turns back on every port turned off this way. Reads 1 while none is off. |
| `w.<id>.enabled` | `true` أو `false` | تشغّل شبكة لاسلكية أو توقفها. يُرسل ذلك الحقل وحده، فتبقى عبارة المرور وكل الإعدادات الأخرى. `<id>` هو معرّف وحدة التحكم للشبكة، ولا يتغير بإعادة التسمية. |
| `c.<mac>.blocked` | `true` أو `false` | تحجب عميلًا مراقبًا من الشبكة، أو تسمح له بالعودة. النقطة موجودة لعميل رأته وحدة التحكم. |

ليس فيها تحديد موقع ولا وضع PoE ولا تعطيل منافذ، وإجراءات العملاء فيها هي ترخيص الضيوف فقط (دون حظر)، وتحديث Wifi Broadcast يستبدل الشبكة كلها. وتحتاج أيضًا إلى مفتاح API، وهو بيانات اعتماد ثانية. لذلك يرسل HotLoop كل هذا عبر أوامر وحدة التحكم نفسها، بجلسة واحدة وتسجيل دخول واحد لكل شيء، كما تفعل واجهة الويب.

**How a port is turned off.** The console's own "Disabled" port state is a port override with `port_security_enabled` on and nothing on its list of allowed MAC addresses (`port_security_mac_address` empty): no device may pass. The console then writes `forward: "disabled"` and `tagged_vlan_mgmt: "block_all"` itself, and the port table reads `enabled` false. A port override of `forward: "disabled"` on its own is stored back as `all`, and the console has no built-in Disabled port profile (`rest/portconf` is empty) to point a port at, which is why 10.6 looked as if it could not do it. Taking the override back off turns the port on.

قد تضر دورة الطاقة بالمصنع (أتمتة تعيد تشغيل PLC كل دقيقتين تحرق مزوّد الطاقة فيه)، لذلك تسري قاعدتان أيًا كان الطالب: تُجرى دورة الطاقة على المنفذ مرة واحدة كحد أقصى كل 15 دقيقة (يُحفظ وقت آخر دورة في قاعدة البيانات، فلا تنساه إعادة التشغيل، وتُرفض الدورة التي لا يمكن التحقق من وقتها)، ولا تُجرى دورة على منفذ يحمل الشبكة أبدًا. هذه وصلة صاعدة، وأي منفذ يتدلى منه معدّ آخر بحسب طوبولوجيا وحدة التحكم نفسها؛ والمنفذ الذي يغذّي احتياطي 5G واحد منها. يذكر الرفض أي قاعدة كانت. الأمر الذي ترفضه وحدة التحكم نفسها لا يستهلك مهلة الانتظار.

## العملاء وشبكات OT وأين يتصل PLC

مهمتان، كلتاهما للقراءة فقط.

**أين هو متصل.** يصمت PLC ويكون السؤال الأول هل المشكلة في PLC أم في منفذ المبدّل. اربط جهاز HotLoop بعميله على الشبكة مرة واحدة، فيقول درجه «على USW Lite 8 PoE المنفذ 5، الوصلة down» قبل أن يفتح أحد تطبيق UniFi. يمنح الربط أيضًا وسوم عميل على جهاز وحدة التحكم، فتدخل حالة المنفذ في الاتجاهات والإنذارات بجانب قيم Modbus التي توقفت.

**ما الموجود على شبكة SCADA.** علّم شبكة على أنها OT، واقبل ما ينتمي إليها، وأي شيء آخر يظهر عليها يرفع إنذارًا يسمّيه. يوصل أحدهم حاسوبًا محمولًا بمبدّل SCADA عند الثانية فجرًا، وتعرف في الثانية فجرًا.

### لا شيء يُعرَّف بعنوان IP

قائمة عملاء وحدة التحكم متأخرة. لذلك:

- **العميل هو عنوان MAC الخاص به.** يقترح الربط عميلًا بحسب IP، لأن هذا ما تعرفه عن PLC لديك، لكن شخصًا يؤكده مرة واحدة ومن ثم يصبح MAC هو المفتاح. وسم IP يقول إن هذا رأي وحدة التحكم.
- **متصل لا تعني «موجود في القائمة».** يكون العميل متصلًا حين رأته وحدة التحكم خلال `clientTimeoutSec` (90 ثانية) **و**، إن كان سلكيًا، كان لمنفذ مبدّله وصلة. المنفذ هو النصف السريع: اسحب الكابل فيقرأ المنفذ down في القراءة التالية بينما القائمة ما زالت تلحق.

### ربط جهاز

افتح درج الجهاز. إذا كانت وحدة تحكم UniFi يقرأها HotLoop تسرد عميلًا على عنوان IP الخاص بالجهاز، يقترحه قسم Network؛ ويضغط مسؤول على **Link**. لا يوجد IP يُبنى عليه (جهاز يُخاطَب بالاسم): اربطه بعنوان MAC. أو عبر API، `PUT /api/devices/{id}/network`، انظر [HTTP API](/ar/iot/api/#put-apidevicesidnetwork).

يحصل عميل الجهاز المربوط على وسوم وإنذار، **«PLC-07 off the network»**، بالأولوية 1، مع تأخير تفعيل 120 ثانية حتى لا يستدعي PLC يعيد التشغيل أحدًا.

### شبكات OT وقائمة المعروفين

علّم شبكة على أنها OT (`PUT /api/unifi/{id}/networks/{network}` مع `{"ot": true}`)، ثم اقبل ما عليها: كل شيء كما هو الآن في استدعاء واحد (`POST .../accept-all`)، أو جهازًا جهازًا. يؤدي التعليم إلى إنشاء الإنذار **«Unknown device on SCADA»**، بالأولوية 1، على `n.<network>.unknown`. يُذكر أحدث غريب في `n.<network>.unknown_last`، مع عنوان MAC الخاص به، وما يسمّي به نفسه، وعنوان IP، ومنفذ المبدّل أو SSID الذي دخل منه.

A known device can be **watched** (`"watch": true`): it gets the same tags and the same off-the-network alarm as a linked one. A watched device that is on a cable belongs on the switch port it was plugged into when it was accepted, and a second alarm, **"PLC-07 on a different port"**, raises when it turns up anywhere else: another port, another switch, or the air. Somebody moved the cable, or somebody is on the rack. Moved on purpose? Accept it again as it is, with `{"watch": true, "rehome": true}`, and that port is its home. A device accepted in its first seconds on the network, before the console has placed it on a port, takes its home from the port the console first puts it on. A PLC is watched. A maintenance laptop that's allowed on but comes and goes is known and not watched, or it pages somebody every time it leaves.

الإنذارات تعريفات إنذار عادية. أجّلها وأقرّ بها وأرسلها إلى Discord وعدّل تأخيرها. أزل المراقبة أو الربط أو علامة OT فيزيل HotLoop الإنذار الذي أنشأه لها، فلا يُبقي وسم لا يقرؤه أحد إنذارًا مفتوحًا. الإنذار الذي كتبه مسؤول يدويًا لا يُمسّ أبدًا.

السجل ملك HotLoop، في قاعدة بياناته الخاصة (`unifi_networks` و`unifi_known` و`unifi_links`، وكلها في النسخ الاحتياطية)، وليس لوحدة التحكم أبدًا. يصل التغيير إلى برنامج التشغيل العامل في قراءته التالية، على الجلسة التي يملكها أصلًا: فلا يعيد تشغيل الجهاز، لأن إعادة التشغيل تسجّل الخروج وميزانية تسجيل دخول واحد في الدقيقة كانت ستُبقيه خارجًا لدقيقة.

### الوسوم

| الوسم | النوع | ما هو |
|---|---|---|
| `n.<network>.clients` | int | العملاء على الشبكة الآن، المتصلون بحسب الاختبار أعلاه. تحصل كل شبكة LAN على وسم |
| `n.<network>.unknown` | int | على شبكة OT: العملاء المتصلون غير الموجودين في قائمة المعروفين لديها |
| `n.<network>.unknown_last` | نص | أحدث واحد منهم، بالكلمات. فارغ حين لا يوجد أي منهم |
| `n.<network>.unknown_port_enabled` | bool | On an OT network: 1 while no port has been turned off for an unknown device through it. Writable (see Commands) |
| `c.<mac>.online` | bool, connectivity | عميل مراقَب أو مربوط على الشبكة |
| `c.<mac>.ip` | نص | عنوان IP الخاص به، كما رأته وحدة التحكم آخر مرة |
| `c.<mac>.sw_mac`, `.sw_port` | نص, int | المبدّل والمنفذ اللذان يتصل بهما عميل سلكي. يبقيان بعد سحب الكابل: أين *كان* هو المقصود |
| `c.<mac>.port_up` | bool, connectivity | وصلة ذلك المنفذ. سيئة حين يسقط المبدّل نفسه من وحدة التحكم، لأن لا أحد يعرف حينها |
| `c.<mac>.last_seen_s` | int, s | الثواني منذ آخر مرة رأته فيها وحدة التحكم |
| `c.<mac>.home` | text | The switch and port it belongs on: where it was when it was accepted as watched (or accepted again with `"rehome": true`) |
| `c.<mac>.moved` | bool, problem | It is on the network from any port but its home, or from the air when it belongs on a cable. Off the network is not moved: that is the offline alarm's |

`<network>` هو معرّف الشبكة في وحدة التحكم، لذلك لا يكسر تغيير اسم SCADA في التطبيق أي شيء. الشبكة المعلَّمة OT التي حذفتها وحدة التحكم بعد ذلك تقرأ بحالة سيئة مع هذا السبب، ولا تقرأ صفرًا صامتًا أبدًا. العميل الذي لم تره وحدة التحكم قط يقرأ `online` بالقيمة 0 والباقي بحالة سيئة، ويقول ذلك.

العملاء المراقَبون والمربوطون فقط يحصلون على وسوم `c.*`. شبكة ضيوف يتنقل فيها 300 هاتف لا تنشئ 300 مجموعة وسوم.

### القراءة دون سؤال وحدة التحكم

`GET /api/unifi/{id}/networks` و`/clients` و`/known` والدرج وأداة MCP المسماة `find_network_client` كلها تقرأ آخر قراءة لبرنامج التشغيل. لا واحد منها يرسل طلبًا خاصًا به، لذلك فإن شاشة تُترك مفتوحة، أو وكيلًا يسأل في حلقة، لا يكلّف وحدة التحكم شيئًا ولا يمكن أن يكون سبب 429. وجه آخر: مساعد `--mcp-stdio`، الذي لا يسجّل الدخول أبدًا، يقول إنه لا توجد قراءة لوحدة التحكم في عمليته.

## الشاشات

لتبويب UniFi ست عروض ومحدّد لوحدة التحكم. كل ما فيه هو آخر قراءة لبرنامج التشغيل لوحدة التحكم، لذلك فإن تركه مفتوحًا لا يكلّف وحدة التحكم شيئًا ولا يمكن أن يكون سبب 429. يسأل HotLoop من جديد كل بضع ثوانٍ، ولا يعيد الرسم إلا إذا تغيّر شيء، فتبقى الخريطة التي مررها أحدهم إلى الزاوية حيث تركها.

- **Overview.** One card per console. At the top of a gateway's is the WAN   strip: a segment per WAN, green when the gateway's own health check says   it's alive, red when it isn't, the one carrying traffic outlined. When the   site is running on a backup the whole strip goes amber and says which one   and since when. That "since" is when HotLoop first read it that way, not when   the gateway switched, and a HotLoop that started while the site was already   on the 5G says so from its own start. We won't print a time we don't have.   Below it: devices online, clients wired and wireless, clients per network,   the devices the console has lost, and the latest events. A WAN the console   says nothing about is gray and says "no liveness reported", never green.   Every WAN that reports a latency has a trace beside the number, the same   line the entity tiles draw, from HotLoop's own buffer of that tag. Every live WAN   also has a download and an upload, each with its own trace, from the gateway's   own counters, in Mbit/s or Gbit/s. An admin   gets **Create the usual alarms** at the bottom of the card, see   [the starter alarms](#الإنذارات-الابتدائية).
- **الخريطة.** من اليسار إلى اليمين انطلاقًا من البوابة. تُرسم بالطريقة نفسها في كل مرة (شجرة مرتبة، بلا فيزياء، المدخلات نفسها تعطي البكسلات نفسها)، فلا تهتز على لوحة جدارية. الكابلات هي `downlink_table` الخاصة بوحدة التحكم نفسها: مبدّل موصول بآخر فقط لأن وحدة التحكم تقول ذلك. الجهاز الذي لا يسرد شيء أنه موصول بأي شيء يقف وحده ويقول «no uplink listed». لن نعلّقه بالبوابة بالتخمين ثم نخطئ في وجهة شبكة PLC. العملاء السلكيون يجلسون على المبدّل والمنفذ اللذين تعلّمتهم وحدة التحكم عليهما، واللاسلكيون على نقطة الوصول وSSID الخاصين بهم، ويُعدّون في شارة على البطاقة. انقر جهازًا فيُعتَّم كل ما ليس في اتجاه التدفق منه، وتسرد اللوحة الجانبية ما هو كذلك، وعملاءه، وخطوط شجرة Plant التي يغذّيها: أجهزة HotLoop المربوطة بعميل تحته، لكل منها مسار المعدات الذي تقع فيه. تُكبَّر الخريطة وتُحرَّك: بالقرص بإصبعين، أو السحب بإصبع، أو ctrl مع التمرير أو قرص لوحة اللمس حول المؤشر، أو أزرار الزائد والناقص وFit، من الخريطة كاملة حتى ثمانية أضعاف. هي SVG خالص، فتبقى حادة عند أي مقياس، ويبقى المكان الذي وضعتها فيه أثناء تحديث الشاشة. السحب الذي ينتهي على جهاز لا يحدّده. يضع **Plant overlay** أجهزة HotLoop المربوطة بعميل في صندوق منقّط لكل خط من شجرة Plant، إلى يمين الشبكة ومعنون بمسار الخط، لكل جهاز كابل إلى منفذ المبدّل المتصل به، وما تقوله الشبكة عنه (up أو down أو لم يُرَ) وما يقوله HotLoop عنه. الجهاز المربوط الذي ليس على أي خط يكون في صندوق اسمه «Not on the Plant tree». يبقى مفعّلًا بعد أن تشغّله. وحدتا تحكم صورة واحدة: صندوق من وحدة تحكم أخرى يقرؤها HotLoop وتسرده هذه الوحدة كعميل سلكي يُرسم هنا مع شجرته الفرعية، منقّطًا ومعلَّمًا «separate console». تُصدَّر الخريطة بصيغة SVG لملف الموقع.
- **الأجهزة.** جدول، والنقر على أحدها يفتح واجهته: المنافذ مرسومة كاللوحة الأمامية، صف واحد لمبدّل صغير، وصفان لـ 24 و48 منفذًا مع الفردية فوق الزوجية. أخضر لوصلة، ورمادي لعدمها، و**أحمر لمنفذ كان up ثم سقط** (يتذكر HotLoop أنه كان up منذ بدأ المراقبة)، ومنقّط لمنفذ معطّل، وبرق PoE (الواط في تلميح المنفذ وتفاصيله)، وسهم على الوصلة الصاعدة. انقر منفذًا لترى من عليه وما الموصول به ووضع PoE والواط والحركة، مع أثر لما استقبله وأرسله. الجهاز الذي فقدته وحدة التحكم لا يعرض أرقامًا ولا وصلات منافذ، لأن آخر ما قاله لم يعد حاليًا.
- **العملاء.** قابل للبحث بالاسم أو MAC أو IP، مع مكانه، ومتى رأته وحدة التحكم آخر مرة، ومعروف أو غير معروف على شبكة OT، وجهاز HotLoop المربوط به. يقبل المسؤولون عميلًا غير معروف من الصف.
- **الشبكات.** مفتاح OT لكل شبكة، و«اقبل الكل كما هو». هذا يغيّر سجل HotLoop، لا وحدة التحكم.
- **WiFi.** أسماء SSID، وهل كل منها يبثّ، وعلى أي شبكة هو، وكم عميلًا عليه. إذا لم تُظهر وحدة التحكم للحساب شبكاتها اللاسلكية، تقول الشاشة ذلك بدل أن تدّعي أنه لا يوجد شيء.

المسارات خلف ذلك هي `GET /api/unifi/consoles` و`.../overview` و`.../topology` و`.../devices` و`.../wifi` و`.../events`، وهي موثقة في [HTTP API](/ar/iot/api/).

### الإنذارات الابتدائية

الإنذارات التي يريدها المصنع على شبكته قبل أن يضطر أحد إلى التفكير فيها، مصنوعة مما تملكه وحدة التحكم الآن. **Create the usual alarms** في النظرة العامة (أو `POST /api/unifi/{id}/starter-alarms`، انظر [HTTP API](/ar/iot/api/)) ينشئ:

| الإنذار | على | الأولوية | تأخير التفعيل |
|---|---|---|---|
| جهاز غير متصل | `d.<mac>.online`، لكل مبدّل ونقطة وصول وبوابة معتمدة | 2 | 60 ثانية، حتى لا تستدعي إعادة تشغيل البرنامج الثابت أحدًا |
| وصلة صاعدة down | `p.<mac>.<nn>.up` على المنفذ الذي يتصل به كل جهاز بمستواه الأعلى | 1 | 10 ثوانٍ |
| بوابة على WAN احتياطي | `d.<mac>.wan.failover`، لبوابة بها WAN اثنان أو أكثر | 2 | 30 ثانية |
| منفذ PoE فوق الحد | `p.<mac>.<nn>.poe_w`، فقط حين تعطي حدًا بالواط | 3 | 30 ثانية |

هي تعريفات إنذار عادية: أجّلها وأقرّ بها وأرسلها إلى Discord وعدّل التأخير أو الحد واحذف واحدًا منها. الضغط ثانية بعد اعتماد المزيد من المعدات يضيف المعدات الجديدة فقط، والوسم الذي عليه إنذار أصلًا، سواء صُنع يدويًا أو بضغطة سابقة، يُترك كما هو. يأخذ إنذار PoE حدًا تعطيه أنت بدلًا من حد يختاره HotLoop، لأن أي وحدة تحكم نقرؤها لا تذكر ميزانية المنفذ، ورقم نخمّنه سيكون رقمًا يثق به أحدهم. «Unknown device on an OT network» و«a watched client off the network» ليسا في الزر: يُنشآن حين تُعلَّم شبكة على أنها OT وحين يُراقَب جهاز أو يُربط، مع السجل الذي يمنحهما معنى.

## الأحداث

websocket الأحداث في وحدة التحكم (`/proxy/network/wss/s/<site>/events` على UniFi OS، و`/wss/s/<site>/events` على التطبيق المستضاف ذاتيًا)، على الجلسة نفسها مع كل شيء آخر. لا يسجّل الدخول من تلقاء نفسه: المصافحة المرفوضة بالرمز 401 تمر عبر ميزانية تسجيل الدخول نفسها كقراءة، وتسجيل الدخول المرفوض يُنتظر ولا يُعاد.

**يبقى الاستطلاع هو الحقيقة.** الحدث لا يكتب وسمًا أبدًا. وما يفعله:

1. يصل إلى **دفتر السجل** لحظة وصوله، بجملة المتحكم نفسها («Switch[...] was disconnected») ومفتاحه. المبدّل الذي يسقط يظهر على الخط الزمني حين يحدث، لا حين يلاحظه الاستطلاع التالي. يُصنَّف تحت المبدّل أو نقطة الوصول أو البوابة التي يخصها، لا تحت جهاز وحدة التحكم نفسها، لأن وحدة التحكم هي الجهاز الذي يعمل عليه المتحكم، وليست الشيء الذي سقط. الحدث الذي يسمّي عميلًا فقط (تقول وحدة التحكم من انضم، لا أين) يُصنَّف تحت المبدّل أو نقطة الوصول التي تضع آخر قراءة ذلك العميل عليها، وإذا كان العميل جديدًا ينتظر القراءة التي طلبها الحدث للتو، حتى ثلاثين ثانية، ثم يذهب تحت وحدة التحكم إذا لم تكن تلك القراءة قد عرفته. يجد مرشح **Where** في دفتر السجل حدثًا انطلاقًا من المصنع: جهاز HotLoop مربوط بعميله، والمبدّل الذي تقول وحدة التحكم إن ذلك العميل عليه، وكل مبدّل بين ذلك والبوابة بحسب جدول downlink الخاص بوحدة التحكم نفسها. المبدّل الساقط يظهر على الخط الزمني لكل خط يغذّيه ولا يظهر على أي خط لا يغذّيه. أما سؤال وحدة التحكم نفسها فيعمل كما كان دائمًا: سجل النظام بـ `subject` يساوي معرّف وحدة التحكم، ودفتر السجل مع وحدة التحكم ضمن الأجهزة في النطاق، يعيدان كل أحداث تلك الوحدة، بما فيها أحداث كل مبدّل.
2. يدخل في السجل الذي تعرضه النظرة العامة، وفي `site.last_event` و`d.<mac>.last_event`، فيمكن لأتمتة أن تنطلق عند أحدها.
3. يطلب القراءة التالية الآن. الحد الأدنى للقراءة عشر ثوانٍ؛ ويقصّره الحدث إلى خمس، فتلحق الوسوم والكيانات في الاستطلاع التالي بدل أن تتأخر حتى عشر ثوانٍ. شبكة WiFi مزدحمة ترسل حدثًا لكل هاتف يمر، ولا تُقرأ وحدة التحكم لكل واحد منها.

يعلّم المتحكم الأحداث التي تعني أن شيئًا ساء (`is_negative`: مبدّل يفقد الاتصال حدث منها، وعميل ينقطع ليس منها)، وهذه تحذيرات في دفتر السجل. وكل ما عداها معلومات، بما فيها مفاتيح لم يرها HotLoop قط.

**الـ websocket الميت يكلّف السرعة، لا الصحة أبدًا.** يعيد الاتصال بتراجع من ثانيتين حتى دقيقة. يرسل ping، والتدفق الذي لا يرد بشيء لمدة 90 ثانية ميت مهما قالت الشبكة، فيُغلق ويُفتح من جديد. وطالما هو متوقف، يقرأ `site.events_live` القيمة 0، وتقول النظرة العامة «polling only» مع السبب، ويستمر الاستطلاع تمامًا كما كان.
## مآخذ PDU من SmartPower

تُعتمد PDU من SmartPower في Network Application كأي جهاز، ويُنشئ `outlet_table` الخاص بها وسوم مآخذها، في الجهاز نفسه. المأخذ هو `o.<mac>.<nn>.…`:

| الوسم | الكتابة | ما هو |
|---|---|---|
| `o.<mac>.<nn>.on` | `true` أو `false` | مرحّل المأخذ. الكتابة فيه تبدّل المأخذ: تُقرأ أولًا مصفوفة `outlet_overrides` الكاملة للـ PDU وتُرسل مرة أخرى مع التغيير الواحد (فإن PUT في وحدة التحكم يستبدل المصفوفة، وإلا ضاع اسم المأخذ). |
| `o.<mac>.<nn>.cycle` | `true` | يُطفئ المأخذ، وينتظر خمس ثوانٍ، ثم يُشغّله من جديد. يُعاد تشغيل المأخذ دائمًا، حتى لو أُلغي الطلب في منتصفه. مرة واحدة كحد أقصى كل 15 دقيقة، وهي فترة التبريد نفسها لدورة تغذية المنفذ، وتُحفظ بالطريقة نفسها. يُقرأ 0. |
| `o.<mac>.<nn>.power_w` و`.current_a` و`.voltage_v` و`.pf` | | ما يقيسه المأخذ. |
| `d.<mac>.pdu_power_w` | | إجمالي استهلاك الـ PDU، ويغذّي أعمال الطاقة. |

قد يكون المأخذ آلة، فلا شيء هنا يبدّل مأخذًا ما لم يسلّح شخص ذلك الوسم، وتمرّ كل كتابة عبر البوابة. أما دورة المأخذ الخاصة به (الاسترداد التلقائي للـ PDU، `cycle_enabled`) فلا تُمسّ. وتعمل اختبارات الـ PDU على وحدة تحكم تحتفظ بالحالة وتقبل PUT، ولا تعرف وحدة التحكم جدول مآخذ الـ PDU إلا من inform الجهاز نفسه، لذلك تعطيها الاختبارات إياه بهذه الطريقة.

## UniFi Protect

جهاز منفصل، بالبروتوكول `unifi-protect`، لأن Protect له API خاص ومفتاح خاص. انظر [برامج التشغيل الأصلية](/ar/iot/protocols/#unifi-protect) لمعرفة الوسوم وتدفق الأحداث والكتابات. وIntegration API هو الذي توثّقه وحدة التحكم (`/proxy/protect/integration/v1`، والمفتاح في الترويسة `X-API-KEY`)، ويُنشأ المفتاح في صفحة Integrations بوحدة التحكم؛ ويمكن إلغاؤه وحده، ولا يمسّ ذلك تسجيل دخول Network. وتُثبَّت الشهادة كما في جهاز Network. وتحتاج حركة الكاميرا إلى websocket الأحداث: وما دام متوقفًا تُقرأ حركة الكاميرا رديئة ويُقرأ `site.events_live` صفرًا. وحالة المستشعرات نفسها في سجل REST وتبقى جيدة.

## UniFi Access

A separate device, protocol `unifi-access`, with its API token and port 12445. See [Native drivers](/ar/iot/protocols/#unifi-access). Unlocking is a write like any other: a person arms `door.<id>.unlock`, and Safe writes and the audit apply, from the screen, an automation or MCP alike.

## ما الذي جرى التحقق منه

شُغّل برنامج تشغيل UniFi والشاشات على تطبيقات UniFi Network Application ووحدات تحكم UniFi OS حقيقية، للقراءة فقط بحساب View Only، وعلى عتاد حقيقي في 2026-11-17: تسجيل الدخول وجلسته الواحدة، ووسوم الجهاز والمنفذ وPoE وWAN والعميل، وتدفق الأحداث المباشر، والشاشات المبنية عليها.

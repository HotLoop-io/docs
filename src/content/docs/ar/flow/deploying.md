---
title: "نشر Flow"
description: "Flow على Kubernetes مع Helm، أو على جهاز فيه Podman وQuadlet، أو بأمر podman run بسيط، مع النسخ الاحتياطية والسر الوحيد الذي يجب ألا تفقده."
---

ثلاث طرق للدخول، كلها من الصورة نفسها، `ghcr.io/hotloop-io/hotloop-flow`، المبنية لمعماريتَي amd64 وarm64:

| لديك | استخدم |
|---|---|
| عنقود Kubernetes، بما فيه k3s على لوحة ARM | [Helm](#kubernetes) |
| جهاز Linux واحد يشغّل systemd | [Podman مع Quadlet](#podman-مع-quadlet) |
| عشر دقائق وفضول | [`podman run`](#podman-run) |

لا يوجد ملف Docker Compose، ولن يوجد. يسلّم Quadlet الحاوية إلى systemd. فـ systemd يعرف أصلًا كيف يعيد تشغيل الأشياء ويرتبها بعد الشبكة ويحتفظ بسجلاتها. ومشرف ثانٍ فوق ذلك ليس إلا شيئًا آخر قد يتوقف في اللحظة التي تحتاجه فيها.

## ما يحتاج إليه كل تثبيت

أيًّا كانت الطريقة التي تختارها، لا يبدأ Flow بدون ثلاثة أشياء:

- **حساب مسؤول.** اسم مستخدم و**تجزئة bcrypt** لكلمة مروره، وليس كلمة المرور نفسها أبدًا، والأمر `hotloop-flow hash-password -password '...'` ينشئ واحدة. يمكن للصورة تشغيله نيابة عنك. أي شيء ليس تجزئة bcrypt هو خطأ في بدء التشغيل، فلا تنتهي كلمة مرور نصية صريحة في ملف إعداد عن طريق الخطأ.
- **سر بيانات الاعتماد.** يشفّر كل كلمة مرور وسيط وكل تسجيل دخول قاعدة بيانات تحملها تدفقاتك. **إذا فقدته ضاعت تلك البيانات**، ويبدو الأمر كبدء تشغيل نظيف تمامًا إلى أن يتوقف MQTT عن المصادقة. أنشئه مرة واحدة، واحفظه في مكان يبقى بعد الجهاز، ولا تدع أي شيء يعيد إنشاءه أبدًا.
- **مكان يعيش فيه `/data`.** تذهب إليه التدفقات وبيانات الاعتماد وثلاثة أجيال من النسخ الاحتياطية. تعمل الحاوية بلا وحدة تخزين تمامًا إلى أن تعاد تشغيلها.

يُحفظ السياق (التدفق والعام والعقدة) في ملف SQLite اسمه `state.db` على وحدة التخزين نفسها. ينجو من إعادة التشغيل أيًّا كانت طريقة النشر. وكذلك الطوابير خلف الأسلاك الدائمة. الحاوية بلا وحدة تخزين تحتفظ بالسياق إلى أن تُستبدل الحاوية فقط. ما يُكتب وعدد مرات كتابته وما يكلفه لبطاقة الفلاش موجود في [الحالة الدائمة، مقيسة](/ar/flow/durable-state/).

---

## Kubernetes

```bash
helm repo add hotloop-flow https://hotloop.io/hotloop-flow/
helm install line3-flows hotloop-flow/hotloop-flow
```

هذا هو التثبيت كاملًا، على أي عنقود. يولّد المخطط كلمة مرور المسؤول وسر بيانات الاعتماد عند أول تثبيت، ويخزّن الاثنين في Secret يحمل اسم الإصدار. اقرأ كلمة المرور بالأمر:

```bash
kubectl get secret line3-flows-auth -o jsonpath='{.data.admin-password}' | base64 -d
```

**عند الترقية يقرأ الاثنين من ذلك الـ Secret بدل إنشاء جديدين.** وهذا يُبقي كل بيانات الاعتماد على PVC مقروءة بعد الترقية.

لاختيار بيانات خاصة بك بدلًا من ذلك:

```bash
helm install line3-flows hotloop-flow/hotloop-flow \
  --set auth.passwordHash="$(podman run --rm ghcr.io/hotloop-io/hotloop-flow:2.23.2 hash-password -password 'something-long')" \
  --set hotloopFlow.credentialSecret="$(openssl rand -hex 32)"
```

يقبل `auth.password` كلمة مرور نصية ويجزّئها عند التثبيت، إن فضّلت ذلك. ويتغلب `auth.passwordHash` حين يُضبط الاثنان.

### مثيل واحد، pod واحد

تعدد النسخ يعني تعدد **الإصدارات** لا تعدد النسخ المتماثلة، ويثبّت المخطط `replicaCount: 1`، مما يُبقي مصدرًا واحدًا للحقيقة لتلك النسخة. يحتفظ Flow بحالة التدفقات واتصالات مفتوحة بالوسطاء وأجهزة PLC. سيشترك pod ان خلف Service واحدة معًا ويكتبان معًا، وسيتلقى المؤرشف كل شيء مرتين. تحتاج إلى المزيد؟ ثبّت إصدارًا ثانيًا بتدفقاته الخاصة.

### الموارد

إعدادات مسبقة، لا أرقام خام. `resources.preset` هو `small` (الافتراضي) أو `medium` أو `large` أو `custom`:

| الإعداد المسبق | الطلبات | الحدود |
|---|---|---|
| `small` | 10m CPU, 64Mi | 500m CPU, 256Mi |
| `medium` | 50m CPU, 128Mi | 1 CPU, 512Mi |
| `large` | 200m CPU, 512Mi | 2 CPU, 2Gi |

عند الخمول تشغل العملية نحو 16.6 MiB مقيمة (الطريقة والأمر في [docs/bench/](/ar/flow/benchmarks/#الذاكرة)). لذلك تُجدوَل `small` على عقدة حافة يتوافر فيها 64Mi.

يقرأ Flow حد ذاكرة الحاوية عند البدء ويطلب من بيئة تشغيل Go إبقاء الكومة أقل من 85% منه. ثم يعمل المُجمِّع بجهد أكبر كلما اقتربت الكومة من الحد، بدل أن تتضاعف الكومة ثم يُقتل. يذكر السجل ذلك عند الإقلاع (`memory limit for the collector`). وإذا ضبطت `GOMEMLIMIT` بنفسك فالغلبة لقيمتك. يجب أن يترك الحد مكانًا لما هو حي. يشغل ملف تدفقات بنحو 13,000 عقدة قرابة 800 MiB، فاضبط مصنعًا بهذا الحجم على 3Gi أو أكثر باستخدام `custom`.

### أوضاع الشبكة

هذا هو سبب استحقاق Flow مكانًا في أرضية المصنع أصلًا. محرك تدفقات لا يرى إلا ما يوجّهه العنقود إليه لا يستطيع جرد مقطع OT.

| `network.mode` | ما يحصل عليه | المثيلات لكل عقدة |
|---|---|---|
| `cluster` | ClusterIP. كل ما يوجّهه العنقود. الافتراضي، وهو الإجابة الصحيحة ما لم تحتج إلى L2. | غير محدودة |
| `host` | واجهات العقدة وجدول ARP ونطاق البث فيها. | واحد، والمنفذ للعقدة |
| `macvlan` | **عنوان MAC وIP خاصان به** على VLAN الهدف، مباشرة على المقطع الذي فيه PLC. يحتاج إلى Multus. | غير محدودة |

`macvlan` هو الخيار لعدة نسخ على عقدة واحدة **وعلى** مقطع OT. لا تعارض في المنافذ، لأن لكل نسخة عنوانها الخاص. اضبط `network.macvlan.master` على واجهة العقدة في تلك الـ VLAN واملأ `network.macvlan.ipam`.

### ما يُسمح للـ pod بفعله

distroless بلا root بمعرّف uid 65532، ونظام ملفات جذري للقراءة فقط، ودون تصعيد امتيازات، مع seccomp من نوع `RuntimeDefault`، وقد أُزيلت كل القدرات. والاكتشاف مشمول. لا ينشئ `scan` إلا اتصالات TCP التي لا تحتاج إلى أي قدرة، ويُكمل المصافحة بدل ترك اتصالات نصف مفتوحة على PLC.

قيمة واحدة تضيف قدرة، وفقط عندما تضبطها: `bindToInterface.netRaw`. يمكن للعقدة ربط اتصالاتها بواجهة شبكة واحدة (`SO_BINDTODEVICE`)، لجهاز يحمل منفذه شبكة VLAN لكل آلة، بالشبكة الفرعية نفسها على الجميع. على Linux 5.7 وما بعده لا يحتاج ذلك إلى قدرة وتبقى القيمة `false`. وعلى نواة أقدم يحتاج إلى `CAP_NET_RAW`. اضبطها على `true` فيضيف الـ pod تلك القدرة وحدها، وتبقى كل القدرات الأخرى محذوفة. ويجب أن يرى الـ pod واجهات المضيف أيضًا، وهذا هو `network.mode: host`. كيف تختار علامة التبويب واجهتها موضح في node-red-types.md.

### مصانع فيها VLAN لكل آلة

جهاز واحد ومنفذ واحد وشبكة VLAN لكل مجفف، وكل VLAN بالشبكة `192.168.1.0/24` نفسها وعناوين الأجهزة نفسها. شغّل Flow واحدًا بـ `network.mode: host` وأعطِ علامة تبويب كل مجفف متغير البيئة `FLOW_NETWORK_INTERFACE` (`enp2s0.14` و`enp2s0.15` وغيرهما). عندئذ يصل كل عميل على علامة التبويب تلك إلى شبكته VLAN فقط. مع Podman وQuadlet استخدم `Network=host`، و`AddCapability=NET_RAW` فقط على نواة أقدم من 5.7. التفاصيل والترتيب الذي تختار به العقدة واجهتها وما أُثبت موجودة في node-red-types.md.

### تسجيل الدخول من لوحة معلومات EmberCORE

عندما تنشر لوحة التحكم Flow من متجر التطبيقات تسلّم المخطط مفتاحها العام (`embernetSignin.publicKey`). ومن ذلك الحين تصبح لوحة التحكم هي المدخل. تضع رمزًا وقّعته في `X-Embernet-Assertion` على كل طلب تمرره، بما في ذلك websocket المحرر. يتحقق Flow من أربعة أشياء بذلك المفتاح: التوقيع (ES256)، والجهة المُصدِرة (`embernet-dashboard`)، وأن الرمز أُنشئ لهذا التطبيق في هذا المستأجر، وانتهاء صلاحيته. الجمهور المستهدف هو `<tenant>/<release>`، فرمز تطبيق آخر لا يفتح هنا شيئًا. وصلاحيته نحو دقيقة، فلا شيء يحتاج إلى إلغاء، ودور تغيّر في لوحة التحكم يسري من الطلب التالي.

تأتي الصلاحية من خريطة أدوار المستأجر في لوحة التحكم. `*` وصول كامل. `read` للقراءة فقط: يشمل التدفقات واللوحة والإعدادات والحالة، دون تغيير أي منها، ودون سجل نشر ودون inject. الدور الذي ليس أيًّا منهما، أو غياب الدور، لا يحصل على أي وصول. ويظهر من دخل بهذه الطريقة في سجل النشر وفي سجل التدقيق باسم `dashboard:<email>`.

مطفأ ما لم يُضبط المفتاح. بلا مفتاح يتجاهل Flow الترويسة ويتصرف كما كان دائمًا. ومع المفتاح يُرفض الرمز السيئ رفضًا قاطعًا ولا ينقذه شيء آخر في الطلب. يستمر عمل تسجيل دخول المسؤول ورموز bearer بجانبه، كمنفذ طوارئ للموظفين والأتمتة. يعرض المحرر «افتح هذا من لوحة تحكم EmberCORE» بدل نموذج تسجيل الدخول الخاص به (`embernetSignin.hideLoginForm`).

على pod تشغّله بنفسك، اربط ملف PEM واضبط `HOTLOOP_FLOW_ASSERTION_PUBLIC_KEY_FILE` و`HOTLOOP_FLOW_ASSERTION_AUDIENCE`. يرفض Flow البدء بمفتاح لا يستطيع قراءته أو دون جمهور مستهدف.

### القيم التي ستلمسها فعلًا

| القيمة | الافتراضي | الغرض منها |
|---|---|---|
| `image.tag` | إصدار تطبيق المخطط | ثبّته. الوسم الصريح هو آلية التحديث. |
| `persistence.size`, `persistence.storageClass` | `2Gi`، افتراضي العنقود | مكان `/data`. |
| `store.context.persist`, `store.context.flushInterval` | مفعّل، `30s` | السياق عبر إعادات التشغيل، ومدة انتظار القيمة المتغيرة قبل كتابتها. يفقد kill -9 هذا القدر. |
| `store.durable.maxBytes`, `store.durable.ackFlush` | 256 MiB، `100ms` | حصة القرص للأسلاك الدائمة، ومدة انتظار الرسالة المسلَّمة قبل أن تُعلَّم منتهية. |
| `store.synchronous` | `normal` | `full` يجري fsync لكل commit. أقوى ضد انقطاع الكهرباء، وأشق على البطاقة. |
| `trace.enabled`, `trace.perSecond` | مفعّل، `1000` | تتبع الرسائل، وهو ما يقف وراء النقر على رسالة تصحيح لمعرفة إلى أين ذهبت. يحدّ `perSecond` من التتبعات الجديدة في الثانية حتى لا يدفع خط سريع ثمن ذلك؛ و`0` يتتبع كل رسالة. |
| `trace.traces`, `trace.maxHops`, `trace.maxMessageBytes`, `trace.maxBytes` | `256`, `512`, `16384`, `16777216` | كم من التتبع يُحفظ، في الذاكرة، ولا أكثر أبدًا. وتبدأ إعادة التشغيل القائمة من جديد. |
| `trace.otlp.endpoint` | فارغ | عنوان OTLP/HTTP لجامع OpenTelemetry، مثل `http://collector:4318`. الفارغ يعني بلا تصدير. ويأتي معه `trace.otlp.serviceName` و`trace.otlp.interval`. |
| `trace.otlp.headersSecret.name`, `.key` | فارغ، `headers` | Secret يحوي ترويسات الجامع كأزواج `Name=value` مفصولة بفواصل، لمفتاح API لجامع مستضاف. يصل إلى الـ pod كمتغير بيئة ولا يلمس ConfigMap أبدًا. |
| `history.retain` | `100` | كم سجل نشر يُحتفظ به تحت `/data/deployments`. `0` يحتفظ بكل سجل، وهذا قرار يخص القرص، لأن كل سجل نسخة من ملف التدفقات. |
| `history.git.url` | فارغ | يعكس كل نشر إلى مستودع git كـ commit ممن نشر. الفارغ يعني معطّلًا. ويأتي معه `history.git.branch` و`.path` و`.emailDomain` و`.username`، وإذا تُركت فارغة أخذت افتراضات الملف التنفيذي نفسه. |
| `history.git.passwordSecret.name`, `.key` | فارغ، `password` | Secret يحوي رمز الوصول لذلك المستودع. يصل إلى الـ pod باسم `HOTLOOP_FLOW_GIT_PASSWORD` ولا يلمس ConfigMap أبدًا. |
| `stations.dashboardUrl`, `stations.tenant`, `stations.dashboardTokenSecret.name`, `.key`, `stations.deployTokenSecret.name`, `.key` | فارغ، فارغ، فارغ، `token`، فارغ، `token` | يدفع ملف تدفقات واحدًا إلى كل تثبيت Flow يشغّله المستأجر في EmberNET، مع فحص بعد كل واحد ([الدفع إلى محطات مستأجر](/ar/flow/stations/)). القيم الأربع كلها، لوحة المعلومات والمستأجر واسما Secret، إما تُضبط أو لا تُضبط أي منها؛ ويُرفض عرض فيه بعضها. يحوي كل Secret رمزًا واحدًا ويُركَّب كملف ولا يوضع في ConfigMap أبدًا. رمز النشر هو الذي تقبله المحطات ويحتاج إلى `flows.read` و`flows.write` و`status.read`. |
| `failover.urlSecret.name`, `.key`, `failover.name`, `failover.ttl`, `failover.renewEvery`, `failover.writeMargin` | فارغ، `url`، `flow`، `15s`، ثلث ttl، `5s` | زوج للتحويل عند الفشل: تثبيتان يتشاركان عقد إيجار في PostgreSQL، أحدهما يكتب إلى المعدات والآخر يحجز كتاباته حتى يتولى ([احتياطي ساخن بعقد إيجار](/ar/flow/failover/)). معطّل حتى يُسمّى Secret. يحوي مفتاح Secret عنوان URL لـ PostgreSQL ويُركَّب كملف ولا يوضع في ConfigMap أبدًا. |
| `audit.maxBytes`, `audit.keep` | 16 MiB، `4` | متى يدور `/data/audit.log`، وكم ملفًا مدوّرًا يبقى بجانبه. |
| `tests.gate`, `tests.timeout` | مفعّل، `2m` | `true` يرفض نشرًا تفشل تدفقاته في `/data/flows.test.yaml`. وبلا مجموعة اختبارات لا يوجد ما يفشل فيمضي النشر. و`false` ينشر دون فحص. |
| `discovery.enabled`, `discovery.allowedCIDRs` | مفعّل، النطاقات الخاصة | عقد المسح، يحدّها القائمة. سمِّ شبكاتك لتستبدلها. وعند التفعيل مع قائمة فارغة يرفض البدء. |
| `exec.enabled`, `exec.allowedCommands` | معطّل، قائمة قصيرة بأدوات الميدان في المخطط | تُسلَّم عقدة exec معطّلة. فعّلها وسمِّ الأوامر التي يجوز للتدفق تشغيلها. وإذا فُعّلت بقائمة فارغة رفضت البدء. |
| `files.allowedPaths` | فارغ | أشجار إضافية يمكن لعقد الملفات الوصول إليها خارج `/data`. |
| `secrets.mounts` | فارغ | أسرار تُركَّب للقراءة فقط، كل منها `{secretName, mountPath}`، لملفات tls-config و`ew_credentialFiles`. ينضم كل مسار إلى نطاق الأسرار ولا ينضم أبدًا إلى نطاق عقد الملفات. |
| `plugins.enabled` | مفعّل | [الإضافات](/ar/flow/plugins/). عند التفعيل مع `plugins.trustedKeys` فارغ تُرفض كل إضافة. |
| `plugins.trustedKeys`, `plugins.grants` | فارغ | مفاتيح الناشرين الموثوقة، وما يمكن لكل إضافة استخدامه بالاسم (`clock` و`random` و`context.flow` و`context.global`). والتدفق الذي يستخدم إضافة تطلب أكثر يُفشل النشر. |
| `plugins.maxMemoryMiB`, `plugins.maxTimeout` | `64`, `5s` | أكبر ذاكرة وأطول وقت يمكن منحهما لأي عقدة إضافة. |
| `plugins.volume`, `plugins.mountPath`, `plugins.dir` | فارغ، `/etc/hotloop-flow/plugins`، فارغ | كيف تصل ملفات الإضافات. بلا وحدة تخزين: انسخها إلى `plugins/` على وحدة البيانات. ووحدة التخزين هي أي مصدر وحدة تخزين في Kubernetes (مطالبة موجودة أو ConfigMap أو Secret)، تُركَّب للقراءة فقط عند `mountPath`، ويتبعها `dir`. |
| `metrics.serviceMonitor.enabled` | معطّل | الجمع بواسطة Prometheus Operator. |
| `ingress.enabled` | معطّل | إذا أردته قابلًا للوصول من خارج العنقود. |

يجب أن تصل كل قيمة `trace.*` و`store.*` و`history.*` و`audit.*` و`tests.*` إلى الحقل المسمى نفسه في `config.yaml`. ويجب أن يساوي الرسم الافتراضي القيم الافتراضية للملف التنفيذي نفسه، فيفعل أي إعداد في `values.yaml` دائمًا في العملية ما يقوله.

تستمع Service على 8080 وتحوّل إلى 1880 في الملف التنفيذي. وكل ما عدا ذلك موثّق بجانب القيمة في `charts/hotloop-flow/values.yaml`.

---

## Podman مع Quadlet

لجهاز واحد لا يشغّل Kubernetes: حاسوب صناعي أو بوابة أو آلة افتراضية بجانب المؤرشف. يحوّل Quadlet ملف وحدة قصيرًا إلى خدمة systemd تشغّل الحاوية. عندئذ يبدأ Flow عند الإقلاع ويعيد التشغيل إذا توقف ويسجل في journal كبقية ما على الجهاز.

تحتاج إلى Podman يأتي مع Quadlet (الملف `/usr/libexec/podman/quadlet` موجود). نُفذت الخطوات أدناه كما هي مكتوبة، بصفة root، على Podman 4.9.3 مع الصورة 2.0.5. بدأ Flow، وقبل تسجيل دخول، وقبل عملية نشر، وعاد بعد `systemctl restart` بتدفقاته وبيانات اعتماده المشفرة سليمة.

**1. أبقِ السرّين خارج ملف الوحدة.** تعيش أسرار Podman خارجه، فيمكن نسخ الوحدة ورفعها ومراجعتها دون أن تحمل شيئًا مهمًا.

```bash
printf '%s' "$(podman run --rm ghcr.io/hotloop-io/hotloop-flow:2.23.2 \
  hash-password -password 'something-long')" | podman secret create hotloop-flow-admin-hash -
printf '%s' "$(openssl rand -hex 32)" | podman secret create hotloop-flow-credential-secret -
```

يزيل `printf '%s' "$(...)"` السطر الجديد في النهاية. وبدونه يصبح السطر الجديد جزءًا من السر، والتجزئة التي ينتهي بها سطر جديد لا تطابق شيئًا.

**2. الوحدة.** `/etc/containers/systemd/hotloop-flow.container`:

```ini
[Unit]
Description=HotLoop Flow
Wants=network-online.target
After=network-online.target

[Container]
ContainerName=hotloop-flow
Image=ghcr.io/hotloop-io/hotloop-flow:2.23.2
PublishPort=1880:1880
Volume=hotloop-flow-data:/data
Environment=HOTLOOP_FLOW_ADMIN_USER=admin
Environment=HOTLOOP_FLOW_LOG_FORMAT=json
Secret=hotloop-flow-admin-hash,type=env,target=HOTLOOP_FLOW_ADMIN_PASSWORD_HASH
Secret=hotloop-flow-credential-secret,type=env,target=HOTLOOP_FLOW_CREDENTIAL_SECRET
ReadOnly=true
NoNewPrivileges=true
DropCapability=ALL

[Service]
Restart=always
TimeoutStopSec=30

[Install]
WantedBy=multi-user.target
```

**3. شغّلها.**

```bash
systemctl daemon-reload
systemctl start hotloop-flow.service
journalctl -u hotloop-flow -f
```

يولّد Quadlet الخدمة عند `daemon-reload`، وقسم `[Install]` هو ما يشغّلها عند الإقلاع. لا حاجة إلى خطوة `systemctl enable`. تقول وثائق Podman إن الوحدة المولَّدة لا يمكن تفعيلها، والمولِّد يطبّق `[Install]` بنفسه.

يعمل Rootless بالطريقة نفسها مع الملف في `~/.config/containers/systemd/`، و`systemctl --user` بدل `systemctl`، و`WantedBy=default.target`. وشغّل `loginctl enable-linger <user>` أيضًا، وإلا أوقف systemd خدمات ذلك المستخدم حين يسجّل خروجه، ويتوقف Flow معها. هذا هو السلوك الموثّق لـ [Podman](https://docs.podman.io/en/latest/markdown/podman-systemd.unit.5.html) وsystemd. والوحدة بصلاحية root أعلاه هي التي شغّلناها.

**الدفع إلى محطات المستأجر الأخرى** من هذه الوحدة يحتاج إلى أربعة إعدادات وسرّين من Podman مربوطين كملفات (انظر [الدفع إلى محطات المستأجر](/ar/flow/stations/)). أنشئ السرّين بـ `podman secret create` ثم أضف إلى `[Container]`:

```ini
Environment=HOTLOOP_FLOW_STATIONS_DASHBOARD_URL=https://dashboard.example
Environment=HOTLOOP_FLOW_STATIONS_TENANT=acme
Environment=HOTLOOP_FLOW_STATIONS_DASHBOARD_TOKEN_FILE=/run/secrets/stations-dashboard-token
Environment=HOTLOOP_FLOW_STATIONS_DEPLOY_TOKEN_FILE=/run/secrets/stations-deploy-token
Secret=hotloop-flow-dashboard-token,type=mount,target=stations-dashboard-token
Secret=hotloop-flow-station-token,type=mount,target=stations-deploy-token
```

الإعدادات الأربعة كلها أو لا شيء: يرفض Flow البدء ببعضها فقط. أنشئ رمز النشر بـ `hotloop-flow token` وأعطه لكل محطة كرمز API يحمل `flows.read` و`flows.write` و`status.read`.

**زوج التحويل عند الفشل** هو وحدتان مثل هذه، لكل منهما وحدة تخزين خاصة بها والأسطر الثلاثة نفسها في كل قسم `[Container]` (انظر [احتياطي ساخن مع عقد إيجار](/ar/flow/failover/)). اسم مضيف الوحدة الثانية خاص بها، فلا تتشارك الوحدتان اسم حائز أبدًا:

```ini
Environment=HOTLOOP_FLOW_FAILOVER_URL_FILE=/run/secrets/flow-lease-url
Environment=HOTLOOP_FLOW_FAILOVER_NAME=line3
Secret=hotloop-flow-lease-url,type=mount,target=flow-lease-url
```

**الترقية** هي تغيير الوسم في `Image=`، ثم `daemon-reload` و`restart`. تبقى التدفقات وبيانات الاعتماد والسر حيث كانت. ثبّت الوسم. و`:latest` في أرضية المصنع يعني أنك تعرف ما تغيّر حين ينكسر.

**تشغيل الميزات** يحتاج إلى مزيد من أسطر `Environment=`. وهي `HOTLOOP_FLOW_EXEC_ENABLED` و`HOTLOOP_FLOW_EXEC_ALLOWED_COMMANDS` و`HOTLOOP_FLOW_DISCOVERY_ENABLED` و`HOTLOOP_FLOW_DISCOVERY_CIDRS`، وبقية الجدول في [README](/ar/flow/configuration/#التجاوز-عبر-متغيرات-البيئة). أما الإعدادات التي تُضبط في الملف فقط (مدة الجلسة TTL وأجيال النسخ الاحتياطي والمهلات) فاربط ملف YAML ووجّه `HOTLOOP_FLOW_CONFIG` إليه.

للاكتشاف على مقطع OT، يعطي `Network=host` الحاوية واجهات الجهاز نفسه. والمقايضة نفسها كوضع `host` على Kubernetes: مثيل واحد لكل منفذ.

---

## `podman run`

للتجربة، لا لتشغيل خط إنتاج عليه:

```bash
podman run --rm -p 1880:1880 -v hotloop-flow-data:/data \
  -e HOTLOOP_FLOW_ADMIN_USER=admin \
  -e HOTLOOP_FLOW_ADMIN_PASSWORD_HASH="$(podman run --rm ghcr.io/hotloop-io/hotloop-flow:2.23.2 hash-password -password 'something-long')" \
  -e HOTLOOP_FLOW_CREDENTIAL_SECRET="$(openssl rand -hex 32)" \
  ghcr.io/hotloop-io/hotloop-flow:2.23.2
```

ثم افتح <http://localhost:1880>. سر بيانات الاعتماد هذا جديد في كل مرة تشغّل فيها الأمر، فبيانات الاعتماد المحفوظة في تشغيل لا تُقرأ في التشغيل التالي. وهذا كافٍ لإلقاء نظرة. ولهذا بالذات يحتفظ تثبيت Quadlet به في سر Podman.

الصورة distroless بلا root وليس فيها shell، فلا يوجد ما تنفّذ فيه `exec` ولا ما تنتقل منه إلى غيره.

---

## النسخ الاحتياطية

كل ما يستحق الحفظ موجود في `/data`. وهو `flows.json` و`credentials.json` و`flows.json.bak.1` إلى `.bak.3` وسجل النشر في `deployments/` (ملف لكل عملية نشر) وسجل التدقيق في `audit.log` وتسجيلات المصادقة الثنائية في `mfa.json` وجلسات تسجيل الدخول في `sessions.json`. سجلات الـ log والتسجيلات مشفرة بالسر نفسه الذي تُشفّر به بيانات الاعتماد، والجلسات تجزئات. أما `git-mirror/` فمجرد نسخة مستنسخة، تُعاد بناؤها من المستودع إذا فُقدت. انسخ المجلد وسر بيانات الاعتماد احتياطيًا **كلًّا على حدة**. ملف بيانات الاعتماد عديم الفائدة بدون السر، وهذا هو المقصود. والنسخة الاحتياطية التي تجمع الاثنين في مكان واحد تسلّمهما معًا لمن يسرقها.

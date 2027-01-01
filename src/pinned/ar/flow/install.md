---
title: "تثبيت HotLoop Flow باستخدام Podman أو Helm"
description: "شغّل HotLoop Flow باستخدام Podman أو Quadlet، أو على Kubernetes باستخدام Helm، أو من المصدر. يبدأ مقفلًا، لذا عيّن كلمة مرور المسؤول أولًا."
sidebar:
  label: "التثبيت"
---

شغّل HotLoop Flow على جهاز واحد أو على عنقود كامل، مع حساب المسؤول وسر بيانات الاعتماد مضبوطين مسبقًا. HotLoop Flow {{flow}} هو الإصدار الحالي. يصدر باسم `ghcr.io/hotloop-io/hotloop-flow:{{flow}}`، وهو صورة لمعماريتي amd64 وarm64 (بلغ حجم صورة amd64 ما قدره 45.64 MB بحسب Podman في 2.8.0)، مع مخطط Helm والشيفرة المصدرية لتبنيها بنفسك.

الصورة distroless وتعمل بمستخدم غير root وليس فيها shell، فلا يجد من لا ينبغي أن يكون هناك شيئًا يتشبث به. اختر طريقك: Podman لجهاز واحد، وQuadlet لتحويله إلى خدمة، وHelm للعنقود.

يبدأ Flow مقفلًا. يحتاج إلى حساب مسؤول لأن التدفق يمكنه تشغيل أوامر. ويحتاج أيضًا إلى سر بيانات اعتماد يشفّر كل كلمة مرور وسيط وقاعدة بيانات تُحفظ مع تدفقاتك. كل طريق أدناه يضبط الاثنين.

يعيش السياق والأسلاك الدائمة في ملف SQLite اسمه `state.db` على وحدة التخزين، لذلك يحتفظ بها إعادة التشغيل. احتفظ بوحدة التخزين تلك. مع ضبط `persistence.enabled` على false في المخطط تنجو البيانات من إعادة تشغيل الحاوية ولا تنجو من استبدال الـ pod.

## Podman

أنشئ أولًا تجزئة لكلمة المرور. الصورة بلا shell، لذلك التجزئة أمر فرعي في الملف التنفيذي نفسه. يرفض كل ما هو أقل من ثمانية أحرف.

```bash
podman run --rm ghcr.io/hotloop-io/hotloop-flow:{{flow}} hash-password -password 'something-long'
```

ثم ولّد سر بيانات الاعتماد واحفظه في مكان ستجده فيه بعد عام:

```bash
openssl rand -hex 32
```

ثم شغّله. ضع القيمتين بين علامتي اقتباس مفردتين. تجزئة bcrypt مليئة برموز الدولار، وسيلتهمها الـ shell لديك لولا ذلك.

```bash
podman run -d --name hotloop-flow -p 1880:1880 -v hotloop-flow-data:/data \
  -e HOTLOOP_FLOW_ADMIN_USER=admin \
  -e HOTLOOP_FLOW_ADMIN_PASSWORD_HASH='<the hash>' \
  -e HOTLOOP_FLOW_CREDENTIAL_SECRET='<the secret>' \
  ghcr.io/hotloop-io/hotloop-flow:{{flow}}
```

افتح `http://localhost:1880/` وسجّل الدخول باسم `admin`. يرد `/health` بالإصدار ما إن تعمل العملية، ويقول `/ready` ما إذا كانت بيئة التشغيل قد بدأت فعلًا.

احتفظ بذلك السر. كل ما يشفّره Flow على وحدة التخزين لا يُقرأ إلا به. أعد إنشاء الحاوية بسر مختلف وستضيع كل كلمة مرور وسيط محفوظة. يبدو ذلك بداية نظيفة إلى أن يتوقف MQTT عن المصادقة.

## Quadlet

لخدمة تبدأ عند الإقلاع وتعيد تشغيل نفسها. تحتاج إلى Podman 4.4 أو أحدث. ضع الأسرار في ملف لا يقرؤه غيرك:

```bash
mkdir -p ~/.config/hotloop-flow ~/.config/containers/systemd
umask 077
cat > ~/.config/hotloop-flow/hotloop-flow.env <<'EOF'
HOTLOOP_FLOW_ADMIN_USER=admin
HOTLOOP_FLOW_ADMIN_PASSWORD_HASH=<the hash>
HOTLOOP_FLOW_CREDENTIAL_SECRET=<the secret>
EOF
```

ثم صِف الحاوية لـ systemd. احفظ هذا باسم `~/.config/containers/systemd/hotloop-flow.container`:

```ini
[Unit]
Description=HotLoop Flow
After=network-online.target
Wants=network-online.target

[Container]
Image=ghcr.io/hotloop-io/hotloop-flow:{{flow}}
ContainerName=hotloop-flow
PublishPort=1880:1880
Volume=hotloop-flow-data:/data
EnvironmentFile=%h/.config/hotloop-flow/hotloop-flow.env

[Service]
Restart=always

[Install]
WantedBy=default.target
```

```bash
systemctl --user daemon-reload
systemctl --user start hotloop-flow
```

تبدأ خدمة المستخدم عند الإقلاع وتبقى بعد جلستك عندما يكون lingering مفعّلًا لحسابك: `loginctl enable-linger`. مع تفعيل lingering تواصل العمل بعد تسجيل الخروج وبعد إعادة التشغيل.

## Helm

يعمل المخطط على أي Kubernetes، بما فيه k3s.

```bash
helm repo add hotloop-flow https://hotloop.io/hotloop-flow/
helm install line3-flows hotloop-flow/hotloop-flow
```

يولّد المخطط كلمة مرور المسؤول وسر بيانات الاعتماد عند أول تثبيت. وعند كل ترقية يقرأهما من Secret الموجود، فتظل بيانات اعتمادك المحفوظة مقروءة. تطبع ملاحظات التثبيت طريقة قراءة كلمة المرور. للإصدار المذكور أعلاه:

```bash
kubectl get secret line3-flows-auth -o jsonpath='{.data.admin-password}' | base64 -d
kubectl port-forward svc/line3-flows 1880:8080
```

المستخدم هو `admin`.

الإصدار الواحد هو نسخة واحدة، ويثبّت المخطط `replicaCount: 1`، مما يُبقي مصدرًا واحدًا للحقيقة لتلك النسخة. تحتفظ كل نسخة بحالة التدفقات واتصالات حية بالوسطاء وأجهزة PLC. سيشترك pod ان خلف Service واحدة معًا ويكتبان معًا، وسيخزّن InfluxDB كل قراءة مرتين. لتشغيل المزيد ثبّت إصدارًا آخر بتدفقاته الخاصة. ويمكن لإصدارين أن يتشاركا مهمة واحدة، مع عقد إيجار يسمح لأحدهما فقط بالكتابة إلى المعدات في كل مرة، كما في [احتياطي ساخن مع عقد إيجار](/ar/flow/failover/).

وهو صغير أيضًا. قيمة `resources.preset` الافتراضية هي `small`، وتطلب 10m من وحدة المعالجة و64Mi من الذاكرة. قاس Flow ما مقداره 16.6 MiB مقيمة عند الخمول، فيمكن جدولته على عقدة حافة يتوافر فيها 64Mi. أما الطلب الافتراضي 512Mi في مخطط node-red فكان سيبقى هناك في حالة Pending.

يعمل الـ pod بمعرّف uid 65532 على نظام ملفات جذري للقراءة فقط، دون تصعيد امتيازات، مع seccomp من نوع `RuntimeDefault`، وقد أُزيلت كل قدرات Linux بما فيها discovery.

للمخطط ثلاثة أوضاع للشبكة:

| الوضع | ما يحصل عليه | عدد النسخ لكل عقدة |
|---|---|---|
| `cluster` | عنوان ClusterIP وكل ما يوجّهه العنقود. هو الافتراضي والجواب الصحيح ما لم تحتج إلى الطبقة 2. | غير محدود |
| `host` | واجهات المضيف وجدول ARP ونطاق البث. | واحدة، لأن المنفذ يخص العقدة |
| `macvlan` | عنوان MAC وIP خاصان على VLAN الهدف، على القطاع نفسه الذي فيه وحدات PLC. يحتاج Multus. | غير محدود |

`macvlan` هو سبب وجود الأوضاع، لأن الـ pod الذي لا يرى إلا ما يوجّهه العنقود إليه لا يستطيع فحص شبكة PLC. تحمل كل نسخة عنوانها الخاص، فتتشارك النسخ مقطعًا واحدًا دون تعارض في المنافذ. يغطي [ملف README الخاص بـ Flow](https://github.com/HotLoop-io/hotloop-flow#deploying-on-kubernetes) الأوضاع وإعدادات الموارد المسبقة بالكامل.

:::note[أين شُغِّل المخطط]
ثُبّت المخطط واختُبر على عنقود k3s من أربع عقد، في وضع الشبكة الافتراضي `cluster`. شمل الاختبار تسجيل الدخول، وتدفقًا نُشر عبر الواجهة البرمجية، وبقاء ذلك التدفق بعد إعادة تشغيل الـ pod، والترقيات، والنشر من متجر تطبيقات EmberNET عبر Fleet. يُرسم الوضعان `host` و`macvlan` ويجتازان lint، ويُرفضان عند سوء الإعداد، وقد شُغّلا على عتاد حقيقي (2026-11-17).
:::

## VLAN واحدة لكل علامة تبويب

يمكن لعلامة تبويب أو تدفق فرعي أو عقدة واحدة أن تربط اتصالاتها بواجهة شبكة. لذلك يستطيع Flow واحد أن يحتفظ بعلامة تبويب لكل آلة على جهاز يحمل منفذه الوحيد شبكة VLAN لكل آلة، حتى لو كانت كل VLAN بالشبكة الفرعية نفسها وعناوين الأجهزة نفسها. على علامة التبويب اضبط متغير البيئة `FLOW_NETWORK_INTERFACE` فترثه كل عقدة عميل عليها. تحتوي عقدة `modbus-server` الحقل نفسه، فيمكن لخادمين الاستماع على العنوان والمنفذ نفسيهما، واحد لكل VLAN.

يجب أن يرى الـ pod واجهة VLAN، لذلك شغّله بشبكة المضيف: `network.mode: host` في المخطط، أو `Network=host` في وحدة Quadlet. لا يحتاج ربط مقبس بواجهة إلى أي قدرة على Linux 5.7 وما بعده. وعلى نواة أقدم يحتاج إلى `CAP_NET_RAW`، وقيمة المخطط `bindToInterface.netRaw` (الافتراضية `false`) تضيف تلك القدرة وحدها ولا شيء غيرها. استخدم إثبات المختبر مساحتي أسماء شبكيتين تتشاركان `192.168.1.0/24`.

## من App Store الخاص بـ EmberNET

لا يحتاج تشغيل Flow إلى أي خطوة في EmberNET. يحمل المخطط الوسوم التي يبحث عنها متجر تطبيقات EmberNET، فإن كنت تشغّل EmberCORE بالفعل فـ Flow موجود في كتالوجه ويظهر كبلاطة.

لمستأجر على عنقوده الخاص، ينشره EmberCORE عبر Fleet، وهذا يتطلب EmberCORE 4.9.37 أو أحدث. يضع المخطط وسوم المستأجر الخاصة بـ EmberCORE على كل ما ينشئه.

تظهر البلاطة المنشورة باسمها وأيقونتها الصحيحين. يحمل الـ pod والـ Service التعليق التوضيحي `embernet.ai/app-icon`، وقيمته الافتراضية أيقونة المخطط نفسه، فلا يضطر EmberCORE أبدًا إلى تخمين أيقونة من اسم الإصدار. اضبط `embernet.appIcon` لاستخدام أيقونتك، وقدّمها مع `Access-Control-Allow-Origin` وإلا ظهرت البلاطة فارغة. الوسم `embernet.ai/app-name` هو اسم المخطط. النسخة موجودة في `app.kubernetes.io/instance` وفي اسم الـ Service، ولم يتغير أي selector، فالترقية في المكان آمنة.

تحتوي [ملاحظات الإصدار](https://hotloop.io/releases/flow/) على كل إصدار وصولًا إلى 0.1.0.

## من المصدر

تحتاج إلى Go وNode. يُبنى المحرر أولًا ويُضمَّن في الملف التنفيذي بـ `go:embed`، لذلك يحمل كل ملف تنفيذي ينتجه بناء Go المحرر بداخله.

```bash
git clone https://github.com/HotLoop-io/hotloop-flow.git
cd hotloop-flow
(cd web && npm ci && npm run build)
go build -o hotloop-flow ./cmd/hotloop-flow
```

دليل البيانات الافتراضي هو `/data`، وهو يناسب الحاوية. على حاسوبك المحمول وجّهه إلى مكان آخر:

```bash
export HOTLOOP_FLOW_DATA_DIR=./data
export HOTLOOP_FLOW_ADMIN_USER=admin
export HOTLOOP_FLOW_ADMIN_PASSWORD_HASH="$(./hotloop-flow hash-password -password 'something-long')"
export HOTLOOP_FLOW_CREDENTIAL_SECRET='<the secret>'
./hotloop-flow
```

## إن كنت قادمًا من Emberwire 0.1.0

الإصدار 2.x قطيعة تامة مع 0.1.0. أصبحت المتغيرات `EMBERWIRE_*` هي `HOTLOOP_FLOW_*`. نوعا عقدتي إعداد قاعدة البيانات هما `hotloop-flow-influxdb` و`hotloop-flow-postgres`، وتصدّر وحدات WASM الاسم `hotloop_flow_*`، والمقاييس هي `hotloop_flow_*`، ورأس النشر هو `HotLoop-Flow-Deployment-Rev`.

لا يستطيع Flow قراءة ملف بيانات اعتماد من 0.1.0. عند البدء يذكر اسم الملف ويقول إن Emberwire كتبه ويطلب منك نقله جانبًا وإدخال بيانات الاعتماد من جديد. لا تزال صورة 0.1.0 على `ghcr.io/embernet-ai/emberwire:0.1.0`، وتسرد [ملاحظات الإصدار](https://hotloop.io/releases/flow/) كل تغيير غير متوافق.

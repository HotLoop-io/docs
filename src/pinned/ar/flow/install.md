---
title: "تثبيت HotLoop Flow باستخدام Podman أو Helm"
description: "شغّل HotLoop Flow باستخدام Podman أو Quadlet، أو على Kubernetes باستخدام Helm، أو من المصدر. يبدأ مقفلًا، لذا عيّن كلمة مرور المسؤول أولًا."
sidebar:
  label: "التثبيت"
---

HotLoop Flow {{flow}} هو الإصدار الحالي. يُشحن باسم `ghcr.io/hotloop-io/hotloop-flow:{{flow}}`، وهي صورة لمعماريتي amd64 وarm64 (بلغت صورة amd64 حجم 45.64 MB كما يبلغ عنه Podman في 2.8.0)، إضافة إلى مخطط Helm وشيفرة مصدرية يمكنك بناؤها بنفسك. الإصدارات 2.9.0 و2.9.1 و2.10.0 و2.11.0 و2.12.0 و2.13.0 و2.14.0 و2.15.0 و2.16.0 و2.16.2 و2.16.3 و2.16.4 و2.16.5 و2.16.6 و2.18.7 و2.19.0 و2.20.0 و2.22.0 لمعمارية amd64 فقط، أما 2.10.2 و2.11.1 و2.12.1 و2.13.1 و2.14.1 و2.15.1 و2.16.1 و2.18.8 و2.19.1 و2.20.1 و2.23.1 فمبنية لـ amd64 وarm64 (الإصدار 2.10.1 له مخطط ولا صورة له، فلا تثبّته أبدًا)، وبذلك يمكن للوحة ARM أو جهاز arm64 بقي عند 2.13.1 أن ينتقل إلى 2.23.1. الصورة distroless وتعمل بمستخدم غير root وليس فيها shell، فلا يوجد ما يُدخَل إليه، لا لك ولا لمن لا ينبغي أن يكون هناك. لا يوجد في هذه الصفحة مسار Docker أو Compose: Podman لجهاز واحد، وQuadlet لجعله خدمة، وHelm لعنقود.

يبدأ Flow مقفلًا. يرفض العمل دون حساب مسؤول، لأن التدفق يمكنه تشغيل أوامر. ويرفض العمل دون سر لبيانات الاعتماد، وهو الذي يشفّر كل كلمة مرور لوسيط أو قاعدة بيانات تُحفظ مع تدفقاتك. كل مسار أدناه يضبط الاثنين.

منذ 2.2.0 يعيش السياق والروابط الدائمة في ملف SQLite باسم `state.db` على وحدة تخزين البيانات، فلم تعد إعادة التشغيل تمسحها. احتفظ بوحدة التخزين تلك. وعندما تكون `persistence.enabled` على false في المخطط فإنها تنجو من إعادة تشغيل الحاوية ولا تنجو من استبدال pod.

## Podman

ولّد تجزئة كلمة المرور أولًا. الصورة بلا shell، لذا فالتجزئة أمر فرعي في الملف الثنائي نفسه، ويرفض أي شيء أقل من ثمانية أحرف.

```bash
podman run --rm ghcr.io/hotloop-io/hotloop-flow:{{flow}} hash-password -password 'something-long'
```

ثم ولّد سر بيانات الاعتماد واحفظه في مكان ستجده فيه بعد عام:

```bash
openssl rand -hex 32
```

ثم شغّله. توضع القيمتان بين علامتي اقتباس مفردتين، لأن تجزئة bcrypt مليئة برموز الدولار وسيلتهمها الـ shell لديك وإلا.

```bash
podman run -d --name hotloop-flow -p 1880:1880 -v hotloop-flow-data:/data \
  -e HOTLOOP_FLOW_ADMIN_USER=admin \
  -e HOTLOOP_FLOW_ADMIN_PASSWORD_HASH='<the hash>' \
  -e HOTLOOP_FLOW_CREDENTIAL_SECRET='<the secret>' \
  ghcr.io/hotloop-io/hotloop-flow:{{flow}}
```

افتح `http://localhost:1880/` وسجّل الدخول باسم `admin`. يرد `/health` بالإصدار ما إن تعمل العملية، ويقول `/ready` ما إذا كانت بيئة التشغيل قد بدأت فعلًا.

احتفظ بهذا السر. كل ما يشفّره Flow على وحدة التخزين لا يُقرأ إلا به. أعد إنشاء الحاوية بسر مختلف فتضيع كل كلمات مرور الوسطاء المحفوظة، ويبدو الأمر تمامًا كبداية نظيفة إلى أن يتوقف MQTT عن المصادقة.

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

لا تبدأ خدمة المستخدم عند الإقلاع، ولا تبقى بعد خروجك، إلا إذا كان lingering مفعّلًا لحسابك: `loginctl enable-linger`. وإن تجاهلته فستعمل جيدًا إلى أن تخرج أو يُعاد تشغيل الجهاز.

## Helm

يعمل المخطط على أي Kubernetes، بما فيه k3s.

```bash
helm repo add hotloop-flow https://hotloop.io/hotloop-flow/
helm install line3-flows hotloop-flow/hotloop-flow
```

يولّد المخطط كلمة مرور المسؤول وسر بيانات الاعتماد عند أول تثبيت، ويقرأهما من الـ Secret الموجود عند كل ترقية، فلا تغيّر الترقية السر من تحت بيانات الاعتماد المحفوظة لديك أبدًا. وتطبع ملاحظات التثبيت كيفية قراءة كلمة المرور. بالنسبة للإصدار أعلاه:

```bash
kubectl get secret line3-flows-auth -o jsonpath='{.data.admin-password}' | base64 -d
kubectl port-forward svc/line3-flows 1880:8080
```

المستخدم هو `admin`. قبل 2.0.2 لم تكن كلمة المرور المولَّدة تعمل أبدًا، لأن التجزئة التي يفحصها التطبيق صُنعت من كلمة مرور عشوائية مختلفة عن التي حفظها المخطط. ترقية إصدار مثبَّت بهذه الطريقة تصلحه في مكانه، ولا تتغير كلمة المرور ولا سر بيانات الاعتماد.

الإصدار الواحد نسخة واحدة، ويثبّت المخطط `replicaCount: 1`, وهذا يُبقي مصدرًا واحدًا للحقيقة للنسخة. تحتفظ كل نسخة بحالة التدفقات واتصالات حيّة بالوسطاء ووحدات PLC. سيشترك podان خلف Service واحدة كلاهما ويكتبان كلاهما، وسيخزّن InfluxDB كل قراءة مرتين بصمت. لتشغيل المزيد ثبّت إصدارًا آخر بتدفقاته الخاصة. ويمكن لإصدارين أيضًا أن يتشاركا مهمة واحدة، بإيجار لا يسمح إلا لواحد منهما بالكتابة إلى المعدات في كل مرة: [استعداد ساخن مع إيجار](/ar/flow/failover/).

وهو صغير كذلك. القيمة الافتراضية لـ `resources.preset` هي `small`، وتطلب 10m من المعالج و64Mi من الذاكرة. قيست عملية Flow عند 16.6 MiB مقيمة في وضع الخمول، فيُجدوَل على عقدة طرفية فيها 64Mi فائضة، حيث يبقى الطلب الافتراضي 512Mi لمخطط node-red في Pending.

يعمل الـ pod بـ uid 65532 على نظام ملفات جذر للقراءة فقط، دون رفع صلاحيات، مع seccomp من نوع `RuntimeDefault` وإسقاط كل قدرات Linux، بما فيها الاكتشاف. حتى 2.0.4 كان المخطط يضيف `NET_RAW` و`NET_ADMIN` كلما فُعِّل الاكتشاف، لعمليات مسح ARP لم يكتبها أحد. أوقف 2.0.5 ذلك، ولا تحتاج إلى تغيير أي شيء ضبطته.

للمخطط ثلاثة أوضاع للشبكة:

| الوضع | ما يحصل عليه | عدد النسخ لكل عقدة |
|---|---|---|
| `cluster` | عنوان ClusterIP وكل ما يوجّهه العنقود. هو الافتراضي والجواب الصحيح ما لم تحتج إلى الطبقة 2. | غير محدود |
| `host` | واجهات المضيف وجدول ARP ونطاق البث. | واحدة، لأن المنفذ يخص العقدة |
| `macvlan` | عنوان MAC وIP خاصان على VLAN الهدف، على القطاع نفسه الذي فيه وحدات PLC. يحتاج Multus. | غير محدود |

`macvlan` هو سبب وجود الأوضاع، لأن مسح شبكة PLC عديم الجدوى من pod لا يرى إلا ما يوجّهه العنقود إليه. وهو آمن مع النسخ المتعددة ويقع على ذلك القطاع مباشرة، دون تعارض منافذ لأن كل نسخة تحمل عنوانها. يغطي [README الخاص بـ Flow](https://github.com/HotLoop-io/hotloop-flow#deploying-on-kubernetes) الأوضاع والإعدادات المسبقة للموارد بالكامل.

:::note[أين شُغِّل المخطط]
ثُبِّت المخطط واختُبر على عنقود k3s من أربع عقد، في وضع الشبكة `cluster` الافتراضي: تسجيل الدخول، وتدفق نُشر عبر API، وبقاء ذلك التدفق بعد إعادة تشغيل pod، والترقيات، ونشر من App Store الخاص بـ EmberNet عبر Fleet. تُعرَض الوضعان `host` و`macvlan` وتجتازان lint وتُرفضان عند سوء الضبط، وقد شُغِّلتا على عتاد حقيقي (2026-11-17).
:::

## VLAN واحدة لكل علامة تبويب

يتيح 2.9.0 لعلامة تبويب أو تدفق فرعي أو عقدة واحدة أن تربط اتصالاتها بواجهة شبكة، فيمكن لتدفق Flow واحد أن يحتفظ بعلامة تبويب لكل جهاز على صندوق يحمل منفذه الوحيد VLAN لكل منها، حتى عندما تشترك كل VLAN في الشبكة الفرعية نفسها وعناوين الأجهزة نفسها. طريقة علامة التبويب هي متغير البيئة `FLOW_NETWORK_INTERFACE` على علامة التبويب، وترثه كل عقدة عميل عليها. ويضيف 2.9.1 الحقل نفسه إلى العقدة `modbus-server`، فيمكن لخادمين أن يستمعا على العنوان والمنفذ نفسيهما، واحد لكل VLAN.

يجب أن يرى الـ pod واجهة VLAN، لذا شغّله بشبكة المضيف: `network.mode: host` في المخطط، أو `Network=host` في وحدة Quadlet. لا يحتاج ربط مقبس بواجهة إلى أي قدرة على Linux 5.7 وما بعده. وعلى نواة أقدم يحتاج إلى `CAP_NET_RAW`، وتضيف قيمة المخطط `bindToInterface.netRaw` (الافتراضية `false`) تلك القدرة وحدها ولا شيء غيرها. جرى إثبات ذلك في مختبر من فضاءَي أسماء شبكة يتشاركان `192.168.1.0/24`، ولم يُشغَّل شيء على شبكة مصنع.

## من App Store الخاص بـ EmberNet

لا تحتاج إلى هذا، ولا توجد خطوة EmberNet في أي مكان لتشغيل Flow. لكن المخطط يحمل الوسوم التي يبحث عنها App Store الخاص بـ EmberNet، فإذا كنت تشغّل EmberCORE بالفعل فإن Flow موجود في كتالوجه ويظهر كبلاطة.

بالنسبة إلى مستأجر على عنقوده الخاص، ينشره EmberCORE عبر Fleet، وهذا يتطلب EmberCORE 4.9.37 أو أحدث. كانت الإصدارات الأقدم تنشئ حزمة Fleet لا تثبّت شيئًا. ومنذ Flow 2.0.3 يضع المخطط وسوم المستأجر الخاصة بـ EmberCORE على كل ما ينشئه.

ومنذ 2.0.4 تحصل البلاطة المنشورة على اسمها وأيقونتها بشكل صحيح. يحمل الـ pod والـ Service التعليق التوضيحي `embernet.ai/app-icon`، وقيمته الافتراضية أيقونة المخطط نفسه، فيكف EmberCORE عن تخمين أيقونة من اسم الإصدار، وهو تخمين لم يطابق قط. اضبط `embernet.appIcon` لتستخدم أيقونتك، وقدّمها مع `Access-Control-Allow-Origin` وإلا ظهرت البلاطة فارغة. الوسم `embernet.ai/app-name` هو الآن اسم المخطط لا اسم الإصدار. وتبقى النسخة في `app.kubernetes.io/instance` وفي اسم الـ Service، ولم يتغير أي محدِّد، فالترقية في المكان آمنة.

تحتوي [ملاحظات الإصدار](https://hotloop.io/releases/flow/) على كل إصدار وصولًا إلى 0.1.0.

## من المصدر

تحتاج إلى Go وNode. يُبنى المحرر أولًا ويُضمَّن في الملف الثنائي بـ `go:embed`، لذا يفشل بناء Go بدونه بسبب نمط مفقود بدل أن يسلّمك ملفًا ثنائيًا بلا محرر.

```bash
git clone https://github.com/HotLoop-io/hotloop-flow.git
cd hotloop-flow
(cd web && npm ci && npm run build)
go build -o hotloop-flow ./cmd/hotloop-flow
```

مجلد البيانات الافتراضي هو `/data`، وهو صحيح داخل حاوية ولعله ليس ما تريده على حاسوبك المحمول، فوجّهه إلى مكان آخر:

```bash
export HOTLOOP_FLOW_DATA_DIR=./data
export HOTLOOP_FLOW_ADMIN_USER=admin
export HOTLOOP_FLOW_ADMIN_PASSWORD_HASH="$(./hotloop-flow hash-password -password 'something-long')"
export HOTLOOP_FLOW_CREDENTIAL_SECRET='<the secret>'
./hotloop-flow
```

## إن كنت قادمًا من Emberwire 0.1.0

2.x قطيعة نظيفة: لم يكن لدى 0.1.0 مستخدمون ليُكسَر عليهم شيء، وطبقة التوافق بلا مستخدمين مجرد مكان تعيش فيه الأخطاء. أصبحت المتغيرات `EMBERWIRE_*` الآن `HOTLOOP_FLOW_*`، ونوعا عقدتي إعداد قاعدة البيانات هما `hotloop-flow-influxdb` و`hotloop-flow-postgres`، وتصدّر وحدات WASM الأسماء `hotloop_flow_*`، والمقاييس هي `hotloop_flow_*`، وترويسة النشر هي `HotLoop-Flow-Deployment-Rev`.

لا يمكن قراءة ملف بيانات الاعتماد من 0.1.0. ومنذ 2.0.1 يقول Flow ذلك عند البدء: يذكر اسم الملف، ويقول إن Emberwire هو من كتبه، ويطلب منك أن تضعه جانبًا وتُدخل بيانات الاعتماد من جديد. ما زالت صورة 0.1.0 في `ghcr.io/embernet-ai/emberwire:0.1.0`، وتسرد [ملاحظات الإصدار](https://hotloop.io/releases/flow/) كل قطيعة.

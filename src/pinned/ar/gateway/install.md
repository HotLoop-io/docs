---
title: "تثبيت HotLoop Gateway {{hotloop}} باستخدام Helm"
description: "ثبّت HotLoop Gateway من مخطط Helm على k3s أو أي Kubernetes، وسجّل الدخول، واضبط القيم القليلة المهمة قبل أن يعتمد عليه مصنع حقيقي."
sidebar:
  label: "التثبيت"
---

يمكنك تشغيل مؤرشف Gateway على عنقودك اليوم. يصدر HotLoop Gateway {{hotloop}} كصورة حاوية لـ amd64 وarm64، نحو 70 ميغابايت على amd64 و65 ميغابايت على arm64، وكمخطط Helm. كلاهما يُسحب دون تسجيل دخول. ويحتفظ بالأسماء التي صدر بها حتى 4.17.0، الصورة `ghcr.io/hotloop-io/hotloop` والمخطط `hotloop`، فلا يحتاج من يشغّله إلى تغيير شيء. هل تشغّل إصدارًا أقدم؟ اتبع [الترقية](/ar/gateway/upgrading/) بدل التثبيت فوقه. إنها أمر `helm upgrade` عادي من 4.17.0، وتتم على مراحل من 4.16.0 و4.3.1.

طريقتان للتثبيت تُبقيان Gateway قيد التشغيل بعد أن يختفي الـ shell الذي بدأه: مخطط Helm على أي Kubernetes بما في ذلك k3s، وPodman Quadlet على جهاز ليس ضمن عنقود، أدناه. أمر `podman run` البسيط طريقة سريعة للتجربة، وهاتان هما التثبيتان.

## ثبّت على عنقود باستخدام Helm

```bash
helm repo add hotloop https://hotloop.io/hotloop
helm repo update
helm install hotloop hotloop/hotloop --version {{hotloop}} \
  --namespace hotloop --create-namespace
```

يُنشر بذلك Gateway، ومعه TimescaleDB 2.30.1 على وحدة تخزين بسعة 20 Gi تحفظ 90 يومًا من السجل. قاعدة البيانات إعداد هو `database.type`: القيمة `timescaledb` هي الافتراضية، و`postgresql` يشغّل PostgreSQL 17 العادي، و`sqlite` يشغّل Gateway على ملف بلا أي pod لقاعدة بيانات، على نسخة واحدة وتخزين محلي، وليس NFS أبدًا. الانتقال بينها لاحقًا نسخة احتياطية واستعادة، لأن قاعدة البيانات الجديدة تبدأ فارغة. الجهاز الذي يحمل بيانات PostgreSQL 16 ينتقل إلى 17 في ترقيته التالية دون أن تشغّل شيئًا، لذا [اقرأ كيف يجري ذلك](/ar/gateway/upgrading/#الترقية-من-41810) قبل أن تمس مصنعًا يعمل. ينشئ المخطط كلمة مرور قاعدة البيانات ورمز MCP وكلمة مرور المسؤول في Secret الإصدار ويعيد استخدامها في كل ترقية، لذا يحتفظ `helm upgrade` بكل كلمة مرور ويُبقيك مسجّلًا في مصنعك.

## انسخ المفتاح احتياطيًا قبل أن تحتاج إليه

ينشئ المخطط أيضًا Secret ثانيًا هو `<release>-secret-key` (و`hotloop-secret-key` مع الأمر أعلاه). يحمل المفتاح الذي يشفّر كل كلمة مرور يحتفظ بها HotLoop لجهاز: `password` الخاص بـ OPC UA أو MQTT أو HTTP أو MTConnect أو UniFi، وقيم ترويسات HTTP وMTConnect مثل مفاتيح API، وكلمة مرور كل وسيط MQTT آخر يستمع إليه الاكتشاف، وكلمة مرور كل وجهة للمؤرشف. يقع المفتاح خارج قاعدة البيانات وخارج كل نسخة احتياطية، لذا فإن تفريغًا يخرج من الباب على حاسوب محمول يحتوي نصًا مشفّرًا وليس مفاتيح المصنع.

يحتفظ المخطط بهذا الـ Secret عبر الترقيات، وعبر `helm uninstall` أيضًا، لأن قاعدة بيانات بقيت على وحدة تخزينها لا نفع لها في بيانات اعتمادها بدونه. وهذا يعني أيضًا أن **المفتاح جزء من بياناتك.** شغّل Gateway بدونه فيبقى كل جهاز بكلمة مرور مختومة متوقفًا يعيد المحاولة، مع خطأ يسمّي المفتاح الذي يحتاجه. تُستعاد النسخة الاحتياطية حيث يكون ذلك المفتاح مركّبًا، ويرفضها `--restore-from` بالاسم في أي مكان آخر.

لذا انسخ الـ Secret احتياطيًا كما تنسخ بقية أسرار العنقود، وأبقه بعيدًا عن نسخك الاحتياطية. مفتاح موضوع بجانب النسخ التي يحميها لا يحمي شيئًا.

**هل تعرض المخطط بدل أن تثبّته؟ أحضر مفتاحك الخاص.** يُولَّد المفتاح بواسطة `lookup` لا يستطيع تنفيذه إلا `helm install` أو `helm upgrade` حقيقي. كل ما يشغّل `helm template` ويطبّق الناتج يحصل على مفتاح جديد في كل عرض، وتقفل المزامنة التالية كل كلمة مرور مختومة. أنشئ مفتاحًا بالأمر `hotloop gen-secret-key`، وضعه في Secret تديره أنت تحت المفتاح `secret.key`، وسمِّ ذلك Secret في `secretKey.existingSecret`. Helm وFleet وApp Store في EmberNET كلها تثبّت فعليًا ولا تحتاج إلى هذا.

لكي تُشفَّر بيانات الاعتماد ضعها في `password`، لأن بيانات اعتماد مكتوبة في عنوان URL (`mqtt://user:pass@host`) أو في نص حر تبقى مكشوفة. تضم صفحة [بيانات اعتماد الأجهزة](/ar/iot/protocols/#بيانات-اعتماد-الجهاز) القائمة الكاملة لما يُشفَّر.

## سجّل الدخول وافتح الشاشة الأولى

المستخدم هو `admin`. تطبع ملاحظات التثبيت الأمر الذي يقرأ كلمة المرور من جديد:

```bash
kubectl -n hotloop get secret hotloop \
  -o jsonpath='{.data.admin-password}' | base64 -d
kubectl -n hotloop port-forward svc/hotloop 8080:8080
```

افتح `http://localhost:8080`. حساب المسؤول حساب تمهيدي وليس مفتاح إعادة ضبط. فبعد إنشائه لا يغيّر تعديل `auth.admin.password` مع الترقية شيئًا، لذا تبقى كلمة مرور ضبطها أحدهم في الواجهة بعد النشر التالي.

أضف الآن جهازًا، واكتشف وسومه، وجرّب الكتابة إلى أحدها. يبدأ كل وسم للقراءة فقط ويُسلَّح واحدًا واحدًا، ويبقى `safety.allowWrites` مغلقًا حتى تقرر أن هذا الـ pod يستطيع تحريك الآلات. ينتهي يومك الأول مع HotLoop وكل آلة لا تفعل إلا ما طلبته.

## سلامة الصندوق وتركيب المضيف

يقدّم خادم OPC UA في المخطط أيضًا سلامة هذا الصندوق نفسه (المعالج والذاكرة والقرص واهتزاز الزمن الحقيقي عندما يكتب وكيل الملف) للوحة EmberNET، وينشئ لها تسجيل دخول يقرأ الوسوم والقيم ولا شيء غير ذلك، وتُحفظ كلمة مروره في Secret `<release>-opcua-dashboard` عبر الترقيات. التركيبات مفعّلة افتراضيًا: يركّب المخطط جذر المضيف على `/host` و`/proc` الخاص به على `/host/proc`، كلاهما للقراءة فقط، ولا يضيف أي امتياز. العنقود الذي يفرض ملف Pod Security المقيَّد يرفض hostPath، فهناك تضبط `opcuaServer.dashboard.boxHealth.enabled: false` فلا جهاز ولا تركيبات، أو `opcuaServer.dashboard.boxHealth.hostMount: false` لإبقاء الجهاز مع ظهور القرص والمعالج غير صالحين وبيان ما يجب تركيبه. ملف Quadlet الإضافي هو `deploy/quadlet/opcua-dashboard.conf`.

## اضبط هذه القيم قبل أن يعتمد مصنع حقيقي على Gateway

ضعها في ملف قيم وثبّت باستخدام `-f`. كل ما تمرره بـ `--set` يزول عند الترقية التالية، لذا فإن الإعداد الذي ستحتاجه مجددًا مكانه ملف القيم.

| القيمة | الافتراضي | لماذا تغيّرها |
|---|---|---|
| `plant.name`, `plant.siteId` | `HotLoop`، فارغ | اسم المصنع على الشاشات وفي الصفحات وعند المواقع الأخرى. |
| `global.timezone` | `America/New_York` | تعمل الجداول والتقارير وتبديل الورديات وفقها. يجب أن يكون اسم منطقة حقيقيًا (`America/Chicago` وليس `CST`)، لأن منطقة زمنية لا تُحمَّل توقف التشغيل بدل أن يعمل بصمت على UTC. |
| `publicUrl` | فارغ | العنوان الذي يصل به هاتف على Wi-Fi المصنع إلى HotLoop. من دونه لا يكون للإشعارات رابط للعودة ولا يحصل ntfy على زر التأكيد. |
| `safety.allowWrites` | `false` | المفتاح الرئيسي. إذا كان معطلًا فلا شيء يكتب إلى آلة، من أي مكان. فعّله بعد مراجعة النشر. |
| `safety.allowMcpWrites` | `true` | يتيح للوكلاء الكتابة عبر البوابة نفسها، مفعّل منذ 4.19.4. يتبع المفتاح الرئيسي: مع تعطيل `safety.allowWrites` لا شيء يكتب، ولا حتى الوكلاء. اضبطه على `false` فيظل الوكلاء قادرين على قراءة المصنع كله ولا يكتبون أبدًا. تضبط المخططات دائمًا رمز MCP، فلا يكون `/mcp` مفتوحًا أبدًا. |
| `database.postgresql.persistence.size` | `20Gi` | هنا يعيش تاريخك. حدّد حجمه بحسب عدد الوسوم و`historian.retentionDays` (90). |
| `logbook.retentionDays` | `90` | أيام تغيّرات حالة الكيانات التي يحتفظ بها [سجل الأحداث](/ar/iot/logbook/). `0` يحتفظ بكل شيء حتى تمتلئ وحدة التخزين، وينبّهك Gateway إلى ذلك عند البدء. |
| `secretKey.existingSecret` | فارغ | Secret تديره أنت يحمل مفتاح كلمات مرور الأجهزة. اتركه فارغًا ينشئ المخطط واحدًا. اضبطه إذا كنت تعرض المخطط بالأمر `helm template`. |
| `database.type` | `timescaledb` | على أي قاعدة بيانات يعمل التطبيق: `timescaledb` أو `postgresql` أو `sqlite`. إعداد وليس صورة أخرى. |
| `plant.latitude`, `plant.longitude` | فارغ | أين يقع المصنع، بالدرجات العشرية، ليُحسب [موضع الشمس](/ar/iot/sun/) على الصندوق. كلاهما أو لا شيء. |
| `edgePublish.queueMaxBytes` | `67108864` | حد طابور الانقطاع عند النشر إلى الأعلى عبر Sparkplug، 64 MiB. وما بعده تُهمل أقدم القراءات وتُحصى. `0` يعني بلا حد، وانقطاع طويل بما يكفي يملأ حينها وحدة التخزين. |
| `database.postgresql.enabled` | `true` | اضبطه على `false` واملأ `database.external` لاستخدام PostgreSQL الخاص بك. مع إضافة TimescaleDB تحصل على hypertable، وبدونها على تقسيم أصلي. |
| `opcuaClient.persistence.enabled` | `false` | فعّله قبل أن تضيف جهاز OPC UA مؤمَّنًا. من دونه لا يجد العميل مكانًا تنجو فيه شهاداته من إعادة التشغيل، ويرفض الجهاز الاتصال بدل أن يجعلك تعيد الموافقة على الثقة في الطرفين بعد كل إعادة نشر. |
| `ingress` | مفعّل، أي مضيف | يستجيب Ingress لأي مضيف تخدمه فئة ingress لديك. اضبط `ingress.hosts[0].host` لتثبيته على اسم واحد، أو `ingress.enabled: false` لعدم استخدامه. |

يبدأ كل وسم للقراءة فقط، وهذا يحمي آلاتك. وحتى مع تشغيل `safety.allowWrites` يبقى الوسم للقراءة فقط حتى تسلّحه وحده، وتُفحص كل قيمة مقابل نطاق الوسم وتُرفض، ولا تُقتطع أبدًا. تضم [بوابة الكتابة](/ar/gateway/write-gate/) كل فحص بالترتيب.

## ثبّت على جهاز باستخدام Podman Quadlet

استخدم Quadlet لجهاز ليس ضمن عنقود. فهو يحوّل الحاويات إلى خدمات systemd حقيقية تبدأ عند الإقلاع دون أن يسجّل أحد الدخول، وتُعاد عند توقفها، وتكتب في journal. يحتاج إلى **Podman 5.0 أو أحدث**. يأتي Debian Bookworm مع Podman 4.3 الذي لا يتضمن Quadlet، لذا ضع الجهاز منخفض التكلفة على Trixie أو أحدث. ضع وحدة تخزين قاعدة البيانات على SSD عبر USB وليس على بطاقة SD.

الوحدات في الدليل `gateway/` من مستودع HotLoop، تحت `deploy/quadlet/`. [Podman Quadlet](/ar/install/quadlet/) يشرح كل ملف.

```bash
sudo cp hotloop.network hotloop.container hotloop-db.container \
  hotloop-db.volume hotloop-data.volume /etc/containers/systemd/

openssl rand -hex 24 | sudo podman secret create hotloop-db-password -
sudo podman run --rm ghcr.io/hotloop-io/hotloop:stable gen-secret-key \
  | sudo podman secret create hotloop-secret-key -
printf '%s' 'a long admin password' \
  | sudo podman run --rm -i ghcr.io/hotloop-io/hotloop:stable hash-password \
  | sudo podman secret create hotloop-admin-password-hash -

sudo systemctl daemon-reload
sudo systemctl start hotloop.service
sudo systemctl status hotloop.service hotloop-db.service
curl -s localhost:8080/api/status
```

ثم افتح `http://<this box>:8080` وسجّل الدخول باسم `admin`. الأسرار الثلاثة هي كلمة مرور قاعدة البيانات، ومفتاح كلمات مرور الأجهزة (انسخه احتياطيًا خارج هذا الجهاز، للسبب نفسه أعلاه)، وتجزئة bcrypt لكلمة مرور المسؤول التي تحل محل كلمة المرور نفسها. تحتفظ الوحدة بسجل 90 يومًا وتتبع `:stable`.

لـ PostgreSQL العادي بدل TimescaleDB، أضف `Environment=HOTLOOP_HISTORIAN_TIMESCALE=false` إلى `hotloop.container`. لملف SQLite، استخدم الملفات في `gateway/sqlite/` ولا شيء من المجلد الأعلى، لأنها تشترك في أسماء الوحدات: `hotloop.container` و`hotloop-data.volume`، وسرّين هما `hotloop-secret-key` و`hotloop-admin-password-hash`.

فعّل مؤقّت Podman مرة واحدة لكل صندوق فيحدّث Gateway نفسه:

```bash
sudo systemctl enable --now podman-auto-update.timer
```

لا تتبع حاوية قاعدة البيانات `:stable`، لذا تختار أنت متى تتم ترقية قاعدة البيانات، ويُسترجع أي تحديث يتعذّر بدؤه. توضح صفحة [التحديثات الآمنة](/ar/install/auto-update/) ما يفعله التحديث وما لا يستطيع التراجع إلغاءه وكيف توقف التحديثات حتى تقول. هذه هي الوحدات التي شُغّلت فعلًا: بلا صلاحيات root تحت systemd، بما في ذلك تحديث يهاجر ثم يتعذّر بدؤه ويُسترجع. وقد شُغّل منذ ذلك على bare metal (2026-11-17).

## أضف جهازك الأول وشاهد الوسوم تصل

أضف جهازًا، واكتشف وسومه، وشاهدها تصل. [البروتوكولات](/ar/iot/protocols/) يبيّن إلى أي مدى اختُبر كل مشغّل، بما فيهما اللذان شُغّلا على عتاد فعلي في 2026-11-17، S7comm وEtherNet/IP. إذا شغّلته تحت EmberCORE فإن EmberCORE يجده بنفسه ويمرّره عبر العنوان داخل العنقود، دون ingress.

## استخدم Gateway مجانًا بموجب HotLoop Source License

HotLoop Gateway تحت HotLoop Source License Agreement 1.0. بموجب HotLoop Source License Agreement 1.0، استخدامه مجاني وشيفرته المصدرية متاحة. يتحول كل إصدار إلى AGPL-3.0 أو أحدث بعد أربع سنوات من صدوره. الاستخدام المنزلي والمخبري مجاني، وكذلك استخدام المدارس والمنظمات غير الربحية والجهات الحكومية لعملياتها الخاصة. راجع [صفحة الترخيص](/ar/license/) و[استخدام HotLoop في الأعمال](/ar/business/).

---
title: "ثبّت HotLoop Edge {{hotloop}} على k3s أو PC"
description: "ثبّت HotLoop Edge على k3s باستخدام Helm أو على حاسوب صناعي باستخدام Podman Quadlet، مع تشغيل خادم OPC UA ونشر Sparkplug منذ أول تشغيل."
sidebar:
  label: "التثبيت"
---

يمكنك أن تجعل Edge يقرأ آلتك في الساعة نفسها، وتبقيه طريقتان للتثبيت قيد التشغيل بعد أن يختفي الـ shell الذي بدأه. صدر HotLoop Edge لأول مرة في 4.18.10. الصورة هي `ghcr.io/hotloop-io/hotloop-edge:{{hotloop}}`، مبنية لـ amd64 وarm64 وarm/v7، والمخطط هو `hotloop-edge` في مستودع Helm نفسه مع بقية المنتجات. كلاهما يُسحب دون تسجيل دخول. أمر `podman run` البسيط طريقة سريعة للتجربة، والطريقتان أدناه هما التثبيتان اللتان تستمران في العمل.

العنقود يستخدم Helm، والحاسوب الصناعي أو الجهاز منخفض التكلفة بلا عنقود يستخدم Podman Quadlet. تختار قاعدة البيانات مرة واحدة: TimescaleDB (الافتراضي)، أو PostgreSQL العادي، أو ملف SQLite بلا أي حاوية لقاعدة بيانات.

## ثبّت على عنقود باستخدام Helm

```bash
helm repo add hotloop https://hotloop.io/hotloop
helm repo update
helm install hotloop hotloop/hotloop-edge --version {{hotloop}} \
  --namespace hotloop --create-namespace
```

سمِّ الإصدار `hotloop` مهما كان المنتج. تحمل وحدة تخزين قاعدة البيانات وSecrets وService اسم الإصدار، لذا فإبقاء الاسم هو ما يتيح للموقع الانتقال لاحقًا إلى منتج أكبر.

يؤدي هذا إلى نشر Edge مع TimescaleDB 2.30.1 على PostgreSQL 17 بجانبه، على وحدة تخزين بسعة 20 Gi، مع الاحتفاظ بسجل 90 يومًا. ينشئ المخطط كلمة مرور قاعدة البيانات ورمز MCP وكلمة مرور المسؤول في Secret الإصدار، ويعيد استخدامها في كل ترقية. وينشئ أيضًا `<release>-secret-key`، وهو المفتاح الذي يشفّر كل كلمة مرور جهاز يحتفظ بها HotLoop. هذا المفتاح جزء من بياناتك، و[صفحة تثبيت Gateway](/ar/gateway/install/#انسخ-المفتاح-احتياطيًا-قبل-أن-تحتاج-إليه) تشرح السبب وطريقة نسخه احتياطيًا. إنه المفتاح نفسه.

لاستخدام PostgreSQL العادي أو ملف SQLite، اضبط `database.type` على `postgresql` أو `sqlite` عند التثبيت. ملف SQLite كاتب واحد على قرص محلي واحد، فهو نسخة واحدة ولا يوضع أبدًا على NFS. التبديل بين قواعد البيانات لاحقًا نسخ احتياطي واستعادة، لأن القاعدة الجديدة تبدأ فارغة. [النسخ الاحتياطية](/ar/iot/backup/) فيها الاستعادة.

### سجّل الدخول وافتح الشاشة الأولى

المستخدم هو `admin`. تطبع ملاحظات التثبيت الأمر الذي يقرأ كلمة المرور من جديد:

```bash
kubectl -n hotloop get secret hotloop \
  -o jsonpath='{.data.admin-password}' | base64 -d
kubectl -n hotloop port-forward svc/hotloop 8080:8080
```

افتح `http://localhost:8080`. يبدأ كل وسم للقراءة فقط حتى يقوم أحد بتسليحه، ويبقى `safety.allowWrites` على `false` حتى تقرر أن هذا الجهاز يستطيع تحريك الآلات. تضم [بوابة الكتابة](/ar/gateway/write-gate/) كل فحص بالترتيب.

### وجّه خادم OPC UA ونشر Sparkplug نحو مصنعك

كلاهما يعمل منذ أول تثبيت. يبقى كل منهما خاملًا حتى يحصل على ما يحتاجه، لذا لا يوقف أي منهما التثبيت أو التشغيل. اضبط أيًّا منهما على `false` فلا ينشئ listener ولا Service ولا وحدة تخزين ولا Ingress.

**خادم OPC UA** مفعّل (`opcuaServer.enabled`)، على المنفذ 4840، والمصادقة مفعّلة وبه حساب دخول `opcua-reader` مولَّد يراه المسؤول في الإعدادات. اضبط `opcuaServer.endpointHost` على الاسم الذي يصل به العميل إلى الجهاز ليطابقه الشهادة. يتضمن [خادم OPC UA](/ar/edge/opc-ua-server/) نموذج الأمان، ويكتب العميل وسمًا مسلحًا عبر Safe writes.

**صحة الصندوق وتركيب المضيف.** يقدّم خادم OPC UA في المخطط أيضًا صحة هذا الصندوق نفسه (المعالج والذاكرة والقرص، والاهتزاز في الزمن الحقيقي عندما يكتب وكيل الملف) للوحة معلومات EmberNET، وينشئ تسجيل دخول للوحة يقرأ الوسوم والقيم ولا شيء غير ذلك. وهو مفعّل افتراضيًا: يركّب المخطط جذر المضيف على `/host` و`/proc` الخاص به على `/host/proc`، وكلاهما للقراءة فقط، ولا يضيف أي امتياز. العنقود الذي يفرض ملف Pod Security المقيَّد يرفض hostPath، وهناك تضبط `opcuaServer.dashboard.boxHealth.enabled: false` بلا جهاز ولا تركيبات، أو `opcuaServer.dashboard.boxHealth.hostMount: false` للإبقاء على الجهاز مع وسم قراءتي القرص والمعالج بأنهما سيئتان وبيان ما يجب تركيبه. [خادم OPC UA](/ar/edge/opc-ua-server/#صحة-الجهاز-للوحة-تحكم-embernet) فيه الباقي.

**نشر Sparkplug** مفعّل (`edgePublish.enabled`) وينتظر وجهة. اضبط `edgePublish.broker` و`edgePublish.group`، أو دع مسؤولًا يُدخلهما في الإعدادات تحت "أين تذهب الإنذارات والقراءات" (وما حُفظ هناك مقدَّم على القيم، ويلتقطه ناشر الحافة عند إعادة التشغيل التالية). واضبط `edgePublish.node` أيضًا وإلا فمعرّف العقدة هو اسم الإصدار. يعيش طابور الإعادة على وحدة تخزين حجمها 1 Gi، والقيمة الافتراضية لـ `edgePublish.queueMaxBytes` هي 64 MiB (نحو 248,000 قراءة: نحو دقيقتين عند 2,000 قراءة في الثانية، بنحو 240 بايتًا للقراءة)، وبعد ذلك تُسقَط أقدم القراءات وتُحصى. و`0` يعني دون حد، وانقطاع طويل بما يكفي يملأ وحدة التخزين حينها. يحتاج نشر الحافة إلى `replicaCount` يساوي 1، ويرفض الـ chart الإخراج بخلاف ذلك. يتضمن [نشر الحافة وstore-and-forward](/ar/edge/edge-publish/) ما يفعله عند انقطاع الوصلة الصاعدة.

### اضبط هذه القيم قبل أن يعتمد مصنع حقيقي على Edge

| القيمة | الافتراضي | لماذا تغيّرها |
|---|---|---|
| `plant.name`, `plant.siteId` | `HotLoop`، فارغ | اسم المصنع على الشاشات وفي الصفحات وعند المواقع الأخرى. |
| `global.timezone` | `America/New_York` | تعمل الجداول وتبديلات الورديات وفقه. يجب أن يكون اسم منطقة زمنية حقيقيًا. |
| `publicUrl` | فارغ | العنوان الذي يصل به هاتف على Wi-Fi المصنع إلى HotLoop. من دونه لا يكون للإشعارات رابط للعودة. |
| `safety.allowWrites` | `false` | المفتاح الرئيسي. وهو مغلق لا يُكتب شيء إلى آلة، من أي مكان. |
| `historian.retentionDays` | `90` | عدد أيام السجل المحفوظة. |
| `database.postgresql.persistence.size` | `20Gi` | هنا يعيش سجلك. حدّد حجمه وفق عدد الوسوم ومدة الاحتفاظ أعلاه. |
| `opcuaClient.persistence.enabled` | `false` | فعّله قبل إضافة جهاز OPC UA مؤمَّن، لتبقى شهادات العميل بعد إعادة التشغيل. |
| `secretKey.existingSecret` | فارغ | Secret تديره بنفسك يحتوي مفتاح كلمات مرور الأجهزة. اضبطه إذا كنت تولّد المخطط بـ `helm template`. |

## ثبّت على حاسوب باستخدام Podman Quadlet

يحوّل Quadlet الحاويات إلى خدمات systemd حقيقية. تبدأ عند الإقلاع دون أن يسجّل أحد الدخول، وتُعاد عند توقفها، وتكتب في journal. يحتاج إلى **Podman 5.0 أو أحدث**. يأتي Debian Bookworm مع Podman 4.3 الذي لا يتضمن Quadlet، لذا ضع الجهاز منخفض التكلفة على Trixie أو أحدث. ضع وحدة تخزين قاعدة البيانات على SSD عبر USB وليس على بطاقة SD.

الوحدات في المجلد `edge/` من مستودع HotLoop، تحت `deploy/quadlet/`، ولها الأسماء نفسها كوحدات IoT وGateway. [Podman Quadlet](/ar/install/quadlet/) يشرح كل ملف.

```bash
sudo cp hotloop.network hotloop.container hotloop-db.container \
  hotloop-db.volume hotloop-data.volume /etc/containers/systemd/

openssl rand -hex 24 | sudo podman secret create hotloop-db-password -
sudo podman run --rm ghcr.io/hotloop-io/hotloop-edge:stable gen-secret-key \
  | sudo podman secret create hotloop-secret-key -
printf '%s' 'a long admin password' \
  | sudo podman run --rm -i ghcr.io/hotloop-io/hotloop-edge:stable hash-password \
  | sudo podman secret create hotloop-admin-password-hash -

sudo systemctl daemon-reload
sudo systemctl start hotloop.service
sudo systemctl status hotloop.service hotloop-db.service
curl -s localhost:8080/api/status
```

ثم افتح `http://<this box>:8080` وسجّل الدخول باسم `admin`. احتفظ بنسخة من المفتاح خارج هذا الجهاز، فمع المفتاح لن تحتاج إلى إعادة كتابة كلمة مرور أي جهاز.

تنشر الوحدة المنفذ 8080. يعمل خادم OPC UA (4840) ووسيط MQTT المضمّن (1883) داخل الحاوية، ويصل سطر `PublishPort=` في `hotloop.container` إلى أيٍّ منهما من خارج الجهاز. تحتفظ وحدة Quadlet بسجل 90 يومًا افتراضيًا، مثل المخطط.

لـ PostgreSQL العادي، خذ وحدة TimescaleDB وأضف `Environment=HOTLOOP_HISTORIAN_TIMESCALE=false` إلى `hotloop.container`. لملف SQLite، استخدم الملفات في `edge/sqlite/` ولا شيء من المجلد الأعلى، لأنها تشترك في أسماء الوحدات: `hotloop.container` و`hotloop-data.volume` وسرّين هما `hotloop-secret-key` و`hotloop-admin-password-hash`.

تتبع الوحدة `:stable`، ويحرّكها Podman عندما يعمل المؤقت:

```bash
sudo systemctl enable --now podman-auto-update.timer
```

تهاجر الصورة الجديدة قاعدة البيانات أثناء تشغيلها، وإذا تعذّر تشغيلها يعيد Podman السابقة. لا تتبع حاوية قاعدة البيانات `:stable`، لذا تختار أنت متى تتم ترقية قاعدة البيانات. توضح صفحة [التحديثات الآمنة](/ar/install/auto-update/) ما يفعله التحديث وما لا يستطيع التراجع إلغاءه وكيف توقف التحديثات حتى تقول. خذ نسخة احتياطية قبل تشغيل التحديثات.

## انتقل إلى منتج أكبر دون أن تفقد السجل

الانتقال من IoT إلى Edge ثم إلى Gateway يحتفظ بكل جهاز ووسم وكيان وأتمتة وإنذار ومستخدم وكل ساعة من السجل. على Quadlet يعني نسخ `hotloop.container` و`hotloop-db.container` من المنتج الأكبر فوق ملفاتك، وتضم [تشكيلة المنتجات](/ar/products/) صيغة Helm. جرى تنفيذ الانتقال على Quadlet، من IoT إلى Edge إلى Gateway على وحدة تخزين واحدة لقاعدة البيانات، وبصيغة `helm upgrade` على عنقود حقيقي. خذ نسخة احتياطية أولًا، وأبقِ الجهاز على منتجه بعد الانتقال.

## مُجرَّب تحت systemd وعلى عتاد حقيقي

شُغّلت وحدات Quadlet الخاصة بـ Edge تحت systemd بلا صلاحيات root، بما في ذلك تحديث يهاجر ولا يستطيع البدء ويُسترجع. وشُغّل جهاز حقيقي منخفض التكلفة تحت systemd بصلاحية root وصور arm بحجم 32 بت على عتاد حقيقي، على bare metal (2026-11-17).

## استخدم Edge مجانًا بموجب HotLoop Source License

HotLoop Edge تحت HotLoop Source License Agreement 1.0. بموجب HotLoop Source License Agreement 1.0، استخدامه مجاني وشيفرته المصدرية متاحة. يتحول كل إصدار إلى AGPL-3.0 أو أحدث بعد أربع سنوات من صدوره. الاستخدام المنزلي والمخبري مجاني، وكذلك استخدام المدارس والمنظمات غير الربحية والجهات الحكومية لعملياتها الخاصة. راجع [صفحة الترخيص](/ar/license/) و[استخدام HotLoop في الأعمال](/ar/business/).

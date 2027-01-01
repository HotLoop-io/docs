---
title: "ثبّت HotLoop Relay بـ Helm أو Quadlet"
description: "شغّل HotLoop Relay على عنقود بـ Helm، أو على جهاز منخفض التكلفة أو حاسوب صناعي بـ Podman Quadlet، مع ملفات الوحدات مرفقة."
sidebar:
  label: "التثبيت"
---

طريقتان للتثبيت تُبقيان قراءات آلتك تُمرَّر حين ينقطع الرابط. يعمل HotLoop Relay من مخطط Helm على عنقود أو من وحدة Podman Quadlet على جهاز ليس ضمن عنقود. يبدأ كلاهما عند الإقلاع ويُعاد تشغيله حين يتوقف. أمر `podman run` المجرد من جلسة SSH طريقة سريعة لتجربة Relay. تذهب الحاوية مع الجلسة حين يسجّل أحدهم الخروج، ويبقى في المؤرشف ثقب لا يلاحظه أحد، لذا استخدم Helm أو Quadlet لأي Relay يهمك.

أيًّا كانت الطريقة التي تختارها، يحتاج Relay إلى أمرين: وسيط ينشر إليه ومعرّف مجموعة Sparkplug. تُسحب الصورة دون تسجيل دخول.

## رقِّ Edge Relay موجودًا في مكانه

أصبح Edge Relay الآن HotLoop Relay. التثبيت العامل يواصل العمل. الصورة `ghcr.io/hotloop-io/hotloop-edge-relay` هي الصورة نفسها، بما فيها `:stable`. رقِّ إصدار Helm موجودًا بالمخطط `hotloop-edge-relay`، ليبقى محدِّد الـ pod كما هو. التثبيت الجديد يستخدم `hotloop-relay`. الملف الثنائي `/edge-relay` هو الملف نفسه `/relay`. يُقرأ `HOTLOOP_EDGE_RELAY_*` حين لا يكون `HOTLOOP_RELAY_*` مضبوطًا. لا يزال ملف Quadlet `edge-relay.container` يثبّت `edge-relay.service`. ثبّت أحد الملفين فقط، `edge-relay.container` أو `relay.container`. موضوع الإعداد `hotloop/edge-relay-config/<group>/<node>` لم يتغير.

:::note[إن كنت قادمًا من 4.17.0 أو 4.16.0]
رقِّ المخطط بـ `--reset-then-reuse-values`، ويأخذ مستخدمو Quadlet `relay.container` الجديد الذي يتبع `:stable` بدل تثبيت إصدار. تضم [الترقية من 4.18.10](/ar/gateway/upgrading/#quadlet-وrelay) الجزء الخاص بـ Relay.
:::

## صِف أجهزتك ووسومك في ملف أجهزة واحد

تقرأ الطريقتان الوثيقة نفسها: الأجهزة المطلوب استطلاعها والوسوم المطلوب قراءتها منها.

```json
{
  "devices": [
    {
      "id": "press-01",
      "name": "Press 1",
      "protocol": "opcua",
      "address": "opc.tcp://press-01.local:4840",
      "enabled": true,
      "pollIntervalMs": 1000
    }
  ],
  "tags": [
    {
      "deviceId": "press-01",
      "name": "Zone1_Temp",
      "address": "ns=2;s=Zone1.Temp",
      "dataType": "float",
      "enabled": true
    }
  ]
}
```

هذه هي أشكال الأجهزة والوسوم نفسها التي يقبلها API الخاص بـ Gateway، وتُفحص بالقواعد نفسها: يحتاج الجهاز إلى بروتوكول يعرفه HotLoop، ويحتاج الوسم إلى جهاز موجود. وفوق ذلك يلتقط Relay الخطأين اللذين يرتكبهما ملف محرَّر يدويًّا وكانت قاعدة البيانات ستلتقطهما. يرفض معرّف جهاز مُعلَنًا مرتين ووسمًا يشير إلى جهاز لم يُعلَن قط.

يقرأ Relay الملف المحلي عند البدء ومرة أخرى حين يُمسح دفع، لذا أعد تشغيل Relay بعد تغييره. ملف الأجهزة المدفوع من Gateway هو الذي يُطبَّق مباشرة، وتكون له الأفضلية على الملف المحلي ما دام موجودًا.

ويمكن أن يحمل الملف أيضًا قائمة `discovery` بوسطاء MQTT الذين يستمع إليهم Relay لاكتشاف الأجهزة التي تعلن عن نفسها، للقراءة فقط. تضم [المرجع](/ar/relay/reference/) الصيغة.

قد تحتوي كتلة `config` في الجهاز على بيانات اعتماد، مثل `username` و`password` لـ OPC UA. تقع في ذلك الملف في صورة واضحة، وليس لدى Relay أي API يخفيها خلفه، لذا يهم مكان الملف. تغطي الطريقتان أدناه ذلك.

## ثبّت على عنقود بـ Helm

```bash
helm repo add hotloop https://hotloop.io/hotloop
helm repo update
helm install press-line-3 hotloop/hotloop-relay \
  --version {{hotloop}} --namespace hotloop --create-namespace \
  --set edgePublish.broker=tcp://gateway.plant.local:1883 \
  --set edgePublish.group=Plant1 \
  --set edgePublish.node=press-line-3 \
  -f devices.yaml
```

اضبط `edgePublish.broker` و`edgePublish.group`، لأن المخطط يرفض التوليد بدونهما. واضبط `edgePublish.node` أيضًا. إذا تُرك فارغًا فهو اسم مضيف الـ pod، وينال pod الخاص بـ Deployment اسمًا جديدًا في كل مرة يُستبدل. بعد تفريغ العقدة التالي سيرى أسطول أجهزة Gateway وكل مضيف Sparkplug في المنبع عقدة حافة جديدة تمامًا، وستظهر التي سجّلتها غير متصلة.

كلمة مرور الوسيط: ضعها في `edgePublish.password`، أو سمِّ Secret فيه مفتاح `password` في `edgePublish.existingSecret`. فعّل `edgePublish.tls` إن كان الوسيط يتحدث TLS.

يحمل `devices.yaml` القائمتين نفسيهما كما في ملف الأجهزة، تحت `devices:` و`tags:`:

```yaml
devices:
  - id: press-01
    name: Press 1
    protocol: opcua
    address: "opc.tcp://press-01.local:4840"
    enabled: true
    pollIntervalMs: 1000
tags:
  - deviceId: press-01
    name: Zone1_Temp
    address: "ns=2;s=Zone1.Temp"
    dataType: float
    enabled: true
```

تنتهي هذه في ConfigMap وفي سجل إصدار Helm. يستطيع أي شخص يقرأ ConfigMaps في الـ namespace أن يقرأها. إذا حمل جهاز كلمة مرور، فضع ملف الأجهزة كله في Secret تحت المفتاح `devices.json` وسمِّه. يُركَّب الـ Secret بدل ConfigMap، ويُتجاهل `devices` و`tags`:

```bash
kubectl -n hotloop create secret generic press-devices --from-file=devices.json
helm upgrade press-line-3 hotloop/hotloop-relay --version {{hotloop}} \
  --reset-then-reuse-values --set devicesSecret=press-devices
```

استخدم `--reset-then-reuse-values` وتجنّب `--reuse-values`. يعيد الأخير تشغيل القيم التي لدى الإصدار أصلًا ويتخطى أي قيمة افتراضية أضافها مخطط أحدث. وعلى Relay مثبّت على 4.16.0 يُسقط `pushedDevicesFile`، فيعود الدفع إلى الموت على التركيب للقراءة فقط، ولا يفشل شيء ليخبرك.

ثم تحذّر ملاحظات التثبيت من أنه لم تُضبط أي أجهزة، لأنها تعدّ قائمة `devices` في المخطط التي تركتها فارغة. تحقق من `/status` بدلًا من ذلك:

```bash
kubectl -n hotloop logs deploy/press-line-3
kubectl -n hotloop port-forward svc/press-line-3 8081:8081
curl localhost:8081/status
```

### طابور التوجيه ووحدة تخزينه

يعيش طابور التمرير على PVC خاص به، 256Mi افتراضيًا (`persistence.size`)، فتنجو القراءات المخزَّنة مؤقتًا حين ينتقل الـ pod. وتحتفظ وحدة التخزين نفسها بشهادة عميل OPC UA ومخزن الثقة الخاص بها في `/data/opcua-client-pki`. فيثق الخادم المؤمَّن بـ Relay مرة واحدة وليس بعد كل إعادة تشغيل.

`edgePublish.queueMaxBytes` هو 64 MiB افتراضيًا (`67108864`)، وكان من قبل `0`، أي بلا حد. فوق الحد تُسقَط أقدم القراءات وتُحصى. هذا نحو 248,000 قراءة، أي نحو دقيقتين عند 2,000 قراءة في الثانية، لذا قدّره من معدلك أنت، نحو 240 بايت للقراءة بأسماء وسوم قصيرة (قيست على الطابور نفسه في Edge 4.21.1)، وأبقِه دون `persistence.size` بهامش مريح. اضبطه على `0` فيعود بلا حد: انقطاع وسيط طويل بما يكفي يملأ وحدة التخزين بدل إسقاط القراءات القديمة، ووحدة تخزين ممتلئة انقطاع ثانٍ فوق الأول، وتذكر ملاحظات التثبيت ذلك. يحتفظ Relay المرقّى بـ `--reuse-values` بما كان لديه.

يمكنك التشغيل بـ `persistence.enabled=false` منذ 4.17.0 (في 4.16.0 كان يقتل Relay عند الإقلاع). يستخدم Relay حينئذ emptyDir في `/data` محدودًا بـ `persistence.size`. كل استبدال للـ pod يفقد طابور التمرير وكل قراءة مخزَّنة فيه. تفريغ العقدة والإخلاء و`kubectl delete pod` و`helm upgrade` الذي يدوّر الـ pod كلها تستبدله. ويفقد البديل أيضًا أي ملف أجهزة مدفوع، فيعود Relay إلى `devices` في المخطط، ويفقد شهادة عميل OPC UA، فيعيد كل خادم مؤمَّن الوثوق بـ Relay من الصفر. تطبع ملاحظات التثبيت ذلك التحذير. هذا يناسب تجربة، أما Relay الذي تهمّ قراءاته فيحتفظ بـ PVC.

يعيش ملف الأجهزة المدفوع على وحدة التخزين نفسها، في `/data/pushed-devices.json` (`pushedDevicesFile` في قيم المخطط). وله الأفضلية على `devices` في المخطط ما دام موجودًا، عبر إعادة التشغيل وإعادة الجدولة و`helm upgrade` الذي يغيّر `devices`. يسجّل Relay الملف الذي أقلع منه. للعودة إلى قائمة المخطط، امسح الدفع بـ `DELETE /api/fleet/{id}/config` على Gateway بينما Relay متصل، فيتحول فورًا إلى قائمة المخطط. ويُطبَّق الدفع أيضًا مباشرة دون إعادة تشغيل.

## ثبّت على جهاز بـ Podman Quadlet

استخدم Quadlet على جهاز منخفض التكلفة أو حاسوب صناعي خارج أي عنقود. يحوّل الحاوية إلى خدمة systemd حقيقية. تبدأ الخدمة عند الإقلاع دون أن يسجّل أحد الدخول، وتُعاد عند توقفها، وتكتب في journal. شُغّلت هذه الوحدة على Podman 4.9.3، وفُحصت مفاتيحها بالملف الثنائي `quadlet` الخاص بـ Podman 5.8.6. يأتي Debian Bookworm مع Podman 4.3 الذي لا يتضمن Quadlet، لذا استخدم Trixie أو أحدث.

الوحدة ووحدة بياناتها في `deploy/quadlet/` في مستودع HotLoop، بجانب `devices.example.json`. أنشئ المجلدات أولًا:

```bash
sudo mkdir -p /etc/containers/systemd /etc/relay
```

احفظ هذا باسم `/etc/containers/systemd/relay.container`، وغيّر الوسيط والمجموعة والعقدة لهذا الجهاز:

```ini
[Unit]
Description=HotLoop Relay
Documentation=https://hotloop.io/docs/relay/reference/
After=network-online.target
Wants=network-online.target

[Container]
# Every box tracks :stable, so this line never needs editing.
Image=ghcr.io/hotloop-io/hotloop-relay:stable
AutoUpdate=registry
ContainerName=relay

# The image has no shell or curl, so the binary asks itself. A JSON array,
# not a string, because a string runs through /bin/sh -c and there isn't one.
HealthCmd=["/relay", "--healthcheck"]
HealthInterval=10s
HealthRetries=3
HealthStartPeriod=20s
Notify=healthy
# Podman 4.9 reads Notify=healthy as plain true. Without this line a broken
# release is not rolled back there.
PodmanArgs=--sdnotify=healthy

# The image digest, written by the ExecStartPre below, for the Gateway's fleet list.
EnvironmentFile=/run/relay/relay.env

Environment=HOTLOOP_EDGE_PUBLISH_BROKER=tcp://gateway.example.local:1883
Environment=HOTLOOP_EDGE_PUBLISH_GROUP=Plant1
Environment=HOTLOOP_EDGE_PUBLISH_NODE=press-line-3
# The outage queue's limit, 64 MiB.
Environment=HOTLOOP_EDGE_PUBLISH_QUEUE_MAX_BYTES=67108864
Environment=HOTLOOP_RELAY_DEVICES_FILE=/etc/relay/devices.json
# Where a pushed device file lands, instead of failing on the read-only
# mount below. It wins over the file above for as long as it exists.
Environment=HOTLOOP_RELAY_PUSHED_FILE=/data/pushed-devices.json
Environment=HOTLOOP_LOG_LEVEL=info

# Delete this line if the broker takes anonymous connections.
Secret=relay-broker-password,type=env,target=HOTLOOP_EDGE_PUBLISH_PASSWORD

Volume=/etc/relay/devices.json:/etc/relay/devices.json:ro,Z
Volume=relay-data.volume:/data

# Only reachable from this host, so /status needs no auth.
PublishPort=127.0.0.1:8081:8081

User=65532:65532
ReadOnly=true
Tmpfs=/tmp
NoNewPrivileges=true
DropCapability=all

[Service]
Restart=always
RestartSec=5
# Exit status 75 is a relay stopping because an operator approved an update.
SuccessExitStatus=75

RuntimeDirectory=relay
ExecStartPre=/bin/sh -c '/usr/bin/podman image exists ghcr.io/hotloop-io/hotloop-relay:stable || /usr/bin/podman pull ghcr.io/hotloop-io/hotloop-relay:stable'
ExecStartPre=/bin/sh -c 'echo HOTLOOP_IMAGE_DIGEST=$$(/usr/bin/podman image inspect --format "{{.Digest}}" ghcr.io/hotloop-io/hotloop-relay:stable) > /run/relay/relay.env'

# A bad image fails three healthchecks in about a minute, and then it is rolled back.
TimeoutStartSec=120

[Install]
WantedBy=multi-user.target
```

واحفظ هذا باسم `/etc/containers/systemd/relay-data.volume`. يحتفظ بطابور التوجيه وأي ملف أجهزة مدفوع. هي وحدة تخزين مسمّاة لتبقى بعد `podman system prune`، ولتطابق ملكيتها مستخدم الحاوية غير الجذر دون chown:

```ini
[Volume]
```

ضع ملف الأجهزة في `/etc/relay/devices.json`، ثم:

```bash
printf '%s' 'your-broker-password' | \
  sudo podman secret create relay-broker-password -
sudo systemctl daemon-reload
sudo systemctl start relay.service
sudo systemctl status relay.service
curl localhost:8081/status
```

إذا كان وسيطك يقبل الاتصالات المجهولة، فتخطَّ السر واحذف سطر `Secret=`، وهو يناسب شبكة OT معزولة. `:Z` على تركيب ملف الأجهزة مخصص لـ SELinux، ولا ضرر منه على توزيعة ليس فيها.

لتغيير الأجهزة من الجهاز نفسه، حرّر الملف ونفّذ `sudo systemctl restart relay.service`. ملف الأجهزة المدفوع من Gateway لا يحتاج إلى شيء من ذلك، لأنه يُطبَّق مباشرة. وما دام هناك دفع قائم فهو ما يشغّله Relay ويقلع منه، لذا تسري تعديلاتك على الملف المحلي بعد أن تمسح الدفع بـ `DELETE /api/fleet/{id}/config` على Gateway. حين يبدو أن شيئًا خاطئ، نفّذ `sudo journalctl -u relay.service` قبل أي شيء. يذكر Relay أي ملف يعمل عليه، ولماذا رفض ملف أجهزة أو دفعًا، وقراءة ذلك أسرع من الشك في JSON الخاص بك.

### دع Podman يحدّث Relay ويتراجع عن صورة سيئة

تتبع الوحدة `:stable`، ويحرّكها Podman متى كان مؤقّته مفعّلًا:

```bash
sudo systemctl enable --now podman-auto-update.timer
```

حين يُطلق المؤقت، يسحب Podman `:stable`، وإذا تغيّر الملخص يعيد تشغيل الوحدة على الصورة الجديدة. لا تُعد الوحدة قائمة حتى ينجح فحص الصحة الخاص بـ Relay، لذا إن لم تنجح الصورة الجديدة أبدًا يعيد Podman السابقة ويشغّلها. الإصدار الذي لا يستطيع البدء يكلّف بضع دقائق على جهاز واحد، ولا يبقى Relay متوقفًا. يعيش طابور التمرير وملف الأجهزة المدفوع على وحدة تخزين البيانات التي لا تمسها الصورة الجديدة. تعرض قائمة أسطول الأجهزة في Gateway إصدار كل Relay وملخص صورته وتسجّل سطرًا حين يتغير أحدها.

يحدّث Podman كل حاوية موسومة على الجهاز حين يعمل، وليس هذه وحدها. والموقع الذي يريد أن يقرر إنسان متى لديه خياران اختياريان، كلاهما في `deploy/quadlet/`. `relay-hold.conf` يحتجز التحديثات حتى يوافق عليها مسؤول على Gateway بـ `POST /api/fleet/{id}/update`، ويحتاج إلى إيقاف المؤقت للجهاز كله. و`update-window.conf` يسمح للمؤقت بالإطلاق داخل نافذة فقط، مثل الأحد عند 03:00. يسرد Gateway ما يشغّله كل Relay الآن. شُغّل الاحتجاز بتحديث حقيقي احتُجز 30 ثانية ثم قُبل بالموافقة، وتضم صفحة المرجع [تحديث Relay](/ar/relay/reference/#تحديث-relay) كل ما يفعله وما لا يستطيعه.

## أدِر كل Relay من Gateway واحد

إدارة أسطول الأجهزة مفعّلة افتراضيًا في Gateway. بدون `HOTLOOP_FLEET_BROKER` يستمع على الوسيط المضمّن في Gateway نفسه، لذا يظهر Relay موجَّه إلى Gateway دون أي إعداد. لاستخدام وسيط آخر، وجِّه `HOTLOOP_FLEET_BROKER` إلى الوسيط الذي تنشر إليه الـ Relay، مع `HOTLOOP_FLEET_USER` و`HOTLOOP_FLEET_PASSWORD` و`HOTLOOP_FLEET_TLS` إن لزم. لا يحمل مخطط Gateway قيمًا خاصة بالأسطول، لذا تذهب في `extraEnv` الخاص به:

```yaml
extraEnv:
  - name: HOTLOOP_FLEET_ENABLED
    value: "true"
  - name: HOTLOOP_FLEET_BROKER
    value: tcp://gateway.plant.local:1883
```

ثم سجّل كل Relay بمجموعته وعقدته. يصبح الـ Relay الذي يظهر على الوسيط عضوًا في الأسطول حين تسجّله. أرسل هذا بـ `POST` إلى `/api/fleet` بوصفك مستخدمًا يملك `fleet.write`:

```json
{
  "id": "press-line-3",
  "name": "Press line 3",
  "group": "Plant1",
  "nodeId": "press-line-3",
  "statusUrl": "http://press-line-3.hotloop.svc:8081"
}
```

`statusUrl` اختياري. بدونه يعرف Gateway الاتصال وعدمه من births وdeaths. ومعه يستطلع Gateway أيضًا `/status` الخاص بـ Relay لمعرفة عمق الطابور وعدد الأجهزة. يظهر Relay لا يصل إليه غير قابل للوصول، وليس صفرًا سليمًا أبدًا. تنشر وحدة Quadlet أعلاه المنفذ 8081 على `127.0.0.1`. غيّر `PublishPort=` ليصل Gateway على جهاز آخر إلى `/status`، وعندها يصل إليه أيضًا كل من على تلك الشبكة.

ومن ذلك الحين يتتبع Gateway الـ Relay. يستطيع أن يرسل `POST /api/fleet/{id}/rebirth` أو `POST /api/fleet/{id}/restart` أو `POST /api/fleet/{id}/update` أو `POST /api/fleet/{id}/config`. والأخير هو الدفع، المتاح منذ 4.17.0 والمطبَّق مباشرة منذ 4.18.10. يمسح `DELETE /api/fleet/{id}/config` دفعًا، فيعود Relay فورًا إلى ملفه المحلي. تدير كل ذلك عبر API وMCP. قبل أن تعتمد على أي منه، أحكم ACL الوسيط بحيث لا ينشر الأوامر وملفات الأجهزة إلا Gateway. توضح [النظرة العامة](/ar/relay/overview/#من-يحق-له-أن-يأمره) السبب.

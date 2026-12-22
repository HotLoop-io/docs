---
title: "تثبيت Relay بـ Helm أو Quadlet"
description: "شغّل HotLoop Relay على عنقود بـHelm، أو على صندوق منخفض التكلفة أو حاسوب صناعي كخدمة systemd بـPodman Quadlet. ملفات الوحدة كاملة هنا."
sidebar:
  label: "التثبيت"
---

## ترقية Edge Relay يعمل الآن

Edge Relay أصبح HotLoop Relay. التثبيت الذي يعمل الآن يستمر في العمل. الصورة `ghcr.io/hotloop-io/hotloop-edge-relay` هي الصورة نفسها، بما في ذلك `:stable`. رقِّ إصدار Helm القائم بمخطط `hotloop-edge-relay` حتى يبقى محدد الـpod كما هو. التثبيت الجديد يستخدم `hotloop-relay`. `/edge-relay` هو الملف الثنائي نفسه لـ`/relay`، ويُقرأ `HOTLOOP_EDGE_RELAY_*` عندما لا يكون متغير `HOTLOOP_RELAY_*` المقابل مضبوطًا. ملف Quadlet `edge-relay.container` ما زال يثبت `edge-relay.service`. لا تثبته إلى جانب `relay.container`. موضوع الإعداد `hotloop/edge-relay-config/<group>/<node>` لم يتغير.

هناك طريقتان مدعومتان، كلتاهما حاويات، وكلتاهما تبدآن عند الإقلاع وتعيدان التشغيل حين تموتان: مخطط Helm على عنقود، ووحدة Podman Quadlet على جهاز ليس في عنقود. أمر `podman run` المجرد من جلسة SSH ليس واحدًا منهما. هكذا يتوقف جهاز edge عن التوجيه بصمت في أول مرة يخرج فيها أحد من الجلسة وتذهب الحاوية معه، ولا ينتبه أحد حتى يصبح في السجل التاريخي ثقب. وليس هناك مسار Docker أيضًا.

أيًّا كانت الطريقة، يحتاج المرحّل إلى شيئين: وسيط ينشر إليه ومعرّف مجموعة Sparkplug. تُسحب الصورة دون تسجيل دخول.

:::note[إن كنت قادمًا من 4.17.0 أو 4.16.0]
ابتداءً من 4.17.0، رقِّ الـ chart بـ`--reset-then-reuse-values`، ويأخذ مستخدمو Quadlet ملف `relay.container` الجديد الذي يتبع `:stable` بدل تثبيت 4.17.0. [الترقية من 4.17.0](/ar/gateway/upgrading/#relay-وquadlet) فيها جزء المرحّل. لم يكن مرحّل 4.16.0 قادرًا على استقبال ملف أجهزة مدفوع في أي من التثبيتين أدناه: كان الدفع يموت على نقطة تركيب للقراءة فقط بينما يقول Gateway `config pushed`، وكان `persistence.enabled=false` لا يقلع أصلًا. أصلح 4.17.0 الأمرين، وفي [الترقية من 4.16.0](/ar/gateway/upgrading/#relay) ذلك الجزء، بما في ذلك الدفع القديم الذي قد يعيده الوسيط عند أول إقلاع.
:::

## ملف الأجهزة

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

هذه هي صيغ الجهاز والوسم نفسها التي يقبلها API الخاص بـGateway، وتُفحص بالقواعد نفسها: يحتاج الجهاز إلى بروتوكول يعرفه HotLoop، ويحتاج الوسم إلى جهاز موجود. وفوق ذلك يرفض المرحّل معرّف جهاز مُعلَن مرتين ووسمًا يشير إلى جهاز لم يُعلَن قط، وهما الخطآن اللذان يرتكبهما ملف حُرِّر يدويًا وكانت قاعدة البيانات ستلتقطهما عنك.

يُقرأ الملف المحلي عند البدء، ومرة أخرى حين يُمحى دفع. عدّله وأعد تشغيل المرحّل. هو غير مراقَب،. ملف الأجهزة المدفوع من Gateway هو الذي يُطبَّق مباشرة، وتكون له الغلبة على هذا الملف ما دام موجودًا.

يمكن أن يحمل الملف أيضًا قائمة `discovery` بوسطاء MQTT يستمع إليهم المرحّل بحثًا عن أجهزة تعلن عن نفسها، للقراءة فقط. [المرجع](/ar/relay/reference/) فيه الصيغة.

قد تحتوي كتلة `config` الخاصة بجهاز على بيانات اعتماد، مثل `username` و`password` في OPC UA. تقع في ذلك الملف بنص صريح، وليس لدى المرحّل API يخفيها خلفه، فمكان الملف مهم. المساران أدناه يغطيان ذلك.

## Helm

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

`edgePublish.broker` و`edgePublish.group` مطلوبان، ويرفض الـ chart التصيير بدونهما. اضبط `edgePublish.node` أيضًا. إن تُرك فارغًا فهو اسم المضيف للـ pod، ويحصل pod الـ Deployment على اسم جديد في كل مرة يُستبدل. بعد استنزاف العقدة التالي، يرى أسطول Gateway وكل مضيف Sparkplug في أعلى السلسلة عقدة edge جديدة تمامًا، ويظهر الذي سجلته غير متصل.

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

تنتهي هذه في ConfigMap وفي سجل إصدار Helm، ويستطيع قراءتها كل من يقرأ ConfigMaps في الـ namespace. إن كان لجهاز كلمة مرور، فضع ملف الأجهزة كله في Secret تحت المفتاح `devices.json` وسمِّه بدلًا من ذلك. يُركَّب الـ Secret بدل ConfigMap، ويُتجاهل `devices` و`tags`:

```bash
kubectl -n hotloop create secret generic press-devices --from-file=devices.json
helm upgrade press-line-3 hotloop/hotloop-relay --version {{hotloop}} \
  --reset-then-reuse-values --set devicesSecret=press-devices
```

`--reset-then-reuse-values`، لا `--reuse-values`. العادي يعيد تشغيل القيم التي يملكها الإصدار أصلًا ويتخطى أي افتراضي أضافه chart أحدث. شغّله على مرحّل مثبَّت بـ4.16.0 فيفقد `pushedDevicesFile`، فيعود الدفع إلى الموت على نقطة التركيب للقراءة فقط، ولا يفشل شيء لينبّهك.

ستحذّر ملاحظات التثبيت عندها من أنه لا توجد أجهزة مضبوطة. هي تعدّ قائمة `devices` في الـ chart، التي تركتها فارغة. افحص `/status` بدلًا من ذلك:

```bash
kubectl -n hotloop logs deploy/press-line-3
kubectl -n hotloop port-forward svc/press-line-3 8081:8081
curl localhost:8081/status
```

### طابور التوجيه ووحدة تخزينه

يعيش طابور التوجيه على PVC خاص به، 256Mi افتراضيًا (`persistence.size`)، فتبقى القراءات المخزَّنة مؤقتًا حين ينتقل الـ pod. وتحفظ وحدة التخزين نفسها شهادة عميل OPC UA ومخزن الثقة الخاص بها في `/data/opcua-client-pki`، فيثق الخادم المؤمَّن بالمرحّل مرة واحدة، لا بعد كل إعادة تشغيل.

`edgePublish.queueMaxBytes` هو 64 MiB افتراضيًا (`67108864`)، بعد أن كان `0`، أي بلا حد. بعد بلوغ السقف تُسقَط أقدم القراءات وتُحسب. هذا نحو 248,000 قراءة، نحو دقيقتين عند 2,000 قراءة في الثانية، فحدّد الحجم بحسب معدلك أنت، نحو 240 بايتًا للقراءة مع أسماء وسوم قصيرة (مقيسة على الطابور نفسه في Edge 4.21.1)، وأبقِه أقل من `persistence.size` بهامش مريح. اضبطه على `0` فيعود بلا حد: انقطاع وسيط طويل بما يكفي يملأ وحدة التخزين بدل إسقاط القراءات القديمة، ووحدة تخزين ممتلئة انقطاع ثانٍ فوق الأول، وتقول ملاحظات التثبيت ذلك. المرحّل المرقّى بـ`--reuse-values` يحتفظ بما كان لديه.

يقلع `persistence.enabled=false` منذ 4.17.0 (في 4.16.0 كان يقتل المرحّل عند الإقلاع)، مع emptyDir في `/data` محدود بـ`persistence.size`. اعرف ما يكلّفه قبل أن تختاره: في كل مرة يُستبدل الـ pod (استنزاف عقدة، أو إخلاء، أو `kubectl delete pod`، أو `helm upgrade` يطلقه من جديد) يفقد طابور التوجيه وكل قراءة مخزَّنة فيه، وأي ملف أجهزة مدفوع (يعود المرحّل بصمت إلى `devices` في الـ chart)، وشهادة عميل OPC UA، فيتعيّن على كل خادم مؤمَّن أن يثق بالمرحّل من جديد. تطبع ملاحظات التثبيت هذا التحذير. لا بأس به للتجربة. أما المرحّل الذي تهمّ قراءاته، فأبقِ الـ PVC.

يعيش ملف الأجهزة المدفوع على وحدة التخزين نفسها، في `/data/pushed-devices.json` (`pushedDevicesFile` في قيم الـ chart)، وتكون له الغلبة على `devices` في الـ chart ما دام موجودًا، عبر إعادات التشغيل وإعادات الجدولة و`helm upgrade` الذي يغيّر `devices`. يسجّل المرحّل الملف الذي أقلع منه. للعودة إلى قائمة الـ chart، امسح الدفع بـ`DELETE /api/fleet/{id}/config` على Gateway والمرحّل متصل، فينتقل إلى قائمة الـ chart في الحال. ويُطبَّق الدفع مباشرة أيضًا، دون إعادة تشغيل.

## Quadlet

لجهاز Pi أو حاسوب صناعي خارج أي عنقود. يحوّل Quadlet الحاوية إلى خدمة systemd حقيقية: تبدأ عند الإقلاع دون أن يكون أحد مسجّلًا دخوله، وتعيد التشغيل حين تموت، وتسجّل في journal. شُغّلت هذه الوحدة على Podman 4.9.3، وفُحصت مفاتيحها بملف `quadlet` التنفيذي من Podman 5.8.6. يأتي Raspberry Pi OS Bookworm بالإصدار 4.3 الذي لا يملك Quadlet إطلاقًا، فاستعمل Trixie أو أحدث.

الوحدة ووحدة بياناتها في `deploy/quadlet/` في مستودع HotLoop، بجانب `devices.example.json`. أنشئ المجلدات أولًا:

```bash
sudo mkdir -p /etc/containers/systemd /etc/relay
```

احفظ هذا باسم `/etc/containers/systemd/relay.container`، وغيّر الوسيط والمجموعة والعقدة لهذا الجهاز:

```ini
[Unit]
Description=HotLoop Relay
Documentation=https://docs.hotloop.io/relay/reference/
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

الوسيط يقبل اتصالات مجهولة؟ تخطَّ السر واحذف السطر `Secret=`. على شبكة OT معزولة هذا إعداد حقيقي، لا خطأ يجب الالتفاف عليه. الخيار `:Z` على تركيب ملف الأجهزة مخصص لـSELinux، وهو غير مؤذٍ في توزيعة لا تملكه.

لتغيير الأجهزة من الجهاز نفسه: حرّر الملف ثم `sudo systemctl restart relay.service`. ملف الأجهزة المدفوع من Gateway لا يحتاج إلى شيء من ذلك لأنه يُطبَّق مباشرة. وما دام هناك دفع قائم فهو ما يشغّله المرحّل ويقلع منه، فلا تفعل تعديلاتك على الملف المحلي شيئًا إلى أن تمسح الدفع بـ`DELETE /api/fleet/{id}/config` على Gateway. حين يبدو شيء خاطئًا، فابدأ بـ`sudo journalctl -u relay.service` قبل أي شيء. يقول المرحّل أي ملف يعمل عليه ولماذا رفض ملف أجهزة أو دفعًا، وقراءة ذلك أسرع من الشك في JSON الخاص بك.

### التحديثات

تتبع الوحدة `:stable`، ويحرّكها Podman متى كان مؤقّته مفعّلًا:

```bash
sudo systemctl enable --now podman-auto-update.timer
```

حين يطلق المؤقّت، يسحب Podman `:stable`، وإن تغيّر الـ digest أعاد تشغيل الوحدة على الصورة الجديدة. لا تُعدّ الوحدة قائمة حتى ينجح فحص سلامة المرحّل نفسه، فإن لم تنجح الصورة الجديدة أبدًا أعاد Podman السابقة وشغّلها. الإصدار الذي لا يقلع يكلّف بضع دقائق على جهاز واحد، لا مرحّلًا يبقى متوقفًا. يعيش طابور التوجيه وملف الأجهزة المدفوع على وحدة البيانات التي لا تمسّها صورة جديدة. تعرض قائمة أسطول Gateway إصدار كل مرحّل وdigest صورته، وتسجّل سطرًا حين يتغير واحد.

يحدّث Podman كل حاوية موسومة على الجهاز حين يعمل، لا هذه وحدها. الموقع الذي يريد أن يقرر شخص متى، لديه خياران، كلاهما في `deploy/quadlet/`. يحجز `relay-hold.conf` التحديثات إلى أن يوافق عليها مسؤول على Gateway بـ`POST /api/fleet/{id}/update`، ويحتاج المؤقّت معطّلًا على الجهاز كله. ويتيح `update-window.conf` للمؤقّت أن يطلق داخل نافذة فقط، مثل الأحد الساعة 03:00. لا يستطيع Gateway أن يخبرك بأن تحديثًا ينتظر، بل فقط بما يشغّله كل مرحّل الآن. جُرّب الحجز بتحديث حقيقي حُجز 30 ثانية ثم أُخذ عند الموافقة، وصفحة المرجع [تحديث مرحّل](/ar/relay/reference/#تحديث-relay) فيها كل ما يفعله وما لا يستطيع فعله.

## بعد ذلك: أدره من Gateway

إدارة الأسطول معطّلة في Gateway إلى أن تفعّلها، لأن Gateway بلا مرحّلات ليس لديه وسيط يشير إليه. اضبط `HOTLOOP_FLEET_ENABLED` على `true` ووجّه `HOTLOOP_FLEET_BROKER` إلى الوسيط نفسه الذي تنشر إليه المرحّلات، مع `HOTLOOP_FLEET_USER` و`HOTLOOP_FLEET_PASSWORD` و`HOTLOOP_FLEET_TLS` إن احتاج إليها. لا يملك chart الـ Gateway قيمًا خاصة بالأسطول، فتوضع في `extraEnv` الخاص به:

```yaml
extraEnv:
  - name: HOTLOOP_FLEET_ENABLED
    value: "true"
  - name: HOTLOOP_FLEET_BROKER
    value: tcp://gateway.plant.local:1883
```

ثم سجّل كل مرحّل بمجموعته وعقدته. المرحّل الذي يظهر على الوسيط فحسب ليس عضوًا في الأسطول إلى أن يقول أحد ذلك. أرسل بـ`POST` هذا إلى `/api/fleet` بصفة مستخدم لديه `fleet.write`:

```json
{
  "id": "press-line-3",
  "name": "Press line 3",
  "group": "Plant1",
  "nodeId": "press-line-3",
  "statusUrl": "http://press-line-3.hotloop.svc:8081"
}
```

`statusUrl` اختياري. بدونه يعرف Gateway الاتصال وانقطاعه من الولادات والوفيات. وبه يستطلع Gateway أيضًا `/status` الخاص بالمرحّل لمعرفة عمق الطابور وعدد الأجهزة، والمرحّل الذي لا يستطيع بلوغه يظهر غير قابل للوصول، لا صفرًا سليمًا أبدًا. لا تنشر وحدة Quadlet أعلاه 8081 إلا على `127.0.0.1`، فلا يستطيع Gateway على جهاز آخر بلوغ `/status` إلى أن تغيّر `PublishPort=`، وعندها يصبح بالإمكان بلوغه من كل من على تلك الشبكة أيضًا.

منذ ذلك الحين يتتبع Gateway المرحّل ويستطيع أن يرسل إليه `POST /api/fleet/{id}/rebirth` أو `POST /api/fleet/{id}/restart` أو `POST /api/fleet/{id}/update` أو `POST /api/fleet/{id}/config`. الأخير هو الدفع، الذي يصل من 4.17.0 ولم يكن يصل في 4.16.0، ويُطبَّق مباشرة منذ 4.18.10. يمسح `DELETE /api/fleet/{id}/config` دفعًا، ويعود المرحّل إلى ملفه المحلي في الحال. كل هذا عبر API وMCP: لا توجد شاشة أسطول في واجهة Gateway. قبل أن تعتمد على أي شيء من ذلك، أحكم ACL الخاص بالوسيط بحيث لا يستطيع نشر الأوامر وملفات الأجهزة إلا Gateway. [النظرة العامة](/ar/relay/overview/#من-يحق-له-أن-يأمره) تقول لماذا.

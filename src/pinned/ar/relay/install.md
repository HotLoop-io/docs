---
title: "ثبّت HotLoop Relay بـ Helm أو Quadlet"
description: "شغّل HotLoop Relay على عنقود بـ Helm، أو على جهاز منخفض التكلفة أو حاسوب صناعي بـ Podman Quadlet، مع ملفات الوحدات مرفقة."
sidebar:
  label: "التثبيت"
---

مساران للتثبيت يُبقيان قراءات آلتك ممرَّرة حين تنقطع وصلة uplink. يعمل HotLoop Relay من Helm chart على cluster. وعلى صندوق خارج cluster يعمل من وحدة Podman Quadlet. وكلاهما يبدأ عند الإقلاع ويعيد التشغيل حين يموت. والأمر `podman run` العاري من جلسة SSH طريقة سريعة لتجربة Relay. لكن الحاوية تذهب مع الجلسة حين يسجّل أحد الخروج. فينتهي الـhistorian بثغرة لا ينتبه لها أحد، لذلك استخدم Helm أو Quadlet لـRelay يهمّك.

أيًّا كانت الطريقة التي تختارها، يحتاج Relay إلى أمرين: وسيط ينشر إليه ومعرّف مجموعة Sparkplug. تُسحب الصورة دون تسجيل دخول.

## رقِّ Edge Relay موجودًا في مكانه

أصبح Edge Relay الآن HotLoop Relay. التثبيت العامل يواصل العمل. الصورة `ghcr.io/hotloop-io/hotloop-edge-relay` هي الصورة نفسها، بما فيها `:stable`. رقِّ إصدار Helm موجودًا بالمخطط `hotloop-edge-relay`، ليبقى محدِّد الـ pod كما هو. التثبيت الجديد يستخدم `hotloop-relay`. الملف الثنائي `/edge-relay` هو الملف نفسه `/relay`. يُقرأ `HOTLOOP_EDGE_RELAY_*` حين لا يكون `HOTLOOP_RELAY_*` مضبوطًا. لا يزال ملف Quadlet `edge-relay.container` يثبّت `edge-relay.service`. ثبّت أحد الملفين فقط، `edge-relay.container` أو `relay.container`. موضوع الإعداد `hotloop/edge-relay-config/<group>/<node>` لم يتغير.

:::note[إن كنت قادمًا من 4.17.0 أو 4.16.0]
رقِّ الـchart بـ`--reset-then-reuse-values`. ويأخذ مستخدمو Quadlet الملف الجديد `relay.container`، الذي يتبع `:stable` بدل تثبيت إصدار. و[الترقية من 4.18.10](/ar/gateway/upgrading/#quadlet-وrelay) فيها ما يخص Relay.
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

هذه أشكال الأجهزة والوسوم نفسها التي يقبلها API الخاص بـGateway، وتُفحص بالقواعد نفسها. يحتاج الجهاز إلى بروتوكول يعرفه HotLoop، ويحتاج الوسم إلى جهاز موجود. وفوق ذلك يلتقط Relay الخطأين اللذين يقع فيهما ملف محرَّر يدويًا وكانت قاعدة البيانات ستلتقطهما. فيرفض معرّف جهاز مُعلَنًا مرتين ووسمًا يشير إلى جهاز لم يُعلَن قط.

يقرأ Relay الملف المحلي عند البدء ومرة أخرى حين تُمسح عملية دفع. أعد تشغيل Relay بعد أن تغيّره. وملف الأجهزة المدفوع من Gateway يُطبَّق مباشرة. وهو يغلب الملف المحلي ما دام موجودًا.

ويمكن للملف أيضًا أن يحمل قائمة `discovery` بـMQTT brokers. ويستمع Relay إليها، للقراءة فقط، بحثًا عن أجهزة تعلن عن نفسها. و[المرجع](/ar/relay/reference/) فيه الصيغة.

يمكن لكتلة `config` في جهاز أن تحمل بيانات اعتماد، مثل `username` و`password` في OPC UA. وهي موجودة في ذلك الملف بنص صريح. ولا يملك Relay API يخفيها وراءه، لذلك يهم مكان الملف. وكلا المسارين أدناه يغطيان ذلك.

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

اضبط `edgePublish.broker` و`edgePublish.group`، لأن الـchart يرفض العرض من دونهما. واضبط `edgePublish.node` أيضًا. فإن تُرك فارغًا كان هو اسم مضيف الـpod، الذي يتغير في كل مرة يستبدل فيها Deployment الـpod. وبعد node drain التالي سيرى أسطول Gateway وكل Sparkplug host في المنبع عقدة طرفية جديدة. وستظهر العقدة التي سجّلتها غير متصلة.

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

تنتهي هذه في ConfigMap وفي سجل إصدار Helm. ويستطيع قراءتها كل من يستطيع قراءة ConfigMaps في الـnamespace. فإذا كان جهاز يحمل كلمة مرور، ضع ملف الأجهزة كله في Secret تحت المفتاح `devices.json`. وسمِّ ذلك الـSecret بدلًا منها. ويُركَّب الـSecret بدل الـConfigMap، ويُتجاهل `devices` و`tags`:

```bash
kubectl -n hotloop create secret generic press-devices --from-file=devices.json
helm upgrade press-line-3 hotloop/hotloop-relay --version {{hotloop}} \
  --reset-then-reuse-values --set devicesSecret=press-devices
```

استخدم `--reset-then-reuse-values` وتجنّب `--reuse-values`. فالعادي يعيد القيم التي في الإصدار أصلًا ويتخطى كل افتراضي أضافه chart أحدث. وعلى Relay مثبَّت عند 4.16.0 يُسقط `pushedDevicesFile`. فتعود عملية الدفع إلى الموت على نقطة التركيب للقراءة فقط، ولا شيء يفشل ليخبرك.

وعندئذ تحذّر ملاحظات التثبيت من أنه لم تُضبط أجهزة. فهي تعدّ قائمة `devices` في الـchart، التي تركتها فارغة. افحص `/status` بدلًا من ذلك:

```bash
kubectl -n hotloop logs deploy/press-line-3
kubectl -n hotloop port-forward svc/press-line-3 8081:8081
curl localhost:8081/status
```

### طابور التوجيه ووحدة تخزينه

يعيش طابور التمرير على PVC خاص به، 256Mi افتراضيًا (`persistence.size`)، فتنجو القراءات المخزَّنة مؤقتًا حين ينتقل الـ pod. وتحتفظ وحدة التخزين نفسها بشهادة عميل OPC UA ومخزن الثقة الخاص بها في `/data/opcua-client-pki`. فيثق الخادم المؤمَّن بـ Relay مرة واحدة وليس بعد كل إعادة تشغيل.

قيمة `edgePublish.queueMaxBytes` افتراضيًا 64 MiB (`67108864`)، وكانت `0`، بلا حد. وبعد الحد تُسقط أقدم القراءات وتُعدّ. وهذا نحو 248,000 قراءة، أو نحو دقيقتين بمعدل 2,000 قراءة في الثانية. فحدّد حجمه من معدلك أنت. وتأخذ القراءة نحو 240 بايتًا مع أسماء وسوم قصيرة، وقد قيس ذلك على الطابور نفسه في Edge 4.21.1. وأبقِه بعيدًا تحت `persistence.size`. واضبطه على `0` فيعود بلا حد. وعندها ينتهي انقطاع broker طويل بما يكفي إلى ملء الوحدة بدل إسقاط القراءات القديمة. والوحدة الممتلئة انقطاع ثانٍ فوق الأول، وتقول ملاحظات التثبيت ذلك. وRelay رُقّي بـ`--reuse-values` يحتفظ بما كان لديه.

يمكنك التشغيل بـ`persistence.enabled=false` منذ 4.17.0 (وفي 4.16.0 كان يقتل Relay عند الإقلاع). ويستخدم Relay عندئذ emptyDir في `/data` محدودًا بـ`persistence.size`. وكل استبدال للـpod يفقد طابور التمرير وكل قراءة مخزَّنة فيه. ويستبدله كلٌّ من node drain والإخلاء و`kubectl delete pod` و`helm upgrade` الذي يدوّر الـpod. ويفقد البديل أيضًا أي ملف أجهزة مدفوع، فيعود Relay إلى `devices` في الـchart. ويفقد كذلك شهادة عميل OPC UA، فيثق كل خادم مؤمَّن بـRelay من جديد. وتطبع ملاحظات التثبيت ذلك التحذير. وهذا يناسب التجربة، أما Relay تهمّ قراءاته فيحتفظ بالـPVC.

ملف الأجهزة المدفوع يعيش على الوحدة نفسها، في `/data/pushed-devices.json` (`pushedDevicesFile` في قيم الـchart). وهو يغلب `devices` في الـchart ما دام موجودًا. وهذا يصح عبر إعادات التشغيل وإعادة الجدولة و`helm upgrade` يغيّر `devices`. ويسجّل Relay أي ملف بدأ منه. وللعودة إلى قائمة الـchart، امسح الدفع والـRelay متصل. أرسل `DELETE /api/fleet/{id}/config` إلى Gateway. فيعود إلى قائمة الـchart فورًا. والدفع يُطبَّق مباشرة أيضًا، دون إعادة تشغيل.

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

وهذا بوصفه `/etc/containers/systemd/relay-data.volume`. وهو يحمل طابور التمرير وأي ملف أجهزة مدفوع. ولأنه وحدة مسمّاة فإنه ينجو من `podman system prune`. وتطابق ملكيته المستخدم غير الجذر في الحاوية دون chown:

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

لتغيير الأجهزة من الصندوق، حرّر الملف وشغّل `sudo systemctl restart relay.service`. وملف الأجهزة المدفوع من Gateway لا يحتاج شيئًا من ذلك، لأنه يُطبَّق مباشرة. وما دام هناك دفع قائم فهو ما يشغّله Relay ويبدأ منه. وتسري تعديلاتك على الملف المحلي بعد أن تمسح الدفع بـ`DELETE /api/fleet/{id}/config` على Gateway. وحين يبدو شيء خاطئًا، شغّل `sudo journalctl -u relay.service` قبل أي شيء. فالـRelay يقول أي ملف يستخدم ولماذا رفض ملف أجهزة أو دفعًا. وقراءة ذلك أسرع من الشك في JSON الخاص بك.

### دع Podman يحدّث Relay ويتراجع عن صورة سيئة

تتبع الوحدة `:stable`، ويحرّكها Podman متى كان مؤقّته مفعّلًا:

```bash
sudo systemctl enable --now podman-auto-update.timer
```

حين يعمل المؤقّت يسحب Podman الوسم `:stable`، وإن تغيّر الـdigest أعاد تشغيل الوحدة على الصورة الجديدة. ولا تُعدّ الوحدة قائمة حتى يمرّ فحص الصحة الخاص بـRelay. وإن لم تمرّ الصورة الجديدة أبدًا، أعاد Podman السابقة وشغّلها. والإصدار الذي لا يبدأ يكلّف بضع دقائق على صندوق واحد، ولا يبقى Relay متوقفًا. ويعيش طابور التمرير وملف الأجهزة المدفوع على وحدة البيانات، التي لا تمسّها الصورة الجديدة. وتعرض قائمة أسطول Gateway إصدار كل Relay وdigest صورته وتسجّل سطرًا حين يتغير أحدهما.

يحدّث Podman كل حاوية موسومة على الجهاز حين يعمل، لا هذه وحدها. والموقع الذي يريد أن يقول شخص متى له خياران اختياريان، كلاهما في `deploy/quadlet/`. فـ`relay-hold.conf` يحتجز التحديثات حتى يوافق عليها مسؤول على Gateway بـ`POST /api/fleet/{id}/update`. ويحتاج إلى إيقاف المؤقّت للجهاز كله. و`update-window.conf` يدع المؤقّت يعمل في نافذة فقط، مثل الأحد في الثالثة فجرًا. ويسرد Gateway ما يشغّله كل Relay الآن. وجُرّب الاحتجاز بتحديث حقيقي احتُجز 30 ثانية ثم قُبل بالموافقة. وصفحة المرجع [تحديث Relay](/ar/relay/reference/#تحديث-relay) فيها كل ما يفعله وما لا يستطيعه.

## أدِر كل Relay من Gateway واحد

إدارة الأسطول مفعّلة افتراضيًا في Gateway. ومن دون `HOTLOOP_FLEET_BROKER` يستمع على الـbroker المدمج في Gateway نفسه. فيظهر Relay موجَّه إلى Gateway دون ضبط أي شيء. ولاستخدام broker آخر، وجّه `HOTLOOP_FLEET_BROKER` إلى الـbroker الذي تنشر عليه الـRelays. وأضف `HOTLOOP_FLEET_USER` و`HOTLOOP_FLEET_PASSWORD` و`HOTLOOP_FLEET_TLS` إن احتاج إليها. وليس لـchart الخاص بـGateway قيم أسطول خاصة به، فتدخل في `extraEnv` الخاص به:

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

ومن ذلك الحين يتتبع Gateway الـRelay. ويستطيع إرسال `POST /api/fleet/{id}/rebirth` أو `POST /api/fleet/{id}/restart` أو `POST /api/fleet/{id}/update` أو `POST /api/fleet/{id}/config`. وهذا الأخير هو الدفع، متاح منذ 4.17.0 ويُطبَّق مباشرة منذ 4.18.10. ويمسح `DELETE /api/fleet/{id}/config` الدفع، فيعود Relay إلى ملفه المحلي فورًا. وتقود كل ذلك عبر الـAPI وMCP. وقبل أن تعتمد على أي منه، أحكم إغلاق ACL الخاص بالـbroker. فـGateway وحده ينبغي أن ينشر الأوامر وملفات الأجهزة. و[النظرة العامة](/ar/relay/overview/#من-يحق-له-أن-يأمره) تقول لماذا.

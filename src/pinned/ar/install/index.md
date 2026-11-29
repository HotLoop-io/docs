---
title: "تثبيت HotLoop"
description: "كيف يُثبَّت كل منتج من HotLoop: Helm على k3s أو أي Kubernetes، أو Podman Quadlet على جهاز، مع أجهزة تتبع وسم stable وتحدّث نفسها."
sidebar:
  label: "التثبيت"
---

هناك طريقتان لتشغيل منتج HotLoop فعليًا: Helm على k3s أو أي Kubernetes، أو Podman مع Quadlet على جهاز ليس ضمن عنقود. بلا Docker، وبلا Compose، وبلا أمر `podman run` منفرد من صَدَفة تموت بموت الجلسة. أمر `podman run` العادي مقبول للتجربة، وصفحة Flow تقول ذلك، لكنه ليس تثبيتًا.

## اختر الطريق

| لديك | استخدم | الصفحة |
|---|---|---|
| عنقود k3s أو Kubernetes | Helm | [k3s وHelm](/ar/install/helm/) |
| جهاز Pi أو NUC أو حاسوب صناعي صغير، بلا عنقود | Podman Quadlet | [Podman Quadlet](/ar/install/quadlet/) |
| أيًّا منهما، وتريد معرفة كيف تتصرف التحديثات | | [تحديثات آمنة](/ar/install/auto-update/) |

## ما يمكنك تثبيته اليوم

| المنتج | أحدث إصدار | Helm | Quadlet | ابدأ من هنا |
|---|---|---|---|---|
| [HotLoop IoT](/ar/iot/overview/) | {{hotloop}} | نعم | نعم | [تثبيت IoT](/ar/iot/install/) |
| [HotLoop Edge](/ar/edge/overview/) | {{hotloop}} | نعم | نعم | [تثبيت Edge](/ar/edge/install/) |
| [HotLoop Gateway](/ar/gateway/overview/) | {{hotloop}} | نعم | نعم | [تثبيت Gateway](/ar/gateway/install/) |
| [HotLoop Edge Relay](/ar/edge-relay/overview/) | {{hotloop}} | نعم | نعم | [تثبيت Edge Relay](/ar/edge-relay/install/) |
| [HotLoop Flow](/ar/flow/overview/) | {{flow}} | نعم | نعم | [تثبيت Flow](/ar/flow/install/) |
| [HotLoop Cascade](/ar/cascade/overview/) | {{cascade}} | نعم، دون تسجيل دخول | نعم، دون تسجيل دخول, انظر [Cascade مع Podman Quadlet](/ar/cascade/quadlet/) | [تشغيل Cascade](/ar/cascade/running/) |
| [HotLoop for CODESYS](/ar/codesys/overview/) | {{codesys}} | نعم، أو متجر تطبيقات EmberCORE | لا | [تثبيت HotLoop for CODESYS](/ar/codesys/install/) |
| [HotLoop Transmitter](/ar/transmitter/overview/) | 1.3.0 | لا، فهو مكتبة CODESYS | لا، فهو مكتبة CODESYS | [تثبيت Transmitter](/ar/transmitter/install/) |

تخرج HotLoop IoT وEdge وGateway وEdge Relay من وسم واحد، معًا، لذا تتشارك رقم إصدار واحدًا. أما Flow وCascade وHotLoop for CODESYS وTransmitter فلكل منها رقمه. وحدات Quadlet الخاصة بـ IoT وEdge وGateway تحتاج إلى Podman 5.0 أو أحدث، وقد شُغّلت وحدة المُمرِّر على Podman 4.9.3. يأتي Raspberry Pi OS Bookworm بالإصدار 4.3 الذي لا يدعم Quadlet إطلاقًا، لذا يحتاج Pi إلى Trixie أو أحدث.

## التثبيت من EmberNet App Store

على EmberNet، التثبيت هو App Store. يشغّل لك مخطط Helm نفسه على العقدة التي تختارها، فلا مخطط تضيفه ولا ملف قيم ولا سطر أوامر. قسنا الزمن على عقدة حقيقية: دقيقة و24 ثانية من فتح App Store إلى ظهور القراءات الحية على اللوحة.

<figure>
<video controls preload="none" playsinline width="1920" height="1080" poster="/embernet-install/poster.webp" aria-label="تثبيت HotLoop Gateway من EmberNet App Store، من البداية إلى البيانات الحية في دقيقة و24 ثانية" style="width:100%;height:auto;aspect-ratio:16/9">
<source src="/embernet-install/install-hotloop-on-embernet.mp4" type="video/mp4" />
<source src="/embernet-install/install-hotloop-on-embernet.webm" type="video/webm" />
لا يستطيع متصفحك تشغيل هذا الفيديو. <a href="/embernet-install/install-hotloop-on-embernet.mp4">نزّله</a>.
</video>
<figcaption>لقطة واحدة بالوقت الحقيقي. تعمل الساعة من فتح App Store حتى يبدأ HotLoop بقراءة البيانات، ويظهر انتظار التثبيت بسرعة أربعة أضعاف.</figcaption>
</figure>

1. في EmberCORE، افتح **App Store**.

   ![EmberCORE App Store مع مرشحات الفئة والناشر والترتيب](/embernet-install/hotloop-install-01-app-store.webp)

2. اختر فئة **HotLoop**، ثم اضغط **نشر** على HotLoop Gateway. لكل منتج من HotLoop بطاقته الخاصة في هذه الفئة.

   ![App Store مرشّح على فئة HotLoop، وتظهر فيه بطاقات HotLoop Cascade وEdge وEdge Relay وFlow وGateway وIoT](/embernet-install/hotloop-install-02-hotloop-apps.webp)

3. اختر العقدة، ثم اضغط **نشر** مرة أخرى.

   ![مربع حوار نشر HotLoop Gateway مع عقدة مختارة](/embernet-install/hotloop-install-03-choose-node.webp)

4. يؤكد EmberCORE التثبيت، ويظهر HotLoop Gateway ضمن **التطبيقات قيد التشغيل** مع إصداره وعنوان Flux الخاص به.

   ![رسالة EmberCORE بأن HotLoop Gateway يجري تثبيته على العقدة](/embernet-install/hotloop-install-04-installing.webp)

   ![التطبيقات قيد التشغيل مع HotLoop Gateway يعمل، وإصداره، وعنوان Flux متصل، وأزرار تشغيل وفتح وصدفة Pod وصدفة الجهاز وإزالة](/embernet-install/hotloop-install-05-running.webp)

5. اضغط **تشغيل**. يسجّل EmberCORE دخولك، ويُفتح HotLoop وحالة الجهاز نفسها تُقرأ بالفعل، فأول ما تراه بيانات حية.

   ![HotLoop Gateway مفتوح داخل EmberCORE وقد سُجّل الدخول، مع جهاز واحد و4 من 4 وسوم تُبلغ ولا إنذارات، مع Glass في القائمة](/embernet-install/hotloop-install-06-hotloop-signed-in.webp)

6. ثبّت الوسوم التي تهمك فتصبح مؤشرات حية على اللوحة.

   ![مربع حوار تثبيت الوسوم على اللوحة، وفيه وسوم المعالج والذاكرة والقرص للعقدة](/embernet-install/hotloop-install-07-pin-a-tag.webp)

   ![لوحة HotLoop بمؤشرات حية لاستخدام المعالج والذاكرة والقرص على العقدة، مع Glass في القائمة](/embernet-install/hotloop-install-08-board-live.webp)

توثيق EmberNet يشرح التثبيت نفسه صفحة بصفحة: [HotLoop Gateway على EmberNet](https://docs.embernet.ai/docs/app-store/hotloop).

## قبل وضع أحدها في مصنع حقيقي

- اقرأ [بوابة الكتابة](/ar/gateway/write-gate/). هي نفسها في كل منتج، وهذا سبب أن لا شيء يحرّك آلة لم تفعّلها.
- ضع قاعدة البيانات على قرص USB SSD وليس بطاقة SD، إن كان الجهاز Pi. يكتب السجل طوال اليوم كل يوم، وبطاقات SD تموت بسبب ذلك تحديدًا.
- احتفظ بنسخة من مفتاح كلمات مرور الأجهزة. إنه ليس في قاعدة البيانات ولا في النسخة الاحتياطية، فهو جزء من بياناتك. تشرح [النسخ الاحتياطية](/ar/iot/backup/) الطريقة.
- خذ نسخة احتياطية قبل أن ترقّي موقعًا إلى منتج أعلى أو تحدّث عبر إصدار، وانسخها إلى خارج الجهاز.

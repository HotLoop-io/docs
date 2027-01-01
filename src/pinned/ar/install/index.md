---
title: "ثبّت HotLoop واقرأ PLC اليوم"
description: "ثبّت أي منتج من HotLoop باستخدام Helm على k3s أو Podman Quadlet على جهاز، ودع كل جهاز يتبع وسم stable ويحدّث نفسه."
sidebar:
  label: "التثبيت"
---

تريد أن يقرأ HotLoop معداتك دون إعداد طويل، وطريقتان حقيقيتان للتثبيت توصلانك إلى ذلك. استخدم Helm على k3s أو أي Kubernetes، أو استخدم Podman مع Quadlet على جهاز ليس ضمن عنقود. تستمر الطريقتان في العمل بعد أن يختفي الـ shell الذي شغّلهما. أمر `podman run` البسيط طريقة سريعة للتجربة، وصفحة Flow تقول ذلك، لكنه ليس تثبيتًا.

## اختر طريقة التثبيت التي تناسب جهازك

| لديك | استخدم | الصفحة |
|---|---|---|
| عنقود k3s أو Kubernetes | Helm | [k3s وHelm](/ar/install/helm/) |
| لوحة ARM منخفضة التكلفة أو NUC أو حاسوب صناعي صغير، بلا عنقود | Podman Quadlet | [Podman Quadlet](/ar/install/quadlet/) |
| أيًّا منهما، وتريد معرفة كيف تتصرف التحديثات | | [تحديثات آمنة](/ar/install/auto-update/) |

## ثبّت اليوم أيًّا من المنتجات الثمانية

| المنتج | أحدث إصدار | Helm | Quadlet | ابدأ من هنا |
|---|---|---|---|---|
| [HotLoop IoT](/ar/iot/overview/) | {{hotloop}} | نعم | نعم | [تثبيت IoT](/ar/iot/install/) |
| [HotLoop Edge](/ar/edge/overview/) | {{hotloop}} | نعم | نعم | [تثبيت Edge](/ar/edge/install/) |
| [HotLoop Gateway](/ar/gateway/overview/) | {{hotloop}} | نعم | نعم | [تثبيت Gateway](/ar/gateway/install/) |
| [HotLoop Relay](/ar/relay/overview/) | {{hotloop}} | نعم | نعم | [تثبيت Relay](/ar/relay/install/) |
| [HotLoop Flow](/ar/flow/overview/) | {{flow}} | نعم | نعم | [تثبيت Flow](/ar/flow/install/) |
| [HotLoop Cascade](/ar/cascade/overview/) | {{cascade}} | نعم، دون تسجيل دخول | نعم، دون تسجيل دخول, انظر [Cascade مع Podman Quadlet](/ar/cascade/quadlet/) | [تشغيل Cascade](/ar/cascade/running/) |
| [HotLoop for CODESYS](/ar/codesys/overview/) | {{codesys}} | نعم، أو متجر تطبيقات EmberCORE | لا | [تثبيت HotLoop for CODESYS](/ar/codesys/install/) |
| [HotLoop Transmitter](/ar/transmitter/overview/) | 1.3.0 | لا، فهو مكتبة CODESYS | لا، فهو مكتبة CODESYS | [تثبيت Transmitter](/ar/transmitter/install/) |

يصدر HotLoop IoT وEdge وGateway وRelay معًا من وسم واحد، لذا يتشاركون رقم إصدار واحد. أما Flow وCascade وHotLoop for CODESYS وTransmitter فلكل منها رقمه. وحدات Quadlet الخاصة بـ IoT وEdge وGateway تحتاج Podman 5.0 أو أحدث، وقد شُغّلت وحدة Relay على Podman 4.9.3. يأتي Debian Bookworm مع Podman 4.3 الذي لا يتضمن Quadlet، لذا ضع الجهاز منخفض التكلفة على Trixie أو أحدث.

## ثبّت من متجر تطبيقات EmberNET في دقيقة و7 ثوانٍ

في EmberNET، متجر التطبيقات هو التثبيت نفسه. فهو يشغّل عنك مخطط Helm ذاته على العقدة التي تختارها، فتستغني عن المخطط وملف القيم وسطر الأوامر. قسنا الوقت على عقدة حقيقية: دقيقة و7 ثوانٍ من فتح متجر التطبيقات إلى ظهور القراءات الحية على اللوحة.

<figure>
<video controls preload="none" playsinline width="1920" height="1080" poster="/embernet-install/poster.webp" aria-label="Installing HotLoop Gateway from the EmberNET App Store, start to live data in 1 minute 7 seconds" style="width:100%;height:auto;aspect-ratio:16/9">
<source src="/embernet-install/install-hotloop-on-embernet.mp4" type="video/mp4" />
<source src="/embernet-install/install-hotloop-on-embernet.webm" type="video/webm" />
لا يستطيع متصفحك تشغيل هذا الفيديو. <a href="/embernet-install/install-hotloop-on-embernet.mp4">نزّله</a>.
</video>
<figcaption>One take, real time. The clock runs from the moment the App Store opens until HotLoop is reading data, and the wait for the install is shown at four times speed.</figcaption>
</figure>

1. في EmberCORE، افتح **App Store**.

   ![EmberCORE App Store مع مرشحات الفئة والناشر والترتيب](/embernet-install/hotloop-install-01-app-store.webp)

2. اختر فئة **HotLoop**، ثم اضغط **نشر** على HotLoop Gateway. لكل منتج من HotLoop بطاقته الخاصة في هذه الفئة.

   ![App Store مرشّح على فئة HotLoop، وتظهر فيه بطاقات HotLoop Cascade وEdge وRelay وFlow وGateway وIoT](/embernet-install/hotloop-install-02-hotloop-apps.webp)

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

توثيق EmberNET يشرح التثبيت نفسه صفحة بصفحة: [HotLoop Gateway على EmberNET](https://embernet.ai/docs/app-store/hotloop).

## احمِ بياناتك قبل أن يعتمد عليها مصنع حقيقي

- اقرأ [بوابة الكتابة](/ar/gateway/write-gate/). هي نفسها في كل منتج، ولهذا لا شيء يحرّك آلة لم تقم بتسليحها.
- على جهاز منخفض التكلفة، ضع قاعدة البيانات على SSD عبر USB وليس على بطاقة SD. يكتب السجل طوال اليوم كل يوم، وبطاقات SD تتلف بسبب ذلك تحديدًا.
- انسخ مفتاح كلمات مرور الأجهزة احتياطيًا. فهو يقع خارج قاعدة البيانات وخارج النسخة الاحتياطية، لذا هو جزء من بياناتك. توضح صفحة [النسخ الاحتياطي](/ar/iot/backup/) الطريقة.
- خذ نسخة احتياطية قبل أن ترقّي موقعًا إلى منتج أعلى أو تحدّث عبر إصدار، وانسخها إلى خارج الجهاز.

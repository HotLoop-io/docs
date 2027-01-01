---
title: "ثبّت HotLoop for CODESYS بجانب runtime"
description: "ثبّت HotLoop for CODESYS من متجر تطبيقات EmberCORE أو بـ Helm، واطّلع على ما تحتاجه العقدة وما يفعله بنفسه وكيف تتحقق منه."
sidebar:
  label: "التثبيت"
---

يمكنك الحصول على شاشات بجانب runtime الخاص بـ CODESYS في تثبيت واحد. HotLoop for CODESYS هو مخطط Helm باسم `hotloop-codesys` يثبّت HotLoop Edge ومُجهِّزًا على العقدة نفسها التي يعمل عليها الـ runtime. المخطط منشور على `{{codesysChartRepo}}`، وأحدثه {{codesys}}، وتُسحب صورة المُجهِّز دون تسجيل دخول. على EmberNET هو تطبيق في متجر التطبيقات، وفي أي مكان آخر هو Helm على k3s.

## تحقق من أربعة أمور على العقدة قبل التثبيت

- **بيئة تشغيل CODESYS على العقدة نفسها تنشر خادم OPC UA الخاص بها على المنفذ 4840.** يجلب المُهيِّئ عنوان العقدة نفسها من Kubernetes ويقرأ `<node address>:4840`. وينشر الـ chart الخاص ببيئة التشغيل ذلك المنفذ على المضيف.
- **Symbol Configuration في برنامج PLC** مع تشغيل *Support OPC UA features*، تسرد المتغيرات التي تريد رؤيتها، أو `{attribute 'symbol' := 'read'}` عليها في التصريح. يرد PLC بلا Symbol Configuration على الإعداد برسالة تطلب منك إضافة واحد. هذا هو التغيير الوحيد في مشروع PLC.
- **HotLoop {{codesysNeeds}}**، الذي يغلّفه الـ chart. جاء موصّل CODESYS مع HotLoop 4.19.4. ويعتمد الـ chart على chart باسم `hotloop-edge` على الخط `~{{codesysNeeds}}`.
- **ملف تعريف.** Secret واحد بمفتاح واحد. [صفحة ملف التعريف](/ar/codesys/profile/) فيها شكله.

## من App Store في EmberCORE

المخطط معلَّم للموظفين، لذا يعرضه Store لموظفي EmberNET، وهم يثبّتونه على tenant العميل. اطلب ذلك ممن يتولى tenant الخاص بك فيفعله عنك. يكتب Store الملف التعريفي في namespace الخاص بالـ tenant باسم `<release>-profile`. ويمرّر إلى المخطط أيضًا العقدة التي اخترتها وتسميات الـ tenant، والمفتاح العام للوحة التحكم لتسجيل الدخول. وبعد ذلك لا يبقى شيء تفعله.

## ثبّت بـ Helm على k3s

```bash
kubectl -n <namespace> create secret generic <release>-profile --from-file=profile.json
helm repo add hotloop-codesys {{codesysChartRepo}}
helm repo update
helm install <release> hotloop-codesys/hotloop-codesys --version {{codesys}} -n <namespace>
```

سمِّ الـ Secret باسم `<release>-profile`، أو غيّر ما يبحث عنه الـ chart بـ `profile.existingSecret` (الـ Secret) و`profile.key` (المفتاح، `profile.json` افتراضيًا). ولتثبيت التركيب على عقدة بيئة التشغيل، اضبط `nodeSelector`. ولـ HotLoop وحده دون ملف تعريف، لتهيئته يدويًا، ثبّت مع `--set provisioner.enabled=false`.

## شغّل الـ runtime على شبكة العقدة

الـ runtime المثبّت من مخططه مع `network.hostNetwork=true` يحجز منفذ المضيف 8080 لـ WebVisu، لذا لا تستطيع صفحة HotLoop الاستماع على 8080 هناك أيضًا. يجعل المخطط صفحة HotLoop تستمع على 8090 داخل الـ pod. ويُبقي Service على 8080، فتصل إليها بلاطة متجر التطبيقات والمُجهِّز كما في السابق. ثبّت مع تشغيل شبكة المضيف للاثنين:

```bash
helm install <release> hotloop-codesys/hotloop-codesys --version {{codesys}} -n <namespace> \
  --set hotloop-edge.hostNetwork=true --set hotloop-edge.service.targetPort=8090
```

تربط مستمعات OPC UA PubSub في HotLoop منفذ UDP ربطًا حصريًا، فلا يستطيع مستمعان على منفذ واحد أن يتصلا معًا. ويرفض المُهيِّئ ملف تعريف يطلب ذلك، ويقول لماذا.

## شاهد التثبيت يُعدّ نفسه بنفسه

1. يبدأ HotLoop Edge على تلك العقدة مع SQLite على تخزين local-path في العقدة. لا pod لقاعدة بيانات، ونسخة واحدة، واستراتيجية التحديث هي `Recreate`.
2. يبدأ المُهيِّئ على العقدة نفسها. يقرأ ملف التعريف المركَّب في كل جولة، فيصل ملف أحدث إلى تثبيت قيد التشغيل. وينتظر HotLoop وبيئة تشغيل CODESYS الخاصة بالعقدة، ثم يهيّئ جهاز ملف التعريف ومتغيراته وإنذاراته وشاشته.
3. ينظر مجددًا كل خمس دقائق ويُبقي الجهاز صحيحًا مع تغيّر برنامج PLC. تُضاف المتغيرات التي يسردها ملف التعريف والتي صار لدى PLC، ويُقرأ المتغير الذي لم يعد لدى PLC رديئًا مع سبب الخادم.
4. يتحمّل كلا الـ pod `node.kubernetes.io/unreachable` و`not-ready` دون `tolerationSeconds`، فتحتفظ بهما أي عقدة تفقد control plane الخاص بها. يحمل الـ chart هذا بنفسه ولا يعتمد على إعداد العنقود.

خادم OPC UA والوسيط المضمّن والنشر على الحافة مع التخزين ثم الإرسال والنسخ الاحتياطية كلها تعمل منذ أول تشغيل. كل ميزة في HotLoop Edge موجودة بجانب الـ runtime، وقيم `hotloop-edge` تغيّر أيًّا منها.

## تأكد من أنه يقرأ PLC الخاص بك

```bash
kubectl -n <namespace> logs deploy/<release>-provision
```

يقول البدء الجيد إن الجهاز هُيّئ مع متغيراته، وليس أيٌّ منها قابلًا للكتابة، وإن الإنذارات والشاشة أُنشئت. افتح خدمة HotLoop، وسجّل الدخول بصفة `admin`، وانظر إلى الأجهزة وGlass. كلمة مرور admin في Secret الخاص بالإصدار، مثل أي chart في HotLoop.

## سجّل دخول الأشخاص من لوحة التحكم

منذ HotLoop 4.19 يسجّل مخطط Edge دخول شخص من الإقرار الموقَّع للوحة تحكم EmberCORE (قيم `embernetSignin` وأربعة متغيرات `HOTLOOP_AUTH_ASSERTION_*` وتعليق Service التوضيحي `embernet.ai/signin: assertion`). يرث هذا المخطط كل ذلك من المخطط الفرعي `hotloop-edge`، ويمرّر Store المفتاح العام إليه. يستخدم المُجهِّز حساب المسؤول في المخطط، الذي ما زال تسجيل الدخول المحلي يسمح به. في عنقود اختبار سجّل إقرار صحيح دخول شخص كمشغّل أو كمسؤول. وقوبل كلٌّ من تطبيق خاطئ وtenant خاطئ وإقرار منتهٍ وجهة إصدار خاطئة وإقرار مُتلاعَب به بالرفض.

## شغّله على bare metal، ومُنشأ من الفهرس الحي

شُغِّل على عتاد فعلي (2026-11-17)، ويُولَّد الـ chart من الفهرس المباشر بـ Helm. [أين وصل](/ar/codesys/where-it-stands/).


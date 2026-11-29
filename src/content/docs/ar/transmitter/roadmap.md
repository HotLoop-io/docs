---
title: "خارطة طريق Transmitter"
description: "ما يقدمه HotLoop Transmitter اليوم، إصدارًا بإصدار، من أول كتلة ناشر إلى إطارات Delta."
---

ما يقدمه HotLoop Transmitter اليوم، إصدارًا بإصدار.

## صدر في 1.3.0

* طوابع زمنية بدقة المللي ثانية، من الوقت عالي الدقة للساعة. يعيدها `bHighResTimestamp` إلى الثواني الكاملة.
* حقول WSTRING، تُرسل بترميز UTF-8 في Variant وRawData (`AddWString`).
* حالة لكل حقل، ليُرسل الإدخال السيئ بوصفه Bad (`SetStatus`).
* عدة DataSetMessage في NetworkMessage واحدة، مع مصفوفة Sizes، فيحمل datagram واحد أكثر من writer (`AddDataSet`).
* إطارات Data Delta Frame ورسائل KeepAlive، لتقليل بايتات مجموعة بيانات مستقرة في معظمها. يُفعَّل بالإعداد `bDeltaFrames`.

## صدر في 1.2.0

* HotLoop Alarms (`alarms/`)، مكتبة تقرأ الإنذارات النشطة والمنتظرة والمقرّة من مدير إنذارات CODESYS إلى متغيرات بسيطة وتنفذ الإقرار الذي يكتبه HotLoop عائدًا. شُغّلت على بيئة التشغيل الحقيقية 4.22.0.0 وقرأتها قائمة إنذارات HotLoop.

## صدر في 1.1.0

* طوابع زمنية في DataSetMessage وNetworkMessage مأخوذة من ساعة الزمن الحقيقي في PLC، مفعّلة افتراضيًا؛ ويعطّلها `bTimestamp`.
* المكتبة بصيغة `.package` لـ CODESYS، وتُثبَّت عبر CODESYS Installer.

## صدر في 1.0.0

* كتلة ناشر واحدة، `FB_HLTX_Publisher`: رسالة NetworkMessage واحدة لكل فاصل نشر، وDataSetMessage واحدة، وData Key Frame، وUADP عبر UDP، من Structured Text فوق SysSocket.
* ترميزا الحقول Variant وRawData.
* حقول BOOL وSINT وUSINT وINT وUINT وDINT وUDINT وLINT وULINT وREAL وLREAL وSTRING وTIME، ومصفوفات كل ما سبق عدا STRING، في الترميزين معًا.
* وجهات unicast وmulticast، وpublisher id وwriter group id وdataset writer id، وفاصل النشر، وإصدار المجموعة وإصدار الإعداد، وكلها تُضبط كمداخل للكتلة.
* إرسال غير حاجب، وتكلفة محدودة لكل استدعاء، وعدّادات للمرسَل والمرفوض والمتخطّى، وحالة خطأ لا تتسبب أبدًا في عطل التطبيق.

## التالي

- **بيئة تشغيل CODESYS على ARM64.** سيعمل Transmitter كتطبيق على بيئة تشغيل CODESYS Control for Linux ARM64، يُنزَّل من IDE إلى جهاز arm64.
- **المزيد من بيئات تشغيل CODESYS والمعالجات.** سيعمل الناشر على المزيد من بيئات تشغيل CODESYS وعائلات المعالجات، إلى جانب بيئة Control for Linux SL 4.22.0.0 التي يعمل عليها اليوم.
- **معالجات big-endian.** سينشر Transmitter قيمًا صحيحة من معالجات big-endian.
- **Multicast عبر شبكة المصنع.** سيرسل الناشر إلى مجموعة multicast يقرؤها مستقبِلون على مضيفين وقطاعات أخرى.
- **عقدة العميل نفسه.** سيعمل Transmitter على عقدة PLC لدى عميل وينشر قيم ذلك المصنع إلى HotLoop.

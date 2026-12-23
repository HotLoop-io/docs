---
title: "ملاحظات الإصدار: HotLoop Transmitter 1.4.0"
description: "اعرف كم يستغرق كل مهمة في كل وقت تشغيل CODESYS، من كتلة واحدة في البرنامج. الحالي والمتوسط والأطول والاهتزاز، على الشاشة في EmberCORE."
---

## الجديد

- يقرأ FB_HLTX_TaskInfo إحصاءات المهمة نفسها إلى متغيرات عادية، وهي الأرقام التي يعرضها مراقب المهام في CODESYS.

- سمِّ النسخة `HLTX_Task<name>` ويحتفظ بها HotLoop for CODESYS دون تغيير في ملفه.

- يسرد EmberCORE كل مهمة ضمن أزمنة المسح لوقت تشغيلها: الدورة الحالية والمتوسطة والأطول، والاهتزاز.

- المشروع على 1.3.0 يعمل كما كان. الكتلة موجودة فقط عندما تعلنها.

يمكنك الآن أن ترى كم تستغرق كل مهمة في كل وقت تشغيل CODESYS دون جلسة تتبع. تضع كتلة واحدة إحصاءات المهام الخاصة بوقت التشغيل في متغيرات عادية، ويقرؤها HotLoop وEmberCORE. المشروع على 1.3.0 يرسل البايتات نفسها كما كان.

ثبّت `.library` الجديدة، أو افتح `.package` بواسطة CODESYS Installer. غيّر إصدار المكتبة في Library Manager في مشروعك إلى 1.4.0.0 ثم ترجم. ويأتي HotLoop Alarms 1.0.0.0 معها دون تغيير.

نزّل `.library` أو `.compiled-library` أو `.package` الخاصة بـ Transmitter. وأضف `.library` أو `.compiled-library` الخاصة بـ HotLoop Alarms. كلاهما على [hotloop.io/hotloop-transmitter/1.4.0/](https://hotloop.io/hotloop-transmitter/1.4.0/HotLoopTransmitter-1.4.0.library). تحقق من الملفات بواسطة `SHA256SUMS` في المجلد نفسه. والباقي في [صفحة التثبيت](https://hotloop.io/docs/transmitter/install/).

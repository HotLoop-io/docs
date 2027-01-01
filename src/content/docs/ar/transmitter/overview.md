---
title: "HotLoop Transmitter: نظرة عامة"
description: "انشر قيم PLC على الشبكة بصيغة OPC UA PubSub (UADP) بمكتبة CODESYS واحدة مكتوبة بلغة Structured Text. بلا مكتبة أخرى وبلا أداة ضبط."
---

يضع HotLoop Transmitter قيم PLC على الشبكة بصيغة OPC UA PubSub وفق الجزء 14. إنه مكتبة تضعها في مشروع CODESYS. وهو ناقل بمعنى حلقة القياس: يضع قيمة العملية على الخط ليقرأها أي طرف.

مكتوبة بلغة Structured Text فوق UDP الخاص بـ `SysSocket`. لا تحتاج إلى مكتبة أخرى ولا ترخيصًا إضافيًا ولا أداة ضبط. تضيف المكتبة وتستدعي كتلة دالة واحدة مرة في كل دورة، ثم تخرج رسالة UADP NetworkMessage في كل فترة نشر إلى عنوان unicast أو مجموعة multicast.

تكفي بضعة أسطر من Structured Text ليغذّي PLC يعمل بـ CODESYS كل مشترك في OPC UA PubSub، بما فيه HotLoop. تحمل كل رسالة طابعًا زمنيًا من ساعة PLC، ويعطّله `bTimestamp`.

## تعمل داخل دورة مسح PLC نفسها، بلغة Structured Text

تعمل المكتبة داخل دورة مسح PLC نفسها، في بيئة تشغيل IEC 61131-3، ويشير إليها المشروع. تنفّذ بيئة CODESYS لغة Structured Text، ولهذا كُتبت المكتبة بها. أما الاختبارات والأدوات المحيطة بها (أداة الالتقاط وأداة التحقق) فمكتوبة بلغة Go.

## انشر أولى قيمك في خطوتين

1. ثبّت `HotLoopTransmitter-1.3.0.library` من Tools, Library Repository, Install، أو ثبّت `HotLoopTransmitter-1.3.0.package` بواسطة CODESYS Installer. ثم أضفها إلى Library Manager في المشروع. تجد التنزيلات والتفاصيل في [صفحة التثبيت](/ar/transmitter/install/).
2. عرّف ناشرًا (publisher)، وأضف المتغيرات التي تريد نشرها مرة واحدة عند البدء، ثم استدعِه في كل دورة:

```iecst
PROGRAM PLC_PRG
VAR
    pub : HLTX.FB_HLTX_Publisher;
    bInit : BOOL;
END_VAR

IF NOT bInit THEN
    bInit := TRUE;
    pub.sDestination := '239.0.0.22';        // a unicast host or a multicast group
    pub.uiPort := 4840;
    pub.uiPublisherId := 1;
    pub.uiWriterGroupId := 1;
    pub.uiDataSetWriterId := 1;
    pub.tPublishingInterval := T#100MS;
    pub.AddReal(ADR(GVL.rTemperature));
    pub.AddBool(ADR(GVL.bRunning));
    pub.AddArray(ADR(GVL.aValues), HLTX.E_HLTX_Type.REAL_T, 250);
END_IF
pub.bEnable := TRUE;
pub();
```

تسرد [صفحة واجهة API](/ar/transmitter/api/) كل مدخل ومخرج وطريقة. وتعرض [صفحة صيغة الحزمة](/ar/transmitter/wire-format/) الحزمة بايتًا بايتًا، مع أقسام المواصفة التي تعرّف كل بايت.

## تحتفظ دورة المسح بزمنها

* لا يحجب أبدًا. المقبس غير حاجب، وتُبنى الرسالة في مخزن مؤقت ثابت.
* تكلفة الاستدعاء هي بناء رسالة واحدة، وتُدفع في دورات الإرسال فقط. في مهمة مدتها 20 ms مع ناشرين اثنين وتفعيل الطوابع الزمنية، يضيف نحو 9.6 us لكل دورة في المتوسط. تضيف الدورات التي ترسل ما بين 10 و100 us، وكانت أطول دورة في التشغيل 81 us. وقد تمدّد الإرسال الواحد على مضيف مشغول إلى ملّي ثوانٍ. تجد الأرقام المقيسة وحدودها في [صفحة التوقيت](/ar/transmitter/timing/).
* لا يؤدي خطأ المقبس أو العنوان الخاطئ أو قائمة الحقول الأكبر من اللازم إلى تعطل التطبيق أبدًا. تبلغ الكتلة عن `eState` و`eError` وتحصي الفشل، ويواصل البرنامج المسح.
* تتسع كل رسالة في حزمة واحدة، بحد أقصى 1472 بايت، فلا يحدث أي تجزؤ. وقائمة الحقول التي لا تتسع تضع الكتلة في `ConfigError` ولا يُرسل شيء.

## الإثبات: عملت على CODESYS Control for Linux وعلى جهاز فعلي

عملت على CODESYS Control for Linux SL 4.22.0.0 وعلى جهاز فعلي (2026-11-17). تعرض [صفحة التوقيت](/ar/transmitter/timing/) و[صفحة الإثبات](/ar/transmitter/proof/) ما جرى تشغيله وما جرت قراءته.

هل تشغّله في مصنع؟ تغطي صفحة [استخدام HotLoop في الأعمال](/ar/business/) الترخيص وطريقة التواصل معنا.

## الترخيص

HotLoop Source License Agreement 1.0، مثل كل منتجات HotLoop. بموجب HotLoop Source License Agreement 1.0، استخدامه مجاني وشيفرته المصدرية متاحة. يتحول كل إصدار إلى AGPL-3.0 أو أحدث بعد أربع سنوات من صدوره. يتيح لك القسم 5 تضمين المكتبة في مشاريع PLC الخاصة بك وتسليم النتيجة المترجمة أو بيعها، وليس المكتبة نفسها أبدًا. تجد النص في [صفحة الترخيص](https://hotloop.io/license/).

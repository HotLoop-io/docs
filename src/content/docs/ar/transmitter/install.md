---
title: "تثبيت HotLoop Transmitter"
description: "ثبّت المكتبة في مستودع مكتبات CODESYS وأضفها إلى مشروعك، ثم عالج أي خطأ في الكتلة من الجدول."
---

تحتاج إلى CODESYS 3.5 SP22 أو أحدث، وإلى runtime يحتوي هدفه على المكوّنين SysSocket وSysTimeRtc. تحتوي بيئات CODESYS Control لنظام Linux SL على كليهما. المكوّن SysTimeRtc جديد في الإصدار 1.1.0 ويوفّر الطابع الزمني.

## ثبّت كل شيء دفعة واحدة باستخدام CODESYS Installer

منذ الإصدار 1.1.0 يتضمن الإصدار أيضًا الملف `HotLoopTransmitter-1.3.0.package`، وتجده على https://hotloop.io/hotloop-transmitter/1.3.0/HotLoopTransmitter-1.3.0.package. ثبّته عبر CODESYS Installer في بيئة التطوير: Tools, CODESYS Installer. أو تجاوز النافذة واستخدم سطر الأوامر الخاص به، `PackageManagerCLI.exe --profile="<your profile>" --install=<file>.package --targetProfiles="<your profile>"`. يضع Installer المكتبة في مستودع مكتبات ذلك الملف الشخصي تحت اسم الشركة HotLoop. ثم انتقل إلى الخطوة 3 أدناه. الحزمة هي المكتبة نفسها الموجودة في الملف `.library`، داخل ZIP يقرؤه Installer، لذلك تعطي الطريقتان المكتبة نفسها.

## ثبّت من ملف المكتبة خطوة بخطوة

1. نزّل `HotLoopTransmitter-1.3.0.library` من https://hotloop.io/hotloop-transmitter/1.3.0/HotLoopTransmitter-1.3.0.library وتحقق منه مقابل `SHA256SUMS` في المجلد نفسه (`sha256sum -c SHA256SUMS`).
2. في بيئة تطوير CODESYS: Tools, Library Repository, Install، ثم اختر الملف. صار الآن في المستودع تحت الشركة HotLoop.
3. في مشروعك، افتح Library Manager للتطبيق، ثم Add Library، واختر HotLoop Transmitter. تأتي SysSocket وSysTimeRtc ومكتبات واجهاتهما معها كاعتماديات ولا تحتاج منك إلى شيء.
4. عرّف `HLTX.FB_HLTX_Publisher`، وأضف حقولك، واستدعِه في كل دورة (المثال في README).
5. نزّل إلى وحدة التحكم. يجب أن يكون الوجهة قابلًا للوصول من شبكة وحدة التحكم؛ وفي multicast يجب أن تمرّر مبدّلات الشبكة المجموعة.

الملف `.compiled-library` هو المكتبة نفسها بدون شيفرتها المصدرية. ثبّت هذا الملف إذا أردت إبقاء Structured Text مخفيًا في Library Manager. وهو في المجلد نفسه باسم `HotLoopTransmitter-1.3.0.compiled-library`.

أي مستمع UDP على منفذ الوجهة يُظهر لك ما يصل. ويكفي برنامج صغير بلغة Go، لأنه يستمع على منفذ أو ينضم إلى مجموعة multicast. ويطبع كل datagram في سطر JSON مع تمثيله السداسي عشري.

## أضف HotLoop Alarms لإنذارات وحدة PLC نفسها

منذ الإصدار 1.2.0 يحتوي المجلد نفسه أيضًا على `HotLoopAlarms-1.0.0.0.library` و`HotLoopAlarms-1.0.0.0.compiled-library`. وهما المكتبة الخاصة بإنذارات وحدة PLC نفسها. ثبّت أيًّا منهما بالطريقة نفسها التي ثبّتّ بها مكتبة Transmitter وأضفه إلى Library Manager في التطبيق. يحتاج المشروع إلى Alarm Configuration، ويقرأ HotLoop 4.23.6 وما بعده هذه الكتلة.

## عالج خطأ الكتلة من الجدول

| `eError` | المعنى | ما يجب فعله |
|---|---|---|
| `NoFields` | لم تُضَف أي حقول | استدعِ طريقة `Add` قبل التفعيل |
| `BadInterval` | قيمة `tPublishingInterval` أقل من 1 ms | اضبطها |
| `BadAddress` | `sDestination` ليس عنوان IPv4 منقّطًا | صحّحه |
| `SocketCreate`, `SocketOption` | رفضت بيئة التشغيل استدعاء مقبس؛ رمزه في `diLastSocketResult` | تعيد الكتلة المحاولة بنفسها بعد `tRetry` |
| `TooBig` | الحقول لا تتسع في 1472 بايت | انشر عددًا أقل، أو استخدم ناشرَين بمعرّفي writer id مختلفين |
| `BadField` | مُسح عنوان محفوظ | نفّذ `Clear()` وأضف الحقول من جديد |

---
title: "أجهزة البروتوكولات التسلسلية والنصية"
description: "اربط أجهزة استقبال AV وأجهزة العرض والشاشات والمصفوفات والإضاءة ومعدات المسابح ببرنامج تشغيل واحد. اكتب التعريفات واختبرها وشاركها بنفسك."
sidebar:
  badge:
    text: Next release
    variant: caution
---

:::caution[قادم في الإصدار التالي]
HotLoop core 4.25.7 هو أحدث إصدار ولا يتضمن بعد ما تصفه هذه الصفحة. لن يطابق تثبيت 4.25.7 هذه الصفحة.
:::

تتحدث معدات كثيرة بأسطر نصية أو بإطارات بسيطة عبر مقبس أو منفذ تسلسلي. ويشمل ذلك أجهزة استقبال AV وأجهزة العرض والشاشات ومبدّلات المصفوفات ومعالجات الإضاءة ومتحكمات المسابح والإنذار. لدى HotLoop برنامج تشغيل واحد لها جميعاً، `serialdef`، والبروتوكول ليس في برنامج التشغيل. إنه **تعريف** يُكتب داخل HotLoop. فيه ملف YAML صغير للتأطير. وفيه سكربت Lua اختياري في بيئة معزولة لما لا يستطيع القالب قوله. وفيه ناقلات اختبار يجب أن تنجح قبل الحفظ. تأتي نحو خمس وعشرين عائلة. يستطيع أي شخص أن يكتب واحداً ويضيفه ويشاركه.

## إضافة جهاز

1. أضف جهازاً بالبروتوكول `serialdef`.
2. يقول العنوان أين وكيف، كما يبيّن هذا الجدول:

| العنوان | ما يفعله |
|---|---|
| `192.168.1.40` أو `192.168.1.40:23` | بروتوكول نصي على مقبس، على منفذ التعريف عندما لا يُعطى منفذ |
| `tcp://host:4999` | الشيء نفسه، مصرَّح به؛ وكذلك محوّل تسلسلي في وضع المقبس العادي |
| `rfc2217://host:4001` | منفذ تسلسلي على محوّل شبكي يتحدث RFC 2217. تُرسل سرعة الباود وبتات البيانات والتكافؤ وبتات التوقف إلى المحوّل، فتصل إعدادات التعريف إلى الخط |
| `serial:/dev/ttyUSB0`, `/dev/ttyUSB0`, `COM3` | منفذ تسلسلي لهذا الجهاز، مثل محوّل USB |

3. الخيارات: `{"definition":"denon-avr-telnet"}`. وفيما يلي كلها. `definition` هو المعرّف. و`version` يثبّت إصداراً، والفارغ هو الأحدث. و`transport` (`type` و`port` و`baud` و`dataBits` و`parity` و`stopBits`) يتجاوز إعدادات الخط في التعريف نفسه. تذهب `username` و`password` و`setId` إلى سكربت التعريف. ويقرؤها السكربت كـ `opts.username` و`opts.password` و`opts.id`. و`staleSeconds` يجعل الحالة الأقدم من ذلك تُقرأ سيئة.
4. الوسوم. عنوان الوسم هو **حالة** يقرؤها التعريف (`power` و`volume`). أو هو **إجراء** يستطيع التعريف إرساله. ومن الأمثلة `action:power_on` و`action:output_set?id=3` بمعاملات ثابتة. الحالة للقراءة فقط ما لم يقل إجراء في التعريف إنه `sets` لها. عندئذ تُرسل الكتابة على الوسم ذلك الإجراء بالقيمة المكتوبة. يسرد Browse كل حالة وإجراء في التعريف.

يعمل التعريف نفسه بلا تغيير عبر مقبس ومحوّل تسلسلي شبكي ومنفذ تسلسلي USB. يتغير العنوان فقط (وإعدادات الخط). يُعدّ الخط القائم مع جهاز صمت منقطعاً. يحدث ذلك عندما لا يقول الجهاز شيئاً طوال ثلاثة أضعاف أبطأ استعلام له. عندئذ تعيد بيئة التشغيل الاتصال، كما تفعل مع كل برنامج تشغيل.

Modbus ليس بروتوكولاً نصياً. وبرنامج تشغيل Modbus في HotLoop يتحدث بالفعل Modbus TCP وRTU وRTU المنقول عبر نفق TCP. فالمحوّل في وضع Modbus (USR-W610 أو بوابة Waveshare أو Elfin EW11) جهاز Modbus. برنامج التشغيل النصي مخصص للوضع الخام ووضع RFC 2217 في المحوّل.

## تعريف

```yaml
id: denon-avr-telnet            # lower case; the name a device's options use
version: 1.0.0                  # semver; every save is a new version, never a replacement
label: Denon AVR (telnet or RS-232)
transport: { type: tcp, port: 23, baud: 9600 }     # tcp, rfc2217 or serial; the device can override
framing:
  encoding: ascii               # ascii, utf8 or binary
  terminator: "\r"              # ends a frame, both ways; send_terminator to differ
  idle_timeout_ms: 200          # or end a frame after this much silence
  gap_ms: 50                    # least time between two commands sent
checksum: none                  # none, sum8, neg8, xor8, crc16-modbus, crc16-xmodem, crc32
polling:
  - { command: "PW?", every_s: 30 }
map:
  - action: power_on
    format: "PWON"
  - action: volume_set
    format: "MV{volume:02d}"    # {name:03d}, {name:02x}, {name:.1f}, {name:s}; {{ and }} are braces
    param: volume               # what the one value written to a tag is called in the format
    sets: volume                # writing the tag called volume sends this
  - state: power
    match: "^PW(ON|STANDBY)$"   # a regular expression (Go's syntax)
    value: "$1"                 # default: group 1, or the whole match
tests:
  - { in: "PWON\r", state: { power: "ON" } }
  - { action: power_on, out: "PWON\r" }
```

كل ما يستطيع التعريف قوله:

* **transport**: `type` و`port` و`baud` و`data_bits` و`parity` (`none` و`even` و`odd`) و`stop_bits`.
* **framing**: `encoding` و`terminator` و`send_terminator` و`fixed_length` و`idle_timeout_ms` و`max_frame` و`gap_ms` و`reply_timeout_ms`. قيمة `max_frame` الافتراضية 4096، ويُقطع هناك السطر الذي لا ينتهي. وقيمة `reply_timeout_ms` الافتراضية 2000. يستطيع سكربت `frame()` تأطير ما لا تستطيعه هذه.
* **checksum**: اسم، أو `{type, encode: raw|hex, lower}`. يُلحق بما يُرسل (قبل المنهي)، وفيما يُستقبل يُتحقق منه ويُزال. الإطار ذو الفحص الخاطئ يُسقط ويُعدّ، ولا تُقرأ حالاته. يُبقي `verify: false` الإزالة ويُسقط الفحص.
* **connect**: أوامر تُرسل في كل مرة تُفتح فيها الجلسة. **chat**: أزواج `{match, send}` تردّ على مطالبة يتركها الجهاز دون إنهاء السطر (`login:`)، مرة واحدة لكل جلسة. **keepalive**: استعلام يُرسل فقط على خط هادئ.
* **polling**: `command` (نص حرفي، مع إضافة الفحص والمنهي) أو `action` (إجراء من الخريطة)، و`every_s`، و`reply`. و`reply` تعبير يجب أن تطابقه الإجابة.
* **map**: قواعد `action` (`format` و`param` و`sets` و`reply`) وقواعد `state` (`match` و`value` و`lookup`). قد يحمل اسم الحالة ما وجدته المطابقة: `state: "zone${1}_volume"`. كل قاعدة حالة تطابق إطاراً تضبط حالتها، فيمكن لإطار واحد أن يضبط عدة حالات.
* **discovery**: ما هو معروف عن العثور على الجهاز (`method` و`name`)؛ يصف، والعنوان يتصل.
* **tests**: ناقلات اختبار. تغذّي الناقلة `{in, state}` بايتات (`in_hex` للثنائي) وتفحص الحالات التي تعطيها. وتقول الناقلة `{in, ignored: true}` إنها لا تعطي شيئاً. وتقول الناقلة `{in, dropped: true}` إن الإطار مرفوض (فحص خاطئ). وتفحص الناقلة `{action, params, out}` البايتات التي يرسلها إجراء.
* **script**: Lua، أدناه.

المفتاح الذي يستخدمه التعريف ولا يعرفه HotLoop خطأ. وكذلك كل تعبير نمطي لا يُترجَم. وكذلك صيغة فيها حقل لا يستطيع ملؤه. وكذلك فحص ليس لديه. وكذلك تعريف بلا ناقلات اختبار. يُبلَّغ عن كل مشكلة، لا عن الأولى فقط.

## نصف Lua

لما لا يستطيع YAML قوله: ترويسة ببادئة طول، وفحص على جزء من إطار، وإجابة ثنائية، وJSON. السكربت هو Lua 5.3، تشغّله Lua مكتوبة بلغة Go، دون cgo ودون مكتبة C. يملك Lua 5.3 ما يحتاجه البروتوكول: أعداداً صحيحة 64 بتاً ومعاملات بتّية. ويملك `string.pack` و`string.unpack`. يُعطى كل استدعاء لسكربت ميزانية من دورات المعالج والذاكرة والوقت الفعلي. تُوقفه الآلة الافتراضية لحظة نفاد أي منها، أينما كان. ويشمل ذلك `while true do end` ومطابقة نمط لا تنتهي. ويشمل سلسلة تتضاعف حتى تنفد ذاكرة الجهاز. يقول الخطأ أيّها. يضيع الإطار، ويبقى برنامج التشغيل وكل الاتصالات الأخرى قائمة.

يرى السكربت `base` و`string` و`table` و`math` و`utf8`، ولا شيء غيرها. ليس لديه `io` ولا `os` ولا `package` ولا `debug` ولا `coroutine`. وليس لديه `load` ولا `dofile` ولا `loadfile` ولا `require` ولا `print`. لا ملف ولا عملية ولا شبكة ولا طريقة لتحميل مزيد من الكود. مخرجه الوحيد هو `hl`. يوفّر `hl.sum8` و`hl.neg8` و`hl.xor8`. ويوفّر `hl.crc16_modbus` و`hl.crc16_xmodem` و`hl.crc32`. وكل منها يعيد بايتات الفحص الخام. ويوفّر أيضاً `hl.md5` و`hl.sha256` و`hl.hex` و`hl.unhex` و`hl.json_decode` و`hl.json_encode` و`hl.log`. يُخبَر عن الجهاز كـ `opts` (`opts.username` و`opts.password` و`opts.id`).

الخطاطيف كلها اختيارية، وكلها دوال عامة:

| الخطاف | يُستدعى | يعيد |
|---|---|---|
| `frame(buf)` | مع البايتات المستلمة حتى الآن | كم بايتاً من `buf` تشكّل إطاراً كاملاً؛ و`0` يعني نحتاج المزيد؛ ورقم سالب لإسقاط هذا العدد |
| `parse(frame)` | مع كل إطار (الفحص تم التحقق منه وإزالته) | جدول من `state = value`، أو لا شيء |
| `format(action, params)` | لإجراء ليس في إدخال الخريطة له `format` | البايتات المراد إرسالها، بالضبط (السكربت يملك التأطير) |
| `on_connect()` | عند فتح الجلسة | قائمة سلاسل بايتات للإرسال |
| `prepare(text)` | للنص الخارج، قبل فحصه ومنهيه | النص المراد إرساله: بادئة طول، رمز دخول |

الحدود لكل استدعاء: 5,000,000 دورة و16 MiB و250 ms.

## المحرر ووحدة التحكم الحية

**Build, Serial protocols** هي المكتبة. تعرض ما يأتي معها، وما كتبه هذا المصنع أو ثبّته، وما يتحدث به كل تعريف ومن يستخدمه. افتح واحداً لتحريره. يُفحص التعريف أثناء الكتابة. تظهر كل مشكلة، وتُنفَّذ كل ناقلة اختبار كما ستُنفَّذ في برنامج التشغيل. **لا يمكن حفظ التعريف إلا بعد نجاح ناقلات اختباره**. والحفظ ينشئ دائماً إصداراً جديداً، ويجب أن يكون الإصدار في الملف أعلى من الأحدث. التعريفات المرفقة للقراءة فقط؛ انسخ واحداً لتغييره.

وحدة التحكم على يمين المحرر. أعطها عنواناً فتتصل بالمسودة. تعرض كل بايت مرسل ومستلم (نصاً وبالست عشري)، وكل حالة أعطتها الإطارات وكل خطأ. وترسل نصاً (يُضاف المنهي والفحص؛ وتتوفر أيضاً "تماماً كما كُتب" والست عشري). وترسل إجراءً بمعاملاته. وتنتظر إجابة تطابق تعبيراً تعطيه. أو اربطها بجهاز يشغّل التعريف بالفعل، لتراقب وترسل عبر جلسته الخاصة. لا يمكن فتح منفذ تسلسلي، أو جهاز يسمح بعميل واحد، مرتين. ترسل وحدة التحكم بايتات إلى المعدات، لذلك فهي `protocols.console`، للمسؤول.

## المشاركة

ينتقل التعريف كـ **حزمة**. ينشئ `GET /api/protocols/defs/{id}/bundle` الملف. ويثبّت `POST /api/protocols/defs/import` واحدة. تحمل الحزمة توقيع موقِّع. الموقِّعون الذين تثق بهم العقدة موجودون في الملف الذي يسميه `HOTLOOP_PROTOCOL_SIGNERS`. ويحتوي على واحد `name base64-ed25519-public-key` في كل سطر. الحزمة التي يتحقق توقيعها تُثبَّت كـ **signed** وتعمل بثقة الحزم المرفقة. وتلك التي بلا توقيع تُثبَّت كـ **community**. تعمل مع ذلك، لكن في البيئة المعزولة بنصف الميزانية ودون بيانات اعتماد (`opts` يحتوي `id` فقط). وتحمل الشارة حتى يوقّعها مراجع. التوقيع الموجود والخاطئ يُرفض. يستطيع المستخدم دائماً إبقاء تعريف خاصاً: التعريف المحفوظ هنا ملك المصنع نفسه.

## ما يأتي معه

يأتي كل تعريف مع ناقلات اختبار يجب أن تنجح. نحو خمس وعشرين عائلة في العلبة:

| العائلة | كيف تتحدث |
|---|---|
| Denon AVR (`denon-avr-telnet`) | ASCII, CR, TCP 23 |
| Marantz AVR (`marantz-avr-telnet`) | مجموعة الأوامر نفسها كما في Denon |
| Onkyo, Integra, Pioneer (`onkyo-eiscp`) | eISCP، TCP 60128، ترويسة من 16 بايت، سكربت قصير |
| Yamaha YNCA (`yamaha-ynca`) | `@SUBUNIT:FUNCTION=VALUE`, CRLF, TCP 50000 |
| PJLink (`pjlink`) | ASCII، TCP 4352، مع مصافحة كلمة المرور md5 |
| Epson ESC/VP21 (`epson-escvp21`) | ASCII, CR, RS-232 |
| Sony ADCP (`sony-adcp-projector`) | ASCII, TCP 53595 |
| BenQ (`benq-projector-rs232`) | `\r*pow=on#\r` |
| Sony Bravia (`sony-bravia-simple-ip`) | Simple IP، أسطر من 24 بايت، TCP 20060 |
| LG تجاري (`lg-commercial-display`) | `ka 00 01`، تنتهي الردود بـ `x` |
| Samsung MDC (`samsung-mdc`) | ثنائي، 0xAA، مجموع، سكربت |
| Lutron Integration (`lutron-integration`) | `#OUTPUT,3,1,75`، دخول telnet |
| Global Cache iTach (`globalcache-itach`) | ASCII, TCP 4998 |
| Russound RIO (`russound-rio`) | `GET`/`SET`/`WATCH`, TCP 9621 |
| Nuvo Grand Concerto (`nuvo-grand-concerto`) | `*Z1VOL33`, `#Z1,ON,SRC4,VOL60`, 57600 |
| Pentair IntelliCenter (`pentair-intellicenter`) | JSON مفصول بأسطر جديدة، TCP 6681، سكربت |
| Jandy AquaLink RS (`jandy-aqualink-rs`) | `#POOLTMP ?` و`!00 POOLTMP = 75 F` على RS Serial Adapter |
| CoolMasterNet (`coolmasternet`) | `ls2`, `on L1.100` |
| Elk M1 (`elk-m1`) | `06as0066`، طول وفحص من رقمين، سكربت |
| DSC IT-100 (`dsc-it100`) | أوامر من ثلاثة أرقام، فحص من رقمين |
| Extron SIS (`extron-sis`) | `2!`, `In2 All` |
| Kramer Protocol 3000 (`kramer-protocol-3000`) | `#ROUTE 1,1,2`, `~01@ROUTE 1,1,2 OK` |
| Victron VE.Direct (`victron-vedirect`) | وضع النص، حقل واحد في كل سطر |
| Anthem MRX (`anthem-mrx`) | `Z1POW1;` |
| Rotel (`rotel-ascii`) | `power_on!`, `power=on$` |

أي شيء آخر يتحدث بالنص أو بإطارات بسيطة هو تعريف تكتبه في المحرر، في مواجهة الجهاز. شُغّلت وسائل النقل في مواجهة برنامج كتبه شخص آخر: انظر [بروتوكولات النص والتسلسلي](/ar/iot/protocols/).

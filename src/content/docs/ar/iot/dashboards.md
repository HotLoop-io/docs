---
title: "HMI عالي الأداء وHMI ويب"
description: "برنامج HMI عالي الأداء وHMI ويب في المتصفح. يعمل HotLoop Glass على لوحة وعلى جدار وعلى هاتف. مجاني وبلا مفاتيح ترخيص."
sidebar:
  label: "Glass"
---

HotLoop Glass هو المكان الذي تعيش فيه شاشات المصنع، وشاشة Glass صفحة من البطاقات بناها أحدهم. مؤشرات، واتجاهات، وقوائم كيانات، وزر يشغّل المضخة، ومخطط أرضية تقع عليه درجات الحرارة حيث توجد المناطق. ابنِ منها ما يحتاجه المصنع، وأعطِ كلًّا منها للأدوار التي تحتاجه أو للشاشة الواحدة التي يعيش عليها، وتصبح لوحة Board القديمة واحدة منها فقط.

It is in HotLoop IoT, Edge and Gateway. The Edge Relay has no UI and no Glass screens. Glass panel mode is built out of this page and nothing else, which is the reason the rest of it is the way it is.

## HMI عالي الأداء مبني وفق ISA-101

الشاشات المزدحمة تبطّئ المشغّلين. يمنحك HotLoop Glass شاشات تشغيل عالية الأداء وفق ISA-101 تبقى هادئة حين يشتد انشغال الخط. [تحدّث مع مهندس](https://hotloop.io/talk-to-an-engineer/).

## HMI وفق ISA-101 يقرأه المشغّلون بنظرة واحدة

HMI وفق ISA-101 هو الطريقة التي تُبقي بها الصورة نظيفة. يتبع HotLoop Glass هذه الممارسة ليرى فريقك حالة الخط لا جدارًا من الألوان. [جرّب HotLoop مجانًا](/ar/iot/install/).

## HMI ويب وبرنامج HMI قائم على الويب في المتصفح

كفّ عن بناء عميل مختلف لكل محطة. HotLoop Glass هو HMI ويب وبرنامج HMI قائم على الويب تفتحه في المتصفح. [جرّب HotLoop مجانًا](/ar/iot/install/).

## HMI للجوال وHMI في المتصفح على الجهاز الذي تملكه بالفعل

HMI للجوال وHMI في المتصفح يعنيان الشاشة نفسها على هاتف أو جهاز لوحي أو لوحة. وHotLoop Glass هو تلك الشاشة، وهو برنامج HMI متجاوب: تخطيط واحد يتكيّف من حاسوب اللوحة إلى الهاتف. [نزّل HotLoop](/ar/iot/install/) وافتح Glass على هاتفك.

## لماذا بُنيت بهذه الطريقة

**A card commands nothing.** The first design question for any page of buttons is whether the page is a second way to run the plant. It isn't. A card names a tag, an entity, a script or a recipe, and the browser does what every other screen does with them. A write button posts to `POST /api/write`. An entity's controls call `POST /api/services`. A script button opens the Scripts screen's run prompt and a recipe card opens the Recipes screen's apply drawer. Every one of those has its own permission and meets Safe writes, so a Glass screen can't be a way round either. What `dashboards.write` guards is who decides what the buttons are, which is an engineer's call and is admin-only for the same reason writing a script is.

النتيجة: شاشة Glass يحفظها مسؤول لا تفعل شيئًا حتى يضغط مشغّل على شيء، وما يفعله الضغط هو بالضبط ما يفعله الضغط عليه في أي شاشة أخرى، وصولًا إلى صف سجل التدقيق.

**A layout is a flow, not coordinates.** Cards go in reading order. Each says how wide it is out of twelve columns and how tall in rows, and knows nothing about where it lands. Twelve columns on a panel PC, six on a laptop with another window beside it, two on a tablet, one on a phone. A layout of pixel positions is right on exactly the screen it was drawn on, and Glass panel mode has to be right on whichever screen the machine has.

النتيجة: لا أحد يبني نسخة الهاتف أبدًا. فلا وجود لها.

**الحفظ يسمّي الإصدار.** تعديل شخصين لشاشة Glass واحدة أمر يحدث عند تبديل الورديات. يحمل الحفظ رقم `version` الذي فُتحت عليه شاشة Glass، ويُرفض الرقم القديم برمز `409` يقول من سبق. من دون ذلك يمسح ثاني من يضغط حفظ عمل ظهيرة الأول دون أن يرى أي منهما ذلك.

## النموذج

```json
{
  "id": "line-2",
  "name": "Line 2",
  "description": "The extruder, for the floor.",
  "kind": "cards",
  "roles": ["operator", "admin"],
  "homeFor": ["operator"],
  "screens": ["line-2-panel"],
  "position": 1,
  "version": 3,
  "cards": [
    {"id": "temp", "type": "gauge", "title": "Zone 1", "w": 3, "h": 3,
     "config": {"tag": "press-01/Zone1_Temp"}},
    {"id": "go", "type": "button", "w": 3, "h": 1,
     "config": {"tag": "line-02/Speed", "value": 250, "label": "Run at 250", "confirm": true}}
  ]
}
```

- **`id`** حروف صغيرة وأرقام وشرطات وشرطات سفلية، ويبدأ بحرف. هو في العنوان ولا يتغير أبدًا. و`wall` هو معرّف لوحة الحائط.
- **`kind`** هو `cards`، أو `wall` للوحة الحائط.
- **`roles`** هي الأدوار التي تُعرض عليها شاشة Glass. الفارغ يعني كل الأدوار. من يملك `dashboards.write` يرى كل شاشة Glass مهما قالت، لأن عليه أن يستطيع إصلاح شاشة Glass التي لا يستطيع غيره فتحها. والدور الذي لا تُعرض عليه شاشة Glass يحصل على `404` لها باسمها، فلا يستطيع المشاهد أن يعرف ما هو موجود بمجرد السؤال.
- **`homeFor`** هي الأدوار التي تُفتح لها شاشة Glass حين تدخل دون عنوان يطلب شيئًا. للدور شاشة Glass واحدة على الأكثر، ويجب أن تُعرض شاشة Glass على الأدوار التي هي رئيسية لها.
- **`screens`** هي الشاشات الفعلية التي تخصّها. اسم الشاشة يعود إلى شاشة Glass واحدة.
- **`position`** يرتّب مبدّل اللوحات. الجديدة تذهب في النهاية.
- **`cards`** بترتيب القراءة، حتى 60 في كل شاشة Glass، و2 ميغابايت لها كلها.
- **`version`** يزداد بواحد مع كل حفظ.

البطاقة هي `id` (فريد داخل شاشة Glass وتصنعه الصفحة)، و`type`، و`title` اختياري، و`w` (من 1 إلى 12) و`h` (من 1 إلى 8)، و`config` يعتمد على النوع. اترك `w` و`h` وسيُستخدم الحجم الافتراضي للنوع. يُفحص الإعداد بصرامة: المفتاح الذي ليس في النوع خطأ، وما يُخزَّن فيه كل القيم الافتراضية مملوءة. البطاقة التي تسمّي وسمًا أو كيانًا أو سكربتًا أو وصفة غير موجودة تُرفض عند حفظ شاشة Glass. والزر على وسم غير معلَّم بأنه قابل للكتابة، أو زر رقمه خارج نطاق الوسم، يُرفض أيضًا: فالبوابة سترفض كل ضغطة، ويجب أن يسمع ذلك من يبني شاشة Glass لا من يضغط.

## البطاقات

| النوع | ما هي | الإعداد | الحجم الافتراضي |
|---|---|---|---|
| `status` | الأجهزة العاملة والوسوم التي تبلّغ والإنذارات وأرشيف البيانات التاريخية ومدة التشغيل: شريط Board | لا شيء | 12 x 1 |
| `gauge` | وسم واحد كمؤشر Board الدائري، مع نطاقه وحدود إنذاره معلَّمة | `tag` | 3 x 3 |
| `value` | وسم واحد كرقم كبير، ملوّن بحسب حالة إنذاره | `tag`، `decimals` | 3 x 2 |
| `trend` | حتى ستة وسوم على مدى من 15 دقيقة إلى أسبوع | `tags`، `minutes`، `labels` | 6 x 3 |
| `entities` | الكيانات التي تختارها، كل منها ببلاطته وأدوات تحكمه | `entities` (حتى 30) | 6 x 3 |
| `alarms` | قائمة الإنذارات، مع إقرار لمن يحق له | `outstanding`، `limit`، `devices`، `equipment` | 6 x 3 |
| `button` | يكتب قيمة واحدة إلى وسم واحد، بعد أن يسأل | `tag`، `value`، `label`، `confirm` | 3 x 1 |
| `script` | يشغّل سكربتًا عبر نافذة شاشة السكربتات | `script`، `label` | 3 x 1 |
| `recipe` | يختار وصفة من ثماني وصفات على الأكثر ويفتح درج تطبيقها | `recipes` | 4 x 2 |
| `markdown` | نص: عناوين وقوائم وخط عريض ومائل وشيفرة وروابط http(s) | `text` | 4 x 2 |
| `camera` | لقطة تتجدد، أو بث JPEG للحركة | `url`، `stream`، `refreshSec` | 6 x 4 |
| `map` | مخطط أرضية عليه وسوم حية | `image`، `markers` | 6 x 5 |
| `setpoint` | رقم يُدخل لوسم واحد، مع حدود ووحدة وتأكيد، وما يبلّغ به الجهاز بعد ذلك | `tag`، `label`، `min`، `max`، `step`، `unit`، `decimals`، `confirm` | 3 x 3 |
| `symbols` | صورة آلة أو عملية: رموز موضوعة بالبكسل على خلفية، تصل بينها أنابيب، ومرسومة من وسومها | `image` و`width` و`height` و`symbols` و`pipes` و`view` | 8 x 5 |

أمور تستحق المعرفة عن البطاقات التي ليست بديهية:

- **`button`** يرسل `value` بالنوع الذي حُفظ به. الرقم رقم، و`true` قيمة منطقية، والسلسلة نص. `1` و`1.0` كتابتان مختلفتان على PLC، والبوابة تقرّر بحسب نوع JSON، لذلك لا تحوّل البطاقة إحداهما إلى الأخرى. `confirm` مفعّل ما لم يُطفأ، وعندها يسأل "هذا يأمر معدات حقيقية" مع القيمة الحالية وسبب يدخل في سجل التدقيق (`Glass screen <id> / <card>` إن تُرك فارغًا). إطفاؤه لشاشة يكون فيها إبقاء الزر مضغوطًا هو المقصود، وهو قرار مهندس، وخيار "التأكيد قبل الكتابة" في شاشة الإعدادات يعيده إلى التفعيل.
- **`alarms`** تسرد إنذارات المصنع كله ما لم توجّهها إلى مكان. `devices` قائمة بمعرّفات الأجهزة. `equipment` قائمة بمعرّفات عقد المعدات من `GET /api/equipment`، من أي مستوى (موقع أو منطقة أو خط أو خلية)، وتمثل العقدة كل جهاز موضوع عندها أو تحتها، فتستطيع صفحة منطقة ما أن تعرض إنذارات المنطقة وحدها دون غيرها. مع الاثنين معًا يُسرد الإنذار إذا كان في أحدهما. اتركهما، أو اجعلهما فارغتين، فتكون البطاقة للمصنع كله، وهذا ما كانت عليه كل بطاقة حُفظت قبل هذه الحقول. يحسب الحد ما يبقى بعد المرشّح، ويظل `outstanding` يُسقط ما عاد إلى طبيعته وجرى إقراره. والبطاقة المحصورة في مكان لا إنذارات فيه تقول "هنا" حتى لا يقرأها أحد على أنها مصنع هادئ، والبطاقة التي حُذفت معداتها منذ ذلك الحين تقول ذلك بدلًا من عرض قائمة فارغة. تُخزَّن المعدات بمعرّف العقدة، فإعادة تسمية عقدة أو نقلها لا تكسر البطاقة. تُرفض شاشة Glass عند الحفظ إذا لم يكن جهاز أو عقدة موجودًا. في المنشئ تكتب المسار (`Plant 2 / Scrubbers / Kettle 3`) ويحتفظ هو بالمعرّف. تقرأ هذه البطاقة الشجرة، لذا يحتاج الدور إلى `equipment.read` (للمشغّلين والمشاهدين).

  ```json
  {
    "id": "kettle-alarms", "type": "alarms", "title": "Scrubber alarms", "w": 6, "h": 3,
    "config": { "outstanding": true, "limit": 10, "equipment": [14], "devices": ["oven-1"] }
  }
  ```
- **`trend`** يرسم النافذة التي طلبتها، منتهيةً الآن، وليس فقط المدى الذي صادف أن غطّته القراءات: `minutes: 480` محور لآخر ثماني ساعات بعلامة عند كل ساعة كاملة، بالمنطقة الزمنية لمن ينظر. الوسم الذي لم يتحرك خط مستقيم عند آخر قراءة جيدة له، لأن هذا ما يبدو عليه طاحون متوقف أو صمام مغلق، ولا يحتفظ الأرشيف التاريخي بقراءة إلا حين تتجاوز القيمة منطقتها الميتة، فقد توجد قراءة واحدة في النافذة أو لا توجد أي قراءة. لا شيء على الخط مُختلَق. ما كان يحمله الوسم حين بدأت النافذة هو آخر قراءة جيدة له قبلها (`GET /api/history` يقول ذلك بـ `carry=true`)، والخط هو تلك القيمة من بداية النافذة إلى أول قراءة داخلها. وبعد آخر قراءة يمتد إلى آخر مرة سُمع فيها من الوسم، ولا يتجاوز الآن أبدًا. لا خط قبل أول قراءة يملكها أحد، والوسم الذي كانت آخر قراءة له قبل النافذة سيئة لا ترحيل له إطلاقًا، لأن ما كان يحمله غير معروف. وفترة من القراءات السيئة فجوة، كما كانت دائمًا. قراءة واحدة وحدها خط إلى الآن، أو نقطة إن لم يكن هناك مكان لرسمه إليه.

  تسمّي وسيلة الإيضاح كل خط باسم الوسم نفسه، وهو الاسم ذاته الذي تعرضه بطاقة الرقم، دون الجهاز قبله. الخطان بالاسم نفسه من جهازين مختلفين يحتفظان بمعرّفيهما الكاملين لتميّز بينهما. `labels` كائن اختياري من وسم في `tags` إلى النص الذي تريده بدلًا منه، من 1 إلى 80 حرفًا، وتسمية وسم غير مرسوم تُرفض. ويحمل التلميح عند التمرير المعرّف الكامل بجانب التسمية دائمًا.

  ```json
  {
    "id": "mills", "type": "trend", "title": "Mill temperatures", "w": 6, "h": 3,
    "config": {
      "tags": ["plant-5-temperatures/Large Sand Mill Temperature", "plant-5-temperatures/Small Sand Mill Temperature"],
      "minutes": 480,
      "labels": { "plant-5-temperatures/Large Sand Mill Temperature": "Large mill" }
    }
  }
  ```
- **`camera`** تحمّل العنوان في المتصفح لا على الخادم. إعداد البطاقة مقروء لكل دور يفتح شاشة Glass، لذلك يُرفض عنوان فيه اسم دخول أو رمز عند حفظ شاشة Glass. استخدم عنوانًا على شبكة المصنع لا يحتاج إلى شيء، أو وكيلًا يضيف الدخول. تُجلب اللقطة الثابتة من جديد كل `refreshSec` ثانية مع معامل استعلام `_hl` حتى لا يعرض المتصفح الأولى إلى الأبد.
- **`map`** صورة وعلامات. الصورة عنوان http(s) أو صورة مرفوعة داخل البطاقة (png أو jpeg أو webp أو gif، حتى 500 كيلوبايت، تُخزَّن في البطاقة). العلامات وسوم، توضع بنسبة مئوية من عرض الصورة وارتفاعها فتبقى حيث وُضعت بأي حجم. هذا مخطط أرضية وليس خريطة شوارع: خريطة البلاطات تحتاج خادم بلاطات على الإنترنت، وحاسوب اللوحة في المصنع لا يصل إلى واحد عادةً.
- **`setpoint`** is for a number somebody types: a temperature, a speed, a   level. The field knows the tag's unit (or the card's `unit`) and its limits:   `min` and `max` together, or the tag's own range when the card gives none. A   card can only narrow the tag's range, never widen it, because Safe writes   refuses a value outside the tag's range whatever a card says; a card that   offers more is refused when the Glass screen is saved, and so is a card on a tag   that holds text or a switch (use a `button` for those). Outside the limits, off   the `step`, or not a number, the entry says so under the field and **Set** stays   off. **Set** asks first, with the current value and a reason for the audit   trail, unless the card was built with `confirm` off and Settings does not   override it, then it goes through `POST /api/write`: the master write switch,   the tag's writable flag, the role's permission and the audit row are the same as   for every other write. The card then waits for the device's reading to show the   value and watches it for two seconds more, and says what the device holds:   "Read back 70 C from the device: it is the value sent"; or, if the PLC took the   write and brought it back to its own limit, "The device took 70 C and then   changed it to 60 C"; or, if the reading never showed it, "The device reports   60 C, not 70 C". The "in the device now" line is the live reading all the time,   so it also shows a PLC program overwriting the value later. While the device has no good reading (a PLC that is   off or unreachable) the field and Set are off and the card says the device is not   answering, because a write could only be refused.
- **`symbols`** صورة آلة. `width` و`height` هما حجم الصفحة نفسها بالبكسل (800 في 450 إن حُذفا)، و`image` خلفية اختيارية (عنوان http(s)، أو صورة مرفوعة إلى البطاقة كما في `map`)، و`symbols` قائمة بأشياء موضوعة بالبكسل من الزاوية العلوية اليسرى: `{"id": "p1", "type": "pump", "x": 120, "y": 300, "tag": "plc/bPumpRun"}`. تُرسم الصفحة كصورة واحدة مقيَّسة، فيحتفظ كل رمز بمكانه في أي حجم للبطاقة وعلى الهاتف. الأنواع هي `pump` و`motor` و`fan` (تدور ما دام الوسم مفعّلًا)، و`valve` (مفتوح أو مغلق)، و`tank` (يمتلئ بين `min` و`max`، أو مدى الوسم، أو من 0 إلى 100)، و`heater` و`lamp` (يضيئان ما دام مفعّلًا)، و`pipe` (يتحرك ما فيه ما دام وسمه الاختياري مفعّلًا)، و`readout` (الرقم، مع `unit` و`decimals`)، و`label` (نص ثابت). ويقرأ `invert` الوسم بالعكس، و`tone` للمصباح (`ok` أو `warn` أو `bad` أو `info`) هو اللون الذي يضيء به: مصباح التشغيل أخضر ومصباح العطل أحمر، ولا يقول الوسم سوى متى يضيء. ويمكن لأي رمز أن يحمل قاعدتين تقرآن وسمًا. تجعله `show` يظهر فقط ما دامت القاعدة متحققة (`"show": {"tag": "plc/bDoorOpen", "op": "off"}`): وما دامت غير متحققة لا يُرسم الرمز، ويعرضه المنشئ باهتًا ليظل ممكنًا اختياره. و`colors` حتى أربع قواعد، لكل منها `tone` (`ok` أو `warn` أو `bad` أو `info`): أول قاعدة تتحقق تلوّن الرمز بتلك الدرجة، مهما قال وسمه، وإذا لم تتحقق أي قاعدة يُرسم كما كان. القاعدة هي `tag` و`op` و، للمقارنات التي تحتاج إليها، `value`: `on` (الوسم ليس 0، وهو الافتراضي) و`off` و`eq` و`ne` و`gt` و`ge` و`lt` و`le`. والقاعدة التي ليس لوسمها قراءة جيدة لا تتحقق ولا تخفي شيئًا، فلا يتسبب فقدان الاتصال في اختفاء رمز. ويمكن للقاعدة بدلًا من ذلك أن تجمع قواعد: `{"all": [...]}` تتحقق ما دامت كلها متحققة، و`{"any": [...]}` ما دامت واحدة منها متحققة (AND وOR في الـ PLC)، حتى ثلاثة مستويات وثمانية أجزاء، وليس لها وسم خاص بها. والوسم المفقود يجعل `all` غير متحققة، وتتحقق `any` عبر القواعد الأخرى. ويمكن للمصباح أيضًا أن يحمل قاعدة `lit` بدل وسمه، لمصباح يضيء بمقارنة أو بتركيبة (`"lit": {"tag": "plc/Mode", "op": "eq", "value": 3}`)؛ فلا يحتاج حينها إلى وسم. والوسوم في القواعد هي وسوم تسمّيها الشاشة، فيسردها ملف الشاشة وينقلها مع بقية المحتوى. ويذكر الرمز حالته بالكلمات إضافة إلى اللون (تعليق وعنوان)، ويُرسم أحمر أو دافئًا عندما يكون وسمه في إنذار أو عاد من إنذار، ويُعرض باهتًا مع "no reading" عندما لا تكون لوسمه قراءة جيدة. وتتوقف الحركة عندما يطلب الشخص من نظامه حركة أقل. الرموز يرسمها HotLoop من أجل HotLoop ولا شيء منها مستعار. الرمز الذي له وسم يفتح ذلك الوسم عند النقر عليه، كدبوس على مخطط أرضية. وهو لا يأمر بشيء: ضع بجانبه بطاقة `setpoint` أو `button` لذلك. في المنشئ يُلتقط الرمز ويُنقل بالمؤشر، أو بمفاتيح الأسهم (Shift ينقل عشرة بكسلات)، أو تُعطى بكسلاته بالأرقام.

  **رموز العمليات والأنابيب.** بطاقة symbols هي أيضًا مخطط P&ID. إضافة إلى الأنواع أعلاه، تضع `controlvalve` و`checkvalve` و`compressor` و`heatexchanger` و`filter` و`vessel` و`flowmeter` و`instrument` (فقاعة ISA: `label` الخاص بها هو الحروف، وتعرض رقم وسمها) و`junction` و`source` و`sink`. وللرمز `rot` (`90` أو `180` أو `270`) لتدويره ربع دورة في كل مرة حول مركزه؛ والنص لا يدور. ولمعظم الرموز نقاط اتصال: `in` و`out` للمضخة، و`top` و`bottom` ومن `left-1` إلى `left-3` ومن `right-1` إلى `right-3` للخزان، و`w` و`e` للصمام، وهكذا. ويصل الأنبوب بين اثنتين منها:

  ```json
  "pipes": [
    { "id": "tank-out", "from": { "symbol": "tank-1", "port": "bottom" },
      "to": { "symbol": "p1", "port": "in" }, "medium": "water", "tag": "plc/Flow" }
  ]
  ```

  لا يُخزَّن إلا ما هو موصول. تحسب الصفحة المسار أينما رسمت الأنبوب: بزوايا قائمة، حول كل رمز في الصفحة مع هامش، وبأقل عدد ممكن من المنعطفات، والأنبوب الذي يغادر رمزًا يغادره في الاتجاه الذي تواجهه نقطة اتصاله. حرّك رمزًا وتعيد أنابيبه رسم مسارها أثناء تحركه، في المنشئ وفي ملف محفوظ. والحرف T هو رمز `junction` عليه ثلاثة أنابيب (نقاطه `n` و`e` و`s` و`w` كلها في مركزه)، وفي المنشئ فإن إسقاط أنبوب على أنبوب آخر يقسم ذلك الأنبوب بوصلة نيابة عنك. و`medium` واحد من `process` (الافتراضي) و`water` و`wastewater` و`fuel` و`oil` و`air` و`steam` و`gas` و`chemical` و`coolant` و`hydraulic` و`vacuum` و`nitrogen` و`power` أو `signal`. لكل منها لونه، ولـ signal وpower نمط خط خاص أيضًا، فلا يُميَّز أنبوب باللون وحده أبدًا. ويبيّن `tag` (مع `invert`) متى يتحرك الوسط في الأنبوب، من `from` إلى `to`، ويبيّن `flow` ذلك بقاعدة، وهي القواعد نفسها التي يستخدمها `show` و`colors` للرمز. والأنبوب الذي لا يحمل أيًّا منهما يُرسم ممتلئًا وساكنًا. و`label` حتى 24 حرفًا على امتداد الأنبوب. ويحمل الأنبوب وسمًا واحدًا أو قاعدة واحدة، لا الاثنين معًا. وتتسع الصفحة لما يصل إلى 120 رمزًا و240 أنبوبًا.

  **شريط الأدوات.** لكل بطاقة symbols، عند عرضها وعند بنائها، شريط أدوات في أعلى اليمين: تكبير وتصغير وملاءمة الصفحة والخريطة المصغّرة وعرض الأداء العالي. والتقريب يكون أيضًا بـ Ctrl والعجلة (العجلة وحدها تواصل تمرير شاشة Glass)، و`+` و`-` و`0` على الصفحة؛ واسحب الصفحة لتحريكها. وبعد التكبير تعرض الخريطة المصغّرة الصفحة كاملة مع إطار حيث أنت، والضغط عليها أو سحبها ينقلك إلى هناك. وعرض الأداء العالي هو الصفحة الرمادية وفق ISA-101: معدات رمادية وأنابيب رمادية، وتعبئة أغمق للعامل أو المفتوح بدل الأخضر، ووسط الأنبوب برمز قصير بجانبه (W للماء وS للبخار وSIG للإشارة)، ولون فقط لما هو في إنذار أو ملوَّن بقاعدة. ويجعل ضبط `view` على `hp` الصفحة تُفتح فيه؛ ويبدّل شريط الأدوات بين الاتجاهين لمن ينظر، ولا يُخزَّن شيء بسبب ذلك. ولا تتحرك الانسيابية إلا عندما لا يكون الشخص قد طلب من نظامه حركة أقل.
- **`markdown`** يُبنى في عقد DOM ولا يُبنى أبدًا في HTML، فلا يصبح شيء يُكتب فيه وسمًا أو سكربتًا.
- **`gauge` و`value` و`map` و`setpoint`** تعرض "لم يعد على هذه البوابة" إذا حُذف وسمها بعد حفظ شاشة Glass، بدلًا من مؤشر لا يتحرك أبدًا.

## The panel card

A `panel` card is a whole operator screen drawn the way an engineer laid it out: elements placed in a box (text, buttons, toggles, entries, bars, pictures, other boxes), each with the colors, text and visibility that follow the plant, and presses, releases and entries that do things. It is what a Perspective project comes across as ([Perspective import](/ar/iot/perspective-import/)), and it is still a card: a screen file carries it, the roles that may open the Glass screen see it, and a card commands nothing of its own. Every write a button makes is a `POST /api/write` as the person who pressed it, and meets the same gate.

The config keeps the text people wrote, so a screen file reads like the screen it came from:

* `width`, `height`: the box the elements are placed in, scaled to the screen.
* `root`: a box. A box places its children by fraction (`mode` percent, `pos` x, y,   w, h from 0 to 1) or by pixel (`fixed`). Element types: `box`, `text`, `button`,   `toggle`, `input`, `number`, `image`, `bar`, `alarms`, `alarmlog`, `view`, `spark`,   `flow`, `alarmbanner`.
* `props`: what the element shows (`text`, `enabled`, `style`, and so on). A style is   an allowlist of CSS properties with no address in it.
* `bind`: a property and the expression that drives it, for example   `"style.backgroundColor": "if(tag(\"[edge]M1/Sts_Run\"), \"#D7E5DC\", \"#E1E5E7\")"`.   The language has `tag`, `if`, `isGood`, `getBit`, `numberFormat`, `toStr`,   `replace`, `now`, `dateExtract`, `dateFormat`, `upper`, `isAuthorized` and a few   more, the operators `+ - * / % = != < <= > >= && || !`, and `{view.params.x}`,   `{view.custom.x}`, `{page.props.path}` and `{session.props.auth.user.userName}`   references. A tag with no good reading is a bad value, and `isGood` tells it apart.
* `on`: an event (`action`, `press`, `release`, `cancel`, `leave`, `startup`,   `shutdown`) and the handler, a small Python: assignment, `if`, `for`, `def`,   calls, lists, dicts, slices, the arithmetic and bit operators. It reads and writes   tags, opens and closes popups, navigates, checks the person's security levels and   queries alarms. A handler that calls anything else cannot be saved.
* `params`, `custom`: the panel's parameters and its own values, each with an   expression that keeps it current. A faceplate takes its parameters from whatever   opened it.
* `path`, `route`, `hidden`, `popup`, `docks`: how the others open it, the address it   is a page at, whether the switcher lists it, how a popup opens, and the panels   drawn along its top and bottom.
* `spark`: a small trend of one tag from the history (`props.tag` or a binding on   `tag`, `minutes`, `step`, `min`, `max`, `threshold`, `color`, `unit`, `format`), ending   at the reading the page holds now. `flow`: a track that moves while its `active`   binding is true (`direction` 1 or -1, `thickness`, `color`), still when it is not,   and still for a person who asks their device for less motion. `alarmbanner`: the   worst alarm standing, its priority by number and shape as well as color, the count   at each priority, and Acknowledge for whoever holds `alarms.ack` (`readOnly: true`   leaves the button off, for a wall board).
* `themes`: the CSS custom properties a panel's styles read as `var(--name)`, one set   for `light` and one for `dark`, applied as the person switches theme. A panel with   one set draws it in both. `phone`: the `path` of the panel a screen under 700   pixels wide draws in its place, laid out for a phone at its natural size.
* `tags`: which device each tag provider is. `[edge]A/B` is the tag `A/B` on the   device `tags.edge` names, so moving a panel to another PLC is one entry   (`remap.devices`).

Saving parses everything and names every problem by element. A panel screen can be 4 MiB with its pictures inside.

## لوحة الحائط

لوحة الحائط هي شاشة Glass `wall`، من النوع `wall`. هي موجودة دائمًا ولا يمكن حذفها وليس فيها بطاقات: مؤشراتها هي الوسوم المثبّتة في شاشة Board، محفوظة في إعداد Board نفسه حيث كانت دائمًا. `GET` و`PUT /api/board` وعنوان `#board` ومنتقي التثبيت والسحب للترتيب كلها بلا مساس.

ما تكسبه من كونها شاشة Glass هو المبدّل (هي أول حبة في كل شاشة Glass، ولشاشة Board الشريط أيضًا) والتعيينات: يمكن عرضها على بعض الأدوار، وأن تكون رئيسية لدور، وأن تكون لشاشة فعلية. تلفاز على الحائط يفتح `/?screen=wall-tv` فيحصل على Board دون الترويسة والتبويبات.

## الأدوار والشاشات

**لكل دور.** يقرّر `roles` لمن تُعرض شاشة Glass. ويقرّر `homeFor` أين يهبط الدور. المشغّل الذي رئيسيته `line-2` يفتح HotLoop على الخط 2. ومع جزء من عنوان URL (`#alarms`) تُفتح الصفحة حيث يقول العنوان.

**لكل شاشة.** الشاشة هي عرض فعلي. افتح HotLoop على `/?screen=<name>` فيعرض شاشة Glass التي في `screens` الخاصة بها هذا الاسم، بلا ترويسة ولا تبويبات وبأهداف لمس أكبر، لأن من يمر بجانب حاسوب لوحة لا حاجة له بطريق للخروج من الصفحة. والاسم الذي لا توجد له شاشة Glass يقول ذلك بدلًا من عرض شيء آخر.

**A panel signs people in, not itself.** With nobody signed in it shows a single "PIN or badge" field. An operator types their PIN, or scans their badge (a keyboard-wedge reader types it into the field), and the panel opens the Glass screen. Their name and a **Sign out** button sit in the corner, since the header that would show them is gone. Every write a button on that Glass screen makes goes through Safe writes as that person, and the audit trail and the Logbook name them: "olga wrote 250 to line-02/Speed", not "panel-3". After fifteen minutes of nobody touching the screen (a setting) the panel signs them out and goes back to the field, and a write sent after that is refused. An admin gives each person a code under **Settings, Users**. The whole of it, what a badge is, how the code is stored and what it does not do, is in [Authentication and users](/ar/iot/authentication/#لوحات-الكشك-رمز-pin-أو-بطاقة-وتسجيل-خروج-عند-الخمول).

على حاسوبك لا ينطبق شيء من هذا: أنت مسجّل بكلمة مرورك، وكتابة الزر تمر مباشرة عبر البوابة وتسجّلك، ولا يوجد خروج عند الخمول. واللوحة التي سُجّل دخولها بحساب مشغّل دائم، كما كان لا بد أن تعمل اللوحة قبل PIN، تعمل كما هي وتكتب باسم ذلك الحساب. لا تعطِ لوحة مشتركة دخولًا كهذا.

This is what Glass panel mode is: a Glass screen with `screens` set, on a machine that opens that address, with the people at it signing in by PIN or badge.

## البناء

من يملك `dashboards.write` (المسؤولون) يرى **Edit** على شاشة Glass و**New Glass screen** في الشريط. أثناء التحرير:

- البطاقات خاملة، فلا يضغط إمساك زر لنقله عليه؛
- اسحب بطاقة فوق أخرى لوضعها هناك، أو استخدم الأسهم في شريط أدواتها، وهي ما يملكه الهاتف، لأن شاشة اللمس لا تبدأ سحبًا؛
- اسحب الزاوية لتغيير الحجم: يلتصق العرض بعمود من اثني عشر، والارتفاع بصف؛
- الترس يحرر البطاقة، وزر النسخ يكرّرها، والصليب يحذفها؛
- **Settings** هي الاسم ولمن تُعرض ولمن تُفتح أولًا وشاشاتها الفعلية ومكانها في المبدّل.

لا يُحفظ شيء حتى **Save**. و**Discard** يرمي التغييرات. ويعني `409` عند الحفظ أن أحدهم حفظ أولًا: تعرض الصفحة تحميل ما حفظه.

**Export** (بجانب Edit) يحفظ شاشة Glass المعروضة ملفًا، و**Import** (في الشريط بجانب New Glass screen، لمن يملك `dashboards.write`) يحمّل واحدًا في هذا التثبيت، فتكون الشاشة بيانات العميل وتنتقل بين التثبيتات دون أن يعيد أحد بناءها. انظر [ملفات الشاشات](/ar/iot/screen-file/).

## التخطيط

| العرض | الأعمدة | بطاقة `w` تأخذ |
|---|---|---|
| فوق 1100 px | 12 | `w` |
| من 700 إلى 1100 px | 6 | نصف `w`، مقرّبًا إلى الأعلى |
| من 480 إلى 700 px | 2 | واحدًا، أو الاثنين حين يكون `w` فوق 4 |
| تحت 480 px | 1 | كله |

الصفوف 76 px مع فجوة 16 px في التخطيطات العريضة. على الهاتف تكون البطاقة بارتفاع محتواها مع حد أدنى من صفوفها، فلا يُقطع شيء. يتمرر المبدّل جانبيًا داخل نفسه ولا تتمرر الصفحة أبدًا.

## على الهاتف

تُثبَّت واجهة الويب على الهاتف وتُفتح دون اتصال. هي الصفحة نفسها مع manifest وأيقونات وservice worker، يقدّمها HotLoop نفسه، فلا شيء يُبنى ولا شيء يُثبَّت على الخادم.

**تثبيتها.** على Android في قائمة Chrome خيار **Install app**. وعلى iPhone في ورقة المشاركة في Safari خيار **Add to Home Screen**. تُفتح بملء الشاشة، باسم المصنع، وعلى Android يعرض الضغط المطوّل على أيقونتها الإنذارات وGlass. لا يثبّت المتصفح صفحة ولا يشغّل service worker إلا على **https**، أو على `localhost`. على عنوان `http://` عادي في مصنع يظل HotLoop يُفتح في تبويب كما كان دائمًا، لكن لا يمكن تثبيته ولن يعمل دون اتصال. ضع شهادة أمامه للهواتف (الـ ingress أو الوكيل العكسي الذي لديك أصلًا). يقول لك المتصفح لماذا لا يثبّت: أدوات المطوّر في Chrome، Application، Manifest.

**ما تحتفظ به.** الصفحة نفسها، وآخر إجابة للقراءات التي ينظر إليها الشخص: قائمة الإنذارات وشاشات Glass والقراءات وحالات الكيانات والأجهزة والوسوم والحالة وشجرة المعدات وBoard. وما دامت الصفحة مفتوحة ومتصلة تطلب هذه مرة في الدقيقة ليكون هناك ما تُفتح عليه، ولا تفعل ذلك والهاتف في الجيب. افتحها بلا اتصال فتُحمَّل الصفحة، وتعرض قائمة الإنذارات وشاشات Glass ما رآه الهاتف آخر مرة، ويقول شريط عبر الأسفل ذلك، مع الوقت:

```
Offline. This is what this phone last saw as of 10/22/2026, 05:42:23. Nothing you
do here is sent until the connection is back.
```

حين يعود الاتصال، خلال ثوانٍ، يختفي الشريط وتتحدّث الشاشة من إجابات حية ويعيد البث الحي الاتصال.

**دون اتصال ودون تسجيل دخول قط.** الهاتف الذي فيه التطبيق لكنه غير مسجّل (لم يكن قط، أو سجّل الخروج فيفرغ ما احتفظ به) ليس لديه ما يعرضه دون اتصال، فيعرض شاشة تسجيل الدخول ويقول لماذا: HotLoop لا يرد من هنا، وهو يواصل المحاولة. في اللحظة التي يرد فيها HotLoop تُعاد تحميل الصفحة وحدها إلى تسجيل الدخول الحقيقي. لا يعرض أبدًا تطبيقًا فارغًا.

**ما لا يفعله أبدًا.** لا يُرسل من صفحة دون اتصال أي شيء يغيّر شيئًا. الكتابة، سواء قيمة إلى وسم أو سكربتًا أو وصفة أو إقرارًا، تُرفض قبل أن تغادر الصفحة، مع السبب:

```
You are offline, so nothing was sent. Everything here is as of 10/22/2026, 05:42:23.
Try again when the connection is back.
```

لا يجيب الـ service worker عن كتابة ولا يحتفظ بها ولا يضعها في طابور، وليس فيه أي مزامنة في الخلفية. الأمر إلى المعدات لا يُرسل إلا من شخص ينظر إلى إجابة حية، والزر المضغوط دون اتصال لا ينتظر في مكان ما ليخرج لاحقًا. والإقرار من إشعار أمر منفصل ويحتاج الشبكة بالطريقة نفسها: تطبيق ntfy يضغط زره بنفسه.

**ما لا يحتفظ به.** البث الحي والاتجاهات والتاريخ وسجل اليوميات والإعدادات والمستخدمين وسياسة التصعيد وأي شيء عن الإشعارات. بعضها أكبر من أن يستحق الاحتفاظ ويختلف في كل مرة، وبعضها يحمل أشياء (مواضيع ntfy الخاصة بالناس، والحسابات) لا مكان لها في ذاكرة الهاتف المؤقتة، فهذه الشاشات تحتاج أن يرد HotLoop.

**على الهاتف.** ما يُحتفظ به يعيش في تخزين ذاكرة المتصفح المؤقتة على ذلك الهاتف، 200 إجابة على الأكثر، وتُسقط الأقدم أولًا. **تسجيل الخروج يفرّغها**، وكذلك جلسة انتهت أو أُلغيت (أول `401` يفرّغها). لا يُحتفظ إلا بجلسة مسجّلة الدخول، فلا يُفتح هاتف دون اتصال على بيانات شخص آخر. يحصل إصدار HotLoop الجديد على ذاكرة صفحة خاصة به وتُحذف القديمة؛ وتُجلب الصفحة حية كلما كان هناك اتصال، فيظهر إصدار جديد أو اسم مصنع أُعيدت تسميته عند الفتح التالي.

الاختبار نفسه يأخذ الخادم بعيدًا، للصفحة والـ worker معًا، ويعيد التحميل: تُفتح الصفحة، وتعرض قائمة الإنذارات وشاشة Glass ما حُفظ، ويُرفض كلٌّ من الكتابة إلى وسم والإقرار، ويبقى الإنذار غير مُقَرّ وسجل تدقيق الكتابة فارغًا بعد عودة الاتصال، ويفرّغ تسجيل الخروج ما حُفظ. شُغّل على معدن مجرد (2026-11-17)، بما في ذلك التثبيت على هاتف حقيقي، وSafari على iPhone، وانقطاع Wi-Fi مصنع حقيقي.

## الصلاحيات

| الصلاحية | مشاهد | مشغّل | مسؤول |
|---|---|---|---|
| `dashboards.read` | نعم | نعم | نعم |
| `dashboards.write` | لا | لا | نعم |

القراءة لكل دور، تُرشَّح بـ `roles`. والكتابة للمسؤول. ما تستطيع بطاقة فعله حين يُضغط عليها هو صلاحيات من يضغط نفسه: يرى المشاهد زر كتابة معطّلًا، وسيرفضه الخادم لو تجاوز ذلك.

## واجهة API

| الطريقة | المسار | الصلاحية |
|---|---|---|
| `GET` | `/api/dashboards` | `dashboards.read` |
| `POST` | `/api/dashboards` | `dashboards.write` |
| `GET` | `/api/dashboards/{id}` | `dashboards.read` |
| `PUT` | `/api/dashboards/{id}` | `dashboards.write` |
| `DELETE` | `/api/dashboards/{id}` | `dashboards.write` |
| `GET` | `/api/dashboards/{id}/export` | `dashboards.read` |
| `POST` | `/api/dashboards/import` | `dashboards.write` |

المرجع مع الأجسام والأخطاء في [واجهة HTTP API](/ar/iot/api/#glass). كل إنشاء وحفظ وحذف مسجّل كحدث `config` على الموضوع `dashboard:<id>`، فيقول سجل اليوميات من غيّر ما تعرضه اللوحة.

الجدول هو `dashboards`، أُضيف في الترحيل 0023 لـ PostgreSQL وTimescaleDB وSQLite. وهو يضيف فقط ([الترحيلات تضيف فقط](/ar/iot/migrations/)). صف لوحة الحائط يصنعه التطبيق حين يُطلب أول مرة، لا الترحيل، فقاعدة بيانات استُعيدت من نسخة احتياطية أُخذت قبل شاشات Glass تحصل عليه من جديد.

## ما ليس هنا

- **Pixel-exact layouts.** See above. If a machine's HMI really needs a   control at a fixed spot, that is a screen built for that machine, and it is not   what this is.
- **الرؤية لكل بطاقة.** شاشة Glass تُعرض على أدوار؛ والبطاقة لا. جمهوران ببطاقات مختلفة شاشتا Glass.
- **خريطة بلاطات.** انظر بطاقة `map`.
- **شاشات Glass في Edge Relay.** لا واجهة له.

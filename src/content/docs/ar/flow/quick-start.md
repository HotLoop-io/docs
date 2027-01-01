---
title: "بدء سريع: تشغيل Flow على المنفذ 1880"
description: "ابنِ HotLoop Flow أو شغّله، واضبط حساب المسؤول وسرّ بيانات الاعتماد اللذين يحتاج إليهما، ثم افتح المحرر على المنفذ 1880."
---

اجعل Flow يقدّم محرره على المنفذ 1880، مع حساب المسؤول وسرّ بيانات الاعتماد اللذين يحتاج إليهما ليبدأ. ابنِه من المصدر:

```bash
cd web && npm install && npm run build && cd ..
go build -o hotloop-flow ./cmd/hotloop-flow

export HOTLOOP_FLOW_DATA_DIR=./data
export HOTLOOP_FLOW_ADMIN_USER=admin
export HOTLOOP_FLOW_ADMIN_PASSWORD_HASH="$(./hotloop-flow hash-password -password 'something-long')"
export HOTLOOP_FLOW_CREDENTIAL_SECRET="$(openssl rand -hex 32)"

./hotloop-flow
```

ابنِ المحرر أولاً. تُضمَّن الحزمة عبر `go:embed`، لذلك لا ينجح بناء Go إلا بعد وجود الحزمة. وكل ملف تنفيذي ينتج يحمل المحرر بداخله.

أو شغّل الصورة المنشورة وتخطَّ البناء:

```bash
podman run --rm -p 1880:1880 -v hotloop-flow-data:/data \
  -e HOTLOOP_FLOW_ADMIN_USER=admin \
  -e HOTLOOP_FLOW_ADMIN_PASSWORD_HASH='<bcrypt hash>' \
  -e HOTLOOP_FLOW_CREDENTIAL_SECRET="$(openssl rand -hex 32)" \
  ghcr.io/hotloop-io/hotloop-flow:2.23.2
```

أنشئ التجزئة بالأمر `podman run --rm ghcr.io/hotloop-io/hotloop-flow:2.23.2 hash-password -password 'something-long'`. الصورة distroless وتعمل دون root وبلا shell بداخلها. لا يوجد ما تدخل إليه بـ `exec` ولا ما تنطلق منه.

افتح <http://localhost:1880> لبناء التدفق في المحرر. أو ضع `flows.json` في مجلد البيانات وأعد التشغيل. المحرر مبني بـ Astro مع جزر Svelte فوق لوحة من TypeScript خالصة وSVG أصلي. ويُبنى إلى ملفات ثابتة داخل الملف التنفيذي، فيعمل على جهاز بلا إنترنت. وبعد `npm run build`، يكون حجمه المقروء من `web/dist/_astro` كما يلي:

- JS: 62.5 kB بعد gzip، و190.7 kB بعد التصغير
- CSS: 6.8 kB بعد gzip، و30.1 kB بعد التصغير

## كل أمر يشغّله الملف التنفيذي

| الأمر | ما يفعله |
|---|---|
| `hotloop-flow` | يخدم بيئة التشغيل وواجهة API الإدارية والمحرر. وهو الافتراضي. |
| `hotloop-flow -config <path>` | الشيء نفسه، من ملف YAML. ويقرأ أيضًا `HOTLOOP_FLOW_CONFIG`. |
| `hotloop-flow hash-password` | تجزئة bcrypt لكلمة مرور. يقبل `-password` أو `HOTLOOP_FLOW_PASSWORD`. ويرفض أي شيء أقل من 8 أحرف. |
| `hotloop-flow import <flows.json>` | يبلّغ بما سيحدث قبل أن تنشره. |
| `hotloop-flow diff <old> <new>` | فرق عقدةً بعقدة بين ملفي تدفق. وهو أيضًا مشغّل diff وأداة difftool في git. |
| `hotloop-flow plugin keygen`, `sign`, `verify` | يصنع مفتاح ناشر، ويوقّع [إضافة](/ar/flow/plugins/)، ويشغّل كل فحص يجريه الخادم عند تحميلها، ويذكر السبب إن كان سيرفضها. |
| `hotloop-flow test <tests.yaml>` | يشغّل [اختبارات التدفق](/ar/flow/tests/) داخل العملية. و`-junit` لأنظمة CI/CD. |
| `hotloop-flow deploy -file <flows.json>` | يعرض الفرق مقابل نسخة قيد التشغيل، ثم ينشر مع ملاحظة. لأنظمة CI/CD. |
| `hotloop-flow export` | ملف التدفق قيد التشغيل، بايتًا ببايت، أو `-deployment N` من السجل. |
| `hotloop-flow token` | رمز API جديد والتجزئة التي تُضبط له. |
| `hotloop-flow bench` | أداة القياس التي أنتجت [الأرقام](/ar/flow/overview/#الأرقام). |
| `hotloop-flow version` | الإصدار. |

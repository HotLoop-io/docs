---
title: "شغّل Cascade على Podman أو k3s"
description: "شغّل Cascade باستخدام Podman Quadlet أو Helm على k3s، فوق SQLite أو Postgres، مع فحص الصحة الذي تستخدمه الوحدات وفحوص الـ chart."
---

اختر التثبيت المناسب لمصنعك: Podman Quadlet على جهاز واحد، أو مخطط Helm على k3s. على مضيف Podman، يحتوي `deploy/quadlet` على وحدات systemd. ملف واحد وحجم واحد يعنيان Cascade على SQLite. ويجمع `deploy/quadlet/postgres` الخادم وعاملاً واحداً وPostgreSQL في شبكة خاصة. يبدأ الاثنان عند الإقلاع، ويُعاد تشغيلهما عند الفشل، ويعملان للقراءة فقط دون صلاحيات root ومع إزالة كل capability. يشرح ملف README ذلك خطوة بخطوة.

لسحب إصدار يدويًا:

```sh
podman pull ghcr.io/hotloop-io/hotloop-cascade:1.9.5
```

تتبع الوحدات `:stable`، ويقوم مؤقّت التحديث التلقائي في Podman بتحريكها.

على k3s، يكون `charts/hotloop-cascade` هو Helm chart:

```sh
helm install cascade oci://ghcr.io/hotloop-io/charts/hotloop-cascade --version 1.9.5
```

يضع المخطط التسميات التي تقرؤها لوحة EmberNET على Service وعلى pods المحرر. لذلك يظهر Cascade المثبّت من المتجر ضمن Running Apps مع زر LAUNCH. اضبط `gui.appName` و`gui.port` و`gui.displayName` لتغيير ما يعرضه.

هذا pod واحد على SQLite مع حجم واحد. أضف `--set split=true` مع PostgreSQL لتقسيمه إلى pods لواجهة API وwebhook وworker تُوسّعها كلاً على حدة. استخدم `--set postgresql.enabled=true` لقاعدة بيانات يشغّلها المخطط، أو `externalDatabase.existingSecret` لقاعدتك. يُنشأ المفتاح الذي يختم بيانات الاعتماد المخزنة عند أول تثبيت. ويبقى المفتاح بعد الإصدار، لأن مفتاحاً يضيع سيترك كل بيانات الاعتماد في قاعدة بيانات محفوظة بلا مخرج. احتفظ بنسخة احتياطية منه.

يستعلم `hotloop-cascade healthcheck` من نقطة الصحة الخاصة بالخادم العامل نفسه وينتهي بالقيمة 0 أو 1. وتستخدم وحدات Quadlet وفحوص الـ chart كلاهما نقاط النهاية الواقعة خلفه.

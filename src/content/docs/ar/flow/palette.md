---
title: "لوحة العقد"
description: "كل نوع عقدة يأتي مع Flow، موسوم بأنه كامل أو جزئي أو مختلف أو خاص بـ Flow، مع تدوين الفرق عن Node-RED."
---

**117 نوع عقدة للرسائل، و39 أخرى لمخططات FlowLab.**

| الفئة | العقد |
|---|---|
| عامة | inject, debug, complete, catch, status, link in, link out, comment, junction |
| الدالة | function, switch, change, range, template, delay, trigger, exec, rbe |
| الشبكة | ntfy out, gotify out, discord out, discord bot out, kafka out, mqtt in/out, http in, http response, http request, websocket in/out, tcp in/out, tcp request, udp in/out, modbus read/write, s7 read/write, ethernetip read/write, opcua read/write/subscribe, sparkplug in/out/command, hotloop in/state/script/recipe, mcp tool/result/client, e-mail، وعقد Node-RED التالية modbus-read/getter/flex-getter/write/flex-write/server |
| التسلسل | split, join, sort, batch |
| المحلل | csv, html, json, xml, yaml |
| التخزين | file, file in, watch, influxdb out, postgres, postgresql |
| Glass (عقد لوحة المعلومات في Node-RED) | ui_text, ui_numeric, ui_button, ui_switch, ui_text_input, ui_led, ui_gauge, ui_chart, ui_template، والعقد ui_base, ui_tab, ui_group, ui_link, ui_spacer التي تنسّق الصفحة |
| الاكتشاف | scan, netinfo، لجرد قطاع OT |
| الإعداد | hotloop-flow-ntfy, hotloop-flow-gotify, hotloop-flow-discord-bot, hotloop-flow-kafka, mqtt-broker, websocket-listener, websocket-client, influxdb, postgres, modbus, s7, ethernetip, opcua, sparkplug, hotloop, mcp-server, modbus-client, postgreSQLConfig |
| FlowLab | constant, math, compare, logic, wait, bundle, field, build array, while loop, for loop, body in, body out, serial port, serial read, serial write, parse reading, stable value, log to text file, log to TDMS file, statistics, integral, derivative, filter, read DAQ task, mqtt out, postgres out, control, indicator, chart |

صف FlowLab نوع مختلف من العقد. يعمل على علامة تبويب هي مخطط، حيث تُنفَّذ العقدة مرة واحدة عندما يكون لكل مدخل قيمة. لا تستقبل رسالة أبدًا. ما هو FlowLab وكيف تعمل حلقاته وسلك الخطأ واللوحة والمصحّح فيه موضح في [FlowLab](/ar/flow/flowlab/). يمكن دفع ملف تدفقات واحد، وبالتالي مجموعة مخططات واحدة، إلى كل تثبيت Flow يشغّله مستأجر في EmberNET. يُفحص كل تثبيت ويُعاد الفاشل منها إلى حاله: [الدفع إلى محطات المستأجر](/ar/flow/stations/). ويمكن لتثبيتين أن يتقاسما عمل تثبيت واحد، بعقد إيجار وسياج على كل كتابة إلى المعدات، فيكتب واحد فقط: [احتياطي ساخن مع عقد إيجار](/ar/flow/failover/).

## إبلاغ الناس، وKafka

خمس عقد ترسل ما تحمله الرسالة إلى مكان آخر وتمرر الرسالة. وهي **ntfy out** و**gotify out** و**discord out** (ويب هوك) و**discord bot out** و**kafka out**. تستخدم الإعدادات نفسها التي يرسل بها HotLoop core إنذاراته وأحداثه. والمصنع الذي لديه أصلًا موضوع ntfy أو تطبيق Gotify أو ويب هوك Discord أو عنقود Kafka يوجّه Flow إلى الأشياء نفسها.

- **ntfy.** تحتفظ عقدة إعداد الخادم بالعنوان، ثم رمز وصول أو اسم مستخدم وكلمة مرور، أو لا شيء لخادم يسمح لأي أحد بالنشر. تضيف كل عقدة موضوعًا وعنوانًا وأولوية (من min إلى max، أو `msg.priority`) ووسومًا وعنوان نقر. الموضوع أو العنوان الفارغ يأخذ `msg.topic` أو `msg.title`. وعلى الخادم العام يكون الموضوع هو السر الوحيد، لذلك يُبقيه Flow خارج كل خطأ وحالة.
- **Gotify.** تحتفظ عقدة إعداد الخادم برمز التطبيق، وتضيف كل عقدة عنوانًا وأولوية من 0 إلى 10.
- **ويب هوك Discord.** عنوان URL للويب هوك هو بيانات الاعتماد كلها، على العقدة. لا يظهر أبدًا في حالة أو سجل أو خطأ، ولا حتى في خطأ شبكة يذكر العنوان. العنوان أو اللون يجعل الرسالة embed. يُقتطع المحتوى عند 2,000 حرف ووصف الـ embed عند 4,096، محسوبة كما يحسبها Discord. لا شيء في الرسالة يستطيع استدعاء أحد.
- **بوت Discord.** عقدة إعداد بوت برمزه، ولكل عقدة معرّف قناة (أو `msg.channel`). ينشر بصفته البوت ويحتاج إلى أن يكون البوت في القناة مع إذن بالإرسال.
- **Kafka out.** تحتفظ عقدة إعداد العنقود بالوسطاء، وSASL PLAIN أو SCRAM-SHA-256 أو SCRAM-SHA-512، وTLS. تضيف كل عقدة موضوعًا ومفتاحًا اختياريًا. القيمة هي `msg.payload`، نصًا، أو JSON حين لا تكون نصًا. تُمرَّر الرسالة بعد أن يؤكدها العنقود من كل نسخة متزامنة. يستخدم franz-go، العميل الذي يستخدمه خرج Kafka في النواة.

الخادم الذي يرفض يذكر السبب في خطأ العقدة، دون شيء مما أُرسل. يُنتظر حد المعدل مرة واحدة، بالمدة التي يذكرها الخادم حتى دقيقة، وبعدها تفشل الرسالة. لا توجد عقدة Slack ولا Teams ولا UADP: يتلقى HotLoop بيانات UADP ويقرأ Flow تلك القيم عبر عقد HotLoop.

ثبتت صحته مع ntfy حقيقي وGotify حقيقي وRedpanda حقيقي: تنشر العقدة ثم يُسأل الخادم عمّا يحتفظ به. تتبع عقد Discord واجهة API الموثّقة من Discord للـ webhooks والبوتات.

يمسح `scan` نطاق CIDR ويتعرف على نقاط Modbus وEtherNet/IP. ويبلغ `netinfo` عن الواجهات التي تراها بيئة التشغيل فعلًا، وهي في وضع macvlan الطريقة التي يكتشف بها التدفق عنوانه الخاص على VLAN الخاصة بـ OT. يمكن الآن لعقد Modbus TCP وS7 وEtherNet/IP وOPC UA وSparkplug B التحدث إلى ما يجده `scan`، وهي في القسم التالي.

واصف Go واحد لكل نوع عقدة يعلن خصائصها ومنافذها وقيمها الافتراضية ونص مساعدتها. يرسم المحرر الحوار منه، فلا يمكن لعقدة أن تُصدَر بحوار يخالف بيئة تشغيلها.

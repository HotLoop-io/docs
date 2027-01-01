---
title: "नोड पैलेट"
description: "Flow के साथ आने वाला हर नोड प्रकार, पूर्ण, आंशिक, भिन्न या केवल Flow के रूप में चिह्नित, Node-RED से अंतर लिखित रूप में दर्ज।"
---

**संदेशों के लिए 117 नोड प्रकार, और FlowLab आरेखों के लिए 39 और।**

| श्रेणी | नोड |
|---|---|
| सामान्य | inject, debug, complete, catch, status, link in, link out, comment, junction |
| फ़ंक्शन | function, switch, change, range, template, delay, trigger, exec, rbe |
| नेटवर्क | ntfy out, gotify out, discord out, discord bot out, kafka out, mqtt in/out, http in, http response, http request, websocket in/out, tcp in/out, tcp request, udp in/out, modbus read/write, s7 read/write, ethernetip read/write, opcua read/write/subscribe, sparkplug in/out/command, hotloop in/state/script/recipe, mcp tool/result/client, e-mail, और Node-RED के modbus-read/getter/flex-getter/write/flex-write/server नोड |
| अनुक्रम | split, join, sort, batch |
| पार्सर | csv, html, json, xml, yaml |
| स्टोरेज | file, file in, watch, influxdb out, postgres, postgresql |
| Glass (Node-RED के डैशबोर्ड नोड) | ui_text, ui_numeric, ui_button, ui_switch, ui_text_input, ui_led, ui_gauge, ui_chart, ui_template, और पृष्ठ का लेआउट बनाने वाले ui_base, ui_tab, ui_group, ui_link और ui_spacer |
| खोज | scan, netinfo, OT सेगमेंट की सूची बनाने के लिए |
| कॉन्फ़िग | hotloop-flow-ntfy, hotloop-flow-gotify, hotloop-flow-discord-bot, hotloop-flow-kafka, mqtt-broker, websocket-listener, websocket-client, influxdb, postgres, modbus, s7, ethernetip, opcua, sparkplug, hotloop, mcp-server, modbus-client, postgreSQLConfig |
| FlowLab | constant, math, compare, logic, wait, bundle, field, build array, while loop, for loop, body in, body out, serial port, serial read, serial write, parse reading, stable value, log to text file, log to TDMS file, statistics, integral, derivative, filter, read DAQ task, mqtt out, postgres out, control, indicator, chart |

FlowLab वाली पंक्ति एक अलग तरह का नोड है। वह ऐसे टैब पर चलता है जो एक आरेख है, जहाँ नोड तब एक बार चलता है जब हर इनपुट में मान आ जाए। वह कभी संदेश नहीं लेता। FlowLab क्या है, और उसके लूप, त्रुटि तार, पैनल और डीबगर कैसे काम करते हैं, यह [FlowLab](/hi/flow/flowlab/) में है। एक फ़्लो फ़ाइल, और इसलिए आरेखों का एक सेट, उस हर Flow इंस्टॉलेशन पर पुश किया जा सकता है जो कोई टेनेंट EmberNET में चलाता है। हर एक जाँचा जाता है और जो विफल हो उसे वापस रख दिया जाता है: [टेनेंट के स्टेशनों पर पुश करना](/hi/flow/stations/)। दो इंस्टॉलेशन एक का काम बाँट सकते हैं, उपकरण पर हर लिखाई पर लीज़ और बाड़ के साथ, ताकि सिर्फ़ एक लिखे: [लीज़ वाला वॉर्म स्टैंडबाय](/hi/flow/failover/)।

## लोगों को बताना, और Kafka

पाँच नोड संदेश जो कुछ लिए होता है उसे कहीं और भेजते हैं और संदेश को आगे बढ़ा देते हैं। वे हैं **ntfy out**, **gotify out**, **discord out** (एक वेबहुक), **discord bot out** और **kafka out**। वे वही सेटिंग लेते हैं जिनसे HotLoop core अपने अलार्म और इवेंट भेजता है। जिस प्लांट के पास पहले से ntfy टॉपिक, Gotify एप्लिकेशन, Discord वेबहुक या Kafka क्लस्टर है, वह Flow को उन्हीं की ओर इंगित करता है।

- **ntfy.** एक सर्वर कॉन्फ़िगरेशन नोड पता रखता है, फिर एक एक्सेस टोकन या यूज़रनेम और पासवर्ड, या ऐसे सर्वर के लिए कुछ नहीं जो किसी को भी प्रकाशित करने देता है। हर नोड एक टॉपिक, एक शीर्षक, एक प्राथमिकता (min से max, या `msg.priority`), टैग और एक क्लिक पता जोड़ता है। ख़ाली टॉपिक या शीर्षक `msg.topic` या `msg.title` लेता है। सार्वजनिक सर्वर पर टॉपिक ही एकमात्र गोपनीय चीज़ है, इसलिए Flow उसे हर त्रुटि और स्टेटस से बाहर रखता है।
- **Gotify.** एक सर्वर कॉन्फ़िगरेशन नोड एप्लिकेशन का टोकन रखता है, और हर नोड एक शीर्षक और 0 से 10 की प्राथमिकता जोड़ता है।
- **Discord वेबहुक।** वेबहुक URL ही पूरा क्रेडेंशियल है, नोड पर। वह कभी स्टेटस, लॉग या त्रुटि में नहीं दिखता, उस नेटवर्क त्रुटि में भी नहीं जो पते का नाम लेती है। शीर्षक या रंग संदेश को एम्बेड बना देता है। सामग्री 2,000 वर्णों पर और एम्बेड का विवरण 4,096 पर काटा जाता है, उसी तरह गिने जैसे Discord गिनता है। संदेश में कुछ भी किसी को पिंग नहीं कर सकता।
- **Discord बॉट।** टोकन के साथ एक बॉट कॉन्फ़िग नोड, और प्रति नोड एक चैनल ID (या `msg.channel`)। यह बॉट के रूप में पोस्ट करता है और इसके लिए बॉट का चैनल में होना और भेजने की अनुमति होना ज़रूरी है।
- **Kafka out.** एक क्लस्टर कॉन्फ़िगरेशन नोड ब्रोकर, SASL PLAIN या SCRAM-SHA-256 या SCRAM-SHA-512, और TLS रखता है। हर नोड एक टॉपिक और एक वैकल्पिक कुंजी जोड़ता है। मान `msg.payload` है, पाठ के रूप में, या पाठ न होने पर JSON के रूप में। संदेश तब आगे बढ़ता है जब क्लस्टर हर सिंक की हुई रेप्लिका से उसे स्वीकार कर ले। यह franz-go इस्तेमाल करता है, वही क्लाइंट जो core का Kafka आउटपुट इस्तेमाल करता है।

जो सर्वर ठुकराता है वह नोड की त्रुटि में कारण बताता है, भेजी गई किसी चीज़ के बिना। दर सीमा एक बार इंतज़ार की जाती है, उतनी देर जितनी सर्वर कहे, अधिकतम एक मिनट तक, और उसके बाद संदेश विफल हो जाता है। कोई Slack या Teams नोड नहीं है, और कोई UADP नोड नहीं: HotLoop UADP लेता है और Flow वे मान HotLoop नोड के ज़रिए पढ़ता है।

असली ntfy, असली Gotify और असली Redpanda के विरुद्ध प्रमाणित: नोड पब्लिश करता है और सर्वर से पूछा जाता है कि उसके पास क्या है। Discord नोड वेबहुक और बॉट के लिए Discord के दर्ज API का पालन करते हैं।

`scan` एक CIDR सीमा को खंगालता है और Modbus और EtherNet/IP एंडपॉइंट पहचानता है। `netinfo` वे इंटरफ़ेस बताता है जो रनटाइम को सचमुच दिखते हैं, जो macvlan मोड में वह तरीका है जिससे फ़्लो OT VLAN पर अपना पता खोजता है। Modbus TCP, S7, EtherNet/IP, OPC UA और Sparkplug B नोड अब उससे बात कर सकते हैं जो `scan` पाता है, और वे अगले खंड में हैं।

हर नोड प्रकार के लिए एक Go डिस्क्रिप्टर उसकी प्रॉपर्टी, पोर्ट, डिफ़ॉल्ट और मदद का पाठ घोषित करता है। एडिटर डायलॉग उसी से बनाता है, इसलिए कोई नोड ऐसे डायलॉग के साथ नहीं निकल सकता जो उसके रनटाइम से मेल न खाए।

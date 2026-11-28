---
title: "प्रोफ़ाइल"
description: "HotLoop for CODESYS का एकमात्र इनपुट: रिवीज़न, डिवाइस और उसके वेरिएबल, अलार्म और एक स्क्रीन वाली JSON फ़ाइल, और प्रोविज़नर उसे कैसे लागू करता है।"
sidebar:
  label: "प्रोफ़ाइल"
---

प्रोफ़ाइल इंस्टॉल के namespace के एक Secret में `profile.json` कुंजी के नीचे एक JSON फ़ाइल है। वह न चार्ट में है न प्रोविज़नर इमेज में, इसलिए दोनों सामान्य और सार्वजनिक हैं, और किसी में भी किसी के वेरिएबल का नाम नहीं है। इसे ऐप इंस्टॉल करने वाला देता है। EmberNet पर Store इसे `<release>-profile` के रूप में लिखता है।

प्रोविज़नर इसे हर पास पर फिर पढ़ता है, इसलिए नई प्रोफ़ाइल बिना रीस्टार्ट के चल रहे इंस्टॉल तक पहुंचती है।

## रूप

| कुंजी | क्या रखती है |
|---|---|
| `revision` | 1 से शुरू होने वाली पूर्ण संख्या। स्क्रीन और अलार्म तभी बदले जाते हैं जब यह उस रिवीज़न से ऊंची हो जिसने उन्हें बनाया। |
| `device` | `id`, `name`, `options` (कनेक्टर के विकल्प, जैसे `browseRoot`, `arrayElements` और `browseMaxNodes`), और `points`, वे वेरिएबल नाम जो HotLoop PLC से रखता है। |
| `alarms` | HotLoop अलार्म की परिभाषाएं, हर एक के साथ एक `id`। |
| `dashboard` | एक HotLoop स्क्रीन, एक `id` के साथ। [Glass स्क्रीन](/hi/iot/dashboards/) कार्ड की सूची है। |

एक प्रोफ़ाइल एक स्क्रीन बनाती है। वह `device` से एक डिवाइस बनाती है, या `devices` से कई, जिसका वर्णन आगे है।

## डिवाइस की सूची

प्रोफ़ाइल में `device` के साथ या उसकी जगह `devices` हो सकता है। हर प्रविष्टि HotLoop के `POST /api/devices` की बॉडी है (`id`, `name`, `protocol`, `address`, `enabled`, `pollIntervalMs`, `timeoutMs` और `config`, प्रोटोकॉल का अपना ब्लॉक) अपने `tags` के साथ, वे डिस्क्रिप्टर जो HotLoop डिवाइस के लिए इम्पोर्ट करता है: `name`, `address`, `dataType`, और वैकल्पिक रूप से `unit`, `description` और `deviceClass`। यह अपने RawData `dataSets` वाले OPC UA PubSub (UADP) लिसनर, एक OPC UA क्लाइंट और एक प्रोफ़ाइल में कई डिवाइस को कवर करता है। हर पास पर:

- जो डिवाइस HotLoop में नहीं है वह बनाया जाता है, और जो है उसे छोड़ दिया जाता है, इसलिए किसी व्यक्ति का संपादन तब तक रहता है जब तक प्रोफ़ाइल का `revision` उससे ऊंचा न हो जिसने डिवाइस बनाया;
- प्रोफ़ाइल का हर tag जो डिवाइस में नहीं है, केवल-पढ़ने योग्य के रूप में इम्पोर्ट होता है;
- इनमें से कुछ भी नोड के OPC UA सर्वर का इंतज़ार नहीं करता, इसलिए लिसनर केवल सुनता है, और बंद या रीस्टार्ट होता रनटाइम कुछ और नहीं रोकता (अकेला `device` अब भी रनटाइम पढ़ता है, और उसके बंद होने पर पास यह बताता है और फिर कोशिश करता है);
- `devices` के बिना प्रोफ़ाइल ठीक पहले की तरह काम करती है, और दोनों होने पर दोनों लागू होते हैं।

इसका आपके लिए मतलब: PubSub लिसनर, जैसे [HotLoop Transmitter](/hi/transmitter/overview/) से चलने वाला, बिना किसी PLC से पढ़े अपने आप कॉन्फ़िगर होकर लौट आता है।

## एक उदाहरण

यह वह प्रोफ़ाइल है जो [अवलोकन](/hi/codesys/overview/) के स्क्रीनशॉट के पीछे है, HotLoop के डेमो प्रोग्राम के साथ। `GVL_Demo` डेमो प्रोग्राम की वेरिएबल सूची है, और लेबल गढ़े हुए हैं।

```json
{
  "revision": 2,
  "device": {
    "id": "line-2",
    "name": "Line 2 PLC",
    "options": {"browseRoot": "Application.GVL_Demo", "arrayElements": 4, "browseMaxNodes": 500},
    "points": ["GVL_Demo.bRun", "GVL_Demo.rTemp", "GVL_Demo.udiCycles", "GVL_Demo.nEcho", "GVL_Demo.rEcho", "GVL_Demo.rReadOnly"]
  },
  "alarms": [
    {"id": "line-2-mixer-hot", "name": "Mixer temperature high", "tagName": "GVL_Demo.rTemp", "condition": "hi", "limit": 20, "deadband": 0.5, "priority": 2, "message": "{device}/{tag} at {value}, limit {limit}"}
  ],
  "dashboard": {
    "id": "line-2-screen", "name": "Line 2", "description": "The Line 2 screen.", "kind": "cards", "roles": [], "homeFor": [], "screens": [],
    "cards": [
      {"id": "t", "type": "value", "title": "Mixer temperature", "w": 3, "h": 2, "config": {"tag": "line-2/GVL_Demo.rTemp", "decimals": 1}},
      {"id": "tr", "type": "trend", "title": "Mixer temperature, last 15 minutes", "w": 6, "h": 3, "config": {"tags": ["line-2/GVL_Demo.rTemp"], "minutes": 15}},
      {"id": "al", "type": "alarms", "title": "Line 2 alarms", "w": 6, "h": 3, "config": {"outstanding": true, "limit": 8}}
    ]
  }
}
```

कार्ड का `tag` डिवाइस आईडी, एक स्लैश और पॉइंट का नाम है। कार्ड के प्रकार, अलार्म की शर्तें और स्क्रीन की बाकी कुंजियां वही हैं जो HotLoop के [Glass स्क्रीन](/hi/iot/dashboards/) और [HTTP API](/hi/iot/api/) में हैं।

## प्रोविज़नर इसके साथ क्या करता है

- **वह डिवाइस बनाता है** अगर कोई नहीं है, और `points` का हर वह वेरिएबल जोड़ता है जो PLC के पास है और डिवाइस के पास नहीं।
- **वह PLC में कभी नहीं लिखता।** हर tag जो वह बनाता है केवल-पढ़ने योग्य है, और प्रोफ़ाइल के पास किसी को लिखने योग्य चिह्नित करने का तरीका नहीं है।
- **वह अलार्म और स्क्रीन बनाता है** जब वे गायब हों, और उन्हें तभी बदलता है जब `revision` उससे ऊंचा हो जिसने उन्हें बनाया। इसलिए HotLoop में किसी व्यक्ति का स्क्रीन पर किया बदलाव तब तक बना रहता है जब तक जानबूझकर नई प्रोफ़ाइल न आए।
- **वह देखता रहता है।** हर पांच मिनट, और उस पास के बाद जल्दी जो पूरा नहीं हो सका, क्योंकि रनटाइम या HotLoop अभी जवाब नहीं दे रहे थे।

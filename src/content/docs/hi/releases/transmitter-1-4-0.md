---
title: "रिलीज़ नोट्स: HotLoop Transmitter 1.4.0"
description: "प्रोग्राम में एक ब्लॉक से देखें कि हर CODESYS रनटाइम का हर टास्क कितना समय लेता है। वर्तमान, औसत, सबसे लंबा और जिटर, EmberCORE की स्क्रीन पर।"
---

## नया क्या है

- FB_HLTX_TaskInfo टास्क के अपने आँकड़े साधारण वेरिएबल में पढ़ता है, वही संख्याएँ जो CODESYS टास्क मॉनिटर दिखाता है।

- इंस्टेंस का नाम `HLTX_Task<name>` रखें और HotLoop for CODESYS उसे प्रोफ़ाइल बदले बिना रख लेता है।

- EmberCORE हर टास्क को उसके रनटाइम के स्कैन समय में सूचीबद्ध करता है: वर्तमान, औसत और सबसे लंबा साइकल, और जिटर।

- 1.3.0 पर चल रहा प्रोजेक्ट पहले की तरह चलता है। ब्लॉक तभी होता है जब आप उसे घोषित करें।

अब आप बिना ट्रेस सत्र के देख सकते हैं कि हर CODESYS रनटाइम का हर टास्क कितना समय लेता है। एक ब्लॉक रनटाइम के अपने टास्क आँकड़े साधारण वेरिएबल में रखता है, और HotLoop और EmberCORE उन्हें पढ़ते हैं। 1.3.0 पर चल रहा प्रोजेक्ट पहले जैसे ही बाइट भेजता है।

नई `.library` इंस्टॉल कीजिए, या `.package` को CODESYS Installer से खोलिए। अपने प्रोजेक्ट के Library Manager में लाइब्रेरी वर्शन 1.4.0.0 कीजिए और कंपाइल कीजिए। HotLoop Alarms 1.0.0.0 बिना बदलाव के साथ आता है।

Transmitter की `.library`, `.compiled-library` या `.package` डाउनलोड कीजिए। HotLoop Alarms की `.library` या `.compiled-library` जोड़िए। दोनों यहाँ हैं: [hotloop.io/hotloop-transmitter/1.4.0/](https://hotloop.io/hotloop-transmitter/1.4.0/HotLoopTransmitter-1.4.0.library). उसी फ़ोल्डर के `SHA256SUMS` से फ़ाइलें जाँचिए। बाकी [इंस्टॉल पेज](https://hotloop.io/docs/transmitter/install/) पर है।

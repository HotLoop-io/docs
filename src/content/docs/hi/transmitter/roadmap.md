---
title: "Transmitter रोडमैप"
description: "HotLoop Transmitter आज क्या देता है, संस्करण दर संस्करण, पहले पब्लिशर ब्लॉक से डेल्टा फ़्रेम तक।"
---

HotLoop Transmitter आज क्या देता है, संस्करण दर संस्करण।

## 1.3.0 में जारी

* घड़ी के उच्च रिज़ॉल्यूशन समय से मिलीसेकंड तक के टाइमस्टैम्प। `bHighResTimestamp` इन्हें पूरे सेकंड पर वापस ले जाता है।
* WSTRING फ़ील्ड, Variant और RawData में UTF-8 के रूप में भेजे जाते हैं (`AddWString`)।
* प्रति-फ़ील्ड स्टेटस, ताकि Bad मान Bad के रूप में भेजा जाए (`SetStatus`)।
* एक NetworkMessage में कई DataSetMessage, Sizes ऐरे के साथ, ताकि एक डेटाग्राम एक से अधिक writer ले जा सके (`AddDataSet`)।
* Data Delta Frame और KeepAlive संदेश, लगभग स्थिर डेटासेट के बाइट घटाने के लिए। इसे सेटिंग `bDeltaFrames` से चालू किया जाता है।

## 1.2.0 में जारी

* HotLoop Alarms (`alarms/`), एक लाइब्रेरी जो CODESYS अलार्म मैनेजर के सक्रिय, प्रतीक्षारत और स्वीकृत अलार्म को सादे वेरिएबल में पढ़ती है और HotLoop द्वारा वापस लिखा गया स्वीकार पूरा करती है। यह असली 4.22.0.0 रनटाइम पर चली और HotLoop की अलार्म सूची ने इसे पढ़ा।

## 1.1.0 में जारी

* DataSetMessage और NetworkMessage के टाइमस्टैम्प PLC की रियल-टाइम घड़ी से, डिफ़ॉल्ट रूप से चालू; `bTimestamp` इन्हें बंद करता है।
* लाइब्रेरी CODESYS `.package` के रूप में, जो CODESYS Installer से इंस्टॉल होती है।

## 1.0.0 में जारी

* एक पब्लिशर ब्लॉक, `FB_HLTX_Publisher`: हर प्रकाशन अंतराल पर एक NetworkMessage, एक DataSetMessage, एक Data Key Frame, UDP पर UADP, SysSocket पर Structured Text से।
* Variant और RawData फ़ील्ड एन्कोडिंग।
* BOOL, SINT, USINT, INT, UINT, DINT, UDINT, LINT, ULINT, REAL, LREAL, STRING और TIME फ़ील्ड, और STRING को छोड़कर हर प्रकार के ऐरे, दोनों एन्कोडिंग में।
* Unicast और multicast गंतव्य, publisher id, writer group id, dataset writer id, प्रकाशन अंतराल, समूह संस्करण और कॉन्फ़िगरेशन संस्करण, सब ब्लॉक के इनपुट के रूप में सेट होते हैं।
* नॉन-ब्लॉकिंग भेजना, प्रति कॉल सीमित लागत, भेजे गए, अस्वीकृत और छोड़े गए के काउंटर, और ऐसी त्रुटि स्थिति जो एप्लिकेशन को कभी फ़ॉल्ट नहीं करती।

## आगे

- **ARM64 CODESYS रनटाइम।** Transmitter CODESYS Control for Linux ARM64 रनटाइम पर ऐप के रूप में चलेगा, IDE से arm64 डिवाइस पर डाउनलोड होकर।
- **और CODESYS रनटाइम और CPU।** पब्लिशर आज चल रहे Control for Linux SL 4.22.0.0 रनटाइम के साथ-साथ और CODESYS रनटाइम और प्रोसेसर परिवारों पर चलेगा।
- **बिग-एंडियन CPU।** Transmitter बिग-एंडियन प्रोसेसर से सही मान प्रकाशित करेगा।
- **प्लांट नेटवर्क पर मल्टीकास्ट।** पब्लिशर एक मल्टीकास्ट समूह को भेजेगा जिसे दूसरे होस्ट और दूसरे सेगमेंट के रिसीवर पढ़ते हैं।
- **ग्राहक का अपना नोड।** Transmitter ग्राहक के PLC नोड पर चलेगा और उस प्लांट के मान HotLoop को प्रकाशित करेगा।

---
title: "HotLoop इंस्टॉल करें"
description: "हर HotLoop उत्पाद कैसे इंस्टॉल होता है: k3s या Kubernetes पर Helm, या बॉक्स पर Podman Quadlet, जो stable टैग का पालन करता है और खुद अपडेट होता है।"
sidebar:
  label: "इंस्टॉलेशन"
---

HotLoop उत्पाद को असल में चलाने के दो तरीके हैं: k3s या किसी भी Kubernetes पर Helm, या ऐसे बॉक्स पर Podman के साथ Quadlet जो क्लस्टर में नहीं है। न Docker, न Compose, और न ऐसे शेल से अकेला `podman run` जो सत्र के साथ मर जाता है। आज़माने के लिए सादा `podman run` ठीक है, और Flow का पृष्ठ यही कहता है, पर वह इंस्टॉलेशन नहीं है।

## रास्ता चुनें

| आपके पास | उपयोग करें | पृष्ठ |
|---|---|---|
| k3s या Kubernetes क्लस्टर | Helm | [k3s और Helm](/hi/install/helm/) |
| Pi, NUC या छोटा औद्योगिक PC, बिना क्लस्टर के | Podman Quadlet | [Podman Quadlet](/hi/install/quadlet/) |
| दोनों में से कोई, और आप जानना चाहते हैं कि अपडेट कैसे व्यवहार करते हैं | | [सुरक्षित अपडेट](/hi/install/auto-update/) |

## आज आप क्या इंस्टॉल कर सकते हैं

| उत्पाद | नवीनतम रिलीज़ | Helm | Quadlet | यहां से शुरू करें |
|---|---|---|---|---|
| [HotLoop IoT](/hi/iot/overview/) | {{hotloop}} | हां | हां | [IoT इंस्टॉल करें](/hi/iot/install/) |
| [HotLoop Edge](/hi/edge/overview/) | {{hotloop}} | हां | हां | [Edge इंस्टॉल करें](/hi/edge/install/) |
| [HotLoop Gateway](/hi/gateway/overview/) | {{hotloop}} | हां | हां | [Gateway इंस्टॉल करें](/hi/gateway/install/) |
| [HotLoop Edge Relay](/hi/edge-relay/overview/) | {{hotloop}} | हां | हां | [Edge Relay इंस्टॉल करें](/hi/edge-relay/install/) |
| [HotLoop Flow](/hi/flow/overview/) | {{flow}} | हां | हां | [Flow इंस्टॉल करें](/hi/flow/install/) |
| [HotLoop Cascade](/hi/cascade/overview/) | {{cascade}} | हां, लॉगिन की ज़रूरत नहीं | हां, लॉगिन की ज़रूरत नहीं, देखें [Podman Quadlet के साथ Cascade](/hi/cascade/quadlet/) | [Cascade चलाना](/hi/cascade/running/) |
| [HotLoop for CODESYS](/hi/codesys/overview/) | {{codesys}} | हां, या EmberCORE App Store | नहीं | [HotLoop for CODESYS इंस्टॉल करें](/hi/codesys/install/) |
| [HotLoop Transmitter](/hi/transmitter/overview/) | 1.3.0 | नहीं, यह एक CODESYS लाइब्रेरी है | नहीं, यह एक CODESYS लाइब्रेरी है | [Transmitter इंस्टॉल करें](/hi/transmitter/install/) |

HotLoop IoT, Edge, Gateway और Edge Relay एक ही टैग से, एक साथ निकलते हैं, इसलिए इनका संस्करण संख्या एक है। Flow, Cascade, HotLoop for CODESYS और Transmitter की अपनी है। IoT, Edge और Gateway की Quadlet यूनिट को Podman 5.0 या नया चाहिए, और रिले की यूनिट Podman 4.9.3 पर चलाई गई थी। Raspberry Pi OS Bookworm के साथ 4.3 आता है, जिसमें Quadlet है ही नहीं, इसलिए Pi को Trixie या नया चाहिए।

## EmberNet App Store से इंस्टॉल करें

EmberNet पर इंस्टॉल का मतलब है App Store। यह आपके चुने हुए नोड पर वही Helm चार्ट आपके लिए चला देता है, इसलिए न कोई चार्ट जोड़ना है, न values फ़ाइल चाहिए, न कमांड लाइन। हमने एक असली नोड पर समय नापा: App Store खोलने से लेकर बोर्ड पर लाइव रीडिंग आने तक 1 मिनट 25 सेकंड।

<figure>
<video controls preload="none" playsinline width="1920" height="1080" poster="/embernet-install/poster.webp" aria-label="EmberNet App Store से HotLoop Gateway इंस्टॉल करना, शुरू से लाइव डेटा तक 1 मिनट 25 सेकंड में" style="width:100%;height:auto;aspect-ratio:16/9">
<source src="/embernet-install/install-hotloop-on-embernet.mp4" type="video/mp4" />
<source src="/embernet-install/install-hotloop-on-embernet.webm" type="video/webm" />
आपका ब्राउज़र यह वीडियो नहीं चला सकता। <a href="/embernet-install/install-hotloop-on-embernet.mp4">डाउनलोड करें</a>.
</video>
<figcaption>एक ही टेक, असली समय में। घड़ी App Store खुलने से तब तक चलती है जब तक HotLoop डेटा पढ़ने नहीं लगता, और इंस्टॉल का इंतज़ार चार गुना रफ़्तार से दिखाया गया है।</figcaption>
</figure>

1. EmberCORE में **App Store** खोलें।

   ![श्रेणी, प्रकाशक और क्रम के फ़िल्टर वाला EmberCORE App Store](/embernet-install/hotloop-install-01-app-store.webp)

2. **HotLoop** श्रेणी चुनें, फिर HotLoop Gateway पर **डिप्लॉय करें** दबाएँ। इस श्रेणी में हर HotLoop उत्पाद का अपना कार्ड है।

   ![HotLoop श्रेणी से छाँटा गया App Store, जिसमें HotLoop Cascade, Edge, Edge Relay, Flow, Gateway और IoT के कार्ड दिखते हैं](/embernet-install/hotloop-install-02-hotloop-apps.webp)

3. नोड चुनें, फिर दोबारा **डिप्लॉय करें** दबाएँ।

   ![नोड चुने हुए HotLoop Gateway के डिप्लॉय का डायलॉग](/embernet-install/hotloop-install-03-choose-node.webp)

4. EmberCORE इंस्टॉल की पुष्टि करता है, और HotLoop Gateway अपने संस्करण और Flux पते के साथ **चल रहे ऐप** में दिखता है।

   ![EmberCORE का संदेश कि HotLoop Gateway नोड पर इंस्टॉल हो रहा है](/embernet-install/hotloop-install-04-installing.webp)

   ![चल रहे ऐप की स्क्रीन, जिसमें HotLoop Gateway चल रहा है, संस्करण, ऑनलाइन Flux पता, और लॉन्च करें, खोलें, Pod शेल, डिवाइस शेल और हटाएँ बटन दिखते हैं](/embernet-install/hotloop-install-05-running.webp)

5. **लॉन्च करें** दबाएँ। EmberCORE आपको साइन इन कर देता है, और HotLoop इस तरह खुलता है कि बॉक्स की अपनी स्थिति पहले से पढ़ी जा रही होती है, यानी सबसे पहले आपको लाइव डेटा दिखता है।

   ![EmberCORE के भीतर साइन इन के साथ खुला HotLoop Gateway, जिसमें एक डिवाइस, 4 में से 4 टैग रिपोर्ट करते हुए और कोई अलार्म नहीं, मेनू में Glass के साथ](/embernet-install/hotloop-install-06-hotloop-signed-in.webp)

6. जो टैग आपके काम के हैं उन्हें पिन करें, और वे बोर्ड पर लाइव गेज बन जाते हैं।

   ![बोर्ड पर टैग पिन करने का डायलॉग, जिसमें नोड के CPU, मेमोरी और डिस्क के टैग हैं](/embernet-install/hotloop-install-07-pin-a-tag.webp)

   ![नोड के CPU, मेमोरी और डिस्क उपयोग के लाइव गेज वाला HotLoop बोर्ड, मेनू में Glass के साथ](/embernet-install/hotloop-install-08-board-live.webp)

EmberNet के दस्तावेज़ भी यही इंस्टॉल पेज दर पेज समझाते हैं: [EmberNet पर HotLoop Gateway](https://docs.embernet.ai/docs/app-store/hotloop)।

## इसे असली प्लांट पर लगाने से पहले

- [राइट गेट](/hi/gateway/write-gate/) पढ़ें। यह हर उत्पाद में एक जैसा है, और इसी कारण कुछ भी ऐसी मशीन को नहीं चलाता जिसे आपने आर्म नहीं किया।
- अगर Pi है, तो डेटाबेस SD कार्ड पर नहीं, USB SSD पर रखें। इतिहास रोज़ पूरे दिन लिखता है, और SD कार्ड ठीक इसी से मरते हैं।
- डिवाइस पासवर्ड कुंजी का बैकअप लें। यह न डेटाबेस में है न बैकअप में, इसलिए यह आपके डेटा का हिस्सा है। कैसे, यह [बैकअप](/hi/iot/backup/) बताता है।
- किसी साइट को ऊपर के उत्पाद पर ले जाने या रिलीज़ के पार अपग्रेड करने से पहले बैकअप लें, और उसे बॉक्स से बाहर कॉपी करें।

---
title: "HotLoop इंस्टॉल करें और आज ही PLC पढ़ें"
description: "k3s पर Helm से या किसी बॉक्स पर Podman Quadlet से कोई भी HotLoop प्रोडक्ट इंस्टॉल करें, और हर बॉक्स को stable टैग पर चलने और खुद अपडेट होने दें।"
sidebar:
  label: "इंस्टॉलेशन"
---

आप चाहते हैं कि HotLoop लंबे सेटअप के बिना आपके उपकरण पढ़े, और इंस्टॉल के दो असली रास्ते आपको वहाँ पहुँचाते हैं। k3s या किसी भी Kubernetes पर Helm इस्तेमाल करें, या क्लस्टर से बाहर के बॉक्स पर Podman के साथ Quadlet। दोनों तब भी चलते रहते हैं जब उन्हें शुरू करने वाला शेल बंद हो चुका हो। सादा `podman run` आज़माने का तेज़ तरीका है, और Flow का पेज भी यही कहता है, लेकिन वह इंस्टॉल नहीं है।

## अपने बॉक्स के लिए सही इंस्टॉल रास्ता चुनें

| आपके पास | उपयोग करें | पृष्ठ |
|---|---|---|
| k3s या Kubernetes क्लस्टर | Helm | [k3s और Helm](/hi/install/helm/) |
| ARM बोर्ड, NUC या छोटा औद्योगिक PC, बिना क्लस्टर के | Podman Quadlet | [Podman Quadlet](/hi/install/quadlet/) |
| दोनों में से कोई, और आप जानना चाहते हैं कि अपडेट कैसे व्यवहार करते हैं | | [सुरक्षित अपडेट](/hi/install/auto-update/) |

## आठ प्रोडक्ट में से कोई भी आज इंस्टॉल करें

| उत्पाद | नवीनतम रिलीज़ | Helm | Quadlet | यहां से शुरू करें |
|---|---|---|---|---|
| [HotLoop IoT](/hi/iot/overview/) | {{hotloop}} | हां | हां | [IoT इंस्टॉल करें](/hi/iot/install/) |
| [HotLoop Edge](/hi/edge/overview/) | {{hotloop}} | हां | हां | [Edge इंस्टॉल करें](/hi/edge/install/) |
| [HotLoop Gateway](/hi/gateway/overview/) | {{hotloop}} | हां | हां | [Gateway इंस्टॉल करें](/hi/gateway/install/) |
| [HotLoop Relay](/hi/relay/overview/) | {{hotloop}} | हां | हां | [Relay इंस्टॉल करें](/hi/relay/install/) |
| [HotLoop Flow](/hi/flow/overview/) | {{flow}} | हां | हां | [Flow इंस्टॉल करें](/hi/flow/install/) |
| [HotLoop Cascade](/hi/cascade/overview/) | {{cascade}} | हां, लॉगिन की ज़रूरत नहीं | हां, लॉगिन की ज़रूरत नहीं, देखें [Podman Quadlet के साथ Cascade](/hi/cascade/quadlet/) | [Cascade चलाना](/hi/cascade/running/) |
| [HotLoop for CODESYS](/hi/codesys/overview/) | {{codesys}} | हां, या EmberCORE App Store | नहीं | [HotLoop for CODESYS इंस्टॉल करें](/hi/codesys/install/) |
| [HotLoop Transmitter](/hi/transmitter/overview/) | 1.3.0 | नहीं, यह एक CODESYS लाइब्रेरी है | नहीं, यह एक CODESYS लाइब्रेरी है | [Transmitter इंस्टॉल करें](/hi/transmitter/install/) |

HotLoop IoT, Edge, Gateway और Relay एक ही टैग से साथ-साथ निकलते हैं, इसलिए उनका वर्शन नंबर एक ही है। Flow, Cascade, HotLoop for CODESYS और Transmitter का अपना-अपना नंबर है। IoT, Edge और Gateway की Quadlet यूनिट को Podman 5.0 या नया चाहिए, और Relay की यूनिट Podman 4.9.3 पर चलाई गई थी। Debian Bookworm के साथ Podman 4.3 आता है जिसमें Quadlet नहीं है, इसलिए कम लागत वाले बॉक्स को Trixie या नए वर्शन पर रखें।

## EmberNET App Store से 1 मिनट 7 सेकंड में इंस्टॉल करें

EmberNET पर App Store ही इंस्टॉल है। यह आपके चुने नोड पर वही Helm चार्ट आपके लिए चलाता है, इसलिए चार्ट, वैल्यू फ़ाइल और कमांड लाइन की ज़रूरत नहीं रहती। हमने असली नोड पर समय नापा: App Store खोलने से बोर्ड पर लाइव रीडिंग आने तक 1 मिनट 7 सेकंड।

<figure>
<video controls preload="none" playsinline width="1920" height="1080" poster="/embernet-install/poster.webp" aria-label="Installing HotLoop Gateway from the EmberNET App Store, start to live data in 1 minute 7 seconds" style="width:100%;height:auto;aspect-ratio:16/9">
<source src="/embernet-install/install-hotloop-on-embernet.mp4" type="video/mp4" />
<source src="/embernet-install/install-hotloop-on-embernet.webm" type="video/webm" />
आपका ब्राउज़र यह वीडियो नहीं चला सकता। <a href="/embernet-install/install-hotloop-on-embernet.mp4">डाउनलोड करें</a>.
</video>
<figcaption>One take, real time. The clock runs from the moment the App Store opens until HotLoop is reading data, and the wait for the install is shown at four times speed.</figcaption>
</figure>

1. EmberCORE में **App Store** खोलें।

   ![श्रेणी, प्रकाशक और क्रम के फ़िल्टर वाला EmberCORE App Store](/embernet-install/hotloop-install-01-app-store.webp)

2. **HotLoop** श्रेणी चुनें, फिर HotLoop Gateway पर **डिप्लॉय करें** दबाएँ। इस श्रेणी में हर HotLoop उत्पाद का अपना कार्ड है।

   ![HotLoop श्रेणी से छाँटा गया App Store, जिसमें HotLoop Cascade, Edge, Relay, Flow, Gateway और IoT के कार्ड दिखते हैं](/embernet-install/hotloop-install-02-hotloop-apps.webp)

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

EmberNET के दस्तावेज़ भी यही इंस्टॉल पेज दर पेज समझाते हैं: [EmberNET पर HotLoop Gateway](https://embernet.ai/docs/app-store/hotloop)।

## असली प्लांट के निर्भर होने से पहले अपना डेटा सुरक्षित करें

- [राइट गेट](/hi/gateway/write-gate/) पढ़ें। यह हर प्रोडक्ट में एक जैसा है, और इसी वजह से वह मशीन नहीं चलती जिसे आपने आर्म नहीं किया।
- कम लागत वाले बॉक्स पर डेटाबेस SD कार्ड पर नहीं, USB SSD पर रखें। हिस्ट्री पूरे दिन, हर दिन लिखती है, और SD कार्ड ठीक इसी से घिसते हैं।
- डिवाइस पासवर्ड की कुंजी का बैकअप लें। वह डेटाबेस और बैकअप दोनों से बाहर रहती है, इसलिए वह आपके डेटा का हिस्सा है। तरीका [बैकअप](/hi/iot/backup/) में है।
- किसी साइट को ऊपर के उत्पाद पर ले जाने या रिलीज़ के पार अपग्रेड करने से पहले बैकअप लें, और उसे बॉक्स से बाहर कॉपी करें।

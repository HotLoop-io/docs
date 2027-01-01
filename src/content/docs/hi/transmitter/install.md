---
title: "HotLoop Transmitter इंस्टॉल करें"
description: "लाइब्रेरी को CODESYS लाइब्रेरी रिपॉज़िटरी में इंस्टॉल करें, प्रोजेक्ट में जोड़ें और तालिका से किसी भी ब्लॉक त्रुटि को ठीक करें।"
---

आपको CODESYS 3.5 SP22 या उसके बाद का संस्करण चाहिए, और ऐसा रनटाइम जिसके टारगेट में SysSocket और SysTimeRtc कॉम्पोनेंट हों। Linux SL के CODESYS Control रनटाइम में दोनों मौजूद हैं। SysTimeRtc 1.1.0 में नया है और टाइमस्टैम्प देता है।

## CODESYS Installer से एक ही बार में इंस्टॉल करें

1.1.0 से रिलीज़ में `HotLoopTransmitter-1.3.0.package` भी शामिल है, जो यहां मिलता है: https://hotloop.io/hotloop-transmitter/1.3.0/HotLoopTransmitter-1.3.0.package. इसे IDE में CODESYS Installer से इंस्टॉल करें: Tools, CODESYS Installer। या विंडो छोड़कर उसकी कमांड लाइन इस्तेमाल करें, `PackageManagerCLI.exe --profile="<your profile>" --install=<file>.package --targetProfiles="<your profile>"`। Installer लाइब्रेरी को उस प्रोफ़ाइल की लाइब्रेरी रिपॉज़िटरी में HotLoop कंपनी के नाम के तहत रखता है। फिर नीचे चरण 3 पर जाएं। पैकेज वही लाइब्रेरी है जो `.library` फ़ाइल है, बस एक ZIP में रखी हुई जिसे Installer पढ़ता है, इसलिए दोनों तरीकों से एक ही लाइब्रेरी मिलती है।

## लाइब्रेरी फ़ाइल से चरण दर चरण इंस्टॉल करें

1. https://hotloop.io/hotloop-transmitter/1.3.0/HotLoopTransmitter-1.3.0.library से `HotLoopTransmitter-1.3.0.library` डाउनलोड करें, और उसी फ़ोल्डर की `SHA256SUMS` से जाँचें (`sha256sum -c SHA256SUMS`)।
2. CODESYS IDE में: Tools, Library Repository, Install, फ़ाइल चुनें। अब यह रिपॉज़िटरी में HotLoop कंपनी के तहत है।
3. अपने प्रोजेक्ट में एप्लिकेशन का Library Manager खोलें, Add Library, और HotLoop Transmitter चुनें। SysSocket, SysTimeRtc और उनकी इंटरफ़ेस लाइब्रेरी निर्भरता के रूप में साथ आती हैं और आपसे कुछ नहीं माँगतीं।
4. एक `HLTX.FB_HLTX_Publisher` घोषित करें, अपने फ़ील्ड जोड़ें, और हर चक्र में उसे कॉल करें (उदाहरण README में है)।
5. कंट्रोलर पर डाउनलोड करें। गंतव्य कंट्रोलर के नेटवर्क से पहुँच में होना चाहिए; multicast के लिए नेटवर्क के स्विच को वह समूह आगे ले जाना होगा।

`.compiled-library` फ़ाइल वही लाइब्रेरी है, बस उसके सोर्स के बिना। Library Manager में Structured Text छिपा रखना हो तो यही इंस्टॉल करें। यह उसी फ़ोल्डर में `HotLoopTransmitter-1.3.0.compiled-library` नाम से है।

डेस्टिनेशन पोर्ट पर सुनने वाला कोई भी UDP लिस्नर दिखा देता है कि क्या आ रहा है। एक छोटा Go प्रोग्राम अच्छा काम करता है, क्योंकि वह किसी पोर्ट पर सुनता है या मल्टीकास्ट ग्रुप से जुड़ता है। वह हर डेटाग्राम को हेक्स के साथ JSON की एक पंक्ति के रूप में प्रिंट करता है।

## PLC के अपने अलार्म के लिए HotLoop Alarms जोड़ें

1.2.0 से उसी फ़ोल्डर में `HotLoopAlarms-1.0.0.0.library` और `HotLoopAlarms-1.0.0.0.compiled-library` भी हैं। ये PLC के अपने अलार्म के लिए लाइब्रेरी हैं। दोनों में से कोई एक Transmitter लाइब्रेरी की तरह ही इंस्टॉल करें और एप्लिकेशन के Library Manager में जोड़ें। प्रोजेक्ट में Alarm Configuration होना चाहिए, और HotLoop 4.23.6 व उसके बाद के संस्करण ब्लॉक को पढ़ते हैं।

## तालिका से ब्लॉक त्रुटि ठीक करें

| `eError` | अर्थ | क्या करें |
|---|---|---|
| `NoFields` | कोई फ़ील्ड नहीं जोड़ा गया | सक्षम करने से पहले कोई `Add` मेथड कॉल करें |
| `BadInterval` | `tPublishingInterval` 1 ms से कम है | इसे सेट करें |
| `BadAddress` | `sDestination` बिंदुओं वाला IPv4 पता नहीं है | इसे ठीक करें |
| `SocketCreate`, `SocketOption` | रनटाइम ने सॉकेट कॉल अस्वीकार की; `diLastSocketResult` में उसका कोड है | `tRetry` के बाद ब्लॉक खुद फिर कोशिश करता है |
| `TooBig` | फ़ील्ड 1472 बाइट में नहीं समाते | कम प्रकाशित करें, या अलग writer id वाले दो पब्लिशर इस्तेमाल करें |
| `BadField` | सहेजा हुआ पता मिट गया | `Clear()` करें और फ़ील्ड फिर जोड़ें |

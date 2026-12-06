---
title: "हाई परफ़ॉर्मेंस HMI और वेब HMI"
description: "ब्राउज़र में हाई परफ़ॉर्मेंस HMI और वेब HMI सॉफ़्टवेयर। HotLoop Glass पैनल, दीवार और फ़ोन पर चलता है। मुफ़्त, कोई लाइसेंस कुंजी नहीं।"
sidebar:
  label: "Glass"
---

HotLoop Glass वह जगह है जहाँ प्लांट की स्क्रीनें रहती हैं, और Glass स्क्रीन कार्डों का एक पेज है जिसे किसी ने बनाया है। गेज, ट्रेंड, एंटिटी की सूचियाँ, पंप चालू करने वाला बटन, और एक फ़्लोर प्लान जिसमें तापमान ठीक वहाँ रखे हैं जहाँ ज़ोन हैं। प्लांट को जितने चाहिए उतने बनाइए, हर एक उन भूमिकाओं को दीजिए जिन्हें उसकी ज़रूरत है या उस एक स्क्रीन को जिस पर वह रहता है, और पुराना Board उनमें से बस एक है।

It is in HotLoop IoT, Edge and Gateway. The Edge Relay has no UI and no Glass screens. Glass panel mode is built out of this page and nothing else, which is the reason the rest of it is the way it is.

## ISA-101 के लिए बना हाई परफ़ॉर्मेंस HMI

भरी हुई स्क्रीन ऑपरेटरों को धीमा करती हैं। HotLoop Glass आपको ISA-101 के अनुरूप हाई परफ़ॉर्मेंस ऑपरेटर स्क्रीन देता है, जो लाइन के व्यस्त होने पर भी शांत रहती हैं। [किसी इंजीनियर से बात करें](https://hotloop.io/talk-to-an-engineer/)।

## ISA-101 HMI जिसे ऑपरेटर एक नज़र में पढ़ लेते हैं

ISA-101 HMI तस्वीर को साफ़ रखने का तरीका है। HotLoop Glass इसी तरीके पर चलता है, ताकि आपकी टीम को लाइन की स्थिति दिखे, रंगों की दीवार नहीं। [HotLoop को मुफ़्त में आज़माएँ](/hi/iot/install/)।

## ब्राउज़र में वेब HMI और वेब-आधारित HMI सॉफ़्टवेयर

हर स्टेशन के लिए अलग क्लाइंट बनाना बंद करें। HotLoop Glass वेब HMI और वेब-आधारित HMI सॉफ़्टवेयर है, जिसे आप ब्राउज़र में खोलते हैं। [HotLoop को मुफ़्त में आज़माएँ](/hi/iot/install/)।

## आपके पास पहले से मौजूद डिवाइस पर मोबाइल HMI और ब्राउज़र-आधारित HMI

मोबाइल HMI और ब्राउज़र-आधारित HMI का मतलब है फ़ोन, टैबलेट या पैनल पर वही स्क्रीन। HotLoop Glass वही स्क्रीन है, और यह रिस्पॉन्सिव HMI सॉफ़्टवेयर है: एक ही लेआउट पैनल PC से फ़ोन तक ढल जाता है। [HotLoop डाउनलोड करें](/hi/iot/install/) और अपने फ़ोन पर Glass खोलें।

## यह ऐसा क्यों बना है

**A card commands nothing.** The first design question for any page of buttons is whether the page is a second way to run the plant. It isn't. A card names a tag, an entity, a script or a recipe, and the browser does what every other screen does with them. A write button posts to `POST /api/write`. An entity's controls call `POST /api/services`. A script button opens the Scripts screen's run prompt and a recipe card opens the Recipes screen's apply drawer. Every one of those has its own permission and meets Safe writes, so a Glass screen can't be a way round either. What `dashboards.write` guards is who decides what the buttons are, which is an engineer's call and is admin-only for the same reason writing a script is.

नतीजा: एडमिन की सहेजी हुई Glass स्क्रीन तब तक कुछ नहीं करती जब तक कोई ऑपरेटर कुछ दबा न दे, और दबाने पर जो होता है वह ठीक वही है जो किसी भी दूसरी स्क्रीन पर दबाने से होता है, ऑडिट पंक्ति तक।

**A layout is a flow, not coordinates.** Cards go in reading order. Each says how wide it is out of twelve columns and how tall in rows, and knows nothing about where it lands. Twelve columns on a panel PC, six on a laptop with another window beside it, two on a tablet, one on a phone. A layout of pixel positions is right on exactly the screen it was drawn on, and Glass panel mode has to be right on whichever screen the machine has.

नतीजा: फ़ोन वाला संस्करण कोई नहीं बनाता। वह है ही नहीं।

**सहेजना संस्करण का नाम लेता है।** शिफ़्ट बदलते समय एक Glass स्क्रीन को दो लोग एडिट करते हैं, यह होता है। हर सहेजना वह `version` साथ लाता है जिस पर उसे खोला गया था, और पुराना सहेजना `409` से ठुकराया जाता है जो बताता है कि पहले कौन पहुँचा। इसके बिना दूसरा व्यक्ति जब सहेजें दबाता है तो पहले व्यक्ति की पूरी दोपहर की मेहनत मिट जाती है और दोनों में से किसी को दिखता नहीं।

## मॉडल

```json
{
  "id": "line-2",
  "name": "Line 2",
  "description": "The extruder, for the floor.",
  "kind": "cards",
  "roles": ["operator", "admin"],
  "homeFor": ["operator"],
  "screens": ["line-2-panel"],
  "position": 1,
  "version": 3,
  "cards": [
    {"id": "temp", "type": "gauge", "title": "Zone 1", "w": 3, "h": 3,
     "config": {"tag": "press-01/Zone1_Temp"}},
    {"id": "go", "type": "button", "w": 3, "h": 1,
     "config": {"tag": "line-02/Speed", "value": 250, "label": "Run at 250", "confirm": true}}
  ]
}
```

- **`id`** छोटे अक्षर, अंक, हाइफ़न और अंडरस्कोर है, और अक्षर से शुरू होता है। यह पते में रहता है और कभी नहीं बदलता। `wall` वॉल बोर्ड का है।
- **`kind`** `cards` है, या वॉल बोर्ड के लिए `wall`।
- **`roles`** वे भूमिकाएँ हैं जिन्हें Glass स्क्रीन दी जाती है। खाली का मतलब हर भूमिका। जिसके पास `dashboards.write` है उसे हर Glass स्क्रीन दिखती है, चाहे इसमें कुछ भी लिखा हो, क्योंकि उसे वह Glass स्क्रीन ठीक कर पाना है जिसे कोई और नहीं खोल सकता। जिस भूमिका को Glass स्क्रीन नहीं दी गई वह उसे नाम से माँगे तो उसे `404` मिलता है, इसलिए कौन-सी Glass स्क्रीनें मौजूद हैं यह कोई दर्शक पूछकर नहीं जान सकता।
- **`homeFor`** वे भूमिकाएँ हैं जिनके लिए वह तब खुलता है जब वे बिना किसी पते के आती हैं। एक भूमिका का अधिकतम एक होता है, और जिन भूमिकाओं का वह होम है उन्हें वह Glass स्क्रीन दी जानी ज़रूरी है।
- **`screens`** वे भौतिक स्क्रीन हैं जिनके लिए वह है। एक स्क्रीन नाम एक ही Glass स्क्रीन का होता है।
- **`position`** स्विचर का क्रम तय करता है। नए सबसे अंत में जाते हैं।
- **`cards`** पढ़ने के क्रम में हैं, हर Glass स्क्रीन में अधिकतम 60, सबके लिए कुल 2 MB।
- **`version`** हर सहेजने पर एक बढ़ता है।

एक कार्ड में `id` (अपने Glass स्क्रीन में अनोखा, पेज बनाता है), `type`, एक वैकल्पिक `title`, `w` (1 से 12) और `h` (1 से 8), और एक `config` होता है जो टाइप पर निर्भर करता है। `w` और `h` छोड़ दें तो टाइप का डिफ़ॉल्ट इस्तेमाल होता है। config की सख़्ती से जाँच होती है: जो कुंजी टाइप में नहीं है वह त्रुटि है, और जो सहेजा जाता है उसमें हर डिफ़ॉल्ट भरा होता है। जो कार्ड किसी ऐसे टैग, एंटिटी, स्क्रिप्ट या रेसिपी का नाम लेता है जो मौजूद नहीं, वह Glass स्क्रीन सहेजते समय ठुकरा दिया जाता है। ऐसे टैग पर बटन जो लिखने योग्य के रूप में चिह्नित नहीं है, या ऐसा बटन जिसकी संख्या टैग की रेंज से बाहर है, वह भी ठुकराया जाता है: गेट हर दबाव को ठुकरा देता, और यह बात बनाने वाले को सुननी चाहिए, दबाने वाले को नहीं।

## कार्ड

| टाइप | यह क्या है | कॉन्फ़िग | डिफ़ॉल्ट आकार |
|---|---|---|---|
| `status` | चालू डिवाइस, रिपोर्ट करते टैग, अलार्म, हिस्टोरियन, अपटाइम: Board की पट्टी | कोई नहीं | 12 x 1 |
| `gauge` | एक टैग Board के डायल के रूप में, उसकी रेंज और अलार्म सीमाओं के निशान के साथ | `tag` | 3 x 3 |
| `value` | एक टैग बड़ी संख्या के रूप में, अलार्म स्थिति के अनुसार रंगा हुआ | `tag`, `decimals` | 3 x 2 |
| `trend` | 15 मिनट से एक सप्ताह तक छह तक टैग | `tags`, `minutes`, `labels` | 6 x 3 |
| `entities` | आपकी चुनी एंटिटी, अपने-अपने कंट्रोल वाली अपनी टाइलों के रूप में | `entities` (30 तक) | 6 x 3 |
| `alarms` | अलार्म सूची, जिसे अनुमति है उसके लिए स्वीकार करें के साथ | `outstanding`, `limit`, `devices`, `equipment` | 6 x 3 |
| `button` | पूछने के बाद एक टैग में एक मान लिखता है | `tag`, `value`, `label`, `confirm` | 3 x 1 |
| `script` | स्क्रिप्ट स्क्रीन के प्रॉम्प्ट से एक स्क्रिप्ट चलाता है | `script`, `label` | 3 x 1 |
| `recipe` | आठ तक रेसिपी में से एक चुनता है और उसका लागू करने वाला ड्रॉअर खोलता है | `recipes` | 4 x 2 |
| `markdown` | टेक्स्ट: शीर्षक, सूचियाँ, बोल्ड, इटैलिक, कोड, http(s) लिंक | `text` | 4 x 2 |
| `camera` | ताज़ा होने वाला स्नैपशॉट, या मोशन JPEG स्ट्रीम | `url`, `stream`, `refreshSec` | 6 x 4 |
| `map` | एक फ़्लोर प्लान जिस पर लाइव टैग रखे हैं | `image`, `markers` | 6 x 5 |
| `setpoint` | एक टैग के लिए दर्ज की गई संख्या, सीमाओं, इकाई और पुष्टि के साथ, और जो डिवाइस वापस रिपोर्ट करता है | `tag`, `label`, `min`, `max`, `step`, `unit`, `decimals`, `confirm` | 3 x 3 |
| `symbols` | किसी मशीन या प्रक्रिया की तस्वीर: पृष्ठभूमि पर पिक्सेल से रखे चिह्न, पाइपों से जुड़े, उनके टैगों से बने | `image`, `width`, `height`, `symbols`, `pipes`, `view` | 8 x 5 |

जो साफ़ नहीं हैं उनके बारे में जानने लायक बातें:

- **`button`** `value` को उसी टाइप में भेजता है जिसमें वह सहेजा गया था। संख्या संख्या है, `true` बूलियन है, स्ट्रिंग टेक्स्ट है। PLC पर `1` और `1.0` अलग लिखना हैं और गेट JSON टाइप से तय करता है, इसलिए कार्ड एक को दूसरे में नहीं बदलता। `confirm` तब तक चालू रहता है जब तक उसे बंद न किया जाए, और चालू होने पर वह "यह असली उपकरण को आदेश देता है" पूछता है, मौजूदा मान और एक कारण के साथ जो ऑडिट ट्रेल में जाता है (खाली छोड़ने पर `Glass screen <id> / <card>`)। इसे बंद करना उस पैनल के लिए है जहाँ बटन को दबाए रखना ही मकसद है; यह इंजीनियर का फ़ैसला है, और सेटिंग स्क्रीन का "लिखने से पहले पुष्टि करें" इसे फिर से चालू कर देता है।
- **`alarms`** पूरे प्लांट के अलार्म सूचीबद्ध करता है जब तक आप उसे कहीं और न दिखाएँ। `devices` डिवाइस id की सूची है। `equipment` `GET /api/equipment` से उपकरण नोड id की सूची है, किसी भी स्तर की (साइट, एरिया, लाइन, सेल), और एक नोड उस पर या उसके नीचे रखे हर डिवाइस का प्रतिनिधित्व करता है, इसलिए किसी एरिया का पेज उसी एरिया के अलार्म दिखा सकता है, और किसी और के नहीं। दोनों होने पर अलार्म तब सूचीबद्ध होता है जब वह किसी एक में हो। इन्हें छोड़ दें, या खाली रखें, तो कार्ड पूरा प्लांट है, जो इन फ़ील्ड से पहले सहेजे गए हर कार्ड का हाल था। सीमा फ़िल्टर के बाद जो बचता है उसे गिनती है, और `outstanding` अब भी उसे हटाता है जो सामान्य पर लौट आया है और स्वीकार हो चुका है। जिस कार्ड को किसी ऐसी जगह तक सीमित किया गया है जहाँ अलार्म नहीं हैं, वह "यहाँ" कहता है ताकि कोई उसे शांत प्लांट न समझे, और जिस कार्ड का उपकरण बाद में हटा दिया गया वह खाली सूची दिखाने के बजाय यही बात कहता है। उपकरण नोड के id के रूप में सहेजा जाता है, इसलिए नोड का नाम बदलने या उसे हिलाने से कार्ड नहीं टूटता। अगर कोई डिवाइस या नोड नहीं है तो Glass स्क्रीन सहेजते समय ठुकरा दी जाती है। बिल्डर में आप पाथ टाइप करते हैं (`Plant 2 / Scrubbers / Kettle 3`) और वह id रख लेता है। यह कार्ड ट्री पढ़ता है, इसलिए भूमिका के पास `equipment.read` होना चाहिए (ऑपरेटर और दर्शक के पास है)।

  ```json
  {
    "id": "kettle-alarms", "type": "alarms", "title": "Scrubber alarms", "w": 6, "h": 3,
    "config": { "outstanding": true, "limit": 10, "equipment": [14], "devices": ["oven-1"] }
  }
  ```
- **`trend`** वह विंडो बनाता है जो आपने माँगी, अभी पर ख़त्म होती हुई, सिर्फ़ वह अवधि नहीं जो रीडिंग संयोग से कवर करती थीं। `minutes: 480` पिछले आठ घंटों का अक्ष है जिस पर हर पूरे घंटे पर निशान है, देखने वाले के टाइम ज़ोन में। जो टैग हिला नहीं वह उसकी आख़िरी अच्छी रीडिंग पर एक सपाट रेखा है, क्योंकि रुकी हुई मिल या बंद वाल्व ऐसा ही दिखता है, और हिस्टोरियन रीडिंग तभी रखता है जब मान डेडबैंड से आगे जाए, इसलिए विंडो में एक रीडिंग हो सकती है, या एक भी नहीं। रेखा पर कुछ भी गढ़ा हुआ नहीं है। विंडो शुरू होने पर टैग के पास जो मान था वह उससे ठीक पहले की आख़िरी अच्छी रीडिंग है (`GET /api/history` यह `carry=true` से बताता है), और रेखा विंडो की शुरुआत से विंडो के भीतर की पहली रीडिंग तक वही मान है। आख़िरी रीडिंग के बाद वह टैग से आख़िरी बार सुने जाने के समय तक रोकी जाती है, अभी से आगे कभी नहीं। किसी के पास पहली रीडिंग होने से पहले कोई रेखा नहीं है, और जिस टैग की विंडो से पहले की आख़िरी रीडिंग ख़राब थी उसके लिए कोई carry नहीं है, क्योंकि उसके पास क्या था यह मालूम नहीं। ख़राब रीडिंग का एक हिस्सा एक अंतराल है, जैसा हमेशा से था। अकेली एक रीडिंग अभी तक की रेखा है, या एक बिंदु अगर उसे खींचने की जगह नहीं है।

  लेजेंड हर रेखा को टैग के अपने नाम से बताता है, वही नाम जो नंबर कार्ड दिखाता है, आगे डिवाइस के बिना। अलग-अलग डिवाइस की एक ही नाम वाली दो रेखाएँ पूरा id रखती हैं ताकि आप उन्हें अलग पहचान सकें। `labels` `tags` के किसी टैग से उस टेक्स्ट तक एक वैकल्पिक ऑब्जेक्ट है जो आप उसकी जगह चाहते हैं, 1 से 80 अक्षर, और जो टैग प्लॉट नहीं है उसके लिए लेबल ठुकरा दिया जाता है। होवर टूलटिप में लेबल के पास हमेशा पूरा id होता है।

  ```json
  {
    "id": "mills", "type": "trend", "title": "Mill temperatures", "w": 6, "h": 3,
    "config": {
      "tags": ["plant-5-temperatures/Large Sand Mill Temperature", "plant-5-temperatures/Small Sand Mill Temperature"],
      "minutes": 480,
      "labels": { "plant-5-temperatures/Large Sand Mill Temperature": "Large mill" }
    }
  }
  ```
- **`camera`** पता सर्वर पर नहीं, ब्राउज़र में लोड करता है। कार्ड का config हर उस भूमिका को पढ़ने योग्य है जो Glass स्क्रीन खोलती है, इसलिए जिस पते में लॉगिन या टोकन हो वह Glass स्क्रीन सहेजते समय ठुकरा दिया जाता है। प्लांट नेटवर्क का ऐसा पता इस्तेमाल करें जिसे लॉगिन नहीं चाहिए, या ऐसा प्रॉक्सी जो लॉगिन जोड़ता है। स्थिर चित्र हर `refreshSec` सेकंड पर एक `_hl` क्वेरी पैरामीटर के साथ फिर से लाया जाता है ताकि ब्राउज़र पहला चित्र हमेशा न दिखाता रहे।
- **`map`** एक तस्वीर और मार्कर है। तस्वीर http(s) पता है या कार्ड में अपलोड की गई फ़ाइल (png, jpeg, webp या gif, 500 KB तक, कार्ड में सहेजी हुई)। मार्कर टैग हैं, तस्वीर की चौड़ाई और ऊँचाई के प्रतिशत में रखे जाते हैं ताकि हर आकार में वहीं बने रहें जहाँ रखे गए थे। यह फ़्लोर प्लान है, सड़क का नक्शा नहीं: टाइल नक्शे को इंटरनेट पर टाइल सर्वर चाहिए, और प्लांट का पैनल PC आमतौर पर उस तक नहीं पहुँच पाता।
- **`setpoint`** is for a number somebody types: a temperature, a speed, a   level. The field knows the tag's unit (or the card's `unit`) and its limits:   `min` and `max` together, or the tag's own range when the card gives none. A   card can only narrow the tag's range, never widen it, because Safe writes   refuses a value outside the tag's range whatever a card says; a card that   offers more is refused when the Glass screen is saved, and so is a card on a tag   that holds text or a switch (use a `button` for those). Outside the limits, off   the `step`, or not a number, the entry says so under the field and **Set** stays   off. **Set** asks first, with the current value and a reason for the audit   trail, unless the card was built with `confirm` off and Settings does not   override it, then it goes through `POST /api/write`: the master write switch,   the tag's writable flag, the role's permission and the audit row are the same as   for every other write. The card then waits for the device's reading to show the   value and watches it for two seconds more, and says what the device holds:   "Read back 70 C from the device: it is the value sent"; or, if the PLC took the   write and brought it back to its own limit, "The device took 70 C and then   changed it to 60 C"; or, if the reading never showed it, "The device reports   60 C, not 70 C". The "in the device now" line is the live reading all the time,   so it also shows a PLC program overwriting the value later. While the device has no good reading (a PLC that is   off or unreachable) the field and Set are off and the card says the device is not   answering, because a write could only be refused.
- **`symbols`** किसी मशीन की तस्वीर है। `width` और `height` पेज का अपना आकार पिक्सेल में हैं (छोड़ने पर 800 गुणा 450), `image` एक वैकल्पिक पृष्ठभूमि है (http(s) पता, या कार्ड में अपलोड की तस्वीर, `map` की तरह), और `symbols` ऊपर बाएं कोने से पिक्सेल से रखी चीज़ों की सूची है: `{"id": "p1", "type": "pump", "x": 120, "y": 300, "tag": "plc/bPumpRun"}`। पेज एक ही स्केल की हुई तस्वीर की तरह बनता है, इसलिए हर चिह्न कार्ड के किसी भी आकार पर और फ़ोन पर अपनी जगह रखता है। प्रकार हैं `pump`, `motor` और `fan` (टैग चालू होने तक घूमते हैं), `valve` (खुला या बंद), `tank` (`min` और `max` के बीच भरा, या टैग की रेंज, या 0 से 100), `heater` और `lamp` (चालू होने तक जलते हैं), `pipe` (उसके वैकल्पिक टैग के चालू रहने तक उसके अंदर की चीज़ चलती है), `readout` (संख्या, `unit` और `decimals` के साथ) और `label` (स्थिर टेक्स्ट)। `invert` टैग को उलटा पढ़ता है, और लैंप का `tone` (`ok`, `warn`, `bad` या `info`) वह रंग है जिसमें वह जलता है: चालू लैंप हरा है और खराबी का लैंप लाल, और टैग सिर्फ़ यह बताता है कि वह कब जलता है। कोई भी चिह्न टैग पढ़ने वाले दो नियम रख सकता है। `show` उसे तभी दिखाता है जब नियम सही हो (`"show": {"tag": "plc/bDoorOpen", "op": "off"}`): जब तक सही न हो, चिह्न बनता नहीं, और बिल्डर उसे फीका दिखाता है ताकि उसे अब भी चुना जा सके। `colors` चार तक नियम हैं, हर एक के साथ `tone` (`ok`, `warn`, `bad` या `info`): जो पहला सही हो वह चिह्न को उसी टोन में रंगता है, उसका अपना टैग कुछ भी कहे, और कोई सही न हो तो वह जैसा था वैसा बनता है। नियम है `tag`, एक `op` और, जिन तुलनाओं को ज़रूरत हो, एक `value`: `on` (टैग 0 नहीं है, डिफ़ॉल्ट), `off`, `eq`, `ne`, `gt`, `ge`, `lt` और `le`। जिस नियम के टैग की रीडिंग अच्छी नहीं है वह सही नहीं होता और कुछ छिपाता नहीं, इसलिए टूटा कनेक्शन कभी चिह्न को गायब नहीं करता। नियम इसकी जगह नियमों को जोड़ भी सकता है: `{"all": [...]}` तब सही है जब उन सबमें से हर एक सही हो और `{"any": [...]}` तब जब कोई एक हो (PLC का AND और OR), तीन स्तर तक गहरा और आठ हिस्सों तक, और उसका अपना टैग नहीं होता। खोया हुआ टैग `all` को सही नहीं रहने देता, और `any` बाकियों के सहारे सही रहता है। लैंप अपने टैग की जगह `lit` नियम भी रख सकता है, ऐसे लैंप के लिए जो किसी तुलना या संयोजन से जलता है (`"lit": {"tag": "plc/Mode", "op": "eq", "value": 3}`); तब उसे टैग नहीं चाहिए। नियमों के टैग वे टैग हैं जिनका नाम स्क्रीन लेती है, इसलिए स्क्रीन फ़ाइल उन्हें सूचीबद्ध करती है और बाकी के साथ ले जाती है। चिह्न रंग के साथ शब्दों में भी अपनी स्थिति बताता है (कैप्शन और शीर्षक), जब उसका टैग अलार्म में हो या उससे लौटा हो तो लाल या गरम रंग में बनता है, और टैग की रीडिंग अच्छी न हो तो "no reading" के साथ फीका हो जाता है। जब व्यक्ति ने अपने सिस्टम से कम हरकत मांगी हो तो हरकत रुक जाती है। चिह्न HotLoop ने HotLoop के लिए बनाए हैं; कोई उधार का नहीं है। टैग वाला चिह्न क्लिक करने पर वह टैग खोलता है, फ़्लोर प्लान की पिन की तरह। वह कुछ आदेश नहीं देता: उसके लिए उसके बगल में `setpoint` या `button` कार्ड रखें। बिल्डर में चिह्न को पॉइंटर से उठाकर हिलाया जाता है, या तीर वाली कुंजियों से (Shift दस पिक्सेल हिलाता है), या उसके पिक्सेल संख्या में दिए जाते हैं।

  **प्रक्रिया चिह्न और पाइप।** symbols कार्ड P&ID भी है। ऊपर के प्रकारों के अलावा वह `controlvalve`, `checkvalve`, `compressor`, `heatexchanger`, `filter`, `vessel`, `flowmeter`, `instrument` (ISA बुलबुला: उसका `label` अक्षर हैं, और वह अपने टैग की संख्या दिखाता है), `junction`, `source` और `sink` रखता है। चिह्न में `rot` (`90`, `180` या `270`) है जिससे उसे अपने केंद्र के चारों ओर चौथाई-चौथाई घुमाया जाता है; टेक्स्ट नहीं घूमता। ज़्यादातर चिह्नों में जोड़ने के बिंदु हैं: पंप के `in` और `out`, टैंक के `top`, `bottom`, `left-1` से `left-3` और `right-1` से `right-3`, वाल्व के `w` और `e`, और इसी तरह। पाइप उनमें से दो को जोड़ता है:

  ```json
  "pipes": [
    { "id": "tank-out", "from": { "symbol": "tank-1", "port": "bottom" },
      "to": { "symbol": "p1", "port": "in" }, "medium": "water", "tag": "plc/Flow" }
  ]
  ```

  सिर्फ़ वही सहेजा जाता है जो जुड़ा है। पेज रास्ता वहीं तय करता है जहां वह पाइप बनाता है: समकोण, पेज के हर चिह्न के गिर्द जगह छोड़कर, जितने कम मोड़ हो सकें, और जो पाइप किसी चिह्न से निकलता है वह उस ओर निकलता है जिधर उसका जोड़ बिंदु देखता है। चिह्न को हिलाएं और उसके पाइप हिलते समय रास्ता फिर बनाते हैं, बिल्डर में और सहेजी फ़ाइल में भी। T एक `junction` चिह्न है जिस पर तीन पाइप लगे हैं (उसके बिंदु `n`, `e`, `s` और `w` सब उसके केंद्र पर हैं), और बिल्डर में एक पाइप को दूसरे पाइप पर छोड़ने से वह पाइप आपके लिए एक जंक्शन से बंट जाता है। `medium` इनमें से एक है: `process` (डिफ़ॉल्ट), `water`, `wastewater`, `fuel`, `oil`, `air`, `steam`, `gas`, `chemical`, `coolant`, `hydraulic`, `vacuum`, `nitrogen`, `power` या `signal`। हर एक का अपना रंग है, और signal और power की अपनी रेखा शैली भी है, इसलिए पाइप कभी सिर्फ़ रंग से नहीं पहचाना जाता। `tag` (`invert` के साथ) बताता है कि माध्यम पाइप में कब चल रहा है, `from` से `to` की ओर, और `flow` यही नियम से बताता है, वही नियम जो चिह्न के `show` और `colors` इस्तेमाल करते हैं। जिस पाइप में दोनों में से कुछ नहीं, वह भरा और स्थिर बनता है। `label` पाइप के साथ 24 अक्षर तक है। पाइप एक टैग या एक नियम रखता है, दोनों नहीं। एक पेज में 120 चिह्न और 240 पाइप तक आते हैं।

  **टूलबार।** हर symbols कार्ड में, देखे जाने पर भी और बनाए जाने पर भी, ऊपर दाएं एक टूलबार है: ज़ूम इन, ज़ूम आउट, पेज को फ़िट करना, मिनी-मैप और हाई परफ़ॉर्मेंस व्यू। ज़ूम Ctrl और व्हील से भी होता है (सादा व्हील Glass स्क्रीन को स्क्रोल करता रहता है), पेज पर `+`, `-` और `0` से; पेज को खींचकर सरकाएं। ज़ूम इन करने पर मिनी-मैप पूरा पेज दिखाता है, जहां आप हैं वहां एक फ़्रेम के साथ, और उस पर दबाने या खींचने से आप वहां पहुंच जाते हैं। हाई परफ़ॉर्मेंस व्यू ISA-101 का धूसर पेज है: धूसर उपकरण और धूसर पाइप, चालू या खुले के लिए हरे की जगह गहरा भराव, पाइप का माध्यम बगल में छोटे कोड के रूप में (पानी के लिए W, भाप के लिए S, सिग्नल के लिए SIG), और रंग सिर्फ़ उस पर जो अलार्म में है या किसी नियम से रंगा है। `view` को `hp` पर सेट करने से पेज उसी में खुलता है; टूलबार देखने वाले के लिए दोनों तरफ़ बदलता है, और उससे कुछ सहेजा नहीं जाता। प्रवाह तभी एनिमेट होता है जब व्यक्ति ने अपने सिस्टम से कम हरकत नहीं मांगी हो।
- **`markdown`** DOM नोड में बनता है और कभी HTML में नहीं, इसलिए उसमें टाइप की गई कोई चीज़ मार्कअप या स्क्रिप्ट नहीं बन सकती।
- **`gauge`, `value`, `map`, `setpoint`** अगर Glass स्क्रीन सहेजी जाने के बाद उनका टैग हटा दिया जाए तो कभी न हिलने वाले डायल की जगह "अब इस गेटवे पर नहीं है" दिखाते हैं।

## The panel card

A `panel` card is a whole operator screen drawn the way an engineer laid it out: elements placed in a box (text, buttons, toggles, entries, bars, pictures, other boxes), each with the colors, text and visibility that follow the plant, and presses, releases and entries that do things. It is what a Perspective project comes across as ([Perspective import](/hi/iot/perspective-import/)), and it is still a card: a screen file carries it, the roles that may open the Glass screen see it, and a card commands nothing of its own. Every write a button makes is a `POST /api/write` as the person who pressed it, and meets the same gate.

The config keeps the text people wrote, so a screen file reads like the screen it came from:

* `width`, `height`: the box the elements are placed in, scaled to the screen.
* `root`: a box. A box places its children by fraction (`mode` percent, `pos` x, y,   w, h from 0 to 1) or by pixel (`fixed`). Element types: `box`, `text`, `button`,   `toggle`, `input`, `number`, `image`, `bar`, `alarms`, `alarmlog`, `view`, `spark`,   `flow`, `alarmbanner`.
* `props`: what the element shows (`text`, `enabled`, `style`, and so on). A style is   an allowlist of CSS properties with no address in it.
* `bind`: a property and the expression that drives it, for example   `"style.backgroundColor": "if(tag(\"[edge]M1/Sts_Run\"), \"#D7E5DC\", \"#E1E5E7\")"`.   The language has `tag`, `if`, `isGood`, `getBit`, `numberFormat`, `toStr`,   `replace`, `now`, `dateExtract`, `dateFormat`, `upper`, `isAuthorized` and a few   more, the operators `+ - * / % = != < <= > >= && || !`, and `{view.params.x}`,   `{view.custom.x}`, `{page.props.path}` and `{session.props.auth.user.userName}`   references. A tag with no good reading is a bad value, and `isGood` tells it apart.
* `on`: an event (`action`, `press`, `release`, `cancel`, `leave`, `startup`,   `shutdown`) and the handler, a small Python: assignment, `if`, `for`, `def`,   calls, lists, dicts, slices, the arithmetic and bit operators. It reads and writes   tags, opens and closes popups, navigates, checks the person's security levels and   queries alarms. A handler that calls anything else cannot be saved.
* `params`, `custom`: the panel's parameters and its own values, each with an   expression that keeps it current. A faceplate takes its parameters from whatever   opened it.
* `path`, `route`, `hidden`, `popup`, `docks`: how the others open it, the address it   is a page at, whether the switcher lists it, how a popup opens, and the panels   drawn along its top and bottom.
* `spark`: a small trend of one tag from the history (`props.tag` or a binding on   `tag`, `minutes`, `step`, `min`, `max`, `threshold`, `color`, `unit`, `format`), ending   at the reading the page holds now. `flow`: a track that moves while its `active`   binding is true (`direction` 1 or -1, `thickness`, `color`), still when it is not,   and still for a person who asks their device for less motion. `alarmbanner`: the   worst alarm standing, its priority by number and shape as well as color, the count   at each priority, and Acknowledge for whoever holds `alarms.ack` (`readOnly: true`   leaves the button off, for a wall board).
* `themes`: the CSS custom properties a panel's styles read as `var(--name)`, one set   for `light` and one for `dark`, applied as the person switches theme. A panel with   one set draws it in both. `phone`: the `path` of the panel a screen under 700   pixels wide draws in its place, laid out for a phone at its natural size.
* `tags`: which device each tag provider is. `[edge]A/B` is the tag `A/B` on the   device `tags.edge` names, so moving a panel to another PLC is one entry   (`remap.devices`).

Saving parses everything and names every problem by element. A panel screen can be 4 MiB with its pictures inside.

## वॉल बोर्ड

वॉल बोर्ड Glass स्क्रीन `wall` है, kind `wall`। वह हमेशा रहता है, उसे हटाया नहीं जा सकता, और उसमें कोई कार्ड नहीं है: उसके गेज Board स्क्रीन पर पिन किए गए टैग हैं, जो बोर्ड की अपनी सेटिंग में वैसे ही रखे हैं जैसे हमेशा से थे। `GET` और `PUT /api/board`, `#board` पता, पिन चुनने वाला और व्यवस्थित करने के लिए खींचना, सब जस के तस हैं।

Glass स्क्रीन होने से उसे स्विचर मिलता है (वह हर Glass स्क्रीन पर पहली गोली है और Board पर भी यह पट्टी है) और असाइनमेंट: उसे कुछ भूमिकाओं को दिया जा सकता है, किसी भूमिका का होम बनाया जा सकता है, और एक भौतिक स्क्रीन का हो सकता है। दीवार पर लगा टीवी `/?screen=wall-tv` खोलता है और उसे हेडर और टैब के बिना Board मिलता है।

## भूमिकाएँ और स्क्रीन

**भूमिका के अनुसार।** `roles` तय करता है कि Glass स्क्रीन किसे दी जाती है। `homeFor` तय करता है कि भूमिका कहाँ पहुँचती है। जिस ऑपरेटर का होम `line-2` है वह HotLoop खोलते ही लाइन 2 पर पहुँचता है। पते में URL फ़्रैगमेंट (`#alarms`) हो तो पेज वहाँ खुलता है जहाँ पता कहता है।

**स्क्रीन के अनुसार।** स्क्रीन एक भौतिक डिस्प्ले है। HotLoop को `/?screen=<name>` पर खोलिए और वह Glass स्क्रीन दिखाता है जिसके `screens` में वह नाम है, बिना हेडर, बिना टैब और बड़े टच लक्ष्यों के साथ, क्योंकि पैनल PC के पास से गुज़रने वाले को पेज से बाहर निकलने के रास्ते की कोई ज़रूरत नहीं। जो नाम किसी Glass स्क्रीन में नहीं है वह कुछ और दिखाने की जगह यही बताता है।

**A panel signs people in, not itself.** With nobody signed in it shows a single "PIN or badge" field. An operator types their PIN, or scans their badge (a keyboard-wedge reader types it into the field), and the panel opens the Glass screen. Their name and a **Sign out** button sit in the corner, since the header that would show them is gone. Every write a button on that Glass screen makes goes through Safe writes as that person, and the audit trail and the Logbook name them: "olga wrote 250 to line-02/Speed", not "panel-3". After fifteen minutes of nobody touching the screen (a setting) the panel signs them out and goes back to the field, and a write sent after that is refused. An admin gives each person a code under **Settings, Users**. The whole of it, what a badge is, how the code is stored and what it does not do, is in [Authentication and users](/hi/iot/authentication/#किओस्क-पैनल-pin-या-बैज-और-निष्क्रियता-पर-साइन-आउट).

आपके अपने कंप्यूटर पर इनमें से कुछ भी लागू नहीं होता: आप अपने पासवर्ड से साइन इन हैं, बटन का लिखना सीधे गेट से गुज़रता है और आपको दर्ज करता है, और कोई निष्क्रियता वाला साइन आउट नहीं है। जो पैनल एक साझा ऑपरेटर खाते से साइन इन था, जैसे PIN से पहले पैनल को चलाना पड़ता था, वह अब भी काम करता है और अब भी उसी खाते के रूप में लिखता है। साझा पैनल को ऐसा कोई लॉगिन न दें।

This is what Glass panel mode is: a Glass screen with `screens` set, on a machine that opens that address, with the people at it signing in by PIN or badge.

## बनाना

जिसके पास `dashboards.write` है (एडमिन) उसे Glass स्क्रीन पर **संपादित करें** और पट्टी में **नई Glass स्क्रीन** दिखता है। संपादित करते समय:

- कार्ड निष्क्रिय होते हैं, इसलिए बटन को हिलाने के लिए पकड़ने से वह दब नहीं सकता;
- किसी कार्ड को दूसरे पर खींचकर वहाँ रखें, या उसके टूलबार के तीर इस्तेमाल करें, जो फ़ोन के पास होते हैं, क्योंकि टचस्क्रीन ड्रैग शुरू नहीं करती;
- आकार बदलने के लिए कोना खींचें: चौड़ाई बारह में से एक कॉलम पर और ऊँचाई एक पंक्ति पर बैठती है;
- गियर कार्ड को संपादित करता है, कॉपी बटन उसे दोहराता है, क्रॉस उसे हटाता है;
- **सेटिंग** में नाम, यह किसे दिया गया है, यह किसके लिए पहले खुलता है, इसकी भौतिक स्क्रीन और स्विचर में इसकी जगह है।

**सहेजें** दबाने तक कुछ नहीं सहेजा जाता। **छोड़ें** बदलावों को फेंक देता है। सहेजते समय `409` का मतलब है किसी ने पहले सहेजा: पेज उनका वाला लोड करने की पेशकश करता है।

**निर्यात** (संपादित करें के बगल में) स्क्रीन पर के Glass स्क्रीन को फ़ाइल के रूप में सहेजता है, और **आयात** (पट्टी में नई Glass स्क्रीन के बगल में, `dashboards.write` वाले के लिए) एक फ़ाइल को इस इंस्टॉलेशन में लोड करता है, इसलिए स्क्रीन ग्राहक का डेटा है और इंस्टॉलेशन के बीच चलती है, बिना किसी के उसे फिर बनाए। देखें [स्क्रीन फ़ाइलें](/hi/iot/screen-file/)।

## लेआउट

| चौड़ाई | कॉलम | `w` वाला कार्ड लेता है |
|---|---|---|
| 1100 px से ऊपर | 12 | `w` |
| 700 से 1100 px | 6 | `w` का आधा, ऊपर की ओर पूर्णांकित |
| 480 से 700 px | 2 | एक, या दोनों जब `w` 4 से ऊपर हो |
| 480 px से नीचे | 1 | पूरा |

चौड़े लेआउट पर पंक्तियाँ 76 px की हैं और 16 px का अंतर है। फ़ोन पर कार्ड उतना ऊँचा होता है जितनी उसकी सामग्री, और उसकी पंक्तियों से एक न्यूनतम सीमा, ताकि कुछ कटे नहीं। स्विचर अपने भीतर ही बगल की ओर स्क्रॉल होता है और पेज कभी नहीं होता।

## फ़ोन पर

वेब UI फ़ोन पर इंस्टॉल होता है और बिना कनेक्शन के खुलता है। यह वही पेज है जिसके साथ एक मैनिफ़ेस्ट, आइकन और एक सर्विस वर्कर है, जिसे HotLoop खुद परोसता है, इसलिए सर्वर पर कुछ बनाना नहीं है और कुछ इंस्टॉल करना नहीं है।

**इंस्टॉल करना।** Android पर Chrome के मेनू में **ऐप इंस्टॉल करें** है। iPhone पर Safari की शेयर शीट में **होम स्क्रीन में जोड़ें** है। यह प्लांट के नाम के साथ पूरी स्क्रीन पर खुलता है, और Android पर आइकन को देर तक दबाने से अलार्म और Glass मिलते हैं। ब्राउज़र पेज को सिर्फ़ **https** पर, या `localhost` पर इंस्टॉल करता है और सर्विस वर्कर चलाता है। प्लांट के सादे `http://` पते पर HotLoop पहले की तरह टैब में खुलता है, पर इंस्टॉल नहीं हो सकता और ऑफ़लाइन काम नहीं करेगा। फ़ोन के लिए सामने एक प्रमाणपत्र रखें (वह इंग्रेस या रिवर्स प्रॉक्सी जो आपके पास पहले से है)। जब वह इंस्टॉल नहीं होता तो ब्राउज़र आपको कारण बताता है: Chrome के डेवलपर टूल, Application, Manifest।

**यह क्या रखता है।** पेज खुद, और उन रीडों का आख़िरी जवाब जो कोई व्यक्ति देखता है: अलार्म सूची, Glass स्क्रीन, रीडिंग और एंटिटी की स्थितियाँ, डिवाइस और टैग, स्थिति, उपकरण ट्री और बोर्ड। जब पेज खुला और कनेक्टेड होता है तब वह इन्हें मिनट में एक बार माँगता है ताकि खोलने पर कुछ हो, और तब नहीं जब फ़ोन जेब में हो। बिना कनेक्शन के खोलें तो पेज लोड होता है, अलार्म सूची और Glass स्क्रीन वही दिखाते हैं जो फ़ोन ने आख़िरी बार देखा, और नीचे एक पट्टी समय के साथ यह कहती है:

```
Offline. This is what this phone last saw as of 10/22/2026, 05:42:23. Nothing you
do here is sent until the connection is back.
```

जब कनेक्शन लौट आता है, कुछ सेकंड के भीतर, पट्टी हट जाती है, स्क्रीन लाइव जवाबों से ताज़ा हो जाती है और लाइव फ़ीड फिर जुड़ जाती है।

**ऑफ़लाइन और कभी साइन इन नहीं।** जिस फ़ोन में ऐप है पर साइन इन नहीं है (कभी था ही नहीं, या साइन आउट कर लिया, जो उसका रखा हुआ खाली कर देता है) उसके पास बिना कनेक्शन के दिखाने को कुछ नहीं होता, इसलिए वह साइन इन स्क्रीन दिखाता है और कारण बताता है: HotLoop यहाँ से जवाब नहीं दे रहा, और वह कोशिश करता रहता है। जैसे ही HotLoop जवाब देता है, पेज अपने आप दोबारा लोड होकर असली साइन इन में चला जाता है। वह कभी बिना किसी सामग्री वाला ऐप नहीं दिखाता।

**यह कभी क्या नहीं करता।** ऑफ़लाइन पेज से ऐसी कोई चीज़ नहीं भेजी जाती जो कुछ बदलती हो। लिखना, चाहे टैग में मान हो, स्क्रिप्ट, रेसिपी या अलार्म की स्वीकृति, पेज से निकलने से पहले ही कारण के साथ ठुकरा दिया जाता है:

```
You are offline, so nothing was sent. Everything here is as of 10/22/2026, 05:42:23.
Try again when the connection is back.
```

सर्विस वर्कर किसी लिखने का जवाब नहीं देता, उसे रखता नहीं और कतार में नहीं डालता, और उसमें कोई बैकग्राउंड सिंक नहीं है। उपकरण को आदेश सिर्फ़ वही व्यक्ति भेजता है जो लाइव जवाब देख रहा हो, और बिना कनेक्शन के दबाया गया बटन कहीं इंतज़ार नहीं करता कि बाद में निकले। सूचना से स्वीकार करना अलग बात है और उसे भी उसी तरह नेटवर्क चाहिए: ntfy ऐप अपना बटन खुद दबाता है।

**यह क्या नहीं रखता।** लाइव फ़ीड, ट्रेंड और इतिहास, लॉगबुक, सेटिंग, उपयोगकर्ता, एस्केलेशन नीति और सूचनाओं से जुड़ा सब कुछ। कुछ इतने बड़े और हर बार अलग होते हैं कि रखने लायक नहीं, और कुछ में ऐसी चीज़ें हैं (लोगों के ntfy टॉपिक, खाते) जो फ़ोन के कैश में नहीं रहनी चाहिए, इसलिए इन स्क्रीन के लिए HotLoop को जवाब देना होगा।

**फ़ोन पर।** जो रखा जाता है वह उस फ़ोन के ब्राउज़र के कैश स्टोरेज में रहता है, अधिकतम 200 जवाब, सबसे पुराने पहले हटते हैं। **साइन आउट इसे खाली कर देता है**, और वैसे ही समाप्त या रद्द हुआ सत्र भी (पहला `401` इसे खाली करता है)। सिर्फ़ साइन इन किया हुआ सत्र ही रखा जाता है, इसलिए ऑफ़लाइन फ़ोन कभी किसी और का डेटा लेकर नहीं खुलता। नया HotLoop संस्करण अपना अलग पेज कैश पाता है और पुराना हटा दिया जाता है; जब भी कनेक्शन हो तब पेज लाइव लाया जाता है, इसलिए नया संस्करण या बदला हुआ प्लांट नाम अगली बार खोलने पर दिखता है।

वही टेस्ट सर्वर को हटा देता है, पेज और वर्कर दोनों के लिए, और दोबारा लोड करता है: पेज खुलता है, अलार्म सूची और एक Glass स्क्रीन वह दिखाते हैं जो रखा गया था, टैग में लिखना और स्वीकार करना दोनों ठुकराए जाते हैं, कनेक्शन लौटने के बाद भी अलार्म अस्वीकृत रहता है और लिखने का ऑडिट खाली रहता है, और साइन आउट रखे हुए को खाली कर देता है। यह बेयर मेटल पर चलाया गया (2026-11-17), जिसमें असली फ़ोन पर इंस्टॉल करना, iPhone पर Safari, और असली प्लांट के Wi-Fi का टूटना शामिल है।

## अनुमतियाँ

| अनुमति | दर्शक | ऑपरेटर | एडमिन |
|---|---|---|---|
| `dashboards.read` | हाँ | हाँ | हाँ |
| `dashboards.write` | नहीं | नहीं | हाँ |

पढ़ना हर भूमिका का है, `roles` से छाना हुआ। लिखना एडमिन का है। दबाने पर कार्ड जो कर सकता है वह दबाने वाले की अपनी अनुमतियाँ हैं: दर्शक को लिखने वाला बटन निष्क्रिय दिखता है, और अगर वे उसे पार कर भी लें तो सर्वर ठुकरा देगा।

## API

| मेथड | रूट | अनुमति |
|---|---|---|
| `GET` | `/api/dashboards` | `dashboards.read` |
| `POST` | `/api/dashboards` | `dashboards.write` |
| `GET` | `/api/dashboards/{id}` | `dashboards.read` |
| `PUT` | `/api/dashboards/{id}` | `dashboards.write` |
| `DELETE` | `/api/dashboards/{id}` | `dashboards.write` |
| `GET` | `/api/dashboards/{id}/export` | `dashboards.read` |
| `POST` | `/api/dashboards/import` | `dashboards.write` |

बॉडी और त्रुटियों के साथ संदर्भ [HTTP API](/hi/iot/api/#glass) में है। हर बनाना, सहेजना और हटाना विषय `dashboard:<id>` पर `config` घटना के रूप में रिकॉर्ड में दर्ज होता है, इसलिए लॉगबुक बताता है कि पैनल जो दिखाता है उसे किसने बदला।

तालिका `dashboards` है, जिसे PostgreSQL, TimescaleDB और SQLite के लिए माइग्रेशन 0023 में जोड़ा गया। यह सिर्फ़ जोड़ता है ([माइग्रेशन सिर्फ़ जोड़ते हैं](/hi/iot/migrations/))। वॉल बोर्ड की पंक्ति माइग्रेशन नहीं, बल्कि ऐप्लिकेशन तब बनाता है जब उससे पहली बार माँगा जाता है, इसलिए Glass स्क्रीन आने से पहले लिए गए बैकअप से बहाल किया डेटाबेस उसे फिर पा लेता है।

## जो यहाँ नहीं है

- **पिक्सेल-सटीक लेआउट।** ऊपर बताए अनुसार। अगर किसी मशीन के HMI को सचमुच एक तय जगह पर कंट्रोल चाहिए, तो वह उस मशीन के लिए बनाई गई स्क्रीन है, और यह वह नहीं है।
- **हर कार्ड की दृश्यता।** Glass स्क्रीन भूमिकाओं को दी जाती है; कार्ड नहीं। अलग कार्ड वाले दो दर्शक वर्ग दो Glass स्क्रीन हैं।
- **टाइल नक्शा।** `map` कार्ड देखें।
- **Edge Relay में Glass स्क्रीन।** उसमें कोई UI नहीं है।

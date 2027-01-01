---
title: "कनेक्टर SDK"
description: "एक फ़ाइल में वेब API का वर्णन करें और हर कॉल एक स्टेप बन जाती है: प्रकाशित विनिर्देश, उसे आज़माने के टूल और साझा करने के लिए एक इंडेक्स।"
---

कनेक्टर एक फ़ाइल है जो बताती है कि किसी वेब API को कैसे कॉल करें। वह बताती है कि API कहाँ है, साइन इन कैसे करें, हर कॉल क्या लेती है और क्या जवाब देती है। Cascade हर ऑपरेशन को एक स्टेप में बदल देता है, बिना कोई कोड लिखे या चलाए। फ़ॉर्मेट प्रकाशित है (`connector schema` उसका JSON Schema छापता है) और उसके संस्करण हैं। इसलिए किसी का भी लिखा कनेक्टर उस हर Cascade पर एक जैसा चलता है जो वही संस्करण पढ़ता है, और बाइनरी में कनेक्टर लिखने, आज़माने, प्रकाशित करने और इंस्टॉल करने के टूल हैं।

कनेक्टर वह कर सकता है जो HTTP स्टेप कर सकता है: एक लॉगिन से एक API कॉल करना। जो वह जोड़ता है वह है एक नामित कॉल, इनपुट जो एडिटर में फ़ॉर्म हैं, एक लॉगिन जो अपना क्रेडेंशियल प्रकार है, और फ़ाइल के रूप में साझा करना।

## वे कहाँ रहते हैं

कनेक्टर फ़ाइलें शुरू होते समय एक बार `HOTLOOP_CASCADE_CONNECTORS_DIR` से पढ़ी जाती हैं (डिफ़ॉल्ट रूप से डेटा डायरेक्टरी के भीतर का `connectors` फ़ोल्डर)। जो फ़ाइल पढ़ी नहीं जाती उसे लॉग में चेतावनी के साथ छोड़ दिया जाता है जो बताती है कि उसमें क्या गलत है, जबकि बाकी लोड होती हैं। बदलाव लागू करने के लिए रीस्टार्ट करें। `hotloop-cascade connector list` बताता है कि फ़ोल्डर में क्या है। हर ऑपरेशन `<connector>.<operation>` नाम का एक स्टेप प्रकार है। कनेक्टर का क्रेडेंशियल, अगर उसका कोई है, Credentials स्क्रीन में उसका अपना क्रेडेंशियल प्रकार है।

हर कॉल एग्रेस नीति से गुज़रती है, इसलिए आपके प्लांट नेटवर्क का कोई API अनुमत होना चाहिए (`HOTLOOP_CASCADE_EGRESS_ALLOW`)। कनेक्टर केवल उस एक बेस पते तक पहुँच सकता है जिसका वह नाम लेता है, और कोई पाथ उससे बाहर नहीं जा सकता।

## फ़ाइल

```yaml
connector: 1                 # the spec version; a build refuses one it doesn't read
name: acme-erp               # lowercase letters, digits, dashes; the steps are acme-erp.<operation>
title: Acme ERP
version: 1.2.0
description: Orders and parts from the Acme ERP.
credential:                  # optional: the login the steps use
  title: Acme ERP login
  fields:
    - {name: baseUrl, title: Base URL, required: true}
    - {name: token, title: API token, secret: true, required: true}
base: credential.baseUrl     # an https:// address, or credential.<field>
auth: {type: bearer, field: token}
headers: {X-Client: cascade} # sent on every call
operations:
  - name: getOrder
    title: Get an order
    method: GET              # GET, POST, PUT, PATCH or DELETE
    path: /orders/{id}
    params:
      - {name: id, title: Order id, in: path, required: true}
      - {name: expand, in: query, kind: boolean}
  - name: listOrders
    title: List orders
    method: GET
    path: /orders
    result: {path: data, each: true}
    paginate: {type: cursor, param: cursor, next: meta.next}
  - name: createOrder
    title: Create an order
    method: POST
    path: /orders
    params:
      - {name: customer, in: body, required: true}
      - {name: quantity, in: body, kind: integer}
      - {name: Idempotency-Key, in: header}
```

**auth** `none`, `bearer` (`field` में टोकन है), `header` (`name` और `field`), `query` (`name` और `field`) या `basic` है। आखिरी के लिए `username` और `password` क्रेडेंशियल के फ़ील्ड का नाम बताते हैं। सीक्रेट क्रेडेंशियल में रहते हैं; फ़ाइल में कभी कोई नहीं होता।

**params** किसी ऑपरेशन के इनपुट हैं, और स्टेप का फ़ॉर्म बनते हैं। `in` बताता है कि हर एक कहाँ जाता है। `path` पाथ में `{name}` भरता है, एस्केप करके, और ज़रूरी होना चाहिए। दूसरी जगहें `query`, `header` और `body` हैं, जो भेजे जाने वाले JSON ऑब्जेक्ट का एक फ़ील्ड है। `kind` `string` (डिफ़ॉल्ट), `text`, `number`, `integer`, `boolean`, `object`, `list` या `options` (`options: [a, b]` के साथ) है। ऑब्जेक्ट या लिस्ट बॉडी में जाती है। जो मान अपने प्रकार में नहीं बैठता, या जो ज़रूरी मान खाली है, वह कुछ भी भेजे जाने से पहले स्टेप को रोक देता है। किसी भी स्टेप इनपुट की तरह, पैरामीटर एक एक्सप्रेशन हो सकता है।

**result** बताता है कि आइटम कहाँ हैं। `result` के बिना जवाब ही आइटम है। एक सादा मान `{"value": ...}` है, टेक्स्ट `{"body": ...}` है और खाली जवाब `{"status": 204}` है। `path` जवाब के भीतर डॉट वाला पाथ है। `each: true` के साथ वहाँ की लिस्ट हर तत्व के लिए एक आइटम बन जाती है, इसी तरह एक स्टेप कई आइटम निकालता है। जहाँ लिस्ट होनी चाहिए वहाँ `null` वाला जवाब खाली लिस्ट है।

**paginate** आपके लिए लिस्ट पर चलता है, `result.each` वाले GET के लिए। `type: cursor` कर्सर को क्वेरी पैरामीटर `param` में भेजता है और अगला जवाब में `next` से पढ़ता है। यह तब रुकता है जब वह खाली या गायब हो। `type: page` `start` (1) से ऊपर गिनता है और बिना आइटम वाले पेज पर रुकता है। दोनों `maxPages` (100) पर रुकते हैं।

विफल कॉल एक विफल स्टेप है, जिसमें वह है जो API ने कहा, वैसे छाँटा हुआ जैसे बिल्ट-इन कनेक्टर छाँटते हैं। स्टेप की पुनः प्रयास नीति 429 या 5xx को दोबारा आज़माती है, 4xx को छोड़ देती है और `Retry-After` का सम्मान करती है। URL कभी संदेश में नहीं रखा जाता, क्योंकि उसमें कुंजी हो सकती है।

## एक लिखना

```bash
hotloop-cascade connector init acme -o acme.yaml     # a starting point
hotloop-cascade connector validate acme.yaml         # everything wrong with it, in one list
hotloop-cascade connector call acme.yaml getOrder \
    --param id=7 --credential baseUrl=https://erp.plant.lan --credential token=... \
    --allow erp.plant.lan                            # try one operation against the real API
hotloop-cascade connector schema > connector.schema.json   # for your editor
```

`call` ऑपरेशन को वैसे चलाता है जैसे स्टेप चलाता, उसी कोड से, और हर आइटम के लिए एक JSON पंक्ति छापता है।

## प्रकाशन और इंस्टॉलेशन

इंडेक्स एक स्थैतिक फ़ाइल है जिसे कोई भी कनेक्टर फ़ाइलों के बगल में होस्ट कर सकता है, पीछे कुछ चले बिना:

```bash
hotloop-cascade connector index ./published -o ./published/index.yaml
```

`index` फ़ोल्डर की हर कनेक्टर फ़ाइल पढ़ता है, हर एक जाँचता है और उन्हें हर एक के SHA-256 के साथ सूचीबद्ध करता है। फ़ोल्डर को किसी भी वेब सर्वर पर रखें। Cascade होस्ट पर:

```bash
hotloop-cascade connector install acme --index https://plant.example/connectors/index.yaml
hotloop-cascade connector install acme --index ... --version 1.1.0
```

`install` इंडेक्स लाता है, संस्करण चुनता है (डिफ़ॉल्ट रूप से सबसे नया) और इंडेक्स के बगल से फ़ाइल लाता है। अगर फ़ाइल का हैश इंडेक्स वाला नहीं है या उसका नाम और संस्करण माँगे गए वाले नहीं हैं तो वह फ़ाइल को ठुकरा देता है। फिर वह फ़ाइल को विनिर्देश के विरुद्ध जाँचता है, और तभी उसे कनेक्टर डायरेक्टरी में लिखता है। उसे लोड करने के लिए Cascade को रीस्टार्ट करें। आप इंडेक्स का नाम एक बार देते हैं, जब `install` चलाते हैं, और Cascade कभी अपने आप कोई इंडेक्स नहीं लाता।

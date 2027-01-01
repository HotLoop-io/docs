---
title: "क्विक स्टार्ट: पोर्ट 1880 पर Flow"
description: "HotLoop Flow को बिल्ड या रन करें, उसे चाहिए एडमिन अकाउंट और क्रेडेंशियल सीक्रेट सेट करें, और पोर्ट 1880 पर एडिटर खोलें।"
---

Flow से पोर्ट 1880 पर उसका एडिटर परोसवाएँ, उस एडमिन अकाउंट और क्रेडेंशियल सीक्रेट के साथ जो उसे शुरू होने के लिए चाहिए। इसे सोर्स से बिल्ड करें:

```bash
cd web && npm install && npm run build && cd ..
go build -o hotloop-flow ./cmd/hotloop-flow

export HOTLOOP_FLOW_DATA_DIR=./data
export HOTLOOP_FLOW_ADMIN_USER=admin
export HOTLOOP_FLOW_ADMIN_PASSWORD_HASH="$(./hotloop-flow hash-password -password 'something-long')"
export HOTLOOP_FLOW_CREDENTIAL_SECRET="$(openssl rand -hex 32)"

./hotloop-flow
```

पहले एडिटर बिल्ड करें। बंडल `go:embed` से जुड़ा होता है, इसलिए Go बिल्ड तभी सफल होता है जब बंडल मौजूद हो। इससे बनने वाली हर बाइनरी के भीतर एडिटर होता है।

या प्रकाशित इमेज चलाएँ और बिल्ड छोड़ दें:

```bash
podman run --rm -p 1880:1880 -v hotloop-flow-data:/data \
  -e HOTLOOP_FLOW_ADMIN_USER=admin \
  -e HOTLOOP_FLOW_ADMIN_PASSWORD_HASH='<bcrypt hash>' \
  -e HOTLOOP_FLOW_CREDENTIAL_SECRET="$(openssl rand -hex 32)" \
  ghcr.io/hotloop-io/hotloop-flow:2.23.2
```

हैश `podman run --rm ghcr.io/hotloop-io/hotloop-flow:2.23.2 hash-password -password 'something-long'` से बनाएँ। इमेज distroless है और बिना root के चलती है, उसके अंदर कोई शेल नहीं है। `exec` करने को कुछ नहीं है और आगे बढ़ने का कोई ज़रिया नहीं।

एडिटर में फ़्लो बनाने के लिए <http://localhost:1880> खोलें। या डेटा डायरेक्टरी में `flows.json` डालकर रीस्टार्ट करें। एडिटर Astro है, जिसमें सादे TypeScript और नेटिव SVG के कैनवास पर Svelte आइलैंड हैं। यह बाइनरी के भीतर स्टैटिक फ़ाइलों के रूप में बनता है, इसलिए बिना इंटरनेट वाले बॉक्स पर भी चलता है। `npm run build` के बाद `web/dist/_astro` से पढ़ने पर उसका आकार है:

- JS: 62.5 kB gzip किया हुआ, 190.7 kB minify किया हुआ
- CSS: 6.8 kB gzip किया हुआ, 30.1 kB minify किया हुआ

## बाइनरी जो हर कमांड चलाती है

| कमांड | क्या करती है |
|---|---|
| `hotloop-flow` | रनटाइम, एडमिन API और एडिटर परोसती है। यही डिफ़ॉल्ट है। |
| `hotloop-flow -config <path>` | वही, YAML फ़ाइल से। `HOTLOOP_FLOW_CONFIG` भी पढ़ती है। |
| `hotloop-flow hash-password` | पासवर्ड का bcrypt हैश। `-password` या `HOTLOOP_FLOW_PASSWORD` लेती है। 8 अक्षर से कम कुछ भी अस्वीकार करती है। |
| `hotloop-flow import <flows.json>` | डिप्लॉय करने से पहले बताती है कि क्या होगा। |
| `hotloop-flow diff <old> <new>` | दो फ़्लो फ़ाइलों का नोड दर नोड diff। git का diff ड्राइवर और difftool भी। |
| `hotloop-flow plugin keygen`, `sign`, `verify` | प्रकाशक कुंजी बनाती है, [प्लगइन](/hi/flow/plugins/) पर हस्ताक्षर करती है, और सर्वर के लोड करते समय की हर जाँच चलाती है, और बताती है कि वह अस्वीकार क्यों करता। |
| `hotloop-flow test <tests.yaml>` | [फ़्लो टेस्ट](/hi/flow/tests/) प्रोसेस के भीतर चलाती है। CI/CD के लिए `-junit`। |
| `hotloop-flow deploy -file <flows.json>` | चल रहे इंस्टेंस के सामने diff दिखाती है, फिर नोट के साथ डिप्लॉय करती है। CI/CD के लिए। |
| `hotloop-flow export` | चल रही फ़्लो फ़ाइल, बाइट दर बाइट, या इतिहास से `-deployment N`। |
| `hotloop-flow token` | एक नया API टोकन और उसके लिए कॉन्फ़िगर करने का हैश। |
| `hotloop-flow bench` | वह बेंचमार्क ढाँचा जिसने [आंकड़े](/hi/flow/overview/#आंकड़े) बनाए। |
| `hotloop-flow version` | वर्शन। |

---
title: "Cascade को Podman या k3s पर चलाएँ"
description: "Cascade को Podman Quadlet या k3s पर Helm से चलाएं, SQLite या Postgres पर, उस हेल्थ चेक के साथ जिसे यूनिट और चार्ट के प्रोब इस्तेमाल करते हैं।"
---

अपने प्लांट के लिए सही इंस्टॉल चुनें: एक मशीन पर Podman Quadlet, या k3s पर Helm चार्ट। Podman होस्ट पर `deploy/quadlet` में systemd यूनिट हैं। एक फ़ाइल और एक वॉल्यूम यानी SQLite पर Cascade। `deploy/quadlet/postgres` में सर्वर, एक वर्कर और PostgreSQL एक अलग नेटवर्क पर हैं। दोनों बूट पर शुरू होते हैं, विफल होने पर फिर शुरू होते हैं और केवल-पढ़ने वाले मोड में, बिना root के, हर capability हटाकर चलते हैं। README इसे क़दम दर क़दम समझाता है।

किसी संस्करण को हाथ से खींचने के लिए:

```sh
podman pull ghcr.io/hotloop-io/hotloop-cascade:1.9.7
```

यूनिट `:stable` का अनुसरण करती हैं और Podman का ऑटो-अपडेट टाइमर उन्हें आगे बढ़ाता है।

k3s पर `charts/hotloop-cascade` Helm चार्ट है:

```sh
helm install cascade oci://ghcr.io/hotloop-io/charts/hotloop-cascade --version 1.9.7
```

चार्ट वे लेबल Service और एडिटर पॉड पर लगाता है जिन्हें EmberNET डैशबोर्ड पढ़ता है। इसलिए स्टोर से डिप्लॉय किया गया Cascade Running Apps में LAUNCH बटन के साथ दिखता है। जो दिखे उसे बदलने के लिए `gui.appName`, `gui.port` और `gui.displayName` सेट करें।

यह SQLite और एक वॉल्यूम वाला एक पॉड है। API, वेबहुक और वर्कर पॉड में बाँटने के लिए PostgreSQL के साथ `--set split=true` जोड़ें, जिन्हें आप अलग-अलग स्केल करते हैं। चार्ट जो डेटाबेस चलाए उसके लिए `--set postgresql.enabled=true` इस्तेमाल करें, या अपने डेटाबेस के लिए `externalDatabase.existingSecret`। सहेजे गए क्रेडेंशियल को सील करने वाली कुंजी पहले इंस्टॉल पर बनती है। कुंजी रिलीज़ से ज़्यादा टिकती है, क्योंकि खोई हुई कुंजी रखे गए डेटाबेस के सारे क्रेडेंशियल बेकार कर देगी। इसका बैकअप रखें।

`hotloop-cascade healthcheck` चल रहे सर्वर के अपने हेल्थ एंडपॉइंट से पूछता है और 0 या 1 के साथ बंद होता है। Quadlet यूनिट और चार्ट के प्रोब दोनों उसके पीछे के एंडपॉइंट इस्तेमाल करते हैं।

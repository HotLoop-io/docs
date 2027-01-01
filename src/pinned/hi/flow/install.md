---
title: "Podman या Helm से HotLoop Flow इंस्टॉल करें"
description: "HotLoop Flow को Podman या Quadlet से, Helm के साथ Kubernetes पर, या सोर्स से चलाएँ। यह लॉक होकर शुरू होता है, इसलिए पहले एडमिन पासवर्ड सेट करें।"
sidebar:
  label: "इंस्टॉल"
---

HotLoop Flow को एक बॉक्स पर या पूरे क्लस्टर पर चलाइए, एडमिन खाता और क्रेडेंशियल सीक्रेट पहले से सेट के साथ। HotLoop Flow {{flow}} मौजूदा संस्करण है। यह `ghcr.io/hotloop-io/hotloop-flow:{{flow}}` के रूप में आता है, amd64 और arm64 के लिए एक इमेज (amd64 इमेज 2.8.0 पर Podman के अनुसार 45.64 MB मापी गई), साथ में एक Helm चार्ट और सोर्स, जिसे आप खुद बना सकते हैं।

इमेज distroless है, नॉन-रूट यूज़र के रूप में चलती है और उसमें कोई शेल नहीं है, इसलिए जिसे वहाँ नहीं होना चाहिए उसके पास पकड़ने को कुछ नहीं। अपना रास्ता चुनिए: एक बॉक्स के लिए Podman, उसे सर्विस बनाने के लिए Quadlet, क्लस्टर के लिए Helm।

Flow लॉक होकर शुरू होता है। इसे एडमिन खाता चाहिए, क्योंकि एक फ़्लो कमांड चला सकता है। इसे एक क्रेडेंशियल सीक्रेट भी चाहिए, जो आपके फ़्लो के साथ सहेजे गए हर ब्रोकर और डेटाबेस पासवर्ड को एन्क्रिप्ट करता है। नीचे का हर रास्ता दोनों सेट करता है।

संदर्भ और टिकाऊ वायर डेटा वॉल्यूम पर एक SQLite फ़ाइल, `state.db`, में रहते हैं, इसलिए रीस्टार्ट के बाद भी बने रहते हैं। उस वॉल्यूम को बचाकर रखिए। चार्ट में `persistence.enabled` के false होने पर यह कंटेनर रीस्टार्ट से बच जाता है, पॉड बदले जाने से नहीं।

## Podman

पहले पासवर्ड का हैश बनाइए। इमेज में शेल नहीं है, इसलिए हैशिंग बाइनरी का ही एक सबकमांड है। यह आठ अक्षरों से कम को ठुकरा देता है।

```bash
podman run --rm ghcr.io/hotloop-io/hotloop-flow:{{flow}} hash-password -password 'something-long'
```

फिर क्रेडेंशियल सीक्रेट बनाएँ, और उसे कहीं ऐसी जगह सहेजें जहाँ वह साल भर बाद भी मिल जाए:

```bash
openssl rand -hex 32
```

फिर उसे चलाइए। दोनों मान सिंगल कोट्स में रखिए। bcrypt हैश डॉलर चिह्नों से भरा होता है, और नहीं तो आपका शेल उन्हें खा जाएगा।

```bash
podman run -d --name hotloop-flow -p 1880:1880 -v hotloop-flow-data:/data \
  -e HOTLOOP_FLOW_ADMIN_USER=admin \
  -e HOTLOOP_FLOW_ADMIN_PASSWORD_HASH='<the hash>' \
  -e HOTLOOP_FLOW_CREDENTIAL_SECRET='<the secret>' \
  ghcr.io/hotloop-io/hotloop-flow:{{flow}}
```

`http://localhost:1880/` खोलें और `admin` के रूप में साइन इन करें। प्रोसेस चालू होते ही `/health` संस्करण के साथ जवाब देता है, और `/ready` बताता है कि रनटाइम सचमुच शुरू हुआ या नहीं।

उस सीक्रेट को संभालकर रखिए। Flow वॉल्यूम पर जो कुछ एन्क्रिप्ट करता है, वह केवल उसी से पढ़ा जा सकता है। कंटेनर को किसी दूसरे सीक्रेट से दोबारा बनाइए और सहेजा गया हर ब्रोकर पासवर्ड चला जाता है। यह साफ़ शुरुआत जैसा दिखता है, जब तक MQTT का प्रमाणीकरण रुक न जाए।

## Quadlet

उस सर्विस के लिए जो बूट पर शुरू होती है और ख़ुद रीस्टार्ट होती है। इसके लिए Podman 4.4 या नया चाहिए। सीक्रेट ऐसी फ़ाइल में रखें जिसे केवल आप पढ़ सकें:

```bash
mkdir -p ~/.config/hotloop-flow ~/.config/containers/systemd
umask 077
cat > ~/.config/hotloop-flow/hotloop-flow.env <<'EOF'
HOTLOOP_FLOW_ADMIN_USER=admin
HOTLOOP_FLOW_ADMIN_PASSWORD_HASH=<the hash>
HOTLOOP_FLOW_CREDENTIAL_SECRET=<the secret>
EOF
```

फिर systemd को कंटेनर का वर्णन दें। इसे `~/.config/containers/systemd/hotloop-flow.container` के रूप में सहेजें:

```ini
[Unit]
Description=HotLoop Flow
After=network-online.target
Wants=network-online.target

[Container]
Image=ghcr.io/hotloop-io/hotloop-flow:{{flow}}
ContainerName=hotloop-flow
PublishPort=1880:1880
Volume=hotloop-flow-data:/data
EnvironmentFile=%h/.config/hotloop-flow/hotloop-flow.env

[Service]
Restart=always

[Install]
WantedBy=default.target
```

```bash
systemctl --user daemon-reload
systemctl --user start hotloop-flow
```

यूज़र सर्विस बूट पर शुरू होती है और आपके खाते के लिए lingering चालू होने पर आपके लॉगिन से आगे भी चलती है: `loginctl enable-linger`। lingering चालू होने पर यह लॉग आउट के बाद और रीबूट के बाद भी चलती रहती है।

## Helm

यह चार्ट किसी भी Kubernetes पर चलता है, k3s समेत।

```bash
helm repo add hotloop-flow https://hotloop.io/hotloop-flow/
helm install line3-flows hotloop-flow/hotloop-flow
```

चार्ट पहली इंस्टॉलेशन पर एडमिन पासवर्ड और क्रेडेंशियल सीक्रेट बनाता है। हर अपग्रेड पर वह दोनों को मौजूदा Secret से वापस पढ़ लेता है, इसलिए आपके सहेजे गए क्रेडेंशियल पढ़ने योग्य रहते हैं। इंस्टॉल नोट्स बताते हैं कि पासवर्ड कैसे पढ़ें। ऊपर के रिलीज़ के लिए:

```bash
kubectl get secret line3-flows-auth -o jsonpath='{.data.admin-password}' | base64 -d
kubectl port-forward svc/line3-flows 1880:8080
```

यूज़र `admin` है।

एक रिलीज़ एक इंस्टेंस है, और चार्ट `replicaCount: 1` पर टिका रहता है, जो इंस्टेंस के लिए सच का एक ही स्रोत रखता है। हर इंस्टेंस फ़्लो की स्थिति और ब्रोकरों व PLC से जीवित कनेक्शन रखता है। एक Service के पीछे दो पॉड दोनों सब्सक्राइब करते और दोनों लिखते, और InfluxDB हर रीडिंग दो बार सहेजता। ज़्यादा चलाने के लिए अपने फ़्लो वाला एक और रिलीज़ इंस्टॉल कीजिए। दो रिलीज़ एक काम साझा भी कर सकते हैं, एक लीज़ के साथ जो एक समय में सिर्फ़ एक को उपकरण पर लिखने देती है, जैसे [लीज़ वाले वॉर्म स्टैंडबाय](/hi/flow/failover/) में।

यह छोटा भी है। डिफ़ॉल्ट `resources.preset` `small` है, जो 10m CPU और 64Mi मेमोरी माँगता है। Flow की प्रोसेस ने निष्क्रिय अवस्था में 16.6 MiB रेज़िडेंट मापा, इसलिए यह 64Mi बचे वाले एज नोड पर शेड्यूल हो जाता है। node-red चार्ट का डिफ़ॉल्ट 512Mi अनुरोध वहाँ Pending में पड़ा रहता।

पॉड रीड-ओनली रूट फ़ाइल सिस्टम पर uid 65532 के रूप में चलता है, बिना विशेषाधिकार वृद्धि के, `RuntimeDefault` seccomp के साथ, और discovery समेत हर Linux capability हटाई हुई।

चार्ट में तीन नेटवर्क मोड हैं:

| मोड | क्या मिलता है | प्रति नोड इंस्टेंस |
|---|---|---|
| `cluster` | एक ClusterIP, और जो क्लस्टर रूट करता है। डिफ़ॉल्ट, और सही उत्तर जब तक आपको लेयर 2 न चाहिए। | असीमित |
| `host` | होस्ट के इंटरफ़ेस, ARP टेबल और ब्रॉडकास्ट डोमेन। | एक, क्योंकि पोर्ट नोड का है |
| `macvlan` | लक्ष्य VLAN पर अपना MAC और IP, PLC वाले सेगमेंट पर ही बैठा। Multus चाहिए। | असीमित |

मोड इसीलिए हैं कि `macvlan` है, क्योंकि जो पॉड सिर्फ़ वही देखता है जो क्लस्टर उसे रूट करता है, वह PLC नेटवर्क को स्कैन नहीं कर सकता। हर इंस्टेंस का अपना पता होता है, इसलिए इंस्टेंस पोर्ट टकराव के बिना एक सेगमेंट साझा करते हैं। [Flow README](https://github.com/HotLoop-io/hotloop-flow#deploying-on-kubernetes) में मोड और रिसोर्स प्रीसेट पूरे दिए गए हैं।

:::note[चार्ट कहाँ चलाया गया है]
चार्ट को चार नोड के k3s क्लस्टर पर, डिफ़ॉल्ट `cluster` नेटवर्क मोड में, इंस्टॉल करके परखा गया है। इस रन में लॉगिन, API से डिप्लॉय किया गया एक फ़्लो, पॉड रीस्टार्ट के बाद भी बना वह फ़्लो, अपग्रेड और Fleet के ज़रिए EmberNET ऐप स्टोर से डिप्लॉय शामिल थे। `host` और `macvlan` मोड रेंडर होते हैं, lint पास करते हैं, गलत कॉन्फ़िगर होने पर ठुकरा दिए जाते हैं, और असली हार्डवेयर पर चलाए जा चुके हैं (2026-11-17)।
:::

## हर टैब के लिए एक VLAN

एक टैब, एक सबफ़्लो या एक अकेला नोड अपने कनेक्शन को किसी नेटवर्क इंटरफ़ेस से बाँध सकता है। इसलिए एक ही Flow उस बॉक्स पर हर मशीन के लिए एक टैब रख सकता है जिसका एक पोर्ट हर मशीन के लिए एक VLAN ले जाता है, भले हर VLAN का सबनेट और डिवाइस पते एक जैसे हों। किसी टैब पर पर्यावरण वेरिएबल `FLOW_NETWORK_INTERFACE` सेट कीजिए और उस पर मौजूद हर क्लाइंट नोड उसे विरासत में पा लेता है। `modbus-server` नोड में यही फ़ील्ड है, इसलिए दो सर्वर एक ही पते और पोर्ट पर सुन सकते हैं, हर VLAN पर एक।

पॉड को VLAN इंटरफ़ेस दिखना चाहिए, इसलिए इसे होस्ट के नेटवर्क के साथ चलाइए: चार्ट में `network.mode: host`, या Quadlet यूनिट में `Network=host`। किसी सॉकेट को इंटरफ़ेस से बाँधने के लिए Linux 5.7 और उसके बाद कोई capability नहीं चाहिए। पुराने कर्नेल पर `CAP_NET_RAW` चाहिए, और चार्ट मान `bindToInterface.netRaw` (डिफ़ॉल्ट `false`) केवल वही एक capability जोड़ता है। प्रयोगशाला प्रमाण में `192.168.1.0/24` साझा करने वाले दो नेटवर्क नेमस्पेस इस्तेमाल हुए।

## EmberNET App Store से

Flow चलाने के लिए EmberNET का कोई कदम नहीं चाहिए। चार्ट में वे लेबल हैं जो EmberNET ऐप स्टोर खोजता है, इसलिए अगर आप पहले से EmberCORE चलाते हैं, तो Flow उसकी सूची में है और एक टाइल के रूप में दिखता है।

अपने क्लस्टर पर किसी टेनेंट के लिए, EmberCORE इसे Fleet के ज़रिए डिप्लॉय करता है, जिसके लिए EmberCORE 4.9.37 या बाद का चाहिए। चार्ट जो कुछ बनाता है उस पर EmberCORE के टेनेंट लेबल लगाता है।

डिप्लॉय की गई टाइल का नाम और आइकन सही आता है। पॉड और Service पर `embernet.ai/app-icon` एनोटेशन होता है, जो डिफ़ॉल्ट रूप से चार्ट के अपने आइकन की ओर इशारा करता है, इसलिए EmberCORE को रिलीज़ के नाम से आइकन का अंदाज़ा कभी नहीं लगाना पड़ता। अपना आइकन इस्तेमाल करने के लिए `embernet.appIcon` सेट कीजिए और उसे `Access-Control-Allow-Origin` के साथ परोसिए, वरना टाइल खाली आएगी। `embernet.ai/app-name` लेबल चार्ट का नाम है। इंस्टेंस `app.kubernetes.io/instance` और Service के नाम में है, और कोई selector नहीं बदला, इसलिए जगह पर ही अपग्रेड करना ठीक है।

[रिलीज़ नोट्स](https://hotloop.io/releases/flow/) में 0.1.0 तक हर संस्करण है।

## सोर्स से

आपको Go और Node चाहिए। एडिटर पहले बनता है और `go:embed` से बाइनरी में जड़ दिया जाता है, इसलिए Go बिल्ड से बनी हर बाइनरी के अंदर एडिटर होता है।

```bash
git clone https://github.com/HotLoop-io/hotloop-flow.git
cd hotloop-flow
(cd web && npm ci && npm run build)
go build -o hotloop-flow ./cmd/hotloop-flow
```

डिफ़ॉल्ट डेटा डायरेक्टरी `/data` है, जो कंटेनर के लिए ठीक है। अपने लैपटॉप पर इसे कहीं और इंगित कीजिए:

```bash
export HOTLOOP_FLOW_DATA_DIR=./data
export HOTLOOP_FLOW_ADMIN_USER=admin
export HOTLOOP_FLOW_ADMIN_PASSWORD_HASH="$(./hotloop-flow hash-password -password 'something-long')"
export HOTLOOP_FLOW_CREDENTIAL_SECRET='<the secret>'
./hotloop-flow
```

## Emberwire 0.1.0 से आ रहे हैं तो

2.x, 0.1.0 से साफ़ विच्छेद है। `EMBERWIRE_*` वेरिएबल अब `HOTLOOP_FLOW_*` हैं। डेटाबेस कॉन्फ़िग नोड के दो प्रकार `hotloop-flow-influxdb` और `hotloop-flow-postgres` हैं, WASM मॉड्यूल `hotloop_flow_*` एक्सपोर्ट करते हैं, मेट्रिक्स `hotloop_flow_*` हैं और डिप्लॉय हेडर `HotLoop-Flow-Deployment-Rev` है।

Flow 0.1.0 की क्रेडेंशियल फ़ाइल नहीं पढ़ सकता। शुरू होते समय वह फ़ाइल का नाम बताता है, कहता है कि उसे Emberwire ने लिखा था, और आपसे उसे अलग रखकर क्रेडेंशियल दोबारा डालने को कहता है। 0.1.0 इमेज अब भी `ghcr.io/embernet-ai/emberwire:0.1.0` पर है, और [रिलीज़ नोट्स](https://hotloop.io/releases/flow/) हर असंगत बदलाव गिनाते हैं।

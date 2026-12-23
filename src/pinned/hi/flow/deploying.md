---
title: "Flow को डिप्लॉय करना"
description: "Helm से Kubernetes पर, Podman और Quadlet वाली मशीन पर, या सादे podman run से Flow, साथ में बैकअप और वह एक सीक्रेट जिसे आप कभी न खोएँ।"
---

:::note[आने वाली बातें भी शामिल हैं]
यह पेज HotLoop Flow {{flow}}, यानी सबसे नए रिलीज़, से भी नई कुछ बातें बताता है। इनमें से कुछ आपके इंस्टॉल किए हुए संस्करण में न हों। [रिलीज़ नोट्स](/hi/releases/) बताते हैं कि क्या बदला।
:::

अंदर आने के तीन रास्ते, सब एक ही इमेज से, `ghcr.io/hotloop-io/hotloop-flow`, जो amd64 और arm64 के लिए बनी है:

| आपके पास है | इस्तेमाल करें |
|---|---|
| एक Kubernetes क्लस्टर, ARM बोर्ड पर k3s समेत | [Helm](#kubernetes) |
| systemd चलाती एक Linux मशीन | [Quadlet के साथ Podman](#quadlet-के-साथ-podman) |
| दस मिनट और जिज्ञासा | [`podman run`](#podman-run) |

कोई Docker Compose फ़ाइल नहीं है, और होगी भी नहीं। Quadlet कंटेनर systemd को सौंपता है, जो पहले से जानता है कि चीज़ों को कैसे रीस्टार्ट करना है, नेटवर्क के बाद क्रम में कैसे रखना है और उनके लॉग कैसे रखने हैं। उसके ऊपर दूसरा सुपरवाइज़र बस एक और चीज़ है जो आपको ज़रूरत पड़ने पर बंद हो सकती है।

## हर इंस्टॉलेशन को क्या चाहिए

आप जो भी रास्ता अपनाएँ, Flow तीन चीज़ों के बिना शुरू नहीं होता:

- **एक एडमिन खाता।** एक उपयोगकर्ता नाम और उसके पासवर्ड का **bcrypt हैश**, कभी पासवर्ड ख़ुद नहीं। `hotloop-flow hash-password -password '...'` एक बनाता है, और इमेज इसे आपके लिए चला सकती है। जो कुछ bcrypt हैश नहीं है वह स्टार्टअप त्रुटि है, इसलिए सादा पासवर्ड ग़लती से कॉन्फ़िग फ़ाइल में नहीं पहुँच सकता।
- **एक क्रेडेंशियल सीक्रेट।** यह आपके फ़्लो में रखे हर ब्रोकर पासवर्ड और डेटाबेस लॉगिन को एन्क्रिप्ट करता है। **इसे खोया तो वे क्रेडेंशियल चले गए**, और यह एकदम साफ़ स्टार्ट जैसा दिखता है जब तक MQTT प्रमाणित करना बंद न कर दे। इसे एक बार बनाएँ, ऐसी जगह रखें जो मशीन से ज़्यादा टिके, और कभी किसी चीज़ को इसे दोबारा बनाने न दें।
- **`/data` के रहने की कोई जगह।** फ़्लो, क्रेडेंशियल और बैकअप की तीन पीढ़ियाँ वहीं जाती हैं। बिना वॉल्यूम वाला कंटेनर तब तक चलता है जब तक वह रीस्टार्ट न हो।

कॉन्टेक्स्ट (फ़्लो, ग्लोबल और नोड) उसी वॉल्यूम पर SQLite फ़ाइल `state.db` में रखा जाता है, और आप जैसे भी डिप्लॉय करें, रीस्टार्ट के बाद बना रहता है। टिकाऊ वायर के पीछे की कतारें भी। बिना वॉल्यूम वाला कंटेनर बाकी सब के साथ फ़ाइल भी खो देता है, इसलिए वह कॉन्टेक्स्ट केवल तब तक रखता है जब तक कंटेनर बदल न जाए। क्या लिखा जाता है, कितनी बार, और फ़्लैश कार्ड को इसकी क्या कीमत चुकानी पड़ती है, यह [टिकाऊ स्टेट, मापा हुआ](/hi/flow/durable-state/) में है।

---

## Kubernetes

```bash
helm repo add hotloop-flow https://hotloop.io/hotloop-flow/
helm install line3-flows hotloop-flow/hotloop-flow
```

किसी भी क्लस्टर पर पूरा इंस्टॉलेशन बस यही है। चार्ट पहले इंस्टॉल पर एडमिन पासवर्ड और क्रेडेंशियल सीक्रेट बनाता है और दोनों को रिलीज़ के नाम वाले Secret में रखता है। पासवर्ड वापस पढ़ें:

```bash
kubectl get secret line3-flows-auth -o jsonpath='{.data.admin-password}' | base64 -d
```

**अपग्रेड पर यह नए बनाने के बजाय उसी Secret से दोनों वापस पढ़ता है।** अपग्रेड और PVC के सारे क्रेडेंशियल खो देने के बीच यही रेखा है। (बनाया गया पासवर्ड 2.0.2 से पहले बिल्कुल काम नहीं करता था: ऐप जो हैश जाँचता था वह उस पासवर्ड से अलग किसी रैंडम पासवर्ड से बना था जो चार्ट ने रखा। ठीक कर दिया गया, और इस बग के साथ इंस्टॉल की गई रिलीज़ अपग्रेड करने पर पासवर्ड या क्रेडेंशियल सीक्रेट बदले बिना अपनी जगह ठीक हो जाती है।)

इसके बजाय अपने ख़ुद के चुनने के लिए:

```bash
helm install line3-flows hotloop-flow/hotloop-flow \
  --set auth.passwordHash="$(podman run --rm ghcr.io/hotloop-io/hotloop-flow:{{flow}} hash-password -password 'something-long')" \
  --set hotloopFlow.credentialSecret="$(openssl rand -hex 32)"
```

`auth.password` सादा पासवर्ड लेता है और इंस्टॉल के समय उसे हैश कर देता है, अगर आप ऐसा चाहें। दोनों सेट हों तो `auth.passwordHash` जीतता है।

### एक इंस्टेंस, एक पॉड

मल्टी-इंस्टेंस का मतलब कई **रिलीज़** है, कई रेप्लिका नहीं, और चार्ट, जिससे इंस्टेंस के लिए सत्य का एक ही स्रोत बना रहता है `replicaCount: 1` पर अड़ा रहता है। Flow फ़्लो की स्थिति और ब्रोकर तथा PLC से खुले कनेक्शन रखता है, इसलिए एक Service के पीछे दो पॉड दोनों सब्सक्राइब करते और दोनों लिखते, और आपके हिस्टोरियन को चुपचाप सब कुछ दो बार मिलता। और चाहिए? अपने फ़्लो के साथ दूसरी रिलीज़ इंस्टॉल करें।

### संसाधन

प्रीसेट, कच्चे नंबर नहीं। `resources.preset` है `small` (डिफ़ॉल्ट), `medium`, `large` या `custom`:

| प्रीसेट | रिक्वेस्ट | लिमिट |
|---|---|---|
| `small` | 10m CPU, 64Mi | 500m CPU, 256Mi |
| `medium` | 50m CPU, 128Mi | 1 CPU, 512Mi |
| `large` | 200m CPU, 512Mi | 2 CPU, 2Gi |

निष्क्रिय स्थिति में प्रोसेस लगभग 16.6 MiB रेज़िडेंट रखता है (तरीक़ा और कमांड [docs/bench/](/hi/flow/benchmarks/#मेमोरी) में), इसलिए `small` 64Mi खाली वाले एज नोड पर शेड्यूल हो जाता है।

Flow शुरू होते समय कंटेनर की मेमोरी सीमा पढ़ता है और Go रनटाइम से कहता है कि अपना हीप उसके 85% से नीचे रखे, ताकि हीप के सीमा के पास आते ही कलेक्टर ज़्यादा मेहनत करे, उसे दोगुना होने देकर मारे जाने के बजाय। लॉग बूट पर यह बताता है (`memory limit for the collector`)। आप ख़ुद `GOMEMLIMIT` सेट करें तो वही जीतता है। सीमा में उस चीज़ के लिए जगह रहनी चाहिए जो जीवित है: लगभग 13,000 नोड वाली फ़्लो फ़ाइल लगभग 800 MiB रखती है, इसलिए उतने बड़े प्लांट को `custom` के साथ 3Gi या उससे ज़्यादा पर रखें।

### नेटवर्क मोड

इसी वजह से Flow को प्लांट फ़्लोर पर जगह मिलती है। जो फ़्लो इंजन केवल वही देख सके जो क्लस्टर उसे रूट करे, वह OT सेगमेंट की सूची नहीं बना सकता।

| `network.mode` | इसे क्या मिलता है | प्रति नोड इंस्टेंस |
|---|---|---|
| `cluster` | ClusterIP। जो भी क्लस्टर रूट करे। डिफ़ॉल्ट, और सही जवाब जब तक आपको L2 न चाहिए। | असीमित |
| `host` | नोड के इंटरफ़ेस, ARP टेबल और ब्रॉडकास्ट डोमेन। | एक, पोर्ट नोड का है |
| `macvlan` | लक्ष्य VLAN पर इसका **अपना MAC और IP**, ठीक PLC वाले सेगमेंट पर। Multus चाहिए। | असीमित |

`macvlan` दिलचस्प वाला है: एक नोड पर **और** OT सेगमेंट पर कई चलाना सुरक्षित है, पोर्ट टकराव के बिना क्योंकि हर इंस्टेंस का अपना पता है। `network.macvlan.master` को उस VLAN पर नोड के इंटरफ़ेस पर सेट करें और `network.macvlan.ipam` भरें।

### पॉड को क्या करने की अनुमति है

uid 65532 के रूप में distroless nonroot, केवल-पढ़ने वाला रूट फ़ाइल सिस्टम, कोई विशेषाधिकार वृद्धि नहीं, `RuntimeDefault` seccomp, हर capability हटाई गई। डिस्कवरी समेत: `scan` केवल TCP कनेक्शन बनाता है, जिन्हें कोई capability नहीं चाहिए, और PLC पर आधे-खुले कनेक्शन छोड़ने के बजाय हैंडशेक पूरा करता है।

एक मान एक capability जोड़ता है, और केवल तब जब आप उसे सेट करें: `bindToInterface.netRaw`। कोई नोड अपने कनेक्शन एक नेटवर्क इंटरफ़ेस से बाँध सकता है (`SO_BINDTODEVICE`), ऐसे बॉक्स के लिए जिसका पोर्ट हर मशीन के लिए एक VLAN ले जाता है और सब पर एक ही सबनेट है। Linux 5.7 और उसके बाद इसके लिए कोई capability नहीं चाहिए और मान `false` ही रहता है। पुराने कर्नेल पर `CAP_NET_RAW` चाहिए: इसे `true` करें और पॉड बस वही एक capability जोड़ता है, बाकी सब हटी रहती हैं। पॉड को होस्ट के इंटरफ़ेस भी दिखने चाहिए, जो `network.mode: host` है। टैब अपना इंटरफ़ेस कैसे चुनता है, यह node-red-types.md में है।

### हर मशीन के लिए VLAN वाले प्लांट

एक बॉक्स, एक पोर्ट, हर ड्रायर के लिए एक VLAN, हर VLAN पर वही `192.168.1.0/24` और वही डिवाइस पते। `network.mode: host` के साथ एक Flow चलाएँ, हर ड्रायर के टैब को एनवायरनमेंट वेरिएबल `FLOW_NETWORK_INTERFACE` दें (`enp2s0.14`, `enp2s0.15` और इसी तरह), और उस टैब का हर क्लाइंट केवल अपने VLAN तक पहुँचता है। Podman और Quadlet के साथ, `Network=host`, और `AddCapability=NET_RAW` केवल 5.7 से पुराने कर्नेल पर। ब्योरा, नोड अपना इंटरफ़ेस किस क्रम में चुनता है, और क्या सिद्ध हुआ, यह node-red-types.md में है।

### EmberCORE डैशबोर्ड से साइन-इन

जब डैशबोर्ड App Store से Flow डिप्लॉय करता है तो वह चार्ट को अपनी सार्वजनिक कुंजी देता है (`embernetSignin.publicKey`), और तब से डैशबोर्ड ही प्रवेश-द्वार है। वह जिन भी अनुरोधों को प्रॉक्सी करता है, एडिटर के websocket समेत, उन सब पर `X-Embernet-Assertion` में अपना हस्ताक्षर किया टोकन रखता है, और Flow उसे उसी कुंजी से जाँचता है: हस्ताक्षर (ES256), जारीकर्ता (`embernet-dashboard`), कि यह इस टेनेंट में इस ऐप के लिए बना था (audience `<tenant>/<release>` है, इसलिए किसी और ऐप का टोकन यहाँ कुछ नहीं खोलता), और उसकी समाप्ति (लगभग एक मिनट, इसलिए रद्द करने को कुछ नहीं और डैशबोर्ड में बदला गया रोल अगले अनुरोध पर लागू हो जाता है)।

अनुमति डैशबोर्ड में टेनेंट के रोल मैप से आती है: `*` पूरी पहुँच है, `read` केवल-पढ़ने वाली है (फ़्लो, पैलेट, सेटिंग और स्थिति, और ऐसा कुछ नहीं जो इन्हें बदले, न डिप्लॉयमेंट लॉग और न inject)। जो रोल इनमें से कोई नहीं है, या कोई रोल नहीं, उसे कोई पहुँच नहीं मिलती। इस तरह साइन-इन किया व्यक्ति डिप्लॉयमेंट लॉग और ऑडिट ट्रेल में `dashboard:<email>` के रूप में दिखता है।

जब तक कुंजी सेट न हो, बंद। कुंजी न हो तो Flow हेडर को अनदेखा करता है और वैसे ही चलता है जैसे हमेशा चलता था। कुंजी हो तो ख़राब टोकन सीधे अस्वीकार हो जाता है और अनुरोध की कोई और चीज़ उसे नहीं बचाती। एडमिन लॉगिन और बेयरर टोकन उसके साथ चलते रहते हैं, जो स्टाफ़ और ऑटोमेशन के लिए आपातकालीन रास्ता है, और एडिटर अपने साइन-इन फ़ॉर्म की जगह "Open this from the EmberCORE dashboard" दिखाता है (`embernetSignin.hideLoginForm`)।

जो पॉड आप ख़ुद चलाते हैं उस पर PEM माउंट करें और `HOTLOOP_FLOW_ASSERTION_PUBLIC_KEY_FILE` तथा `HOTLOOP_FLOW_ASSERTION_AUDIENCE` सेट करें; जो कुंजी Flow पढ़ नहीं सकता या audience न हो तो वह शुरू होने से इनकार करता है।

### वे मान जिन्हें आप सचमुच छुएँगे

| मान | डिफ़ॉल्ट | किसलिए है |
|---|---|---|
| `image.tag` | चार्ट का ऐप संस्करण | इसे पिन करें। स्पष्ट टैग ही अपडेट का तंत्र है। |
| `persistence.size`, `persistence.storageClass` | `2Gi`, क्लस्टर डिफ़ॉल्ट | जहाँ `/data` रहता है। |
| `store.context.persist`, `store.context.flushInterval` | चालू, `30s` | रीस्टार्ट के पार कॉन्टेक्स्ट, और बदला हुआ मान लिखे जाने से पहले कितनी देर रुकता है। kill -9 इतना खोता है। |
| `store.durable.maxBytes`, `store.durable.ackFlush` | 256 MiB, `100ms` | टिकाऊ वायर का डिस्क कोटा, और डिलीवर हुआ संदेश पूरा चिह्नित होने के लिए कितनी देर इंतज़ार करता है। |
| `store.synchronous` | `normal` | `full` हर कमिट पर fsync करता है। बिजली कटने के ख़िलाफ़ ज़्यादा मज़बूत, कार्ड पर ज़्यादा भारी। |
| `trace.enabled`, `trace.perSecond` | चालू, `1000` | संदेश ट्रेसिंग, वह चीज़ जो डीबग संदेश पर क्लिक करके देखने के पीछे है कि वह कहाँ गया। `perSecond` प्रति सेकंड नए ट्रेस सीमित करता है ताकि तेज़ लाइन को उसकी कीमत न देनी पड़े; `0` हर संदेश को ट्रेस करता है। |
| `trace.traces`, `trace.maxHops`, `trace.maxMessageBytes`, `trace.maxBytes` | `256`, `512`, `16384`, `16777216` | कितना ट्रेस मेमोरी में रखा जाता है, और कभी उससे ज़्यादा नहीं। रीस्टार्ट सूची नए सिरे से शुरू करता है। |
| `trace.otlp.endpoint` | ख़ाली | OpenTelemetry कलेक्टर का OTLP/HTTP पता, जैसे `http://collector:4318`। ख़ाली का मतलब कोई एक्सपोर्ट नहीं। `trace.otlp.serviceName` और `trace.otlp.interval` इसके साथ चलते हैं। |
| `trace.otlp.headersSecret.name`, `.key` | ख़ाली, `headers` | कलेक्टर के हेडर `Name=value` जोड़ों के रूप में, अल्पविराम से अलग, रखने वाला एक Secret, होस्टेड कलेक्टर की API कुंजी के लिए। यह पॉड तक एनवायरनमेंट वेरिएबल के रूप में पहुँचता है और ConfigMap को कभी नहीं छूता। |
| `history.retain` | `100` | `/data/deployments` के नीचे कितने डिप्लॉयमेंट रिकॉर्ड रखे जाते हैं। `0` सब रखता है, जो डिस्क के बारे में फ़ैसला है, क्योंकि हर रिकॉर्ड फ़्लो फ़ाइल की प्रति है। |
| `history.git.url` | ख़ाली | हर डिप्लॉय को git रिपॉज़िटरी में, डिप्लॉय करने वाले के कमिट के रूप में, मिरर करता है। ख़ाली का मतलब बंद। `history.git.branch`, `.path`, `.emailDomain` और `.username` इसके साथ चलते हैं, और ख़ाली छोड़ने पर बाइनरी के अपने डिफ़ॉल्ट लेते हैं। |
| `history.git.passwordSecret.name`, `.key` | ख़ाली, `password` | उस रिपॉज़िटरी का एक्सेस टोकन रखने वाला Secret। यह पॉड तक `HOTLOOP_FLOW_GIT_PASSWORD` के रूप में पहुँचता है और ConfigMap को कभी नहीं छूता। |
| `stations.dashboardUrl`, `stations.tenant`, `stations.dashboardTokenSecret.name`, `.key`, `stations.deployTokenSecret.name`, `.key` | ख़ाली, ख़ाली, ख़ाली, `token`, ख़ाली, `token` | एक फ़्लो फ़ाइल को हर उस Flow इंस्टॉलेशन पर पुश करता है जो टेनेंट EmberNet में चलाता है, हर एक के बाद जाँच के साथ ([टेनेंट के स्टेशनों पर पुश करना](/hi/flow/stations/))। डैशबोर्ड, टेनेंट और दो Secret नामों, चारों मान सेट हों या कोई नहीं; कुछ के साथ रेंडर अस्वीकार हो जाता है। हर Secret में एक टोकन होता है और वह फ़ाइल के रूप में माउंट होता है, ConfigMap में कभी नहीं रखा जाता। डिप्लॉय टोकन वह है जो स्टेशन स्वीकार करते हैं और उसे `flows.read`, `flows.write` और `status.read` चाहिए। |
| `failover.urlSecret.name`, `.key`, `failover.name`, `failover.ttl`, `failover.renewEvery`, `failover.writeMargin` | ख़ाली, `url`, `flow`, `15s`, ttl का एक तिहाई, `5s` | फ़ेलओवर जोड़ी: दो इंस्टॉलेशन PostgreSQL में एक लीज़ साझा करते हैं, एक उपकरण पर लिखता है और दूसरा कार्यभार लेने तक अपने राइट रोके रखता है ([लीज़ वाला वार्म स्टैंडबाय](/hi/flow/failover/))। जब तक Secret का नाम न दिया जाए, बंद। Secret की कुंजी में PostgreSQL URL होता है और वह फ़ाइल के रूप में माउंट होता है, ConfigMap में कभी नहीं रखा जाता। |
| `audit.maxBytes`, `audit.keep` | 16 MiB, `4` | `/data/audit.log` कब घूमता है, और घुमाई गई कितनी फ़ाइलें उसके पास रहती हैं। |
| `tests.gate`, `tests.timeout` | चालू, `2m` | `true` ऐसे डिप्लॉय को ठुकरा देता है जिसके फ़्लो `/data/flows.test.yaml` में फ़ेल हों। सूट न हो तो असफल होने को कुछ नहीं और डिप्लॉय आगे बढ़ता है। `false` बिना जाँच के डिप्लॉय करता है। |
| `discovery.enabled`, `discovery.allowedCIDRs` | चालू, निजी रेंज | स्कैन नोड, सूची से बंधे हुए। उसे बदलने के लिए अपने नेटवर्क बताएँ। खाली सूची के साथ चालू करने पर यह शुरू होने से मना कर देता है। |
| `exec.enabled`, `exec.allowedCommands` | चालू, फ़ील्ड टूल की छोटी सूची | exec नोड। सूची बदलने के लिए अपने कमांड बताएँ। वही नियम। |
| `files.allowedPaths` | ख़ाली | `/data` के आगे अतिरिक्त ट्री जहाँ तक फ़ाइल नोड पहुँच सकते हैं। |
| `secrets.mounts` | ख़ाली | केवल-पढ़ने के लिए माउंट होने वाले Secret, हर एक `{secretName, mountPath}`, tls-config की फ़ाइलों और `ew_credentialFiles` के लिए। हर पथ सीक्रेट के दायरे में जुड़ता है, फ़ाइल नोड के दायरे में कभी नहीं। |
| `plugins.enabled` | चालू | [प्लगइन](/hi/flow/plugins/)। चालू हो और `plugins.trustedKeys` खाली हो तो हर प्लगइन ठुकरा दिया जाता है। |
| `plugins.trustedKeys`, `plugins.grants` | ख़ाली | वे पब्लिशर कुंजियाँ जिन पर भरोसा करना है, और हर प्लगइन नाम से क्या इस्तेमाल कर सकता है (`clock`, `random`, `context.flow`, `context.global`)। जो फ़्लो ऐसा प्लगइन इस्तेमाल करता है जो ज़्यादा माँगता है, वह डिप्लॉय फ़ेल कर देता है। |
| `plugins.maxMemoryMiB`, `plugins.maxTimeout` | `64`, `5s` | किसी एक प्लगइन नोड को दी जा सकने वाली सबसे ज़्यादा मेमोरी और सबसे लंबा समय। |
| `plugins.volume`, `plugins.mountPath`, `plugins.dir` | ख़ाली, `/etc/hotloop-flow/plugins`, ख़ाली | प्लगइन फ़ाइलें कैसे पहुँचती हैं। वॉल्यूम नहीं: उन्हें डेटा वॉल्यूम पर `plugins/` में कॉपी करें। वॉल्यूम कोई भी Kubernetes वॉल्यूम स्रोत है (मौजूदा क्लेम, ConfigMap, Secret), `mountPath` पर केवल-पढ़ने के लिए माउंट, और `dir` उसके पीछे चलता है। |
| `metrics.serviceMonitor.enabled` | बंद | Prometheus Operator से स्क्रेपिंग। |
| `ingress.enabled` | बंद | अगर आप इसे क्लस्टर के बाहर से पहुँचने लायक चाहते हैं। |

डिफ़ॉल्ट रेंडर को भी बाइनरी के अपने डिफ़ॉल्ट के बराबर होना चाहिए, ताकि `values.yaml` की कोई सेटिंग प्रोसेस में हमेशा वही करे जो वह कहती है।

Service 8080 पर सुनती है और बाइनरी के 1880 पर आगे भेजती है। बाकी सब कुछ `charts/hotloop-flow/values.yaml` में मान के पास दर्ज है।

---

## Quadlet के साथ Podman

ऐसी अकेली मशीन के लिए जो Kubernetes नहीं चलाती: औद्योगिक PC, गेटवे, हिस्टोरियन के बगल में एक VM। Quadlet एक छोटी यूनिट फ़ाइल को systemd सेवा में बदल देता है जो कंटेनर चलाती है, इसलिए Flow बूट पर शुरू होता है, मरने पर रीस्टार्ट होता है और मशीन की बाकी चीज़ों की तरह जर्नल में लॉग करता है।

आपको ऐसा Podman चाहिए जिसमें Quadlet आता हो (`/usr/libexec/podman/quadlet` मौजूद हो)। नीचे के चरण ठीक वैसे ही चलाए गए जैसे लिखे हैं, root के रूप में, Podman 4.9.3 पर 2.0.5 इमेज के साथ: यह शुरू हुआ, लॉगिन लिया, डिप्लॉय लिया और `systemctl restart` के बाद फ़्लो और एन्क्रिप्टेड क्रेडेंशियल सलामत लेकर लौटा।

**1. दोनों सीक्रेट को यूनिट फ़ाइल से बाहर रखें।** Podman सीक्रेट उसके बाहर रहते हैं, इसलिए यूनिट को कॉपी, कमिट और समीक्षा बिना किसी ज़रूरी चीज़ के साथ ले जाए बिना की जा सकती है।

```bash
printf '%s' "$(podman run --rm ghcr.io/hotloop-io/hotloop-flow:{{flow}} \
  hash-password -password 'something-long')" | podman secret create hotloop-flow-admin-hash -
printf '%s' "$(openssl rand -hex 32)" | podman secret create hotloop-flow-credential-secret -
```

`printf '%s' "$(...)"` अंत की नई पंक्ति हटा देता है। इसके बिना नई पंक्ति सीक्रेट का हिस्सा बन जाती है, और अंत में नई पंक्ति वाला हैश किसी चीज़ से मेल नहीं खाता।

**2. यूनिट।** `/etc/containers/systemd/hotloop-flow.container`:

```ini
[Unit]
Description=HotLoop Flow
Wants=network-online.target
After=network-online.target

[Container]
ContainerName=hotloop-flow
Image=ghcr.io/hotloop-io/hotloop-flow:{{flow}}
PublishPort=1880:1880
Volume=hotloop-flow-data:/data
Environment=HOTLOOP_FLOW_ADMIN_USER=admin
Environment=HOTLOOP_FLOW_LOG_FORMAT=json
Secret=hotloop-flow-admin-hash,type=env,target=HOTLOOP_FLOW_ADMIN_PASSWORD_HASH
Secret=hotloop-flow-credential-secret,type=env,target=HOTLOOP_FLOW_CREDENTIAL_SECRET
ReadOnly=true
NoNewPrivileges=true
DropCapability=ALL

[Service]
Restart=always
TimeoutStopSec=30

[Install]
WantedBy=multi-user.target
```

**3. इसे शुरू करें।**

```bash
systemctl daemon-reload
systemctl start hotloop-flow.service
journalctl -u hotloop-flow -f
```

Quadlet `daemon-reload` पर सेवा बनाता है, और `[Install]` सेक्शन वही है जो इसे बूट पर शुरू करता है। `systemctl enable` का कोई चरण नहीं है: Podman के अपने दस्तावेज़ कहते हैं कि बनाई गई यूनिट को enable नहीं किया जा सकता, और जनरेटर `[Install]` ख़ुद लागू करता है।

Rootless उसी तरह काम करता है, फ़ाइल `~/.config/containers/systemd/` में, `systemctl` की जगह `systemctl --user` और `WantedBy=default.target` के साथ। `loginctl enable-linger <user>` भी चलाएँ, नहीं तो उपयोगकर्ता के लॉग आउट होने पर systemd उसकी सेवाएँ रोक देता है, और Flow भी उनके साथ। यह [Podman](https://docs.podman.io/en/latest/markdown/podman-systemd.unit.5.html) और systemd का दस्तावेज़ी व्यवहार है। ऊपर की rootful यूनिट वही है जो हमने चलाई।

इस यूनिट से **टेनेंट के दूसरे स्टेशनों पर पुश करना** चार सेटिंग और फ़ाइलों के रूप में माउंट दो Podman सीक्रेट हैं ([टेनेंट के स्टेशनों पर पुश करना](/hi/flow/stations/) देखें)। सीक्रेट `podman secret create` से बनाएँ, फिर `[Container]` में जोड़ें:

```ini
Environment=HOTLOOP_FLOW_STATIONS_DASHBOARD_URL=https://dashboard.example
Environment=HOTLOOP_FLOW_STATIONS_TENANT=acme
Environment=HOTLOOP_FLOW_STATIONS_DASHBOARD_TOKEN_FILE=/run/secrets/stations-dashboard-token
Environment=HOTLOOP_FLOW_STATIONS_DEPLOY_TOKEN_FILE=/run/secrets/stations-deploy-token
Secret=hotloop-flow-dashboard-token,type=mount,target=stations-dashboard-token
Secret=hotloop-flow-station-token,type=mount,target=stations-deploy-token
```

चारों सेटिंग या कोई नहीं: कुछ के साथ Flow शुरू होने से इनकार करता है। डिप्लॉय टोकन `hotloop-flow token` से बनता है और हर स्टेशन को `flows.read`, `flows.write` और `status.read` वाले API टोकन के रूप में दिया जाता है।

**फ़ेलओवर जोड़ी** इस जैसी दो यूनिट है, हर एक अपने वॉल्यूम के साथ, और हर `[Container]` सेक्शन में वही तीन पंक्तियाँ ([लीज़ वाला वार्म स्टैंडबाय](/hi/flow/failover/) देखें); दूसरी यूनिट का होस्ट नाम उसका अपना है, इसलिए दोनों कभी धारक का नाम साझा नहीं करतीं:

```ini
Environment=HOTLOOP_FLOW_FAILOVER_URL_FILE=/run/secrets/flow-lease-url
Environment=HOTLOOP_FLOW_FAILOVER_NAME=line3
Secret=hotloop-flow-lease-url,type=mount,target=flow-lease-url
```

**अपग्रेड** `Image=` में टैग बदलना है, फिर `daemon-reload` और `restart`। फ़्लो, क्रेडेंशियल और सीक्रेट वहीं रहते हैं जहाँ थे। टैग पिन करें। प्लांट फ़्लोर पर `:latest` का मतलब है कि क्या बदला यह आपको तब पता चलता है जब वह टूटता है।

**चीज़ें चालू करना** और `Environment=` पंक्तियाँ हैं: `HOTLOOP_FLOW_EXEC_ENABLED` और `HOTLOOP_FLOW_EXEC_ALLOWED_COMMANDS`, `HOTLOOP_FLOW_DISCOVERY_ENABLED` और `HOTLOOP_FLOW_DISCOVERY_CIDRS`, और [README](/hi/flow/configuration/#एनवायरनमेंट-ओवरराइड) की तालिका का बाकी हिस्सा। केवल-फ़ाइल सेटिंग के लिए (सेशन TTL, बैकअप पीढ़ियाँ, टाइमआउट), एक YAML फ़ाइल माउंट करें और `HOTLOOP_FLOW_CONFIG` को उसकी ओर इंगित करें।

OT सेगमेंट पर डिस्कवरी के लिए `Network=host` कंटेनर को मशीन के अपने इंटरफ़ेस देता है। Kubernetes के `host` मोड वाला ही समझौता: प्रति पोर्ट एक इंस्टेंस।

---

## `podman run`

आज़माने के लिए, किसी लाइन पर चलाने के लिए नहीं:

```bash
podman run --rm -p 1880:1880 -v hotloop-flow-data:/data \
  -e HOTLOOP_FLOW_ADMIN_USER=admin \
  -e HOTLOOP_FLOW_ADMIN_PASSWORD_HASH="$(podman run --rm ghcr.io/hotloop-io/hotloop-flow:{{flow}} hash-password -password 'something-long')" \
  -e HOTLOOP_FLOW_CREDENTIAL_SECRET="$(openssl rand -hex 32)" \
  ghcr.io/hotloop-io/hotloop-flow:{{flow}}
```

फिर <http://localhost:1880> खोलें। वह क्रेडेंशियल सीक्रेट हर बार नया होता है जब आप कमांड चलाते हैं, इसलिए एक रन में सहेजा गया क्रेडेंशियल अगले रन में पढ़ा नहीं जा सकता। एक नज़र डालने के लिए ठीक है। ठीक इसी वजह से Quadlet इंस्टॉलेशन इसे Podman सीक्रेट में रखता है।

इमेज distroless nonroot है और उसमें कोई शेल नहीं, इसलिए `exec` करके अंदर जाने को कुछ नहीं है, और जिसे कोड निष्पादन मिल जाए उसके आगे बढ़ने को भी कुछ नहीं।

---

## बैकअप

जो कुछ रखने लायक है वह `/data` में है: `flows.json`, `credentials.json`, `flows.json.bak.1` से `.bak.3` तक, `deployments/` में डिप्लॉयमेंट लॉग (हर डिप्लॉय की एक फ़ाइल), `audit.log` में ऑडिट ट्रेल, `mfa.json` में टू-फ़ैक्टर नामांकन और `sessions.json` में साइन-इन सेशन। लॉग के रिकॉर्ड और नामांकन क्रेडेंशियल जैसे ही सीक्रेट से एन्क्रिप्ट हैं, और सेशन हैश हैं। `git-mirror/` केवल एक क्लोन है, खो जाए तो रिपॉज़िटरी से फिर बनता है। डायरेक्टरी और क्रेडेंशियल सीक्रेट का बैकअप **अलग-अलग** लें। क्रेडेंशियल फ़ाइल सीक्रेट के बिना बेकार है, यही तो मक़सद है, और जो बैकअप दोनों एक जगह रखे वह बैकअप दोनों उसे सौंप देता है जो उसे चुरा ले।

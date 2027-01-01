---
title: "k3s या PC पर HotLoop Edge {{hotloop}} इंस्टॉल"
description: "k3s पर Helm से या इंडस्ट्रियल PC पर Podman Quadlet से HotLoop Edge इंस्टॉल करें। OPC UA सर्वर और Sparkplug पब्लिशिंग पहली शुरुआत से चालू रहते हैं।"
sidebar:
  label: "इंस्टॉल"
---

आप उसी घंटे Edge से अपनी मशीन पढ़वा सकते हैं, और इंस्टॉल के दो रास्ते उसे तब भी चालू रखते हैं जब उसे शुरू करने वाला शेल बंद हो चुका हो। HotLoop Edge पहली बार 4.18.10 में आया। इमेज `ghcr.io/hotloop-io/hotloop-edge:{{hotloop}}` है, जो amd64, arm64 और arm/v7 के लिए बनी है, और चार्ट बाकी लाइनअप वाले उसी Helm रिपॉज़िटरी में `hotloop-edge` है। दोनों बिना लॉगिन के खिंचते हैं। सादा `podman run` आज़माने का तेज़ तरीका है, और नीचे के दो रास्ते वे इंस्टॉल हैं जो चलते रहते हैं।

क्लस्टर के लिए Helm है, और बिना क्लस्टर के इंडस्ट्रियल PC या कम लागत वाले बॉक्स के लिए Podman Quadlet। डेटाबेस आप एक बार चुनते हैं: TimescaleDB (डिफ़ॉल्ट), सादा PostgreSQL, या बिना किसी डेटाबेस कंटेनर वाली SQLite फ़ाइल।

## Helm से क्लस्टर पर इंस्टॉल करें

```bash
helm repo add hotloop https://hotloop.io/hotloop
helm repo update
helm install hotloop hotloop/hotloop-edge --version {{hotloop}} \
  --namespace hotloop --create-namespace
```

प्रोडक्ट कोई भी हो, रिलीज़ का नाम `hotloop` रखें। डेटाबेस का वॉल्यूम, Secrets और Service रिलीज़ के नाम पर बनते हैं, इसलिए नाम वही रखने से साइट बाद में बड़े प्रोडक्ट पर जा पाती है।

इससे Edge के साथ उसके बगल में PostgreSQL 17 पर TimescaleDB 2.30.1, 20 Gi वॉल्यूम पर तैनात होता है, और 90 दिन का इतिहास रखा जाता है। चार्ट डेटाबेस पासवर्ड, MCP टोकन और एडमिन पासवर्ड रिलीज़ Secret में बनाता है और हर अपग्रेड पर उन्हीं का दोबारा उपयोग करता है। यह `<release>-secret-key` भी बनाता है, वह कुंजी जो HotLoop द्वारा रखे गए हर डिवाइस पासवर्ड को एन्क्रिप्ट करती है। यह कुंजी आपके डेटा का हिस्सा है, और [Gateway इंस्टॉल पृष्ठ](/hi/gateway/install/#ज़रूरत-पड़ने-से-पहले-कुंजी-का-बैकअप-लें) बताता है कि क्यों और इसका बैकअप कैसे लें। यह वही कुंजी है।

सादा PostgreSQL या SQLite फ़ाइल चाहिए तो इंस्टॉल करते समय `database.type` को `postgresql` या `sqlite` पर सेट करें। SQLite फ़ाइल एक लोकल डिस्क पर एक राइटर है, इसलिए एक ही रेप्लिका और कभी NFS नहीं। बाद में डेटाबेस बदलना बैकअप और रीस्टोर है, क्योंकि नया डेटाबेस खाली शुरू होता है। रीस्टोर [बैकअप](/hi/iot/backup/) में है।

### साइन इन करें और पहली स्क्रीन खोलें

उपयोगकर्ता `admin` है। इंस्टॉल नोट्स वह कमांड छापते हैं जो पासवर्ड वापस पढ़ती है:

```bash
kubectl -n hotloop get secret hotloop \
  -o jsonpath='{.data.admin-password}' | base64 -d
kubectl -n hotloop port-forward svc/hotloop 8080:8080
```

`http://localhost:8080` खोलें। हर टैग तब तक रीड-ओनली शुरू होता है जब तक कोई उसे आर्म न करे, और `safety.allowWrites` तब तक `false` रहता है जब तक आप तय न करें कि यह बॉक्स मशीनरी चला सकता है। [राइट गेट](/hi/gateway/write-gate/) में हर जाँच क्रम से दी गई है।

### OPC UA सर्वर और Sparkplug पब्लिशिंग को अपने प्लांट की ओर लगाएँ

दोनों पहले इंस्टॉल से चालू हैं। हर एक तब तक निष्क्रिय रहता है जब तक उसे ज़रूरी चीज़ें न मिलें, इसलिए कोई भी इंस्टॉल या स्टार्ट नहीं रोकता। किसी एक को `false` कर दें तो वह कोई लिसनर, Service, वॉल्यूम या Ingress नहीं बनाता।

**OPC UA सर्वर** चालू है (`opcuaServer.enabled`), पोर्ट 4840 पर, प्रमाणीकरण चालू के साथ और एक जनरेट किए गए `opcua-reader` लॉगिन के साथ, जिसे एडमिन सेटिंग में देखता है। `opcuaServer.endpointHost` को उस नाम पर सेट करें जिससे कोई क्लाइंट मशीन तक पहुंचता है, ताकि प्रमाणपत्र मेल खाए। [OPC UA सर्वर](/hi/edge/opc-ua-server/) में सुरक्षा मॉडल है, और कोई क्लाइंट Safe writes से सशस्त्र टैग लिखता है।

**बॉक्स की सेहत और होस्ट माउंट।** चार्ट का OPC UA सर्वर EmberNET डैशबोर्ड के लिए इस बॉक्स की अपनी सेहत भी देता है (CPU, मेमोरी, डिस्क, और जब कोई एजेंट फ़ाइल लिखे तो रीयल-टाइम जिटर), और डैशबोर्ड के लिए एक लॉगिन बनाता है जो टैग और मान पढ़ सकता है, और कुछ नहीं। यह डिफ़ॉल्ट रूप से चालू है: चार्ट होस्ट का रूट `/host` पर और उसका `/proc` `/host/proc` पर माउंट करता है, दोनों केवल पढ़ने योग्य, और कोई विशेषाधिकार नहीं जोड़ता। जो क्लस्टर restricted Pod Security प्रोफ़ाइल लागू करता है, वह hostPath को अस्वीकार करता है, और वहाँ आप डिवाइस और माउंट दोनों हटाने के लिए `opcuaServer.dashboard.boxHealth.enabled: false` सेट करें, या डिवाइस रखने के लिए `opcuaServer.dashboard.boxHealth.hostMount: false` सेट करें, जिसमें डिस्क और CPU रीडिंग खराब चिह्नित होती है और बताती है कि क्या माउंट करना है। बाकी [OPC UA सर्वर](/hi/edge/opc-ua-server/#embernet-डैशबोर्ड-के-लिए-मशीन-की-सेहत) में है।

**Sparkplug पब्लिशिंग** चालू है (`edgePublish.enabled`) और गंतव्य का इंतज़ार करती है। `edgePublish.broker` और `edgePublish.group` सेट करें, या किसी एडमिन से उन्हें सेटिंग में "अलार्म और रीडिंग कहां जाते हैं" में डलवाएं (वहां जो सहेजा गया है वह मानों पर भारी पड़ता है, और एज पब्लिशर उसे अगले रीस्टार्ट पर उठाता है)। `edgePublish.node` भी सेट करें, वरना नोड आईडी रिलीज़ का नाम होती है। फ़ॉरवर्ड कतार 1 Gi के वॉल्यूम पर रहती है, `edgePublish.queueMaxBytes` का डिफ़ॉल्ट 64 MiB है (लगभग 248,000 रीडिंग: 2,000 रीडिंग प्रति सेकंड पर लगभग दो मिनट, प्रति रीडिंग लगभग 240 बाइट पर), और उसके पार सबसे पुरानी रीडिंग छोड़ दी जाती हैं और गिनी जाती हैं। `0` का मतलब असीमित है, और काफ़ी लंबा आउटेज तब वॉल्यूम भर देता है। एज पब्लिशिंग को `replicaCount` 1 चाहिए, और चार्ट वरना रेंडर होने से मना कर देता है। [एज पब्लिश और store-and-forward](/hi/edge/edge-publish/) में है कि अपलिंक टूटने पर वह क्या करता है।

### असली प्लांट के Edge पर निर्भर होने से पहले ये मान सेट करें

| मान | डिफ़ॉल्ट | इसे क्यों बदलें |
|---|---|---|
| `plant.name`, `plant.siteId` | `HotLoop`, खाली | स्क्रीन पर, पृष्ठों में और अन्य साइटों को प्लांट का नाम क्या दिखता है। |
| `global.timezone` | `America/New_York` | शेड्यूल और शिफ़्ट बदलाव इसी पर चलते हैं। यह असली ज़ोन नाम होना चाहिए। |
| `publicUrl` | खाली | वह पता जिससे प्लांट Wi-Fi पर कोई फ़ोन HotLoop तक पहुँचता है। इसके बिना सूचनाओं में वापसी लिंक नहीं होता। |
| `safety.allowWrites` | `false` | मास्टर स्विच। बंद हो तो कहीं से भी किसी मशीन में कुछ नहीं लिखा जाता। |
| `historian.retentionDays` | `90` | कितने दिन का इतिहास रखा जाए। |
| `database.postgresql.persistence.size` | `20Gi` | आपका इतिहास यहाँ रहता है। इसे अपने टैग की संख्या और ऊपर की अवधि के हिसाब से तय करें। |
| `opcuaClient.persistence.enabled` | `false` | सुरक्षित OPC UA डिवाइस जोड़ने से पहले इसे चालू करें, ताकि क्लाइंट के प्रमाणपत्र रीस्टार्ट के बाद भी बचे रहें। |
| `secretKey.existingSecret` | खाली | आपका अपना प्रबंधित Secret, जिसमें डिवाइस पासवर्ड की कुंजी हो। चार्ट को `helm template` से रेंडर करें तो इसे सेट करें। |

## Podman Quadlet से PC पर इंस्टॉल करें

Quadlet कंटेनरों को असली systemd सेवाएँ बना देता है। वे बिना किसी के लॉगिन किए बूट पर शुरू होती हैं, मरने पर फिर चालू होती हैं और जर्नल में लॉग करती हैं। इसे **Podman 5.0 या नया** चाहिए। Debian Bookworm के साथ Podman 4.3 आता है जिसमें Quadlet नहीं है, इसलिए कम लागत वाले बॉक्स को Trixie या नए वर्शन पर रखें। डेटाबेस वॉल्यूम SD कार्ड पर नहीं, USB SSD पर रखें।

यूनिट HotLoop रिपॉज़िटरी की `edge/` डायरेक्टरी में, `deploy/quadlet/` के नीचे हैं, और उनके नाम IoT और Gateway की यूनिट जैसे ही हैं। हर फ़ाइल [Podman Quadlet](/hi/install/quadlet/) में समझाई गई है।

```bash
sudo cp hotloop.network hotloop.container hotloop-db.container \
  hotloop-db.volume hotloop-data.volume /etc/containers/systemd/

openssl rand -hex 24 | sudo podman secret create hotloop-db-password -
sudo podman run --rm ghcr.io/hotloop-io/hotloop-edge:stable gen-secret-key \
  | sudo podman secret create hotloop-secret-key -
printf '%s' 'a long admin password' \
  | sudo podman run --rm -i ghcr.io/hotloop-io/hotloop-edge:stable hash-password \
  | sudo podman secret create hotloop-admin-password-hash -

sudo systemctl daemon-reload
sudo systemctl start hotloop.service
sudo systemctl status hotloop.service hotloop-db.service
curl -s localhost:8080/api/status
```

फिर `http://<this box>:8080` खोलें और `admin` के रूप में लॉग इन करें। कुंजी की एक कॉपी इस बॉक्स से बाहर कहीं रखें, क्योंकि कुंजी होने पर आपको डिवाइस का पासवर्ड दोबारा कभी नहीं टाइप करना पड़ता।

यूनिट पोर्ट 8080 प्रकाशित करती है। OPC UA सर्वर (4840) और एम्बेडेड MQTT ब्रोकर (1883) कंटेनर के अंदर चालू हैं, और `hotloop.container` में `PublishPort=` की एक पंक्ति बॉक्स के बाहर से किसी को भी पहुँचाती है। Quadlet यूनिट चार्ट की तरह डिफ़ॉल्ट रूप से 90 दिन की हिस्ट्री रखती है।

सादा PostgreSQL चाहिए तो TimescaleDB यूनिट लें और `hotloop.container` में `Environment=HOTLOOP_HISTORIAN_TIMESCALE=false` जोड़ें। SQLite फ़ाइल के लिए `edge/sqlite/` की फ़ाइलें इस्तेमाल करें और ऊपर की डायरेक्टरी की कोई नहीं, क्योंकि उनके यूनिट नाम एक जैसे हैं: `hotloop.container`, `hotloop-data.volume`, और दो सीक्रेट, `hotloop-secret-key` और `hotloop-admin-password-hash`।

यूनिट `:stable` का अनुसरण करती है, और टाइमर चालू होने पर Podman उसे आगे बढ़ाता है:

```bash
sudo systemctl enable --now podman-auto-update.timer
```

नई इमेज ऊपर आते समय डेटाबेस माइग्रेट करती है, और अगर वह शुरू न हो सके तो Podman पिछली को वापस रख देता है। डेटाबेस कंटेनर `:stable` को फ़ॉलो नहीं करता, इसलिए डेटाबेस अपग्रेड कब हो, यह आप चुनते हैं। [सुरक्षित अपडेट](/hi/install/auto-update/) बताता है कि अपडेट क्या करता है, रोलबैक क्या वापस नहीं कर सकता, और आपके कहने तक अपडेट कैसे रोकें। अपडेट चालू करने से पहले बैकअप लें।

## हिस्ट्री खोए बिना बड़े प्रोडक्ट पर जाएँ

IoT से Edge और फिर Gateway पर जाने में हर डिवाइस, टैग, एंटिटी, ऑटोमेशन, अलार्म, यूज़र और हर घंटे की हिस्ट्री बनी रहती है। Quadlet पर इसका मतलब है बड़े प्रोडक्ट की `hotloop.container` और `hotloop-db.container` को अपनी फ़ाइलों पर कॉपी करना, और Helm का तरीका [लाइनअप](/hi/products/) में है। यह बदलाव Quadlet पर एक ही डेटाबेस वॉल्यूम पर IoT, फिर Edge, फिर Gateway के क्रम में चलाया गया है, और असली क्लस्टर पर `helm upgrade` के रूप में भी। पहले बैकअप लें, और ऊपर जाने के बाद बॉक्स को उसी प्रोडक्ट पर रखें।

## systemd और असली हार्डवेयर पर परखा हुआ

Edge की Quadlet यूनिट systemd के तहत rootless चलाई गई हैं, उस अपडेट समेत जो माइग्रेट करता है, शुरू नहीं हो पाता और रोलबैक होता है। कम लागत वाला असली बॉक्स root के रूप में systemd पर और 32-बिट arm इमेज असली हार्डवेयर पर, बेयर मेटल पर चलाई गई हैं (2026-11-17)।

## HotLoop Source License के तहत Edge मुफ़्त इस्तेमाल करें

HotLoop Edge, HotLoop Source License Agreement 1.0 के अंतर्गत है। HotLoop Source License Agreement 1.0 के तहत यह उपयोग के लिए मुफ़्त है और स्रोत उपलब्ध है। हर संस्करण अपनी रिलीज़ के चार साल बाद AGPL-3.0 या बाद के संस्करण में बदल जाता है। घर में उपयोग मुफ़्त है, और स्कूलों, गैर-लाभकारी संस्थाओं और सरकारी निकायों का अपने संचालन के लिए उपयोग भी। [लाइसेंस पृष्ठ](/hi/license/) और [व्यवसाय में HotLoop का उपयोग](/hi/business/) देखें।

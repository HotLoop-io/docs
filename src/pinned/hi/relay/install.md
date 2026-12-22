---
title: "Helm या Quadlet से Relay इंस्टॉल करें"
description: "HotLoop Relay को क्लस्टर पर Helm से चलाएँ, या सस्ते बॉक्स या औद्योगिक PC पर Podman Quadlet के systemd सेवा के रूप में। यूनिट फ़ाइलें पूरी दी गई हैं।"
sidebar:
  label: "इंस्टॉल"
---

## पहले से चल रहे Edge Relay को अपग्रेड करना

Edge Relay अब HotLoop Relay है। जो इंस्टॉल पहले से चल रहा है, वह चलता रहता है। इमेज `ghcr.io/hotloop-io/hotloop-edge-relay` वही इमेज है, `:stable` सहित। पॉड सिलेक्टर वही रहे, इसलिए मौजूदा Helm रिलीज़ को चार्ट `hotloop-edge-relay` से अपग्रेड करें। नई इंस्टॉल `hotloop-relay` इस्तेमाल करती है। `/edge-relay` वही बाइनरी है जो `/relay` है, और मेल खाता `HOTLOOP_RELAY_*` सेट न हो तो `HOTLOOP_EDGE_RELAY_*` पढ़ा जाता है। Quadlet फ़ाइल `edge-relay.container` अब भी `edge-relay.service` इंस्टॉल करती है। इसे `relay.container` के साथ इंस्टॉल न करें। कॉन्फ़िग टॉपिक `hotloop/edge-relay-config/<group>/<node>` वही रहता है।

दो समर्थित तरीके हैं, दोनों कंटेनर, दोनों बूट पर शुरू होते हैं और मरने पर दोबारा चालू होते हैं: क्लस्टर पर Helm चार्ट, और ऐसी मशीन पर Podman Quadlet यूनिट जो क्लस्टर में नहीं है। SSH सेशन से सीधा `podman run` इनमें से कोई नहीं है। इसी तरह एक एज मशीन चुपचाप अग्रेषण बंद कर देती है, जब पहली बार कोई लॉग आउट करता है और कंटेनर उसके साथ चला जाता है, और किसी को तब तक पता नहीं चलता जब तक हिस्टोरियन में छेद न हो जाए। Docker का भी कोई रास्ता नहीं है।

जो भी तरीका अपनाएँ, रिले को दो चीज़ें चाहिए: प्रकाशित करने के लिए एक ब्रोकर और एक Sparkplug ग्रुप id। इमेज बिना लॉगिन के खींची जाती है।

:::note[4.17.0 या 4.16.0 से आ रहे हैं]
4.17.0 से, चार्ट को `--reset-then-reuse-values` के साथ अपग्रेड करें, और Quadlet उपयोगकर्ता नया `relay.container` लें, जो 4.17.0 को पिन करने की बजाय `:stable` को फ़ॉलो करता है। रिले का हिस्सा [4.17.0 से अपग्रेड](/hi/gateway/upgrading/#relay-और-quadlet) में है। 4.16.0 का रिले नीचे की दोनों इंस्टॉलेशन में से किसी पर भी पुश की गई डिवाइस फ़ाइल नहीं ले सकता था: Gateway `config pushed` कहता था जबकि पुश केवल-पढ़ने वाले माउंट पर मर जाता था, और `persistence.enabled=false` तो बूट भी नहीं होता था। 4.17.0 ने दोनों ठीक कर दिए, और [4.16.0 से अपग्रेड](/hi/gateway/upgrading/#relay) में वह हिस्सा है, जिसमें वह पुराना पुश भी शामिल है जो ब्रोकर पहली बूट पर लौटा सकता है।
:::

## डिवाइस फ़ाइल

दोनों तरीके एक ही दस्तावेज़ पढ़ते हैं: पोल किए जाने वाले डिवाइस और उन पर पढ़े जाने वाले टैग।

```json
{
  "devices": [
    {
      "id": "press-01",
      "name": "Press 1",
      "protocol": "opcua",
      "address": "opc.tcp://press-01.local:4840",
      "enabled": true,
      "pollIntervalMs": 1000
    }
  ],
  "tags": [
    {
      "deviceId": "press-01",
      "name": "Zone1_Temp",
      "address": "ns=2;s=Zone1.Temp",
      "dataType": "float",
      "enabled": true
    }
  ]
}
```

ये वही डिवाइस और टैग के रूप हैं जो Gateway का API लेता है, उन्हीं नियमों से जाँचे जाते हैं: डिवाइस को ऐसा प्रोटोकॉल चाहिए जिसे HotLoop जानता हो, और टैग को ऐसा डिवाइस चाहिए जो मौजूद हो। इसके अलावा रिले दो बार घोषित डिवाइस id और कभी घोषित न किए गए डिवाइस की ओर इशारा करने वाला टैग अस्वीकार करता है, हाथ से संपादित फ़ाइल की वे दो गलतियाँ जो डेटाबेस आपके लिए पकड़ लेता।

लोकल फ़ाइल शुरू होने पर पढ़ी जाती है, और फिर तब जब कोई पुश साफ़ किया जाता है। इसे बदलें, रिले को रीस्टार्ट करें। इसे वॉच नहीं किया जाता। Gateway से पुश की गई डिवाइस फ़ाइल वह है जो लाइव लागू होती है, और जब तक वह मौजूद है तब तक इस पर भारी पड़ती है।

फ़ाइल में MQTT ब्रोकर की एक `discovery` सूची भी हो सकती है जिसे रिले खुद को घोषित करने वाले डिवाइस के लिए सुनता है, केवल पढ़ने के लिए। प्रारूप [संदर्भ](/hi/relay/reference/) में है।

किसी डिवाइस के `config` ब्लॉक में क्रेडेंशियल हो सकते हैं, जैसे OPC UA का `username` और `password`। वे उस फ़ाइल में सादे रूप में रहते हैं, और रिले के पास उन्हें छिपाने के लिए कोई API नहीं है, इसलिए फ़ाइल कहाँ रखी है यह मायने रखता है। नीचे के दोनों रास्ते इसे संभालते हैं।

## Helm

```bash
helm repo add hotloop https://hotloop.io/hotloop
helm repo update
helm install press-line-3 hotloop/hotloop-relay \
  --version {{hotloop}} --namespace hotloop --create-namespace \
  --set edgePublish.broker=tcp://gateway.plant.local:1883 \
  --set edgePublish.group=Plant1 \
  --set edgePublish.node=press-line-3 \
  -f devices.yaml
```

`edgePublish.broker` और `edgePublish.group` ज़रूरी हैं, और इनके बिना चार्ट रेंडर होने से मना कर देता है। `edgePublish.node` भी सेट करें। खाली छोड़ने पर वह पॉड का होस्टनेम बन जाता है, और Deployment का पॉड हर बार बदले जाने पर नया नाम पाता है। अगले नोड ड्रेन के बाद Gateway का फ़्लीट और ऊपर के हर Sparkplug होस्ट एक बिल्कुल नया एज नोड देखते हैं, और जो आपने रजिस्टर किया था वह ऑफ़लाइन दिखता है।

ब्रोकर पासवर्ड: इसे `edgePublish.password` में डालें, या `edgePublish.existingSecret` में `password` कुंजी वाले Secret का नाम दें। अगर ब्रोकर TLS बोलता है तो `edgePublish.tls` चालू करें।

`devices.yaml` में डिवाइस फ़ाइल जैसी ही दो सूचियाँ होती हैं, `devices:` और `tags:` के नीचे:

```yaml
devices:
  - id: press-01
    name: Press 1
    protocol: opcua
    address: "opc.tcp://press-01.local:4840"
    enabled: true
    pollIntervalMs: 1000
tags:
  - deviceId: press-01
    name: Zone1_Temp
    address: "ns=2;s=Zone1.Temp"
    dataType: float
    enabled: true
```

ये एक ConfigMap में और Helm रिलीज़ रिकॉर्ड में पहुँचती हैं, और नेमस्पेस में ConfigMap पढ़ सकने वाला कोई भी इन्हें पढ़ सकता है। अगर किसी डिवाइस में पासवर्ड है, तो पूरी डिवाइस फ़ाइल को `devices.json` कुंजी के तहत एक Secret में रखें और उसके बजाय उसका नाम दें। Secret ConfigMap की जगह माउंट होता है, और `devices` और `tags` अनदेखे कर दिए जाते हैं:

```bash
kubectl -n hotloop create secret generic press-devices --from-file=devices.json
helm upgrade press-line-3 hotloop/hotloop-relay --version {{hotloop}} \
  --reset-then-reuse-values --set devicesSecret=press-devices
```

`--reuse-values` नहीं, `--reset-then-reuse-values`। साधारण वाला रिलीज़ के पास पहले से मौजूद मानों को दोहराता है और किसी नए चार्ट द्वारा जोड़ी गई हर डिफ़ॉल्ट छोड़ देता है। इसे 4.16.0 पर इंस्टॉल किए रिले पर चलाएँ तो `pushedDevicesFile` गिर जाता है, इसलिए पुश फिर केवल-पढ़ने वाले माउंट पर मरने लगता है, और बताने के लिए कुछ भी विफल नहीं होता।

इंस्टॉल नोट्स तब चेतावनी देंगे कि कोई डिवाइस कॉन्फ़िगर नहीं है। वे चार्ट की `devices` सूची गिन रहे हैं, जिसे आपने खाली छोड़ा था। इसके बजाय `/status` जाँचें:

```bash
kubectl -n hotloop logs deploy/press-line-3
kubectl -n hotloop port-forward svc/press-line-3 8081:8081
curl localhost:8081/status
```

### अग्रेषण कतार और उसका वॉल्यूम

अग्रेषण कतार अपने PVC पर रहती है, डिफ़ॉल्ट 256Mi (`persistence.size`), ताकि बफ़र की गई रीडिंग पॉड के हिलने पर भी बची रहें। वही वॉल्यूम OPC UA क्लाइंट सर्टिफ़िकेट और उसका ट्रस्ट स्टोर `/data/opcua-client-pki` पर रखता है, ताकि सुरक्षित सर्वर रिले पर एक बार भरोसा करे, हर रीस्टार्ट के बाद नहीं।

`edgePublish.queueMaxBytes` डिफ़ॉल्ट रूप से 64 MiB (`67108864`) है, जहाँ पहले यह `0`, बिना सीमा के, था। सीमा के पार सबसे पुरानी रीडिंग गिरा दी जाती हैं और गिनी जाती हैं। यह लगभग 248,000 रीडिंग है, 2,000 रीडिंग प्रति सेकंड पर लगभग दो मिनट, इसलिए इसे अपनी दर के हिसाब से तय करें, छोटे टैग नामों के साथ लगभग 240 बाइट प्रति रीडिंग (Edge 4.21.1 में उसी कतार पर मापा गया), और इसे `persistence.size` से आराम से नीचे रखें। इसे `0` करें तो यह फिर बिना सीमा का हो जाता है: पर्याप्त लंबा ब्रोकर आउटेज तब पुरानी रीडिंग गिराने के बजाय वॉल्यूम भर देता है, भरा वॉल्यूम पहले के ऊपर दूसरा आउटेज है, और इंस्टॉल नोट्स यह कहते हैं। `--reuse-values` से अपग्रेड किया गया रिले जो था वही रखता है।

`persistence.enabled=false` 4.17.0 से बूट होता है (4.16.0 पर यह बूट पर रिले को मार देता था), `/data` पर `persistence.size` तक सीमित emptyDir के साथ। चुनने से पहले जानें कि इसकी क्या कीमत है: हर बार जब पॉड बदला जाता है (नोड ड्रेन, इविक्शन, `kubectl delete pod`, या `helm upgrade` जो उसे रोल करे), वह अग्रेषण कतार और उसमें बफ़र की हर रीडिंग, कोई भी पुश की गई डिवाइस फ़ाइल (रिले चुपचाप चार्ट के `devices` पर लौट जाता है) और OPC UA क्लाइंट सर्टिफ़िकेट खो देता है, इसलिए हर सुरक्षित सर्वर को रिले पर फिर भरोसा करना पड़ता है। इंस्टॉल नोट्स वह चेतावनी छापते हैं। ट्रायल के लिए ठीक है। जिस रिले की रीडिंग मायने रखती हैं, उसके लिए PVC रखें।

पुश की गई डिवाइस फ़ाइल उसी वॉल्यूम पर `/data/pushed-devices.json` (चार्ट के मानों में `pushedDevicesFile`) पर रहती है, और जब तक वह मौजूद है तब तक चार्ट के `devices` पर भारी पड़ती है, रीस्टार्ट, रीशेड्यूल और `devices` बदलने वाले `helm upgrade` के पार। रिले लॉग करता है कि वह किस फ़ाइल से बूट हुआ। चार्ट की सूची पर लौटने के लिए, रिले के कनेक्टेड रहते Gateway पर `DELETE /api/fleet/{id}/config` से पुश साफ़ करें, और वह उसी क्षण चार्ट की सूची पर आ जाता है। पुश बिना रीस्टार्ट के लाइव भी लागू होता है।

## Quadlet

किसी भी क्लस्टर से बाहर के Pi या औद्योगिक PC के लिए। Quadlet कंटेनर को असली systemd सेवा बना देता है: बिना किसी के लॉग इन किए बूट पर शुरू होता है, मरने पर दोबारा शुरू होता है, और journal में लॉग करता है। यह यूनिट Podman 4.9.3 पर चलाई गई थी, और इसकी कुंजियाँ Podman 5.8.6 के `quadlet` बाइनरी से जाँची गईं। Raspberry Pi OS Bookworm 4.3 के साथ आता है, जिसमें Quadlet बिल्कुल नहीं है, इसलिए Trixie या नया इस्तेमाल करें।

यूनिट और उसका डेटा वॉल्यूम HotLoop रिपॉज़िटरी में `deploy/quadlet/` में हैं, `devices.example.json` के बगल में। पहले डायरेक्टरी बनाएँ:

```bash
sudo mkdir -p /etc/containers/systemd /etc/relay
```

इसे `/etc/containers/systemd/relay.container` के रूप में सहेजें, और इस मशीन के लिए ब्रोकर, ग्रुप और नोड बदलें:

```ini
[Unit]
Description=HotLoop Relay
Documentation=https://hotloop.io/docs/relay/reference/
After=network-online.target
Wants=network-online.target

[Container]
# Every box tracks :stable, so this line never needs editing.
Image=ghcr.io/hotloop-io/hotloop-relay:stable
AutoUpdate=registry
ContainerName=relay

# The image has no shell or curl, so the binary asks itself. A JSON array,
# not a string, because a string runs through /bin/sh -c and there isn't one.
HealthCmd=["/relay", "--healthcheck"]
HealthInterval=10s
HealthRetries=3
HealthStartPeriod=20s
Notify=healthy
# Podman 4.9 reads Notify=healthy as plain true. Without this line a broken
# release is not rolled back there.
PodmanArgs=--sdnotify=healthy

# The image digest, written by the ExecStartPre below, for the Gateway's fleet list.
EnvironmentFile=/run/relay/relay.env

Environment=HOTLOOP_EDGE_PUBLISH_BROKER=tcp://gateway.example.local:1883
Environment=HOTLOOP_EDGE_PUBLISH_GROUP=Plant1
Environment=HOTLOOP_EDGE_PUBLISH_NODE=press-line-3
# The outage queue's limit, 64 MiB.
Environment=HOTLOOP_EDGE_PUBLISH_QUEUE_MAX_BYTES=67108864
Environment=HOTLOOP_RELAY_DEVICES_FILE=/etc/relay/devices.json
# Where a pushed device file lands, instead of failing on the read-only
# mount below. It wins over the file above for as long as it exists.
Environment=HOTLOOP_RELAY_PUSHED_FILE=/data/pushed-devices.json
Environment=HOTLOOP_LOG_LEVEL=info

# Delete this line if the broker takes anonymous connections.
Secret=relay-broker-password,type=env,target=HOTLOOP_EDGE_PUBLISH_PASSWORD

Volume=/etc/relay/devices.json:/etc/relay/devices.json:ro,Z
Volume=relay-data.volume:/data

# Only reachable from this host, so /status needs no auth.
PublishPort=127.0.0.1:8081:8081

User=65532:65532
ReadOnly=true
Tmpfs=/tmp
NoNewPrivileges=true
DropCapability=all

[Service]
Restart=always
RestartSec=5
# Exit status 75 is a relay stopping because an operator approved an update.
SuccessExitStatus=75

RuntimeDirectory=relay
ExecStartPre=/bin/sh -c '/usr/bin/podman image exists ghcr.io/hotloop-io/hotloop-relay:stable || /usr/bin/podman pull ghcr.io/hotloop-io/hotloop-relay:stable'
ExecStartPre=/bin/sh -c 'echo HOTLOOP_IMAGE_DIGEST=$$(/usr/bin/podman image inspect --format "{{.Digest}}" ghcr.io/hotloop-io/hotloop-relay:stable) > /run/relay/relay.env'

# A bad image fails three healthchecks in about a minute, and then it is rolled back.
TimeoutStartSec=120

[Install]
WantedBy=multi-user.target
```

और इसे `/etc/containers/systemd/relay-data.volume` के रूप में। इसमें अग्रेषण कतार और कोई भी पुश की गई डिवाइस फ़ाइल रहती है। यह नामित वॉल्यूम है ताकि यह `podman system prune` से बचे, और ताकि इसका स्वामित्व बिना chown के कंटेनर के गैर-root उपयोगकर्ता से मेल खाए:

```ini
[Volume]
```

डिवाइस फ़ाइल को `/etc/relay/devices.json` पर रखें, फिर:

```bash
printf '%s' 'your-broker-password' | \
  sudo podman secret create relay-broker-password -
sudo systemctl daemon-reload
sudo systemctl start relay.service
sudo systemctl status relay.service
curl localhost:8081/status
```

ब्रोकर अनाम कनेक्शन लेता है? सीक्रेट छोड़ दें और `Secret=` पंक्ति हटा दें। अलग-थलग OT नेटवर्क पर यह असली सेटअप है, ऐसी गलती नहीं जिससे बचना हो। डिवाइस फ़ाइल माउंट पर `:Z` SELinux के लिए है, और उस डिस्ट्रो पर हानिरहित है जिसमें वह नहीं है।

मशीन से डिवाइस बदलने के लिए: फ़ाइल संपादित करें, फिर `sudo systemctl restart relay.service`। Gateway से पुश की गई डिवाइस फ़ाइल को इसमें से कुछ नहीं चाहिए, क्योंकि वह लाइव लागू होती है। जब तक कोई पुश लागू है, रिले वही चलाता है और उसी से बूट होता है, इसलिए लोकल फ़ाइल में आपके संपादन तब तक कुछ नहीं करते जब तक आप Gateway पर `DELETE /api/fleet/{id}/config` से पुश साफ़ न करें। जब कुछ गलत लगे, तो सबसे पहले `sudo journalctl -u relay.service`। रिले बताता है कि वह किस फ़ाइल पर है, और उसने डिवाइस फ़ाइल या पुश क्यों अस्वीकार किया, और उसे पढ़ने में अपने JSON पर शक करने से कम समय लगता है।

### अपडेट

यूनिट `:stable` को फ़ॉलो करती है, और Podman उसका टाइमर चालू होने पर उसे आगे बढ़ाता है:

```bash
sudo systemctl enable --now podman-auto-update.timer
```

जब टाइमर चलता है, Podman `:stable` खींचता है, और अगर डाइजेस्ट बदला तो यूनिट को नई इमेज पर रीस्टार्ट करता है। यूनिट तब तक चालू नहीं मानी जाती जब तक रिले का अपना हेल्थचेक पास न हो, इसलिए अगर नई इमेज कभी पास नहीं होती, तो Podman पिछली इमेज वापस रखकर उसे शुरू कर देता है। जो रिलीज़ शुरू नहीं हो सकती, उसकी कीमत एक मशीन पर कुछ मिनट है, बंद पड़ा रहने वाला रिले नहीं। अग्रेषण कतार और पुश की गई डिवाइस फ़ाइल डेटा वॉल्यूम पर रहती हैं, जिसे नई इमेज नहीं छूती। Gateway की फ़्लीट सूची हर रिले का संस्करण और इमेज डाइजेस्ट दिखाती है और किसी के बदलने पर एक पंक्ति लॉग करती है।

Podman चलने पर मशीन के हर लेबल वाले कंटेनर को अपडेट करता है, केवल इसे नहीं। जिस साइट को चाहिए कि कोई व्यक्ति बताए कि कब, उसके पास दो विकल्प हैं, दोनों `deploy/quadlet/` में। `relay-hold.conf` अपडेट तब तक रोके रखता है जब तक Gateway पर कोई एडमिन उन्हें `POST /api/fleet/{id}/update` से मंज़ूर न करे, और इसके लिए पूरी मशीन पर टाइमर बंद होना चाहिए। `update-window.conf` टाइमर को केवल एक विंडो में चलने देता है, जैसे रविवार को 03:00। Gateway आपको यह नहीं बता सकता कि कोई अपडेट इंतज़ार में है, केवल यह कि हर रिले अभी क्या चला रहा है। होल्ड को 30 सेकंड तक रोके गए एक असली अपडेट के साथ चलाया गया, फिर मंज़ूरी पर लिया गया, और संदर्भ पृष्ठ, [रिले अपडेट करना](/hi/relay/reference/#relay-अपडेट-करना), में वह सब है जो यह करता है और जो नहीं कर सकता।

## फिर: इसे Gateway से प्रबंधित करें

Gateway में फ़्लीट प्रबंधन तब तक बंद है जब तक आप उसे चालू न करें, क्योंकि रिले-रहित Gateway के पास इंगित करने को ब्रोकर नहीं होता। `HOTLOOP_FLEET_ENABLED` को `true` करें और `HOTLOOP_FLEET_BROKER` को उसी ब्रोकर की ओर इंगित करें जिस पर रिले प्रकाशित करते हैं, ज़रूरत हो तो `HOTLOOP_FLEET_USER`, `HOTLOOP_FLEET_PASSWORD` और `HOTLOOP_FLEET_TLS` के साथ। Gateway चार्ट में फ़्लीट के अपने मान नहीं हैं, इसलिए वे उसके `extraEnv` में जाते हैं:

```yaml
extraEnv:
  - name: HOTLOOP_FLEET_ENABLED
    value: "true"
  - name: HOTLOOP_FLEET_BROKER
    value: tcp://gateway.plant.local:1883
```

फिर हर रिले को उसके ग्रुप और नोड से रजिस्टर करें। जो रिले ब्रोकर पर बस दिख जाता है वह तब तक फ़्लीट का सदस्य नहीं है जब तक कोई कहे नहीं। `fleet.write` वाले उपयोगकर्ता के रूप में इसे `/api/fleet` पर `POST` करें:

```json
{
  "id": "press-line-3",
  "name": "Press line 3",
  "group": "Plant1",
  "nodeId": "press-line-3",
  "statusUrl": "http://press-line-3.hotloop.svc:8081"
}
```

`statusUrl` वैकल्पिक है। इसके बिना Gateway जन्म और मृत्यु संदेशों से ऑनलाइन और ऑफ़लाइन जानता है। इसके साथ Gateway कतार की गहराई और डिवाइस गिनती के लिए रिले का `/status` भी पोल करता है, और जो रिले वह नहीं पहुँच पाता वह अप्राप्य दिखता है, कभी स्वस्थ शून्य नहीं। ऊपर की Quadlet यूनिट 8081 केवल `127.0.0.1` पर प्रकाशित करती है, इसलिए किसी दूसरी मशीन का Gateway `/status` तक तब तक नहीं पहुँच सकता जब तक आप `PublishPort=` न बदलें, और तब वह उस नेटवर्क पर किसी के लिए भी पहुँच योग्य हो जाता है।

उसके बाद Gateway रिले को ट्रैक करता है और उसे `POST /api/fleet/{id}/rebirth`, `POST /api/fleet/{id}/restart`, `POST /api/fleet/{id}/update` या `POST /api/fleet/{id}/config` भेज सकता है। आख़िरी वाला पुश है, जो 4.17.0 से पहुँचता है और 4.16.0 पर कभी नहीं पहुँचा, और 4.18.10 से लाइव लागू होता है। `DELETE /api/fleet/{id}/config` पुश साफ़ करता है, और रिले उसी क्षण अपनी लोकल फ़ाइल पर लौट जाता है। यह सब API और MCP है: Gateway के UI में कोई फ़्लीट स्क्रीन नहीं है। इनमें से किसी पर निर्भर होने से पहले, ब्रोकर का ACL ऐसे बंद करें कि केवल Gateway ही कमांड और डिवाइस फ़ाइलें प्रकाशित कर सके। [अवलोकन](/hi/relay/overview/#इसे-आदेश-कौन-दे-सकता-है) बताता है क्यों।

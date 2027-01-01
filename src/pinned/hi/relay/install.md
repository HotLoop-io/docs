---
title: "Helm या Quadlet से HotLoop Relay इंस्टॉल करें"
description: "HotLoop Relay को क्लस्टर पर Helm से, या कम लागत वाले बॉक्स या इंडस्ट्रियल PC पर Podman Quadlet से चलाएँ, यूनिट फ़ाइलों के साथ।"
sidebar:
  label: "इंस्टॉल"
---

इंस्टॉल के दो रास्ते अपलिंक गिरने पर भी आपकी मशीन की रीडिंग आगे भेजते रखते हैं। HotLoop Relay क्लस्टर पर Helm चार्ट से या क्लस्टर से बाहर के बॉक्स पर Podman Quadlet यूनिट से चलता है। दोनों बूट पर शुरू होते हैं और मरने पर दोबारा चालू होते हैं। SSH सेशन से सादा `podman run` Relay को आज़माने का तेज़ तरीका है। किसी के लॉग आउट करते ही कंटेनर सेशन के साथ चला जाता है, और हिस्टोरियन में ऐसा छेद रह जाता है जिसे कोई नहीं देखता, इसलिए जो Relay मायने रखता है उसके लिए Helm या Quadlet इस्तेमाल करें।

जो भी रास्ता चुनें, Relay को दो चीज़ें चाहिए: पब्लिश करने के लिए एक ब्रोकर और एक Sparkplug ग्रुप आईडी। इमेज बिना लॉगिन के खिंचती है।

## मौजूदा Edge Relay को उसी जगह अपग्रेड करें

Edge Relay अब HotLoop Relay है। पहले से चल रही इंस्टॉल काम करती रहती है। इमेज `ghcr.io/hotloop-io/hotloop-edge-relay` वही इमेज है, `:stable` समेत। पॉड सेलेक्टर वही रहे इसलिए मौजूदा Helm रिलीज़ को चार्ट `hotloop-edge-relay` से अपग्रेड करें। नई इंस्टॉल `hotloop-relay` इस्तेमाल करती है। `/edge-relay` बाइनरी वही फ़ाइल है जो `/relay` है। `HOTLOOP_RELAY_*` सेट न हो तो `HOTLOOP_EDGE_RELAY_*` पढ़ा जाता है। Quadlet फ़ाइल `edge-relay.container` अब भी `edge-relay.service` इंस्टॉल करती है। दोनों फ़ाइलों में से सिर्फ़ एक इंस्टॉल करें, `edge-relay.container` या `relay.container`। कॉन्फ़िग टॉपिक `hotloop/edge-relay-config/<group>/<node>` नहीं बदला।

:::note[4.17.0 या 4.16.0 से आ रहे हैं]
चार्ट को `--reset-then-reuse-values` से अपग्रेड करें, और Quadlet उपयोगकर्ता नया `relay.container` लें, जो रिलीज़ पिन करने के बजाय `:stable` को फ़ॉलो करता है। [4.18.10 से अपग्रेड](/hi/gateway/upgrading/#quadlet-और-relay) में Relay का हिस्सा है।
:::

## अपने डिवाइस और टैग एक डिवाइस फ़ाइल में बताएँ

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

ये वही डिवाइस और टैग के रूप हैं जो Gateway का API लेता है, उन्हीं नियमों से जाँचे गए: डिवाइस को ऐसा प्रोटोकॉल चाहिए जिसे HotLoop जानता हो, और टैग को ऐसा डिवाइस चाहिए जो मौजूद हो। इसके ऊपर Relay वे दो गलतियाँ पकड़ता है जो हाथ से संपादित फ़ाइल करती है और जिन्हें डेटाबेस पकड़ लेता। वह दो बार घोषित डिवाइस आईडी और ऐसे टैग को अस्वीकार करता है जो कभी घोषित न हुए डिवाइस की ओर इशारा करे।

Relay लोकल फ़ाइल को शुरू में और तब फिर पढ़ता है जब पुश हटाया जाए, इसलिए उसे बदलने के बाद Relay रीस्टार्ट करें। Gateway से पुश की गई डिवाइस फ़ाइल वह है जो लाइव लागू होती है, और जब तक वह मौजूद है, लोकल फ़ाइल पर भारी पड़ती है।

फ़ाइल में MQTT ब्रोकरों की `discovery` सूची भी हो सकती है जिन्हें Relay उन डिवाइसों के लिए सुनता है जो खुद को घोषित करते हैं, सिर्फ़ रीड-ओनली। [संदर्भ](/hi/relay/reference/) में फ़ॉर्मैट है।

डिवाइस के `config` ब्लॉक में क्रेडेंशियल हो सकते हैं, जैसे OPC UA का `username` और `password`। वे उस फ़ाइल में खुले पड़े रहते हैं, और Relay के पास उन्हें छिपाने वाला कोई API नहीं है, इसलिए फ़ाइल कहाँ रहती है यह मायने रखता है। नीचे के दोनों रास्ते इसे सँभालते हैं।

## Helm से क्लस्टर पर इंस्टॉल करें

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

`edgePublish.broker` और `edgePublish.group` सेट करें, क्योंकि चार्ट इनके बिना रेंडर होने से मना करता है। `edgePublish.node` भी सेट करें। खाली छोड़ने पर वह पॉड का होस्टनेम होता है, और Deployment के पॉड को हर बार बदले जाने पर नया नाम मिलता है। अगले नोड ड्रेन के बाद Gateway का फ़्लीट और ऊपर का हर Sparkplug होस्ट बिल्कुल नया एज नोड देखेगा, और जिसे आपने रजिस्टर किया वह ऑफ़लाइन दिखेगा।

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

ये एक ConfigMap में और Helm रिलीज़ रिकॉर्ड में पहुँचते हैं। नेमस्पेस में ConfigMap पढ़ सकने वाला कोई भी इन्हें पढ़ सकता है। अगर किसी डिवाइस में पासवर्ड है, तो पूरी डिवाइस फ़ाइल को कुंजी `devices.json` के तहत एक Secret में रखें और उसका नाम दें। Secret ConfigMap की जगह माउंट होता है, और `devices` और `tags` अनदेखे रहते हैं:

```bash
kubectl -n hotloop create secret generic press-devices --from-file=devices.json
helm upgrade press-line-3 hotloop/hotloop-relay --version {{hotloop}} \
  --reset-then-reuse-values --set devicesSecret=press-devices
```

`--reset-then-reuse-values` इस्तेमाल करें और `--reuse-values` छोड़ दें। सादा विकल्प रिलीज़ के मौजूदा मान दोहराता है और नए चार्ट के जोड़े किसी भी डिफ़ॉल्ट को छोड़ देता है। 4.16.0 पर इंस्टॉल किए Relay पर वह `pushedDevicesFile` गिरा देता है, इसलिए पुश फिर रीड-ओनली माउंट पर मर जाता है, और बताने के लिए कुछ फ़ेल नहीं होता।

इंस्टॉल नोट्स फिर चेतावनी देते हैं कि कोई डिवाइस कॉन्फ़िगर नहीं है, क्योंकि वे चार्ट की `devices` सूची गिनते हैं, जिसे आपने खाली छोड़ा। इसकी जगह `/status` देखें:

```bash
kubectl -n hotloop logs deploy/press-line-3
kubectl -n hotloop port-forward svc/press-line-3 8081:8081
curl localhost:8081/status
```

### अग्रेषण कतार और उसका वॉल्यूम

फ़ॉरवर्ड कतार अपने PVC पर रहती है, डिफ़ॉल्ट 256Mi (`persistence.size`), इसलिए बफ़र की हुई रीडिंग पॉड के हिलने पर भी बची रहती हैं। वही वॉल्यूम `/data/opcua-client-pki` में OPC UA क्लाइंट सर्टिफ़िकेट और उसका ट्रस्ट स्टोर रखता है। फिर सुरक्षित सर्वर हर रीस्टार्ट के बाद नहीं, बस एक बार Relay पर भरोसा करता है।

`edgePublish.queueMaxBytes` डिफ़ॉल्ट रूप से 64 MiB (`67108864`) है, जहाँ पहले `0` था, यानी असीमित। सीमा के पार सबसे पुरानी रीडिंग हटा दी जाती हैं और गिनी जाती हैं। यह लगभग 248,000 रीडिंग है, 2,000 रीडिंग प्रति सेकंड पर लगभग दो मिनट, इसलिए इसे अपनी दर से तय करें, छोटे टैग नामों के साथ लगभग 240 बाइट प्रति रीडिंग (Edge 4.21.1 में उसी कतार पर नापा गया), और इसे `persistence.size` से काफ़ी नीचे रखें। इसे `0` करें तो यह फिर असीमित है: ब्रोकर की काफ़ी लंबी रुकावट तब पुरानी रीडिंग हटाने के बजाय वॉल्यूम भर देती है, भरा वॉल्यूम पहली रुकावट पर चढ़ी दूसरी रुकावट है, और इंस्टॉल नोट्स यह बताते हैं। `--reuse-values` से अपग्रेड किया Relay जो उसके पास था वही रखता है।

4.17.0 से आप `persistence.enabled=false` के साथ चला सकते हैं (4.16.0 पर यह बूट पर Relay को मार देता था)। तब Relay `/data` पर `persistence.size` तक सीमित emptyDir इस्तेमाल करता है। हर पॉड रिप्लेसमेंट फ़ॉरवर्ड कतार और उसमें बफ़र की हर रीडिंग खो देता है। नोड ड्रेन, इविक्शन, `kubectl delete pod` और पॉड को घुमाने वाला `helm upgrade`, सब उसे बदलते हैं। बदला हुआ पॉड पुश की गई डिवाइस फ़ाइल भी खो देता है, इसलिए Relay चार्ट के `devices` पर लौट जाता है, और वह OPC UA क्लाइंट सर्टिफ़िकेट भी खो देता है, इसलिए हर सुरक्षित सर्वर Relay पर फिर शुरू से भरोसा करता है। इंस्टॉल नोट्स वह चेतावनी छापते हैं। यह ट्रायल के लिए ठीक है, और जिस Relay की रीडिंग मायने रखती हैं वह PVC रखता है।

पुश की गई डिवाइस फ़ाइल उसी वॉल्यूम पर रहती है, `/data/pushed-devices.json` में (चार्ट के मानों में `pushedDevicesFile`)। जब तक वह मौजूद है, रीस्टार्ट, रीशेड्यूल और `devices` बदलने वाले `helm upgrade` के पार भी चार्ट के `devices` पर भारी रहती है। Relay लॉग करता है कि वह किस फ़ाइल से बूट हुआ। चार्ट की सूची पर लौटने के लिए, Relay के कनेक्ट रहते Gateway पर `DELETE /api/fleet/{id}/config` से पुश हटाएँ, और वह उसी पल चार्ट की सूची पर आ जाता है। पुश लाइव भी लागू होता है, बिना रीस्टार्ट के।

## Podman Quadlet से बॉक्स पर इंस्टॉल करें

किसी क्लस्टर से बाहर के कम लागत वाले बॉक्स या इंडस्ट्रियल PC पर Quadlet इस्तेमाल करें। यह कंटेनर को असली systemd सेवा बना देता है। सेवा बिना किसी के लॉगिन किए बूट पर शुरू होती है, मरने पर दोबारा चालू होती है और जर्नल में लॉग करती है। यह यूनिट Podman 4.9.3 पर चलाई गई, और इसकी कुंजियाँ Podman 5.8.6 के `quadlet` बाइनरी से जाँची गईं। Debian Bookworm के साथ Podman 4.3 आता है जिसमें Quadlet नहीं है, इसलिए Trixie या नया इस्तेमाल करें।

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

अगर आपका ब्रोकर अनाम कनेक्शन लेता है, तो सीक्रेट छोड़ दें और `Secret=` पंक्ति हटा दें, जो अलग-थलग OT नेटवर्क के लिए ठीक है। डिवाइस फ़ाइल माउंट पर `:Z` SELinux के लिए है, और जिस डिस्ट्रो में वह नहीं है वहाँ हानिरहित है।

बॉक्स से डिवाइस बदलने के लिए फ़ाइल संपादित करें और `sudo systemctl restart relay.service` चलाएँ। Gateway से पुश की गई डिवाइस फ़ाइल को इसमें से कुछ नहीं चाहिए, क्योंकि वह लाइव लागू होती है। जब तक पुश मौजूद है, वही Relay चलाता है और उसी से बूट होता है, इसलिए लोकल फ़ाइल में आपके बदलाव तब लागू होते हैं जब आप Gateway पर `DELETE /api/fleet/{id}/config` से पुश हटाते हैं। कुछ गड़बड़ लगे तो सबसे पहले `sudo journalctl -u relay.service` देखें। Relay बताता है कि वह किस फ़ाइल पर है, और उसने डिवाइस फ़ाइल या पुश क्यों अस्वीकार किया, और उसे पढ़ने में आपके JSON पर शक करने से कम समय लगता है।

### Podman को Relay अपडेट करने और खराब इमेज को रोलबैक करने दें

यूनिट `:stable` को फ़ॉलो करती है, और Podman उसका टाइमर चालू होने पर उसे आगे बढ़ाता है:

```bash
sudo systemctl enable --now podman-auto-update.timer
```

जब टाइमर चलता है, Podman `:stable` खींचता है, और डाइजेस्ट बदला हो तो यूनिट को नई इमेज पर रीस्टार्ट करता है। यूनिट तब तक ऊपर नहीं मानी जाती जब तक Relay का अपना हेल्थचेक पास न हो, इसलिए अगर नई इमेज कभी पास न करे तो Podman पिछली को वापस रखकर शुरू कर देता है। जो रिलीज़ शुरू नहीं हो सकती उसकी कीमत एक बॉक्स पर कुछ मिनट है, और Relay बंद नहीं रहता। फ़ॉरवर्ड कतार और पुश की गई डिवाइस फ़ाइल डेटा वॉल्यूम पर रहती हैं, जिसे नई इमेज नहीं छूती। Gateway की फ़्लीट सूची हर Relay का वर्शन और इमेज डाइजेस्ट दिखाती है और किसी के बदलने पर एक पंक्ति लॉग करती है।

Podman चलने पर मशीन के हर लेबल वाले कंटेनर को अपडेट करता है, सिर्फ़ इसे नहीं। जो साइट चाहती है कि कोई व्यक्ति तय करे कि कब, उसके पास दो विकल्प हैं, दोनों `deploy/quadlet/` में। `relay-hold.conf` अपडेट तब तक रोकता है जब तक Gateway का कोई एडमिन `POST /api/fleet/{id}/update` से उन्हें मंज़ूर न करे, और उसे पूरी मशीन के लिए टाइमर बंद चाहिए। `update-window.conf` टाइमर को सिर्फ़ एक विंडो में चलने देता है, जैसे रविवार 03:00। Gateway सूची देता है कि हर Relay अभी क्या चला रहा है। होल्ड को एक असली अपडेट के साथ चलाया गया जो 30 सेकंड रोका गया और फिर मंज़ूरी पर लिया गया, और संदर्भ पेज [Relay अपडेट करना](/hi/relay/reference/#relay-अपडेट-करना) में वह सब है जो वह कर सकता है और नहीं कर सकता।

## एक Gateway से हर Relay संभालें

Gateway में फ़्लीट प्रबंधन डिफ़ॉल्ट रूप से चालू है। `HOTLOOP_FLEET_BROKER` न हो तो वह Gateway के अपने एम्बेडेड ब्रोकर पर सुनता है, इसलिए Gateway की ओर इशारा करने वाला Relay बिना किसी कॉन्फ़िगरेशन के दिख जाता है। कोई और ब्रोकर इस्तेमाल करने के लिए `HOTLOOP_FLEET_BROKER` को उस ब्रोकर की ओर करें जिस पर Relay पब्लिश करते हैं, ज़रूरत हो तो `HOTLOOP_FLEET_USER`, `HOTLOOP_FLEET_PASSWORD` और `HOTLOOP_FLEET_TLS` के साथ। Gateway चार्ट के अपने कोई फ़्लीट मान नहीं हैं, इसलिए वे उसके `extraEnv` में जाते हैं:

```yaml
extraEnv:
  - name: HOTLOOP_FLEET_ENABLED
    value: "true"
  - name: HOTLOOP_FLEET_BROKER
    value: tcp://gateway.plant.local:1883
```

फिर हर Relay को उसके ग्रुप और नोड से रजिस्टर करें। ब्रोकर पर दिखने वाला Relay रजिस्टर करने पर फ़्लीट का सदस्य बन जाता है। `fleet.write` वाले यूज़र के रूप में यह `/api/fleet` पर `POST` करें:

```json
{
  "id": "press-line-3",
  "name": "Press line 3",
  "group": "Plant1",
  "nodeId": "press-line-3",
  "statusUrl": "http://press-line-3.hotloop.svc:8081"
}
```

`statusUrl` वैकल्पिक है। इसके बिना Gateway birth और death से ऑनलाइन और ऑफ़लाइन जानता है। इसके साथ Gateway कतार की गहराई और डिवाइस गिनती के लिए Relay का `/status` भी पोल करता है। जिस Relay तक वह नहीं पहुँच पाता वह पहुँच से बाहर दिखता है, कभी सेहतमंद शून्य नहीं। ऊपर की Quadlet यूनिट 8081 को `127.0.0.1` पर पब्लिश करती है। `PublishPort=` बदलें ताकि दूसरे बॉक्स पर Gateway `/status` तक पहुँचे, और तब उस नेटवर्क का कोई भी पहुँच सकता है।

तब से Gateway Relay को ट्रैक करता है। वह `POST /api/fleet/{id}/rebirth`, `POST /api/fleet/{id}/restart`, `POST /api/fleet/{id}/update` या `POST /api/fleet/{id}/config` भेज सकता है। आखिरी पुश है, 4.17.0 से उपलब्ध और 4.18.10 से लाइव लागू। `DELETE /api/fleet/{id}/config` पुश हटाता है, और Relay उसी पल अपनी लोकल फ़ाइल पर लौट आता है। आप यह सब API और MCP से चलाते हैं। इनमें से किसी पर निर्भर होने से पहले ब्रोकर की ACL कस दें ताकि सिर्फ़ Gateway कमांड और डिवाइस फ़ाइलें पब्लिश कर सके। [ओवरव्यू](/hi/relay/overview/#इसे-आदेश-कौन-दे-सकता-है) बताता है कि क्यों।

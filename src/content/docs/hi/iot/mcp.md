---
title: "एजेंट एक्सेस"
description: "एजेंट को पूरा प्लांट पढ़ने दें और केवल वही छूने दें जो आपने सक्रिय किया है, राइट गेट से, हर राइट के साथ दर्ज बताए गए कारण के साथ।"
---

:::note[जो आने वाला है, वह भी शामिल है]
इस पेज का कुछ हिस्सा HotLoop core 4.33.1 से नया है, इसलिए आपके इंस्टॉल में क्या है, यह [रिलीज़ नोट्स](/hi/releases/) में है।
:::

आपके एजेंट एक ऑडिट होने वाले दरवाज़े से प्लांट को पढ़ और चला सकते हैं। Gateway दोनों दिशाओं में MCP बोलता है, इसलिए एजेंट HotLoop को कॉल करता है और ऑटोमेशन नियम कहीं और के टूल को।

डिज़ाइन का नियम है कि **एजेंट किसी भी दूसरे कॉलर जैसा ही एक कॉलर है**। टूल उसी कैश से पढ़ते हैं जिससे UI पढ़ता है और उसी गेट से लिखते हैं जिससे UI लिखता है। कोई विशेषाधिकार वाला रास्ता नहीं, कोई बाइपास नहीं और कोई अलग नीति नहीं। एजेंट की वह हर लिखाई अस्वीकार होती है जो ऑपरेटर की होती, और सफल लिखाई उसी ऑडिट टेबल में कर्ता के आगे `mcp:` के साथ दर्ज होती है।

## सेवा देना

### HTTP पर

यह डिफ़ॉल्ट रूप से ऐप के पोर्ट पर `/mcp` पर चालू है। एक बेयरर टोकन इसे सुरक्षित रखता है, और चार्ट वह टोकन रिलीज़ के Secret में बनाता है।

```bash
kubectl -n hotloop get secret <release> \
  -o jsonpath='{.data.mcp-token}' | base64 -d
```

क्लस्टर के भीतर, एंडपॉइंट है:

```
http://<release>.<namespace>.svc.cluster.local:8080/mcp
```

टोकन की जांच हैंडलर के आगे बैठी है, इसलिए बिना प्रमाणीकरण वाला कॉलर यह गिन भी नहीं सकता कि क्या मौजूद है। `mcp.token` खाली छोड़ने पर चार्ट एक बनाता है, डिफ़ॉल्ट डिप्लॉयमेंट गलती से खुला वाला नहीं है। इसे NetworkPolicy के साथ मिलाएं; टोकन बचाव की दूसरी पंक्ति है, अकेली नहीं।

एंडपॉइंट कभी खुला नहीं रहता। बाइनरी को `HOTLOOP_MCP_TOKEN` के बिना चलाएँ (एक Quadlet यूनिट, एक सादा `hotloop`) तो वह पहली शुरुआत पर एक टोकन बनाती है। वह उसे अपने डेटाबेस में रखती है, इसलिए रीस्टार्ट के बाद, हर रेप्लिका पर और रीस्टोर के बाद वही टोकन लौटता है। `hotloop mcp-token` उसे छापता है (लॉग बताता है कि उसने एक बनाया, यह कभी नहीं कि वह क्या है)। अपना टोकन चुनने के लिए `HOTLOOP_MCP_TOKEN` सेट करें; `HOTLOOP_MCP_OIDC_*` सेट होने पर एंडपॉइंट लॉगिन लेता है और अपना कोई टोकन नहीं रखता। जो क्लाइंट पहले बिना कुछ भेजे सादी बाइनरी से जुड़ता था, उसे अब `401` मिलता है जब तक वह `Authorization: Bearer <that token>` न भेजे।

### Vord लॉगिन या हब असर्शन के साथ

स्थिर टोकन बताता है कि कौन-सा क्लाइंट कॉल कर रहा है; यह नहीं बता सकता कि कौन-सा व्यक्ति। OIDC सेट होने पर `/mcp` `Authorization: Bearer <jwt>` भी लेता है, और सत्यापित व्यक्ति का ईमेल ऑडिट एक्टर बन जाता है: राइट `mcp:<client name>` की जगह `mcp:support@example.com` के रूप में दर्ज होता है। इसके बिना व्यवहार नहीं बदलता, और स्थिर टोकन उसके बगल में काम करता रहता है (स्थिर टोकन सेट न होने पर केवल सत्यापित JWT अंदर आता है)।

| वेरिएबल | चार्ट मान | क्या करता है |
|---|---|---|
| `HOTLOOP_MCP_OIDC_ISSUER` | `mcp.oidc.issuer` | Vord realm का URL; उसके एक्सेस टोकन स्वीकार करता है |
| `HOTLOOP_MCP_OIDC_AUDIENCE` | `mcp.oidc.audience` | वह `aud` जो हर टोकन में होना चाहिए; इन दोनों में से किसी के साथ आवश्यक |
| `HOTLOOP_MCP_OIDC_HUB_JWKS_URL` | `mcp.oidc.hubJwksUrl` | पहचान हब की असर्शन कुंजियां; उसके असर्शन स्वीकार करता है |
| `HOTLOOP_MCP_OIDC_REQUIRED_ROLE` | `mcp.oidc.requiredRole` | realm की एक भूमिका जो कॉलर के पास होनी चाहिए |
| `HOTLOOP_MCP_OIDC_WRITE_ROLE` | `mcp.oidc.writeRole` | प्रति कॉलर राइट सीमित करता है, नीचे देखें |

Vord एक्सेस टोकन को जारीकर्ता के JWKS से जाँचा जाता है, जो उसके डिस्कवरी दस्तावेज़ से मिलता है, दस मिनट कैश रहता है और अनजान `kid` आने पर दोबारा लाया जाता है। केवल RS256 या ES256 पास होते हैं। टोकन में जारीकर्ता के बराबर `iss`, ऑडियंस वाला `aud`, 30 सेकंड की छूट के साथ `exp` और `nbf`, और `email` (या `preferred_username`) क्लेम चाहिए। Vord डिफ़ॉल्ट रूप से `aud` में केवल `account` रखता है; आपने जो ऑडियंस तय की है उसके लिए क्लाइंट स्कोप को एक ऑडियंस मैपर दें।

हब असर्शन `typ` `fb-assert+jwt`, EdDSA, `iss` `fireball-hub`, `aud` कॉन्फ़िगर किया गया ऑडिएंस (Hub मॉड्यूल `hotloop` भेजता है), समाप्त नहीं हुआ, Hub के JWKS की किसी कुंजी से हस्ताक्षरित होता है। कोई `jti` रीप्ले कैश नहीं है: एक टूल कॉल कई HTTP अनुरोध हैं (initialize, फिर कॉल) जो वही असर्शन लेकर चलते हैं, जो 60 s जीता है। जब Hub कहता है कि कॉल किसी और की ओर से हो रही है (`acting_as`), एक्टर `mcp:<email> for <acting_as email>` पढ़ा जाता है।

राइट को अब भी `HOTLOOP_ALLOW_WRITES` चाहिए, मास्टर स्विच; टोकन इसे कभी नहीं बढ़ाता। `HOTLOOP_MCP_OIDC_WRITE_ROLE` उन्हें प्रति कॉलर सीमित करता है: `hotloop:hotloop.write` का मतलब क्लाइंट `hotloop` पर Vord क्लाइंट भूमिका `hotloop.write` (`resource_access.hotloop.roles`), सादा नाम का मतलब realm भूमिका, और Hub असर्शन को `abilities` में भूमिका का नाम रखना होगा। जिस कॉलर के पास यह नहीं है वह पढ़ सकता है लेकिन `write_tag`, `call_service`, `run_script`, `apply_recipe`, `trigger_automation` और कॉन्फ़िगरेशन बदलने वाला हर टूल अस्वीकार करता है। स्थिर टोकन इससे सीमित नहीं है।

### stdio पर

वही बाइनरी `--mcp-stdio` के साथ stdin और stdout पर MCP परोसती है, उस क्लाइंट के लिए जो उसे सीधे चलाता है। बाकी सब भी शुरू होता है, इसलिए एजेंट खोखले सर्वर की जगह जीवित प्लांट देखता है।

```json
{
  "mcpServers": {
    "hotloop": {
      "command": "/usr/local/bin/hotloop",
      "args": ["--mcp-stdio"],
      "env": {
        "HOTLOOP_DB_HOST": "timescale.plant.local",
        "HOTLOOP_DB_PASSWORD": "…"
      }
    }
  }
}
```

stdio मोड में सारी लॉगिंग stderr पर जाती है। stdout पर लिखी कोई भी चीज़ प्रोटोकॉल स्ट्रीम को बिगाड़ देगी।

## टूल

एक सौ सतासी: सत्ताईस जो प्लांट को पढ़ते और कमांड देते हैं, पचहत्तर जो उसकी कॉन्फ़िगरेशन बदलते हैं ([नीचे](#कॉन्फ़िगरेशन-बदलना)), बयालीस रीड और ड्राई रन जो उनके साथ चलते हैं ([नीचे](#रीड-और-ड्राई-रन)) और तैंतालीस प्रशासन के लिए ([नीचे](#प्रशासन))।

| टूल | क्या करता है |
|---|---|
| `get_plant_status` | ऑनलाइन डिवाइस, लंबित अलार्म, राइट सक्षम हैं या नहीं |
| `list_devices` | प्रोटोकॉल, पते, स्थिति, टैग संख्या के साथ हर डिवाइस |
| `describe_device` | एक डिवाइस विस्तार में, उसके टैग और पोल आंकड़ों के साथ |
| `list_tags` | डिवाइस, नाम या विवरण से कैटलॉग खोजता है |
| `read_tag` | गुणवत्ता के साथ वर्तमान मान |
| `query_history` | ऐतिहासिक रीडिंग, कच्ची या बकेट में |
| `write_tag` | **किसी टैग को कमांड देता है** |
| `list_alarms` | अलार्म और उनकी ISA-18.2 स्थितियां |
| `ack_alarm` | ऑपरेटर की ओर से स्वीकार करता है |
| `list_automations` | नियम, रन की गिनती, अंतिम नतीजा |
| `trigger_automation` | एक नियम अभी चलाता है |
| `describe_protocol` | यह बिल्ड असल में क्या बोलता है |
| `recent_events` | सिस्टम लॉग, यह पता लगाने के लिए कि क्या किस क्रम में हुआ |
| `list_entities` | डोमेन, उपकरण नोड या लेबल से एंटिटी खोजता है, हर एक के लिए वे सेवाएं जो वह लेती है |
| `get_states` | एक या अधिक एंटिटी की वर्तमान स्थिति, गुणवत्ता और एट्रिब्यूट के साथ |
| `call_service` | **किसी एंटिटी को कमांड देता है**: `switch.turn_on`, `number.set_value` |
| `get_logbook` | स्थिति बदलाव, राइट, अलार्म, रन और कॉन्फ़िगरेशन बदलाव की एक ही समयरेखा, एंटिटी, उपकरण नोड, एक्टर या प्रकार के अनुसार |
| `list_scripts` | प्लांट की स्क्रिप्ट, हर एक जो फ़ील्ड लेती है, वह चल रही है या नहीं, उसका अंतिम रन |
| `run_script` | **एक स्क्रिप्ट चलाता है**, या `dryRun` से पूछता है कि वह अभी क्या करेगी |
| `list_recipes` | प्लांट की रेसिपी: क्रम में लक्ष्य, पैरामीटर, पूर्व शर्त, संस्करण, अंतिम अनुप्रयोग |
| `validate_recipe` | क्या रेसिपी अभी लागू होगी? हर वह कारण जिससे वह अस्वीकार होगी; कुछ नहीं लिखा जाता |
| `apply_recipe` | **एक रेसिपी लागू करता है**: पूरी जांची गई, क्रम में लिखी गई, वापस पढ़ी गई |
| `list_blueprints` | वे ब्लूप्रिंट जो लोग नियम बनाने के लिए भरते हैं, उनके इनपुट और संस्करण |
| `preview_blueprint` | दिए गए इनपुट के साथ ब्लूप्रिंट जो नियम बनाएगा, और वह अभी क्या करेगा; कुछ नहीं बनाता |
| `find_network_client` | प्लांट नेटवर्क पर डिवाइस कहाँ है: उसका स्विच पोर्ट, पोर्ट पर लिंक है या नहीं, UniFi कंसोल ने उसे आखिरी बार कब देखा, और निगरानी वाले के लिए वह कहाँ का है और क्या वह हटा है |
| `get_network_topology` | प्लांट नेटवर्क जैसा UniFi कंसोल उसे बनाता है: क्या किससे जुड़ा है, हर डिवाइस की स्थिति, और वे HotLoop डिवाइस जो उसके गिरने पर अपना नेटवर्क खो देते हैं |
| `get_network_events` | UniFi कंसोल की बताई सबसे नई घटनाएं, और उसका इवेंट वेबसॉकेट जीवित है या नहीं |

### एंटिटी

एंटिटी वह है जिसे लोग प्लांट की किसी चीज़ का नाम देते हैं, `sensor.zone_1_temperature` या `switch.conveyor_run`, जो एक या अधिक टैग को लपेटती है। देखें [एंटिटी](/hi/iot/entities/)। एजेंट के लिए वे आम तौर पर बेहतर पकड़ हैं: नाम का मतलब होता है, और एंटिटी जानती है कि उसके साथ क्या किया जा सकता है।

`list_entities` `domain`, `equipment`, `label` और `query` (entity_id या नाम का कोई हिस्सा) से छाँटता है। `equipment` उपकरण ट्री का एक नोड है, id, नाम, या `Plant A/Packing` जैसे नामों के पाथ से। वह उसके और उसके नीचे की हर चीज़ से मेल खाता है, और एंटिटी की अपनी जगह उसके डिवाइस की जगह पर भारी पड़ती है। `label` एक label_id या नाम है, और एंटिटी तब मेल खाती है जब वह लेबल उसके पास हो या उसके डिवाइस के पास। हर नतीजे में उसकी मौजूदा स्थिति और गुणवत्ता, और वे सेवाएँ होती हैं जो वह लेती है, `domain.service` के रूप में। बिना सेवा वाली एंटिटी रीड-ओनली है। सेवाएँ एंटिटी लेयर से आती हैं, इसलिए वहाँ जिस डोमेन को नई सेवा मिलती है वह यहाँ बिना किसी बदलाव के दिख जाता है।

`get_states` `entity_ids` लेता है और हर एक का जवाब उसकी स्थिति, गुणवत्ता, एट्रिब्यूट और `last_changed` से देता है। वह वही रेखा रखता है जो `read_tag` रखता है: `unknown` या `unavailable` स्थिति का जवाब इस नोट के साथ दिया जाता है कि वह मान नहीं है, अक्षम एंटिटी लापता कहने के बजाय कहती है कि वह अक्षम है, और खराब गुणवत्ता स्पष्ट लिखी जाती है।

`call_service` `domain`, `service`, `entity_id`, `data` और एक **आवश्यक** `reason` लेता है:

```
> call_service domain=number service=set_value entity_id=number.press_01_sp
    data={"value": 212.5} reason="operator asked for 212.5 on zone 1"
Called number.set_value on number.press_01_sp (was 210). Writes: 212.5 to press-01/Setpoint: written
```

यह `entity.Services` से गुज़रता है, वही रनर जो `POST /api/services/...` इस्तेमाल करता है, जो कॉल को Safe writes से लिखाई में बदल देता है। देखें [लिखाई](#राइट)।

### नेटवर्क

`find_network_client` शांत हो गए PLC के बारे में पहले सवाल का जवाब देता है: क्या यह PLC है, या उसका स्विच पोर्ट? इसे `deviceId` दें और यह उस डिवाइस के पुष्ट लिंक को उसके UniFi क्लाइंट तक अनुसरित करता है; इसे `query` दें (MAC, IP या नाम का हिस्सा) और यह HotLoop द्वारा पढ़े जाने वाले हर कंसोल में खोजता है। यह UniFi ड्राइवर की आख़िरी रीडिंग पढ़ता है, कंसोल को कभी नहीं, इसलिए लूप में पूछने वाला एजेंट कंसोल को कुछ नहीं खर्च कराता। इसका मतलब यह भी है कि `--mcp-stdio` सहायक जवाब देता है कि उसकी प्रक्रिया में कोई कंसोल नहीं पढ़ा जाता: वह कभी किसी में लॉगिन नहीं करता, क्योंकि उसके बगल का Gateway पहले से सत्र रखता है। Gateway के एंडपॉइंट से पूछें। देखें [UniFi Network](/hi/iot/unifi/)।

`get_network_topology` नक्शा है: हर स्विच, एक्सेस पॉइंट और गेटवे उसके नीचे जिससे वह जुड़ा है, दोनों सिरों के पोर्ट, लिंक, उस पर कितने क्लाइंट हैं, और वे HotLoop डिवाइस जो उसके नीचे के किसी क्लाइंट से लिंक हैं। यह आख़िरी हिस्सा ही असर का दायरा है, क्योंकि वह उन PLC के नाम बताता है जिनका नेटवर्क उस स्विच के जाने पर चला जाता है। जिस स्विच को कंसोल किसी से जुड़ा नहीं बताता, वह वैसा ही बताया जाता है और गेटवे के नीचे नहीं टाँगा जाता। `get_network_events` कंसोल के सबसे नए इवेंट हैं, नए पहले, कंसोल के अपने वाक्य के साथ, चेतावनी का झंडा जहाँ कंसोल उसे नकारात्मक कहे, और यह कि इवेंट वेबसॉकेट चालू है या नहीं। दोनों कंसोल का `deviceId` लेते हैं, जिसे तब छोड़ा जा सकता है जब HotLoop केवल एक पढ़ता हो। दोनों `find_network_client` की तरह ड्राइवर की पिछली रीड पढ़ते हैं, इसलिए कंसोल पर कुछ खर्च नहीं होता। `--mcp-stdio` हेल्पर में दोनों वही कहते हैं: उस प्रोसेस में कोई कंसोल नहीं पढ़ा जाता। पुराने इवेंट `get_logbook` में हैं, उस स्विच या एक्सेस पॉइंट के नीचे दर्ज जिसके बारे में वे थे।

### लॉगबुक

`get_logbook` वह टाइमलाइन है जो `GET /api/logbook` देता है (देखें [लॉगबुक](/hi/iot/logbook/)): स्टेट बदलाव, लिखे गए मान, अलार्म ट्रांज़िशन, ऑटोमेशन रन और कॉन्फ़िगरेशन बदलाव, नए पहले। वह `entity`, `equipment`, `actor`, `kinds` और पीछे जाने वाले `minutes` (डिफ़ॉल्ट एक दिन) से सीमित होती है। `equipment` एक id, नाम या पाथ है, और उसके नीचे की हर चीज़, और जो नाम दो नोड से मेल खाए वह त्रुटि है जो दोनों गिनाती है। `actor` नाम का एक हिस्सा है, इसलिए `mcp:` किसी भी एजेंट का किया सब कुछ ढूँढ़ता है। जिस पेज के बाद और है वह यह बताकर ख़त्म होता है कि अगले के लिए `before` में क्या देना है। "यह बिगड़ने से पहले क्या हुआ" के लिए यह `recent_events` से बेहतर है: उपकरण के अपने स्टेट बदलाव उसमें हैं, और Safe writes की पंक्तियाँ दो बार नहीं हैं।

### स्क्रिप्ट

स्क्रिप्ट किसी के एक बार लिखे चरणों का नामित क्रम है, जैसे CIP साइकिल या लाइन की सफ़ाई। फिर एजेंट कोई प्रक्रिया गढ़ने के बजाय प्लांट की अपनी प्रक्रिया चलाता है ([स्क्रिप्ट](/hi/iot/scripts/) देखें)। `list_scripts` बताता है कि हर एक क्या लेती है। `run_script` में `scriptId`, `fields`, एक **अनिवार्य** `reason` और दो स्विच होते हैं:

- `dryRun: true` स्क्रिप्ट को प्लांट के खिलाफ़ वैसे ही चलाकर देखता है जैसा वह है और बताता है, चरण दर चरण, क्या लिखा जाएगा और पहली चीज़ जो गेट अस्वीकार करेगा, गेट के अपने शब्दों में। कुछ नहीं लिखा या ऑडिट किया जाता। यह पहले पूछें।
- `wait: true` रन के खत्म होने पर जवाब देता है, उसके नतीजे और ट्रेस के साथ। इसके बिना जवाब रन id है, और `list_scripts` या `kinds: ["script"]` के साथ `get_logbook` बताता है कि वह कैसे खत्म हुआ।

रन स्क्रिप्ट का है, `script:<id>` के रूप में, स्रोत `mcp` के साथ, इसलिए हर राइट जो वह करती है गेट से ठीक `write_tag` की तरह मिलती है। राइट बंद होने पर (`HOTLOOP_ALLOW_WRITES`), `run_script` कुछ भी चलने से पहले अस्वीकार करता है, जैसे `trigger_automation` करता है; ड्राई रन का फिर भी जवाब दिया जाता है, और बताता है कि स्विच कारण है।

### रेसिपी

रेसिपी सेटपॉइंट का एक समूह है जिसे प्लांट साथ लागू करता है, एक उत्पाद ग्रेड या चेंजओवर, ताकि एजेंट प्लांट के अपने नंबर लोड करे, उन्हें एक एक करके लिखने की बजाय। देखें [सेटपॉइंट रेसिपी](/hi/iot/recipes/)। `list_recipes` हर एक के लक्ष्य क्रम में और वे पैरामीटर दिखाता है जो वह लेती है। `validate_recipe` पूछता है कि क्या कोई अभी लागू होगी और हर कारण देता है कि क्यों नहीं, बिना कुछ लिखे। `apply_recipe` `recipeId`, `params`, वैकल्पिक `version` और **आवश्यक** `reason` लेता है।

यह पहले पूरी जांची जाती है और पूरी अस्वीकार होती है, कुछ लिखे बिना, अगर कोई मान अस्वीकार होता; सीमा से बाहर के मान अस्वीकार होते हैं, कभी समायोजित नहीं। फिर लक्ष्य क्रम में एक कॉल id के तहत बाहर जाते हैं, पहला जो विफल हो बाकी को रोकता है, और कुछ पलटा नहीं जाता। जवाब बताता है, लक्ष्य दर लक्ष्य, क्या गया और डिवाइस ने मान वापस पढ़ा या नहीं। राइट एजेंट के हैं, स्रोत `mcp` के साथ, इसलिए गेट हर एक पर लागू होता है; राइट बंद होने पर (`HOTLOOP_ALLOW_WRITES`), `apply_recipe` कुछ जांचने से पहले अस्वीकार करता है। जो रेसिपी अपनी लागू करने की अनुमति का नाम लेती है वह उन लोगों के लिए है जिन्हें वह दी गई है, और एजेंट उनमें नहीं है।

### ब्लूप्रिंट

ब्लूप्रिंट एक बार लिखा गया नियम है जिसमें टाइप किए खाली स्थान हैं: कौन-सी मोटर, कितनी देर, कौन-सी सीमा। देखें [ब्लूप्रिंट](/hi/iot/blueprints/)। `list_blueprints` बताता है कि हर एक क्या लेता है। `preview_blueprint` `blueprintId`, `automationId` और `inputs` लेता है, और जवाब देता है कि वह कौन-सा नियम बनाएगा और वह नियम अभी चले तो क्या करेगा, हर राइट गेट की जांचों के सामने रखी जाती है। इनपुट ठीक वैसे जांचे जाते हैं जैसे स्क्रीन जांचती है: सीमा से बाहर अस्वीकार होता है, समायोजित नहीं।

`instantiate_blueprint` नियम बनाता है, उस रूट से जो Blueprints स्क्रीन इस्तेमाल करती है: वही जाँचें, और नियम लॉगबुक में एजेंट को बनाने वाले के रूप में दर्ज होता है। नियम उपकरण को हर बार कमांड देने का स्थायी आदेश है जब उसका ट्रिगर चले, इसलिए एजेंट पहले देखता है: `preview_blueprint` कुछ स्टोर नहीं करता और कुछ नहीं लिखता, और लिखाई चालू हो या न हो, जवाब देता है। बनाए गए नियम की हर लिखाई जो वह आगे करता है Safe writes से मिलती है, जैसे किसी व्यक्ति के बनाए नियम के लिए। देखें [कॉन्फ़िगरेशन बदलना](#कॉन्फ़िगरेशन-बदलना)।

## कॉन्फ़िगरेशन बदलना

एजेंट जो कुछ पढ़ सकता है, उसे बदल भी सकता है। ऊपर के जो टूल प्लांट को पढ़ते हैं उनके बदलने वाले जोड़ीदार हैं, सत्तर। कोई भी दूसरा कार्यान्वयन नहीं है। हर एक REST API का एक रूट है, और कॉल उस रूट के अपने हैंडलर से गुज़रती है। वैलिडेशन, अनुमति की जाँच, रनटाइम रीलोड और ऑडिट पंक्ति रूट की हैं, और एक्टर एजेंट है (`mcp:<client>`, या Vord लॉगिन के साथ `mcp:<email>`)। बिना ड्राइवर वाले डिवाइस को उन्हीं शब्दों में ठुकराया जाता है जो स्क्रीन दिखाती है। वैसे ही वह नियम जो कंपाइल नहीं होता, रेंज से बाहर का ब्लूप्रिंट इनपुट, और वह टैग जिसके लिए खोजा गया डिवाइस स्वीकार नहीं किया गया। कुछ नहीं बदलता।

हर एक रूट के पथ मान नाम से लेता है (`id`, `device`, `name`...), `body`, वही JSON जो API लेता है ([HTTP API](/hi/iot/api/) में हर body है), और एक **आवश्यक** `reason`। कारण सिस्टम लॉग में `config` पंक्ति के रूप में रूट की अपनी पंक्ति के बगल में दर्ज होता है, बदली गई चीज़ के विरुद्ध।

```
> save_tag reason="the setpoint, writable between 0 and 100" body={"deviceId":"press-01",
    "name":"Setpoint","address":"holding:5:uint16","dataType":"int16","enabled":true,
    "writable":true,"hasRange":true,"minValue":0,"maxValue":100}
save_tag done.
{ ...the tag as stored... }
```

उनके आगे जो खड़ा है वही है जो `write_tag` के आगे खड़ा है, मास्टर स्विच को छोड़कर, क्योंकि स्क्रीन को भी कॉन्फ़िगरेशन बदलने के लिए उसकी ज़रूरत नहीं होती:

1. `HOTLOOP_ALLOW_MCP_WRITES`, डिफ़ॉल्ट रूप से चालू, चालू होना चाहिए।
2. जिस कॉलर के लिए `HOTLOOP_MCP_OIDC_WRITE_ROLE` सेट है उसके पास वह होनी चाहिए।
3. कॉल एक अनुमति लेकर चलती है, वह जो उसका रूट मांगता है (नीचे तीसरा कॉलम), और कुछ नहीं। रूट एजेंट को वैसे ही जवाब देता है जैसे उस अनुमति के बिना किसी इंसान को, और एक टेस्ट तालिका की हर पंक्ति को असली रूट और उस अनुमति से बांधता है जो वह रूट मांगता है।
4. एक कारण।

उपकरण को कमांड देना अब भी `write_tag`, `call_service`, `run_script`, `apply_recipe` और `trigger_automation` है, `HOTLOOP_ALLOW_WRITES` चालू और टैग के लिखने योग्य चिह्न और सीमा के पूरा होने के साथ। टैग, नियम, स्क्रिप्ट या रेसिपी को लिखने योग्य बनाना कॉन्फ़िगरेशन है: वह तब तक कुछ कमांड नहीं करता जब तक इस्तेमाल न हो, और जो वह तब कमांड करता है वह गेट से होकर जाता है।

प्रशासक के अपने कार्य भी टूल हैं, नीचे [प्रशासन](#प्रशासन) में। खोजे गए डिवाइस को स्वीकार करना यहां है, जैसे स्क्रीन पर; उस पर के पॉइंट को अब भी राइट के लिए एक-एक करके सक्रिय करना होगा।

टूल `--mcp-stdio` में भी मौजूद हैं: प्रक्रिया वही API सर्वर बनाती है, और अपना पोर्ट कभी नहीं खोलती।

**डिवाइस और टैग**

| टूल | रूट | अनुमति |
|---|---|---|
| `save_device` | `POST /api/devices` | `devices.write` |
| `delete_device` | `DELETE /api/devices/{id}` | `devices.write` |
| `set_device_enabled` | `POST /api/devices/{id}/enabled` | `devices.write` |
| `import_device_tags` | `POST /api/devices/{id}/import` | `tags.write` |
| `save_tag` | `POST /api/tags` | `tags.write` |
| `delete_tag` | `DELETE /api/tags/{device}/{name}` | `tags.write` |
| `set_device_labels` | `PUT /api/devices/{id}/labels` | `equipment.write` |
| `set_device_network` | `PUT /api/devices/{id}/network` | `devices.write` |
| `clear_device_network` | `DELETE /api/devices/{id}/network` | `devices.write` |

**डिस्कवरी और ब्रोकर**

| टूल | रूट | अनुमति |
|---|---|---|
| `accept_discovered_device` | `POST /api/discovery/{source}/{key}/accept` | `devices.write` |
| `ignore_discovered_device` | `POST /api/discovery/{source}/{key}/ignore` | `devices.write` |
| `unignore_discovered_device` | `POST /api/discovery/{source}/{key}/unignore` | `devices.write` |
| `apply_discovery_review` | `POST /api/discovery/{source}/{key}/review/apply` | `devices.write` |
| `reject_discovery_review` | `POST /api/discovery/{source}/{key}/review/reject` | `devices.write` |
| `accept_network_find` | `POST /api/network-discovery/{key}/accept` | `devices.write` |
| `ignore_network_find` | `POST /api/network-discovery/{key}/ignore` | `devices.write` |
| `unignore_network_find` | `POST /api/network-discovery/{key}/unignore` | `devices.write` |
| `probe_network` | `POST /api/network-discovery/probe` | `devices.write` |
| `create_mqtt_broker` | `POST /api/mqtt/brokers` | `devices.write` |
| `update_mqtt_broker` | `PUT /api/mqtt/brokers/{id}` | `devices.write` |
| `delete_mqtt_broker` | `DELETE /api/mqtt/brokers/{id}` | `devices.write` |
| `probe_integration` | `POST /api/integrations/{id}/probe` | `devices.write` |
| `setup_integration` | `POST /api/integrations/{id}/setup` | `devices.write` |

**UniFi**

| टूल | रूट | अनुमति |
|---|---|---|
| `mark_unifi_network_ot` | `PUT /api/unifi/{id}/networks/{network}` | `devices.write` |
| `accept_unifi_known_device` | `PUT /api/unifi/{id}/networks/{network}/known/{mac}` | `devices.write` |
| `forget_unifi_known_device` | `DELETE /api/unifi/{id}/networks/{network}/known/{mac}` | `devices.write` |
| `accept_all_unifi_known_devices` | `POST /api/unifi/{id}/networks/{network}/accept-all` | `devices.write` |
| `create_unifi_starter_alarms` | `POST /api/unifi/{id}/starter-alarms` | `alarms.write` |

**एंटिटी, हेल्पर, उपकरण, लेबल**

| टूल | रूट | अनुमति |
|---|---|---|
| `create_entity` | `POST /api/entities` | `entities.write` |
| `update_entity` | `PUT /api/entities/{entity_id}` | `entities.write` |
| `delete_entity` | `DELETE /api/entities/{entity_id}` | `entities.write` |
| `create_energy_meter` | `POST /api/energy/meters` | `energy.write` |
| `update_energy_meter` | `PUT /api/energy/meters/{id}` | `energy.write` |
| `delete_energy_meter` | `DELETE /api/energy/meters/{id}` | `energy.write` |
| `set_camera_recording` | `PUT /api/cameras/{id}/recording` | `devices.write` |
| `record_camera_now` | `POST /api/cameras/{id}/record` | `devices.write` |
| `delete_camera_recording` | `DELETE /api/cameras/{id}/recording` | `devices.write` |
| `create_helper` | `POST /api/helpers` | `entities.write` |
| `update_helper` | `PUT /api/helpers/{entity_id}` | `entities.write` |
| `delete_helper` | `DELETE /api/helpers/{entity_id}` | `entities.write` |
| `create_equipment` | `POST /api/equipment` | `equipment.write` |
| `update_equipment` | `PUT /api/equipment/{id}` | `equipment.write` |
| `delete_equipment` | `DELETE /api/equipment/{id}` | `equipment.write` |
| `create_label` | `POST /api/labels` | `equipment.write` |
| `update_label` | `PUT /api/labels/{label_id}` | `equipment.write` |
| `delete_label` | `DELETE /api/labels/{label_id}` | `equipment.write` |

**अलार्म**

| टूल | रूट | अनुमति |
|---|---|---|
| `save_alarm` | `POST /api/alarms` | `alarms.write` |
| `delete_alarm` | `DELETE /api/alarms/{id}` | `alarms.write` |
| `shelve_alarm` | `POST /api/alarms/{id}/shelve` | `alarms.ack` |
| `unshelve_alarm` | `POST /api/alarms/{id}/unshelve` | `alarms.ack` |

**ऑटोमेशन और ब्लूप्रिंट**

| टूल | रूट | अनुमति |
|---|---|---|
| `save_automation` | `POST /api/automations` | `automations.write` |
| `delete_automation` | `DELETE /api/automations/{id}` | `automations.write` |
| `set_automation_enabled` | `POST /api/automations/{id}/enabled` | `automations.write` |
| `upgrade_blueprint_automation` | `POST /api/automations/{id}/blueprint-upgrade` | `blueprints.apply` |
| `instantiate_blueprint` | `POST /api/blueprints/{id}/instantiate` | `blueprints.apply` |
| `create_blueprint` | `POST /api/blueprints` | `blueprints.write` |
| `update_blueprint` | `PUT /api/blueprints/{id}` | `blueprints.write` |
| `delete_blueprint` | `DELETE /api/blueprints/{id}` | `blueprints.write` |
| `save_protocol_definition` | `POST /api/protocols/defs` | `protocols.write` |
| `delete_protocol_definition` | `DELETE /api/protocols/defs/{id}` | `protocols.write` |

**स्क्रिप्ट और रेसिपी**

| टूल | रूट | अनुमति |
|---|---|---|
| `create_script` | `POST /api/scripts` | `scripts.write` |
| `update_script` | `PUT /api/scripts/{id}` | `scripts.write` |
| `delete_script` | `DELETE /api/scripts/{id}` | `scripts.write` |
| `stop_script` | `POST /api/scripts/{id}/stop` | `scripts.run` |
| `create_recipe` | `POST /api/recipes` | `recipes.write` |
| `capture_recipe` | `POST /api/recipes/capture` | `recipes.write` |
| `update_recipe` | `PUT /api/recipes/{id}` | `recipes.write` |
| `delete_recipe` | `DELETE /api/recipes/{id}` | `recipes.write` |

**Glass स्क्रीन और बोर्ड**

| टूल | रूट | अनुमति |
|---|---|---|
| `create_dashboard` | `POST /api/dashboards` | `dashboards.write` |
| `update_dashboard` | `PUT /api/dashboards/{id}` | `dashboards.write` |
| `delete_dashboard` | `DELETE /api/dashboards/{id}` | `dashboards.write` |
| `save_board` | `PUT /api/board` | `board.write` |

**इम्पोर्ट**

| टूल | रूट | अनुमति |
|---|---|---|
| `import_codesys_alarms` | `POST /api/alarms/import/codesys` | `alarms.write` |
| `screen_import` | `POST /api/dashboards/import` | `dashboards.write` |
| `perspective_import` | `POST /api/dashboards/import/perspective` | `dashboards.write` |

`import_codesys_alarms` वह फ़ाइल लेता है जो CODESYS IDE के Export Alarms ने लिखी, `contentBase64` या `content` के रूप में, उस `deviceId` के साथ जिसके ये अलार्म हैं और, अगर आप चाहें, `application` और `defaultPriority`। `contentBase64` डिस्क पर जैसे हैं वैसे बाइट हैं, जिन्हें IDE UTF-16 में लिखता है। `content` टेक्स्ट है, अगर वह आपके पास टेक्स्ट में हो। जैसा है वैसा छोड़ने पर वह केवल प्रिव्यू करता है: बताता है कि कौन से अलार्म आएँगे और कौन से नहीं, कुछ सेव नहीं करता, और कारण नहीं माँगता। `apply` true होने पर वह उन्हें अलार्म परिभाषाओं के रूप में सेव करता है, और तब उसे कारण और MCP राइट स्विच चाहिए, जैसे कॉन्फ़िगरेशन बदलने वाले हर टूल को।

`screen_export` Glass स्क्रीन को HotLoop स्क्रीन फ़ाइल ([स्क्रीन फ़ाइलें](/hi/iot/screen-file/)) के रूप में जवाब देता है, और `screen_import` एक लेता है, इसी इंस्टॉल पर या किसी दूसरे पर। वह पहले पूछता है: `dryRun` true है जब तक आप false न कहें, और ड्राई रन कुछ नहीं सहेजता और हर समस्या की सूची और `remap` के संदर्भों वाली रिपोर्ट से जवाब देता है। असली इम्पोर्ट को `dryRun` false, कारण और MCP राइट स्विच चाहिए, और जो id मौजूद है वह अस्वीकार होता है जब तक `replace` true न हो। स्क्रीन ग्राहक का डेटा है, इसलिए फ़ाइल वह तरीका है जिससे वह इंस्टॉल के बीच चलती है, कभी कोड नहीं।

`perspective_import` Ignition Perspective प्रोजेक्ट लेता है (गेटवे बैकअप या प्रोजेक्ट एक्सपोर्ट, `archiveBase64` के रूप में) और उसे Glass पैनल बनाकर लाता है, `providers` बताता है कि हर टैग प्रोवाइडर कौन-सा डिवाइस है ([Perspective इंपोर्ट](/hi/iot/perspective-import/))। वह पहले उसी तरह पूछता है: `dryRun` true है जब तक आप false न कहें, और रिपोर्ट हर वह व्यू, एलिमेंट और हैंडलर गिनाती है जो नहीं आया, और हर टैग जो गुम है। असली इंपोर्ट को `dryRun` false, एक वजह और MCP राइट स्विच चाहिए।

### रीड और ड्राई रन

जो एजेंट Glass स्क्रीन, ब्रोकर या उपकरण वृक्ष का नोड बदल सकता है, उसे पहले पढ़ना होगा कि वहाँ क्या है। इसलिए ऊपर का कोई टूल जिस हर ऑब्जेक्ट को बदलता है, उसके लिए यहाँ एक रीड है, और एडिटरों के ड्राई रन भी टूल हैं। हर एक एक रूट है जो अपने हैंडलर से वह रीड अनुमति लेकर चलता है जो वह रूट माँगता है। रीड बिना कारण और बिना लिखने वाले स्विच के जवाब देता है, और जिस कॉलर को लिखने की भूमिका बाहर रखती है, वह भी उन्हें चला सकता है, क्योंकि उनमें सिर्फ़ रीड अनुमति है। तीन ड्राई रन (`validate_automation`, `validate_script` और `browse_device`) कुछ नहीं बदलते; जो दो बॉडी जाँचते हैं, उनमें वह लिखने की अनुमति है जो उनका रूट माँगता है, इसलिए वे लिखने की भूमिका के पीछे ही रहते हैं।

| टूल | रूट | अनुमति |
|---|---|---|
| `list_alarm_definitions` | `GET /api/alarms` | `alarms.read` |
| `list_composite_entities` | `GET /api/entities/composites` | `entities.read` |
| `list_energy_meters` | `GET /api/energy/meters` | `energy.read` |
| `list_protocol_definitions` | `GET /api/protocols/defs` | `protocols.read` |
| `get_protocol_definition` | `GET /api/protocols/defs/{id}` | `protocols.read` |
| `check_protocol_definition` | `POST /api/protocols/defs/check` | `protocols.read` |
| `get_energy_meter` | `GET /api/energy/meters/{id}` | `energy.read` |
| `get_energy_summary` | `GET /api/energy/summary/{period}` | `energy.read` |
| `get_energy_series` | `GET /api/energy/series/{meter}/{period}/{step}` | `energy.read` |
| `get_home_energy` | `GET /api/energy/home/{period}` | `energy.read` |
| `list_cameras` | `GET /api/cameras` | `devices.read` |
| `list_camera_clips` | `GET /api/cameras/{id}/clips` | `devices.read` |
| `list_alarm_events` | `GET /api/alarms/events` | `alarms.read` |
| `screen_export` | `GET /api/dashboards/{id}/export` | `dashboards.read` |
| `list_dashboards` | `GET /api/dashboards` | `dashboards.read` |
| `get_dashboard` | `GET /api/dashboards/{id}` | `dashboards.read` |
| `get_board` | `GET /api/board` | `values.read` |
| `list_equipment` | `GET /api/equipment` | `equipment.read` |
| `get_equipment` | `GET /api/equipment/{id}` | `equipment.read` |
| `list_labels` | `GET /api/labels` | `equipment.read` |
| `get_label` | `GET /api/labels/{label_id}` | `equipment.read` |
| `list_discovered_devices` | `GET /api/discovery` | `devices.read` |
| `get_discovered_device` | `GET /api/discovery/{source}/{key}` | `devices.read` |
| `list_network_finds` | `GET /api/network-discovery` | `devices.read` |
| `get_network_find` | `GET /api/network-discovery/{key}` | `devices.read` |
| `list_integrations` | `GET /api/integrations` | `devices.read` |
| `list_mqtt_brokers` | `GET /api/mqtt/brokers` | `devices.read` |
| `get_blueprint` | `GET /api/blueprints/{id}` | `blueprints.read` |
| `get_script` | `GET /api/scripts/{id}` | `scripts.read` |
| `list_automation_runs` | `GET /api/runs` | `automations.read` |
| `list_script_runs` | `GET /api/scripts/{id}/runs` | `scripts.read` |
| `list_unifi_consoles` | `GET /api/unifi/consoles` | `devices.read` |
| `list_unifi_networks` | `GET /api/unifi/{id}/networks` | `devices.read` |
| `list_unifi_known_devices` | `GET /api/unifi/{id}/known` | `devices.read` |
| `get_device_network` | `GET /api/devices/{id}/network` | `devices.read` |
| `get_diagnostics` | `GET /api/diagnostics` | `status.read` |
| `list_writes` | `GET /api/writes` | `values.read` |
| `get_presence` | `GET /api/presence` | `presence.read` |
| `list_recipe_applications` | `GET /api/recipes/{id}/applications` | `recipes.read` |
| `browse_device` | `POST /api/devices/{id}/browse` | `devices.read` |
| `validate_automation` | `POST /api/automations/validate` | `automations.write` |
| `validate_script` | `POST /api/scripts/validate` | `scripts.write` |

### प्रशासन

उपयोगकर्ता खाते, सेटिंग, बैकअप, एस्केलेशन नीति, हिस्टोरियन गंतव्य, ब्रोकर लॉगिन, relay का बेड़ा और शेड्यूल्ड रिपोर्ट एडमिन के हैं, और वे भी टूल हैं: तैंतालीस, बाकी जैसे ही पैटर्न के। हर एक अपने हैंडलर से चलाया गया रूट है, उस अनुमति के साथ जो वह रूट माँगता है (`users.manage`, `settings.write`, `backup.run`, `fleet.restart`...), हर बदलाव की एक वजह और ऑडिट पंक्ति में एजेंट। जो रूट इनकार करता है वह एजेंट को उन्हीं शब्दों में इनकार करता है। रीड (`list_` और `get_` टूल) को वजह या राइट स्विच नहीं चाहिए, और फिर भी कॉल करने वाले की राइट भूमिका चाहिए जब कोई सेट हो, क्योंकि जो अनुमति वे रखते हैं वह एडमिन की है। बेड़े और रिपोर्ट के टूल केवल उसी उत्पाद में हैं जिसमें वह फ़ीचर है।

दो चीज़ें रूट की अपनी हैं और किसी टूल पर भरोसा करने से पहले जानने लायक हैं:

- **राइट स्विच का कोई रूट नहीं है।** `safety.allowWrites` और `safety.allowMcpWrites` डिप्लॉयमेंट के हैं (`HOTLOOP_ALLOW_WRITES`, `HOTLOOP_ALLOW_MCP_WRITES`), और `PUT /api/settings` उन्हें डिप्लॉयमेंट द्वारा सेट किए गए के रूप में अस्वीकार करता है। इसलिए `save_settings` वह बदलता है जो सेटिंग स्क्रीन बदल सकती है और स्विच के लिए वह इनकार उन्हीं शब्दों में जवाब देता है। एजेंट वह स्विच चालू नहीं कर सकता जिस पर उसके अपने राइट इंतज़ार करते हैं।
- **उपयोगकर्ता का पासवर्ड कॉल से होकर जाता है।** `create_user`, `reset_user_password` और PIN टूल अपने आर्गुमेंट में एक सीक्रेट लेते हैं, जैसे API। ऑडिट पंक्ति बदलाव और कारण का नाम लेती है और सीक्रेट का कभी नहीं।

**उपयोगकर्ता खाते**

| टूल | रूट | अनुमति |
|---|---|---|
| `list_users` | `GET /api/users` | `users.manage` |
| `create_user` | `POST /api/users` | `users.manage` |
| `update_user` | `PUT /api/users/{username}` | `users.manage` |
| `delete_user` | `DELETE /api/users/{username}` | `users.manage` |
| `reset_user_password` | `POST /api/users/{username}/password` | `users.manage` |
| `unlock_user` | `DELETE /api/users/{username}/lockout` | `users.manage` |
| `set_user_pin` | `PUT /api/users/{username}/pin` | `users.manage` |
| `clear_user_pin` | `DELETE /api/users/{username}/pin` | `users.manage` |
| `list_opcua_certificates` | `GET /api/opcua/certificates` | `users.manage` |
| `list_user_certificates` | `GET /api/users/{username}/certificates` | `users.manage` |
| `add_user_certificate` | `POST /api/users/{username}/certificates` | `users.manage` |
| `revoke_user_certificate` | `POST /api/users/{username}/certificates/{thumbprint}/revoke` | `users.manage` |
| `delete_user_certificate` | `DELETE /api/users/{username}/certificates/{thumbprint}` | `users.manage` |

**सेटिंग, बैकअप, सूचनाएं**

| टूल | रूट | अनुमति |
|---|---|---|
| `get_settings` | `GET /api/settings` | `settings.read` |
| `save_settings` | `PUT /api/settings` | `settings.write` |
| `list_backups` | `GET /api/backup` | `backup.read` |
| `run_backup` | `POST /api/backup` | `backup.run` |
| `restore_backup` | `POST /api/backup/{name}/restore` | `backup.restore` |
| `get_escalation` | `GET /api/notify/escalation` | `notify.escalation` |
| `save_escalation` | `PUT /api/notify/escalation` | `notify.escalation` |
| `send_test_notification` | `POST /api/notify/test` | `notify.test` |

**हिस्टोरियन लक्ष्य और ब्रोकर लॉगिन**

| टूल | रूट | अनुमति |
|---|---|---|
| `list_historian_targets` | `GET /api/historian/targets` | `settings.read` |
| `create_historian_target` | `POST /api/historian/targets` | `settings.write` |
| `update_historian_target` | `PUT /api/historian/targets/{id}` | `settings.write` |
| `delete_historian_target` | `DELETE /api/historian/targets/{id}` | `settings.write` |

क्रिएट और अपडेट टूल फ़ॉर्म जैसी ही बॉडी लेते हैं, इसलिए Kafka टारगेट की Kerberos, OAuth, क्लाइंट सर्टिफ़िकेट और स्कीमा रजिस्ट्री सेटिंग्स MCP से भी उसी तरह सेट होती हैं: `options` में (`sasl`, `kerberosRealm`, `kerberosKdc`, `oauthTokenUrl`, `clientCert`, `registryUrl`, `registryFormat` और बाक़ी) और `secrets` में (`clientKey`, `keytab`, `oauthSecret`, `registryPassword`), जो लिखे जाते हैं और कभी वापस नहीं पढ़े जाते: `list_historian_targets` बताता है कि कौन-से `secretsSet` में सहेजे गए हैं। [हिस्टोरियन टारगेट](/hi/iot/historian-targets/#साइन-इन-करना) देखें।
| `list_broker_logins` | `GET /api/broker/logins` | `users.manage` |
| `create_broker_login` | `POST /api/broker/logins` | `users.manage` |
| `update_broker_login` | `PUT /api/broker/logins/{name}` | `users.manage` |
| `delete_broker_login` | `DELETE /api/broker/logins/{name}` | `users.manage` |

**relay का बेड़ा (Gateway)**

| टूल | रूट | अनुमति |
|---|---|---|
| `list_fleet` | `GET /api/fleet` | `fleet.read` |
| `register_relay` | `POST /api/fleet` | `fleet.write` |
| `delete_relay` | `DELETE /api/fleet/{id}` | `fleet.write` |
| `rebirth_relay` | `POST /api/fleet/{id}/rebirth` | `fleet.rebirth` |
| `restart_relay` | `POST /api/fleet/{id}/restart` | `fleet.restart` |
| `update_relay` | `POST /api/fleet/{id}/update` | `fleet.update` |
| `set_relay_config` | `POST /api/fleet/{id}/config` | `fleet.config` |
| `clear_relay_config` | `DELETE /api/fleet/{id}/config` | `fleet.config` |

**निर्धारित रिपोर्ट (Gateway)**

| टूल | रूट | अनुमति |
|---|---|---|
| `list_reports` | `GET /api/reports` | `reports.read` |
| `get_report` | `GET /api/reports/{id}` | `reports.read` |
| `create_report` | `POST /api/reports` | `reports.write` |
| `update_report` | `PUT /api/reports/{id}` | `reports.write` |
| `delete_report` | `DELETE /api/reports/{id}` | `reports.write` |
| `run_report` | `POST /api/reports/{id}/run` | `reports.run` |

## संसाधन

| URI | सामग्री |
|---|---|
| `iiot://devices` | टैग के साथ डिवाइस ट्री, JSON के रूप में |
| `iiot://tags` | वर्तमान मानों के साथ टैग कैटलॉग |
| `iiot://alarms` | अलार्म परिभाषाएं, लाइव स्थिति और स्थिति संदर्भ |
| `iiot://protocols` | समर्थित प्रोटोकॉल, कंपाइल किए ड्राइवरों से |

संसाधन इसलिए हैं कि क्लाइंट पूरा नेमस्पेस एक रीड में खींच सके, एक-एक टूल कॉल से खोजने की बजाय।

## टूल क्या नहीं करेंगे

टूल इस तरह लिखे गए हैं कि कोई मॉडल गलती से अनिश्चितता को गोल न कर सके।

**बिना रीडिंग वाला टैग शून्य पढ़ने वाला टैग नहीं है।** `read_tag` कहता है `no reading has been taken for this tag yet`, या `this tag is not configured` अगर वह मौजूद नहीं। कोई भी मान नहीं लौटाता।

**खराब गुणवत्ता कही जाती है, जताई नहीं जाती।** रीडिंग `[quality: bad (the value is NOT known; do not treat it as a measurement)]` के रूप में लौटती हैं। सर्वर के निर्देश इसे दोहराते हैं। खराब रीडिंग का औसत न लें और किसी एक को मापन के रूप में रिपोर्ट न करें।

**`describe_protocol` झूठ नहीं बोल सकता।** उपलब्धता बाइनरी में कंपाइल किए ड्राइवरों से आती है, इसलिए टूल ऐसा प्रोटोकॉल नहीं बता सकता जो गेटवे के पास नहीं है।

**अस्वीकार एक जवाब है, ट्रांसपोर्ट की विफलता नहीं।** अस्वीकृत राइट `isError` के साथ टूल नतीजे के रूप में लौटता है, जिसका मतलब है कि कॉल सही बनी थी और जानबूझकर ठुकराई गई। यह प्रोटोकॉल त्रुटि नहीं जिसे दोबारा आज़माया जाए।

## राइट

MCP पढ़ता और लिखता है: वह उपकरण को कमांड देता है, और कॉन्फ़िगरेशन बदलता है ([ऊपर](#कॉन्फ़िगरेशन-बदलना))। `write_tag` असली उपकरण को हिलाता है, इसलिए टूल कॉल और मशीन के बीच वही चीज़ें खड़ी हैं जो ऑपरेटर के क्लिक और मशीन के बीच खड़ी हैं:

1. `HOTLOOP_ALLOW_WRITES`, पूरे डिप्लॉयमेंट का मास्टर स्विच, चालू होना चाहिए। इसके बंद होने पर कुछ नहीं लिखता: न UI, न API, न एजेंट।
2. टैग लिखने योग्य चिह्नित होना चाहिए। टैग तब तक केवल पढ़ने योग्य हैं जब तक कोई कुछ और न कहे, एक-एक करके।
3. मान टैग की कॉन्फ़िगर सीमा के भीतर होना चाहिए। वह **अस्वीकार होता है, काटा नहीं जाता**: जब किसी ने 500 मांगा हो तब 400 भेजना चुपचाप वह करना है जो मांगा गया उससे अलग है।

एक **कारण आवश्यक है** और राइट के बगल में दर्ज होता है। ऐसी ऑडिट पंक्ति जिसे छह महीने बाद कोई समझ न सके, किसी के न होने से मुश्किल से बेहतर है।

`call_service` को ठीक वही तीन मिलते हैं, क्योंकि वह उसी गेट से गुज़रने वाले लिखे गए मानों के सिवा कुछ नहीं है, और फिर उसके ऊपर एंटिटी की अपनी जाँचें (संख्या का स्टेप और संकरी रेंज, टेक्स्ट का पैटर्न, एंटिटी का अक्षम न होना)। इनमें से किसी पर भी इनकार का ऑडिट टैग के साथ एंटिटी पर भी होता है। पंक्ति का स्रोत `mcp` है, और उसमें क्लाइंट का नाम, entity_id, सेवा और कॉल id हैं। यह वही पंक्ति है जो ठुकराया गया `write_tag` छोड़ता है, साथ में एंटिटी। बिना कारण की कॉल `write_tag` की तरह कुछ भी आज़माने से पहले ठुकरा दी जाती है।

`trigger_automation` भी उसी तरह गेट से बंधा है, क्योंकि नियम की क्रियाएं उपकरण को कमांड दे सकती हैं; वरना यह उन जांचों से बचने का तरीका होता जिनसे `write_tag` मिलता है।

```
> write_tag tag=press-01/Zone1_Temp value=99 reason="testing"
write refused: press-01/Zone1_Temp: this tag is not marked writable
```

जब राइट बंद हों, सर्वर के निर्देश यह शुरू में ही कहते हैं, ताकि एजेंट इसे खोजने में एक बारी न गंवाए।

## बाहर कॉल करना

ऑटोमेशन की `mcp_call` क्रिया किसी दूसरे MCP सर्वर पर टूल को चलाती है। सर्वर चार्ट में कॉन्फ़िगर करें:

```yaml
mcp:
  outboundServers:
    - name: maintenance
      url: http://maintenance-mcp.default.svc.cluster.local:8080/mcp
      existingSecret: maintenance-mcp-token
      secretKey: token
```

सत्र पूल किए और दोबारा इस्तेमाल किए जाते हैं; हर कॉल पर जुड़ने का मतलब होता हर बार नियम चलने पर हैंडशेक, initialize और टूल सूची। जो सत्र मर गया उसे अगली कॉल पर दोबारा जोड़ा जाता है, टाइमर पर नहीं, क्योंकि अगली कॉल पहला क्षण है जब किसी को परवाह होती है। कॉन्फ़िगर किया सर्वर जो बंद है प्लांट की निगरानी नहीं रोकता, कुछ डायल नहीं होता जब तक नियम को ज़रूरत न हो।

MCP स्क्रीन हर कॉन्फ़िगर किया सर्वर दिखाती है, वह जुड़ा है या नहीं, और जो टूल वह विज्ञापित करता है।

## साइटों का संघ

हर प्लांट पर एक गेटवे वह तरीका है जिससे इसे चलाने का इरादा है। हर साइट अपना डेटाबेस, अपना बोर्ड और अपना नाम रखती है, और कोई भी कहीं और के लिंक के चालू रहने पर निर्भर नहीं, प्लांट की निगरानी इसलिए नहीं रुकती कि WAN गिर गया।

सबको एक साथ देखना उस प्रोटोकॉल का उपयोग करता है जो साइटें पहले से बोलती हैं। क्लाउड में एक गेटवे कॉन्फ़िगर करें, साइटों को आउटबाउंड MCP सर्वर के रूप में, ठीक जैसे `mcp_call` क्रिया के लिए:

```
HOTLOOP_MCP_SERVER_1_NAME=akron
HOTLOOP_MCP_SERVER_1_URL=https://akron.example/mcp
HOTLOOP_MCP_SERVER_1_TOKEN=…
HOTLOOP_MCP_SERVER_2_NAME=ashtabula
HOTLOOP_MCP_SERVER_2_URL=https://ashtabula.example/mcp
HOTLOOP_MCP_SERVER_2_TOKEN=…
```

साइट स्क्रीन फिर हर एक पर समानांतर `get_plant_status` कॉल करती है और जवाब समेटती है। किसी साइट को दिखाने के लिए वहां कुछ डिप्लॉय करने को नहीं, किसी साइट को यह जानने की ज़रूरत नहीं कि वह संघ में है, और कुछ भी प्लांट नेटवर्क के अंदर की ओर नहीं जुड़ता।

दो व्यवहार जानबूझकर हैं और भरोसा करने लायक हैं:

- जो साइट जवाब नहीं देती, वह **पहुँच से बाहर, कारण के साथ** दिखती है और सारांश से बाहर रखी जाती है। जिस प्लांट तक आप पहुँच नहीं सकते उसे शून्य अलार्म गिनना, ऐसी स्क्रीन की सबसे बुरी गलती है।
- साइट ने जो नंबर आख़िरी बार बताए वे कभी नहीं दिखाए जाते। वे वर्तमान दिखते हैं और नहीं हैं।

हर साइट को अपनी छोटी समय सीमा मिलती है, ताकि मृत लिंक पर एक प्लांट उन्हें न रोके जो चालू हैं।

## एजेंट को क्या बताना ठीक है

सर्वर के अपने निर्देश इसे कवर करते हैं, लेकिन उसके आसपास प्रॉम्प्ट लिखने वाले किसी के लिए:

- अलार्म स्थितियां ISA-18.2 का पालन करती हैं। `rtn-unack` का मतलब ऐसा अलार्म जो किसी के देखने से पहले अपने आप सामान्य हो गया, वह अब भी रिपोर्ट करने लायक है, और वही स्थिति है जो साबित करती है कि स्वीकार करना और सामान्य पर लौटना स्वतंत्र हैं।
- `query_history` बकेट के साथ, कच्चा नहीं, कुछ मिनट से लंबी किसी भी चीज़ के लिए। एक सेकंड के डेटा का एक दिन हर टैग पर 86,400 पॉइंट है। बकेट रीडिंग गुणवत्ता का पालन करते हैं: खराब और अनिश्चित रीडिंग `badReadings` में गिनी जाती हैं, कभी औसत में नहीं आतीं, और जिस बकेट में कुछ अच्छा न हो उसका औसत null होता है।
- `recent_events` किसी घटना को फिर से बनाने का तरीका है: डिवाइस कनेक्शन, राइट, अलार्म संक्रमण, ऑटोमेशन रन और कॉन्फ़िगरेशन बदलाव, क्रम में, हर एक उस एक्टर के साथ जिसने उसे किया।

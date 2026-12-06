---
title: "OPC UA सर्वर"
description: "कॉन्फ़िगर किए डिवाइस और टैग को केवल-पढ़ने वाले OPC UA एड्रेस स्पेस के रूप में प्रकाशित करता है, ताकि आपका मौजूदा SCADA बिना नए ड्राइवर के हर टैग देखे।"
---

HotLoop का OPC UA सर्वर, 4.13.0 से, Gateway में कॉन्फ़िगर किए गए डिवाइस और टैग को OPC UA एड्रेस स्पेस के रूप में प्रकाशित करता है। इससे कोई तीसरे पक्ष का OPC UA क्लाइंट, SCADA पैकेज, HMI, हिस्टोरियन या UaExpert जैसा टेस्ट टूल, दूसरी ओर के लिए HotLoop ड्राइवर लिखे बिना, Gateway के लाइव टैग पढ़ सकता है।

On by default (`HOTLOOP_OPCUA_SERVER_ENABLED`), in the binary and in the Helm chart. It comes up with HotLoop authentication on and a login of its own, `opcua-reader`, which HotLoop makes with a generated password that Settings shows an admin (`GET /api/opcua/server`); it can read tags and values and nothing else. With HotLoop authentication off there are no users to log in as, so the server idles and says so (it does not refuse to start). If 4840 is taken by another OPC UA server on the box it idles and says so; a port you chose that cannot be bound is an error: opening a listener on a plant network is something a deployment does. Default port 4840. In the Helm charts the Services always publish 4840 (`opcuaServer.service.port`) and point at the container's named port, so a pod on the node's network that has to listen elsewhere (`opcuaServer.port`, because a CODESYS runtime holds the node's 4840) is still dialed on 4840 through its Service.

**It reads and writes.** A client whose user holds `values.write` writes a tag marked writable, through Safe writes: see [Writing a tag](#writing-a-tag). It serves the history of every tag as well: see [History](#इतिहास).

## क्या उपलब्ध कराया जाता है

हर चालू डिवाइस के लिए मानक *Objects* फ़ोल्डर के ठीक नीचे एक **Object** नोड, और हर चालू टैग के लिए उसके डिवाइस के नीचे एक **Variable** नोड। बंद डिवाइस और टैग प्रकाशित नहीं होते: उनके लिए न कोई वर्कर होता है न कोई रीडिंग, और उन्हें प्रकाशित करने से क्लाइंट के सामने बस एक स्थायी रूप से Bad नोड रखा जाता। एड्रेस स्पेस ठीक वही है जो रनटाइम पोल कर रहा है।

सब कुछ एक ही नेमस्पेस `urn:hotloop:ua:gateway` में है। नेमस्पेस URI एक स्थिरांक है, जो होस्ट नाम या एप्लिकेशन URI से नहीं निकाला जाता: क्लाइंट नोड को URI और आइडेंटिफ़ायर के रूप में सहेजता है और हर कनेक्शन पर नेमस्पेस इंडेक्स दोबारा ढूँढता है, और पॉड के नाम के साथ बदलने वाला URI SCADA प्रोजेक्ट में कॉन्फ़िगर की हर सब्सक्रिप्शन को अनाथ कर देता। इंडेक्स को सर्वर की नेमस्पेस ऐरे में URI से ढूँढें, जैसा असली क्लाइंट करता है; `ns=2` मानकर न चलें।

### NodeIds

आइडेंटिफ़ायर स्ट्रिंग होते हैं, और स्थिर रहते हैं:

| नोड | NodeId आइडेंटिफ़ायर |
|---|---|
| डिवाइस | `<deviceId>` |
| टैग | `<deviceId>/<tagName>` |
| टैग की `EngineeringUnits` / `EURange` प्रॉपर्टी | `~EngineeringUnits/<deviceId>/<tagName>` और `~EURange/…` |

टैग का रूप `model.TagKey.String()` है, यानी `device/tag` लिखने का वही तरीका जो बाकी कोड पहले से इस्तेमाल करता है, इसलिए NodeId और टैग कुंजी `model.ParseTagKey` से एक-दूसरे में बदल जाते हैं। `.` विभाजक काम नहीं करता: डिवाइस आईडी में बिंदु हो सकते हैं, इसलिए `a.b.c` या तो डिवाइस `a` का टैग `b.c` हो सकता था या डिवाइस `a.b` का टैग `c`। डिवाइस आईडी में स्लैश नहीं हो सकता, इसलिए पहला स्लैश हमेशा सीमा होता है, और जिस टैग नाम में स्लैश हों (OPC UA ब्राउज़ पाथ और MQTT टॉपिक में होते हैं) वह भी सही डिवाइस से जुड़ता है। प्रॉपर्टी आईडी `~` से शुरू होती हैं, जो डिवाइस आईडी नहीं कर सकती, इसलिए टैग का नाम चाहे जो हो, प्रॉपर्टी कभी टैग से नहीं टकराती।

### एट्रिब्यूट

| एट्रिब्यूट | मान |
|---|---|
| `BrowseName` | डिवाइस आईडी / टैग का नाम, HotLoop नेमस्पेस में |
| `DisplayName` | डिवाइस का नाम / टैग का नाम |
| `Description` | डिवाइस या टैग का विवरण |
| `DataType` | नीचे देखें |
| `ValueRank` | स्केलर (-1) |
| `AccessLevel`, `UserAccessLevel` | केवल `CurrentRead` (0x01) |
| `MinimumSamplingInterval` | डिवाइस का प्रभावी पोल अंतराल ms में; मान रनटाइम के पोल करने से तेज़ नहीं बदल सकते, इसलिए तेज़ सैंपलिंग दर माँगने वाले क्लाइंट की माँग इसी अंतराल तक बढ़ा दी जाती है |
| `Historizing` | false |

इकाई वाले टैग को `EngineeringUnits` प्रॉपर्टी (`EUInformation`, इकाई आईडी -1 = "UNECE कोड नहीं", इकाई का टेक्स्ट `DisplayName` में) मिलती है, और रेंज वाले टैग को `EURange` प्रॉपर्टी मिलती है। जिस टैग में दोनों नहीं हैं, उसमें कोई प्रॉपर्टी नहीं होती।

### डेटा प्रकार

रनटाइम हर संख्यात्मक रीडिंग को इंजीनियरिंग इकाइयों में float64 पर लाता है, इसलिए घोषित प्रकार प्रस्तुति का चुनाव है जो `kindForTag` में किया जाता है, और वह ऐसा प्रकार होना चाहिए जिसमें मान हमेशा व्यक्त हो सके:

| टैग का `dataType` | OPC UA प्रकार |
|---|---|
| `bool`, `boolean`, `bit`, `coil`, `discrete` | Boolean |
| `string`, `text`, `char` | String |
| `int16` | Int16 |
| `uint16`, `word` | UInt16 |
| `int32`, `dint` | Int32 |
| `uint32`, `dword` | UInt32 |
| `uint64` | UInt64 |
| `int`, `int64` | Int64 (सबसे चौड़ा साइन वाला प्रकार, ताकि कुछ ओवरफ़्लो न हो) |
| बाकी सब, `float` सहित | Double |
| **स्केल या ऑफ़सेट वाला कोई भी पूर्णांक प्रकार** | **Double** |

आख़िरी पंक्ति मायने रखती है: 0.1 स्केल वाला `int16` रजिस्टर 23.4 पढ़ता है, और उसे Int16 में काट देने पर क्लाइंट को Good स्थिति के साथ 23 मिलता। जो मान अपने घोषित प्रकार में नहीं समाता, जैसे 70000 देने वाला `int16` टैग, उसे बिना मान के `BadOutOfRange` बताया जाता है, उसे कभी लपेटकर या छाँटकर ऐसी चीज़ नहीं बनाया जाता जो ठीक-ठाक लगे। जिस संख्यात्मक टैग की रीडिंग में टेक्स्ट आए, वह `BadTypeMismatch` है।

### मान, गुणवत्ता और टाइमस्टैम्प

हर रीडिंग (और हर सब्सक्रिप्शन सैंपल) का जवाब रनटाइम के लाइव कैश से आता है, वही स्रोत जिससे `/api/values` चलता है, डेटाबेस से कभी नहीं। स्थिति कोड उस रीडिंग **और उसके पीछे के डिवाइस लिंक की स्थिति** से तय होता है, क्योंकि अकेला कैश काफ़ी नहीं: वह डिवाइस की आख़िरी लौटाई रीडिंग रखता है, और जो डिवाइस बाद में नेटवर्क से गिर चुका है उसकी आख़िरी रीडिंग फिर भी बिल्कुल ठीक दिखती है।

| डिवाइस लिंक | रीडिंग | स्थिति | मान |
|---|---|---|---|
| जुड़ा हुआ, इस सत्र में कम से कम एक पोल पहुँचा | अच्छी | **Good** | भेजा गया |
| | अनिश्चित | Uncertain | भेजा गया |
| | खराब, या अपहचानी गुणवत्ता | Bad | कोई नहीं |
| जुड़ा हुआ, इस सत्र में अभी कोई पोल नहीं पहुँचा | कोई भी | BadWaitingForInitialData | कोई नहीं |
| जुड़ा हुआ, कैश में कुछ भी नहीं | n/a | BadWaitingForInitialData | कोई नहीं |
| कमज़ोर (सत्र चालू, पोल विफल या अधूरे) | अच्छी | **UncertainLastUsableValue** | भेजा गया |
| | अनिश्चित | Uncertain | भेजा गया |
| | खराब | Bad | कोई नहीं |
| कटा हुआ, जुड़ रहा है, बंद | कोई भी | **BadNoCommunication** | कोई नहीं |
| डिवाइस के लिए कोई वर्कर नहीं | कोई भी | BadOutOfService | कोई नहीं |
| टैग या डिवाइस हटाया गया | n/a | BadNodeIdUnknown | कोई नहीं |

Good केवल जुड़े हुए डिवाइस के लिए, मौजूदा सत्र के पोल पर, तब बताया जाता है जब रीडिंग अच्छी हो। कटे हुए डिवाइस का टैग अपना आख़िरी मान Good स्थिति के साथ नहीं, Bad पढ़ता है।

उम्र को जानबूझकर शामिल नहीं किया गया है। इवेंट से चलने वाले स्रोत (MQTT/Sparkplug टैग, OPC UA सब्सक्रिप्शन) घंटों तक कोई मान रखें तो यह ठीक है क्योंकि कुछ बदला नहीं, और घड़ी के हिसाब से उसे पुराना कहना गलत होता; डिवाइस अब भी डेटा दे रहा है या नहीं, यह लिंक का काम है।

**स्रोत टाइमस्टैम्प** रीडिंग का अपना टाइमस्टैम्प है, यानी डिवाइस से आख़िरी बार संपर्क का समय, और यह Bad स्थिति पर भी बताया जाता है। **सर्वर टाइमस्टैम्प** वह समय है जब रीड का जवाब दिया गया। दोनों UTC में हैं।

## सब्सक्रिप्शन

क्लाइंट टैग वेरिएबल पर सब्सक्रिप्शन और मॉनिटर किए जाने वाले आइटम बना सकते हैं और डेटा-बदलाव की सूचनाएँ पा सकते हैं, SCADA क्लाइंट असल में टैग इसी तरह इस्तेमाल करते हैं। इस लाइब्रेरी में मॉनिटरिंग सैंपलिंग से होती है: सर्वर हर मॉनिटर किए आइटम को उसके सैंपलिंग अंतराल पर (कम से कम 100 ms, और कम से कम डिवाइस के पोल अंतराल जितना) उसी हैंडलर से पढ़ता है जो रीड इस्तेमाल करता है, और मान या स्थिति बदलने पर सूचित करता है। इसलिए *गुणवत्ता* में बदलाव, यानी डिवाइस का गिरना, उसी तरह बताया जाता है जैसे मान का बदलना।

हटाए गए टैग पर मॉनिटर किया आइटम अटका नहीं रहता: उसे `BadNodeIdUnknown` मिलता है।

## कॉन्फ़िगरेशन बदलते समय क्लाइंट को क्या दिखता है

जब कोई टैग हटाया जाता है, तो उस पर रीड और मॉनिटर किए आइटम को तुरंत `BadNodeIdUnknown` मिलता है, और वह अपने डिवाइस की ब्राउज़िंग से भी तुरंत गायब हो जाता है। नोड खुद इसके बाद लगभग 5 सेकंड तक सर्वर की नोड तालिका में, पहुँच से बाहर, बना रहता है, फिर हटा दिया जाता है। हटाया गया डिवाइस Objects फ़ोल्डर के नीचे इसी तरह काम करता है।

संपादन कभी खाली जगह नहीं छोड़ता। संपादित टैग या डिवाइस एक ही चरण में उसी NodeId के नीचे अपने नए संस्करण से बदल जाता है, इसलिए उस क्षण की रीड या ब्राउज़ को पुराना या नया संस्करण दिखता है, कभी "अज्ञात" नहीं। उस पर सब्सक्रिप्शन चलते रहते हैं।

हटाने से पहले की देरी सजावट नहीं है। लाइब्रेरी का Browse नोड की रेफ़रेंस सूची पढ़ता है और फिर दोनों के बीच लॉक रखे बिना हर लक्ष्य को खोजता है, और अगर बीच में कोई लक्ष्य गायब हो जाए, तो *पैरेंट* की ब्राउज़िंग `BadNodeIdUnknown` के साथ विफल हो जाती है, मानो डिवाइस या Objects फ़ोल्डर है ही नहीं। पहले हम नोड तुरंत हटा देते थे, और टैग हटते समय डिवाइस ब्राउज़ करने वाले या डिवाइस संपादित होते समय टैग पढ़ने वाले क्लाइंट को बताया जा सकता था कि एक बिल्कुल असली नोड मौजूद नहीं है।

## Writing a tag

A client writes a tag's value the way it writes any OPC UA variable. The write goes through the same Safe writes gate every other door uses (the web UI, the API, an automation, MCP), so there is one set of rules and one audit trail. (The one other method the server answers is GetSecurityKeys, for the account that holds `pubsub.keys`: see [Security Key Service](#security-key-service). It returns keys and writes nothing.)

- the session's user must hold `values.write`, as `POST /api/write` needs. Such   a user is given the Operator role as well as Observer, and the node's   `UserAccessLevel` for that session then includes `CurrentWrite`. A viewer's   write is refused `BadUserAccessDenied`, and so is an anonymous session's;
- the tag must be marked `writable`. A writable tag's node says so in its   `AccessLevel` (`CurrentWrite`) before a client tries, and any other tag   answers `BadNotWritable`;
- `safety.allowWrites` decides whether anything can write at all (refused   `BadUserAccessDenied` when it is off), and the tag's range applies   (`BadOutOfRange`, never clamped);
- a device that is not connected answers `BadNoCommunication`, and one that   takes the write and fails it answers `BadCommunicationError`;
- every attempt, refused or not, is a row in the write audit with the user as   the actor and `opcua` as the source, and a certificate session writes as the   user its certificate is attached to.

Values are in engineering units, as they are read: a tag scaled by 0.1 takes `80.5` and the device gets register 805. The property nodes (engineering units and range) and the history cannot be written.

## Security Key Service

The server is also a Security Key Service for OPC UA PubSub (OPC 10000-14, section 8). A publisher or a subscriber, HotLoop's or anyone's, calls `GetSecurityKeys` on the PublishSubscribe object (`ns=0;i=14443`, method `ns=0;i=15215`) with a SecurityGroupId, a StartingTokenId (0 for the current key) and how many future keys it wants, and gets the policy, the first SecurityTokenId, the keys and the time to the next one. The keys rotate on their lifetime; see [Native drivers](/hi/iot/protocols/#opc-ua-pubsub-uadp) for the groups (`HOTLOOP_UADP_SKS_ENABLED`, on, and `HOTLOOP_UADP_SKS_GROUPS`) and for how a HotLoop publisher and subscriber fetch them.

Who may call it:

- a session on a **Sign and Encrypt** channel, as the specification asks; any other channel   gets `BadSecurityModeInsufficient`;
- a HotLoop user who can sign in over OPC UA (tags.read and values.read) **and** holds   `pubsub.keys`. The admin role holds every permission; any other user is given   `pubsub.keys` in an explicit permission list (`users.manage`). The user's session has   the SecurityKeyServerAccess role, which holds Call and nothing else; the account is an   Observer besides, so it browses and reads what an Observer does;
- for the groups the group's `users` list names, or any group when it names none. A group   that does not exist is answered `BadUserAccessDenied`, the same as one the user may not   have.

This is the one method the server answers. Every call that returns keys is in the system log with the user and the group.

## इतिहास

हर टैग नोड हिस्टोराइज़ होता है और HistoryRead एक्सेस स्तर रखता है। सर्वर OPC UA की HistoryRead सेवा का जवाब HotLoop के अपने इतिहास से देता है, वही रीडिंग जो `/api/history` देता है, इसलिए OPC UA कनेक्शन के दूसरे सिरे का क्लाइंट दूसरे डेटाबेस के बिना वह पढ़ता है जो Gateway ने रखा है। उपयोगकर्ता को वही चाहिए जो मान पढ़ने के लिए चाहिए (`tags.read` और `values.read`), जाँच भी मान पढ़ने की तरह, सत्र के उपयोगकर्ता के लिए, केवल साइन-इन पर एक बार नहीं।

- **Raw** (`ReadRawModifiedDetails`): एक विंडो की रीडिंग, हर एक अपनी गुणवत्ता को स्थिति और अपने टाइमस्टैम्प के साथ। अंत से पहले की शुरुआत आगे की ओर पढ़ती है और अंत के बाद की शुरुआत पीछे की ओर, सबसे नई पहले। शुरुआत शामिल है और अंत छूटा रहता है (OPC UA 10000-11, खंड 4.6), जब तक क्लाइंट सीमाएँ न माँगे, तब शुरुआत पर या उससे ठीक पहले की रीडिंग और अंत पर विंडो के बाहर की पहली रीडिंग जोड़ दी जाती है। `NumValuesPerNode` है कि एक कॉल एक नोड के लिए कितने लौटाती है; इससे ज़्यादा, या 10,000 से ज़्यादा, पन्नों में आते हैं, हर पन्ने के साथ एक कंटिन्युएशन पॉइंट जो पाँच मिनट और एक ही बार के लिए मान्य है (एक साथ अधिकतम 1,000 रखे जाते हैं)। बिना किसी चीज़ वाली विंडो `Good_NoData` है। संशोधित इतिहास ठुकरा दिया जाता है (`BadHistoryOperationUnsupported`): यहाँ कुछ भी कभी संशोधित या हटाया नहीं जाता।
- **Processed** (`ReadProcessedDetails`): Average, Minimum, Maximum, Count,   Start, End and Total, over intervals of `ProcessingInterval` from the start   time, by Reading quality (README, "Reading quality"): only good readings   with a finite number count. An interval with none is `Good_NoData` (Count   says 0), and one with readings left out reads `Uncertain_DataSubNormal`, so   the number is never better than what was in it. Another aggregate is refused   for that node (`BadAggregateNotSupported`), a string tag has none, and a   window of more than 10,000 intervals or 500,000 readings is refused   (`BadTooManyOperations`) rather than cut short. Only a forward window with   both ends is answered.
- **At time** (`ReadAtTimeDetails`): हर समय पर टैग के पास क्या था, यानी उस समय या उससे पहले की उसकी आख़िरी रीडिंग, माँगे गए समय के टाइमस्टैम्प के साथ। यह कभी इंटरपोलेट नहीं करता, क्योंकि रीडिंग वह मान है जो किसी ने लिया; टैग की पहली रीडिंग से पहले का समय `Bad_NoData` है।
- **इवेंट** नहीं दिए जाते: `BadHistoryOperationUnsupported`। डिवाइस या किसी और ऑब्जेक्ट का भी कोई इतिहास नहीं है, और प्रॉपर्टी नोड (`EngineeringUnits`, `EURange`) HistoryRead नहीं रखता।

हिस्टोरियन रीडिंग तब रखता है जब वह डेडबैंड से बाहर जाए, हर पोल पर नहीं, इसलिए शांत टैग की पंक्तियाँ कम होती हैं: जब आपको यह जानना हो कि उसके पास क्या था, न कि सिर्फ़ वह कब बदला, तब At time पढ़ें, या टैग की आख़िरी रीडिंग के आसपास की Processed विंडो। `HistoryServerCapabilities` बताता है कि इतिहास पढ़ा जा सकता है और एक कॉल अधिकतम 10,000 मान लौटाती है।

## EmberNet डैशबोर्ड के लिए मशीन की सेहत

डैशबोर्ड का टास्क मैनेजर मशीन का CPU, मेमोरी, डिस्क और रीयल-टाइम जिटर मशीन से ही पढ़ता है: HotLoop इन्हें एक डिवाइस के रूप में प्रकाशित करता है और सर्वर उनका इतिहास देता है ([इतिहास](#इतिहास)), इसलिए डैशबोर्ड इनके लिए अपना डेटाबेस कभी नहीं पढ़ता। क्या बना है, और इसे कैसे चालू करें:

* **डिवाइस।** `HOTLOOP_BOX_HEALTH_NODE` सेट होने पर (चार्ट इसे Kubernetes नोड के नाम पर सेट करता है) HotLoop एक डिवाइस बनाता है जिसकी आईडी ठीक वही नाम है, प्रोटोकॉल `boxhealth` के साथ ([नेटिव ड्राइवर](/hi/iot/protocols/#बॉक्स-की-सेहत))। उसके टैग हैं `cpu_util_pct`, `mem_util_pct`, `disk_util_pct` (मशीन की अपनी डिस्क), `data_util_pct` (वह वॉल्यूम जिस पर HotLoop अपना डेटा रखता है) और, केवल तब जब `HOTLOOP_BOX_HEALTH_JITTER_FILE` उस JSON फ़ाइल को बताए जो रीयल-टाइम एजेंट लिखता है, `rtos_jitter_core1_us`, `rtos_jitter_core2_us` और `rtos_jitter_core3_us`। उनकी OPC UA नोड आईडी नेमस्पेस `urn:hotloop:ua:gateway` में स्ट्रिंग आइडेंटिफ़ायर `<device id>/<tag>` के साथ हैं।
* **मशीन के आँकड़े।** चार्ट होस्ट का रूट `/host` पर और उसका `/proc` `/host/proc` पर माउंट करता है, दोनों केवल पढ़ने के लिए, और नोड का नाम सेट करता है, **डिफ़ॉल्ट रूप से** (`opcuaServer.dashboard.boxHealth.enabled: true`), इसलिए HotLoop इंस्टॉल होते ही डैशबोर्ड का टास्क मैनेजर काम करता है। केवल `/host` का statfs और CPU व मेमोरी के काउंटर पढ़े जाते हैं, और कोई विशेषाधिकार नहीं जोड़ा जाता। जो क्लस्टर restricted Pod Security प्रोफ़ाइल लागू करता है वह hostPath ठुकरा देता है: वहाँ `enabled: false` (न डिवाइस, न माउंट) या `hostMount: false` (डिवाइस रहता है, पर मशीन की डिस्क और CPU Bad पढ़ते हैं और बताते हैं कि क्या माउंट करना है) सेट करें। डिवाइस को OPC UA सर्वर की ज़रूरत नहीं।
* **एक लॉगिन जो पढ़ सकता है और कुछ नहीं।** चार्ट पहली इंस्टॉलेशन पर उपयोगकर्ता `embernet-dashboard-read` बनाता है जिसके पास ठीक `tags.read` और `values.read` हैं (स्पष्ट अनुमति सूची, कभी भूमिका नहीं), और उसका बनाया पासवर्ड Secret `<release>-opcua-dashboard` (कुंजियाँ `username`, `password` और `password-hash`) में रखता है। अपग्रेड इसे कभी रोटेट नहीं करता। जो खाता मौजूद है वह रीस्टार्ट से कभी नहीं बदलता।
* **डैशबोर्ड का प्रमाणपत्र।** डैशबोर्ड Secret `<release>-opcua-trust` बनाता है, हर प्रमाणपत्र के लिए एक कुंजी जिसका नाम `<sha1 thumbprint>.crt` है। चार्ट इसे, वैकल्पिक रूप से, `/etc/hotloop/opcua-trust` पर माउंट करता है, और सर्वर उन फ़ाइलों को `trusted/` में रखता है (`HOTLOOP_OPCUA_SERVER_TRUST_DIR`): शुरू होने पर और हर 30 सेकंड पर, नई फ़ाइल जोड़ी जाती है, बदली हुई दोबारा लिखी जाती है, और जो Secret से निकल जाए वह फिर हटा दी जाती है। ऑपरेटर की `trusted/` में रखी फ़ाइल को कभी छुआ नहीं जाता, और वह उसी नाम की Secret कुंजी पर भारी पड़ती है।
* **पोर्ट।** रिलीज़ की अपनी Service (वही जिसे डैशबोर्ड खोजता है) सर्वर चालू होने पर OPC UA सर्वर की अपनी Service के साथ OPC UA पोर्ट 4840 सूचीबद्ध करती है।

सर्वर जैसा था वैसा ही रहता है: Basic256Sha256 SignAndEncrypt, कोई गुमनाम सत्र नहीं, सब पर भरोसा नहीं।

## सुरक्षा मॉडल

### ट्रांसपोर्ट

सुरक्षित चैनल लाइब्रेरी की पॉलिसियाँ Sign और SignAndEncrypt में इस्तेमाल करते हैं। **`Basic256Sha256` दोनों मोड में दी जाती है**, और क्लाइंट को यही चुननी चाहिए।

**SecurityPolicy None स्पष्ट रूप से चुनना पड़ता है** (`HOTLOOP_OPCUA_SERVER_ALLOW_INSECURE`, डिफ़ॉल्ट false), चालू होने पर शुरू में चेतावनी के साथ। बंद होने पर कोई None एंडपॉइंट विज्ञापित नहीं होता, और जो क्लाइंट फिर भी None चैनल खोले वह केवल डिस्कवरी कर सकता है: बाकी हर सेवा ठुकरा दी जाती है। चालू होने पर भी उपयोगकर्ता नाम और पासवर्ड एन्क्रिप्टेड टोकन के अंदर ही जाते हैं (टोकन पॉलिसी `Basic256Sha256` है, कभी None नहीं), हालाँकि उसके बाद क्लाइंट जो भी मान पढ़ता है वह असुरक्षित होता है।

**पुरानी पड़ चुकी पॉलिसियाँ डिफ़ॉल्ट रूप से बंद हैं।** OPC Foundation ने `Basic128Rsa15` (PKCS#1 v1.5 पैडिंग वाला RSA) और `Basic256` (SHA-1) को पुराना घोषित किया है। पहले के रिलीज़ में दोनों हर एंडपॉइंट सूची में दी जाती थीं और उन्हें हटाने का कोई तरीका नहीं था। `HOTLOOP_OPCUA_SERVER_ALLOW_DEPRECATED_POLICIES` (चार्ट: `opcuaServer.allowDeprecatedPolicies`, डिफ़ॉल्ट `false`) तय करता है:

- **बंद (डिफ़ॉल्ट, नई इंस्टॉलेशन और अपग्रेड दोनों में)।** दोनों में से कोई पॉलिसी उस किसी एंडपॉइंट में नहीं है जो क्लाइंट को बताया जाता है, और जो क्लाइंट उनमें से किसी से सुरक्षित चैनल खोलता है उसे चैनल खुलते ही, किसी भी सत्र या लॉगिन से पहले, ठुकरा दिया जाता है। `Basic256Sha256`, `Aes128_Sha256_RsaOaep` या `Aes256_Sha256_RsaPss` वाले क्लाइंट पर असर नहीं पड़ता।
- **चालू।** दोनों फिर से Sign और SignAndEncrypt में दी जाती हैं, ऐसे पुराने क्लाइंट के लिए जो इससे नया कुछ नहीं बोलता, शुरू में चेतावनी के साथ। इसे केवल तब तक चालू रखें जब तक वह क्लाइंट अपडेट न हो जाए।

जो क्लाइंट अपग्रेड के बाद जुड़ना बंद कर दे और इन दो पॉलिसियों में से एक पर हो, उसके लिए चैनल ठुकराया जा रहा दिखता है; सेटिंग चालू करें, या क्लाइंट को `Basic256Sha256` पर ले जाएँ।

### सर्वर प्रमाणपत्र

अगर `HOTLOOP_OPCUA_SERVER_CERT_FILE` और `_KEY_FILE` सेट हैं, तो वही RSA जोड़ी जस की तस इस्तेमाल होती है। नहीं तो **पहली बार शुरू होने पर एक स्व-हस्ताक्षरित एप्लिकेशन-इंस्टेंस प्रमाणपत्र बनाकर सहेजा जाता है**, `HOTLOOP_OPCUA_SERVER_PKI_DIR` के नीचे (`own/cert.pem`, `own/key.pem`, कुंजी मोड 0600), ताकि अगली बार शुरू होने पर वही प्रमाणपत्र सामने रखा जाए और जिस क्लाइंट को एक बार उस पर भरोसा करने को कहा गया हो उसे दोबारा न कहा जाए। जब तक प्रमाणपत्र स्व-हस्ताक्षरित है, हर बार शुरू होने पर उसके SHA-1 थंबप्रिंट के साथ एक चेतावनी दर्ज होती है, उसी रूप में जो OPC UA टूल दिखाते हैं, ताकि ऑपरेटर उसे क्लाइंट के दिखाए से मिला सके।

प्रमाणपत्र वह कहता है जो OPC UA क्लाइंट जाँचते हैं, जो साधारण TLS प्रमाणपत्र नहीं करता: **एप्लिकेशन URI** (`HOTLOOP_OPCUA_SERVER_APPLICATION_URI`, डिफ़ॉल्ट `urn:hotloop:gateway`, और कॉन्फ़िगर हो तो `:<siteId>`) URI सब्जेक्ट वैकल्पिक नामों में, क्लाइंट जो होस्ट नाम और पते इस्तेमाल करते हैं (एंडपॉइंट होस्ट, `HOTLOOP_OPCUA_SERVER_CERT_HOSTS`, `localhost`, लूपबैक, इस मशीन का होस्ट नाम) DNS और IP SAN के रूप में, और वे की यूसेज जो Part 6 एप्लिकेशन इंस्टेंस के लिए गिनाता है। RSA-2048, पाँच साल।

सहेजा हुआ प्रमाणपत्र केवल तब बदला जाता है, इस चेतावनी के साथ कि क्लाइंट को नए पर भरोसा करना होगा, जब वह अपना काम नहीं कर सकता: 30 दिन से कम बचे हों, एप्लिकेशन URI अब कॉन्फ़िगरेशन से मेल न खाता हो, कॉन्फ़िगर किया होस्ट उसमें न आता हो, या कुंजी पढ़ी न जा सके।

**मशीन का होस्ट नाम कॉन्फ़िगर किया हुआ होस्ट नहीं है।** वह नए प्रमाणपत्र में जाता है, पर होस्ट नाम बदलने पर सहेजा हुआ प्रमाणपत्र रखा जाता है। कंटेनर में होस्ट नाम कंटेनर की आईडी होता है और Kubernetes में पॉड का नाम, इसलिए हर रीडिप्लॉय पर बदलता है। जब तक यह ठीक नहीं हुआ था, वह गिना जाता था, और कंटेनर में चलने वाले Gateway का हर अपग्रेड नया प्रमाणपत्र बना देता था: Ignition, जिसे पुराने पर भरोसा करने को कहा गया था, किसी के दोबारा भरोसा करने तक `Bad_SecurityChecksFailed` के साथ सर्वर ठुकराता रहता, हर क्लाइंट पर, हर डिप्लॉयमेंट के बाद। क्लाइंट सर्वर तक `HOTLOOP_OPCUA_SERVER_ENDPOINT_HOST` और `_CERT_HOSTS` से पहुँचते हैं; इन्हें सेट करें, और प्रमाणपत्र समाप्ति के पास आने तक चलता है। (जिस Gateway में एंडपॉइंट होस्ट सेट नहीं है वह मशीन का होस्ट नाम एंडपॉइंट होस्ट के रूप में इस्तेमाल करता है, और वह गिना जाता है, क्योंकि क्लाइंट को वही बताया जाता है। इसे सेट करने की एक और वजह।)

**कुंजी बेकार हो सकती है, और सर्वर उसे ठुकरा देता है।** लगभग बीस में से एक RSA कुंजी एन्क्रिप्टेड OPC UA लॉगिन नहीं ले जा सकती, और उस कुंजी के साथ हर एन्क्रिप्टेड लॉगिन तब हर बार विफल होता है, क्लाइंट को सिर्फ़ "सुरक्षित चैनल बंद हो गया" दिखता है। गुमनाम और बिना एन्क्रिप्शन वाले सत्र प्रभावित नहीं होते, और यही इसे गलत पहचानना आसान बनाता है। बनाई गई कुंजी तब तक दोबारा निकाली जाती है जब तक वह इनमें से एक न हो; ऑपरेटर की दी कुंजी अगर ऐसी हो तो शुरू होते समय ऐसी त्रुटि के साथ ठुकरा दी जाती है जो कारण बताती है।

### क्लाइंट के एप्लिकेशन प्रमाणपत्र

OPC UA उपयोगकर्ता के साथ-साथ एप्लिकेशन को भी प्रमाणित करता है। सर्वर `<PKI_DIR>/trusted/` में एक भरोसे की सूची रखता है: जिस क्लाइंट का प्रमाणपत्र वहाँ नहीं है उसे सुरक्षित चैनल पर ठुकरा दिया जाता है, और उसका प्रमाणपत्र `<PKI_DIR>/rejected/` में लिख दिया जाता है। **क्लाइंट को मंज़ूर करने के लिए उसका प्रमाणपत्र `rejected/` से `trusted/` में ले जाएँ**, रीस्टार्ट की ज़रूरत नहीं; डायरेक्टरी हर कनेक्शन पर पढ़ी जाती है। CA से जारी क्लाइंट प्रमाणपत्रों के लिए `<PKI_DIR>/issuers/` और `<PKI_DIR>/crl` जस के तस पास किए जाते हैं।

`HOTLOOP_OPCUA_SERVER_TRUST_ALL_CLIENT_CERTS` (डिफ़ॉल्ट false, शुरू में चेतावनी के साथ) यह चरण छोड़ देता है। यह केवल एप्लिकेशन प्रमाणीकरण हटाता है: उपयोगकर्ता को फिर भी HotLoop उपयोगकर्ता नाम और पासवर्ड से प्रमाणित होना पड़ता है।

### कौन लॉगिन कर सकता है

**उपयोगकर्ता नाम और पासवर्ड, HotLoop के अपने उपयोगकर्ताओं के विरुद्ध।** उपयोगकर्ताओं का एक ही डेटाबेस है, क्रेडेंशियल का दूसरा भंडार नहीं: प्रमाणक उपयोगकर्ता को उसी `store.User` से खोजता है जो HTTP लॉगिन इस्तेमाल करता है, उन्हीं bcrypt हैश (`auth.CheckPassword`) से तुलना करता है, उपयोगकर्ता नाम को उसी तरह सामान्य करता है (छोटे अक्षर, दोनों सिरों की खाली जगह हटाकर), उपयोगकर्ता मौजूद हो या न हो, एक bcrypt तुलना चलाता है ताकि जवाब का समय यह न बताए कि कौन-से नाम असली हैं, और बंद खाते को ठुकराता है। अज्ञात उपयोगकर्ता, गलत पासवर्ड, बंद उपयोगकर्ता और बिना अनुमति वाला उपयोगकर्ता, सभी को एक ही जवाब मिलता है, `BadUserAccessDenied`।

**उपयोगकर्ता टैग तभी पढ़ सकता है जब उसकी भूमिका `tags.read` और `values.read` देती हो**, वही जोड़ी जिससे HTTP API `/api/tags` और `/api/values` की रक्षा करता है, उन्हीं `auth.Permissions` और `auth.Allows` से तय होकर, इसलिए बिल्ट-इन भूमिका और स्पष्ट अनुमति सूची ठीक वैसे चलती हैं जैसे वहाँ। दोनों ज़रूरी हैं क्योंकि OPC UA क्लाइंट एक ही कनेक्शन से टैग सूची ब्राउज़ करता है और मान पढ़ता है, और जिसे केवल एक मिली हो उसे दूसरी मुफ़्त में मिल जाती। हर बिल्ट-इन भूमिका जिसमें `values.read` है उसमें `tags.read` भी है; यह केवल स्पष्ट अनुमति सूची वाले उपयोगकर्ता पर असर डालता है।

**अनुमतियाँ केवल लॉगिन पर नहीं, इस्तेमाल पर भी जाँची जाती हैं।** लाइब्रेरी हर ब्राउज़, रीड और सब्सक्रिप्शन सैंपल पर सत्र की भूमिकाएँ पूछती है; इनका जवाब उपयोगकर्ता डेटाबेस के अल्पकालिक कैश (10 s) से आता है। जो उपयोगकर्ता बंद किया जाए, हटाया जाए या जिसकी अनुमतियाँ हटें, वह चालू सत्र पर उस अंतराल के भीतर पहुँच खो देता है, उसके मॉनिटर किए आइटम Bad हो जाते हैं, तब नहीं जब उसका क्लाइंट अगली बार जुड़े। जो खोज विफल हो उसे "नहीं" गिना जाता है।

**Anonymous sessions are off** (`HOTLOOP_OPCUA_SERVER_ALLOW_ANONYMOUS`) and no anonymous token is offered unless opted into, with a startup warning. X.509 user identity tokens are on, and are offered unless `HOTLOOP_OPCUA_SERVER_ALLOW_X509` is set to `false` (see [X.509 user certificates](#x509-user-certificates)). If HotLoop's own authentication is off (`HOTLOOP_AUTH_INSECURE`) there are no users to log in as, and the server refuses to start unless anonymous access is opted into.

सफल लॉगिन सिस्टम लॉग में वैसे ही दर्ज होता है जैसे HTTP लॉगिन। असफल लॉगिन केवल प्रोसेस लॉग में, कारण के साथ, दर्ज होते हैं ताकि कोई अप्रमाणित कॉलर ऑडिट ट्रेल न भर सके। एक समय में अधिकतम चार पासवर्ड जाँचें चलती हैं, क्योंकि हर जाँच जानबूझकर धीमी bcrypt तुलना है और OPC UA में HTTP के आगे लगे रेट लिमिटर जैसा कुछ नहीं है; इससे आगे कोई लॉकआउट या रेट लिमिट नहीं, HTTP लॉगिन जैसा ही।

लाइब्रेरी डिक्रिप्ट की हुई उपयोगकर्ता पहचान, पासवर्ड सहित, सत्र ऑब्जेक्ट में तब तक रखती है जब तक सत्र जीवित है। यह केवल मेमोरी में है और कभी लॉग नहीं होती, पर चालू Gateway के हीप डंप में उस समय जुड़े उपयोगकर्ताओं के पासवर्ड होते।

**HotLoop जिस भी लंबाई का पासवर्ड स्वीकार करता है, 72 बाइट (bcrypt की सीमा) तक, उससे लॉगिन हो जाता है।** पहले के रिलीज़ में 65 से 72 बाइट का पासवर्ड वेब UI में साइन-इन कर सकता था, यहाँ नहीं (`BadIdentityTokenRejected`)। लंबाई में पासवर्ड और सर्वर का 32-बाइट नॉन्स गिना जाता था, इसलिए पासवर्ड 64 बाइट पर रुक जाता था। RSA या विनिर्देश में कुछ भी इसकी माँग नहीं करता: टोकन उतने ब्लॉक में एन्क्रिप्ट होता है जितने चाहिए और डिकोडर पहले से सब पढ़ता है। जाँच अब यह है कि लंबाई कम से कम 32 हो और असल में डिक्रिप्ट हुए बाइट से ज़्यादा न हो, जो जाँच को पहले से सुनिश्चित करना था, क्योंकि वह आगे बनने वाले बफ़र का आकार तय करती है। जो लंबाई पहुँचे से ज़्यादा का दावा करे उसे अब भी ठुकराया जाता है, इसलिए क्लाइंट सर्वर से वह आवंटित नहीं करवा सकता जो उसने भेजा ही नहीं। अपस्ट्रीम `main` (2026-11-16 को जाँचा) में अब भी सीमा है; यह बदलाव HotLoop-io/opcua से पुल रिक्वेस्ट के रूप में अपस्ट्रीम को सुझाया गया है।

**RsaEncryptedSecret, the format OPC UA asks for over 64 bytes.** OPC 10000-4 7.40.4 says a client encrypts a password longer than 64 bytes on an RSA security policy as an RsaEncryptedSecret (7.40.2.4), not in the legacy format. The OPC Foundation's own client does exactly that, and so does HotLoop's OPC UA client now. The server reads both. It looks at the start of the token first: an RsaEncryptedSecret is checked for its security policy, its certificate, its signing time, its signature, its padding and the session's nonce, and gives up the password only when all of them hold; anything else goes to the legacy decoder, so a client that sends the legacy format over 64 bytes still signs in. Every RSA policy is covered, `Basic256Sha256`, `Aes128_Sha256_RsaOaep` and `Aes256_Sha256_RsaPss`, and `Basic128Rsa15` and `Basic256` when they are switched on. It is proved against the OPC Foundation's Reference Server and ConsoleReferenceClient (UA-.NETStandard 2.0.2) in both directions, with a user whose password is 10, 64, 65, 72, 100 and 200 bytes.

### X.509 user certificates

A client can sign in with a certificate instead of a password. On by default (`HOTLOOP_OPCUA_SERVER_ALLOW_X509`, chart `opcuaServer.allowX509`): the server offers the Certificate user token on its secured endpoints and says so at start. Set it to `false` and no endpoint offers one and a certificate login is refused.

**How a certificate maps to a user.** An admin attaches the certificate to a HotLoop user: Settings, OPC UA certificates, Attach a certificate (or the API, `POST /api/users/{username}/certificates`, or the `add_user_certificate` MCP tool). The registry keeps the public certificate, its SHA-256 thumbprint, who attached it and when, whether it is revoked, and when it last signed in. A client that presents it and proves it holds the private key signs in **as that user**. Nothing else is configured and nothing about the certificate itself is trusted: the common name is not looked at, there is no CA to operate, and a certificate nobody attached does nothing.

**कुंजी का प्रमाण।** लाइब्रेरी सर्वर प्रमाणपत्र और सत्र नॉन्स पर टोकन के हस्ताक्षर की जाँच करती है, जिसे केवल निजी कुंजी रखने वाला बना सकता है; किसी दूसरी कुंजी के हस्ताक्षर के साथ पेश किया गया प्रमाणपत्र ठुकरा दिया जाता है।

**Proof of the key.** The library checks the token's signature over the server certificate and the session nonce, which only the holder of the private key can make; a certificate presented with a signature from another key is refused.

**What it may do.** Exactly what the user may do. The sign-in needs the user to be enabled and to hold `tags.read` and `values.read`, the same pair as a password login, and the session is checked every 10 seconds like one: a user who is disabled or loses the permission loses a live certificate session within that interval. It writes like a password session does: as the user, and only where that user holds `values.write` (see [Writing a tag](#writing-a-tag)).

**Refused, with a reason in the log.** A certificate that is not registered, is revoked, has expired, is not valid yet, or whose user is gone, disabled or without the permission gets `BadUserAccessDenied`, the same answer for all of them, so a client learns nothing about which. The reason goes to the process log and the audit trail.

**Revoking.** Revoke it on the same screen (or `POST .../{thumbprint}/revoke`). It stops signing in at once and a session open with it ends within 10 seconds. A revoked certificate stays listed, with who revoked it and when, so a refused login reads "revoked" and not "unknown"; delete it to forget it. Backups carry the registry, revocations included.

**Audit.** Every certificate sign-in is a logbook entry (category auth) naming the user, the certificate's thumbprint and subject, and the client application. Every refusal is one too, with the reason. A client retrying the same refusal writes one entry a minute for that certificate and reason, not one a try; every refusal is still in the process log. Attaching, revoking and deleting a certificate are entries with who did it. The private key is never in any of them, and HotLoop never has one: only public certificates are sent or stored.

**Not the application trust list.** A client application certificate in `<PKI_DIR>/trusted/` lets the client open a secure channel; it is not a login. A user certificate is a different object: a person's, attached to a user. One certificate can serve as both on the client side, but the server treats them as two acts.

**HotLoop's own client** signs in this way too: see `userCertificate` and `userPrivateKey` in [Native drivers](/hi/iot/protocols/#opc-ua).

### सर्वर डायग्नोस्टिक्स हटा दिए गए हैं

लाइब्रेरी के प्रति-सत्र डायग्नोस्टिक नोड किसी भी साइन-इन उपयोगकर्ता को बाकी हर सत्र का उपयोगकर्ता नाम और क्लाइंट पता ब्राउज़ करने देते, इसलिए वे बंद हैं, और `Server/ServerDiagnostics` ऑब्जेक्ट एड्रेस स्पेस से हटा दिया गया है (लाइब्रेरी अपने काउंटर बिना लॉक के भी लिखती है)।

## चलते समय एड्रेस स्पेस में बदलाव

Gateway के चलते समय डिवाइस और टैग जोड़े, संपादित और हटाए जाते हैं, और एड्रेस स्पेस बिना रीस्टार्ट के साथ चलता है। **तरीका: रनटाइम का कॉलबैक, और सुरक्षा जाल के रूप में एक टाइमर।**

- `runtime.Manager.OnReload` हर सफल `Reload` के बाद कॉलबैक करता है। API का किया हर डिवाइस और टैग बदलाव `Reload` पर खत्म होता है, इसलिए UI या API से किया बदलाव पलों में प्रकाशित हो जाता है। कॉलबैक केवल मिलान वाले गोरूटीन को संकेत देता है; काम खुद कभी नहीं करता, इसलिए धीमा मिलान उस API अनुरोध को रोक नहीं सकता जिसने उसे शुरू किया।
- समय-समय का मिलान (`HOTLOOP_OPCUA_SERVER_RECONCILE_INTERVAL`, डिफ़ॉल्ट 30 s) वह सब पकड़ता है जो `Reload` के बिना कॉन्फ़िगरेशन बदलता है।

दोनों डेटाबेस के चालू डिवाइस और टैग के विरुद्ध वही इडेम्पोटेंट तुलना चलाते हैं। यह केवल उसे छूता है जो अलग है: संपादित टैग बदला जाता है, हटाया हुआ मिटाया जाता है, और बाकी सब, क्लाइंट के उस पर रखे मॉनिटर किए आइटम सहित, ठीक वैसा ही रहता है। नए डिवाइस के नोड एक कॉल में स्पेस में जाते हैं, इसलिए मिलान के बीच ब्राउज़ करने वाला क्लाइंट या तो सारे टैग वाला डिवाइस देखता है या कुछ नहीं।

अकेले पोलिंग की जगह कॉलबैक को चुना गया क्योंकि रनटाइम के पास पहले से साफ़ संकेत (`Reload`) है और वह बदलाव को पूरे अंतराल तक की जगह मिलीसेकंड में दिखा देता है; टाइमर इसलिए रहता है कि एड्रेस स्पेस इस पर निर्भर न रहे कि कॉन्फ़िगरेशन लिखने वाला हर भावी लेखक रीलोड करना याद रखे।

## क्लाइंट जोड़ना

एंडपॉइंट `opc.tcp://<HOTLOOP_OPCUA_SERVER_ENDPOINT_HOST>:<port>` है। क्लस्टर में चार्ट होस्ट को रिलीज़ की Service के DNS नाम पर डिफ़ॉल्ट करता है; क्लस्टर के बाहर इसे उस नाम या पते पर सेट करें जो क्लाइंट असल में इस्तेमाल करेंगे (LoadBalancer पता, DNS रिकॉर्ड): यह हर एंडपॉइंट URL में विज्ञापित होता है और बनाए गए प्रमाणपत्र में लिखा जाता है। यह वह जगह **नहीं** है जहाँ सर्वर बाइंड होता है: लाइब्रेरी हर इंटरफ़ेस पर सुनती है और केवल पोर्ट लेती है।

UaExpert या किसी और क्लाइंट के साथ:

1. उस URL के साथ सर्वर जोड़ें और `Basic256Sha256` / `Sign & Encrypt` चुनें।
2. *Username* चुनें, और ऐसे HotLoop उपयोगकर्ता से लॉगिन करें जिसके पास `tags.read` और `values.read` हैं; या, `HOTLOOP_OPCUA_SERVER_ALLOW_X509` चालू होने पर, *Certificate* चुनें और वह उपयोगकर्ता प्रमाणपत्र और उसकी कुंजी दें जो एडमिन ने किसी उपयोगकर्ता से जोड़ी है।
3. पहला कनेक्शन ठुकरा दिया जाता है क्योंकि सर्वर अभी क्लाइंट के प्रमाणपत्र पर भरोसा नहीं करता। उसे `<PKI_DIR>/rejected/` में खोजें (क्लस्टर में PKI वॉल्यूम पर), `trusted/` में ले जाएँ, और फिर जुड़ें।
4. पहली बार क्लाइंट पूछता है कि सर्वर के प्रमाणपत्र पर भरोसा करें या नहीं; थंबप्रिंट को स्टार्ट-अप लॉग वाले से मिलाएँ।
5. *Objects* → डिवाइस → उसके टैग ब्राउज़ करें, और टैग को डेटा-एक्सेस व्यू में खींचें; वे सब्सक्राइब हो जाते हैं।

## क्लाइंट के रूप में Ignition 8.3

**2026-09-27 को Ignition 8.3.9 के साथ सत्यापित**, जो मौजूदा स्थिर रिलीज़ है, Inductive Automation की अपनी कंटेनर इमेज (`inductiveautomation/ignition:8.3.9`, ट्रायल पर स्टैंडर्ड एडिशन) में, ऐसे HotLoop Gateway के विरुद्ध जिसका डेमो डिवाइस `extruder-1` सिम्युलेटर से चलता है। शुरू से अंत तक जो दिखाया गया:

- Ignition का `opc.tcp://<gateway>:4840` से OPC UA कनेक्शन, `Basic256Sha256` और `SignAndEncrypt` के साथ, HotLoop **viewer** के रूप में साइन-इन;
- दोनों दिशाओं में प्रमाणपत्र भरोसा, जैसा नीचे है;
- Ignition के `[default]` प्रोवाइडर में OPC टैग जो HotLoop नोड की ओर इशारा करते हैं, Good गुणवत्ता के साथ पढ़े गए और सिम्युलेटर के चलने के साथ बदलते रहे। Ignition ने जो भी मान दिखाया वह ऐसा था जो HotLoop के अपने `/api/values` ने रखा था: वही double तार पर बिना बदले जाता है, इसलिए उनकी बराबरी से तुलना होती है, नज़दीकी से नहीं। HotLoop में `string` घोषित एक टेक्स्ट टैग ने Ignition के String टैग में "RUNNING" पढ़ा;
- Ignition से लिखना ठुकराया गया: Ignition ने लिखने का अनुरोध भेजा, HotLoop ने `Bad_NotWritable` से जवाब दिया (केवल-Sign चैनल पर तार से पढ़ा, जहाँ जवाब हस्ताक्षरित है पर एन्क्रिप्टेड नहीं), और HotLoop का मान नहीं हिला;
- Ignition की दी हर सुरक्षा पॉलिसी और मोड, नीचे।

### सेट करना

HotLoop की ओर, Ignition से पहले:

1. सर्वर चालू करें और `HOTLOOP_OPCUA_SERVER_ENDPOINT_HOST` को उस नाम पर सेट करें जिससे Ignition Gateway तक पहुँचता है। वह नाम सर्वर के विज्ञापित हर एंडपॉइंट URL में और उसके प्रमाणपत्र में है।
2. Create a HotLoop user for Ignition with the **viewer** role (an admin does it    with `POST /api/users`; see [Authentication and users](/hi/iot/authentication/)). Any role with `tags.read` and    `values.read` signs in. Give it `values.write` as well (the operator role has    it) and Ignition can write the tags marked writable.

Ignition Gateway में (पोर्ट 8088 पर वेब UI):

3. Connections के नीचे **OPC Connections** पेज पर (`/app/connections/opc-client-connections`), **OPC UA** कनेक्शन बनाएँ। एंडपॉइंट URL `opc.tcp://<gateway>:4840`; `Basic256Sha256` / `SignAndEncrypt` एंडपॉइंट चुनें; प्रमाणीकरण **Username**, HotLoop उपयोगकर्ता और पासवर्ड के साथ। कनेक्शन तुरंत Faulted हो जाता है, जो अपेक्षित है: चरण 4।
4. **HotLoop में Ignition को मंज़ूर करें।** Ignition का क्लाइंट प्रमाणपत्र अब Gateway के `<PKI_DIR>/rejected/` में है (कंटेनर और चार्ट में `/data/opcua-pki/rejected`), जिसका नाम उसके SHA-1 थंबप्रिंट पर है, `<thumbprint>.crt`। थंबप्रिंट को Ignition के अपने OPC UA क्लाइंट प्रमाणपत्र से मिलाएँ, जो OPC प्रमाणपत्र पेज (`/app/connections/opc/security/certificates`) पर दिखता है। फिर फ़ाइल को `trusted/` में ले जाएँ। किसी भी ओर रीस्टार्ट नहीं। HotLoop अस्वीकृति को लॉग नहीं करता; फ़ाइल ही इसका एकमात्र संकेत है।
5. **Ignition में HotLoop को मंज़ूर करें।** कनेक्शन अब दूसरी दिशा में विफल होता है: स्थिति में `Bad_SecurityChecksFailed ... unable to find valid certification path` दिखता है। HotLoop का प्रमाणपत्र उसी पेज पर Ignition के ठुकराए **क्लाइंट** प्रमाणपत्रों में है। उसके थंबप्रिंट को उससे मिलाएँ जो HotLoop शुरू होते समय लॉग करता है (`generated a self-signed OPC UA application certificate ... thumbprint=`) और उस पर भरोसा करें। रीस्टार्ट नहीं; कनेक्शन सेकंडों में आ जाता है।
6. **टैग।** कनेक्शन को OPC सर्वर मानकर और नेमस्पेस-URI रूप में आइटम पाथ के साथ OPC टैग बनाएँ, जिसे Ignition जैसा है वैसा स्वीकार करता है:

   ```
   nsu=urn:hotloop:ua:gateway;s=extruder-1/Emberburn_Temperature
   ```

   हर एक को वैसा घोषित करें जैसा HotLoop प्रकाशित करता है ([डेटा प्रकार](#डेटा-प्रकार) देखें): float के लिए Float8, Boolean, String, `int16` के लिए Int2, `uint16` या `int32` के लिए Int4, चौड़े पूर्णांकों के लिए Int8। वे टैग समूह की दर पर सब्सक्राइब होते हैं, और HotLoop तेज़ सैंपलिंग दर को डिवाइस के पोल अंतराल तक बढ़ा देता है।

वही काम, फ़ाइलों से या REST API से:

- कनेक्शन संसाधन `data/config/resources/core/ignition/opc-connection/<name>/config.json` है, प्रोफ़ाइल प्रकार `com.inductiveautomation.OpcUaServerType`, या `POST /data/api/v1/resources/ignition/opc-connection`। इसमें दो चीज़ें स्पष्ट नहीं हैं। पासवर्ड एक एम्बेडेड सीक्रेट है, एक JWE जो `POST /data/api/v1/encryption/encrypt` सादे टेक्स्ट से बनाता है; सादी स्ट्रिंग स्वीकार नहीं होती। और `security` ब्लॉक को गेटवे के क्लाइंट की स्टोर का उपनाम और उसका पासवर्ड चाहिए: इसे छोड़ दें तो कनेक्शन NullPointerException से विफल होता है, और खाली उपनाम दें तो `Unable to retrieve KeyPair for alias 'client'` से। ब्लॉक को डिफ़ॉल्ट `Ignition OPC UA Server` लूपबैक कनेक्शन से कॉपी करें, जिसमें दोनों हैं।
- प्रमाणपत्र `data/config/local/com.inductiveautomation.opcua/client/security/pki/` (`rejected/certs`, `trusted/certs`) में हैं, या API से `GET /data/opc-ua/api/v1/client/pki/certificates/rejected` और `POST .../trusted/<sha1>` से। **Ignition फ़ाइलों के नाम थंबप्रिंट पर नहीं रखता**; API का `signature` फ़ील्ड SHA-1 थंबप्रिंट है, और वह वही है जो HotLoop लॉग करता है।
- टैग `POST /data/api/v1/tags/import?provider=default&type=json` से इंपोर्ट होते हैं।
- हर API कॉल को API कुंजी चाहिए (API Keys पेज, `/app/platform/security/api-keys`), और कुंजी तभी निकलती है जब उसका कोई सुरक्षा स्तर गेटवे की रीड या राइट अनुमतियों में हो (`security-properties` संसाधन)।

### क्या उम्मीद करें

- **`Bad_SecurityChecksFailed` के दो अलग मतलब हैं।** Ignition वही स्थिति तब दिखाता है जब HotLoop Ignition का प्रमाणपत्र ठुकराता है (चरण 4; संदेश में कारण नहीं) और जब Ignition HotLoop का प्रमाणपत्र ठुकराता है (चरण 5; संदेश कहता है *unable to find valid certification path*)। पहले HotLoop का `rejected/` देखें।
- **HotLoop का रीडिप्लॉय अपना प्रमाणपत्र रखता है।** 4.15.3 तक ऐसा नहीं था: प्रमाणपत्र को कंटेनर का होस्ट नाम कवर करना होता था, जो कंटेनर दोबारा बनने पर हर बार बदलता है, इसलिए हर अपग्रेड नया प्रमाणपत्र बनाता था और Ignition सर्वर तब तक ठुकराता रहता जब तक कोई दोबारा भरोसा न करे। देखें [सर्वर प्रमाणपत्र](#सर्वर-प्रमाणपत्र)। PKI वॉल्यूम खो जाए तो प्रमाणपत्र अब भी बदलता है।
- **संख्यात्मक घोषित टेक्स्ट टैग `Bad_TypeMismatch` पढ़ता है।** HotLoop टैग को उसी प्रकार में प्रकाशित करता है जिसमें वह घोषित है, और "RUNNING" वाला `float` टैग Double नहीं हो सकता। 4.15.3 तक Discover tags से बने टैग सब `float` घोषित थे; देखें [नेटिव ड्राइवर](/hi/iot/protocols/#opc-ua)। उन्हें `string` घोषित करें।
- **लिखना ठुकराया जाता है, और Ignition कारण धुंधला कर देता है।** HotLoop `Bad_NotWritable` से जवाब देता है। Ignition का अपना OPC UA सर्वर, उसी टैग पर लिखने को कहने पर, केवल एक सामान्य `Bad` (0x80000000) आगे भेजता है। Ignition टैग का मान नहीं बदलता।
- **पुरानी पॉलिसियाँ तभी चलती हैं जब चालू की गई हों।** Ignition `Basic128Rsa15` और `Basic256` देता है। कनेक्शन में `Basic256Sha256` या `Aes` पॉलिसियों में से एक चुनें।
- **ट्रायल।** बिना लाइसेंस का 8.3 गेटवे दो घंटे चलता है और फिर तब तक चलना बंद कर देता है जब तक Gateway वेब UI में ट्रायल रीसेट न हो। ट्रायल खत्म होने पर टैग पुराने हो जाते हैं; वह Ignition है, कनेक्शन नहीं।

### पॉलिसी मैट्रिक्स

हर पंक्ति उस पॉलिसी और मोड वाला ताज़ा सत्र है, जो लाइव मान पढ़ता है। दो पुरानी पंक्तियाँ `HOTLOOP_OPCUA_SERVER_ALLOW_DEPRECATED_POLICIES` चालू करके मापी गईं; इसके बंद रहने पर, जैसा डिफ़ॉल्ट है, वे दोनों पॉलिसियाँ नहीं दी जातीं और उनमें से एक माँगने वाला चैनल ठुकरा दिया जाता है:

| पॉलिसी | SignAndEncrypt | Sign |
|---|---|---|
| `Basic256Sha256` | काम करती है | काम करती है |
| `Aes128_Sha256_RsaOaep` | काम करती है | काम करती है |
| `Aes256_Sha256_RsaPss` | काम करती है | काम करती है |
| `Basic256` (पुरानी) | काम करती है | काम करती है |
| `Basic128Rsa15` (पुरानी) | काम करती है | काम करती है |

`None` तब तक नहीं दी जाती जब तक `HOTLOOP_OPCUA_SERVER_ALLOW_INSECURE` सेट न हो, और इसे आज़माया नहीं गया।

## Switching it off and on

An admin turns it off or back on from Settings, Built-in services, or with MCP's `save_settings` (`ui.opcuaServerEnabled`, true or false). Off closes the port at once and disconnects every client, and a client that tries is refused; on opens it again and it serves the live tags, with no restart. The choice is kept in the database, wins over `HOTLOOP_OPCUA_SERVER_ENABLED`, and stays through a restart and an upgrade; the variable is only the default for an install that has never chosen. The entry shows whether it is running, and when it is on and not running, why (its port is taken, or HotLoop sign-in is off and there are no users to log in as). Every change is on the record in the system log with who made it.

## कॉन्फ़िगरेशन

| वेरिएबल | डिफ़ॉल्ट | <span class="sr-only">विवरण</span> |
|---|---|---|
| `HOTLOOP_OPCUA_SERVER_ENABLED` | `true` | बाइनरी और चार्ट में चालू; `false` सर्वर बंद करता है |
| `HOTLOOP_OPCUA_SERVER_PORT` | `4840` | TCP पोर्ट, हर इंटरफ़ेस पर |
| `HOTLOOP_OPCUA_SERVER_ENDPOINT_HOST` | इस मशीन का होस्ट नाम | क्लाइंट को जिससे जुड़ने को कहा जाता है; बनाए गए प्रमाणपत्र में भी लिखा जाता है। **इसे सेट करें।** |
| `HOTLOOP_OPCUA_SERVER_APPLICATION_URI` | `urn:hotloop:gateway[:<siteId>]` | रीस्टार्ट के पार स्थिर रहना चाहिए; URI होना चाहिए |
| `HOTLOOP_OPCUA_SERVER_PKI_DIR` | `/data/opcua-pki` | प्रमाणपत्र, कुंजी, `trusted/`, `rejected/`। इसे वॉल्यूम पर रखें |
| `HOTLOOP_OPCUA_SERVER_CERT_FILE` / `_KEY_FILE` | n/a | नई जोड़ी बनाने की जगह यही RSA जोड़ी इस्तेमाल करें; दोनों सेट करें या कोई नहीं |
| `HOTLOOP_OPCUA_SERVER_CERT_HOSTS` | n/a | बनाए गए प्रमाणपत्र के लिए अतिरिक्त DNS नाम / IP |
| `HOTLOOP_OPCUA_SERVER_ALLOW_INSECURE` | `false` | SecurityPolicy None देता है। शुरू में चेतावनी |
| `HOTLOOP_OPCUA_SERVER_ALLOW_ANONYMOUS` | `false` | बिना पहचान वाले सत्र स्वीकार करता है। शुरू में चेतावनी |
| `HOTLOOP_OPCUA_SERVER_TRUST_ALL_CLIENT_CERTS` | `false` | क्लाइंट प्रमाणपत्र की मंज़ूरी छोड़ देता है। शुरू में चेतावनी |
| `HOTLOOP_OPCUA_SERVER_ALLOW_X509` | `true` | Offer the Certificate user token: a client signs in with a certificate attached to a user ([X.509 user certificates](#x509-user-certificates)). Noted at startup |
| `HOTLOOP_OPCUA_SERVER_ALLOW_DEPRECATED_POLICIES` | `false` | पुराने क्लाइंट के लिए पुरानी `Basic128Rsa15` और `Basic256` पॉलिसियाँ देता है ([ट्रांसपोर्ट](#ट्रांसपोर्ट))। शुरू में चेतावनी |
| `HOTLOOP_OPCUA_SERVER_MAX_SESSIONS` | `20` | 0 = असीमित |
| `HOTLOOP_OPCUA_SERVER_MAX_SUBSCRIPTIONS` | `200` | 0 = असीमित |
| `HOTLOOP_OPCUA_SERVER_RECONCILE_INTERVAL` | `30s` | सुरक्षा जाल वाले मिलान की अवधि |

सर्वर `--mcp-stdio` मोड में शुरू नहीं होता: वहाँ कोई एजेंट इस बाइनरी को सहायक के रूप में चलाता है, और दूसरे प्रोसेस का असली Gateway से पोर्ट 4840 के लिए टकराना संभव नहीं होना चाहिए।

### Helm

`charts/hotloop/values.yaml` में `opcuaServer.*`। इसे चालू करने पर एक Service जुड़ती है (`<release>-opcua`, डिफ़ॉल्ट ClusterIP; क्लस्टर के बाहर के क्लाइंट के लिए LoadBalancer या NodePort जानबूझकर किया गया चुनाव है), PKI डायरेक्टरी के लिए एक PVC (`opcuaServer.persistence`; इसे खोने का मतलब है कि हर क्लाइंट को नए प्रमाणपत्र पर भरोसा करना होगा), कंटेनर पोर्ट, और, ताकि `networkPolicy.enabled` और `opcuaServer.enabled` साथ चालू होने पर चुपचाप ऐसा सर्वर न सुनता रहे जिस तक कुछ पहुँच न सके, डिफ़ॉल्ट NetworkPolicy के ingress नियम में पोर्ट। कस्टम `networkPolicy.ingress` उस नियम को बदल देता है, जैसा ब्रोकर के लिए होता है, और तब पोर्ट खुद सूचीबद्ध करना होता है। `opcuaServer.tls.existingSecret` बनाए गए प्रमाणपत्र की जगह `kubernetes.io/tls` Secret देता है।

## किसके साथ चलाया गया

HotLoop को असली उपकरण और असली सर्वर के विरुद्ध चलाया गया है, और 2026-11-17 को असली हार्डवेयर पर।

---
title: "MQTT-Erkennung"
description: "ESPHome, Zigbee2MQTT, Tasmota oder Shelly am Broker anmelden: Das Gerät erscheint nur lesbar, bis ein admin es annimmt und jeden Punkt freischaltet."
---

:::note[Enthält auch, was noch kommt]
Diese Seite behandelt auch einige Dinge, die neuer sind als HotLoop core 4.33.1, das aktuelle Release. Teile davon sind in Ihrer Installation womöglich noch nicht enthalten. Die [Versionshinweise](/de/releases/) sagen, was sich geändert hat.
:::

Richten Sie ein Gerät auf den Broker von HotLoop, und es erscheint. Seine Sensoren lesen, seine Schalter zeigen ihren Zustand, seine Entitäten tragen die Namen, Einheiten und Klassen, die es angekündigt hat. Niemand tippt eine Tag-Liste.

Discovery befiehlt nie von sich aus etwas. Jeder Punkt, den sie anlegt, ist schreibgeschützt und bleibt es, bis ein Administrator das Gerät akzeptiert. Dann schaltet der Administrator jeden Punkt von Hand scharf und sieht sich dabei das genaue Topic an, an das der Befehl gehen wird. Ein Gerät, das sich ankündigt, teilt Ihnen mit, was es ist. Das ist nützlich. Ein Recht, ein Relais in Ihrer Anlage zu schalten, erwirbt es dadurch nicht.

Das ist die Regel für ein Werk, und sie ist der Standard. Ein Haus ist der einzige Ort, an dem sie umgedreht wird: siehe [Das Heimprofil](#das-heimprofil).

## Das Heimprofil

Eine Hausinstallation (`profile: home` im Chart, `HOTLOOP_PROFILE=home`) folgt der obigen Regel nicht. Sie akzeptiert jedes Gerät, das sie findet, und schaltet jeden Punkt scharf, der einen Befehl annimmt, Schlösser und Türen eingeschlossen, und sie schaltet Schreibzugriffe ein (`HOTLOOP_ALLOW_WRITES` ist dort standardmäßig true; ein Deployment, das false sagt, behält false).

Warum. Die Regel stimmt dort, wo jemand in einem Werk weiß, welcher Punkt eines Geräts Stahl bewegt. In einem Haus ist die Person, die das Licht anschließt, diejenige, die für jeden Punkt jedes Geräts auf Akzeptieren und Scharfschalten geklickt hätte, und ein Hausbesitzer, der erst einen Bildschirm finden muss, bevor „Licht ausschalten“ funktioniert, hat kein Zuhause bekommen. Eine Hausinstallation steuert daher jedes Gerät, das sie findet.

Was es genau tut:

- Jedes entdeckte Gerät, das zu einem Gerät gemacht wurde (eine Quelle mit `autoCreate`, was der eingebettete Broker ist), wird als Akteur `home profile` innerhalb weniger Sekunden nach seiner ersten Ankündigung akzeptiert.
- Jeder Punkt einer Komponente mit einem Befehls-Topic wird scharf geschaltet, über denselben Store-Aufruf, den der Tag-Editor macht, und seine Steuer-Entität erscheint. Ein Sensor ohne Befehls-Topic hat nichts, was sich scharf schalten ließe, und bleibt schreibgeschützt.
- Jedes Tag wird nur einmal scharf geschaltet. Ein Punkt, den eine Person ausschaltet, bleibt aus, und ein Gerät, das eine Person selbst akzeptiert hat, bleibt ihr überlassen.
- Jede dieser Aktionen ist eine Audit-Zeile am Gerät, „home profile armed N point(s)“, und die Schreibzugriffe selbst laufen durch dasselbe Schreib-Gate, mit denselben Bereichsprüfungen und demselben Audit wie jeder andere.

Was sich nicht ändert: Eine Anlage, eine Edge-Box und jede Installation ohne das Profil behalten die Regel von oben. Sie behalten auch `safety.allowWrites: false`. Was eine Person steuern darf, bestimmen weiterhin die Rollen von HotLoop. Ein Kind kann die Tür weiterhin nicht entriegeln, weil die Rolle nur `light`, `fan` und `switch` enthält ([Authentifizierung und Benutzer](/de/iot/authentication/)). Das Profil schaltet die Punkte scharf, und die Rolle der Person entscheidet, wer sie benutzen darf.

## Welche Geräte sich selbst ankündigen

Das Format ist das mit Topics wie `homeassistant/sensor/kitchen/power/config`. Es trägt den Namen des Projekts, das es definiert hat. HotLoop spricht es, weil die Hersteller es veröffentlichen, und das ist die ganze Beziehung.

| Publisher | Wie es hierher kommt | Wogegen wir es testen |
|---|---|---|
| **ESPHome** (seine `mqtt:`-Komponente) | je Komponente, standardmäßig an, retained | aufgezeichnete Ausgabe echter Knoten (siehe unten) |
| **Zigbee2MQTT** | je Komponente, mit Templates fast überall | aufgezeichnete Ausgabe echter Installationen |
| **Tasmota** | sein eigenes Format, unten | aufgezeichnete Ausgabe von neun echten Geräten |
| **Shelly** (Gen2, Gen3, Gen4) | gar keine Ankündigung; gelernt aus den Statusmeldungen, die es veröffentlicht, unten | aufgezeichnete Ausgabe von fünfzehn Sätzen echter Nachrichten und die Dokumentation des Herstellers |
| Alles andere, das das Format veröffentlicht | dasselbe | die eigenen Regeln des Formats |

ESPHome wird an Aufzeichnungen echter Knoten gemessen, genau wie Zigbee2MQTT.

Die Aufzeichnungen sind Nachrichten, die eine echte Installation veröffentlicht hat. Wer sie betrieb, hat sie mitgeschnitten, mit notiertem Hersteller, Version und Gerät und ohne eine Änderung außer den JSON-Leerzeichen.

## Tasmota

Das aktuelle Tasmota veröffentlicht das `homeassistant/`-Format nicht, weil es laut Dokumentation aus allen Builds entfernt wurde. Was es retained veröffentlicht, ist sein eigenes:

- `tasmota/discovery/<MAC>/config`: das Gerät (sein Topic, sein Full-Topic-Muster, seine Relais und Lichter, seine Wörter für An und Aus, seine Last-Will-Wörter);
- `tasmota/discovery/<MAC>/sensors`: was seine Sensoren gerade lesen.

Beide schreibt `TasDiscovery` in Tasmotas `xdrv_12_discovery.ino` (gelesen bei arendst/Tasmota `development` 5c295fb, 2026-10-12). HotLoop macht aus beiden dieselben Komponenten wie bei jedem anderen Publisher. Alles danach ist ein einziger Codepfad: der Bildschirm Discovered, Akzeptieren, Scharfschalten, Safe writes und das Lesen. Die MAC ist die Identität des Geräts. Ein Gerät, das sich auch im `homeassistant/`-Format ankündigt (eine alte Firmware mit SetOption19), ist dasselbe Gerät.

| Tasmota sagt | HotLoop erzeugt |
|---|---|
| ein Relais (`rl` 1) | einen Schalter: liest `stat/<topic>/POWER` (`POWER1`, `POWER2` und so weiter, wenn es mehrere gibt), in den eigenen An- und Aus-Wörtern des Geräts; befiehlt `cmnd/<topic>/POWER[n]` mit ON oder OFF |
| ein Licht (`rl` 2) | ein Licht: An und Aus genauso. Bei einem Dimmer ist sein Pegel der `Dimmer`-Schlüssel von `tele/<topic>/STATE`, 0 bis 100, und wird mit `cmnd/<topic>/Dimmer` gesetzt |
| jede Zahl in der Sensornachricht | je einen Sensor, gelesen aus `tele/<topic>/SENSOR` über seinen Pfad (`ENERGY` `Power`, `SCD40` `CarbonDioxide`), mit der Einheit und Klasse, die Tasmota diesem Namen gibt. Das Array eines Drehstromzählers ergibt einen Sensor je Phase |
| sein Last Will | Verfügbarkeit: `tele/<topic>/LWT`, mit den eigenen Wörtern Online und Offline des Geräts |

Die Topics werden so gebaut, wie Tasmota sie baut: sein Full Topic, in das `%prefix%` und `%topic%` eingesetzt sind. Ein Gerät, dessen Besitzer das Full Topic geändert hat, liest und befiehlt auf den Topics, die es tatsächlich benutzt. Beispiele sind `tasmota/35D7A0/%prefix%/` und `bi/test/%topic%/%prefix%`.

HotLoop sagt, was es nicht liest, in den Problemen der Quelle, und schweigt nie darüber. Das betrifft Rollläden, einen Schalter-Eingang, eine Taste, einen iFan und eine Kamera. Es betrifft auch die Farben eines Farblichts und die Helligkeit eines Geräts mit mehr als einem Licht. Keine der Aufzeichnungen zeigt, dass eines davon funktioniert, also behauptet hier nichts, sie zu lesen.

**Nachfragen.** Tasmota meldet ein Relais, wenn es sich ändert, und alles alle fünf Minuten. Deshalb sendet HotLoop eine leere Nachricht an `cmnd/<topic>/POWER`, sobald ein Gerät gelesen wird. Tasmota antwortet mit dem Zustand jedes Relais und schaltet nichts. Ohne sie liest ein Gerät, das sich nicht geändert hat, nach dem Start von HotLoop bis zu fünf Minuten lang unbekannt. Die Nachricht ist leer und geht an ein Topic, das auf `POWER` endet. Eine reine Lausch-Quelle sendet gar nichts.

**Die Helligkeit eines Lichts** kommt mit der Telemetrie von Tasmota, alle fünf Minuten, außer die `TelePeriod` des Geräts ist kürzer. Sie kommt nicht in dem Moment, in dem sie sich ändert. An und Aus kommen sofort.

**An jedem Broker** ist das Format ein Schalter (`tasmota` am Broker, in Settings, MQTT). Ein jetzt hinzugefügter Broker hat ihn an, und der eingebettete Broker hat ihn immer. Ein Broker, der schon existierte, hört genau wie zuvor weiter zu, der Schalter bleibt also aus, bis jemand ihn einschaltet. Aus heißt, dass HotLoop dort nicht einmal `tasmota/discovery/#` abonniert.

Eine Konfiguration ist nicht vertrauenswürdig wie jede andere. HotLoop lehnt jeden dieser Fälle mit Begründung ab und erzeugt nichts:

- eine Nachricht, die unter einer MAC veröffentlicht wurde, die nicht die ist, die sie nennt;
- ein Full Topic ohne `%topic%` oder mit einem Platzhalter;
- ein Topic mit einem Schrägstrich darin;
- ein An-Wort mit einem Anführungszeichen darin;
- eine Version, die es nicht kennt.

 Ein Sensorname mit einem Anführungszeichen darin erreicht nie ein Template.

**Wogegen das getestet wurde.** Echte Nachrichten von neun Geräten, mitgeschnitten von Tasmotas eigener Konsole:

| Aufzeichnung | Gerät | Quelle |
|---|---|---|
| esp32-8relay-13.4.0 | ESP32-Platine, 8 Relais, Tasmota 13.4.0 | github.com/arendst/Tasmota/issues/20953 |
| esp32-zigbee-gateway-reboots-15.3.0.1 | ESP32 ohne Relais, drei Starts | github.com/arendst/Tasmota/issues/24487 |
| esp8266-sps30-scd40-airsensor-14.1.0 | CO2- und Partikelsensor, 14.1.0 | github.com/arendst/Tasmota/issues/24780 |
| esp8266-sps30-scd40-airsensor-15.4.0-invalid-json | dasselbe Gerät mit 15.4.0, dessen Firmware JSON mit einem abschließenden Komma veröffentlichte | dasselbe Issue |
| nous-a1t-energy-plug-14.5.0 | NOUS-A1T-Steckdose mit Energiemessung | github.com/arendst/Tasmota/issues/23094 |
| olimex-esp32-poe-counter-custom-fulltopic-14.5.0 | Zähler und ein Drehstromzähler, Full Topic geändert | github.com/arendst/Tasmota/issues/23775 |
| shelly-dimmer2-15.3.0.3 | Shelly Dimmer 2 mit Tasmota | github.com/arendst/Tasmota/issues/24560 |
| tuyamcu-energy-meter-custom-fulltopic-14.5.0 | TuyaMCU-Energiezähler, Full Topic geändert | github.com/arendst/Tasmota/issues/23165 |
| wemos-2relay-15.1.0.1 | zwei Relais, aus dem Konsolenprotokoll des Tasmota-Autors selbst | github.com/arendst/Tasmota/issues/24006 |

Heute ist das gegen aufgezeichnete Ausgaben echter Geräte geprüft. Den Aufzeichnungen fehlen zwei Dinge. Das eine ist die Helligkeit, weil die `tele/STATE`-Zeile des Dimmers in seinem Quellprotokoll verstümmelt war. Sein Schlüssel `Dimmer` steht im `STATUS11` derselben Aufzeichnung, das Tasmota mit derselben Funktion baut. Das andere ist die beantwortete Power-Abfrage. Die Aufzeichnungen zeigen die Frage und die Antwort aus der Konsole von Tasmota. Sie zeigen nicht, dass HotLoop fragt, dieser Schritt ist hier also nicht belegt.

## Shelly

Ein Shelly Gen2, Gen3 oder Gen4 kündigt nichts an. Es gibt kein Konfigurations-Topic, auf das man warten könnte. Mit eingeschaltetem MQTT und eingeschalteten Status-Benachrichtigungen veröffentlicht das Gerät bei jeder Änderung den ganzen Status jeder Komponente auf `<prefix>/status/<component>`. Die Komponenten sind `switch:0`, `cover:0`, `light:0`, `input:0` und ein virtuelles `boolean:200`. Sein Last Will geht auf `<prefix>/online`. HotLoop lernt das Gerät also aus dem, was es sagt. Das sind die Komponenten, die es veröffentlicht hat, die Felder, die jede getragen hat, und die MAC aus seinem `sys`-Status. Das Präfix ist standardmäßig die ID des Geräts (`shellyplus2pm-485519968144`), also sein Modell und seine MAC. Ein Gerät mit seinem Standardpräfix wartet nicht auf `sys`. Ein Gerät mit einem von Hand getippten Präfix (`ShellyLichtGarten`) muss zuerst `sys` veröffentlichen. Bis dahin kann HotLoop es nicht von einem anderen unterscheiden, daher nennen die Probleme der Quelle es, und HotLoop erzeugt nichts.

Was gelernt wurde, wird je Präfix gespeichert und wächst nur. Eine Komponente, die verstummt, ist nicht entfernt. Ein Status mit weniger Inhalt als der letzte nimmt nichts weg. Ein Neustart lässt ein Gerät also keine Teile verlieren. Alles Weitere folgt dem Weg, den jeder andere Publisher nimmt. Das sind der Discovered-Bildschirm, das Akzeptieren, das Scharfschalten jedes Punkts, Safe writes und das Lesen.

| Shelly sagt | HotLoop erzeugt |
|---|---|
| `switch:n` mit einem `output` | einen Schalter: liest `output` aus `<prefix>/status/switch:n`; befiehlt `<prefix>/command/switch:n` mit `on` oder `off` |
| `light:n` | ein Licht genauso, mit `set,true` und `set,false`; mit `brightness` in seinem Status ein Pegel von 0 bis 100, gesendet als `set,true,<level>` |
| `cover:n` | eine Abdeckung: liest `state` (open, closed, opening, closing, stopped) und sendet `open`, `close` und `stop`. Eine Abdeckung, die `pos_control` sagt, ist kalibriert, liest also auch `current_pos` und bekommt `pos,<n>`; eine, die es nicht ist, öffnet und schließt nur |
| `apower`, `voltage`, `current`, `freq`, `pf`, `aenergy.total`, `temperature.tC` an einem switch, light oder cover | je einen Sensor, in W, V, A, Hz, Wh und Grad C, mit der Klasse, die Shellys Dokumentation ihnen gibt |
| `input:n` | einen Binärsensor seines `state` |
| `devicepower:n`, `voltmeter:n`, `illuminance:n`, `presencezone:n` | Sensoren und Binärsensoren für Batterie, externe Versorgung, Spannung, Helligkeitspegel, Anwesenheit und Anzahl der Objekte |
| `boolean:n`, `number:n`, `enum:n` (virtuelle Komponenten) | schreibgeschützte Sensoren. Eine virtuelle Komponente zu setzen ist ein RPC-Aufruf, den dies nicht tut, und jede wird in den Problemen der Quelle genannt |
| sein `online`-Last-Will | Verfügbarkeit, mit Shellys eigenen `true` und `false` |

Die MQTT-Seite des Herstellers listet diese Befehle unter MQTT Control, und die Tests halten HotLoop an diese Liste. Ein Schalter nimmt `on`, `off` und `toggle`. Ein Licht nimmt `set,<bool>,<brightness>`, und eine Abdeckung nimmt `open`, `close`, `stop` und `pos,<n>`. Jeder ist ein Schreibzugriff durch das Gate, scharfgeschaltet von einem Menschen.

**Nachfragen.** Ein Shelly veröffentlicht eine Komponente, wenn sie sich ändert, ein unverändertes Gerät würde also bis dahin unbekannt lesen. Sobald ein Gerät gelesen wird, sendet HotLoop `status_update` an `<prefix>/command`. Dieselbe Seite sagt, dass das Gerät daraufhin den Status seiner Komponenten veröffentlicht und nichts bewegt. Es ist dieses eine Wort, gesendet an ein Topic, das auf `/command` endet, während eine reine Lausch-Quelle nichts sendet. Es passiert jedes Mal, wenn das Lesen des Geräts beginnt, wer also mehrere Punkte hintereinander scharfschaltet, fragt mehrmals nach.

**Was am Gerät eingeschaltet sein muss.** Schalten Sie MQTT ein, mit der Adresse des Brokers, und die Status-Benachrichtigungen (`status_ntf`), und für Befehle die Steuerung (`enable_control`). Der eigene Broker von HotLoop hat ein Login-Profil `shelly`, benannt nach dem Präfix des Geräts. Damit darf das Gerät seine Status veröffentlichen und `<prefix>/command` hören, sonst nichts.

**Was es nicht liest.** Die Probleme der Quelle sagen es, und HotLoop schweigt nie darüber. Das betrifft eine Komponente einer Art, die es noch nicht gesehen hat. Beispiele sind `lora:100` an einem Gen4 mit dem LoRa-Add-on, ein `pm1` und ein `em`. Es betrifft einen Schalter oder eine Abdeckung, dem das Feld fehlt, aus dem gelesen wird. Es betrifft auch die Einstellung einer virtuellen Komponente. Eingangsereignisse (ein Doppelklick, ein langer Druck) kommen auf dem RPC-Benachrichtigungs-Topic `<prefix>/events/rpc`. HotLoop liest sie nicht und liest nur den `state` eines Eingangs. Ein Präfix mit mehr als zwei Ebenen (`home/garage/boiler`) wird nicht gehört, eine oder zwei Ebenen schon. Über RPC wird nichts gesendet.

**An jedem Broker** ist es ein Schalter (`shelly` am Broker, in Settings, MQTT). Ein jetzt hinzugefügter Broker hat ihn an, und der eingebettete Broker hat ihn immer. Ein Broker, der schon existierte, hört genau wie zuvor weiter zu, der Schalter bleibt also aus, bis jemand ihn einschaltet. Es ist ein Schalter, weil die Topics, auf die er hört, `+/status/+`, weit gefasst sind. Ein Broker, der unter `*/status/*` etwas anderes führt, will ihn aus. Aus heißt, dass HotLoop sie dort nicht abonniert.

Es ist nicht vertrauenswürdig wie jedes andere Topic. HotLoop ignoriert jeden dieser Fälle:

- ein Präfix, das nicht aus Buchstaben, Ziffern und `_.-` besteht;
- eine Komponente, die nicht `kind:number` ist;
- eine Nutzlast, die kein Objekt ist oder über 64 KiB liegt;
- ein Gerät, das mehr als 64 Komponenten meldet;
- mehr als 512 Geräte, die gleichzeitig gelernt werden.

Es lehnt eine Struktur ab, die unter einem Präfix gespeichert ist und behauptet, zu einem anderen zu gehören.

**Wogegen das getestet wurde.** Fünfzehn Sätze echter Nachrichten und die eigene Dokumentation des Herstellers.

| Aufzeichnung | Gerät | Quelle |
|---|---|---|
| plus-1-fw1.4.2-switch-rpc | Plus 1, Firmware 1.4.2 | github.com/iobroker-community-adapters/ioBroker.shelly/issues/1055 |
| plus-2pm-cover-mode | Plus 2PM als Rollladen, kalibriert | dasselbe Repository, issues/1088 |
| 1pm-mini-gen3-fw2.0.0-switch | 1PM Mini Gen3, 2.0.0 | dasselbe, issues/1592 |
| 2pm-gen3-fw2.0.1-beta3-switch | 2PM Gen3, 2.0.1-beta3, zwei Kanäle | dasselbe, issues/1627 |
| 2pm-gen4-lora-addon | 2PM Gen4 mit dem LoRa-Add-on | dasselbe, issues/1349 |
| plug-s-gen3-fw2.0.1-beta1-switch | Plug S Gen3 | dasselbe, issues/1594 |
| pro4pm-gen2-fw2.0.1-switch-set | Pro 4PM, 2.0.1, mit geschwärzter MAC des Einsenders | dasselbe, issues/1640 |
| pro-dimmer-2pm-fw1.3.0-light | Pro Dimmer 2PM | dasselbe, issues/974 |
| dimmer-gen3-light-sys | Dimmer Gen3 | github.com/enesbcs/shellyteacher4domo/issues/65 |
| pill-gen3-fw1.8.99 | Pill, 1.8.99, mit einem Voltmeter | das ioBroker-Repository, issues/1232 |
| presence-gen4-fw2.1.99-dev | Presence Gen4, drei Zonen | dasselbe, issues/1228 |
| frankever-sprinkler-virtual-components | eine Bewässerungssteuerung mit eigenem Präfix, virtuelle Komponenten | dasselbe, issues/1207 |
| official-docs-component-status | die Komponentenbeispiele des Herstellers: Plus 1PM, Plus 2PM, H&T, Pro 1, WDUS | shelly-api-docs.shelly.cloud |
| official-docs-mqtt-control | die MQTT-Control-Befehle des Herstellers | dasselbe |
| official-docs-mqtt-page, official-docs-notifications | die MQTT-Seite des Herstellers und ihre Benachrichtigungsbeispiele | dasselbe |

Zwei davon lassen sich nicht zu einem Gerät bauen, und die Tests sagen das. Das Präfix des Pro 4PM enthält die Schwärzung des Posters (`xxxx`) und kein `sys`. Das der Gartenleuchte ist ein eigenes Präfix, ebenfalls ohne `sys`. Beide warten auf ihre MAC, wie es ein echtes Gerät täte.

**Das ist gegen Aufzeichnungen und die Dokumentation geprüft, nicht gegen einen Shelly auf dem Prüfstand.** Bisher steht keiner hier, die Status sind also das, was echte Geräte veröffentlicht haben. Die Topics, die HotLoop liest, sind Topics, die diese Geräte benutzt haben. Die Befehle haben die Form, die der Hersteller dokumentiert. Die Aufzeichnungen zeigen nicht, wie ein Befehl ein Relais bewegt oder eine Abdeckung auf eine Position fährt. Auch die Antwort auf `status_update` zeigen sie nicht. Steht ein Shelly auf dem Prüfstand, sind das die drei Dinge, die man zuerst ausprobiert.

## Was passiert, wenn sich etwas ankündigt

1. **Es erscheint.** Am eingebetteten Broker ist ein Gerät, das sich ankündigt, sofort ein HotLoop-Gerät. Es hat das Protokoll `mqtt` und steht nicht im Baum. Es heißt so, wie es sich selbst genannt hat (`kitchen-plug`, bei einer Kollision dann `-2`). Es liest. Seine Tags heißen so, wie es sie angekündigt hat (`power`, `relay`). Seine Entitäten bekommen Namen, Geräteklasse, Statusklasse, Einheit, Kategorie und Icon, die die Konfiguration ihnen gegeben hat. Eine Entität, die die Konfiguration als standardmäßig aus kennzeichnet, startet deaktiviert.
2. **Nichts ist scharfgeschaltet.** Jedes Tag wird schreibgeschützt angelegt. Ein Schalter, eine Zahl oder ein Text bekommt sofort seine Steuer-Entität, nicht scharfgeschaltet (`armed: false`). Ein Bildschirm oder eine Automation kann `switch.kitchen_plug_relay` vom ersten Tag an nennen. Es funktioniert in dem Moment, in dem ein Mensch den Punkt scharfschaltet, und nicht vorher.
3. **Ein Admin entscheidet.** Devices, Discovered. Die Seite zeigt, wer es angekündigt hat (am eingebetteten Broker das Login und die Client-ID, die seine Konfiguration veröffentlicht haben). Sie listet jede Komponente, die das Gerät erzeugen würde, und jedes Topic, das es liest. Sie nennt jedes Befehls-Topic vollständig und sagt, worauf zu achten ist:

   - ein Befehls-Topic außerhalb der Topics, die die Komponente liest (eine „Lampe“, deren Befehle an `cmnd/boiler/POWER` gehen);
   - ein Befehls-Topic innerhalb des Erkennungspräfixes oder eines, das ein anderes Gerät ebenfalls beansprucht;
   - eine Konfiguration, die retained Befehle verlangt, weil ein retained Befehl bei jeder Wiederverbindung des Geräts erneut abgespielt wird;
   - Templates, die HotLoop nicht auswerten kann, und Konfigurationsschlüssel, die das Format nicht definiert.

   **Accept** hält es am Lesen und macht seine Punkte einzeln im Tag-Editor scharfschaltbar. Es schaltet nichts scharf. Schlägt das Gerät einen Bereich vor und ein Baumknoten heißt genau so, füllt der Accept-Dialog ihn vor. Ein Publisher sortiert sich nicht selbst unter Boiler Room ein, das klickt ein Mensch. **Ignore** wirft das Gerät, die Tags und die Entitäten weg (die Historie bleibt, wie bei jedem Gerät) und hält es weg, wenn es sich wieder ankündigt. Ein entdecktes Gerät zu löschen ist dasselbe wie es zu ignorieren, denn eines, das sich immer wieder ankündigt, käme einfach zurück.

## Was passiert, wenn ein Gerät seine Ankündigung ändert

**Ein anderes Login wird zur Prüfung angehalten, was es auch sagt.** Am eingebetteten Broker merkt sich ein Gerät sein akzeptiertes Login. Kündigt ein anderes Login dasselbe Gerät an, wird es zur Prüfung angehalten, beide Logins nebeneinander. Das gilt auch, wenn die Konfiguration Wort für Wort gleich ist, und das Log bekommt eine Warnung. Entweder hat jemand das Gerät auf ein neues Login umgezogen, oder ein Login kündigt ein Gerät an, das nicht seines ist. Mit Apply gilt das neue Login als das, von dem es akzeptiert wird. Mit Reject bleibt dieses Login, das dasselbe ankündigt, abgelehnt.

**Eine Konfiguration, die sich unter einem akzeptierten Gerät ändert, wird zur Prüfung angehalten.** Die akzeptierte Konfiguration läuft weiter. Der Discovered-Bildschirm zeigt die Änderung Feld für Feld, laufend gegen angekündigt, und ein Admin wendet sie an oder lehnt sie ab. Wenn eine Einheit von °C auf °F wechselt, bekommt eine falsche Zahl ein vertrauenswürdiges Gesicht. Ebenso ein Zustands-Topic, das woanders hinzeigt. Das Anwenden einer Änderung ändert nie, ob ein Punkt scharfgeschaltet ist: Das war die Entscheidung eines Menschen und bleibt es.

Ein Firmware-Update, ein neuer Gerätename, ein neues Modell oder ein anderes Symbol wird von selbst übernommen. Niemand sollte für einen Versionssprung klicken müssen.

Bevor jemand ein Gerät annimmt, gilt immer die neueste Ankündigung: noch hat niemand darauf aufgebaut.

**Eine leere Konfiguration zieht eine Komponente zurück.** Ihre Punkte lesen schlecht und sagen "withdrawn by the publisher at 14:02", und nichts wird gelöscht. Ein Alarm auf diesem Punkt behält sein Ziel und sagt, warum er schlecht ist. Kommt dieselbe Komponente zurück, wird sie wieder eingesetzt. Bis sie einen neuen Wert sendet, liest sie "announced again after a withdrawal; waiting for its next value". Sie gibt den Wert von vor ihrem Weggang nie als aktuell aus. Ein Gerät, das niemand akzeptiert hat und das jede seiner Komponenten zurückzieht, ist weg, weil niemand darauf aufgebaut hat.

**Benennt Zigbee2MQTT ein Gerät um**, löscht es dessen alte Konfigurations-Topics und kündigt neue mit denselben eindeutigen IDs an. HotLoop führt Komponenten über die eindeutige ID. Das ist also ein Zurückziehen und ein Wiedereinsetzen im Abstand einer Sekunde, und nichts geht verloren.

## So liest ein entdecktes Gerät

Ein Zustand läuft durch das Wert-Template der Komponente, falls sie eines hat, und dann durch die eigene Zuordnung der Komponente: Ein binärer Sensor nutzt `payload_on`/`payload_off` (standardmäßig `ON`/`OFF`). Ein Schalter nutzt `state_on`/`state_off`. Eine Zahl wird als Zahl gelesen, und ein Select als eine seiner Optionen. **Alles, was nicht passt, ist eine schlechte Lesung mit Begründung**, auf der Kachel angezeigt:

- `"CLOSE" is neither payload_on "CLOSED" nor payload_off "OPEN"`
- `value_json has no key 'temperature'`
- `"unavailable" is not a number`
- `the publisher sent no value` (er sendete `None`, `null`, nichts oder `unknown`)
- `no update for 300 s (expire_after)`

Der erste Fall ist echt: Zigbee2MQTT 1.41.0 kündigt den Fenstersensor eines Avatto TRV07 so an. Wer das aufgezeichnet hat, hat ein Issue eröffnet, weil das Fenster nie angezeigt wurde. HotLoop zeigt es als schlecht und sagt warum, statt zu raten.

**Verfügbarkeit** ist die Verbindung des Geräts, keine Lesung. Solange das Gerät auf seinem Verfügbarkeits-Topic offline meldet, zeigt es getrennt. Es sagt das in eigenen Worten: "the device says it is offline (plug/status = offline)". Seine Entitäten sind nicht verfügbar. Bis die erste Verfügbarkeitsnachricht eintrifft, ist ein Gerät mit konfigurierter Verfügbarkeit nicht verfügbar. Das ist die Regel des Formats, und sie ist richtig. Die Broker-Sitzung wird dafür nicht abgebaut: Sie wird mit jedem anderen Gerät an diesem Broker geteilt.

`expire_after` macht einen Wert schlecht, wenn so viele Sekunden lang kein Update kam. `off_delay` schaltet einen binären Sensor nach so vielen Sekunden aus. Die Konfiguration sagt, dass das Gerät das Aus nie sendet. JSON-Attribute landen an der Entität, bis zu 64 Schlüssel und 8 KiB. Die eigenen Attribute von HotLoop (`friendly_name`, `source`, `armed` und der Rest) gewinnen immer.

Eine Komponente ohne Zustands-Topic liest für immer schlecht. HotLoop nimmt nie einen Zustand aus einem Befehl an.

## Einen Befehl scharfschalten, Punkt für Punkt

Nichts wird befohlen, bis drei Dinge zutreffen, in dieser Reihenfolge:

1. **Ein Mensch hat das Gerät akzeptiert.** Vorher schaltet der Tag-Editor keinen Punkt daran scharf und sagt "accept the device first". Safe writes lehnt seine Befehle ebenfalls ab, sodass eine von Hand bearbeitete Zeile oder ein altes Backup mit scharfen Punkten nichts erreicht.
2. **Eine Person hat den Punkt scharf geschaltet**, im Tag-Editor, einzeln. Vor dem Kontrollkästchen sagt der Editor, wohin die Befehle gehen und was sie senden: „Commands go to `plug/relay/set`, sending ON or OFF.“
3. **Safe writes lässt den Befehl durch**, wie jeden anderen Schreibzugriff. Dazu müssen Schreibzugriffe eingeschaltet sein, und für einen Agenten der MCP-Schalter. Dazu gehören außerdem der Bereich des Tags, die eigenen Prüfungen der Entität und eine aktive Sitzung. Der Aufruf wird mit seiner Call-ID auditiert, ob abgelehnt oder nicht, und der Probelauf stellt genau dieselben Fragen.

Gesendet wird, was die Konfiguration sagt. Ein Schalter sendet `payload_on` und `payload_off`, eine Taste sendet `payload_press`, und ein Select sendet die Option. Eine Zahl oder ein Text sendet den Wert. Eine ganze Zahl geht als ganze Zahl raus (`5`, nicht `5.0`), und das Befehls-Template der Konfiguration gilt, wenn sie eines hat. Eine Taste drückt einmal. Ihr "Loslassen" wäre ein zweiter Befehl, den das Gerät nie verlangt hat, daher ist eine entdeckte Taste ein Einzelschuss.

Ein Licht bekommt `payload_on`/`payload_off`, und ein Licht mit JSON-Schema bekommt `{"state":"ON"}`. Die Helligkeit geht auf ihr Helligkeits-Befehls-Topic, in Prozent, auf die eigene `brightness_scale` des Lichts skaliert und gerundet. Ein Licht mit JSON-Schema bekommt `{"state":"ON", "brightness":128}`. Eine Abdeckung bekommt `payload_open`, `payload_close` oder `payload_stop`. Sie bekommt auch eine Position, aus Prozent in ihr eigenes `position_closed`..`position_open` skaliert über `set_position_template`. Ein Ventil bekommt seine Öffnen- und Schließen-Nutzlasten. Eines, das eine Position meldet, bekommt außerdem `position_open` und `position_closed`, eine Position auf seinem Befehls-Topic und einmal `payload_stop`. Das Stop eines entdeckten Ventils ist ein Einzelschuss, wie bei einer Taste. Eine Nutzlast, die die Konfiguration mit `null` abschaltet, ist ein Befehl, den das Gate mit Begründung ablehnt. Eine Abdeckung ohne Stop ist so eine.

Das Gate lehnt einen Befehl mit Begründung ab, wenn:

- niemand das Gerät angenommen hat;
- der Broker, an dem es hängt, nur mithört;
- der Publisher die Komponente zurückgezogen hat;
- sein Befehls-Template außerhalb der Teilmenge liegt („command template not supported: filter `regex_replace` is not supported at column 12“). Es heißt nie „stattdessen den Rohwert senden“;
- seine Konfiguration kein Befehls-Topic hat;
- seine Konfiguration hat keine Nutzlast für das, was verlangt wurde. Beispiele sind ein Stop an einer Abdeckung, deren Konfiguration `payload_stop: null` sagt. Andere sind eine Option, die ein Select nicht hat, und eine Helligkeit über 100 %. Die Nutzlast wird in der Prüfung gerendert, daher sagt auch der Probelauf nein.

**Retained Befehle folgen der Konfiguration.** Verlangt eine Konfiguration `retain: true`, veröffentlicht HotLoop die Befehle dieser Komponente retained. Es sagt das überall, wo ein Mensch darüber entscheidet. Der Discovered-Bildschirm markiert es, und der Tag-Editor sagt es in klaren Worten. Verstehen Sie, was das heißt, bevor Sie einen scharfschalten. Der Broker behält den letzten Befehl und gibt ihn dem Gerät bei jeder erneuten Verbindung. Das kann um drei Uhr nachts sein, ohne dass jemand irgendetwas anfasst. Der Befehl ist trotzdem durch das Gate gegangen und steht weiterhin mit einem Namen im Audit. Er geschieht nur noch einmal.

Nirgends gibt es ein "publish this to that topic": nicht in Automationen, nicht in Skripten, nicht in MCP. Das wäre eine Seitentür am Gate vorbei mit einem netteren Namen. Im Code veröffentlichen in Discovery nur zwei Dinge: der Schreibzugriff des Treibers, den nur das Gate erreicht, und die Geburtsnachricht. Ein Guard-Test prüft das Treiberpaket auf Typebene. Er lässt den Build scheitern, wenn etwas anderes eines von beiden aufruft, und ein eingeschleuster Bypass beweist, dass der Test greift.

## Templates

Kein Python, keine Jinja-Engine. Es deckt Nachschlagen, eine Bedingung, ein Dict als Nachschlagetabelle und ein paar Filter ab. Keine Schleifen, ein Template kostet also nur so viel, wie es lang ist.

`{% set name = value %}` ist dabei, und nur diese Form. Zigbee2MQTT schreibt den Modus jedes Thermostats als `{% set values = {'manual':'heat', ...} %}` und schlägt ihn dann nach. Einem Thermostat, dessen Modus sich nicht lesen lässt, kann man nicht trauen. Es gibt keinen Namespace, kein Entpacken und keine Blockform. `.keys()` ist dabei, aber nur als rechte Seite von `in`, weil diese Templates es dort nutzen.

| <span class="sr-only">Details</span> | <span class="sr-only">Details</span> |
|---|---|
| Struktur | Text, `{{ expr }}`, `{% if %}` / `{% elif %}` / `{% else %}`, `{% set name = value %}`, `{# comments #}`, Leerraumsteuerung mit `-` |
| Variablen | Wert-Templates: `value`, `value_json` (nur wenn die Nutzlast JSON ist), `entity_id`, `name`; Befehls-Templates: `value`, `entity_id`, `name` |
| Ausdrücke | Literale, `.attr`, `['key']`, `[0]`, Slices, `+ - * / // % **`, `~`, Vergleiche, `and or not`, `in`, `x if c else y`, `.get(key, default)` auf einer Map, `in mapping.keys()` |
| Tests | `defined`, `undefined`, `none`, `number`, `integer`, `float`, `boolean`, `string`, `mapping`, `sequence`, `true`, `false`, `eq`, `ne`, `lt`, `le`, `gt`, `ge`, `in`, `odd`, `even`, `divisibleby` |
| Filter | `float`, `int`, `round`, `bool`, `default`/`d`, `string`, `lower`, `upper`, `capitalize`, `title`, `trim`, `replace`, `truncate`, `abs`, `length`/`count`, `min`, `max`, `tojson`, `to_json`, `from_json`, `is_defined`, `iif` |
| Funktionen | `float()`, `int()`, `bool()`, `iif()`, `min()`, `max()` |

Wo das Format einen Filter anders dokumentiert als reines Jinja, folgt HotLoop dem Format. Der wichtige Fall: **`float` und `int` ohne Default scheitern** an etwas, das keine Zahl ist. Reines Jinja liefert stillschweigend `0` zurück. Das ist die Null, die sagt, der Tank sei leer, wenn der Sensor aufgehört hat zu antworten.

Werte werden so dargestellt, wie es Pythons `str()` tut, weil dagegen die Konfigurationen jedes Publishers geschrieben wurden: `True`, `None`, `21.0` bleibt `21.0`. Das ist nicht kosmetisch. Zigbee2MQTTs Kontaktsensor kündigt `payload_on: false` an und passt auf das dargestellte `False`.

**Ein fehlender Schlüssel ist ein Fehler, wenn Sie ihn nicht behandelt haben.** Fehlt `temperature` in der Nutzlast, ist `{{ value_json.temperature }}` eine schlechte Lesung, die das sagt. Es ist nie ein leerer String. Nutzen Sie `default`, `is defined` oder ein schlichtes `{% if value_json.x %}`, um es zu behandeln.

**Außerhalb der Teilmenge wird abgelehnt, sobald die Konfiguration eintrifft**, mit Fundstelle: "value template not supported: filter `regex_findall_index` is not supported at column 12". Die Komponente wird trotzdem angelegt, damit man sieht, dass es sie gibt, und sie liest schlecht mit dieser Begründung. Es gibt kein teilweises Rendern nach bestem Bemühen und kein "nimm stattdessen die rohe Nutzlast". Zwei echte Templates werden abgelehnt. Eines ist `now()`, weil sein Wert davon abhängt, wann HotLoop es ausgewertet hat, nicht vom Gerät. Dazu ein Zigbee2MQTT-Ereignis-Template, das Regex-Muster mit Namespaces und `regex_findall` baut.

Grenzen: 4 KiB Template, Verschachtelung 32 tief, 64 KiB Ausgabe und 64-Bit-Ganzzahlen. Ein Überlauf ist ein Fehler, nie ein Umbruch.

Die eigenen Filter des Formats, die kein Standard-Jinja sind, haben handgeschriebene Fälle, die das dokumentierte Verhalten zitieren, auf das uns jeder festlegt. Jedes Template in den Aufzeichnungen muss sich parsen lassen.

## Was HotLoop woraus baut

| Komponente | Tag | Entitäten |
|---|---|---|
| `sensor` | `float`, wenn er eine Einheit, eine Zustandsklasse oder eine numerische Geräteklasse hat, sonst `string` | sensor |
| `binary_sensor` | `bool` | binary_sensor |
| `switch` | `bool` | binary_sensor und eine switch-Steuer-Entität, nicht scharf |
| `number` | `float`, mit `min`/`max` der Konfiguration als Bereich des Tags | sensor und eine number-Steuer-Entität, nicht scharf, mit Minimum, Maximum und Schrittweite |
| `text` | `string` | sensor und eine text-Steuer-Entität, nicht scharf |
| `select` | `string`, das nur eine seiner Optionen liest | sensor und ein select mit den Optionen der Konfiguration, nicht scharf |
| `button` | `string`, das einen Druck annimmt und nichts liest | eine einmalige Taste, nicht scharf (die eigene Lese-Entität des Tags wird versteckt angelegt) |
| `light` | `bool` an/aus; `float` Helligkeit 0 bis 100 %, wenn es eine hat | ein Licht, nicht scharf |
| `cover` | `string`-Zustand, der auch `open`, `close` und `stop` annimmt; `float` Position 0 bis 100 %, wenn es eine hat | eine Abdeckung, nicht scharf |
| `valve` | `string`-Zustand; `float` Position 0 bis 100 %, wenn es eine meldet; `bool`-Befehl (öffnen oder schließen) und `bool`-Stopp, befohlen und nie gelesen | ein Ventil, nicht scharf, sein Stopp einmalig |
| `event` | `string`, der Ereignistyp | ein Ereignis |
| `device_automation` (ein Auslöser) | `string`, `<type>_<subtype>`, wenn seine Nutzlast eintrifft | ein Ereignis, eines je Auslöser |
| `lock` | `string`, in seinen eigenen Worten gelesen und `lock`, `unlock`, `open` annehmend | ein Schloss, nicht scharf |
| `fan` | `bool` an/aus; `float` Geschwindigkeit 0 bis 100 %; `string` Preset und Richtung; `bool` Oszillation, jeweils wenn vorhanden | ein Lüfter, nicht scharf |
| `siren` | `bool` | eine Sirene, nicht scharf |
| `scene` | `bool`, ein Druck | eine einmalige Taste, nicht scharf |
| `notify` | `string`, eine Nachricht, befohlen und nie gelesen | ein Benachrichtiger, nicht scharf |
| `update` | `string` der installierten und der neuesten Version | ein Update: an, wenn sie sich unterscheiden. Sein Installationsbefehl wird nie gesendet |
| `device_tracker` | `string`, `home`, `not_home` oder eine Zone | ein Tracker |
| `tag` | `string`, die ID des Tags, wenn eines gescannt wird | ein Ereignis |
| `climate` | `string` Modus; `float` Sollwert, unterer und oberer Sollwert und Feuchtesollwert, jeweils mit `min_temp`/`max_temp` der Konfiguration (oder `min_humidity`/`max_humidity`) als Bereich; `float` Raumtemperatur und -feuchte; `string` Lüfter-, Schwenk- und Preset-Modi und Aktion; `bool` Ein/Aus, befohlen und nie gelesen; jeweils wenn vorhanden | ein Thermostat, nicht scharf |
| `humidifier` | `bool` an/aus; `float` Feuchtesollwert in seinem Bereich; `string` Modus und Aktion; `float` Raumfeuchte | ein Luftbefeuchter, nicht scharf |
| `water_heater` | `string` Modus; `float` Sollwert in seinem Bereich und aktuelle Temperatur; `bool` Ein/Aus, befohlen und nie gelesen | ein Warmwasserbereiter, nicht scharf |
| `alarm_control_panel` | `string`-Zustand, in den Worten des Formats gelesen und die Aktionen annehmend, die sein `supported_features` aufführt, jede mit eigener Nutzlast | ein Alarmpanel, nicht scharf |
| `vacuum` | `string`-Zustand, die Aktionen annehmend, die sein `supported_features` aufführt; `float` Batterie; `string` Lüftergeschwindigkeit, jeweils aus seinem JSON-Zustand | ein Staubsauger, nicht scharf |
| `lawn_mower` | `string` Aktivität; `bool` Mähen starten, Pause und Andocken, jeweils ein Druck auf einem eigenen Topic, befohlen und nie gelesen | ein Mäher, nicht scharf |
| `camera` | `string`, ein kurzer Hash des neuesten Bildes; das Bild selbst wird im Speicher gehalten | eine Kamera |
| `image` | dasselbe, für ein Bild auf `image_topic`; oder `string`, die URL aus `url_topic` | ein Bild |

Ein Licht, eine Abdeckung, ein Ventil, ein Ereignis, ein Trigger und die Zeilen danach blenden die eigenen Entitäten der Tags aus. Das Ding ist auf den Bildschirmen eine Entität. Jedes Tag wird weiterhin einzeln scharfgeschaltet. So kann eine Abdeckung, deren Position Sie vertrauen und deren Öffnen und Schließen nicht, genau das sein. Ein Ding, das nach der Annahme einen Wert dazubekommt, ist eine Änderung zur Prüfung. Ein Beispiel ist eine Firmware, die anfängt, eine Helligkeit zu melden. Wendet ein Mensch die Änderung an, bekommt die Entität die Rolle zusammen mit dem Tag.

Die Zustandsnachrichten eines Lichts mit JSON-Schema werden zusammengeführt, weil das Schema sendet, was sich geändert hat. Eine Nachricht nur mit einer Helligkeit oder Zigbee2MQTTs `last_seen` allein lässt das Licht an. Farbe, Farbtemperatur und Effekt werden als Attribute gezeigt und nicht befohlen. An, Aus und Helligkeit werden befohlen. Der Discovered-Bildschirm sagt das bei einem Licht mit Farbe. Die Farb-Topics eines Lichts mit Standard-Schema verhalten sich gleich: nicht gelesen, nicht befohlen, aber gelistet. Das Template-Schema wird nicht unterstützt und sagt das. Das Kippen einer Abdeckung wird weder gelesen noch befohlen und sagt das.

Ein Geräte-Auslöser feuert nur auf seine eigene `payload`: Zigbee2MQTT legt jede Aktion einer Taste auf ein Topic, und jeder Auslöser ist eine davon. Ein Auslöser ohne `payload` feuert auf alles auf seinem Topic.

Die Drehzahl eines Lüfters wird im eigenen `speed_range_min`..`speed_range_max` der Konfiguration gelesen, wie es das Format tut. Die erste Stufe über Aus ist das erste Prozent. Eine Stufe, die laut Konfiguration nicht vorkommen kann, ist eine schlechte Lesung, die das sagt. Ein ESPHome-Lüfter, der vier Stufen ankündigt und 25 meldet, ist so ein Fall, und er liest sich nie als 625 Prozent.

Der Discovered-Bildschirm listet jedes Topic, an das die Befehle einer Komponente gehen können. Dazu gehören das Helligkeits-Topic eines Lichts und das Drehzahl-Topic eines Lüfters, neben dem Haupt-Topic. Er markiert jedes Topic, das außerhalb dessen liegt, was die Komponente liest, innerhalb des Präfixes oder von einem anderen Gerät beansprucht wird.

Der Sollwertbereich eines Thermostats oder Warmwasserbereiters ist der der Konfiguration. Gibt sie keinen an, gilt der Standard des Formats. Das sind 7 bis 35 °C für einen Thermostat und 43,3 bis 60 °C für einen Warmwasserbereiter. Er steht in °F, wenn die Konfiguration `temperature_unit: F` sagt. Er ist der Bereich des Tags. Das Gate lehnt also 31 °C für ein Heizkörperventil, das bei 30 endet, ab, bevor etwas gesendet wird. Seine Modi sind die Liste der Konfiguration, und ein Modus, den sie nicht nennt, wird genauso abgelehnt. Die Bildschirme bieten genau diese an, und bringt eine angewendete Änderung einen neuen Modus, bekommen ihn die Bildschirme auch.

Der `code` eines Alarmpanels ist das, was der Bildschirm eines Verbrauchers abfragt, bevor er etwas sendet. In HotLoop entscheidet das Gate, wer scharf- oder unscharfschalten darf. Ein Mensch schaltet das Tag scharf, und jeder Befehl wird auditiert, die Aktion geht also so raus, wie die Konfiguration sagt. Ein Panel, dessen Befehls-Template den Code selbst will (`{{ code }}`), lässt sich nicht befehlen: HotLoop hat keinen Code, den es dort einsetzen könnte, und der Discovered-Bildschirm sagt das. Das `send_command_topic` eines Staubsaugers wird nicht benutzt: Ein beliebiger Befehl ist genau das, was HotLoop nicht gegen die Konfiguration prüfen kann.

Das Bild einer Kamera oder eines Image wird im Speicher gehalten, das neueste pro Komponente, bis zu 4 MiB. Es wird über `GET /api/entities/{entity_id}/image` ausgeliefert. HotLoop behält es nur, wenn die Bytes ein JPEG, PNG, GIF oder WebP sind, was auch immer der `content_type` der Konfiguration behauptet. Ein SVG führt Skript aus, und ein "Bild", das bei jedem, der den Glass-Bildschirm öffnet, Skript ausführt, ist eine Lücke. Sein Tag hält einen kurzen Hash, sodass die Historie sagt, wann sich das Bild geändert hat, ohne eine Datenbank voller JPEGs. Ein per URL angekündigtes Image ist ein Link, den HotLoop nur zeigt, wenn er http oder https ist, und den es nie abruft. Ein Server, der jede Adresse abruft, die ein Gerät nennt, lässt sich auf alles im Netzwerk richten. Keines von beiden wird im Logbuch protokolliert; eine Kamera ändert sich jede Sekunde, und tag_history hat jede Änderung schon.

Jede Komponente, die das Format definiert, wird zu etwas. Eine Komponente, die es nicht definiert (ein `kettle`), wird mit dem gespeichert, was sie angekündigt hat, und als nichts erzeugend aufgelistet. Das Format hat keine Datums-, Zeit- oder Datetime-Komponente, diese Liste also auch nicht.

Entitäts-IDs gehören HotLoop und entstehen aus Gerät und Tag. HotLoop ignoriert `object_id` und `default_entity_id` einer Konfiguration, weil eine Konfiguration sich ihren Namen nicht selbst aussucht. Eine feindliche würde `switch.boiler_main` im Namensraum von HotLoop wählen.

## Jede Ankündigung ist nicht vertrauenswürdig, bis ein Mensch sie akzeptiert

Alles, was eine Konfiguration sagt, stammt von dem, der auf dem Präfix veröffentlichen kann. Deshalb:

- Namen und Texte sind in der Länge begrenzt und von Steuerzeichen befreit, und der Bildschirm zeigt sie als Text, nie als HTML;
- HotLoop lehnt ein Topic mit Platzhalter, ein `$`-Topic und ein `~` ohne Basis ab, in die es eingesetzt werden könnte. Es nennt den Grund;
- HotLoop lehnt eine Konfiguration über 64 KiB ab. Ein Gerät hat höchstens 512 Komponenten, und höchstens 256 Geräte warten an einem Broker auf eine Entscheidung. Konfigurationsnachrichten über 200 pro Sekunde werden verworfen und gezählt. Jede Ablehnung wird gezählt und auf dem Discovered-Bildschirm gezeigt, nie wortlos verworfen;
- HotLoop abonniert `<prefix>/+/+/config` und `<prefix>/+/+/+/config`, nie `#` unter dem Präfix. Ein verirrtes tiefes Topic kann es nichts parsen lassen;
- eine Zustandsnutzlast über 256 KiB oder eine, die kein UTF-8 ist, ist ein schlechter Messwert.

Bei anonymen Verbindungen am eingebetteten Broker kann jeder im Netzwerk Geräte ankündigen und auf jedes Befehls-Topic veröffentlichen. Der Discovered-Bildschirm sagt das in Rot. Geben Sie jedem Gerät sein eigenes Login, das in HotLoop aus seinem Profil erzeugt wird und nach seinem Topic benannt ist ([Der eingebettete MQTT-Broker](/de/iot/broker/)). Dann kann es sich selbst ankündigen und sonst nichts, und es kann das Befehls-Topic eines anderen Geräts nicht berühren.

## Die Broker-Seite einrichten

Discovery läuft am eingebetteten Broker (siehe [den eingebetteten MQTT-Broker](/de/iot/broker/)), standardmäßig an, sobald der Broker an ist. Der eigene Client von HotLoop meldet sich mit einem Login an, das bei jedem Start neu erzeugt und nur im Speicher gehalten wird. Es gibt nichts zu konfigurieren und nichts in einem Backup, das auslaufen könnte. Er veröffentlicht nur eine eigene Sache, die Geburtsnachricht (`<prefix>/status` = `online`). Publisher, die darauf hören, kündigen sich erneut an.

| Variable | Standard | <span class="sr-only">Details</span> |
|---|---|---|
| `HOTLOOP_BROKER_DISCOVERY` | `true` | Auf Ankündigungen am eingebetteten Broker hören |
| `HOTLOOP_BROKER_DISCOVERY_PREFIX` | `homeassistant` | Das Topic-Präfix, unter dem sie eintreffen |

Ein Client pro Broker, `hotloop-disc-embedded`, geteilt vom Listener und vom Treiber jedes entdeckten Geräts. Ein `--mcp-stdio`-Helfer öffnet keinen. Ein zweiter Client mit derselben ID würde den des Gateways alle paar Sekunden vom Broker werfen. Bei mehreren Replikaten an einer Datenbank hört nur das zu, das die Discovery-Sperre hält.

## Einen anderen Broker als den von HotLoop nutzen

Viele Anlagen betreiben schon einen Broker: einen Mosquitto, der das UNS ist, oder den, den eine Zigbee2MQTT-Box mitgebracht hat, und HotLoop hört an diesen auch zu. Gehen Sie zu Settings, MQTT, und fügen Sie einen Broker hinzu. Er nimmt eine ID, die den Broker in jedem Gerät benennt, das von ihm kam. Er nimmt außerdem die Adresse des Brokers, ein Login und das Präfix, unter dem seine Publisher ankündigen. Der Broker muss nicht an sein, und HotLoop braucht dafür den eingebetteten nicht.

Drei Dinge sind anders als bei HotLoops eigenem Broker:

- **Geräte warten im Posteingang.** Ein ausgelasteter Anlagen-Broker kann vor dem Mittagessen dreihundert neue Geräte zeigen. Deshalb wird ein angekündigtes Gerät auf dem Discovered-Bildschirm gelistet, ohne dass etwas angelegt wäre und ohne dass etwas liest, bis jemand es akzeptiert. Dann wird es angelegt, es liest, und seine Punkte lassen sich wie alle anderen scharfschalten. Einen Broker, dem Sie zutrauen, Ihnen alles vor die Füße zu kippen, können Sie auf "devices appear on their own" umstellen.
- **Kein Last Will.** HotLoop verbindet sich ohne. Ein `offline`-Will an einem geteilten Broker würde jedem anderen Publisher dort sagen, dass etwas weggegangen ist. Es wäre nur HotLoop. Die Tests prüfen das CONNECT-Paket selbst und ziehen der Verbindung den Stecker, um zu beweisen, dass nichts gesagt wird.
- **Seine ACLs sind seine eigenen.** HotLoop kann an einem fremden Broker nicht sehen, wer was veröffentlicht hat. Dort gibt es also kein "announced by login". Was jedes Login anfassen darf, ist Sache dieses Brokers. Geben Sie HotLoop ein Login, das das Präfix und die Topics der Geräte liest, die Sie akzeptieren. Es schreibt die Geburtsnachricht und die Befehls-Topics und sonst nichts. Für Mosquitto:

  ```
  user hotloop
  topic read homeassistant/+/+/config
  topic read homeassistant/+/+/+/config
  topic write homeassistant/status
  # the devices you accept, for example a Zigbee2MQTT bridge:
  topic read zigbee2mqtt/#
  topic write zigbee2mqtt/+/set
  ```

**Listen-only** ist für einen Broker, auf dem HotLoop nicht sprechen darf: das produktive UNS, die Anlage eines anderen. HotLoop veröffentlicht dort nie etwas, weder eine Geburtsnachricht noch einen Befehl. Das ist die Regel der Sitzung, nicht des Bildschirms, denn ihr Publish lehnt ab. Safe writes lehnt jeden Befehl an seine Geräte mit "the broker plant-uns is listen-only" ab. Das gilt auch für einen Probelauf, und es gilt selbst für ein Gerät, das jemand akzeptiert hat, und einen Punkt, den jemand scharfgeschaltet hat. Sein Login braucht nur `topic read`-Zeilen.

Das Passwort wird mit dem Gerätezugangsschlüssel (`HOTLOOP_SECRET_KEY_FILE`) versiegelt, wie bei einer UniFi-Konsole. Es kommt nie wieder aus der API heraus. Ohne Schlüssel wird ein Broker mit Passwort abgelehnt und nicht im Klartext gespeichert. Ein Backup trägt es versiegelt und wird unter derselben Regel wie die Zugangsdaten eines Geräts wiederhergestellt ([Backups und Wiederherstellung](/de/iot/backup/)). Ein Broker, dessen Passwort sich nicht öffnen lässt, wird gelistet, nicht verbunden, und sagt warum.

Ändern Sie einen Broker, und der Listener und jedes Gerät von ihm verbinden sich mit den neuen Einstellungen neu. Schalten Sie einen aus, und seine Geräte bleiben, lesen schlecht und sagen, dass ihr Broker hier nicht läuft. Einen zu entfernen nimmt den Posteingang mit und wird abgelehnt, mit Nennung der Geräte, solange von ihm angenommene Geräte noch existieren.

## Discovery auf einem Relay betreiben

Ein Relay entdeckt auch, mit demselben Code. Es hat keine Datenbank, in der eine Entscheidung stehen könnte, und keinen Bildschirm, auf dem man sie trifft. Also nimmt es, was es hört, liest es und leitet es über Sparkplug weiter. Nichts, was es findet, lässt sich scharfschalten, denn seine Tags sind schreibgeschützt und seine Geräte werden nie akzeptiert. Das Relay hat gar keinen Schreibpfad. Nennen Sie die Broker in seiner Gerätedatei, siehe [Relay-Referenz](/de/relay/reference/#discovery-41810). Ein Gerät, das Sie befehlen wollen, nimmt den anderen Weg. Sie akzeptieren und schalten es auf einem Gateway scharf, in einer Datei, die das Gateway verteilt. Das Relay vergisst, was es gehört hat, wenn es stoppt, und hört es vom Broker erneut.

## Neustarts und Wiederholungen

Angenommene Geräte laufen aus ihren Gerätezeilen. HotLoop braucht keine einzige retained Nachricht, um mit seiner Anlage wieder hochzukommen.

Der eingebettete Broker behält über einen Neustart nichts, daher fehlt danach jede Konfiguration. **Eine fehlende Konfiguration ist kein Zurückziehen**: Nur eine ausdrücklich leere ist eines. Alles andere würde die ganze Anlage bei jedem Neustart der Box zurückziehen. Bis ein Gerät seinen nächsten Zustand sendet, lesen seine Entitäten unbekannt. Sie zeigen nie den Wert von vor dem Neustart als aktuell.

Ein Broker, der Hunderte retained Konfigurationen auf einmal wiederholt, ist ein einziger Stapel. HotLoop wartet zwei Sekunden Ruhe und macht dann einen Durchlauf und ein Neuladen. Eine Wiederholung dessen, was schon vorliegt, ändert nichts und lädt nichts neu.

## Backups

Jedes Backup enthält drei Tabellen:

- `mqtt_devices` hält fest, wer was akzeptiert und ignoriert hat.
- `mqtt_configs` hält jede Konfiguration so, wie sie eintraf, Byte für Byte.
- `mqtt_discovered` hält jede Komponente, normalisiert.

Die Entscheidungen sind der Teil, den kein Gerät zurückmelden kann.

## Die API

Unter `/api/discovery`. Siehe [die HTTP-API](/de/iot/api/#mqtt-erkennung).

## Im Netzwerk gefunden

Derselbe Bildschirm listet Geräte, die HotLoop im Anlagennetz über mDNS, SSDP und DHCP gehört hat. Sie entscheiden über sie auf dieselbe Weise. Siehe [Netzwerkerkennung](/de/iot/network-discovery/).

---
title: "Alarmbenachrichtigungen"
description: "Senden Sie Alarme an ntfy, Gotify, Discord, Webhooks und E-Mail und quittieren Sie sie per signiertem Einmal-Link direkt vom Handy."
---

Um drei Uhr nachts sieht niemand auf einen Bildschirm, also ruft HotLoop die Person an, die handeln kann. Wird ein Alarm **ausgelöst**, sendet es eine Benachrichtigung über jeden aktivierten Kanal, dessen Prioritätsuntergrenze der Alarm erreicht. Alarm-Paging wird seit 4.10.0 ausgeliefert und ist seit 4.23.6 im Helm-Chart an (`HOTLOOP_NOTIFY_ENABLED`). Es sendet nichts, bis Sie einem Kanal sein Ziel geben. Eine Bereitstellung, in der niemand zu rufen ist, hat nichts zu konfigurieren.

## Warum nur „ausgelöst“ ein Telefon ruft

Die Alarm-Engine feuert bei jedem ISA-18.2-Übergang: ausgelöst, zurückgesetzt, quittiert, zurückgestellt und wieder eingeblendet. Dieses Paket hört auf alle und handelt bei genau einem. Eine Meldung bei jedem Übergang würde das Telefon eines Bedieners summen lassen, wenn er seinen eigenen Alarm quittiert. Es würde wieder summen, wenn der Alarm zurückgesetzt wird und wenn ihn jemand zurückstellt. Das bringt Menschen dazu, Meldungen ungelesen wegzuwischen, so wie ein flatternder Alarm sie dazu bringt, Alarme zu ignorieren. Ausgelöst ist das eine Ereignis, das einen Menschen braucht, der nicht an einem Bildschirm ist. Also ist es das einzige, das eine Meldung sendet.

Die einzige andere Meldung ist eine Eskalation. Niemand hat den Alarm quittiert, und die Richtlinie sagt, die nächste Person zu benachrichtigen, also erreicht derselbe Alarm jemand anderen. Siehe „Eskalation“.

Ein Fall, der wie ein Wiedereinblenden aussieht, ist in Wahrheit ein Auslösen. Kommt die Bedingung, während ein Alarm zurückgestellt ist, hat niemand Bescheid bekommen. Endet die Rückstellung, durch Zeitablauf oder von Hand, zeichnet die Engine das Wiedereinblenden und dann ein Auslösen auf. Das Auslösen sendet eine Meldung. Ein Alarm, der im Alarm war, als er zurückgestellt wurde, und es noch ist, kommt unquittiert ohne eine zweite Meldung zurück. Er hat beim ersten Mal gemeldet.

## Sechs Kanäle, die ein Telefon rufen, ohne Hersteller-SDK und ohne Bezahlkonto

Sechs Kanäle werden ausgeliefert, und das ist die ganze Liste. Siehe „Benachrichtigungen“ in der [HotLoop-Roadmap](/de/roadmap/), was wir nicht tun und warum. Keiner braucht ein Hersteller-SDK oder ein Bezahlkonto. Cloud-Integrationen sind ausgehende Verbindungen, die ein Bediener von sich aus einrichtet, und die App braucht nie eine, um zu laufen.

- **ntfy**: ein Push an ein Telefon mit einem Button **Quittieren**, der den Alarm direkt zurück in HotLoop quittiert. Es ist kostenlos, und der Server kann im Werksnetz ganz ohne Internet laufen. Siehe „ntfy-Pushes mit einem Quittieren-Button einrichten“.
- **Gotify**: ein kostenloser, selbst gehosteter Push, der ohne Internet funktioniert. Er hat keine Buttons und keine iPhone-App, also ruft er nur und nimmt keine Antwort entgegen. Siehe „Gotify-Pushes in einem Werk ohne Internet einrichten“.
- **Textnachricht**: eine SMS über Ihre EmberNET-Telefonanlage (Rung). Jede Nummer, die Sie auflisten, bekommt einen kurzen Text mit Priorität, Name, Meldung und Quelle des Alarms. Sie hat keine Buttons, also ruft sie nur. Siehe „Alarm-Textnachrichten über die Telefonanlage senden, die Sie schon betreiben“.
- **Discord-Webhook**: eine Einbettung in einem Discord-Kanal, nach Priorität eingefärbt, mit Tag, Wert, Grenzwert, Bereich und Linie. Fügen Sie eine URL ein, und es funktioniert, und kritische Alarme können eine Rolle erwähnen. Er hat keine Buttons. Siehe „Discord benachrichtigt einen Kanal und nimmt Quittieren und Ausblenden entgegen“.
- **Discord-Bot**: dieselbe Nachricht mit den Buttons **Quittieren** und **Ausblenden**, die auf den Alarm wirken und festhalten, wer sie gedrückt hat. Die Klicks kommen über eine Verbindung zurück, die HotLoop zu Discord öffnet, das Werk braucht also keine öffentliche Adresse. Siehe „Discord benachrichtigt einen Kanal und nimmt Quittieren und Ausblenden entgegen“.
- **Webhook**: ein POST des eigenen JSON-Bodys von HotLoop an eine konfigurierte URL. Die Felder sind `alarmId`, `name`, `priority`, `priorityLabel`, `message`, `deviceId`, `tagName`, `raisedAt` und `event`. Das `event` ist `raised` oder `escalated` bei einer Eskalation. Er funktioniert mit allem, was das JSON nimmt, das Sie ihm senden, etwa Ihrem eigenen Skript hinter einem kleinen HTTP-Listener, Node-RED oder einem „catch any webhook“-Auslöser in einem Workflow-Werkzeug. Auf ein ntfy-Topic gerichtet ruft er mit dem rohen JSON als Text, nutzen Sie stattdessen den ntfy-Kanal. Eine Zusammenfassung (siehe „Ratenbegrenzung und Zusammenfassungen“) hat `event` `summary` und eine Liste `alarms`, die jeden darin enthaltenen Alarm nennt.

Der Webhook passt nicht zu Diensten, die den Body in ihrer eigenen Form wollen. Discord antwortet mit 400, weil es kein `content` oder `embeds` gibt. Slack, Teams und Google Chat wollen ihr eigenes Textfeld. Pushover will seine Felder `token`, `user` und `message`, und die Events-API von PagerDuty will einen `routing_key`, eine `event_action` und ein `payload`. Nutzen Sie für Discord die Discord-Kanäle, die den Body bauen, den Discord erwartet.

- **E-Mail über SMTP**: gesendet über das Relay, das Sie schon betreiben, ob ein Firmen-Mailserver, der SMTP-Endpunkt eines Anbieters oder ein selbst gehostetes Relay. Es braucht keinen API-Schlüssel und keine Hersteller-Bibliothek, nur eine einfache Textnachricht, die HotLoop selbst baut. Viele Telefone zeigen E-Mail von sich aus als Push. Viele Paging-Werkzeuge nehmen auch eine E-Mail-zu-SMS-Brücke als Kontaktart an, dieser eine Kanal deckt also das meiste von „ein Telefon rufen“ ab, ohne etwas zu kaufen.

## Wohin Alarme gehen: Einstellungen

Jeder Kanal ist standardmäßig an und ruht, bis er ein Ziel hat. Ein aktivierter Kanal ohne Ziel hält HotLoop nie vom Start ab, er wartet also und sagt das. Ein Administrator gibt jedem Kanal sein Ziel unter Einstellungen, „Wohin Alarme und Messwerte gehen“:

- die Webhook-URL - das E-Mail-Relay und die Empfänger - der ntfy-Server und das Topic - der Gotify-Server und das Token - die Discord-Webhook-URL - das Token und der Kanal des Discord-Bots - der Broker und die Sparkplug-Gruppe des Edge-Publishers

Jeder Kanal zeigt, was er tut (sendet, wartet auf ein Ziel, aus) und was ihm fehlt.

- Die Alarmkanäle gelten in dem Moment, in dem die Einstellung gespeichert wird: Der Dispatcher wird an Ort und Stelle neu aufgebaut, was die alten Kanäle zurückhielten, geht zuerst hinaus, und die Verbindung des Discord-Bots wird geschlossen, bevor eine neue geöffnet wird. **Test senden** (`POST /api/notify/test`) erreicht dann den eben gespeicherten Kanal.
- Der Edge-Publisher besitzt eine Warteschlangendatei und einen Sparkplug-Knoten, also wird sein Ziel beim Start von HotLoop gelesen. Der Bildschirm sagt "Saved, applies when HotLoop restarts".
- Was dort gespeichert ist, gilt vor dem Chart oder der Umgebung, die es nur vorbelegen. Ein leer gelassener Wert behält das Gespeicherte; Löschen entfernt es. Ein Geheimnis (eine Webhook-URL, ein ntfy-Topic, ein Token, ein Passwort) wird nie wieder angezeigt, nur ob es gesetzt ist, und wird in der Datenbank versiegelt, wenn HotLoop einen geheimen Schlüssel hat.
- Ein Ziel wird so geprüft wie die Umgebung beim Start, bevor etwas gespeichert wird, und ein falsches wird abgelehnt mit der Angabe, was falsch ist (nie der Wert).
- Ein Schalter pro Kanal schaltet ihn endgültig ab: aus heißt kein Kanal, kein Senden.
- `GET /api/destinations` und `PUT /api/destinations/{kind}` sind die Routen; das PUT braucht `settings.write`. Siehe [die HTTP-API](/de/iot/api/).

## Die Webhook-URL aus jedem Protokoll heraushalten

Bei vielen Empfängern ist die URL das Passwort. Discord legt das Token in den Pfad (`/api/webhooks/{id}/{token}`), ntfy nimmt es als `?auth=` und Google Chat als `?key=` und `?token=`. Jeder, der die URL hat, kann in Ihren Kanal posten. Schlägt ein Senden fehl, nennt der Fehler also das Schema und den Host und sonst nichts:

```
webhook request to https://discord.com failed: context deadline exceeded
webhook https://ntfy.example.com returned 401 Unauthorized
```

Derselbe Text erscheint im Protokoll, im Audit-Ereignis und in der Antwort von `POST /api/notify/test`. Der Host genügt, um zu sagen, welcher Empfänger ausgefallen ist, und der Pfad und die Abfrage verlassen den Prozess nie. Eine URL, die beim Start die Prüfung nicht besteht, wird in diesem Fehler ebenfalls nicht wiederholt. Um die URL zu sehen, lesen Sie `HOTLOOP_NOTIFY_WEBHOOK_URL` dort, wo Sie es gesetzt haben.

## ntfy-Pushes mit einem Quittieren-Button einrichten

[ntfy](https://ntfy.sh) ist ein Publish/Subscribe-Push-Server. HotLoop veröffentlicht jeden Alarm in einem Topic, und die ntfy-App auf dem Telefon abonniert es.

1. Betreiben Sie einen Server oder nutzen Sie ntfy.sh. Betreiben Sie in einem Werksnetz Ihren eigenen (`binwiederhier/ntfy`, ein Container) und sperren Sie ihn ab. Setzen Sie `auth-default-access: deny-all`, legen Sie einen Benutzer für HotLoop an, der das Topic schreiben kann, und einen pro Person, der es lesen kann. Auf ntfy.sh oder jedem Server, den jeder erreichen kann, ist **der Topic-Name das Passwort**, denn jeder, der ihn errät, liest Ihre Alarme. Machen Sie ihn lang und zufällig. 2. Geben Sie HotLoop ein Zugriffstoken (`ntfy token add hotloop`) oder einen Benutzernamen und ein Passwort für diesen Benutzer. 3. Setzen Sie `HOTLOOP_PUBLIC_URL` auf die Adresse, unter der ein Telefon HotLoop erreicht, zum Beispiel `https://hotloop.plant.example`. Ohne sie kommt die Benachrichtigung trotzdem an, aber ohne Quittieren-Button und ohne Tippen zum Öffnen, weil das Telefon für beides keinen Ort zum Senden hat. 4. Konfigurieren Sie es und starten Sie neu:

```
HOTLOOP_NOTIFY_ENABLED=true
HOTLOOP_NOTIFY_NTFY_ENABLED=true
HOTLOOP_NOTIFY_NTFY_URL=https://ntfy.plant.example
HOTLOOP_NOTIFY_NTFY_TOPIC=boiler-house-alarms
HOTLOOP_NOTIFY_NTFY_TOKEN=tk_...
HOTLOOP_PUBLIC_URL=https://hotloop.plant.example
```

5. `POST /api/notify/test` sendet eine Testbenachrichtigung. Sie hat keinen Quittieren-Button, denn kein Alarm steht dahinter, den man quittieren könnte.

Die URL ist allein der Server. Das Topic steht in seiner eigenen Einstellung und nie in der URL. Das sagt HotLoop, welcher Teil das Geheimnis ist, sodass er aus jedem Fehler, jeder Protokollzeile und jedem Audit-Ereignis herausbleibt.

Was ankommt:

| <span class="sr-only">Details</span> | <span class="sr-only">Details</span> |
|---|---|
| Titel | Der Name des Alarms |
| Text | Die Meldung des Alarms, seine Priorität, woher er kam (`device/tag`) und wann er kam |
| Priorität | Kritisch 5 (max: Auf Android kann sie Nicht stören durchbrechen, wenn Sie es erlauben), Hoch 4, Mittel 3, Niedrig 2 |
| Tags | Ein Emoji nach Schweregrad und die Priorität als Wort, damit sich die Liste auf dem Handy überfliegen lässt |
| Tippen | Öffnet HotLoops Alarmliste, wenn `HOTLOOP_PUBLIC_URL` gesetzt ist |
| Schaltfläche | **Quittieren**, wenn `HOTLOOP_PUBLIC_URL` gesetzt ist. Siehe "Quittierlinks" |

### iPhone und ntfy in einem Werk ohne Internet

Android funktioniert ganz ohne Internet. Die ntfy-App hält ihre eigene Verbindung zu Ihrem Server und bekommt jede Nachricht sofort über das WLAN des Werks.

iPhones brauchen einen zusätzlichen Schritt. Apple lässt einen Push nur über seine eigenen Server (APNs) durch, und nur ntfy.sh kann mit APNs sprechen. Konfigurieren Sie einen selbst gehosteten Server mit `upstream-base-url: https://ntfy.sh`. Er leitet dann eine Poll-Anfrage ohne Nachrichteninhalt an ntfy.sh weiter, nur „auf diesem Topic ist etwas angekommen“. ntfy.sh weckt das Telefon. Das Telefon holt die Nachricht von Ihrem Server. In einem Werk ohne Internet sehen iPhones selbst gehostete ntfy-Nachrichten, wenn die App geöffnet wird. Tragen Ihre Leute in einem vom Netz getrennten Werk iPhones? Melden Sie dann per E-Mail über ein Relay oder über Discord, wenn das Werk es erreicht. Gotify hat überhaupt keine iPhone-App.

Der Button Quittieren ist eine Anfrage des Telefons an `HOTLOOP_PUBLIC_URL`. Das Telefon braucht eine Route zu dieser Adresse, im WLAN des Werks oder über Ihr VPN. Es funktioniert auf beiden Plattformen gleich.

## Gotify-Pushes in einem Werk ohne Internet einrichten

[Gotify](https://gotify.net) ist ein kleiner selbst gehosteter Push-Server mit einer Android-App. Er braucht kein Internet und nirgends ein Konto.

1. Starten Sie `gotify/server` und melden Sie sich in der Weboberfläche an.
2. Legen Sie unter **Apps** eine Anwendung namens HotLoop an. Kopieren Sie ihr Token.
3. Konfigurieren Sie es und starten Sie neu:

```
HOTLOOP_NOTIFY_ENABLED=true
HOTLOOP_NOTIFY_GOTIFY_ENABLED=true
HOTLOOP_NOTIFY_GOTIFY_URL=https://gotify.plant.example
HOTLOOP_NOTIFY_GOTIFY_TOKEN=A...
HOTLOOP_PUBLIC_URL=https://hotloop.plant.example
```

Das Token geht in den Header `X-Gotify-Key`. Es geht nie als `?token=` in die URL, wo es im Zugriffsprotokoll jedes Proxys landen würde.

Die Prioritäten werden auf das abgebildet, was die Android-App damit tut. Kritisch 10 und Hoch 8 sind hohe Wichtigkeit, mit Ton und einem Heads-up-Pop-up. Mittel 5 ist eine normale Benachrichtigung mit Ton, und Niedrig 2 ist stumm. Die Nachricht ist Markdown, mit dem Namen des Alarms in Fett und den Einzelheiten als Liste. Der eigene Text des Alarms wird maskiert, ein Name mit einem Sternchen darin liest sich also als dieser Name. Tippen darauf öffnet die Alarmliste von HotLoop, wenn `HOTLOOP_PUBLIC_URL` gesetzt ist.

**In HotLoop quittieren.** Gotify-Benachrichtigungen haben keine Aktions-Buttons, und wir täuschen keinen mit einem Link vor, der bei einem einfachen GET quittiert. Link-Vorschauen und Sicherheitsscanner öffnen Links von selbst. Ein Roboter darf nie einen Alarm quittieren. Gotify hat außerdem **keine iPhone-App**.

## Alarm-Textnachrichten über die Telefonanlage senden, die Sie schon betreiben

HotLoop sendet einen Text über Rung, die Telefonanlage, die Sie schon betreiben, und spricht nie selbst mit einem Netzbetreiber. Öffnen Sie unter **Settings > Where alarms and readings go** **Text message** und tragen Sie drei Dinge ein:

- **Phone system endpoint**: der Text-Endpunkt Ihres Rung. In EmberNET hat ein Pod kein DNS für Flux-Namen, also lässt HotLoop den Flux-Tunnel von EmberNET neben der App laufen (der Flux-Sidecar des Charts, standardmäßig an, gestartet, sobald der Store die Flux-Identität der Version angelegt hat). Eine Installation ohne die Identität startet und läuft wie immer, ohne Tunnel und ohne Texte.
- **Token**: das Token, das Rung für diese Bereitstellung ausgestellt hat. Es ist ein Geheimnis und wird nie wieder angezeigt.
- **Phone numbers**: durch Kommas getrennt, USA oder Kanada, in beliebiger Schreibweise (`216-555-0100`, `+1 216 555 0100`).

Jeder Alarm auf oder über der Priorität des Kanals (standardmäßig Hoch) wird zu einem Text an jede Nummer. Ein Beispiel ist `Critical: Battery voltage very low, Battery at 41.20 V, below 42 V (shunt/battery_voltage)`. Ein Text wird bei 450 Zeichen abgeschnitten, und eine Zusammenfassung nennt die ersten drei Alarme und zählt den Rest. Eine Nummer, die Rung ablehnt, hält die anderen nicht auf. Der Fehler sagt, wie viele fehlschlugen, und nie, welche Nummer. Das Chart nimmt dieselben Einstellungen unter `notify.sms` (`url`, `token` oder `existingSecret`, `to`, `minPriority`). Die Umgebung nimmt sie als `HOTLOOP_NOTIFY_SMS_URL`, `_TOKEN`, `_TO`, `_MIN_PRIORITY` und `_ENABLED`.

## Discord benachrichtigt einen Kanal und nimmt Quittieren und Ausblenden entgegen

Discord gibt es in zwei Arten. Der Webhook ist ein Pager, Sie fügen also eine URL ein, und Alarme landen in einem Kanal. Der Bot ist eine Zweiwegeverbindung, die dieselben Nachrichten plus die Buttons **Quittieren** und **Ausblenden** sendet, und das Audit-Protokoll sagt, welche Person sie gedrückt hat. Beide brauchen, dass das Werk Discord über das Internet erreicht. Das heißt ausgehendes HTTPS zu `discord.com` und für den Bot ein WebSocket zu `*.discord.gg`. Keiner braucht, dass Discord das Werk erreicht.

### Was im Discord-Kanal ankommt

| <span class="sr-only">Details</span> | <span class="sr-only">Details</span> |
|---|---|
| Text | `[Critical] Boiler Trip`, das zeigt die Push-Benachrichtigung eines Handys. Bei einem kritischen Alarm davor eine Erwähnung der konfigurierten Rolle |
| Titel der Einbettung | Derselbe, mit einem Link auf HotLoops Alarmliste, wenn `HOTLOOP_PUBLIC_URL` gesetzt ist |
| Farbe | Kritisch rot, Hoch orange, Mittel gelb, Niedrig blau |
| Beschreibung | Die Meldung des Alarms |
| Felder | Tag (`device/tag`), Wert (der Messwert, der ihn ausgelöst hat), Grenzwert (`hi 90`, aus der Definition), Bereich / Linie (vom Gerät), Gekommen (in der Zeitzone des jeweiligen Lesers) |
| Fußzeile | `HotLoop | <HOTLOOP_PLANT_NAME>`, damit ein Server mit mehreren Anlagen sie unterscheiden kann (nur `HotLoop`, wenn kein Anlagenname gesetzt ist) |
| Schaltflächen (nur Bot) | Quittieren, 1 h ausblenden, In HotLoop öffnen |

Eine Flut wird zu einer Zusammenfassung, wie bei jedem anderen Kanal. Die ersten fünf gehen hinaus. Eine Nachricht listet dann den Rest auf, mit einer Zahl der übrigen, damit die Zahl nie abgeschnitten wird.

Discord lehnt eine zu lange Nachricht ab: 2000 Zeichen Text, 256 Titel, 4096 Beschreibung, 25 Felder und insgesamt 6000. Eine abgelehnte Nachricht ist eine Meldung, die nie hinausging. Also kürzt HotLoop passend an einer Zeichengrenze und markiert den Schnitt mit `...`.

### Niemand wird aus Versehen erwähnt

Jede Nachricht geht mit `allowed_mentions: {"parse": []}` hinaus. Ohne das ruft Discord an, was der Text erwähnt, ein Alarm, den jemand „@everyone tank overflow“ genannt hat, würde also den ganzen Server wecken. Damit ruft nichts im Text jemanden an. Die eine Ausnahme ist die Rolle, die Sie für Kritisch konfigurieren (`..._CRITICAL_ROLE`). Sie ist die einzige erlaubte Erwähnung, und nur bei einem kritischen Alarm oder einer Zusammenfassung, die einen enthält. Eine Testbenachrichtigung ruft nie jemanden an. Der eigene Text des Alarms wird auch für Markdown maskiert. Ein Name mit `*` darin liest sich als dieser Name, und ein `<@&role>` in einem Namen wird angezeigt und nie benutzt.

Damit der Ruf funktioniert, muss die Rolle erwähnbar sein. Schalten Sie in den Rolleneinstellungen des Servers **Allow anyone to @mention this role** ein. Oder geben Sie dem Bot die Berechtigung **Mention @everyone, @here, and All Roles**.

### Discords Ratenbegrenzung und Sperren

Discord antwortet mit „zu schnell“ mit einem 429 und sagt, wie lange zu warten ist. Es gibt die Zeit im Body (`retry_after`, auf die Millisekunde) und in `X-RateLimit-Reset-After`. HotLoop wartet so lange vor dem Wiederholungsversuch, innerhalb der üblichen drei Versuche und 30 Sekunden (siehe „Wiederholungsversuche“). Sagt Discord, dass das Budget aufgebraucht ist, bevor es ablehnt (`X-RateLimit-Remaining: 0`), wartet das nächste Senden auf das Zurücksetzen und zieht nie einen 429.

Discord sperrt die Adresse von allem, was in zehn Minuten 10.000 abgelehnte Anfragen (401, 403, 429) anhäuft. Die Sperre nimmt jede Discord-Integration auf dieser Adresse mit. Antwortet Discord also mit **401, 403 oder 404**, **schaltet HotLoop diesen Kanal ab**, nach dieser einen Anfrage. Diese Antworten bedeuten einen falschen oder gelöschten Webhook, ein falsches Bot-Token oder einen Kanal, den der Bot nicht sehen kann. HotLoop protokolliert es einmal. Jeder Alarm danach wird ohne Anfrage abgelehnt und als nicht gesendet protokolliert. „Wurde jemand benachrichtigt“ hat also weiterhin eine Antwort. Der Kanal erscheint in `GET /api/diagnostics` unter `notify.channels`, mit dem Grund und der Zeit:

```json
{"channel": "discord-webhook", "broken": true,
 "reason": "discord webhook https://discord.com returned 404 Not Found: Unknown Webhook (Discord error 10015)",
 "since": "2026-09-27T03:00:01Z"}
```

Korrigieren Sie die Einstellung und starten Sie HotLoop neu. Ein 500 oder gar keine Antwort schaltet nichts ab, und HotLoop wiederholt diese wie bei jedem anderen Kanal.

### Den Discord-Webhook einrichten

1. Öffnen Sie in Discord die Einstellungen des Kanals (das Zahnrad), dann **Integrations**, **Webhooks**, **New Webhook**. Nennen Sie ihn HotLoop und wählen Sie **Copy Webhook URL**. 2. Optional: Wählen Sie eine Rolle, die bei Kritisch angerufen wird. Schalten Sie den **Developer Mode** ein (User Settings, Advanced), klicken Sie dann in Server Settings, Roles mit der rechten Maustaste auf die Rolle und wählen Sie **Copy Role ID**. Es ist eine Zahl und kein Name. 3. Konfigurieren Sie es und starten Sie neu:

```
HOTLOOP_NOTIFY_ENABLED=true
HOTLOOP_NOTIFY_DISCORD_WEBHOOK_ENABLED=true
HOTLOOP_NOTIFY_DISCORD_WEBHOOK_URL=https://discord.com/api/webhooks/1234.../AbCd...
HOTLOOP_NOTIFY_DISCORD_WEBHOOK_CRITICAL_ROLE=123456789012345678
HOTLOOP_PUBLIC_URL=https://hotloop.plant.example
```

4. `POST /api/notify/test` sendet eine Testnachricht.

**Die ganze URL ist das Passwort.** Jeder, der sie hat, kann als der Webhook in Ihren Kanal posten. HotLoop gibt sie nie aus, also bleibt sie aus dem Protokoll, jedem Fehler, jedem Audit-Ereignis und jeder API-Antwort heraus. Eine URL, die beim Start die Prüfung nicht besteht, wird in diesem Fehler ebenfalls nicht wiederholt. Im Helm-Chart kommt sie in ein Secret. Wenn sie durchsickert, löschen Sie den Webhook in Discord und legen Sie einen neuen an.

Ein Webhook kann keinen Button tragen, der etwas tut, also hat er kein Quittieren. Der Titel verlinkt auf die Alarmliste in HotLoop. Für Buttons nutzen Sie den Bot.

### Den Discord-Bot für die Buttons Quittieren und Ausblenden einrichten

1. Gehen Sie zum [Discord-Entwicklerportal](https://discord.com/developers/applications), wählen Sie **New Application** und nennen Sie sie HotLoop. Die **Application ID** auf der Seite General Information braucht der Einladungslink. 2. Wählen Sie auf dem Reiter **Bot** **Reset Token** und kopieren Sie es, denn Discord zeigt es einmal. Das ist `HOTLOOP_NOTIFY_DISCORD_BOT_TOKEN`. Schalten Sie auf derselben Seite **Public Bot** aus, damit nur Sie ihn zu einem Server hinzufügen können, und lassen Sie alle drei **Privileged Gateway Intents** aus. HotLoop bittet Discord um gar keine Ereignisse (Intents 0), und Button-Klicks kommen trotzdem an. 3. Laden Sie ihn mit dem Wenigsten auf Ihren Server ein, das er braucht: View Channels, Send Messages und Embed Links (Berechtigungen `19456`), und kein anderer Scope als `bot`:

```
https://discord.com/oauth2/authorize?client_id=<APPLICATION ID>&scope=bot&permissions=19456
```

   Fügen Sie **Mention @everyone, @here, and All Roles** (`permissions=150528`) hinzu, wenn die Rolle für Kritisch nicht erwähnbar ist und Sie es lieber so lassen. Das Bearbeiten der eigenen Nachricht nach einem Klick braucht keine Berechtigung, weil das über den Klick selbst geht. 4. Kopieren Sie die Kanal-ID. Klicken Sie bei eingeschaltetem Developer Mode mit der rechten Maustaste auf den Kanal und wählen Sie **Copy Channel ID**. Ist der Kanal privat, fügen Sie ihm die Rolle des Bots hinzu. 5. Benennen Sie die Rollen, die die Buttons drücken können. Legen Sie eine Rolle an, etwa „Alarm ack“, geben Sie sie den Leuten, die aus Discord quittieren können, und kopieren Sie ihre ID. Das Ausblenden nimmt einen Alarm für eine Stunde aus der Liste, also hat es eine eigene Einstellung. Es kann dieselbe Rolle oder eine engere sein. 6. Konfigurieren Sie es und starten Sie neu:

```
HOTLOOP_NOTIFY_ENABLED=true
HOTLOOP_NOTIFY_DISCORD_BOT_ENABLED=true
HOTLOOP_NOTIFY_DISCORD_BOT_TOKEN=MTIz...
HOTLOOP_NOTIFY_DISCORD_BOT_CHANNEL=223456789012345678
HOTLOOP_NOTIFY_DISCORD_BOT_ACK_ROLES=323456789012345678
HOTLOOP_NOTIFY_DISCORD_BOT_SHELVE_ROLES=423456789012345678
HOTLOOP_NOTIFY_DISCORD_BOT_CRITICAL_ROLE=323456789012345678
HOTLOOP_PUBLIC_URL=https://hotloop.plant.example
```

7. Das Protokoll sagt `connected to the Discord Gateway; Discord buttons work`, und `GET /api/diagnostics` zeigt `"gateway": {"connected": true}` unter dem Kanal `discord`. `POST /api/notify/test` postet eine Testnachricht ohne Buttons, denn kein Alarm steht dahinter.

**Bis Sie die Rollen setzen, kann niemand etwas drücken.** Bei leerem `HOTLOOP_NOTIFY_DISCORD_BOT_ACK_ROLES` oder `_SHELVE_ROLES` wird jeder Klick auf diesen Button abgelehnt. Der Person, die ihn drückt, wird gesagt, welche Einstellung leer ist, und HotLoop sagt es beim Start:

```
WARN NOBODY can acknowledge alarms from Discord, because HOTLOOP_NOTIFY_DISCORD_BOT_ACK_ROLES is empty...
```

Ein Button, den jeder im Server drücken kann, ist kein Standard zum Ausliefern, denn Server sammeln Leute.

**Wer gedrückt hat.** Eine Quittierung aus Discord wird unter `discord:<username>#<user id>` festgehalten, mit der Notiz „acknowledged from Discord by alice (1010...)“. Sie nutzt die ID, weil sich ein Discord-Benutzername ändern kann und die ID nicht. Um es stattdessen unter dem HotLoop-Benutzer festzuhalten, ordnen Sie sie zu: `HOTLOOP_NOTIFY_DISCORD_BOT_USERS=101010101010101010=alice,202020202020202020=bob`. Die Zuordnung benennt nur den Akteur. Sie prüft nicht die Berechtigungen des HotLoop-Benutzers, denn die Discord-Rolle entscheidet, wer drücken kann.

**Ausblenden** blendet für `HOTLOOP_NOTIFY_DISCORD_BOT_SHELVE` aus, standardmäßig eine Stunde und höchstens 24 Stunden, wie jedes Ausblenden. Es ist eine feste Zeit und kein Menü. Um 03:00 ist ein Button, der eine bekannte Sache tut, besser als ein Dropdown. Es lehnt einen Alarm ab, der wieder normal ist, denn ihn auszublenden würde den nächsten Auslöser verbergen. Es lehnt auch einen ab, der schon ausgeblendet ist.

Nach einem Klick sagt die Nachricht, wer was wann getan hat, und beide Buttons werden grau. Die nächste Person, die den Kanal öffnet, sieht, dass es erledigt ist. Ein abgelehnter Klick wird nur der Person beantwortet, die ihn gedrückt hat, mit dem Grund. HotLoop hält ihn auch im Systemprotokoll fest.

### Wie ein Button-Klick autorisiert wird

Ein Klick nutzt dieselbe Maschinerie wie der Quittierlink von ntfy (siehe „Quittierlinks“), plus das eigene Wort von Discord darüber, wer gedrückt hat:

- **Der Button ist signiert.** Jeder Button trägt ein Token, signiert mit demselben Geheimnis wie die Quittierlinks, für diese Aktion, auf diesem Alarm, ausgelöst in diesem Moment. Die Aktion (quittieren oder ausblenden) ist mit einsigniert, sodass sich keine als die andere wiederholen lässt. Discord erlaubt einem Button 100 Zeichen Daten, und eine Alarm-ID kann 64 erreichen, also ist dies eine kompakte Form derselben Aussage: 8 Bytes Auslösezeit, 4 Ablauf und ein 96-Bit-HMAC. Eines zu fälschen heißt, 96 Bit zu raten, ein Discord-Klick pro Versuch, von innerhalb des Servers mit der richtigen Rolle.
- **Die Person hält eine Rolle, die Sie benannt haben.** Discord teilt dem Bot die Rollen des Drückers mit dem Klick mit, über die eigene authentifizierte Verbindung des Bots. Jeder, der in Ihrem Server Rollen vergeben kann, kann diese vergeben, behandeln Sie diese Rollen also wie die Berechtigung, die sie sind.
- **Das Auftreten ist noch aktuell.** Die Engine prüft unter ihrer eigenen Sperre, dass das aktuelle Auslösen des Alarms das auf dem Button ist, sodass die Nachricht von gestern nicht den Auslöser von heute quittieren kann.
- **Einmal.** Die erste Aktion zu einem Auftreten aus irgendeiner Benachrichtigung, ntfy oder Discord, wird festgehalten, und jede spätere wird abgelehnt. Drücken zwei Personen gleichzeitig, gewinnt eine, und der anderen wird es gesagt.
- **Ablaufend.** Nach `HOTLOOP_NOTIFY_ACK_TTL` (12 Stunden) hören die Buttons auf zu funktionieren, Sie handeln dann also in HotLoop.

Das Bot-Token ist ein Zugangsdatum für den ganzen Bot. HotLoop protokolliert es nie und setzt es nie in einen Fehler oder eine API-Antwort. Im Helm-Chart kommt es in ein Secret. Dasselbe gilt für das eigene Interaktions-Token jedes Klicks, das Discord dem Bot für fünfzehn Minuten zur Antwort gibt. Wenn das Bot-Token durchsickert, setzen Sie es im Entwicklerportal zurück.

### Die Discord-Gateway-Verbindung, die die Klicks trägt

Klicks kommen über das Discord Gateway an, einen WebSocket, den HotLoop zu Discord öffnet und offen hält. Der Client ist der eigene von HotLoop, auf [gorilla/websocket](https://github.com/gorilla/websocket) (v1.5.3, festgelegt). Er war schon im Abhängigkeitsgraphen dieses Moduls, er ist klein und die meistgenutzte WebSocket-Bibliothek in Go. Eine Discord-Bibliothek wie discordgo haben wir ausgelassen, denn ein ganzes Discord-SDK ist weit mehr als das eine Ereignis, das wir brauchen. Dieses Projekt trägt keine Hersteller-SDKs. Der Client tut Folgendes:

- Er identifiziert sich mit Intents 0, sodass Discord ihm nichts außer Klicks sendet.
- Er sendet Heartbeats im Intervall, das Discord angibt, und beantwortet eine Heartbeat-Anfrage sofort. Ein Heartbeat, der nicht bestätigt wird, gilt als tote Verbindung.
- Er setzt die Sitzung nach einem Abbruch, einem Reconnect (op 7) oder einer fortsetzbaren Invalid Session (op 9) fort. Ein Klick, der während des Wiederverbindens gemacht wurde, wird wiedergegeben und nie verloren. Eine Sitzung, die sich nicht fortsetzen lässt, wartet ein bis fünf Sekunden und beginnt eine neue.
- Er identifiziert sich höchstens einmal alle fünf Sekunden. Sagt Discord, dass die Sitzungsstarts des Tages aufgebraucht sind, wartet er auf das Zurücksetzen.
- Er verbindet sich mit einem Backoff neu, der sich von einer Sekunde bis auf eine Minute verdoppelt.
- Er hört bei einem abgelehnten Token oder abgelehnten Intents endgültig auf, schaltet den Kanal ab und zeigt es in `/api/diagnostics`. Er verbindet sich nie endlos neu.

Discord gibt dem Bot drei Sekunden, um einen Klick zu beantworten. HotLoop antwortet zuerst „got it“ (ein zurückgestelltes Update) und erledigt dann die Arbeit. Diese Antwort hält auch zwei HotLoop-Replikate davon ab, beide auf einen Klick zu reagieren. Beide erhalten ihn, Discord nimmt die erste Antwort und lehnt die zweite ab, und das abgelehnte Replikat hört auf. Läuft HotLoop als MCP-Helfer (`--mcp-stdio`), öffnet es gar keine Gateway-Verbindung, und die echte behandelt die Klicks.

## Ratenbegrenzung und Zusammenfassungen halten eine Flut davon ab, den einen wichtigen Alarm zu begraben

Ein Spannungseinbruch oder ein SPS-Neustart löst in einer Sekunde vierzig Alarme aus. Ein Senden pro Alarm bringt die IP eines Discord-Webhooks in die Sperre und löst das Limit pro IP von ntfy aus. Es begräbt auch den einen Alarm, der zählt, unter neununddreißig, die es nicht tun. Also hat jeder Kanal ein Budget, einen Token-Bucket. Ein Schwall geht auf einmal hinaus, dann pro Auffüllintervall eines mehr.

| Kanal | Standard-Salve | Danach eines alle |
|---|---|---|
| ntfy | 10 | 5 s (unter dem eigenen Limit von ntfy.sh von 60, dann eines alle 5 s, je IP) |
| Gotify | 10 | 5 s |
| Textnachricht | 5 | 30 s (eine Zusammenfassung ersetzt einen Schwall) |
| Webhook | 10 | 5 s |
| SMTP | 5 | 12 s |
| Discord-Webhook | 5 | 2 s (Discord erlaubt einem Webhook etwa 5 Anfragen alle 2 s und einem Kanal 30 Nachrichten pro Minute) |
| Discord-Bot | 5 | 2 s |

Ändern Sie sie je Kanal mit `HOTLOOP_NOTIFY_<CHANNEL>_BURST` und `HOTLOOP_NOTIFY_<CHANNEL>_REFILL` (`WEBHOOK`, `SMTP`, `NTFY`, `GOTIFY`, `DISCORD_WEBHOOK`, `DISCORD_BOT`).

Was das Budget erlaubt, geht von selbst sofort hinaus. HotLoop hält den Rest, und wenn das nächste Senden fällig ist, geht alles Gehaltene als **eine** Zusammenfassung hinaus:

```
7 more alarms raised in the last 12 s:
- [High] Line 3 Stopped
- [Critical] Boiler Trip
...
```

Kein Alarm wird verworfen. Die Zusammenfassung nennt jeden, bis zu 25, und zählt den Rest („...and 13 more“). Sie ist so schwer wie der schlimmste Alarm darin. Das Audit-Ereignis dafür listet jede Alarm-ID auf, für die sie stand. Sie hat keinen Button Quittieren, denn es gibt keinen einzelnen Alarm, den sie quittieren könnte. Wurde nur ein Alarm gehalten, geht er als er selbst hinaus, Button und alles. Sobald Alarme gehalten werden, schließen sich neue dem Stapel an, auch wenn das Budget zurück ist. Eine Zusammenfassung kommt nie nach einem Alarm an, der später ausgelöst wurde als alles darin. Beim Herunterfahren geht alles, was noch gehalten wird, sofort hinaus, über das Budget. Ein Senden zu viel schlägt Alarme, von denen niemand hört.

Das Budget gilt pro Kanal, eine Flut, die das SMTP-Relay in die Warteschlange bringt, hält ntfy also nicht auf. Die Untergrenze jedes Kanals gilt weiterhin. Ein niedriger Alarm landet nie in der Zusammenfassung eines Kanals, der auf Hoch und darüber gesetzt ist.

## Wiederholungsversuche enden innerhalb von 30 Sekunden und melden den Fehler

Ein Senden, das ein 429, ein 5xx oder gar keine Antwort bekommt (abgelehnt, zurückgesetzt, Zeitüberschreitung), wird erneut versucht. Es bekommt bis zu drei Versuche, alle innerhalb von 30 Sekunden nach dem ersten. Der Empfänger kann sagen, wie lange zu warten ist (`Retry-After`, in Sekunden oder als Datum). HotLoop wartet genau so lange. Sonst wartet es eine Sekunde, dann zwei. HotLoop wartet nicht auf einen Empfänger, der länger verlangt, als die 30 Sekunden noch hergeben. Es meldet den Fehler sofort und sagt warum. Nach 30 Sekunden wird eine Meldung, die nicht hinausgegangen ist, im Protokoll und im Audit-Protokoll als fehlgeschlagen gemeldet. Das schlägt, minutenlang still zu wiederholen, während der Alarm dasteht.

Jedes andere 4xx (ein falsches Token, ein Topic, das der Benutzer nicht schreiben kann, eine fehlerhafte Anfrage) wird nie wiederholt. Es gibt jedes Mal dieselbe Antwort, bis jemand die Konfiguration korrigiert. Discord sperrt außerdem eine IP, die weiter Anfragen sendet, die es schon abgelehnt hat.

`POST /api/notify/test` macht genau einen Versuch pro Kanal. Ein Test fragt, was der Kanal jetzt gerade tut, und ein Wiederholungsversuch ließe einen unzuverlässigen Empfänger in Ordnung aussehen.

## Quittierlinks

Der Button Quittieren auf einer ntfy-Benachrichtigung ist eine Anfrage an `POST /api/notify/ack/{token}` auf `HOTLOOP_PUBLIC_URL`. Die Person, die ihn um 03:00 drückt, ist bei nichts angemeldet, also **ist das Token die ganze Autorisierung**. Das funktioniert, weil das Token unfälschbar, eng gefasst, einmal verwendbar und kurzlebig ist, und HotLoop setzt jedes davon durch:

- **Unfälschbar.** Das Token ist eine Aussage (welcher Alarm, wann er ausgelöst wurde, welcher Kanal, wann der Link abläuft) plus ein HMAC-SHA256 davon mit einem Server-Geheimnis. Ändern Sie ein Byte oder signieren Sie mit einem anderen Schlüssel, und es wird abgelehnt. Das Geheimnis ist `HOTLOOP_NOTIFY_ACK_SECRET`, wenn Sie es setzen (mindestens 32 Zeichen; `openssl rand -hex 32`). Sonst erzeugt HotLoop 32 Zufallsbytes, wenn es sie zum ersten Mal braucht, und behält sie in seiner Datenbank (die Tabelle `settings`, Schlüssel `notify.ackSecret`). Links funktionieren über einen Neustart hinweg weiter, und jedes Replikat ist sich einig. Es wird nie auf dem Einstellungsbildschirm oder in einer API-Antwort gezeigt. Es ist in Datenbanksicherungen, wie alles andere in der Datenbank. Um es aus der Datenbank herauszuhalten, setzen Sie die Variable aus einem Kubernetes-Secret (`notify.ackSecret.existingSecret` im Chart). Das Ändern des Geheimnisses macht jeden schon gesendeten Link ungültig, und so widerrufen Sie auch alle auf einmal.
- **Eng gefasst.** Die Aussage nennt einen Alarm **und den Moment, in dem er ausgelöst wurde**. Ein Button vom gestrigen Auslösen desselben Alarms kann nicht den heutigen quittieren, den noch niemand gesehen hat. Die Engine prüft unter derselben Sperre wie die Quittierung, dass das aktuelle Auslösen des Alarms das in der Aussage ist (`alarm.Engine.AckOccurrence`). Der Link kann quittieren und sonst nichts. Er kann nicht ausblenden, zurücksetzen, ein Tag schreiben oder etwas lesen, ein durchgesickerter Link kann also genau das tun, was das Drücken des Buttons getan hätte.
- **Einmal verwendbar.** Die erste Verwendung eines Links für ein Auftreten wird in der Datenbank festgehalten (`notify_ack_links`), und jede spätere wird abgelehnt. Das gilt auch, wenn der Alarm erneut quittiert werden muss, ohne dass er neu ausgelöst wurde. Das geschieht, wenn ein Alarm ausgeblendet wird, während er noch im Alarm ist, dann wieder eingeblendet wird und unquittiert zurückkommt. Der eigene Zustand des Alarms genügt dafür nicht, also entscheidet der Eintrag.
- **Kurzlebig.** Er läuft standardmäßig 12 Stunden nach dem Senden ab (`HOTLOOP_NOTIFY_ACK_TTL`, höchstens 168h). Das ist lang genug für „ich sehe nach, wenn ich da bin“ und kurz genug, dass ein Screenshot kein bleibendes Zugangsdatum ist.

Ein erfolgreicher Klick ist eine gewöhnliche ISA-18.2-Quittierung über die Alarm-Engine. Sie wird genau wie eine vom Alarmbildschirm protokolliert, mit einem Alarmereignis und einem Eintrag im Systemprotokoll. Der Akteur ist `notify:ntfy`, und die Notiz lautet „acknowledged from the ntfy notification“. ntfy sagt nicht, welches Telefon den Button gedrückt hat. Teilen sich mehrere Personen ein Topic, nennt das Audit-Protokoll das Telefon und nicht die Person. Der Discord-Bot kennt den Benutzer und hält die Person fest (siehe „Discord benachrichtigt einen Kanal und nimmt Quittieren und Ausblenden entgegen“).

Jede Ablehnung wird mit dem beantwortet, was schiefging. Sie wird auch im Systemprotokoll unter `notify:<channel>` festgehalten, oder unter `notify:ack-link` bei einem Token, das zu kaputt ist, um zu sagen, welcher Kanal es gesendet hat. Ein Button, der stillschweigend nichts tat, sieht aus wie einer, den niemand gedrückt hat, also sagt jede Ablehnung warum:

| Antwort | Grund |
|---|---|
| 403 | Gefälscht, verändert oder mit einem anderen Geheimnis signiert |
| 410 | Echt, aber abgelaufen |
| 409 | Schon benutzt, oder der Alarm kam seitdem erneut, oder es gibt nichts mehr zu quittieren |
| 404 | Der Alarm existiert nicht mehr, oder Quittierlinks sind aus |

Das Token ist ein Zugangsdatum, solange es gültig ist. HotLoop protokolliert es nie, setzt es nie in ein Audit-Ereignis und gibt es nie aus einer API zurück. Es steht notwendigerweise in der ntfy-Nachricht, also kann jeder, der Ihr ntfy-Topic lesen kann, den Button drücken. Sperren Sie das Topic ab.

Der Endpunkt antwortet mit `Access-Control-Allow-Origin: *`. Das lässt den Button auch aus der ntfy-Web-App funktionieren, die ihn von ihrem eigenen Origin aus drückt. Das gibt nichts preis, denn nichts auf dieser Route liest ein Cookie oder eine Sitzung.

## Eskalation

Quittiert niemand den Alarm in N Minuten, bekommt ihn die nächste Person. Die erste Meldung geht genau so hinaus, wie sie es immer tat, an jeden Kanal, dessen Untergrenze der Alarm erreicht. Eskalation ist das, was danach geschieht, solange der Alarm unquittiert dasteht. Eine Meldung, die an ein Telefon ging, das niemand in der Hand hielt, ist der Fehler, für den es das gibt. Um 03:00 schläft die Person in Rufbereitschaft, und der Alarm wartet nicht auf sie.

Sie richten es unter **Settings, Alarm escalation** ein oder über die API (`GET` und `PUT /api/notify/escalation`). Es ist nur Administratoren vorbehalten, denn es hält die ntfy-Topics von Menschen und entscheidet, wer geweckt wird. HotLoop liest die Kanäle beim Start aus der Umgebung. Die Richtlinie sind Daten, die Sie bearbeiten, und sie wirkt, wenn Sie speichern. Sie nutzt die Kanäle, die die Bereitstellung schon konfiguriert hat, das sind die vier Push-Kanäle plus Webhook und E-Mail.

### Die Richtlinie

| Feld | <span class="sr-only">Details</span> |
|---|---|
| `enabled` | Aus, bis Sie sie einschalten. Eine ausgeschaltete Richtlinie eskaliert nichts |
| `minPriority` | Der am wenigsten schwere Alarm, der eskaliert: `critical`, `high`, `medium` oder `low`. Standard `high`. Ein Alarm mit Priorität Mittel, der eine Stunde steht, ist ein Arbeitsauftrag, kein Anruf um 03:00 |
| `contacts` | Die Personen. Jede hat einen `name` und einen `ntfyTopic`, `emails` oder beides. Bis zu 50 |
| `steps` | Bis zu 10. Jeder hat `afterMinutes` (1 bis 1440) und wen er informiert: `contacts` nach Name, `channels` nach Name oder beides |
| `repeatEveryMinutes`, `repeatTimes` | Nach dem letzten Schritt in diesem Abstand noch einmal senden, so oft zusätzlich (höchstens 20). Beide null für keine Wiederholung |

Eine **Person** bekommt eine eigene Benachrichtigung. Ihr `ntfyTopic` ist ein Topic auf dem ntfy-Server, auf dem dieses HotLoop schon veröffentlicht, mit demselben Login. Ihr Telefon abonniert ein Topic, das nur ihres ist. Ihre `emails` gehen über das SMTP-Relay, das HotLoop schon hat. Eine Person mit einem Topic braucht ein konfiguriertes ntfy, und eine mit einer Adresse ein konfiguriertes E-Mail. HotLoop lehnt die Richtlinie ab und sagt das, wenn eines davon fehlt. Auf einem Server, den jeder erreichen kann, ist ein Topic ein Passwort, machen Sie es also lang und zufällig. Die API zeigt Topics Administratoren und sonst niemandem. Sie erscheinen nie im Logbuch, im Systemprotokoll oder in einem Fehler.

Ein **Kanal** in einem Schritt ist einer der eigenen der Bereitstellung (`ntfy`, `gotify`, `smtp`, `webhook`, `discord-webhook`, `discord`). Er erreicht jeden, der darauf ist. Beispiele sind der gemeinsame Discord-Kanal, eine Gotify-App, die sich eine Schicht teilt, oder ein Webhook in etwas, das ruft. HotLoop lehnt die Richtlinie ab, wenn ein Schritt einen Kanal nennt, den es nicht konfiguriert hat. Die Antwort listet die auf, die es hat.

### Wann jeder Eskalationsschritt hinausgeht

Ein Schritt ist `afterMinutes` nach dem davor fällig. Der erste Schritt ist `afterMinutes` nach dem Auslösen des Alarms fällig. Es ist eine Summe ab dem Auslösen und nicht ab dem Ende des letzten Sendens. Ein langsames Relay oder ein Neustart dehnt den Zeitplan, den Sie geschrieben haben, nie. Mit Schritten von 5 und 10 und einer Wiederholung von 15 Minuten, zweimal:

```
 0 min  alarm raised: the first page, as always
 5 min  step 1
15 min  step 2
30 min  step 2 again (repeat 1)
45 min  step 2 again (repeat 2), and that is the last
```

### Was eine Eskalation stoppt

Die Kette deckt ein Auftreten eines Alarms ab. Sie stoppt, mit einer Zeile, die sagt warum, wenn eines davon geschieht:

- **Jemand quittiert ihn.** Von irgendwo: dem Alarmbildschirm, dem Button Quittieren auf ntfy oder Discord, der API oder einer Automatisierung. Alle enden in der Alarm-Engine, und vor jedem Schritt fragt der Eskalator die Engine, ob dieses Auftreten noch unquittiert ist. Ein Hook, der spät ankommt, kann einen Alarm nicht melden, den schon jemand beantwortet hat.
- **Er kehrt zu normal zurück.** Der Alarm bleibt auf der Alarmliste, bis jemand ihn quittiert, und niemand wird für etwas geweckt, das sich selbst behoben hat. Diese Entscheidung haben wir getroffen, und Sie ändern die Untergrenze oder die Schritte für eine andere.
- **Er wird ausgeblendet.**
- **Er löst erneut aus.** Das ist ein neues Auftreten mit eigener Kette, gezählt ab seinem eigenen Auslösen, sodass die Kette von gestern nie für den Alarm von heute meldet.

Ein Alarm, den jemand beantwortet, bevor Schritt 1 fällig ist, hinterlässt keine Spur im Eskalationsverlauf. Das heißt, das System funktioniert.

### Wie eine Eskalation auf dem Telefon aussieht

Eine Eskalation ist die eigene Benachrichtigung des Alarms mit geändertem Titel und einer zusätzlichen Zeile:

```
NOT ACKNOWLEDGED 15 min: Boiler Trip
Nobody has acknowledged this alarm in 15 minutes (step 2 of 4). boiler/Pressure hi 90 (now 95)
```

Sie behält die Priorität des Alarms, ein kritischer ist auf Android also weiterhin höchste Priorität. Auf ntfy und Discord trägt sie denselben signierten Button Quittieren wie die erste Meldung (siehe „Quittierlinks“). Die Person, die sie weckt, quittiert dort, wo man es ihr gesagt hat. Gotify und E-Mail haben keinen Button. Ein Webhook bekommt das übliche JSON von HotLoop mit `event` auf `escalated` gesetzt.

Ein gemeinsamer Kanal wird wie jeder andere getaktet (siehe „Ratenbegrenzung und Zusammenfassungen“). Ein Spannungseinbruch, der vierzig Alarme unquittiert lässt, eskaliert als eine Zusammenfassung, „40 alarms nobody has acknowledged“. Er wird nie zu vierzig Meldungen und einer Sperre. Die eigene Benachrichtigung einer Person ist ein eigenes Senden.

### Der Audit-Verlauf jeder Eskalation

Jede Eskalation ist eine Zeile im eigenen Verlauf des Alarms, den das [Logbuch](/de/iot/logbook/) liest. Sie erscheint dort ohne zusätzliche Einrichtung, abgelegt unter dem Alarm mit dem Akteur `escalation`:

```
alarm Boiler Trip escalated: boiler/Pressure hi 90 (now 95) (note: step 1 of 2: nobody acknowledged it in 5 min; notified Ana (email), Ana (ntfy))
alarm Boiler Trip escalation-ended: boiler/Pressure hi 90 (now 95) (note: escalation stopped after 1 sent: acknowledged by notify:ntfy)
```

`GET /api/alarms/events` und die Art `alarm` des Logbuchs tragen dieselben Zeilen als Typen `escalated` und `escalation-ended`. Ein Schritt, der niemanden erreicht hat, sagt das in Großbuchstaben (`NOBODY WAS REACHED`) mit jedem Fehler danach. Die Kette läuft trotzdem zum nächsten Schritt weiter. Ein totes Relay hält nie die Meldung auf, die auf anderem Weg hinausgeht. Das Speichern der Richtlinie steht ohne die Topics im Systemprotokoll.

### Die Eskalation übersteht einen Neustart

Die Ketten leben im Speicher, und ein Neustart um 03:00 mitten in einer darf sie nicht verlieren. Beim Start sieht HotLoop jeden noch unquittierten Alarm an. Es liest, wie viele Schritte die Audit-Zeilen für dieses Auftreten als hinausgegangen nennen. Es macht von dort weiter, sendet also nie Schritt 1 erneut und überspringt nie Schritt 2. Ein Schritt, der fällig wurde, während HotLoop aus war, geht in den ersten Sekunden nach seiner Rückkehr hinaus. Ein Schritt, der lief, als der Prozess beendet wurde, kann zweimal hinausgehen. Das ist bei einem Alarm die richtige Richtung, sich zu irren.

Eine gespeicherte Richtlinie gilt für Alarme, die nach dem Speichern kamen. Ein Neustart nimmt jeden noch unquittierten Alarm auf, wann auch immer er kam.

Das Gateway führt die Eskalation aus. Ein `--mcp-stdio`-Helfer tut es nicht, also eskalieren zwei Prozesse nie einen Alarm.

## E-Mail über SMTP wechselt von selbst auf TLS

Der Kanal wechselt über STARTTLS automatisch auf TLS, sobald das Relay die Erweiterung ankündigt, was immer die Einstellungen unten sagen. Die eigene Mail-Bibliothek von Go lehnt es ab, Benutzername und Passwort über eine Verbindung zu senden, die nicht schon TLS ist. Sie lehnt auch einen Server ab, der buchstäblich `localhost` heißt. Im Wesentlichen jeder echte Anbieter, der Authentifizierung verlangt, verlangt STARTTLS auf Port 587 oder implizites TLS auf 465 (siehe unten). Das gilt für Gmail, SendGrid, Mailgun und das Relay eines Providers. Ein Relay ohne Authentifizierung in einem isolierten Netzwerk kann STARTTLS überspringen, und dieser Kanal verlangt es dort nicht.

`HOTLOOP_NOTIFY_SMTP_TLS` schaltet den Wechsel nicht ein. Es macht das *Fehlen* des Wechsels zu einem harten Fehler. Ist es gesetzt und wird kein STARTTLS angekündigt, lehnt `Send` ab, bevor es `AUTH` versucht. HotLoop authentifiziert sich nie im Klartext gegen ein Relay, das zufällig als `localhost` antwortet. `HOTLOOP_NOTIFY_SMTP_TLS_SKIP_VERIFY` überspringt die Zertifikatsprüfung beim Wechsel, für ein Relay mit selbstsigniertem Zertifikat. `HOTLOOP_EDGE_PUBLISH_TLS_SKIP_VERIFY` und `HOTLOOP_FLEET_TLS_SKIP_VERIFY` tun dasselbe für ihre eigenen MQTT-Verbindungen.

### Implizites TLS, Port 465

Ein Relay auf Port 465 erwartet TLS ab dem ersten Byte (RFC 8314), ohne Klartext-Begrüßung und ohne Wechsel. HotLoop machte früher nur den Wechsel. Auf 465 sprach es Klartext mit einem Relay, das auf einen TLS-Handshake wartete, und das Senden starb. Jetzt ist **Port 465 implizites TLS**, und jeder andere Port ist STARTTLS wie zuvor, ohne eine Einstellung anzufassen:

```
HOTLOOP_NOTIFY_SMTP_PORT=465
```

Ein Relay, das implizites TLS auf einem eigenen Port macht oder STARTTLS auf 465 spricht, nimmt `HOTLOOP_NOTIFY_SMTP_IMPLICIT_TLS`. Setzen Sie dort `true` oder `false`, und es gewinnt gegen den Port. Setzen Sie es im Helm-Chart unter `extraEnv`. Alles andere ist bei beiden gleich. Benutzername und Passwort gehen über die verschlüsselte Verbindung. `HOTLOOP_NOTIFY_SMTP_TLS` ist damit erfüllt, es gibt also nichts zu verlangen. `HOTLOOP_NOTIFY_SMTP_TLS_SKIP_VERIFY` überspringt die Zertifikatsprüfung bei seinem Handshake, und das Zertifikat des Relays wird geprüft, sofern Sie das nicht abschalten. Geplante Berichte nutzen dieselben Relay-Einstellungen und dieselbe Regel.

Schlägt der Handshake fehl, sagt der Fehler das und nennt `HOTLOOP_NOTIFY_SMTP_IMPLICIT_TLS=false`. Ein Relay, das im Klartext beginnt, braucht diese Einstellung.

Nachgewiesen gegen eine echte SMTP-Server-Bibliothek mit einem Listener nur für TLS. Ebenso nachgewiesen gegen Mailpit mit `--smtp-require-tls`, der festgelegten Laborversion v1.31.2. Nicht verifiziert gegen den 465-Endpunkt eines kommerziellen Anbieters.

## Alarm-E-Mail und geplante Berichte teilen sich einen SMTP-Codepfad

Seit 4.14.0 sendet der Alarmkanal über eine gemeinsame Mail-Funktion. Sie sendet eine Nachricht, mit optionalen Anhängen, an eine Liste von Empfängern. Geplante Berichte (siehe [Geplante Berichte](/de/gateway/reports/)) senden ihre CSV- und HTML-Dateien über dieselbe Funktion. Sie nutzen dieselben Relay-Einstellungen (`HOTLOOP_NOTIFY_SMTP_HOST`, `_PORT`, `_USERNAME`, `_PASSWORD`, `_FROM`, `_TLS`, `_TLS_SKIP_VERIFY`). Eine Stelle wählt an, wechselt mit STARTTLS, authentifiziert sich und entscheidet, was ein Header enthalten kann. Nur das Relay wird geteilt. `HOTLOOP_NOTIFY_ENABLED`, `HOTLOOP_NOTIFY_SMTP_ENABLED` und `HOTLOOP_NOTIFY_SMTP_TO` betreffen Alarme, und ein für Berichte konfiguriertes Relay schaltet den Alarmkanal nicht ein.

Zwei Verhaltensweisen der Alarm-E-Mail haben sich geändert, beide in Richtung Sicherheit. HotLoop prüft Absender und jeden Empfänger als einfache Adressen, bevor es irgendetwas anwählt. Eine fehlerhafte scheiterte früher am Relay. Ein Betreff mit Nicht-ASCII-Zeichen wird als RFC-2047-kodiertes Wort gesendet und nicht mehr als rohes UTF-8. Ein Alarmname mit einem Steuerzeichen wird zu Leerzeichen geglättet und nie abgelehnt. Eine Meldung muss hinausgehen, wie immer ein Alarm heißt.

## Prioritätsuntergrenzen lassen jeden Kanal eine andere Menge von Alarmen beobachten

Jeder Kanal hat seine eigene `MinPriority`. Sie ist die am wenigsten schwere Priorität, für die der Kanal noch feuert. Die Alarmpriorität reicht von 1 (Kritisch, am schwersten) bis 4 (Niedrig), „Hoch und darüber“ ist also `MinPriority = 2`. Ein Alarm erreicht die Untergrenze eines Kanals, wenn seine eigene Prioritätszahl kleiner oder gleich der Untergrenze ist. Ein auf nur Kritisch gesetzter Webhook und ein auf Mittel und darüber gesetztes SMTP-Relay beobachten dieselbe Alarm-Engine. Sie feuern bei verschiedenen Mengen von Alarmen, und nichts bringt sie zur Übereinstimmung.

## Was das Alarm-Paging Ihnen überlässt

**In den Einstellungen gespeicherte Kanäle gelten sofort.** Ein Administrator, der ein Ziel unter Einstellungen speichert, baut die Alarmkanäle an Ort und Stelle neu auf. Der nächste Alarm nutzt das neue Ziel ohne Neustart. `HOTLOOP_NOTIFY_*` legt diese Kanäle beim Start vor, und was in den Einstellungen gespeichert ist, gewinnt. Eine Umgebungsvariable zu ändern braucht weiterhin einen Neustart. Auch das Einschalten von Benachrichtigungen nach einem Start mit `HOTLOOP_NOTIFY_ENABLED` auf false braucht einen Neustart. HotLoop baut den Dispatcher nur, wenn Benachrichtigungen beim Start an waren. Das Ziel des Edge-Publishers gilt nach einem Neustart, denn er besitzt eine Warteschlangendatei und einen Sparkplug-Knoten. Die Eskalationsrichtlinie sind Daten, die Sie bearbeiten, und sie wirkt, wenn Sie speichern (siehe „Eskalation“).

**Keine eigene Tabelle.** HotLoop schreibt jeden Benachrichtigungsversuch, Erfolg oder Fehler, als Audit-Ereignis. Das ist derselbe Mechanismus, über den jede Alarm- und Flottenaktion schon protokolliert. Ein Feature dieser Größe braucht keine eigene Tabelle `notifications`. Das Systemprotokoll beantwortet schon „wurde eine Benachrichtigung gesendet, und hat sie funktioniert“.

**Keine dauerhafte Warteschlange.** Wiederholungen sind begrenzt (drei Versuche, 30 Sekunden, siehe „Wiederholungsversuche“), und gehaltene Alarme leben im Speicher, bis ihre Zusammenfassung hinausgeht. Eine Meldung, die weiter fehlschlägt, wird protokolliert und auditiert, und der Dispatcher macht weiter. Ein Alarm, den niemand quittiert hat, bleibt auf dem Alarmbildschirm und im Alarmereignisverlauf sichtbar, ob je eine Meldung ankam oder nicht. Die Benachrichtigung ist eine Bequemlichkeit obendrauf auf dem Alarmsystem und nie ein Ersatz dafür.

## Konfiguration

| Variable | Standard | <span class="sr-only">Details</span> |
|---|---|---|
| `HOTLOOP_NOTIFY_ENABLED` | `false` | Die Funktion ist aus, bis dies gesetzt ist |
| `HOTLOOP_NOTIFY_WEBHOOK_ENABLED` | `false` | |
| `HOTLOOP_NOTIFY_WEBHOOK_URL` | n/a | Erforderlich, wenn der Webhook-Kanal aktiviert ist. Muss `http://` oder `https://` sein |
| `HOTLOOP_NOTIFY_WEBHOOK_MIN_PRIORITY` | `high` | `critical`, `high`, `medium`, `low` oder `1`-`4` |
| `HOTLOOP_NOTIFY_SMTP_ENABLED` | `false` | |
| `HOTLOOP_NOTIFY_SMTP_HOST` | n/a | Erforderlich, wenn der SMTP-Kanal aktiviert ist |
| `HOTLOOP_NOTIFY_SMTP_PORT` | `25` | |
| `HOTLOOP_NOTIFY_SMTP_USERNAME` / `_PASSWORD` | n/a | Optional. Beide weglassen für ein anonymes Relay |
| `HOTLOOP_NOTIFY_SMTP_FROM` | n/a | Erforderlich, wenn der SMTP-Kanal aktiviert ist |
| `HOTLOOP_NOTIFY_SMTP_TO` | n/a | Erforderlich, wenn der SMTP-Kanal aktiviert ist. Durch Komma getrennte Adressen |
| `HOTLOOP_NOTIFY_SMTP_TLS` | `false` | Verlangt, dass das Relay STARTTLS anbietet; siehe "E-Mail über SMTP wechselt von selbst auf TLS" oben, STARTTLS wird automatisch genutzt, sobald es angeboten wird, unabhängig von dieser Einstellung |
| `HOTLOOP_NOTIFY_SMTP_TLS_SKIP_VERIFY` | `false` | Überspringt die Zertifikatsprüfung beim STARTTLS-Wechsel oder beim Handshake des impliziten TLS. Entscheidung je Installation; nie als Standard setzen |
| `HOTLOOP_NOTIFY_SMTP_IMPLICIT_TLS` | `true` auf Port 465, sonst `false` | TLS ab dem ersten Byte statt STARTTLS; siehe "Implizites TLS, Port 465". Setzen Sie es, um den Port zu übersteuern |
| `HOTLOOP_NOTIFY_SMTP_MIN_PRIORITY` | `high` | Dieselben Werte wie beim Webhook |
| `HOTLOOP_NOTIFY_SMS_ENABLED` | `true` | Der Kanal ist untätig, bis er eine URL, ein Token und eine Nummer hat |
| `HOTLOOP_NOTIFY_SMS_URL` | keiner | Erforderlich. Der Text-Endpunkt des Telefonsystems, `http://` oder `https://` |
| `HOTLOOP_NOTIFY_SMS_TOKEN` | keiner | Erforderlich. Das Bearer-Token, das das Telefonsystem für dieses Deployment ausgestellt hat |
| `HOTLOOP_NOTIFY_SMS_TO` | keiner | Erforderlich. Durch Kommas getrennte Telefonnummern |
| `HOTLOOP_NOTIFY_SMS_MIN_PRIORITY` | `high` | Dieselben Werte wie beim Webhook |
| `HOTLOOP_NOTIFY_NTFY_ENABLED` | `false` | |
| `HOTLOOP_NOTIFY_NTFY_URL` | none | Erforderlich. Nur der Server, `https://ntfy.example.com`, ohne Pfad |
| `HOTLOOP_NOTIFY_NTFY_TOPIC` | none | Erforderlich. 1 bis 64 Buchstaben, Ziffern, `-` und `_`. Auf einem öffentlichen Server ist es das Passwort |
| `HOTLOOP_NOTIFY_NTFY_TOKEN` | none | Ein ntfy-Zugriffstoken (`tk_...`), als Bearer-Token gesendet |
| `HOTLOOP_NOTIFY_NTFY_USERNAME` / `_PASSWORD` | none | Basic-Auth statt eines Tokens. Nicht beides |
| `HOTLOOP_NOTIFY_NTFY_ACK` | `true` | Setzt auf jeden Alarm eine Schaltfläche Quittieren (braucht `HOTLOOP_PUBLIC_URL`) |
| `HOTLOOP_NOTIFY_NTFY_MIN_PRIORITY` | `high` | Dieselben Werte wie beim Webhook |
| `HOTLOOP_NOTIFY_GOTIFY_ENABLED` | `false` | |
| `HOTLOOP_NOTIFY_GOTIFY_URL` | none | Erforderlich. `https://gotify.example.com` |
| `HOTLOOP_NOTIFY_GOTIFY_TOKEN` | none | Erforderlich. Das Anwendungstoken, das Gotify Ihnen für HotLoop gegeben hat |
| `HOTLOOP_NOTIFY_GOTIFY_MIN_PRIORITY` | `high` | Dieselben Werte wie beim Webhook |
| `HOTLOOP_NOTIFY_DISCORD_WEBHOOK_ENABLED` | `false` | |
| `HOTLOOP_NOTIFY_DISCORD_WEBHOOK_URL` | none | Erforderlich. Die URL, die Webhook-URL kopieren in Discord liefert. Sie ist als Ganzes das Passwort |
| `HOTLOOP_NOTIFY_DISCORD_WEBHOOK_CRITICAL_ROLE` | none | Eine Rollen-ID, die bei kritischen Alarmen erwähnt wird |
| `HOTLOOP_NOTIFY_DISCORD_WEBHOOK_MIN_PRIORITY` | `high` | Dieselben Werte wie beim Webhook |
| `HOTLOOP_NOTIFY_DISCORD_BOT_ENABLED` | `false` | |
| `HOTLOOP_NOTIFY_DISCORD_BOT_TOKEN` | none | Erforderlich. Das Token des Bots, allein, ohne `Bot ` davor |
| `HOTLOOP_NOTIFY_DISCORD_BOT_CHANNEL` | none | Erforderlich. Die Kanal-ID, in die gepostet wird |
| `HOTLOOP_NOTIFY_DISCORD_BOT_ACK_ROLES` | none | Durch Komma getrennte Rollen-IDs, deren Mitglieder Quittieren drücken dürfen. **Leer heißt niemand** |
| `HOTLOOP_NOTIFY_DISCORD_BOT_SHELVE_ROLES` | none | Dasselbe für Ausblenden. **Leer heißt niemand** |
| `HOTLOOP_NOTIFY_DISCORD_BOT_USERS` | none | `discordUserId=hotloopUser`, durch Komma getrennt: wessen Aktionen unter ihrem HotLoop-Namen erfasst werden |
| `HOTLOOP_NOTIFY_DISCORD_BOT_SHELVE` | `1h` | Wie lange Ausblenden ausblendet. Höchstens `24h` |
| `HOTLOOP_NOTIFY_DISCORD_BOT_CRITICAL_ROLE` | none | Eine Rollen-ID, die bei kritischen Alarmen erwähnt wird |
| `HOTLOOP_NOTIFY_DISCORD_BOT_MIN_PRIORITY` | `high` | Dieselben Werte wie beim Webhook |
| `HOTLOOP_NOTIFY_DISCORD_API_URL` | `https://discord.com/api/v10` | Nur, um die Anfragen des Bots über einen Proxy zu schicken |
| `HOTLOOP_NOTIFY_<CHANNEL>_BURST` / `_REFILL` | je Kanal | Die Ratenbegrenzung; siehe "Ratenbegrenzung und Zusammenfassungen". `<CHANNEL>` ist `WEBHOOK`, `SMTP`, `NTFY`, `GOTIFY`, `DISCORD_WEBHOOK` oder `DISCORD_BOT` |
| `HOTLOOP_PUBLIC_URL` | none | Die Adresse, unter der ein Handy HotLoop erreicht, einschließlich Basispfad. Nötig für Tippen zum Öffnen und die Schaltfläche Quittieren |
| `HOTLOOP_NOTIFY_ACK_SECRET` | erzeugt | Signiert Quittierlinks. Mindestens 32 Zeichen. Nicht gesetzt: einmal erzeugt und in der Datenbank gehalten |
| `HOTLOOP_NOTIFY_ACK_TTL` | `12h` | Wie lange ein Quittierlink funktioniert. Höchstens `168h` |

Im Helm-Chart stehen diese unter `notify.ntfy`, `notify.gotify`, `notify.discordWebhook`, `notify.discordBot`, `notify.ackSecret`, `notify.ackTtl` und dem obersten `publicUrl`. Tokens, Passwörter und die Discord-Webhook-URL kommen in ein Secret, das das Chart verwaltet, oder Sie nennen Ihr eigenes mit `existingSecret`.

## API

| Route | Berechtigung | <span class="sr-only">Details</span> |
|---|---|---|
| `POST /api/notify/test` | `notify.test` | Sendet sofort eine synthetische Testbenachrichtigung über jeden konfigurierten Kanal |
| `POST /api/notify/ack/{token}` | keine; das Token ist die Autorisierung | Quittiert das Alarmvorkommnis, für das das Token ausgestellt wurde. Siehe "Quittierlinks" |
| `GET /api/notify/escalation` | `notify.escalation` | Die Eskalationsrichtlinie, die Kanäle, die ein Schritt nennen darf, und die gerade offenen Ketten. Siehe "Eskalation" |
| `PUT /api/notify/escalation` | `notify.escalation` | Ersetzt die ganze Richtlinie. Wird mit Begründung abgelehnt, wenn ein Schritt niemanden nennt oder einen nicht konfigurierten Kanal |
| `GET /api/diagnostics` | `status.read` | Unter `notify.channels` der Stand jedes Kanals: ob Discord ihn abgelehnt hat (und warum und seit wann) und die Gateway-Verbindung des Discord-Bots |

`notify.escalation` ist genauso nur Administratoren vorbehalten, und auch das Lesen der Richtlinie braucht es, denn die Richtlinie hält die ntfy-Topics von Menschen.

`notify.test` ist nur Administratoren vorbehalten. Der Platzhalter, den die Administratorrolle schon trägt, gewährt es, und es fehlt absichtlich in der Berechtigungsliste der Bedienerrolle. Eine echte externe Nachricht zu senden verbraucht, was immer ein Paging-Anbieter oder SMTP-Relay an Kontingent erlaubt. Das rückt es näher an `fleet.restart` und `fleet.config` als an einen Lesezugriff. Diese beiden sind ebenfalls nur Administratoren vorbehalten, und beide tun jetzt gerade etwas mit der Außenwelt.

Die Antwort meldet das eigene Ergebnis jedes Kanals und nicht ein einziges Bestanden oder Fehlgeschlagen für die Anfrage:

```json
{
  "results": [
    {"channel": "webhook", "success": true},
    {"channel": "smtp", "success": false, "error": "dial smtp server mail.example.com:587: i/o timeout"}
  ]
}
```

## Wogegen es gelaufen ist

HotLoop wurde gegen echte Anlagen und echte Server betrieben, und auf Bare Metal am 2026-11-17.

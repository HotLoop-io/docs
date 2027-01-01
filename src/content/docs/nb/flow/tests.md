---
title: "Tester ved siden av flytene"
description: "Skriv en testfil ved siden av en flyt, kjør den på en simulert klokke, la utrullingen avhenge av den, så forlater ingenting testen."
---

"Ødela endringen min linjen?" blir besvart før utrullingen, av den som gjør endringen, og ikke klokken 3 om natten av den som har vakt. Derfor kan en flyt ha tester. De er YAML som ligger ved siden av flytfilen og går gjennom samme gjennomgang:

```yaml
# line3.test.yaml
flows: line3.json            # relative to this file; flows.json if you leave it out
tests:
  - name: a high reading raises the alarm and nothing else
    inject:
      - node: reading                  # by name or by id
        msg: {topic: line3/temp, payload: 92.5}
    expect:
      - node: over limit?              # the Switch
        port: 1
        msg: {payload: 92.5}
        within: 500ms
      - node: over limit?
        port: 2
        nothing: true
      - node: alarm out                # a Debug: checked on what it received
        msg: {payload: HIGH}

  - name: a negative reading is caught, not alarmed on
    inject:
      - node: reading
        msg: {payload: -4}
    expect:
      - node: errors                   # a Catch node
        error: "out of range"
```

```bash
hotloop-flow test -junit report.xml line3.test.yaml
```

```
--- PASS: a high reading raises the alarm and nothing else (0.00s)
--- PASS: a negative reading is caught, not alarmed on (0.00s)
ok	line3.test.yaml	2 passed, 0 failed, 0 errors (0.00s)
```

Det er den ekte kjøretiden og de ekte nodene, i prosessen, uten server og uten editor. Hver test får sin egen kjøretid, så ingenting en test etterlater i en Delay eller en kontekst, lekker inn i neste.

- **`inject`** legger inn meldinger, i rekkefølge, hver behandlet før neste går inn. En node med en inngang får den der. En kilde som Inject eller MQTT In sender den ut fra sin første utgang som om den hadde laget den selv. En Inject-node uten melding får knappen trykket.
- **`expect`** følger med på utgangen til en node, med porter talt fra 1 slik editoren gjør. En node uten utganger, som en Debug, kontrolleres på det den mottok. En subflyt-instans følges på sine egne utganger, uansett hvor inne i den de kommer fra.
- **`msg`** er det meldingen må inneholde. Hver egenskap du oppgir, må være der med den verdien, helt ned. Alt annet på meldingen ignoreres, så en test om nyttelasten består fortsatt når noen begynner å sette `msg.topic`. **`assert`** er et JSONata-uttrykk som må bli sant, for kontroller en literal ikke kan gjøre. **`error`** er tekst feilen som en Catch-node fanget, må inneholde.
- **`within`** er en frist. En melding som kommer for sent, feiler, og feilen sier hvor sent. **`nothing: true`** og **`count: N`** kontrolleres når flyten har blitt stille, for først da betyr "ingenting kom ut" noe. To forventninger på én port er to meldinger, i den rekkefølgen.

En test slutter så snart alt den venter på har skjedd og flyten ikke har mer å gjøre. `timeout` er 5 sekunder med mindre du sier noe annet, på testens egen klokke, som er neste avsnitt.

En feil sier hva som kom ut i stedet og hvor det avviker:

```
--- FAIL: the alarm says LOW (0.00s)
    expect 1: debug "alarm out" (alarm-out): 1 message(s) received and none matched; the first one differs at msg.payload: wanted "LOW", got "HIGH"
      at 0s: {"payload":"HIGH","topic":"line3/temp"}
```

En test som ikke kan kjøre, er en feil og ikke en bestått. Årsakene er en node den navngir som ikke er i flyten, et navn to noder deler, en port noden ikke har, eller en node i flyten som ikke starter. Det er også en feilstavet nøkkel. `expcet:` avvises når filen leses. En skrivefeil som stille ble hoppet over, ville latt en test stå uten noe å sjekke, og en test uten noe å sjekke består. Utgangsstatus 1 for alt som ikke er alt bestått, og `-junit` skriver rapporten alle CI-systemer leser.

## På testens klokke

Ingen kjører en testsuite som venter ut en Delay på fem minutter, så en test venter ikke. Den holder sin egen klokke og flytter den rett til det neste noe i flyten venter på. Det kan være en Delay som slipper, en Triggers andre melding, en Inject på et intervall eller en crontab, en Join eller Batch som går ut på tid, eller en Link Call som gir opp. Tidtakeren utløses og flyten behandler det den sendte. Først da leter klokken etter det som er neste på tur, i samme rekkefølge de virkelige minuttene ville tatt. Fem minutter Delay er ett steg og omtrent ett millisekund.

```yaml
  - name: a reading at 4m pushes the watchdog's off out to 9m
    clock: 2026-10-05T06:00:00Z     # when the test starts; the real time if you leave it out
    timeout: 20m
    inject:
      - {node: watchdog, msg: {payload: reading}}
      - {node: watchdog, msg: {payload: reading}, at: 4m}   # at: on the test's clock
    expect:
      - {node: watchdog, msg: {payload: "on"}}
      - {node: watchdog, msg: {payload: "off"}, within: 9m}

  - name: and not a moment before
    timeout: 8m59s
    inject:
      - {node: watchdog, msg: {payload: reading}}
      - {node: watchdog, msg: {payload: reading}, at: 4m}
    expect:
      - {node: watchdog, count: 1}  # the "on", and nothing else yet
```

**`at`** legger en injeksjon på et tidspunkt på testens klokke, og alt som forfaller før det skjer først. **`within`** og **`timeout`** kjører også på den klokken. `timeout: 1h` på en flyt med en Inject hvert tiende minutt er seks tikk og noen millisekunder. **`clock`** setter når testen starter, for en flyt som bryr seg om hva klokka er. En crontab som utløses halv sju, utløses når testens klokke sier halv sju. En Function-nodes `Date`, en Injects tidsstempel, en Change-node som setter en dato og en cookies `Expires` leser alle den samme klokken. En flyt som stempler og sammenligner tider, er derfor enig med seg selv under en test.

Suiten beviser hver tidsnode i paletten mot den, til millisekundet. Det dekker Delay i fast, tilfeldig, rate- og tidsstyrt modus, Trigger med forlengelse, Inject på et intervall, én gang ved oppstart og på en crontab, Join- og Batch-tidsavbrudd, og en Link Call som aldri får svar. Alt dette, en times fabrikktid inkludert, kjører på godt under et sekund. Klokken lar CPU-en være i fred, så en flyt som fortsatt er opptatt etter ett minutt virkelig tid, får testen til å feile i stedet for å henge suiten. JSONata `$now()` og `$millis()` leser fortsatt veggklokka.

## Tester fra editoren

Ingen skriver en test for en flyt som virker. De skriver den dagen den slutter å virke, som er en dag for sent. Derfor lager editoren en ut av det flyten nettopp gjorde, med to klikk.

Hver melding i debug-sidefeltet har en **Test**-knapp. Klikk på den, så lager editoren et utkast til en test fra akkurat den meldingen. Den legger inn igjen det som kom inn ved kilden, og forventer det denne Debug-noden viste. Endre hva du vil. En måling med tidsstempel sjekkes bedre med en `assert` enn festet til millisekundet. Klikk **Add to tests**, så havner den i suiten ved siden av flytfilen, til slutt. Det som allerede sto skrevet der, blir nøyaktig som det var, kommentarer inkludert. Et navn suiten allerede har, får et tall på slutten i stedet for å erstatte noe.

Editoren vet hva som kom inn fordi kjøretiden beholder de siste 64 meldingene som kom inn i flyten ved en kilde, og de siste 64 som nådde en Debug-node. Den arkiverer dem under id-en en melding bærer fra node til node. Det er en ring med størrelsesgrense, og en melding over 64 KB beholdes ikke, så den får aldri en pod til å vokse. En melding som er skjøvet ut, eller som en node byttet ut med en ny underveis, kan ikke utkastes. Editoren sier det i stedet for å gjette hva som gikk inn.

**Tests**-panelet kjører suiten mot arbeidskopien, utrullet eller ikke, så du finner det ut før utrullingen. Hver node en bestått test gikk gjennom, får en hake. Hver node en feil gjelder, får et kryss med årsaken ved hover, og et klikk på en feil tar deg til noden. Rediger hva som helst, så forsvinner merkene, fordi de beskriver en flyt som ikke lenger finnes. **Edit** åpner hele suiten som YAML. En utrulling som [porten](#utrullingsporten) avviser, havner i samme panel, med feilene på nodene.

Alt dette kjører i en ekte nettleser mot den ekte binærfilen ved hver pull request.

## Utrullingsporten

Tester på noens laptop beviser flyten de hadde på laptopen. Porten beviser den som rulles ut. Hold suiten på instansen, ved siden av flytfilen den tester. Det betyr `data/flows.test.yaml` ved siden av `data/flows.json`, gjennom `PUT /tests` eller editoren. Slå på `tests.gate`, så kjører hver utrulling suiten mot flytene den er i ferd med å sette på plass. En som ikke består, avvises, med en 422 og hele rapporten:

```
$ hotloop-flow deploy -file flows.json -note "raise the alarm at 95"
1 changed

Tab "Line 3" (t1)
  ~ switch "over limit?" (chk)
      rules[0].v: "80" -> "95"
hotloop-flow: the deploy was refused: 1 of 2 flow tests didn't pass, and the flows already running are untouched; "a high reading raises the alarm and nothing else": expect 1: switch "over limit?" (chk): nothing sent from port 1

--- FAIL: a high reading raises the alarm and nothing else (0.00s)
    expect 1: switch "over limit?" (chk): nothing sent from port 1
    expect 2: switch "over limit?" (chk): expected nothing, and 1 message(s) sent from port 2
      at 0s: {"payload":92.5,"topic":"line3/temp"}
    expect 3: debug "alarm out" (alarm-out): nothing received
--- PASS: a negative reading is caught, not alarmed on (0.00s)
FAIL	flows.test.yaml	1 passed, 1 failed, 0 errors (0.00s)
```

Det er en ekte kjøring, med binærfilen, porten på, suiten fra toppen av denne delen lagret ved siden av flytfilen, og et utrullingstoken.

**Flytene som allerede kjører, merker ingenting.** Porten kjører før en eneste byte er skrevet, så det er ingen endring i flytfilen, ingen endring i legitimasjonen, ingen utrullingspost og ingen omstart. Avslaget havner i revisjonssporet som en `deploy.refused` som sier at testene feilet. Og testene kjører slett ikke i serverprosessen. De kjører i et barn, den samme binærfilen som `hotloop-flow test -stdin`, som får kandidatflytene og suiten over stdin. En test starter hver node i flyten, og noen av dem registrerer seg der hele prosessen deler dem, som en Link In med id-en sin eller en HTTP-rute med stien sin. Kjørt her inne ville kandidatens Link In svare for den som kjører, i det øyeblikket den startet. I et barn rører testen aldri noe linjen bruker. En node som går i panikk på en egen goroutine, tar ned testen og ikke fabrikken, og minnet gis tilbake når barnet avslutter. Testen beviser det på den harde måten. Den avviste kandidaten har samme Link In, og etter avslaget kommer en melding gjennom den kjørende flytens lenke fortsatt frem.

Tre avgjørelser det er verdt å kjenne til. **Det er på som standard.** Uten suite ved siden av flytfilen er det ingenting som kan feile, så utrullingen går gjennom og sier at den ikke ble sjekket. Den dagen noen skriver en suite, kjører hver utrulling den, og `tests.gate: false` ruller ut uten å sjekke. **Tester som ikke kan kjøre, består ikke.** Et barn som ikke starter, eller en kjøring som varer lenger enn `tests.timeout`, avviser utrullingen og sier hvilket. **Tilbakerullinger hopper over porten.** En tilbakerulling er måten noen kommer ut av en dårlig tilstand, tilbake til en som allerede kjørte, og å holde den oppe på dagens tester ville forlenge et avbrudd. Med porten på og ingen suite er det ingenting som kan feile. Utrullingen går gjennom, og loggen sier hvorfor den ikke ble sjekket.

## Kontekst og legitimasjon

Hver test starter med tom kontekst, uansett hva testen før lot være igjen. En teller en test har skjøvet til 42, er ikke der neste starter. En suite der den andre testen bare består hvis den første kjørte først, ville villedet den dagen noen kjører én test alene. Så en test som trenger en teller på 41, sier det, og sier hva konteksten må holde når den er ferdig:

```yaml
  - name: picks up where the line left off
    context:                        # what the test starts with
      global: {limit: 90}
      flow: {Line 3: {count: 41}}   # flow context, by tab label or id
    credentials:                    # by node name or id; never the real ones
      historian: {token: test-token}
      plc api: {password: s3cret}
    inject: [{node: count, msg: {payload: 95}}]
    expect:
      - {node: out, msg: {count: 42}}
      - context:                    # what it holds at the end
          global: {alarm: true}
          flow: {Line 3: {count: 42}}
          node: {count: {last: 95}} # node context, by node name or id
```

`context` i en forventning matches som `msg`, og `null` betyr at nøkkelen ikke må være satt. En feil sier hva omfanget faktisk holder, siden den vanlige årsaken er en skrivefeil: `flow context of "Line 3" (t1): cuont: not set; it holds count`.

En test ser aldri den ekte legitimasjonen. Den kjører med den den navngir, og det er det som gjør en test trygg å committe. Den når en node akkurat som den ekte ville gjort. Passordet til en HTTP-forespørsel dukker opp i `Authorization`-headeren den ville sendt, og en InfluxDB-konfigurasjon som ikke starter uten token, starter med testens. En node som leser et passord fra en montert fil gjennom `ew_credentialFiles`, får testens legitimasjon for det feltet i stedet, fordi en test ikke leser noe fra disken. Den får en tom når testen ikke navngir noen.

Konteksten ligger i minnet under en test, aldri i tilstandsdatabasen. En test leser derfor ingenting de kjørende flytene har latt ligge, og lar ingenting ligge for dem. En fixture er YAML i testen, ikke en fil som later som den er en database.

## Ingenting forlater testen

En test som kjørte MQTT Out-noden din på ekte, ville publisere til fabrikkens megler, og da er det en utrulling og ikke en test. Så under en test får hver node som snakker med verden utenfor prosessen, en stand-in. Det dekker MQTT inn og ut, HTTP inn, respons og forespørsel, PostgreSQL, InfluxDB, TCP og UDP inn, ut og forespørsel, WebSocket inn og ut og lytteren og klienten bak, filnodene, `exec`, `scan` og `netinfo`.

Noden gjør fortsatt hele jobben sin helt frem til ledningen. MQTT Out regner fortsatt ut topic, QoS og bytes. HTTP Request gjengir fortsatt URL-en, bygger kroppen og følger omdirigeringer, og PostgreSQL-noden bygger fortsatt SQL-en og parameterne. Så gir den det til stand-in-en, som registrerer det og svarer med det testen har satt opp. Uten oppsett er svaret ingenting og suksess: ingen rader, en tom 200, en kommando som avsluttet med 0. Kildene (MQTT In, HTTP In, TCP og UDP In, WebSocket In, Watch) abonnerer ikke, lytter ikke og poller ikke, så det som kommer, er det testen injiserer.

```yaml
  - name: the limit comes from the database and the alarm goes to the broker
    inject:
      - node: reading
        msg: {topic: "3", payload: 92.5}
    replies:
      - node: lookup limit                   # a PostgreSQL query
        reply: {rows: [{limit_c: 90}]}
      - node: maintenance api                # an HTTP Request
        reply: {statusCode: 503, payload: {error: down for maintenance}}
      - node: historian                      # InfluxDB, and it's down
        error: connection refused
    expect:
      - node: lookup limit
        sent: {query: "select limit_c from limits where line = $1", params: ["3"]}
      - node: to the plant                   # an MQTT Out
        sent: {topic: line3/alarm, payload: HIGH, qos: 1, retain: true}
      - node: errors
        error: connection refused
```

**`sent`** er det noden ville ha sendt, matchet som `msg`. **`replies`** setter opp det som kommer tilbake. Det første svaret som er listet for en node, besvarer det første kallet og det neste det andre, mens det siste fortsetter å svare, så "den svarte, så sluttet den" er to linjer. **`error`** får kallet til å feile slik det ekte gjør, så veien flyten din tar når historianen er nede, testes før historianen noen gang går ned.

| Node | `sent` | `reply` |
|---|---|---|
| MQTT Out | `topic`, `payload`, `qos`, `retain` | |
| HTTP Request | `method`, `url`, `headers`, `payload` | `statusCode` (200), `headers`, `payload` |
| HTTP Response | `statusCode`, `headers`, `payload` | |
| PostgreSQL | `query`, `params` | `rows` for en spørring, `rowCount` for en insert |
| InfluxDB | `line`, linjeprotokollen | |
| TCP Out, UDP Out | `host`, `port`, `payload` (`session` ved svar) | |
| TCP Request | `host`, `port`, `payload` | `payload`, lest slik noden leser et ekte svar |
| WebSocket Out | `payload` (`session` ved svar) | |
| File | `filename`, `action`, `payload` | |
| File In | `filename` | `payload`, innholdet |
| exec | `command`, `args` | `stdout`, `stderr`, `code` (0) |
| scan | `range`, `ports` | `devices` |
| netinfo | | `interfaces` |

Noen ting hører til boksen og ikke flyten, så en test overlater dem til utrullingen. Det er `exec`-tillatelseslisten, sti- og oppdagelsesomfangene og sertifikatene i en `tls-config`. Ingenting kjører, åpner, undersøker eller ringer under en test, så det er ingenting for dem å gjerde inn eller kryptere. Utrullingen svarer fortsatt for alle sammen på boksen den lander på.

Beviset er en test som peker hver av de nodene mot en TCP-port, en UDP-port og en mappe testen holder. Den kjører en måling gjennom alle og sjekker hva hver av dem ville ha sendt, byte for byte. Så teller den: null tilkoblinger, null datagrammer, ingen filer skrevet, ingenting kjørt. En node som rekker utenfor og ikke har noen stand-in, avvises ved navn før noe kjører. Palett-testen feiler hvis noen legger til en.

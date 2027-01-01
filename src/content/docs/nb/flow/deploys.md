---
title: "Hver utrulling er en journal"
description: "Hvem, når, hvorfor og de eksakte bytene i hver utrulling, sammenlignet node for node i API, CLI og git, med en tilbakerulling som beholder påloggingsdata."
---

«Hva er endret, hvem endret det, sett det tilbake» er det første alle spør om etter at en linje har stoppet. Tre `.bak`-filer svarer ikke på noe av det. De vet ikke hvem, de roterer etter tre lagringer, og den du trenger er alltid den fjerde.

Derfor skriver hver utrulling en uforanderlig post under `data/deployments/`. Posten inneholder hvem som rullet ut, fra hvor, når, merknaden de la igjen og revisjonen den erstattet. Hvem kommer fra tokenet deres, aldri fra noe klienten hevder. Den inneholder også flytfilen byte for byte og legitimasjonen slik den sto etter utrullingen, kryptert nøyaktig som legitimasjonsfilen. Postene er kun tillegg. Loggen beholder de siste 100 som standard (`history.retain`, og 0 beholder alle). Den beskjærer aldri den nyeste, fordi den nyeste er den som kjører.

```bash
curl -s -H "Authorization: Bearer $TOKEN" http://localhost:1880/deployments
curl -s -H "Authorization: Bearer $TOKEN" http://localhost:1880/deployments/42/flows > flows-42.json
```

En merknad følger med utrullingen, som `"note"` i det innpakkede dokumentet (`{"rev": ..., "flows": [...], "note": "..."}`). Den kan også følge med som en `HotLoop-Flow-Deployment-Note`-header. Dokumentformen finnes fordi en nettleser ikke legger noe utenfor Latin-1 i en header. Folk skriver merknader på sitt eget språk.

Den gjør to ting du først ville savnet etter at de hadde bitt deg:

- **En håndredigering oppdages.** Noen kan redigere flytfilen mens prosessen står. Hvis filen på disk ikke er det siste loggen registrerte, registrerer oppstarten en `baseline`-post som sier det. Det samme ved første oppstart med en flytfil som allerede ligger der. Ellers blir en håndredigering i stillhet en fortid ingen skrev ned.
- **En logg som ikke kan skrives stopper ikke linjen.** Flytfilen er allerede lagret da. Å avvise utrullingen ville latt disken og de kjørende flytene være uenige til neste omstart. Utrullingen går videre, og svaret og loggen sier begge, med ord, at denne ikke har noen post.

API-et gir aldri ut påloggingsdataene i en post, kryptert eller ikke. De holdes for én oppgave, å sette dem tilbake, og et historikkendepunkt er ikke en måte å gå av gårde med dem.

## Diffen leses som en gjennomgang

En linjediff av en flytfil er ærlig og ubrukelig. Dra en node tjue piksler, og det er en endring. Endre en terskel, og det er en endring. Den som gjennomgår kan ikke se hvilken av dem som snart stopper en presse. Derfor sammenligner Flow node for node:

```
1 changed, 2 moved

Tab "Line 3" (t1)
  ~ switch "Pressure check" (sw1)
      rules[1].v: "7.5" -> "8.0"
      wire added: port 1 -> change "set alarm" (alarm1)

Moved on the canvas only
  mqtt in "press 01" (in1)
  debug "ok" (ok1)
```

Diffen lister hva som er lagt til, fjernet og endret, egenskap for egenskap med gammel og ny verdi. Den sier også hvilke ledninger som er flyttet, per utgangsport. Den holder **layout adskilt fra logikk**. Å flytte, endre størrelse på eller skjule en etikett er «flyttet på lerretet», aldri en endring, så en opprydding leses som en opprydding. En legitimasjon vises som «satt» eller «endret», aldri med verdien. Redigeringer inne i en underflyt vises på underflyten, og å dra en av portene er også layout.

Samme svar overalt, fra én pakke i motoren:

- `GET /deployments/{from}/diff/{to}` sammenligner to utrullinger.
- `POST /flows/diff` sammenligner det som kjører med et dokument ingen har rullet ut ennå, så du kan se før du trykker Deploy.
- `hotloop-flow diff old.json new.json` kjører på kommandolinjen, med `-json` for et program, og avslutter med 1 når noe er forskjellig, som `diff`.
- **Inne i git.** Gjør det til gits diff-driver for flytfiler. Da skriver `git diff`, `git log -p` og `git show` ut den semantiske diffen i stedet for en JSON-blokk:

  ```bash
  git config diff.hotloop-flow.command 'hotloop-flow diff'
  echo 'flows.json diff=hotloop-flow' >> .gitattributes
  ```

  Eller som difftool: `git config difftool.hotloop-flow.cmd 'hotloop-flow diff "$LOCAL" "$REMOTE"'`, så `git difftool -t hotloop-flow`.

En flyt som sammenlignes med seg selv er ingen endring i det hele tatt, for ethvert dokument parseren godtar.

## Sett det tilbake

```bash
curl -s -X POST -H "Authorization: Bearer $TOKEN" \
  -H "HotLoop-Flow-Deployment-Rev: $CURRENT_REV" \
  -d '{"note":"42 broke the label printer"}' \
  http://localhost:1880/deployments/41/rollback
```

En tilbakerulling ruller ut en gammel post på nytt **som en ny post**. Historikken er kun tillegg, så utrulling 41 røres ikke. Tilbakerullingen er sin egen post som sier «tilbakerulling til utrulling 41», hvem som gjorde det og hvorfor. Flytfilen kommer tilbake byte for byte, så den er den samme revisjonen som da.

**Legitimasjonen kommer også tilbake.** Hver post bærer den slik den sto, så en node du slettet kommer tilbake med meglerpassordet sitt og logger inn. Det er testet mot en ekte Mosquitto som avviser anonyme klienter. Slett abonnenten, rull ut, rull tilbake, og den logger inn igjen og meldinger flyter.

Den avviser på tre måter, før noe skrives. En foreldet `HotLoop-Flow-Deployment-Rev` får samme 409 som en utrulling ville fått, fordi en tilbakerulling i kappløp med noens utrulling fortsatt er et kappløp. En utrulling som oppbevaringen allerede har fjernet gir 404. En post der legitimasjonen ikke kan dekrypteres med den gjeldende legitimasjonshemmeligheten gir 422. Flyter som ikke kan logge inn noe sted ville vært en tilbakerulling som bare ser ut til å ha virket.

## I editoren

**Deploy åpner en gjennomgang i stedet for å rulle ut.** Gjennomgangen viser motorens diff mot det som kjører, tegnet på lerretet og listet med ord, med en boks for merknaden. Grønt er lagt til, gult er endret og blått er bare flyttet. Røde spøkelser sitter der fjernede noder og ledninger var. En fane med noe endret får en prikk. Den andre Deploy-knappen er den som ruller ut, og merknaden går i loggen. Rediger noe mens gjennomgangen er åpen, og den lukkes. En gjennomgang av noe du har endret siden gir et feil bilde av det du er i ferd med å sende.

**Historikkpanelet** lister hver utrulling med hvem, når og merknaden. *Endringer* åpner den utrullingen på et skrivebeskyttet lerret med det den endret tegnet på. Arbeidskopien din ligger under og forblir nøyaktig slik du forlot den. *Rull tilbake* spør hvorfor, advarer deg hvis du er i ferd med å kaste ulagrede redigeringer, og ruller den ut.

**En utrullingskonflikt viser hva den andre personen gjorde.** Det pleide å være en nettleser-`confirm()` som ba deg overskrive deres eller miste din uten å si hva deres var. Nå sier den hvem som rullet ut, når, merknaden deres og endringen deres node for node. Så lar den deg laste inn deres, overskrive med din eller fortsette å redigere.

**Kopier, klipp ut og lim inn fungerer som du forventer, og de snakker flytfilen.** Velg noder og trykk Ctrl+C for å legge den samme JSON-en som alle andre flytverktøy leser på utklippstavlen. Lim den inn i en chat, en sak eller en annen boks. Lim inn legger den der pekeren din er, med nye id-er hver gang, så to ganger liming kolliderer aldri. En ledning til noe du ikke kopierte kuttes i stedet for å peke ut i ingenting. En konfigurasjonsnode som nodene bruker følger med. Hvis den konfigurasjonsnoden allerede finnes i flyten du limer inn i, deler kopien den. Det unngår en ekstra tilkobling til noe som teller dem. Legitimasjon havner aldri på utklippstavlen. Et passord i en limbuffer er slik det ender i en feilrapport.

**Importer og Eksporter** gjør det samme for et utvalg, én flyt eller alt, med en boks å kopiere fra, en Last ned-knapp og en filvelger på vei inn. Søppel får en grunn («id-en a forekommer to ganger», «post 1 har ingen id») og dialogen blir stående. En nodetype som denne kjøretiden ikke har kommer inn grå og stiplet, og importen forteller hvilke. En høylytt rapport slår en node som forsvinner i stillhet.

En skjerm er en del av den filen. HotLoop Glass-skjermene en flyt tegner (`ui_tab`, `ui_group` og widgetene) er noder i flyten. En kundes skjermer følger dermed med flytene deres gjennom Eksporter og Importer. Ingen av dem bor i selve HotLoop Flow.

**Underflyter redigeres på sitt eget lerret.** Trykk *+ underflyt*, så åpnes den med inn- og utgangsportene sine. Koble dem til nodene inni som alt annet. *Underflytegenskaper* setter navnet, fargen, hvor mange utganger den har og egenskapene en instans kan sette. Instanser på flyter følger med når formen endres, og paletten lister hver underflyt så du kan slippe en. Dobbeltklikk på en instans for å gi den sitt eget navn og sin egen verdi for hver egenskap. En underflyt kan ikke plasseres inni seg selv eller inni en som inneholder den. En som fortsatt er i bruk kan ikke slettes. Editoren sier fra i stedet for å la neste utrulling finne det ut.

**Utvalg til underflyt.** Velg noder og trykk *Utvalg til underflyt*. De flyttes inn i en egen underflyt og en instans tar plassen deres. Hver ledning som krysset kanten av utvalget blir en port, så flyten gjør det den gjorde. Den ene veien inn er underflytens enkeltinngang, og hver utgang som gikk et annet sted er en underflytutgang. Hvis utvalget er koblet til to forskjellige noder, sier Flow fra og endrer ingenting, fordi å mate begge fra begge ville vært en annen flyt. Velg en gruppe, så følger den med alt i den. En konfigurasjonsnode som tilhører flyten og som bare utvalget bruker går inn i underflyten sammen med det. Det den peker på går også. En som noe som ble igjen også bruker, blir global i stedet. De to endene deler fortsatt den ene tilkoblingen, så boksen ser aldri en ekstra megler-tilkobling. Miljøvariabler som de flyttede nodene leser (skrevet som env, som `${NAME}` eller `$(NAME)` i en streng, eller `env.get`) og som flyten deklarerer, blir egenskaper på underflyten. De videresendes til flyten, så verdien kommer fortsatt fra der den kom fra, og instansen kan overstyre den. Ctrl+Z angrer alt.

**Flyter.** Dobbeltklikk på en fane, eller trykk *Flytegenskaper*, for å gi den nytt navn eller slette den. Sletting spør først, så tar den med seg hver node på flyten. Den kutter også ledningene og lenkene andre flyter hadde inn til den, så filen ikke peker ut i ingenting. Den tar også de slettede nodene ut av ethvert Catch-, Status- eller Complete-omfang som nevnte dem. En Catch eller Status der hele listen ble slettet beholder sin siste id, fordi en tom liste betyr hele flyten. En node går aldri fra å se på én ting til å se på alt bak ryggen din. Ctrl+Z henter den tilbake til du ruller ut. Den siste flyten kan ikke slettes, fordi en kjøretid uten flyt ikke har noe sted å legge en node.

**Konfigurasjonsnoder** ligger i paletten under *configuration*. De ligger på ingen lerret, så du dobbeltklikker på typen, fyller ut dialogen, og den legges til i listen under *configuration in use*, der et dobbeltklikk redigerer den og krysset sletter den. En som en node fortsatt bruker lar seg ikke slette, og sier hvor mange som bruker den. Dit sender «Add one from the palette first» i en nodes dialog deg.

**Slette en kobling.** Alt-klikk. Et vanlig klikk gjør ingenting, så å streife en kobling mens du velger kan ikke ødelegge en flyt. Ctrl+Z setter den tilbake.

**Varige koblinger.** Dobbeltklikk på en kobling. Kryss av for *Durable*, så tegnes den tykkere og blå, og noden den går ut fra får `ew_durable` i filen. Merket ligger på nodeparet, så det gjelder hver kobling mellom dem. Det er kobling mot kjøretiden, så å merke en starter aldri noden på nytt.

**Grupper.** Ctrl+G pakker inn utvalget og Ctrl+Shift+G løser det opp, mens et dobbeltklikk på tittellinjen gir den navn og farge. Dra en gruppe, så følger alt i den med. Dra en node inn i en, så blir den med, dra den ut, så forlater den gruppen, og grupper kan nøstes. Å slette en gruppe sletter det som er i den, og Ctrl+Z legger alt tilbake.

**Søk** (Ctrl+F, eller knappen) ser i alle flyter og underflyter samtidig. Det dekker navn, typer, id-er og hver innstilling, også en linje midt i en funksjonskropp. Et treff tar deg til riktig fane med noden valgt og midt i visningen. Konfigurasjonsnoder dukker også opp, og treffet deres åpner dialogen, siden de ikke har noen plass på et lerret.

**Feilsøkingsfiltrering.** Begrens sidefeltet til én flyt, til nodene du har valgt, til et ord eller bare til feilene. Det gjelder det som allerede er i loggen så vel som det som kommer etterpå, så innsnevring beholder linjen du så på.

Hver pull request klikker seg gjennom alt dette i en ekte nettleser, mot den ekte binærfilen med editoren innebygd. Det inkluderer hver nodedialog kjøretiden tilbyr. Listen kommer fra `GET /nodes`, så en node som legges til neste måned er med i testen neste måned uten at noen husker å legge den til. Å skrive de testene avdekket to ting som aldri hadde fungert i Chromium: dobbeltklikk på en node for å åpne dialogen og å dra en ledning til en node. Lerretet holder pekeren gjennom hele draget. Hendelsens mål var derfor alltid lerretet, og en ledning sluppet over en node fant aldri noden. Begge er omtrent så pinlige som feil kan bli i en visuell editor. Begge er rettet.

## Flyter som kode

Repoet er stedet flyter gjennomgås, så repoet bør kunne rulle dem ut. Hold flytfilen i git og sett opp diff-driveren ovenfor så pull requesten leses som en gjennomgang. La så sammenslåingen rulle den ut:

```bash
hotloop-flow export -o flows.json          # the live file, byte for byte, to commit
hotloop-flow deploy -file flows.json -note "PR #12: line 3 pressure check"
```

`deploy` skriver ut diffen mot det som kjører, samme tekst som alle andre steder. Så ruller den ut mot revisjonen diffen ble laget fra. Hvis noen ruller ut i mellomtiden, er det en 409 og en rød pipeline, ikke en stille overskriving. `-expect-rev` fester den til revisjonen en gjennomgått plan ble laget mot. `-dry-run` skriver ut diffen og ruller ikke ut noe. En fil uten noe å endre ruller ikke ut noe og legger ikke noe til i historikken. En sammenslåing som ikke rørte flytene lar loggen være ren. En node som ikke starter blir rullet ut og får likevel jobben til å feile, fordi resten av flyten kjører og noen må se på det. `export -deployment 41` henter enhver utrulling ut av historikken.

**En pipeline holder aldri et administratorpassord.** Den får et API-token:

```bash
hotloop-flow token -name ci
```

skriver ut et token, én gang, for hemmelighetslageret til CI/CD-pipelinen din, og hashen som skal gis til kjøretiden: `HOTLOOP_FLOW_DEPLOY_TOKEN_HASH` for et utrullingstoken, eller `auth.tokens` i konfigurasjonsfilen for alt annet. Kjøretiden holder bare hashen, som et passord. Et utrullingstoken kan lese flytene og rulle ut, noe som inkluderer tilbakerulling. Det har ingen innstillinger, ingen inject og ingen editor. Begge kommandoene leser tokenet fra `HOTLOOP_FLOW_TOKEN` (eller `-token-file`) og instansen fra `HOTLOOP_FLOW_URL` (eller `-url`). Et token på kommandolinjen ville havnet i prosesslisten og i hver logg fra CI/CD-pipelinen som gjentar kommandoen. Det havner aldri der. Historikken viser tokenet som utruller, `token:ci`, med merknaden pipelinen sendte.

Påloggingsdata reiser aldri denne veien. De ligger ikke i flytfilen, så en utrulling fra git lar hvert meglerpassord stå akkurat der det var.

## Et git-speil, hvis du vil ha et

Utrullingsloggen ligger på boksen. Et repo er stedet alle andre allerede ser. Det har en nettvisning, blame, sikkerhetskopier og folk som vet hvordan det leses. Pek Flow mot ett, og hver utrulling blir en commit av flytfilen. Committen havner på en gren bare Flow skriver til. Den er **skrevet av den som rullet ut**, på tidspunktet de rullet ut, med merknaden deres som melding:

```yaml
history:
  git:
    url: https://git.plant.example/line3/flows.git
    branch: main              # one nobody else pushes to
    path: flows.json
    emailDomain: plant.example  # service deploys, the commit is from service@plant.example
```

Passordet er et tilgangstoken fra git-serveren. Det går i `HOTLOOP_FLOW_GIT_PASSWORD` fra en Secret og aldri i filen (`HOTLOOP_FLOW_GIT_URL` og `HOTLOOP_FLOW_GIT_USERNAME` fungerer også). En URL med passord i avvises ved oppstart, så URL-en alltid kan logges. Flow tar bare `http://` og `https://`. Bildet har ingen git-binærfil for `file://` og ingen nøkler for `ssh://`, og å nekte å starte slår et speil som feiler ved hver push. Tilbakerullinger og oppstartsbaselines sier hva de er i committen. Hver commit har en `Flow-Deployment: N`-trailer, og slik tar en omstartet prosess, eller en der klonen ble slettet, opp akkurat der repoet sier den kom til, uten duplikat.

**Det holder aldri opp en utrulling.** Pushingen skjer i sin egen goroutine. En git-server som er nede, treg eller nekter pushen koster en utrulling ingenting. Commitene venter i en lokal klon under `data/git-mirror`. De går ut på neste push som virker, forsøkt på nytt hvert minutt. `GET /deployments` sier hvor langt speilet kom og den siste feilen, og `hotloop_flow_git_mirror_behind_deployments` er tallet du bør varsle på. Testet mot gits egen smart-HTTP-server bak grunnleggende autentisering. Tre utrullinger gir tre commits av tre forfattere. En push serveren nekter venter og tar igjen når den slutter å nekte. En utrulling mot en git-server som bruker ti sekunder på å si nei, returnerer på millisekunder.

Det er ren Go (go-git), så binærfilen forblir statisk. Det koster omtrent 3.8 MB binærfil, og derfor er det målt og ikke antatt. Binærfilen var 48,083,106 byte før katalogene.

---
title: "Plugins uten npm"
description: "En plugin er en signert WebAssembly-modul med minnetak, tidsavbrudd og beskrivelsesfil, og den får ingen tilgang til verten med mindre du gir den det."
---

En Node-RED-fellesskapsnode er en npm-pakke. Den trenger Node.js på boksen, og når den er installert, kjører den inne i selve kjøretidens prosess med alt den prosessen kan nå. Flow kjører en annen type plugin. En plugin er en WebAssembly-modul i en sandkasse med et minnetak og en tidsgrense. Den kommer med en beskrivelse som editoren tegner dialogen sin fra, og den er signert. Den får bare tilgang til verten når den ber om det og du innvilger det.

For deg betyr det tre ting. Du leser hele kontrakten til en plugin i én JSON-fil før den kjører. Boksen avviser alt som ikke er signert av en nøkkel du har valgt. Det verste en feilbehaftet plugin gjør, er å la sine egne meldinger feile.

## Hva en plugin er

En mappe under `<data.dir>/plugins/` (eller `plugins.dir`), oppkalt etter pluginen, med tre filer:

```
plugins/
  moving-average/
    plugin.wasm     the module
    plugin.json     the descriptor: name, dialog, capabilities, limits
    plugin.sig      an ed25519 signature over both
```

Hver plugin blir én nodetype, `wasm-<name>`, i Function-delen av paletten. Plugins leses når Flow starter, så å legge til eller endre en er en omstart. Ingenting leses når meldingen behandles.

### Modulen

ABI-en er den i [README](/nb/flow/sandboxes/). `hotloop_flow_process` og `hotloop_flow_alloc` er påkrevd, `hotloop_flow_free` er valgfri, og alt går over som JSON. En guest får `{"msg": {...}, "config": {...}}` og returnerer `{"send": [[msgs for output 0], [msgs for output 1]], "status": {...}, "error": "...", "logs": [...]}`. Guesten får ikke en meldingsegenskap som ikke er vanlig JSON, som svarhåndtaket en HTTP In-node legger ved eller en binær buffer. Noden holder den og legger den tilbake på hver melding guesten sender, med mindre guesten selv har satt den egenskapen. En plugin kan derfor stå mellom en HTTP In og en HTTP Response. `config` er det nodens dialog inneholder. En `error` får meldingen til å feile mot en Catch-node, og det den sendte før det, blir likevel sendt.

Modulen kan importere WASI og, hvis den har oppgitt en kontekstevne, de to kontekstfunksjonene nedenfor. Alt annet den importerer, avvises når pluginen lastes, og avvisningen nevner importen.

### Beskrivelsesfilen

`plugin.json` leses strengt. Et felt Flow ikke kjenner, avvises, så en feilstavet `"capabilites"` blir fanget og blir aldri en plugin som stille ba om ingenting.

| Felt | <span class="sr-only">Detaljer</span> |
|---|---|
| `format` | `1`. Påkrevd. |
| `name` | Små bokstaver, sifre og bindestreker, opptil 40, og starter med en bokstav. Må samsvare med mappenavnet, fordi det er det `plugins.grants` og flytfilen bruker. |
| `version` | Påkrevd. Vises i nodens hjelp og i `GET /plugins`. |
| `label`, `description`, `help` | Paletteetiketten, én linje og Markdown for infofeltet. |
| `inputs`, `outputs` | Innganger må være 1. Utganger 0 til 16, standard 1. |
| `props` | Dialogen. De samme egenskapsdeklarasjonene som de innebygde nodene bruker, med typene `string`, `text`, `number`, `bool`, `select`, `json` og `list`. Legitimasjon, referanser til konfigurasjonsnoder og kodeeditortypene avvises: en plugin har ingenting med dem å gjøre. |
| `capabilities` | Vertstilgangen den ber om. |
| `limits` | `memoryMiB` og `timeoutMs` den vil ha som standard. |

Editoren tegner dialogen fra `props` uten noen kode fra pluginen i nettleseren. Hver plugin-node får også et felt for navn, minnegrense og tidsavbrudd. Disse tre navnene er reservert.

## Grenser, og hvordan en felle ser ut

Hver plugin-node har sitt eget minnetak og sin egen tidsgrense. Pluginens beskrivelse setter standardene, 16 MiB og ett sekund når den ikke sier noe. En node kan endre dem i dialogen sin. `plugins.maxMemoryMiB` (64) og `plugins.maxTimeout` (5s) er det boksen overhodet tillater. En node som ber om mer enn boksen tillater, får deployen til å feile og sier hvilken innstilling som må opp.

En guest som vokser forbi taket sitt, trapper. En guest som fortsatt kjører når tidsgrensen nås, stoppes. Uansett går meldingen til nærmeste Catch-node. Instansen kastes slik at neste melding starter rent, og ingen andre noder berøres. Det Catch-noden ser i `msg.error.message`:

```
plugin hog: wasm guest exceeded its memory limit (calling hotloop_flow_process): wasm error: out of bounds memory access
plugin spin: wasm guest timed out while calling hotloop_flow_process
```

Taket reserveres på forhånd. En node med et tak på 64 MiB regnskapsfører 64 MiB av Go-heapen så lenge instansen finnes, enten guesten rører den eller ikke. Å utvide en buffer ved å kopiere den ville latt verten en kort stund holde flere ganger taket. Testen som beviser det, måler hva ett kall allokerte til sammen (256 MiB for et tak på 256 MiB). Den sjekker også at heapen er tilbake der den startet etter trappen. Sett derfor takene til det en plugin trenger, ikke til det største tallet du kan skrive.

## Evner

Ingen evne, ingen tilgang. Hver enkelt kobles inn når beskrivelsen ber om den og `plugins.grants` gir den til den pluginen ved navn.

| Evne | Hva den gir | Uten den |
|---|---|---|
| `clock` | De virkelige vegg- og monotone klokkene. | Gjesten ser en erstatningsklokke som starter 2022-01-01 og ikke har noe med anleggets å gjøre. |
| `random` | Operativsystemets tilfeldige byte. | Den samme faste sekvensen hver gang. |
| `context.flow` | Lese og skrive flytkonteksten til nodens egen flyt. | Kontekstfunksjonene finnes ikke for den. |
| `context.global` | Lese og skrive den globale konteksten. | Det samme. |

```yaml
plugins:
  trustedKeys: ["ed25519:..."]
  grants:
    stamp: [clock]
    remember: [context.flow]
```

Å be om noe som ikke er innvilget, feiler ikke når meldingen behandles, men ved deploy. Flyten avvises med en 422 før noe er skrevet, flytene som kjører merker ingenting, og meldingen nevner noden og linjen som skal legges til:

```
the deploy was refused because of its plugins: node stamp (n1) is a wasm-stamp: the plugin asks for host access the operator has not granted: clock. Add it to plugins.grants.stamp, or remove the capability from the plugin
```

En tilbakerulling er en deploy, så en tilbakerulling til flyter som bruker en plugin hvis tilgang siden er tatt bort, avvises på samme måte. En plugin som er installert, men ikke innvilget, vises likevel i paletten, med evnene sine i hjelpen.

### Kontekstfunksjonene

En guest som oppgir en kontekstevne, kan importere disse fra modulen `hotloop_flow`. Verdier går over som JSON.

```
context_get(scope i32, keyPtr i32, keyLen i32, outPtr i32, outCap i32) -> i32
context_set(scope i32, keyPtr i32, keyLen i32, valPtr i32, valLen i32) -> i32
```

Omfanget er `0` for flyt og `1` for global. `context_get` returnerer lengden på JSON-en og skriver den når den passer i `outCap`. En guest som får tilbake mer enn den tilbød, prøver på nytt med en større buffer. En nøkkel som ikke finnes, gir `-1`, og `-2` betyr nektet. Nektet dekker et omfang som ikke ble innvilget, en ugyldig nøkkel eller JSON, og et lager som sa nei. En guest kan ikke lese et omfang den ikke har fått, ved å prøve.

## Signering, og å stole på en utgiver

En plugin signeres med en ed25519-nøkkel. Signaturen dekker begge filene, ikke bare modulen, fordi det er i beskrivelsen en plugin ber om tilgang. Signeres bare modulen, kan alle med skrivetilgang til mappen legge til en evne i en signert plugin. Den signerte meldingen er:

```
hotloop-flow-plugin-v1
module sha256 <hex of plugin.wasm>
descriptor sha256 <hex of plugin.json>
```

Ingenting slås opp når en plugin lastes: ikke nettverk, ikke åpenhetslogg, ikke sertifikatkjede. Sjekken er signaturen, nøkkelen den nevner og nøkkellisten din. Det er et bevisst valg for en boks på et anleggsnett som kan mangle vei ut. Det betyr også at det ikke finnes noen tilbakekallingstjeneste, så å tilbakekalle en nøkkel er å fjerne den fra `plugins.trustedKeys` og starte på nytt.

### Som utgiver

```bash
hotloop-flow plugin keygen -out acme            # acme.key (private) and acme.pub
hotloop-flow plugin sign -key acme.key plugins/moving-average
hotloop-flow plugin verify -trust acme.pub plugins/moving-average
```

`keygen` skriver en privat PKCS #8-nøkkel og en offentlig PKIX-nøkkel som PEM, de samme filene som `openssl genpkey -algorithm ed25519` og `openssl pkey -pubout` lager. Den nekter å overskrive noen av dem, og skriver ut nøkkel-id-en og enlinjeformen av den offentlige nøkkelen. Hold den private nøkkelen utenfor git. Ingen nøkkel committes.

### Som operatør

På Helm-chartet er disse `plugins.trustedKeys`, `plugins.grants` og `plugins.volume`, i [Utrulling av Flow](/nb/flow/deploying/).

Du stoler på en utgiver ved å legge den offentlige nøkkelen deres i `plugins.trustedKeys`, eller i `HOTLOOP_FLOW_PLUGIN_TRUSTED_KEYS`, kommaseparert. Hver oppføring er linjen `ed25519:<base64>`, en offentlig PEM-nøkkel eller stien til en fil som inneholder en. Stien er måten en montert Secret eller ConfigMap kommer inn på:

```yaml
plugins:
  trustedKeys:
    - ed25519:/iYdLE7lAGb2YFglPYjhoPItgdiQ9xEPVMqQNrD8Hqg=
    - /etc/hotloop-flow/keys/acme.pub
```

Uten pålitelige nøkler avvises hver plugin. En nøkkel som ikke lar seg tolke, er en oppstartsfeil. Tillit gis per nøkkel og ikke per plugin, så å stole på en utgiver er å stole på alt de signerer. Hva en plugin så kan bruke, er en egen beslutning, tatt ved navn i `plugins.grants`.

## Når den avviser

En plugin som ikke lastes, logges ved oppstart og listes med årsaken i `GET /plugins`. Den mangler i paletten, og den nevnes i avvisningen når en flyt som bruker den, deployes. En dårlig plugin stopper aldri resten av Flow fra å starte. `hotloop-flow plugin verify` kjører de samme sjekkene, så en utgiver ser det en operatør ville sett.

| Hva som er galt | Hva den sier |
|---|---|
| Ingen `plugin.sig` | `unsigned: plugin.sig is missing` |
| Modul eller beskrivelsesfil endret etter signering | `signature does not match: plugin.wasm or plugin.json was changed after it was signed with key <id>, or the signature is damaged` |
| Signert av en nøkkel du ikke stoler på | `signing key is not trusted: it was signed with key <id>, which is not in plugins.trustedKeys` |
| Ingen nøkler konfigurert i det hele tatt | `signing key is not trusted: no trusted keys are configured, so no plugin can load (plugins.trustedKeys)` |
| Skadet signaturfil | `signature file is malformed: ...` |
| Beskrivelsesfil med ukjent felt, feil type eller feil evne | `plugin.json is not valid: ...` med feltnavnet |
| Modulen importerer noe verten ikke tilbyr | `the module is not usable: guest imports env.reach_out, which the host does not provide` |
| Modulen bruker kontekstfunksjonene uten å oppgi en evne | `the module is not usable: guest imports hotloop_flow.context_set but was not given a context capability` |
| Mappenavn og `name` er forskjellige | `the directory is called "x" and plugin.json says the plugin is "y"; they have to match` |

Signaturen sjekkes før beskrivelsen tolkes og før modulen kompileres, så usignert kode kompileres aldri.

## De to eksemplene

* `moving-average` er Rust. Den tar gjennomsnittet av en måling over de siste N meldingene og holder vinduet sitt i eget minne. Den ber ikke om noe. `cargo build --locked --release --target wasm32-wasip1`, deretter er `plugin.wasm` den `moving_average.wasm` som bygges.
* `stamp` er TinyGo. Den legger tiden til hver melding, så den ber om `clock`. Den bygges med TinyGos egen container, med Podman: `podman run --rm -v "$PWD/stamp:/src:ro" -v "$PWD/out:/out" -w /src docker.io/tinygo/tinygo:0.43.0 tinygo build -target=wasip1 -buildmode=c-shared -o /out/plugin.wasm .`

Den tukler med en og sjekker at den avvises, og den feiler hvis testene som laster dem, ble hoppet over.

Flow er et Go-hus. Verten, signeringen, CLI-en og hver test er Go, og TinyGo-eksemplet er Go. Rust-eksemplet finnes fordi et pluginformat som bare fungerte for ett språk, ikke ville vært et pluginformat. Rust er også det et signalbehandlingsbibliotek som regel allerede er skrevet i. Det er den skrevne grunnen til det ene eksemplet som ikke er Go. Crate-ene det bygges med, er `serde` og `serde_json`, begge med tillatende lisens. De kompileres inn i eksempelmodulen og ikke inn i Flow.

## Plugins i praksis

* Plugins er kjørt på bare metal (2026-11-17).
* På Kubernetes kommer plugin-filene inn gjennom `plugins.volume`, hvilken som helst volumkilde. Et ConfigMap rommer en plugin opp til grensen på 1 MiB, så en plugin på størrelse med TinyGo-eksemplet trenger en claim.
* Et plugin har ingen nettverkskapasitet: det kan ikke sende en forespørsel.
* Flow-tester kjører plugins på ekte, i samme barneprosess som alle andre noder. En plugins evner er de samme som utrullingen ville gitt den.
* `hotloop-flow test` kjørt for hånd fra et skall laster ikke plugins. Utrullingsporten og editorens testkjøringer gjør det.

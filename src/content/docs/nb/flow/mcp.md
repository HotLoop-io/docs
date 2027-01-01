---
title: "MCP, i begge retninger"
description: "En agent kan kalle en flyt som verktøy, og en flyt kan kalle et verktøy på hvilken som helst MCP-server, med tre noder og én konfigurasjonsnode."
---

En agent som snakker Model Context Protocol kan kalle en flyt som et verktøy. En flyt kan også kalle et verktøy på en hvilken som helst MCP-server, også HotLoops egen. Tre noder og én konfigurasjonsnode gjør det. `mcp tool` og `mcp result` tilbyr en flyt, og `mcp client` på en `hotloop-flow-mcp-server`-tilkobling kaller utover. Hvis du bare kobler sensorer til dashbord, kan du hoppe over alt dette. En flyt som ikke bruker noen av disse nodene, gjør aldri et MCP-kall, og de eneste verktøyene Flow tilbyr selv, er de som leser og endrer flytene ([nedenfor](#flows-egne-verktøy)).

Protokollen er Go-SDK-ens (`github.com/modelcontextprotocol/go-sdk` v1.8.0, med åpen lisens og noen filer fortsatt under MIT mens prosjektet fullfører relisensieringen). MCP-prosjektet vedlikeholder den. Den snakker den gjeldende revisjonen av spesifikasjonen, 2026-07-28, som ikke har noe håndtrykk og bærer versjonen på hver forespørsel. Håndtrykk-revisjonene til og med 2025-11-25 fungerer på samme endepunkt. En klient får den den åpner med, så ingenting må konfigureres.

## Flyter som verktøy

En `mcp tool`-node deklarerer et verktøy med et navn, en beskrivelse til modellen som leser den, og et inndataskjema. Mens flyten er utrullet, tilbyr Flow det på `/mcp` (under admin-roten, hvis du har flyttet den). Et kall blir en melding ut av noden. `msg.payload` er argumentene til kallet og `msg.topic` er verktøynavnet. `msg.mcp` inneholder `tool`, `caller` og `callId`. En `mcp result`-node lenger ned sender svaret tilbake, slik `http response` svarer `http in`. Alt imellom er en flyt som alle andre.

```json
[
  {"id": "t1", "type": "tab", "label": "Line"},
  {"id": "tool", "type": "mcp tool", "z": "t1", "toolName": "line_status",
   "description": "Status of a production line: its state and speed.",
   "schema": "{\"type\":\"object\",\"properties\":{\"line\":{\"type\":\"string\",\"enum\":[\"L1\",\"L2\",\"L3\"]}},\"required\":[\"line\"],\"additionalProperties\":false}",
   "x": 100, "y": 100, "wires": [["status"]]},
  {"id": "status", "type": "function", "z": "t1", "name": "status", "outputs": 1,
   "func": "msg.payload = {line: msg.payload.line, state: 'running', askedBy: msg.mcp.caller};\nreturn msg;",
   "x": 300, "y": 100, "wires": [["answer"]]},
  {"id": "answer", "type": "mcp result", "z": "t1", "x": 500, "y": 100, "wires": []}
]
```

**Skjemaet sjekkes før flyten kjører.** Det er JSON Schema, lest slik `json`-noden leser det. Utkastet er 2020-12 med mindre skjemaet nevner et annet, og en `$ref` til en annen URL er en feil. Et ugyldig skjema, en rot som ikke er et objekt, et verktøynavn MCP ikke tillater, eller to noder som tilbyr samme navn, får utrullingen av den noden til å feile. Utrullingen oppgir årsaken. Et kall med argumenter som ikke passer, besvares som en verktøyfeil som nevner det feile feltet, `arguments.line: value must be one of "L1", "L2", "L3"`. Modellen kan rette det og prøve igjen, og flyten ser aldri det feile kallet. En objektnyttelast går tilbake som objekt og som JSON-tekst, og tekst går tilbake som tekst. En `mcp result` som mates av en Catch-node, eller med "The work failed" avkrysset, svarer som en verktøyfeil med feilens egne ord. Et kall ingenting svarer på, får beskjed om det etter svartidsavbruddet, 30 sekunder med mindre du setter noe annet. Feilen går til en Catch-node. En ny utrulling venter på kall som pågår.

**En agent er en oppringer som alle andre.** `/mcp` tar de samme tokenene som admin-API-et, et økttoken eller et API-token. Hvert kall har en oppringer. Ingen token gir 401, et token Flow ikke kjenner gir 401, og et token uten tillatelsen `mcp.call` gir 403, alt før protokollen ser forespørselen. En instans som kjører med `HOTLOOP_FLOW_INSECURE`, svarer 403 på hver `/mcp`-forespørsel, fordi et verktøykall trenger en oppringer å skrive i revisjonssporet. Et token for en agent er et token som alle andre:

```yaml
auth:
  tokens:
    - name: agent
      hash: sha256:...          # from: hotloop-flow token -name agent
      permissions: ["mcp.call"]
      rateLimit: {calls: 60, per: 1m}   # optional; no rateLimit, no limit
```

Kallet kjører med rettighetene til den identiteten, så hver oppringer trenger `mcp.call` (eller `mcp.*`, eller `*`). Legg en annen tillatelse i "Extra permission"-feltet til et verktøy, for eksempel `mcp.line3`. Da trenger oppringeren også den, og ser ikke verktøyet i listen uten den. To agenter kan dele en Flow og se ulike verktøy.

**Et token kan begrenses til et fast antall kall.** `rateLimit` på et API-token i `auth.tokens` er `calls` i et vindu, `per`, og vinduet er ett minutt hvis du utelater det. Vinduet starter med tokenets første kall. Et kall over tallet avvises til vinduet er slutt, og så begynner tellingen på nytt. Et avvist kall når aldri flyten. Det besvares som en verktøyfeil som sier hvor mange sekunder du må vente, så en agent i en løkke får beskjed om å gå saktere med ord den leser. Spesifikasjonen navngir ingen feil for dette, så Flow bruker verktøyfeilen den allerede definerer for et kall som ikke kan gjøres. Et token uten `rateLimit` blir aldri strupet, og et økttoken er heller ikke begrenset, fordi det tilhører en person. Hvert token teller for seg, og tellingen ligger i minnet, så en omstart begynner på nytt. Et avslag er en `mcp.refused`-rad med årsaken `rate limit exceeded`, så en flom vises også i revisjonssporet.

**Hvert kall står i revisjonssporet, under oppringerens navn.** `mcp.call` skrives før flyten kjører, med verktøyet, noden og en kall-id. `mcp.result` følger, med utfallet og millisekundene. `mcp.refused` registrerer et feil token, et token som mangler tillatelsen, et verktøy det ikke kan kalle, eller argumenter som ikke passet. Selve argumentene skrives aldri. En forespørsel uten token i det hele tatt skrives heller ikke, fordi det ikke er noen i den andre enden å navngi. `GET /audit?event=mcp.` leser alt, og `?user=token:agent` avgrenser til én agent.

Prøv det med MCP-prosjektets egen inspektør, som ikke trenger noe fra Flow:

```bash
npx @modelcontextprotocol/inspector@2.12.0 --cli http://localhost:1880/mcp \
  --transport http --header "Authorization: Bearer $TOKEN" \
  --method tools/call --tool-name line_status --tool-arg line=L3
```

En flowtest legger meldingen et kall ville ha laget, der `mcp tool`-noden sitter. `mcp result` gir testen det den ville ha svart som `{isError, text, structuredContent}`, så flyten testes uten server.

## Flows egne verktøy

En agent må også kunne se og endre flytene, så Flow tilbyr 45 egne verktøy på samme `/mcp`, ved siden av flytenes verktøy. De leser og de skriver. Sju handler om flytene, i tabellen nedenfor, mens resten er de andre rutene i admin-API-et. De dekker innstillingene, paletten, revisjonssporet, utrullingsdetaljer og differ, eksporten, flowtestene, meldingssporene, kjøretidens tall og tilbakestilling av en andre faktor. De dekker også diagrammene og instrumentene: list og les et diagram, kjør og stopp det, styr feilsøkeren dens, sett en kontroll på panelet og slå et instruments skrivinger av og på. MCP-siden har hvert verktøy, ruten og tillatelsen, og de få rutene som ikke er verktøy og hvorfor.

| Verktøy | Gjør | Tillatelse |
|---|---|---|
| `list_flows` | hver fane og underflyt: id, etikett, deaktivert, antall noder og revisjonen | `flows.read` |
| `get_flows` | hele det distribuerte settet slik editoren leser det, med revisjonen | `flows.read` |
| `get_flow` | én fane eller underflyt med nodene sine, etter id | `flows.read` |
| `deploy_flows` | **deploy**: erstatter hele settet, med revisjonen du leste og et notat | `flows.write` |
| `list_deployments` | distribusjonshistorikken, nyeste først | `flows.read` |
| `rollback_deployment` | **roll back** til en tidligere distribusjon, som en ny | `flows.write` |
| `inject_node` | **press** på en inject-node, med en melding du lager selv | `inject.write` |

Ingen av dem er en andre implementasjon. Hver kjører admin-API-ets eget håndteringsprogram for samme jobb, som oppringeren endepunktet autentiserte. En utrulling møter derfor alt en utrulling fra editoren møter. Dokumentet må kunne tolkes, og revisjonen må være den gjeldende (en tom overskriver). Ledninger som er uenige om hva som reiser på dem, avvises, plugins som ikke er tillatt, avvises, og flowtester som feiler, avviser utrullingen, hver med rutens egne ord. Utrullingshistorikken registrerer oppringeren og notatet. Revisjonssporet har `deploy`- eller `inject`-raden under oppringerens navn, ved siden av radene `mcp.call` og `mcp.result` som hvert verktøykall etterlater. En oppringer trenger `mcp.call` og verktøyets egen tillatelse, og et verktøy den ikke kan kalle, står ikke i listen. Verktøyene består gjennom en utrulling, som bare fjerner flytenes verktøy. En flyt kan ikke tilby noen av navnene deres.

`deploy_flows` erstatter hele settet, så en agent leser `get_flows` først. Den sender settet tilbake endret, med `rev` den fikk.

## Kalle verktøy på andre servere

En `mcp client`-node kaller et verktøy når en melding kommer, på en `hotloop-flow-mcp-server`-tilkobling. Tilkoblingen holder serverens MCP-adresse, et bearer-token hvis den krever det, og et tidsavbrudd. Verktøyet og argumentene er typede inndata, så begge kan komme fra meldingen. `msg.payload` er verktøyets strukturerte svar når det har ett, teksten når alt det sa var tekst, og innholdet slik det kom når det var noe annet. `msg.mcp` har serveren, verktøyet og hele svaret. Den andre operasjonen, "List the tools", legger hvert verktøy serveren har i `msg.payload`, med beskrivelse og inndataskjema.

Et verktøy som melder en feil, utløser en med serverens ord, så en Catch-node ser det modellen ville ha sett. **Et kall sendes aldri to ganger.** Et verktøy kan flytte utstyr, og en brutt forbindelse sier ikke om serveren kjørte det. Feilen sier at forbindelsen feilet, og neste melding kobler til igjen. Tokenet går til adressen du oppga og ingen andre steder, så en omdirigering følges ikke og en feil gjentar aldri tokenet. Tilkoblingen stoler på systemets sertifikatrøtter og ingenting annet.

For HotLoop er det adressen til dens `/mcp` og `mcp-token` fra release-Secret-en. Alle verktøyene i HotLoops MCP-dokumentasjon er der:

```json
{"id": "plant", "type": "mcp client", "z": "t1", "server": "hotloop",
 "tool": "get_plant_status", "toolType": "str", "arguments": "{}", "argumentsType": "json",
 "x": 300, "y": 100, "wires": [["use"]]}
```

HotLoop ser kallet som en MCP-klients, under sine egne regler. MCP leser og skriver gjennom samme port som alle andre. En `write_tag` til et bevæpnet tag innenfor område går gjennom når HotLoops egne skrivinger er slått på. En som HotLoop avviser, for eksempel et tag ingen har markert som skrivbart, kommer tilbake som nodens feil med HotLoops ord. For å skrive gjennom HotLoops port fra en flyt uten MCP bruker du HotLoop-nodene ovenfor.

## Hva den ble testet mot

**Serveren** er testet med Go-SDK-ens egen klient over ekte HTTP, i begge epoker. Testene dekker liste, kall, avviste argumenter, en avvist tillatelse, et avvist token, revisjonsradene og et verktøy som forsvinner når noden stopper. De kjører også hele admin-serveren foran, med ekte API- og økttokener og revisjonsloggen på disk. MCP-prosjektets Inspector CLI 2.12.0 listet verktøyene til en kjørende Flow og kalte dem. Flow avviste den uten token og med et oppdiktet. `mcp client`-noden ble kjørt mot en ekte HotLoop 4.18.10 (det publiserte IoT-bildet). Den listet alle 27 verktøyene, kalte `get_plant_status`, `list_devices` og `get_states`, og brukte svarene. HotLoop avviste den med feil token og uten, og ga sin egen feil for et verktøy som ikke finnes og for en skriving MCP ikke har lov til å gjøre. Et Flow-verktøy kalt av Inspector kjørte en flyt som kalte HotLoops MCP og svarte med det den sa.

Et bearer-token er veien inn, i begge retninger. HotLoop 4.18.10 snakker håndtrykk-revisjonene, så noden møter det slik. En håndtrykk-server som glemmer en økt, som etter en omstart, får det første kallet etterpå til å feile, én gang. Det neste kobler til igjen. Hastighetsbegrensning gjelder per API-token og begynner når du setter den. Et token uten `rateLimit` begrenses av køene, som allerede har et tak, og av forespørselsstørrelsen, 4 MiB.

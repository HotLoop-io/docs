---
title: "Hurtigstart: Flow på port 1880"
description: "Bygg eller kjør HotLoop Flow, sett adminkontoen og legitimasjonshemmeligheten den trenger, og åpne redigeringsvinduet på port 1880."
---

Få Flow til å tilby redigeringsvinduet på port 1880, med adminkontoen og legitimasjonshemmeligheten det trenger for å starte. Bygg det fra kildekoden:

```bash
cd web && npm install && npm run build && cd ..
go build -o hotloop-flow ./cmd/hotloop-flow

export HOTLOOP_FLOW_DATA_DIR=./data
export HOTLOOP_FLOW_ADMIN_USER=admin
export HOTLOOP_FLOW_ADMIN_PASSWORD_HASH="$(./hotloop-flow hash-password -password 'something-long')"
export HOTLOOP_FLOW_CREDENTIAL_SECRET="$(openssl rand -hex 32)"

./hotloop-flow
```

Bygg redigeringsvinduet først. Pakken bygges inn med `go:embed`, så et Go-bygg lykkes først når pakken finnes. Hver binær som kommer ut, har redigeringsvinduet inni seg.

Eller kjør det publiserte avbildet og hopp over byggingen:

```bash
podman run --rm -p 1880:1880 -v hotloop-flow-data:/data \
  -e HOTLOOP_FLOW_ADMIN_USER=admin \
  -e HOTLOOP_FLOW_ADMIN_PASSWORD_HASH='<bcrypt hash>' \
  -e HOTLOOP_FLOW_CREDENTIAL_SECRET="$(openssl rand -hex 32)" \
  ghcr.io/hotloop-io/hotloop-flow:2.23.2
```

Lag hashen med `podman run --rm ghcr.io/hotloop-io/hotloop-flow:2.23.2 hash-password -password 'something-long'`. Avbildet er distroless og kjører uten root, uten skall inni. Det finnes ingenting å gjøre `exec` i og ingenting å bevege seg videre fra.

Åpne <http://localhost:1880> for å bygge flyten i redigeringsvinduet. Eller legg en `flows.json` i datakatalogen og start på nytt. Redigeringsvinduet er Astro med Svelte-øyer over et lerret av rent TypeScript og innebygd SVG. Det bygges til statiske filer inne i binærfilen, så det virker på en boks uten internett. Lest fra `web/dist/_astro` etter `npm run build` er størrelsen:

- JS: 62.5 kB gzippet, 190.7 kB minifisert
- CSS: 6.8 kB gzippet, 30.1 kB minifisert

## Hver kommando binærfilen kjører

| Kommando | Hva den gjør |
|---|---|
| `hotloop-flow` | Serverer kjøretiden, admin-API-et og editoren. Standarden. |
| `hotloop-flow -config <path>` | Det samme, fra en YAML-fil. Leser også `HOTLOOP_FLOW_CONFIG`. |
| `hotloop-flow hash-password` | bcrypt-hash for et passord. Tar `-password` eller `HOTLOOP_FLOW_PASSWORD`. Avviser alt under 8 tegn. |
| `hotloop-flow import <flows.json>` | Forteller hva som ville skjedd før du ruller den ut. |
| `hotloop-flow diff <old> <new>` | Diff node for node av to flytfiler. Også gits diff-driver og difftool. |
| `hotloop-flow plugin keygen`, `sign`, `verify` | Lager en utgivernøkkel, signerer en [plugin](/nb/flow/plugins/) og kjører hver sjekk en server gjør når den laster en, og sier hvorfor den ville avvist den. |
| `hotloop-flow test <tests.yaml>` | Kjører [flytester](/nb/flow/tests/) i prosessen. `-junit` for CI/CD. |
| `hotloop-flow deploy -file <flows.json>` | Viser diffen mot en kjørende instans og ruller så ut med et notat. For CI/CD. |
| `hotloop-flow export` | Den kjørende flytfilen, byte for byte, eller `-deployment N` fra historikken. |
| `hotloop-flow token` | Et nytt API-token og hashen som skal konfigureres for det. |
| `hotloop-flow bench` | Referansetestoppsettet som ga [tallene](/nb/flow/overview/#tallene). |
| `hotloop-flow version` | Versjonen. |

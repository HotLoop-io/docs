---
title: "Veikart for Flow"
description: "Hva Flow tilbyr i dag, fra historikk og tilbakerulling til varm standby og FlowLab, og hva det gjør videre."
---

Flow kabler anlegget og lar deg gjennomgå det som kode. Hver utrulling sammenlignes, testes og er ett klikk fra tilbakerulling. Når noe går galt klokka 3 om natten, ser du nøyaktig hvilken vei en melding tok og hvordan den så ut i hvert hopp. Den kjører i én statisk binærfil som er liten nok for en ARM-boks, og leser din eksisterende `flows.json` uendret.

Alt under Klart i dag er i Flow i dag. Neste er hva hvert punkt kommer til å gjøre når det kommer.

## Klart i dag

- **Historikk, sammenligning og tilbakerulling.** Hver utrulling er en post du kan sammenligne og rulle tilbake til, med MFA og revisjonslogg fra første utgivelse.
- **Flytester ved siden av flytene.** En flyt kommer med testene som beviser den, og hver utrulling kjører dem.
- **Meldingssporing og avspilling.** Klikk på en feilsøkingsmelding, se hvor den gikk og hvordan den så ut i hvert hopp, og spill den av i et utkast.
- **Varig tilstand.** Varige ledninger som overlever et kill, et kontekstlager i SQLite uten cgo og tall målt på en ekte rimelig ARM-boks: minne, starttid og vedvarende gjennomstrømning.
- **Anleggsgulvet.** Instrumentøkter over rå sockets og seriell, analysenoder, underdiagrammer, avspilling av en ferdig kjøring, en varig `postgres out` og stasjonspush, som sender én flytfil til hver Flow-installasjon en leietaker kjører i EmberNet.
- **Plugins uten npm.** Signerte plugins lastes bare når de er signert.
- **Typede ledninger og agenttilgang.** Flyter som agentverktøy, med MCP begge veier.
- **Editoren, skrevet på nytt.** En ny editor i Astro og FlowLab for diagrammer, testbenker og dataloggere.
- **Varm standby.** Aktiv og standby på en lease med et fencing-nummer, så en standby holder tilbake skrivingene til den tar over, og utstyret aldri hører fra to skrivere.
- **Eksisterende flyter, uendret.** En `flows.json` lastes og lagres byte for byte.

## Neste

- **Tall for mindre, rimelige ARM-bokser.** Minne, starttid, gjennomstrømning og SD-kortskrivinger per time, publisert ved siden av resultatene for den første boksen.
- **NI-datainnsamling.** Datainnsamlingsklienten kjørt mot NIs egen server og en enhet.
- **En dag på en rimelig ARM-boks.** En dagslang kjøring på en rimelig ARM-boks, publisert med tallene.

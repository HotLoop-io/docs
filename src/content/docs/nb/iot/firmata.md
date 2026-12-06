---
title: "Arduino inn og ut"
description: "Koble til en Arduino, så blir pinnene tagger. Les en bryter, styr et relé, dimm en LED, drei en servo eller les I2C, over USB eller TCP."
---

En Arduino på en USB-kabel blir en del av anlegget. Last StandardFirmata-skissen som følger med Arduino IDE. Legg kortet til i HotLoop, så er pinnene tagger. Les en bryter, styr et relé, dimm en LED, drei en servo eller les en sensor på I2C-bussen. Ingenting kjører på verten annet enn HotLoop.

Det fungerer med Arduino Uno og alle andre kort som kjører en Firmata-firmware. Koble til over USB-seriell eller over en TCP-socket for kort på nettverk.

## Legg til et kort

1. Legg StandardFirmata på kortet (Fil, Eksempler, Firmata, StandardFirmata).
2. Legg til en enhet med protokollen `firmata`. Adressen er serieporten, som `/dev/ttyACM0` eller `serial:/dev/ttyUSB0`. For et kort på nettverket bruker du `host:port`.
3. Alternativene, alle valgfrie: `{"baudRate":57600,"samplingMs":19,"bootWaitMs":5000}`. 57600 er hastigheten til StandardFirmata. Nyere skisser bruker 115200. `bootWaitMs` er hvor lenge man venter på et kort som starter på nytt når porten åpnes.

HotLoop spør kortet hva det har. Det lager en skrivebeskyttet tagg for hver digitale pinne (`D2`, `D3`, ... slik kortet nummererer dem). Det lager også en for hver analoge inngang (`A0` til `A5` på en Uno). Pinne 0 og 1 er seriell linje og lates være.

## Pinner

| Adresse | Hva det er |
|---|---|
| `D13` | en digital pinne: en inngang til en person gir den skrivetilgang og skriver, deretter en utgang |
| `D2:in`, `D2:pullup` | en inngang, med pull-up slått på når det bes om |
| `D13:out` | en utgang fra start, som beholder verdien sin etter en gjenoppkobling |
| `D9:pwm` | en PWM-utgang, fra 0 til pinnens toppverdi (255 på en Uno) |
| `D10:servo` | en servo, 0 til 180 grader |
| `A0` | en analog inngang, råavlesningen (0 til 1023 på en Uno); skaleringen i taggen gjør den om til volt eller grader |
| `I2C:0x48:0x00:2` | 2 byte fra register 0 i I2C-enheten på 0x48, som ett tall |

I2C-skriving sender registeret og verdien som så mange byte. Gi `I2C:0x40:0x01:1` skrivetilgang og skriv 126 for å sette register 1 til 0x7E. La registeret utgå (`I2C:0x48::2`) for en enhet som ikke har noe. En enhet som ikke svarer gir dårlig kvalitet med adressen i årsaken, aldri et gammelt tall.

## Alltid ærlig

En digital inngang melder bare når den endrer seg, så en rolig pinne og et dødt kort ser like ut. HotLoop spør kortet om protokollversjonen ved hver polling. Kortet svarer alltid, så et kort som er borte vises som borte innen én polling. Et kort som starter på nytt av seg selv blir oppdaget (det melder firmwaren uten å bli spurt), og HotLoop setter opp alle pinnene på nytt.

Hver skriving går gjennom Safe writes som alle andre, og en pinne du ikke har gitt skrivetilgang blir aldri styrt.

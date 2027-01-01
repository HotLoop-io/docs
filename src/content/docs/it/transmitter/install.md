---
title: "Installare HotLoop Transmitter"
description: "Installa la libreria nel repository di librerie CODESYS, aggiungila al progetto e risolvi qualsiasi errore di blocco con la tabella."
---

Ti servono CODESYS 3.5 SP22 o successivo e un runtime il cui target abbia i componenti SysSocket e SysTimeRtc. I runtime CODESYS Control per Linux SL hanno entrambi. SysTimeRtc è una novità della 1.1.0 e fornisce il timestamp.

## Installa tutto in un colpo con CODESYS Installer

Dalla 1.1.0 il rilascio include anche `HotLoopTransmitter-1.3.0.package`, che trovi su https://hotloop.io/hotloop-transmitter/1.3.0/HotLoopTransmitter-1.3.0.package. Installalo con CODESYS Installer nell'IDE: Tools, CODESYS Installer, oppure salta la finestra e usa la riga di comando, `PackageManagerCLI.exe --profile="<your profile>" --install=<file>.package --targetProfiles="<your profile>"`. L'Installer mette la libreria nel repository di quel profilo, sotto la società HotLoop, così passi al punto 3. Le due strade danno la stessa libreria, perché il pacchetto è il file `.library` dentro uno ZIP che l'Installer legge.

## Installa dal file della libreria, passo dopo passo

1. Scarichi `HotLoopTransmitter-1.3.0.library` da https://hotloop.io/hotloop-transmitter/1.3.0/HotLoopTransmitter-1.3.0.library e lo verifichi con `SHA256SUMS` nella stessa cartella (`sha256sum -c SHA256SUMS`).
2. Nell'IDE CODESYS: Tools, Library Repository, Install, scegli il file e finisce nel repository sotto la società HotLoop.
3. Nel progetto apra il Library Manager dell'applicazione, Add Library, e scelga HotLoop Transmitter. SysSocket, SysTimeRtc e le loro librerie di interfaccia arrivano con essa come dipendenze e non richiedono nulla da lei.
4. Dichiari un `HLTX.FB_HLTX_Publisher`, aggiunga i campi e lo chiami a ogni ciclo (il README ha l'esempio).
5. Scarica sul controllore, la cui rete deve raggiungere la destinazione; per il multicast gli switch della rete devono trasportare il gruppo.

Il file `.compiled-library` è la stessa libreria senza il suo sorgente, nella stessa cartella di `HotLoopTransmitter-1.3.0.compiled-library`. Installa quello per tenere nascosto lo Structured Text.

Qualsiasi listener UDP sulla porta di destinazione ti mostra cosa arriva. Un piccolo programma Go funziona bene, perché ascolta su una porta o si unisce a un gruppo multicast. Stampa ogni datagramma come una riga di JSON con il suo esadecimale.

## Aggiungi HotLoop Alarms per gli allarmi del PLC

Dalla 1.2.0 la stessa cartella contiene anche `HotLoopAlarms-1.0.0.0.library` e `HotLoopAlarms-1.0.0.0.compiled-library`, la libreria per gli allarmi propri di un PLC. Installa l'uno o l'altro come la libreria Transmitter e aggiungilo al Library Manager dell'applicazione. Il progetto richiede una Alarm Configuration, e HotLoop 4.23.6 e successivi legge il blocco.

## Risolvi un errore di blocco con la tabella

| `eError` | Significato | Cosa fare |
|---|---|---|
| `NoFields` | non è stato aggiunto alcun campo | chiami un metodo `Add` prima di abilitare |
| `BadInterval` | `tPublishingInterval` è inferiore a 1 ms | lo imposti |
| `BadAddress` | `sDestination` non è un indirizzo IPv4 puntato | lo corregga |
| `SocketCreate`, `SocketOption` | il runtime ha rifiutato una chiamata di socket; `diLastSocketResult` ne ha il codice | il blocco riprova da solo dopo `tRetry` |
| `TooBig` | i campi non stanno in 1472 byte | ne pubblichi meno, o usi due publisher con writer id diversi |
| `BadField` | un indirizzo memorizzato è stato cancellato | `Clear()` e aggiunga di nuovo i campi |

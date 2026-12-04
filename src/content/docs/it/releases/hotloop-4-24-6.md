---
title: "Note di rilascio: HotLoop core 4.24.6"
description: "Cosa porta HotLoop core 4.24.6, cosa cambia all'aggiornamento e cosa leggere prima di toccare un impianto in funzione."
sidebar:
  label: "4.24.6"
---

Ogni funzione ha un solo nome, lo stesso nel menu, nelle schermate, nel testo di aiuto e su hotloop.io.

## Cosa è cambiato

- **Un nome per ogni funzione nel menu.** Alarm management, Automation rules, Rule blueprints, Procedures, Setpoint recipes, Energy monitoring, Equipment entities, Plant tree, Multi-site roll-up, Agent access e The Board. La vista Discovered della schermata Devices si chiama Device discovery.
- **Le parti dentro una funzione usano lo stesso nome.** Uno script è una procedure ovunque se ne scelga, esegua o costruisca uno. Un helper è un operator value. L'albero delle apparecchiature è il plant tree ovunque una schermata lo citi. Alarm shelving e Alarm paging danno un nome a queste due parti nel loro testo di aiuto, e ogni scrittura passa da Safe writes, il nome con cui risponde il write gate in ogni richiesta.
- **La riga del registro dell'operatore.** La nota che lascia la configurazione di un dispositivo quando la sua prima schermata Glass non si è potuta salvare dice schermata Glass, l'ultimo posto in cui restava la vecchia parola.
- **Gli OPC UA Services restano sulla 4840.** I chart di Edge e Gateway pubblicano il server OPC UA attraverso il Service della release e `<release>-opcua` su `opcuaServer.service.port` (4840 per impostazione predefinita), con la porta di destinazione sulla porta con nome del container. Spostare il server sulla 4850 nella rete del nodo, accanto a un runtime CODESYS che occupa la 4840, non svuota più il Task Manager della dashboard. I commenti dei broker nei valori del chart ora dicono che il broker parte senza utenti.
- **Tutte e quattordici le lingue.** Le parole attorno a ogni nome sono tradotte in modo semplice in spagnolo, francese, italiano, tedesco, norvegese, bulgaro, greco, coreano, giapponese, vietnamita, hindi, cinese e arabo dalla base terminologica comune di HotLoop. Safe writes resta Safe writes in ogni lingua, così come Glass resta Glass.

## Migrazioni

Nessuna.

## Modifiche all'API

Nessuna. Non è cambiata nessuna route, permesso, impostazione, tabella del database, nome di strumento MCP, file di schermata o chiave di configurazione. `/api/scripts`, `scripts.run`, `/api/equipment`, `call_script`, `script:<id>`, `HOTLOOP_NOTIFY_ENABLED` e tutto il resto restano come erano, quindi ogni script, segnalibro, agente e file salvato continua a funzionare.

## Aggiornare dalla 4.24.5

Un normale `helm upgrade`. Nessuna migrazione e nessun nuovo segreto.

---
title: "Note di rilascio: HotLoop core 4.32.2"
description: "Cosa porta HotLoop core 4.32.2, cosa cambia all'aggiornamento e cosa leggere prima di toccare un impianto in funzione."
sidebar:
  label: "4.32.2"
---

Ogni schermata Glass ha una tastiera. È la prima versione che la porta; i numeri di versione 4.32.0 e 4.32.1 non sono mai stati pubblicati.

- **Salta ovunque.** Ctrl+K apre una tavolozza di schermate, / salta alla ricerca della schermata in cui sei e ? elenca ogni tasto nella tua lingua.
- **Esc lascia andare.** Chiude la finestra, il cassetto o il selettore in primo piano e rimette il focus dov'eri.
- **Costruisci con i tasti.** Metti a fuoco una scheda, poi spostala, duplicala, eliminala, copiala, incollala, annulla, ripeti e salvala senza il mouse.
- **I binding di namespace riempiono l'albero.** Un binding scritto da un topic del broker con il nodo edge davanti ora mette il tag anche nel publisher e nello storico.
- **Rebirth di Ignition.** Un Gateway che è host Sparkplug chiede ai suoi nodi un rebirth quando si connette, e `docs/EDGE-VS-IGNITION-EDGE.md` mette Edge accanto a Ignition Edge funzione per funzione.
- **Una sola app HotLoop per Android.** Glass, allarmi che arrivano in push e si confermano, trend, Flow e Cascade in un'app nativa per telefono e tablet.
- **HotLoop TV su Samsung e LG.** Pacchettizzata per Tizen e webOS con il logo HotLoop su ogni schermata.
- **Gli standby partono dal backup più recente.** Un passaggio pianificato chiede prima un backup e avvia lo standby da quello, tenendo i vecchi dati, e un pod che si riavvia non ripristina mai sopra ciò che ha.
- **Incolla un file.** Ctrl+V mette un file nel campo file mostrato.
- **Aggiornare dalla 4.31.3.** Un semplice `helm upgrade` sul chart che hai installato. Nessuna migrazione e nessun nuovo segreto.

Le note complete sono nel README.

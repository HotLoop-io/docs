---
title: "Feuille de route de Transmitter"
description: "Ce que HotLoop Transmitter livre aujourd'hui, version après version, du premier bloc éditeur aux trames delta, et ce qui vient ensuite."
---

Chaque version de HotLoop Transmitter étend ce que votre automate peut publier. Voici ce qui est livré aujourd'hui, du plus récent au plus ancien, et ce qui vient ensuite.

## 1.3.0 : horodatages en millisecondes, WSTRING, état par champ et trames delta

* Horodatages à la milliseconde, à partir de l'heure haute résolution de l'horloge. `bHighResTimestamp` revient aux secondes entières.
* Champs WSTRING, envoyés en UTF-8 en Variant et en RawData (`AddWString`).
* Un statut par champ, pour qu’une valeur Bad soit envoyée comme Bad (`SetStatus`).
* Plusieurs DataSetMessages dans un NetworkMessage, avec le tableau Sizes, pour qu’un datagramme puisse porter plus d’un writer (`AddDataSet`).
* Data Delta Frames et messages KeepAlive, pour réduire les octets d’un jeu de données presque stable. On l’active avec le réglage `bDeltaFrames`.

## 1.2.0 : HotLoop Alarms lit les alarmes propres à votre automate

* HotLoop Alarms (`alarms/`), une bibliothèque qui lit les alarmes actives, en attente et acquittées du gestionnaire d'alarmes de CODESYS dans des variables simples et exécute l'acquittement que HotLoop écrit en retour. Elle a tourné sur le vrai runtime 4.22.0.0 et la liste d'alarmes de HotLoop l'a lue.

## 1.1.0 : horodatages de l'horloge de l'automate et paquet pour CODESYS Installer

* Horodatages des DataSetMessage et NetworkMessage issus de l'horloge temps réel de l'automate, activés par défaut. `bTimestamp` les désactive.
* La bibliothèque sous forme de `.package` CODESYS, installée avec le CODESYS Installer.

## 1.0.0 : un bloc éditeur, UADP sur UDP, Variant et RawData

* Un bloc éditeur, `FB_HLTX_Publisher` : un NetworkMessage par intervalle de publication, un DataSetMessage, un Data Key Frame, UADP sur UDP, depuis du Structured Text sur SysSocket.
* Encodages de champ Variant et RawData.
* Champs BOOL, SINT, USINT, INT, UINT, DINT, UDINT, LINT, ULINT, REAL, LREAL, STRING et TIME, et tableaux de chacun sauf STRING, dans les deux encodages.
* Destinations unicast et multicast, publisher id, writer group id, dataset writer id, intervalle de publication, version de groupe et version de configuration, tous réglés comme entrées du bloc.
* Un envoi non bloquant, un coût borné par appel, des compteurs d'envoyés, de refusés et d'ignorés, et un état d'erreur qui ne met jamais l'application en défaut.

## La suite : arm64, davantage de runtimes, CPU big endian et multicast à l'échelle d'une usine

- **Le runtime CODESYS ARM64.** Transmitter fonctionnera comme application sur un runtime CODESYS Control for Linux ARM64, téléchargée depuis l'IDE vers un appareil arm64.
- **Plus de runtimes et de CPU CODESYS.** Le publisher fonctionnera sur davantage de runtimes et de familles de processeurs CODESYS, à côté du runtime Control for Linux SL 4.22.0.0 sur lequel il tourne aujourd'hui.
- **Les CPU big-endian.** Transmitter publiera des valeurs correctes depuis des processeurs big-endian.
- **Le multicast sur un réseau d'usine.** Le publisher enverra vers un groupe multicast que lisent des récepteurs d'autres hôtes et d'autres segments.
- **Le nœud d'un client.** Transmitter fonctionnera sur le nœud automate d'un client, en publiant les valeurs de cette usine vers HotLoop.

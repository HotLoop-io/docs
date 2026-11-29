---
title: "Feuille de route de Transmitter"
description: "Ce que HotLoop Transmitter offre aujourd'hui, version par version, du premier bloc de publication aux trames delta."
---

Ce que HotLoop Transmitter offre aujourd'hui, version par version.

## Livré en 1.3.0

* Horodatages à la milliseconde, à partir de l'heure haute résolution de l'horloge. `bHighResTimestamp` revient aux secondes entières.
* Champs WSTRING, envoyés en UTF-8 en Variant et en RawData (`AddWString`).
* Un statut par champ, pour qu’une valeur Bad soit envoyée comme Bad (`SetStatus`).
* Plusieurs DataSetMessages dans un NetworkMessage, avec le tableau Sizes, pour qu’un datagramme puisse porter plus d’un writer (`AddDataSet`).
* Data Delta Frames et messages KeepAlive, pour réduire les octets d’un jeu de données presque stable. On l’active avec le réglage `bDeltaFrames`.

## Livré en 1.2.0

* HotLoop Alarms (`alarms/`), une bibliothèque qui lit les alarmes actives, en attente et acquittées du gestionnaire d'alarmes de CODESYS dans des variables simples et exécute l'acquittement que HotLoop écrit en retour. Elle a tourné sur le vrai runtime 4.22.0.0 et la liste d'alarmes de HotLoop l'a lue.

## Livré en 1.1.0

* Horodatages des DataSetMessage et NetworkMessage pris sur l'horloge temps réel de l'automate, activés par défaut ; `bTimestamp` les désactive.
* La bibliothèque sous forme de `.package` CODESYS, installée avec le CODESYS Installer.

## Livré en 1.0.0

* Un bloc éditeur, `FB_HLTX_Publisher` : un NetworkMessage par intervalle de publication, un DataSetMessage, un Data Key Frame, UADP sur UDP, depuis du Structured Text sur SysSocket.
* Encodages de champ Variant et RawData.
* Champs BOOL, SINT, USINT, INT, UINT, DINT, UDINT, LINT, ULINT, REAL, LREAL, STRING et TIME, et tableaux de chacun sauf STRING, dans les deux encodages.
* Destinations unicast et multicast, publisher id, writer group id, dataset writer id, intervalle de publication, version de groupe et version de configuration, tous réglés comme entrées du bloc.
* Un envoi non bloquant, un coût borné par appel, des compteurs d'envoyés, de refusés et d'ignorés, et un état d'erreur qui ne met jamais l'application en défaut.

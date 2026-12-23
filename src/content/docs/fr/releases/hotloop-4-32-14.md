---
title: "Notes de version: HotLoop core 4.32.14"
description: "Ce qu'apporte HotLoop core 4.32.14, ce qui change à la mise à jour et ce qu'il faut lire avant de toucher une usine en production."
sidebar:
  label: "4.32.14"
---

Voici la première version qui embarque les changements de la 4.32.11 à la 4.32.13 : ces numéros de version n'ont jamais été publiés. Un Edge continue de faire tourner sa machine quand sa liaison montante déraille. Avec le broker arrêté, injoignable, qui refuse le port ou qui avale la connexion, Edge démarre en quelques secondes au lieu d'une demi-minute, sert ses écrans, ses alarmes et son serveur OPC UA, et conserve chaque mesure jusqu'à ce que la liaison les accepte. Quand un broker répond et refuse l'Edge, Settings affiche « uplink refused » avec la raison, et l'Edge continue de tourner.

Les mises à niveau aboutissent. Une mise à niveau de Gateway depuis la 4.18.10, la 4.18.11 ou la 4.22.1 n'attend plus un volume de snapshot que ces versions n'ont jamais eu. Chaque écriture OPC UA figure dans l'audit des écritures, y compris celles qu'un lecteur ou une balise en lecture seule refuse. L'écran Sites répond en six secondes même quand la liaison d'une usine est coupée, et un relais injoignable apparaît comme reachable false dans la liste de la flotte.

Un panneau kiosque qui déconnecte une personne n'efface plus le code PIN de la suivante. L'appairage Matter réessaie quand le contrôleur signale une tentative échouée.

Mettez à jour par un simple `helm upgrade`. Pas de migration et pas de nouveau secret.

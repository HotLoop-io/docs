---
title: "L'éditeur de HotLoop Flow"
description: "L'éditeur de Flow en clair et en sombre : le canevas, la revue avant un déploiement, un message tracé et la connexion."
---

Voyez toute votre ligne sur un seul écran. L'éditeur suit votre système, clair ou sombre, et chaque image ci-dessous est montrée dans les deux, la claire d'abord. Chaque image vient de `web/shots/screenshots.sh`, qui lance le vrai binaire et un vrai navigateur. Les images sont reprises quand l'éditeur change, donc elles correspondent à ce que vous exécutez. L'usine du canevas est une ligne de fours avec deux déploiements derrière.

## Câbler, exécuter, surveiller

![L'éditeur sur une ligne de fours : le canevas, l'historique des déploiements et les panneaux de débogage et d'exécution](/synced/flow/docs/screenshots/editor.png)
![La même chose, en sombre](/synced/flow/docs/screenshots/editor-dark.png)

Le canevas, c'est ce qui tourne. Le panneau de débogage dessous affiche ce que voient vos nœuds de débogage. Le tableau Runtime à côté compte ce qui est entré et sorti de chaque nœud et montre une barre du remplissage de chaque file. Quand une ligne se comporte mal, vous le lisez à l'écran au lieu de fouiller un journal.

## Relisez avant que cela n'atteigne la ligne

![Le panneau de revue listant un nœud modifié, avec une zone de note, à côté du canevas où ce nœud est entouré](/synced/flow/docs/screenshots/review.png)
![La même chose, en sombre](/synced/flow/docs/screenshots/review-dark.png)

Deploy ouvre une revue au lieu de déployer. Il dessine le changement sur le canevas, l'écrit en mots et vous demande une note. La note atterrit dans l'historique à côté de votre nom, si bien que celui qui reçoit l'appel à 2 h du matin voit ce qui a changé et pourquoi.

## Suivez un message le long des liaisons

![Un message tracé éclairé sur le canevas avec le temps passé par chaque nœud, et la console de débogage dessous](/synced/flow/docs/screenshots/debug.png)
![La même chose, en sombre](/synced/flow/docs/screenshots/debug-dark.png)

Cliquez sur Trace sur une ligne de débogage et le chemin pris par ce message s'illumine sur le canevas, saut après saut. Vous voyez ce que chaque nœud lui a fait et combien de temps cela a pris. Transformez-le en test, ou rejouez-le dans un brouillon, depuis le même panneau.

## Connectez-vous une fois, avec la carte ou depuis le tableau de bord

![La carte de connexion](/synced/flow/docs/screenshots/signin.png)
![La même chose, en sombre](/synced/flow/docs/screenshots/signin-dark.png)

![L'avis qu'un runtime affiche quand le tableau de bord connecte les gens et que cette page a été ouverte autrement](/synced/flow/docs/screenshots/dashboard-signin.png)
![La même chose, en sombre](/synced/flow/docs/screenshots/dashboard-signin-dark.png)

Flow démarre verrouillé, donc la première chose que voit chacun est une connexion. Quand le tableau de bord EmberCORE connecte les gens, un runtime ouvert autrement renvoie vers le tableau de bord. Il ne demande pas de second mot de passe.

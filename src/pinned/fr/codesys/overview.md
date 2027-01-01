---
title: "HotLoop for CODESYS : écrans près du PLC"
description: "Donnez à votre automate CODESYS des écrans, alarmes et historique près du runtime, lus par son propre serveur OPC UA, sans rien installer dans CODESYS."
sidebar:
  label: "Présentation"
---

Vos opérateurs ont besoin d'un écran, et l'automate n'a besoin d'aucun téléchargement pour le leur donner. HotLoop for CODESYS, c'est HotLoop qui tourne sur le même nœud qu'un runtime CODESYS. Il lit les variables de l'automate par le serveur OPC UA du runtime lui-même. Il les met sur des écrans pour un PC de panneau, un téléphone ou un mur. Il lève des alarmes dessus et garde l'historique. Rien n'est installé dans CODESYS et rien n'écrit dans l'automate. C'est l'écran que vous construiriez autrement dans CODESYS WebVisu, dessiné hors du runtime. Les opérateurs ont un écran sans téléchargement vers l'automate, et l'automate gagne une deuxième paire d'yeux qui ne dépend de rien d'autre sur le nœud.

C'est l'un des huit produits HotLoop, avec sa propre ligne de versions. Le chart le plus récent est {{codesys}}, publié le 2026-12-20. En dessous se trouve HotLoop Edge, donc tout ce que disent les [pages d'Edge](/fr/edge/overview/) vaut aussi ici.

![L'écran Glass Line 2 : quatre cartes de valeur, une jauge, une courbe de quinze minutes et une liste d'alarmes](/codesys/screen.png)
![La même, en mode sombre](/codesys/screen-dark.png)

Ces écrans viennent d'une vraie exécution : l'interface par défaut de HotLoop lisant un runtime CODESYS Control for Linux SL 4.22.0.0. Le programme de l'automate est la démo de HotLoop, donc les chiffres sont ceux de la démo. Le [profil](/fr/codesys/profile/) fournit les libellés (Line 2, Mixer temperature, Riverside Bottling).

## Trois éléments vous donnent un écran qui fonctionne

| Partie | Ce que c'est | Où elle se trouve |
|---|---|---|
| Le chart, `hotloop-codesys` | Une enveloppe autour de `hotloop-edge` avec des valeurs par défaut pour un runtime sur un nœud : SQLite, un réplica, et chaque fonction de HotLoop Edge activée. Chaque correctif des charts HotLoop lui parvient. | `{{codesysChartRepo}}` |
| Le provisioner | Un seul binaire Go statique qui applique un profil à HotLoop et le maintient correct. Il ne détient aucun profil. | `ghcr.io/hotloop-io/hotloop-provision` |
| Un profil | Un fichier JSON : l'appareil, les variables à conserver, les alarmes et un écran. La seule entrée que vous fournissez. | Un Secret dans le namespace de l'installation, [décrit ici](/fr/codesys/profile/) |

## Lisez chaque variable sous le nom que lui a donné votre programmeur

CODESYS documente une seule façon pour un tiers de lire les variables d'un automate : le serveur OPC UA du runtime lui-même. L'automate publie ce que vous voulez voir avec une Symbol Configuration dans l'IDE. HotLoop lit ces variables sous les noms que le programmeur leur a donnés, comme `Application.GVL_Line.rTemp`, et non par un id de nœud. La Symbol Configuration est le seul changement dans le projet de l'automate. Le protocole de canal du CODESYS Gateway n'est pas documenté pour les tiers, donc HotLoop utilise OPC UA.

Le connecteur CODESYS du cœur de HotLoop fait la lecture. C'est le pilote OPC UA plus ce dont un automate CODESYS a besoin en plus. Il découvre ce que l'application exporte et les types qu'elle a, et il parcourt tableaux et structures jusqu'à un point par champ. Il se reconnecte seul après un redémarrage ou un téléchargement, et ramène chaque requête aux limites que le runtime publie. La [page des protocoles](/fr/iot/protocols/) porte la référence du connecteur à partir de HotLoop 4.19.4, et dit ce que le connecteur a été vérifié contre et ce qu'il ne l'a pas été.

## Le provisionneur garde vos écrans justes tout seul

Dès que HotLoop et le runtime du nœud répondent tous deux, le provisionneur crée l'appareil, les variables, les alarmes et l'écran du profil, puis regarde à nouveau toutes les cinq minutes. Une variable que l'automate a gagnée depuis est ajoutée, et une que l'automate n'a plus se lit comme mauvaise avec la raison du serveur. L'écran et les alarmes sont créés s'ils manquent. Ils ne sont remplacés que si la `revision` du profil est plus haute que celle qui les a créés, donc un changement fait par une personne survit jusqu'à la sortie d'un profil plus récent.

## Lecture seule par conception, sans rien ajouter au runtime

- **Votre automate reste en lecture seule.** Chaque tag que le provisionneur crée est en lecture seule, et le profil n'en marque aucun comme inscriptible. Quand quelqu'un arme un tag plus tard, la [porte d'écriture](/fr/gateway/write-gate/) et les droits de symbole de l'automate ont tous deux leur mot à dire.
- **Le runtime reste intact.** HotLoop n'ajoute ni bibliothèque, ni tâche, ni agent.
- **Votre nœud reste léger.** HotLoop utilise SQLite sur le stockage propre du nœud avec une seule réplique, donc pas de pod de base de données.
- **Vos écrans survivent à une liaison perdue.** Les deux pods tolèrent un nœud injoignable ou non prêt sans limite de temps, et les tolérances sont dans le chart. [Où en est-on](/fr/codesys/where-it-stands/) dit ce qui a tourné sur un vrai nœud.

## Mettez des écrans près de votre automate dès aujourd'hui

HotLoop se place à côté du runtime et le lit par son propre serveur OPC UA. Votre projet d'automate ne change que par la Symbol Configuration. [Installez HotLoop for CODESYS](/fr/codesys/install/), lisez ce que contient un [profil](/fr/codesys/profile/), ou voyez [où en est-on](/fr/codesys/where-it-stands/) et la [feuille de route](/fr/codesys/roadmap/). Vous l'utilisez dans une usine ? [Utiliser HotLoop en entreprise](/fr/business/) couvre la licence et la façon de nous joindre.

---
title: "Alarmes d'un automate CODESYS"
description: "Voyez les alarmes propres d'un automate CODESYS dans la liste d'alarmes de HotLoop. Acquittez-en une dans HotLoop et le gestionnaire de l'automate la reçoit."
---

Un projet CODESYS peut contenir une configuration d'alarmes : des groupes et des classes d'alarme, et des alarmes qui surveillent une variable. Le gestionnaire d'alarmes de l'automate garde les alarmes actives. Il garde celles qui attendent d'être acquittées. Il garde celles qui ont été acquittées alors que la condition persiste. HotLoop les affiche dans sa liste d'alarmes. Un acquittement fait dans HotLoop retourne au gestionnaire d'alarmes de l'automate. Rien n'est à activer. Un appareil CODESYS lit les alarmes de son automate dès qu'il est connecté. Un automate qui n'en a aucune à donner est laissé tranquille.

## Ce dont l'automate a besoin

Le projet a besoin de la bibliothèque HotLoop Alarms (`hotloop-transmitter/alarms`, installée dans le dépôt de bibliothèques CODESYS). Il a aussi besoin d'un bloc de celle-ci :

```iecst
// a global variable list, with the symbol attributes already in the library's block
VAR_GLOBAL
    {attribute 'symbol' := 'readwrite'}
    Alarms : HLAL.FB_HLAL_Alarms;
END_VAR

// PLC_PRG, once per cycle
GVL_HLAL.Alarms(bEnable := TRUE);
```

Ajoutez la liste de variables globales à la configuration des symboles, comme toute variable que HotLoop lit. Le bloc est un client du gestionnaire d'alarmes. Il lit les interfaces propres du gestionnaire, donc aucun code généré n'intervient. Aucune bibliothèque de connecteur d'alarmes OPC UA n'est nécessaire. Il copie les alarmes actives du gestionnaire dans un tableau de variables simples (`aAlarms`, 64 lignes). Le serveur OPC UA du runtime exporte ce tableau comme n'importe quel autre.

HotLoop trouve le bloc à ce qu'il contient : une variable `aAlarms` et une variable `udiAckRequest` dans le même objet. Il cherche sous les listes de variables globales et les programmes de l'application. Une option de l'appareil le nomme quand un projet est assez grand pour que la recherche ne doive pas se lancer :

```json
{ "alarmSymbol": "GVL_HLAL.Alarms" }
```

## Ce que HotLoop en fait

Une fois par seconde, la synchronisation des alarmes demande son tableau à chaque appareil CODESYS. Le pilote ne lit le tableau que lorsque l'automate dit qu'il a changé (`udiChanges`). Donc un automate calme coûte deux variables. Pour chaque alarme, HotLoop crée une alarme à lui la première fois qu'il la voit. Elle a la condition `plc`, est listée avec les autres et peut être mise en attente et notifiée comme n'importe laquelle. Elle est nommée d'après le message du gestionnaire d'alarmes. Quand le projet n'en donne pas, elle est nommée d'après le groupe et le numéro d'alarme.

| Le gestionnaire d'alarmes de l'automate dit | HotLoop affiche |
|---|---|
| Active (2) | active, non acquittée |
| Active et acquittée (4) | active, acquittée |
| En attente de confirmation (3), ou inactive et non acquittée (5) | revenue à la normale, en attente d'acquittement, qu'elle ait été acquittée ou non pendant qu'elle était active |
| absente du tableau | normale |

Un acquittement fait dans HotLoop est écrit dans les variables de commande du bloc. Cela couvre la liste d'alarmes, un bouton de notification et l'outil MCP. Le bloc l'exécute par le gestionnaire d'alarmes : `SetAcknowledge` sur l'alarme, retrouvée par son numéro interne. Un acquittement ou une confirmation faits dans l'automate (un tableau d'alarmes WebVisu) arrivent dans l'autre sens. Ils arrivent comme l'état ci-dessus, et HotLoop l'enregistre comme acquitté par `plc`.

L'acquittement est celui de l'opérateur, donc il ne passe pas par Safe writes. Il demande le droit d'acquitter les alarmes. Il demande aussi que les variables de commande du bloc soient exportées en lecture et écriture dans la configuration des symboles. Le runtime refuse l'écriture sinon, et HotLoop consigne pourquoi.

La classe d'alarme décide des états qui existent. Une classe qui n'acquitte rien ramène une alarme à la normale dès que sa condition disparaît. C'est la valeur par défaut d'une classe faite à la main. Il n'y a rien à acquitter dans l'automate. Une classe avec une méthode d'acquittement (`ACK_REP_ACK` en essai) donne les états ci-dessus.

## Horodatages

Le gestionnaire d'alarmes horodate avec un TIMESTAMP CODESYS. Son aide dit que c'est le même genre de nombre que l'heure système, et elle ne donne pas d'unité. Un runtime 4.22 horodate par pas de 100 nanosecondes depuis 1601, comme une heure de fichier Windows. HotLoop lit l'unité d'après la taille du nombre. Ainsi les secondes, millisecondes, microsecondes et nanosecondes depuis 1970 sont lues aussi.

## Ce contre quoi il a tourné

Un vrai runtime CODESYS Control for Linux SL 4.22.0.0 avec une configuration d'alarmes de deux alarmes numériques. Il a une classe d'alarme avec la méthode `ACK_REP_ACK`. La bibliothèque HotLoop Alarms est installée comme chez un client. La première alarme a fait tout le trajet. HotLoop l'a levée quand sa variable s'est déclenchée. Un acquittement dans HotLoop a été relu comme active et acquittée dans le tableau de l'automate. Après la réinitialisation, HotLoop l'a montrée en attente de sa confirmation. Une confirmation dans HotLoop a vidé le tableau de l'automate, et HotLoop a affiché normal. La deuxième alarme a fait le trajet dans l'autre ordre.

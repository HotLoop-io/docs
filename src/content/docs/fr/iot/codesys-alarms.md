---
title: "Alarmes d'un automate CODESYS"
description: "Voyez les alarmes propres d'un automate CODESYS dans la liste d'alarmes de HotLoop. Acquittez-en une dans HotLoop et le gestionnaire de l'automate la reçoit."
---

:::note[Couvre aussi ce qui arrive]
Une partie de cette page est plus récente que HotLoop core 4.33.1 : les [notes de version](/fr/releases/) disent ce que contient votre installation.
:::

Votre automate CODESYS sait déjà quelles alarmes sont actives et lesquelles attendent un acquittement. HotLoop les place dans sa liste d'alarmes à côté de toutes les autres : les opérateurs travaillent à partir d'une seule liste. Un acquittement fait dans HotLoop retourne au gestionnaire d'alarmes de l'automate. Un appareil CODESYS lit les alarmes de son automate dès qu'il est connecté : il n'y a rien à activer. Un automate qui n'en a aucune à donner est laissé tranquille.

Un projet CODESYS peut contenir une Alarm Configuration : des groupes et des classes d'alarmes, et des alarmes qui surveillent une variable. Le gestionnaire d'alarmes de l'automate détient les alarmes actives, celles qui attendent d'être acquittées et celles qui ont été acquittées alors que la condition persiste. HotLoop les montre dans sa liste d'alarmes. Un acquittement fait dans HotLoop retourne au gestionnaire d'alarmes de l'automate. Rien n'est à activer : un appareil CODESYS lit les alarmes de son automate dès qu'il est connecté. Un automate qui n'en a aucune à donner est laissé tranquille.

## Ajoutez un bloc au projet et les alarmes de l'automate arrivent dans HotLoop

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

Ajoutez la liste de variables globales à la Symbol Configuration, comme n'importe quelle variable que HotLoop lit. Le bloc est un client du gestionnaire d'alarmes. Il lit ses interfaces propres : aucun code généré n'est donc en jeu. Aucune bibliothèque de connecteur d'alarmes OPC UA n'est nécessaire. Il copie les alarmes actives du gestionnaire d'alarmes dans un tableau de variables simples (`aAlarms`, 64 lignes) que le serveur OPC UA du runtime exporte comme n'importe quel autre.

HotLoop trouve le bloc à ce qu'il contient : une variable `aAlarms` et une variable `udiAckRequest` dans un même objet. Il cherche sous les listes de variables globales et les programmes de l'application. Une option de l'appareil le nomme quand un projet est assez grand pour que la recherche ne doive pas avoir lieu :

```json
{ "alarmSymbol": "GVL_HLAL.Alarms" }
```

## HotLoop crée une alarme pour chacune et renvoie votre acquittement

Une fois par seconde, la synchronisation des alarmes demande son tableau à chaque appareil CODESYS. Le pilote ne lit le tableau que lorsque l'automate signale un changement (`udiChanges`) : un automate calme coûte donc deux variables. Pour chaque alarme, HotLoop crée une alarme à lui la première fois qu'il la voit. Elle a la condition `plc`, figure dans la liste avec les autres, et se met en sommeil et notifie comme n'importe laquelle. Elle prend le nom du message du gestionnaire d'alarmes ; quand le projet n'en donne pas, elle prend celui du groupe et du numéro d'alarme.

| Le gestionnaire d'alarmes de l'automate dit | HotLoop affiche |
|---|---|
| Active (2) | active, non acquittée |
| Active et acquittée (4) | active, acquittée |
| En attente de confirmation (3), ou inactive et non acquittée (5) | revenue à la normale, en attente d'acquittement, qu'elle ait été acquittée ou non pendant qu'elle était active |
| absente du tableau | normale |

Un acquittement fait dans HotLoop est écrit dans les variables de commande du bloc. Il peut venir de la liste d'alarmes, d'un bouton de notification ou de l'outil MCP. Le bloc l'exécute par le gestionnaire d'alarmes : il appelle `SetAcknowledge` sur l'alarme, retrouvée par son numéro interne. Une confirmation ou un acquittement fait dans l'automate arrive sous l'état ci-dessus : un tableau d'alarmes WebVisu en est un endroit. HotLoop l'enregistre comme acquitté par `plc`.

L'acquittement est celui de l'opérateur : il ne passe donc pas par Safe writes. Il exige le droit d'acquitter les alarmes. Il exige aussi que les variables de commande du bloc soient exportées en lecture et écriture dans la Symbol Configuration. Sinon le runtime refuse l'écriture, et HotLoop consigne pourquoi.

La classe d'alarme décide des états qui existent. Une classe qui n'acquitte rien ramène une alarme à la normale dès que sa condition disparaît. C'est la valeur par défaut d'une classe créée à la main : l'automate n'a rien à acquitter. Une classe avec une méthode d'acquittement (`ACK_REP_ACK` en test) donne les états ci-dessus.

## Les horodatages de n'importe quelle unité arrivent à la bonne heure

Le gestionnaire d'alarmes horodate avec un TIMESTAMP CODESYS. Son aide dit que c'est le même genre de nombre que l'heure système, et elle ne donne aucune unité. Un runtime 4.22 horodate par pas de 100 nanosecondes depuis 1601, comme une heure de fichier Windows. HotLoop lit l'unité d'après la taille du nombre : les secondes, millisecondes, microsecondes et nanosecondes depuis 1970 sont donc lues aussi.

## Ce contre quoi il a tourné

Un vrai runtime CODESYS Control for Linux SL 4.22.0.0 a exécuté deux alarmes numériques, dans une classe avec la méthode `ACK_REP_ACK`. La bibliothèque HotLoop Alarms était installée comme chez un client. La première alarme a parcouru tout le chemin : HotLoop l'a levée quand sa variable s'est déclenchée. Un acquittement dans HotLoop s'est relu comme actif et acquitté dans le tableau de l'automate. Après la remise à zéro, HotLoop l'a montrée en attente de sa confirmation. Une confirmation dans HotLoop a vidé le tableau de l'automate pendant que HotLoop montrait normal. La seconde alarme a suivi l'autre ordre.

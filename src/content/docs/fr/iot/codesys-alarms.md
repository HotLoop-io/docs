---
title: "Alarmes d'un automate CODESYS"
description: "Voyez les alarmes propres d'un automate CODESYS dans la liste d'alarmes de HotLoop. Acquittez-en une dans HotLoop et le gestionnaire de l'automate la reçoit."
---

Un projet CODESYS peut contenir une configuration d'alarmes : des groupes et des classes d'alarme, et des alarmes qui surveillent une variable. Le gestionnaire d'alarmes de l'automate garde les alarmes actives, celles qui attendent d'être acquittées et celles qui ont été acquittées alors que la condition persiste. HotLoop les affiche dans sa liste d'alarmes, et un acquittement fait dans HotLoop retourne au gestionnaire d'alarmes de l'automate. Rien n'est à activer : un appareil CODESYS lit les alarmes de son automate dès qu'il est connecté, et un automate qui n'en a aucune à donner est laissé tranquille.

## Ce dont l'automate a besoin

La bibliothèque HotLoop Alarms (`hotloop-transmitter/alarms`, installée dans le dépôt de bibliothèques CODESYS) et un bloc de celle-ci dans le projet :

```iecst
// a global variable list, with the symbol attributes already in the library's block
VAR_GLOBAL
    {attribute 'symbol' := 'readwrite'}
    Alarms : HLAL.FB_HLAL_Alarms;
END_VAR

// PLC_PRG, once per cycle
GVL_HLAL.Alarms(bEnable := TRUE);
```

Ajoutez la liste de variables globales à la configuration des symboles, comme toute variable que HotLoop lit. Le bloc est un client du gestionnaire d'alarmes et lit ses interfaces propres, donc aucun code généré n'intervient et aucune bibliothèque de connecteur d'alarmes OPC UA n'est nécessaire. Il copie les alarmes actives du gestionnaire dans un tableau de variables simples (`aAlarms`, 64 lignes) que le serveur OPC UA du runtime exporte comme n'importe quel autre.

HotLoop trouve le bloc à ce qu'il contient (une variable `aAlarms` et une variable `udiAckRequest` dans le même objet, sous les listes de variables globales et les programmes de l'application). Une option de l'appareil le nomme quand un projet est assez grand pour que la recherche ne doive pas se lancer :

```json
{ "alarmSymbol": "GVL_HLAL.Alarms" }
```

## Ce que HotLoop en fait

Une fois par seconde, la synchronisation des alarmes demande son tableau à chaque appareil CODESYS. Le pilote ne lit le tableau que lorsque l'automate dit qu'il a changé (`udiChanges`), donc un automate calme coûte deux variables. Pour chaque alarme, HotLoop crée une alarme à lui la première fois qu'il la voit (condition `plc`, listée avec les autres, pouvant être mise en attente et notifiée comme n'importe laquelle), nommée d'après le message du gestionnaire d'alarmes ou, si le projet n'en donne pas, d'après le groupe et le numéro d'alarme.

| Le gestionnaire d'alarmes de l'automate dit | HotLoop affiche |
|---|---|
| Active (2) | active, non acquittée |
| Active et acquittée (4) | active, acquittée |
| En attente de confirmation (3), ou inactive et non acquittée (5) | revenue à la normale, en attente d'acquittement, qu'elle ait été acquittée ou non pendant qu'elle était active |
| absente du tableau | normale |

Un acquittement fait dans HotLoop (la liste d'alarmes, un bouton de notification, l'outil MCP) est écrit dans les variables de commande du bloc, et le bloc l'exécute par le gestionnaire d'alarmes : `SetAcknowledge` sur l'alarme, retrouvée par son numéro interne. Un acquittement ou une confirmation faits dans l'automate (un tableau d'alarmes WebVisu) arrivent dans l'autre sens, comme l'état ci-dessus, et HotLoop l'enregistre comme acquitté par `plc`.

L'acquittement est celui de l'opérateur, donc il ne passe pas par Safe writes : il demande le droit d'acquitter les alarmes, et que les variables de commande du bloc soient exportées en lecture et écriture dans la configuration des symboles. Le runtime refuse l'écriture sinon, et HotLoop consigne pourquoi.

La classe d'alarme décide des états qui existent. Une classe qui n'acquitte rien (la valeur par défaut d'une classe faite à la main) ramène une alarme à la normale dès que sa condition disparaît, et il n'y a rien à acquitter dans l'automate. Une classe avec une méthode d'acquittement (`ACK_REP_ACK` en essai) donne les états ci-dessus.

## Horodatages

Le gestionnaire d'alarmes horodate avec un TIMESTAMP CODESYS, qui d'après son aide est le même genre de nombre que l'heure système et ne donne pas d'unité. Un runtime 4.22 horodate par pas de 100 nanosecondes depuis 1601, comme une heure de fichier Windows. HotLoop lit l'unité d'après la taille du nombre, donc les secondes, millisecondes, microsecondes et nanosecondes depuis 1970 sont lues aussi.

## Ce contre quoi il a tourné

Un vrai runtime CODESYS Control for Linux SL 4.22.0.0 avec une configuration d'alarmes de deux alarmes numériques, une classe d'alarme avec la méthode `ACK_REP_ACK` et la bibliothèque HotLoop Alarms installée comme chez un client. La première alarme a fait tout le trajet. HotLoop l'a levée quand sa variable s'est déclenchée. Un acquittement dans HotLoop a été relu comme active et acquittée dans le tableau de l'automate. Après la réinitialisation, HotLoop l'a montrée en attente de sa confirmation. Une confirmation dans HotLoop a vidé le tableau de l'automate, et HotLoop a affiché normal. La deuxième alarme a fait le trajet dans l'autre ordre.

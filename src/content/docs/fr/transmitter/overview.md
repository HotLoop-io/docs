---
title: "HotLoop Transmitter : présentation"
description: "Publiez les valeurs de l'automate en OPC UA PubSub (UADP) avec une seule bibliothèque CODESYS en Structured Text. Sans autre bibliothèque ni configurateur."
---

HotLoop Transmitter met les valeurs de l'automate sur le réseau en OPC UA PubSub, selon la Partie 14. C'est une bibliothèque que vous déposez dans le projet CODESYS. C'est un transmetteur au sens de la boucle d'instrumentation : il met la valeur de procédé sur le câble pour que n'importe qui la lise.

Elle est écrite en Structured Text sur l'UDP de `SysSocket`. Elle n'exige aucune autre bibliothèque, aucune licence supplémentaire et aucun configurateur. Vous ajoutez la bibliothèque et appelez un bloc fonction une fois par cycle. Un NetworkMessage UADP part alors à chaque intervalle de publication, vers une adresse unicast ou un groupe multicast.

Quelques lignes de Structured Text suffisent pour qu'un automate CODESYS alimente tout abonné OPC UA PubSub, HotLoop compris. Chaque message porte un horodatage issu de l'horloge de l'automate, et `bTimestamp` le désactive.

## Elle s'exécute dans le propre cycle de votre automate, en Structured Text

La bibliothèque s'exécute dans le propre cycle de l'automate, dans le runtime IEC 61131-3, et le projet la référence. Un runtime CODESYS exécute du Structured Text, c'est donc dans ce langage qu'elle est écrite. Les tests et outils autour (l'outil de capture, le vérificateur) sont en Go.

## Publiez vos premières valeurs en deux étapes

1. Installez `HotLoopTransmitter-1.3.0.library` depuis Tools, Library Repository, Install, ou installez `HotLoopTransmitter-1.3.0.package` avec CODESYS Installer. Ajoutez-la ensuite au Library Manager du projet. La [page d'installation](/fr/transmitter/install/) donne les téléchargements et les détails.
2. Déclarez un éditeur de publication, ajoutez une fois au démarrage les variables à publier, et appelez-le à chaque cycle :

```iecst
PROGRAM PLC_PRG
VAR
    pub : HLTX.FB_HLTX_Publisher;
    bInit : BOOL;
END_VAR

IF NOT bInit THEN
    bInit := TRUE;
    pub.sDestination := '239.0.0.22';        // a unicast host or a multicast group
    pub.uiPort := 4840;
    pub.uiPublisherId := 1;
    pub.uiWriterGroupId := 1;
    pub.uiDataSetWriterId := 1;
    pub.tPublishingInterval := T#100MS;
    pub.AddReal(ADR(GVL.rTemperature));
    pub.AddBool(ADR(GVL.bRunning));
    pub.AddArray(ADR(GVL.aValues), HLTX.E_HLTX_Type.REAL_T, 250);
END_IF
pub.bEnable := TRUE;
pub();
```

La [page API](/fr/transmitter/api/) liste chaque entrée, sortie et méthode. La [page du format de trame](/fr/transmitter/wire-format/) montre le paquet octet par octet, avec les sections de la spécification qui définissent chaque octet.

## Votre cycle garde son temps

* Elle ne bloque jamais. Le socket est non bloquant et le message est construit dans un tampon fixe.
* Un appel coûte la construction d'un message, payée uniquement sur les cycles qui envoient. Sur une tâche de 20 ms avec deux éditeurs et les horodatages activés, il ajoute environ 9,6 us par cycle en moyenne. Les cycles qui envoient ajoutent de 10 à 100 us, et le cycle le plus long de l'essai a été de 81 us. Un hôte chargé a déjà étiré un seul envoi jusqu'à des millisecondes. La [page des temps](/fr/transmitter/timing/) donne les chiffres mesurés et leurs limites.
* Une erreur de socket, une adresse erronée ou une liste de champs trop grande ne fait jamais tomber l'application. Le bloc rapporte un `eState` et un `eError`, compte l'échec, et le programme continue son cycle.
* Chaque message tient dans un paquet, au maximum 1472 octets, donc rien n'est fragmenté. Une liste de champs qui ne tient pas met le bloc en `ConfigError` et n'envoie rien.

## Preuve : elle a tourné sur CODESYS Control pour Linux et sur matériel réel

Elle a tourné sur CODESYS Control for Linux SL 4.22.0.0 et sur matériel réel (2026-11-17). La [page des temps](/fr/transmitter/timing/) et la [page de preuves](/fr/transmitter/proof/) montrent ce qui a été exécuté et ce qui a été relu.

Vous l'utilisez dans une usine ? [Utiliser HotLoop en entreprise](/fr/business/) couvre les licences et la façon de nous joindre.

## Licence

Le HotLoop Source License Agreement 1.0, comme tous les produits HotLoop. Sous le HotLoop Source License Agreement 1.0, il est gratuit à l'usage et à code source disponible. Chaque version passe sous AGPL-3.0 ou ultérieure quatre ans après sa publication. Sa section 5 vous permet d'intégrer la bibliothèque dans vos propres projets d'automate et de livrer ou vendre le résultat compilé, jamais la bibliothèque elle-même. La [page de licence](https://hotloop.io/license/) contient le texte.

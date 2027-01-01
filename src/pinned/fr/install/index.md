---
title: "Installez HotLoop et lisez votre automate"
description: "Installez tout produit HotLoop avec Helm sur k3s ou Podman Quadlet sur un boîtier, et laissez chaque boîtier suivre le tag stable et se mettre à jour seul."
sidebar:
  label: "Installation"
---

Vous voulez que HotLoop lise vos équipements sans longue mise en route, et deux vraies voies d'installation vous y mènent. Utilisez Helm sur k3s ou tout Kubernetes, ou Podman avec Quadlet sur un boîtier qui n'est pas dans un cluster. Les deux continuent de tourner quand le shell qui les a lancées a disparu. Un simple `podman run` sert à essayer, et la page de Flow le dit, mais ce n'est pas une installation.

## Choisissez la voie d'installation qui convient à votre boîtier

| Vous avez | Utilisez | Page |
|---|---|---|
| Un cluster k3s ou Kubernetes | Helm | [k3s et Helm](/fr/install/helm/) |
| Une carte ARM économique, un NUC ou un petit PC industriel, sans cluster | Podman Quadlet | [Podman Quadlet](/fr/install/quadlet/) |
| L'un ou l'autre, et vous voulez savoir comment se comportent les mises à jour | | [Mises à jour sûres](/fr/install/auto-update/) |

## Installez dès aujourd'hui l'un des huit produits

| Produit | Dernière version | Helm | Quadlet | Pour commencer |
|---|---|---|---|---|
| [HotLoop IoT](/fr/iot/overview/) | {{hotloop}} | Oui | Oui | [Installer IoT](/fr/iot/install/) |
| [HotLoop Edge](/fr/edge/overview/) | {{hotloop}} | Oui | Oui | [Installer Edge](/fr/edge/install/) |
| [HotLoop Gateway](/fr/gateway/overview/) | {{hotloop}} | Oui | Oui | [Installer Gateway](/fr/gateway/install/) |
| [HotLoop Relay](/fr/relay/overview/) | {{hotloop}} | Oui | Oui | [Installer Relay](/fr/relay/install/) |
| [HotLoop Flow](/fr/flow/overview/) | {{flow}} | Oui | Oui | [Installer Flow](/fr/flow/install/) |
| [HotLoop Cascade](/fr/cascade/overview/) | {{cascade}} | Oui, sans connexion | Oui, sans connexion, voir [Cascade avec Podman Quadlet](/fr/cascade/quadlet/) | [Exécuter Cascade](/fr/cascade/running/) |
| [HotLoop for CODESYS](/fr/codesys/overview/) | {{codesys}} | Oui, ou l'App Store EmberCORE | Non | [Installer HotLoop for CODESYS](/fr/codesys/install/) |
| [HotLoop Transmitter](/fr/transmitter/overview/) | 1.3.0 | Non, c'est une bibliothèque CODESYS | Non, c'est une bibliothèque CODESYS | [Installer Transmitter](/fr/transmitter/install/) |

HotLoop IoT, Edge, Gateway et Relay sortent d'un même tag, en bloc, donc ils partagent un numéro de version. Flow, Cascade, HotLoop for CODESYS et Transmitter ont le leur. Les unités Quadlet d'IoT, Edge et Gateway demandent Podman 5.0 ou plus, et celle de Relay a tourné sur Podman 4.9.3. Debian Bookworm fournit Podman 4.3, qui n'a pas Quadlet : un boîtier à bas coût doit donc passer sur Trixie ou plus récent.

## Installez depuis l'App Store EmberNET en 1 minute 7 secondes

Sur EmberNET, l'installation, c'est l'App Store. Il exécute pour vous le même chart Helm sur le nœud que vous choisissez : vous évitez le chart, le fichier de valeurs et la ligne de commande. Nous l'avons chronométré sur un vrai nœud : 1 minute 7 secondes entre l'ouverture de l'App Store et les mesures en direct sur le tableau.

<figure>
<video controls preload="none" playsinline width="1920" height="1080" poster="/embernet-install/poster.webp" aria-label="Installing HotLoop Gateway from the EmberNET App Store, start to live data in 1 minute 7 seconds" style="width:100%;height:auto;aspect-ratio:16/9">
<source src="/embernet-install/install-hotloop-on-embernet.mp4" type="video/mp4" />
<source src="/embernet-install/install-hotloop-on-embernet.webm" type="video/webm" />
Votre navigateur ne peut pas lire cette vidéo. <a href="/embernet-install/install-hotloop-on-embernet.mp4">La télécharger</a>.
</video>
<figcaption>One take, real time. The clock runs from the moment the App Store opens until HotLoop is reading data, and the wait for the install is shown at four times speed.</figcaption>
</figure>

1. Dans EmberCORE, ouvrez l'**App Store**.

   ![L'App Store EmberCORE avec ses filtres Catégorie, Éditeur et Tri](/embernet-install/hotloop-install-01-app-store.webp)

2. Choisissez la catégorie **HotLoop**, puis appuyez sur **Déployer** sur HotLoop Gateway. Chaque produit HotLoop a sa propre carte dans cette catégorie.

   ![L'App Store filtré sur la catégorie HotLoop, avec les cartes HotLoop Cascade, Edge, Relay, Flow, Gateway et IoT](/embernet-install/hotloop-install-02-hotloop-apps.webp)

3. Choisissez le nœud, puis appuyez de nouveau sur **Déployer**.

   ![La boîte de dialogue de déploiement de HotLoop Gateway avec un nœud choisi](/embernet-install/hotloop-install-03-choose-node.webp)

4. EmberCORE confirme l'installation, et HotLoop Gateway apparaît sous **Applications en cours** avec sa version et son adresse Flux.

   ![Le message d'EmberCORE indiquant que HotLoop Gateway s'installe sur le nœud](/embernet-install/hotloop-install-04-installing.webp)

   ![Applications en cours avec HotLoop Gateway en fonctionnement, sa version, son adresse Flux en ligne et les boutons Lancer, Ouvrir, Shell du pod, Shell de l'appareil et Supprimer](/embernet-install/hotloop-install-05-running.webp)

5. Appuyez sur **Lancer**. EmberCORE vous connecte, et HotLoop s'ouvre avec l'état de la machine déjà en lecture : la première chose que vous voyez, ce sont des données en direct.

   ![HotLoop Gateway ouvert dans EmberCORE et connecté, avec un appareil, 4 tags sur 4 qui remontent et aucune alarme, avec Glass dans le menu](/embernet-install/hotloop-install-06-hotloop-signed-in.webp)

6. Épinglez les tags qui comptent pour vous, et ils deviennent des jauges en direct sur le tableau.

   ![La boîte de dialogue pour épingler des tags, avec les tags de processeur, de mémoire et de disque du nœud](/embernet-install/hotloop-install-07-pin-a-tag.webp)

   ![Le tableau HotLoop avec des jauges en direct pour le processeur, la mémoire et le disque du nœud, avec Glass dans le menu](/embernet-install/hotloop-install-08-board-live.webp)

La documentation EmberNET déroule la même installation page par page : [HotLoop Gateway sur EmberNET](https://embernet.ai/docs/app-store/hotloop).

## Protégez vos données avant qu'une vraie usine en dépende

- Lisez [la porte d'écriture](/fr/gateway/write-gate/). Elle est identique dans chaque produit, et c'est pour cela que rien ne déplace une machine que vous n'avez pas armée.
- Sur un boîtier à bas coût, mettez la base de données sur un SSD USB et non sur la carte SD. L'historique écrit toute la journée, tous les jours, et les cartes SD s'usent exactement à ce rythme.
- Sauvegardez la clé des mots de passe d'appareils. Elle se trouve hors de la base et hors d'une sauvegarde, donc elle fait partie de vos données. [Sauvegardes](/fr/iot/backup/) explique comment.
- Faites une sauvegarde avant de faire monter un site d'un produit ou de mettre à niveau entre deux versions, et copiez-la hors du boîtier.

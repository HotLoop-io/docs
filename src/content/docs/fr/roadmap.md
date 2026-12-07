---
title: "Feuille de route HotLoop"
description: "Ce que HotLoop core offre aujourd'hui et ce qu'il fera ensuite : pilotes, écrans Glass, Edge, gestion de parc et OPC UA PubSub."
---

HotLoop core, c'est IoT, Edge, Gateway et Edge Relay : un seul code, une seule version, une seule publication pour les quatre. Tout ce qui figure sous Disponible aujourd'hui est dans la boîte. Ensuite, c'est ce que chaque élément fera à son arrivée.

Les autres gammes ont leur propre feuille de route : <a href="/fr/flow/roadmap/">Flow</a>, <a href="/fr/cascade/roadmap/">Cascade</a>, <a href="/fr/codesys/roadmap/">HotLoop for CODESYS</a> et <a href="/fr/transmitter/roadmap/">Transmitter</a>. La <a href="/fr/products/">gamme</a> les présente tous les huit côte à côte.

## Disponible aujourd'hui

- **Dix-neuf pilotes natifs dans un seul programme.** OPC UA, Modbus TCP/RTU, MQTT et Sparkplug B, EtherNet/IP, S7comm, MTConnect, HTTP et REST, UniFi Network, SNMP, BACnet/IP, CODESYS, OPC UA PubSub, Shelly, Firmata, ONVIF, UniFi Protect, UniFi Access, les protocoles texte et série et Box health. Aucun plugin à installer, aucun pack de pilotes à acheter.
- **Un arbre de l'usine avec une entité pour chaque tag.** Un seul arbre ISA-95, des identifiants qui ne changent jamais, et des moteurs, vannes et boucles PID construits à partir des tags qu'ils sont vraiment, si bien que règles, écrans et agents se lisent comme l'usine.
- **Assistants, scripts, recettes de consignes, modèles de règles et journal d'activité.** Des règles compilées à l'enregistrement, des séquences nommées, un changement de produit appliqué en une seule étape vérifiée et relue, une chronologie de tout ce qui s'est passé et le soleil calculé sur la boîte.
- **Des écrans Glass pour le panneau, le mur et le téléphone.** Des écrans par rôle, des symboles de procédé reliés par des tuyaux, la vue haute performance, la connexion par PIN ou badge sur les panneaux partagés, des écrans CODESYS importés comme écrans Glass et des fichiers d'écran qui passent d'une installation à l'autre.
- **Intégrations guidées et découverte.** Des appareils ESPHome, Zigbee2MQTT, Tasmota et Shelly sur MQTT, et des appareils qui s'annoncent par mDNS, SSDP et DHCP. Tout arrive en lecture seule jusqu'à ce que vous l'armiez.
- **Énergie, météo et appel des alarmes.** Des compteurs lus comme de l'énergie avec tarifs et pointe de puissance, une station sur le toit comme une seule entité et des alarmes ISA-18.2 qui préviennent un téléphone.
- **UniFi, lecture et commandes.** Network, Protect, Access et alimentation. Des clients repérés par leur MAC, une veille OT qui alarme sur toute nouveauté, des cycles d'alimentation de port avec temps de repos et liaisons montantes protégées, et un modèle d'auto-réparation qui relance une fois le port d'un appareil muet, puis alarme.
- **Destinations de l'historien.** L'historique écrit dans votre propre base de données ou envoyé en flux d'événements Kafka.
- **OPC UA PubSub.** S'abonner et publier en UADP, avec des messages signés et chiffrés, et à travers un routeur multicast.
- **Interopérabilité avec Ignition.** OPC UA lu dans les deux sens avec Ignition 8.3.9 sur un canal sécurisé.
- **Edge.** Un serveur OPC UA pour le SCADA que vous possédez déjà, et la publication Sparkplug avec stockage-retransmission qui garde l'usine en marche liaison coupée.
- **Edge Relay et gestion de parc.** Un petit relais sans base de données ni écran, et une Gateway qui suit et commande chaque relais enregistré.
- **Accès pour les agents.** Plus de 170 outils pour qu'un agent lise l'usine et ne touche que ce que vous avez armé, par Safe writes.
- **Safe updates et Safe writes.** Les boîtes suivent `:stable` et reviennent en arrière seules quand une mise à jour ne démarre pas, et chaque écriture passe par une seule porte avec une piste d'audit.

## Ensuite

- **Des clés tournantes pour OPC UA PubSub.** Un Security Key Service, pour que les clés PubSub signées et chiffrées tournent au lieu de rester fixes.
- **PubSub avec Siemens et Beckhoff.** Des champs de tableau et de structure dans ce que HotLoop publie, des demandes de découverte envoyées et traitées, et des essais avec des éditeurs Siemens et Beckhoff.
- **Des interrupteurs dans l'écran des réglages.** Activez ou désactivez le serveur OPC UA, le stockage-retransmission, le broker MQTT et les sauvegardes depuis Réglages, voyez si chacun tourne et gardez le choix à chaque redémarrage et mise à jour, dans les 14 langues.
- **OPC UA avec davantage de serveurs.** KEPServerEX, WinCC, Siemens et Beckhoff, chaque essai étant publié.
- **Des rapports là où vous les lisez.** Envoi par de vrais fournisseurs de messagerie, vers Excel et Google Sheets, et dans le navigateur d'un téléphone.

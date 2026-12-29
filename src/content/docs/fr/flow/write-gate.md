---
title: "Chaque écriture Modbus laisse une trace"
description: "Chaque écriture Modbus d'un flux passe par la porte d'écriture : interrupteur général, drapeau, plage et ligne d'audit avant l'envoi de la valeur."
---

Toute écriture Modbus d'un flux passe par la porte d'écriture que HotLoop Gateway utilise. Aucune valeur n'atteint votre équipement sans trace. La porte vérifie l'interrupteur général, puis le drapeau d'écriture et la plage de la cible. Elle écrit une ligne d'audit avant l'envoi de la valeur, la complète après et enregistre un refus comme un refus. Une demande d'écriture est une seule ligne d'audit, quel que soit le nombre de registres qu'elle porte. La ligne nomme l'appareil et l'unité, la cible (comme `holding:100:float32`) et la valeur ou la liste. Elle nomme aussi le flux et le nœud demandeurs.

Une cible est armée la première fois qu'un flux y écrit, donc tout flux qui écrivait avant continue d'écrire. La base d'état contient deux tables : `write_tag`, qui garde l'interrupteur et les limites de chaque cible, et `write_audit`. Dans `write_tag`, mettez `writable` à 0 pour désactiver une cible. Renseignez `has_range`, `min_value` et `max_value` pour refuser un nombre hors de ses limites. L'interrupteur général est `writes.enabled`, activé par défaut. Write through HotLoop sur un nœud d'écriture envoie toujours la valeur par la porte propre à HotLoop.

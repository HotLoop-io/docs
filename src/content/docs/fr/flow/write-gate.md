---
title: "Chaque écriture Modbus laisse une trace"
description: "Chaque écriture Modbus d'un flux passe par la porte d'écriture : interrupteur général, drapeau, plage et ligne d'audit avant l'envoi de la valeur."
---

:::note[Ce qui arrive]
Cette page couvre aussi quelques éléments plus récents que HotLoop Flow 2.23.2, la dernière version. Certaines parties peuvent ne pas figurer dans ce que vous avez installé. Les [notes de version](/fr/releases/) disent ce qui a changé.
:::

Chaque écriture Modbus et Siemens S7 qu'un flux effectue passe par la porte d'écriture qu'utilise HotLoop Gateway. Aucune valeur n'atteint vos équipements sans trace. La porte vérifie l'interrupteur général, puis l'indicateur d'écriture et la plage de la cible. Elle écrit une ligne d'audit avant l'envoi de la valeur, la complète ensuite et consigne un refus comme un refus. Une demande d'écriture est une seule ligne d'audit, quel que soit le nombre de registres qu'elle porte. La ligne nomme l'équipement : l'unité pour Modbus, le rack et l'emplacement pour S7. Elle nomme la cible, comme `holding:100:float32` ou `DB2.DBW50`, et la valeur ou la liste. Elle nomme aussi le flux et le nœud qui l'ont demandée.

Une cible est armée la première fois qu'un flux y écrit, donc tout flux qui écrivait avant continue d'écrire. La base d'état contient deux tables : `write_tag`, qui garde l'interrupteur et les limites de chaque cible, et `write_audit`. Dans `write_tag`, mettez `writable` à 0 pour désactiver une cible. Renseignez `has_range`, `min_value` et `max_value` pour refuser un nombre hors de ses limites. L'interrupteur général est `writes.enabled`, activé par défaut. Write through HotLoop sur un nœud d'écriture envoie toujours la valeur par la porte propre à HotLoop.

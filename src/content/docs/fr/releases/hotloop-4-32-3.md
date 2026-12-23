---
title: "Notes de version: HotLoop core 4.32.3"
description: "Ce qu'apporte HotLoop core 4.32.3, ce qui change à la mise à jour et ce qu'il faut lire avant de toucher une usine en production."
sidebar:
  label: "4.32.3"
---

Les charts du Gateway et d'Edge montent l'hôte avec la propagation HostToContainer. Quand un nœud lâche un volume qu'utilisait une autre application, comme un volume Longhorn dont le pod a bougé, HotLoop le lâche aussi, donc le volume se détache et l'application démarre sur son nouveau nœud. Mettez à jour par un simple `helm upgrade`. Pas de migration et pas de nouveau secret.

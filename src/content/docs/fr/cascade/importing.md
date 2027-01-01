---
title: "Importez un workflow, voyez quoi revoir"
description: "Importez un workflow existant dans Cascade et lisez le rapport de ce qui est repris et de ce qui arrive désactivé."
---

Apportez dans Cascade les workflows que vous avez déjà construits, avec un rapport de ce qui est passé et de ce qui demande votre attention.

Lancez ceci pour convertir un workflow exporté en JSON depuis un autre outil :

```sh
hotloop-cascade workflows convert export.json -o workflow.yaml --report report.json
```

Il reprend ce dont il est sûr : les étapes qu'il connaît et les lectures de champs dans leurs réglages. Tout le reste arrive désactivé, et ses réglages d'origine restent dans ses notes. Le rapport liste chaque cas et la raison. Il ne transforme jamais une expression JavaScript en supposition de ce qu'elle voulait dire. Il n'apporte jamais d'identifiants, car un export n'en contient pas, et le rapport indique donc quel emplacement en demande quel. Ensuite `workflows import workflow.yaml` l'intègre.

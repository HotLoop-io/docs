---
title: "Cascade : jobs qui survivent à un reboot"
description: "Faites parler l'usine à tout le reste avec des workflows à points de contrôle, où une nouvelle tentative est une ligne en base, dans un binaire Go statique."
---

Cascade fait parler l'usine à tout le reste, et la maintient en conversation quand une liaison casse. Une alarme, un webhook, un planning, une nouvelle ligne ou une rafale MQTT devient un lot d'éléments. Les éléments traversent des étapes qui appellent de vrais systèmes avec de vrais identifiants. Si la machine redémarre ou si un worker meurt en route, un autre worker reprend à la prochaine étape inachevée. Chaque étape terminée a un point de contrôle, donc le job reprend en moins d'une minute. Une étape interrompue s'exécute de nouveau avec la même clé d'idempotence. Si une API est en panne, une étape dotée d'une politique de nouvelle tentative attend et réessaie. Chaque nouvelle tentative est une ligne en base, elle survit donc à un redémarrage.

C'est un seul binaire Go statique. Lancez-le sur SQLite sur une machine à bas coût, ou sur Postgres avec autant de workers k3s que vous voulez. Postgres sert aussi de file, donc un cluster d'usine n'a pas de Redis à exploiter.

## Ce que Cascade garde sûr et ouvert

Cascade garde l'usine en conversation avec tout le reste, et quatre choix rendent cela sûr pour vos équipements et vos équipes.

**Vos équipements ne bougent que par Safe writes.** Cascade lit et s'abonne, tandis que tout ce qui déplace une vanne ou change une consigne passe par Safe writes de HotLoop. L'audit de la porte voit donc chaque écriture, quel que soit le workflow qui l'a lancée. Votre piste d'audit reste honnête parce qu'aucun workflow n'a de porte dérobée vers l'automate.

**Les expressions restent petites, sûres et finies.** Les expressions de champ utilisent expr, le même petit langage que celui des automatisations de HotLoop. Il se termine toujours et ne touche ni le système, ni le réseau, ni le système de fichiers, donc expr est sûr dans chaque champ. JavaScript vit à un seul endroit. L'étape Code l'exécute dans un processus séparé et cloisonné, sans secrets, sans réseau et sans système de fichiers. Garder JavaScript hors de tous les autres champs en écarte l'exécution de code à distance.

**Chaque fonction arrive chez tout le monde.** SSO, MFA imposée, RBAC, audit, historique des versions, clés d'API à portée limitée et workers haute disponibilité arrivent chez tout le monde. Il n'y a aucune vérification de licence dans le code, donc rien n'est repris plus tard.

**Cascade fonctionne sans le cloud.** Il n'y a ni serveur de licences ni dépendance au cloud. Les seules connexions qui quittent la machine sont les appels de vos étapes et l'endpoint OTLP que vous indiquez. Chaque appel d'une étape passe par une seule politique de sortie. Rien n'est envoyé nulle part tant que vous ne l'indiquez pas.

## Mettez Cascade au travail dans votre usine

Chaque étape terminée a un point de contrôle, donc un job reprend là où il s'était arrêté après une panne. [Lancer Cascade](/fr/cascade/running/), le lancer [avec Podman Quadlet](/fr/cascade/quadlet/) ou lire [la feuille de route de Cascade](/fr/cascade/roadmap/). Vous l'utilisez dans une usine ? [Utiliser HotLoop en entreprise](/fr/business/) couvre les licences et la façon de nous joindre.

---
title: "Chaque déploiement laisse une trace"
description: "Qui, quand, pourquoi et les octets exacts de chaque déploiement, comparés nœud par nœud (API, CLI, git), avec un retour arrière qui garde les identifiants."
---

« Qu'est-ce qui a changé, qui l'a changé, remettez-le » est la première question de tout le monde après l'arrêt d'une ligne. Trois fichiers `.bak` n'y répondent à aucune. Ils ne savent pas qui, ils tournent après trois enregistrements, et celui dont vous avez besoin est toujours le quatrième.

C'est pourquoi chaque déploiement écrit un enregistrement immuable dans `data/deployments/`. L'enregistrement conserve qui a déployé, depuis où, quand, la note laissée et la révision remplacée. Le « qui » vient de son jeton, jamais de ce que le client affirme. Il conserve aussi le fichier de flux octet pour octet et les identifiants tels qu'ils étaient après le déploiement, chiffrés exactement comme le fichier d'identifiants. Les enregistrements sont en ajout seul. Le journal garde les 100 derniers par défaut (`history.retain`, et 0 les garde tous). Il n'élague jamais le plus récent, parce que c'est celui qui tourne.

```bash
curl -s -H "Authorization: Bearer $TOKEN" http://localhost:1880/deployments
curl -s -H "Authorization: Bearer $TOKEN" http://localhost:1880/deployments/42/flows > flows-42.json
```

Une note entre avec le déploiement, sous la forme `"note"` dans le document enveloppé (`{"rev": ..., "flows": [...], "note": "..."}`). Elle peut aussi entrer sous la forme d'un en-tête `HotLoop-Flow-Deployment-Note`. La forme document existe parce qu'un navigateur ne met rien en dehors de Latin-1 dans un en-tête. Les gens écrivent leurs notes dans leur propre langue.

Il fait deux choses dont vous ne remarqueriez l'absence qu'une fois mordu :

- **Une modification à la main est repérée.** Quelqu'un peut modifier le fichier de flux pendant que le processus est arrêté. Si le fichier sur disque n'est pas la dernière chose consignée par le journal, le démarrage enregistre une entrée `baseline` qui le dit. Idem au premier démarrage avec un fichier de flux déjà présent. Sinon, une modification à la main devient discrètement un passé que personne n'a noté.
- **Un journal qui ne peut pas être écrit n'arrête pas la ligne.** Le fichier de flux est déjà enregistré à ce stade. Refuser le déploiement laisserait le disque et les flux en marche en désaccord jusqu'au prochain redémarrage. Le déploiement se poursuit, et la réponse comme le journal disent, en toutes lettres, que celui-ci n'a pas d'enregistrement.

L'API ne livre jamais les identifiants d'un enregistrement, chiffrés ou non. Ils sont gardés pour une seule tâche, les remettre en place, et un point de terminaison d'historique n'est pas un moyen de les emporter.

## Le diff se lit comme une relecture

Un diff ligne à ligne d'un fichier de flux est honnête et inutile. Déplacez un nœud de vingt pixels, c'est un changement. Modifiez un seuil, c'est un changement. Le relecteur ne peut pas dire lequel est sur le point d'arrêter une presse. Flow compare donc nœud par nœud :

```
1 changed, 2 moved

Tab "Line 3" (t1)
  ~ switch "Pressure check" (sw1)
      rules[1].v: "7.5" -> "8.0"
      wire added: port 1 -> change "set alarm" (alarm1)

Moved on the canvas only
  mqtt in "press 01" (in1)
  debug "ok" (ok1)
```

Le diff liste ce qui a été ajouté, supprimé et modifié, propriété par propriété, avec l'ancienne et la nouvelle valeur. Il dit aussi quels fils ont bougé, par port de sortie. Il garde la **mise en page séparée de la logique**. Déplacer, redimensionner ou masquer un libellé est « déplacé sur le canevas », jamais un changement, si bien qu'un rangement se lit comme un rangement. Un identifiant s'affiche « défini » ou « modifié », jamais avec sa valeur. Les modifications à l'intérieur d'un sous-flux apparaissent sur le sous-flux, et faire glisser l'un de ses ports relève aussi de la mise en page.

La même réponse partout, depuis un seul paquet du moteur :

- `GET /deployments/{from}/diff/{to}` compare deux déploiements.
- `POST /flows/diff` compare ce qui est en marche à un document que personne n'a encore déployé, pour que vous puissiez regarder avant d'appuyer sur déployer.
- `hotloop-flow diff old.json new.json` s'exécute en ligne de commande, avec `-json` pour un programme, et il sort avec le code 1 quand quelque chose diffère, comme `diff`.
- **Dans git.** Faites-en le pilote de diff de git pour les fichiers de flux. `git diff`, `git log -p` et `git show` affichent alors le diff sémantique au lieu d'un bloc JSON :

  ```bash
  git config diff.hotloop-flow.command 'hotloop-flow diff'
  echo 'flows.json diff=hotloop-flow' >> .gitattributes
  ```

  Ou comme difftool : `git config difftool.hotloop-flow.cmd 'hotloop-flow diff "$LOCAL" "$REMOTE"'`, puis `git difftool -t hotloop-flow`.

Un flux comparé à lui-même n'est aucun changement, pour tout document que l'analyseur accepte.

## Remettre comme avant

```bash
curl -s -X POST -H "Authorization: Bearer $TOKEN" \
  -H "HotLoop-Flow-Deployment-Rev: $CURRENT_REV" \
  -d '{"note":"42 broke the label printer"}' \
  http://localhost:1880/deployments/41/rollback
```

Un retour arrière redéploie un ancien enregistrement **comme un nouvel enregistrement**. L'historique reste en ajout seul, si bien que le déploiement 41 n'est pas touché. Le retour arrière est sa propre entrée, qui dit « retour au déploiement 41 », qui l'a fait et pourquoi. Le fichier de flux revient octet pour octet, c'est donc la même révision qu'à l'époque.

**Les identifiants reviennent aussi.** Chaque enregistrement les porte tels qu'ils étaient, si bien qu'un nœud que vous avez supprimé revient avec le mot de passe de son broker et se connecte. C'est testé contre un vrai Mosquitto qui refuse les clients anonymes. Supprimez l'abonné, déployez, revenez en arrière, et il se reconnecte et les messages circulent.

Il refuse de trois façons, avant d'écrire quoi que ce soit. Un `HotLoop-Flow-Deployment-Rev` périmé reçoit le même 409 qu'un déploiement, car un retour arrière qui court contre le déploiement de quelqu'un reste une course. Un déploiement que la rétention a déjà supprimé donne un 404. Un enregistrement dont les identifiants ne peuvent pas être déchiffrés avec le secret d'identifiants actuel donne un 422. Des flux incapables de se connecter à quoi que ce soit seraient un retour arrière qui n'en a que l'air.

## Dans l'éditeur

**Déployer ouvre une revue au lieu de déployer.** La revue montre le diff du moteur par rapport à ce qui tourne, dessiné sur le canevas et listé en toutes lettres, avec une zone pour la note. Le vert est ajouté, l'ambre est modifié et le bleu est seulement déplacé. Des fantômes rouges occupent la place des nœuds et des fils supprimés. Un onglet où quelque chose a changé reçoit un point. Le second bouton Déployer est celui qui déploie, et la note va dans le journal. Modifiez quoi que ce soit pendant que la revue est ouverte et elle se ferme. Une revue de quelque chose que vous avez modifié depuis décrit mal ce que vous allez pousser.

**Le panneau d'historique** liste chaque déploiement avec qui, quand et la note. *Modifications* ouvre ce déploiement sur un canevas en lecture seule avec ce qu'il a changé dessiné dessus. Votre copie de travail reste dessous, exactement comme vous l'avez laissée. *Revenir en arrière* demande pourquoi, vous prévient si vous allez perdre des modifications non enregistrées, puis le déploie.

**Un conflit de déploiement montre ce qu'a fait l'autre personne.** C'était un `confirm()` du navigateur qui vous demandait d'écraser le travail de l'autre ou de perdre le vôtre sans dire ce qu'était le sien. Il indique maintenant qui a déployé, quand, sa note et son changement nœud par nœud. Il vous laisse ensuite charger le sien, écraser avec le vôtre ou continuer à modifier.

**Copier, couper et coller fonctionnent comme vous l'attendez, et ils parlent le fichier de flux.** Sélectionnez des nœuds et appuyez sur Ctrl+C pour placer dans le presse-papiers le même JSON que lit tout autre outil de flux. Collez-le dans un chat, un ticket ou un autre boîtier. Coller le place là où se trouve votre pointeur, avec de nouveaux ids à chaque fois, si bien que coller deux fois n'entre jamais en collision. Un fil vers quelque chose que vous n'avez pas copié est coupé plutôt que laissé pointer dans le vide. Un nœud de configuration utilisé par les nœuds suit. Si ce nœud de configuration est déjà dans le flux où vous collez, la copie le partage. On évite ainsi une seconde connexion à quelque chose qui les compte. Les identifiants ne vont jamais dans le presse-papiers. Un mot de passe dans un tampon de collage est la manière dont il finit dans un rapport de bogue.

**Importer et Exporter** font la même chose pour une sélection, un flux ou tout, avec une zone pour copier, un bouton Télécharger et un sélecteur de fichier à l'entrée. Le contenu invalide reçoit une raison (« l'id a apparaît deux fois », « l'entrée 1 n'a pas d'id ») et la boîte de dialogue reste ouverte. Un type de nœud que cet environnement n'a pas arrive en gris et en pointillé, et l'import vous dit lesquels. Un rapport bruyant vaut mieux qu'un nœud abandonné en silence.

Un écran fait partie de ce fichier. Les écrans HotLoop Glass que dessine un flux (`ui_tab`, `ui_group` et les widgets) sont des nœuds du flux. Les écrans d'un client voyagent donc avec ses flux par Exporter et Importer. Aucun ne vit dans HotLoop Flow lui-même.

**Les sous-flux se modifient sur leur propre canevas.** Appuyez sur *+ sous-flux* et il s'ouvre avec ses ports d'entrée et de sortie. Reliez-les aux nœuds de l'intérieur comme n'importe quoi d'autre. *Propriétés du sous-flux* définit le nom, la couleur, le nombre de sorties et les propriétés qu'une instance peut définir. Les instances dans les flux suivent quand la forme change, et la palette liste chaque sous-flux pour que vous puissiez en déposer un. Double-cliquez sur une instance pour lui donner son propre nom et sa propre valeur pour chaque propriété. Un sous-flux ne peut pas être placé dans lui-même ni dans un sous-flux qui le contient. Un sous-flux encore utilisé ne peut pas être supprimé. L'éditeur vous le dit plutôt que de laisser le prochain déploiement le découvrir.

**De la sélection au sous-flux.** Sélectionnez des nœuds et appuyez sur *Sélection vers sous-flux*. Ils passent dans un sous-flux à part et une instance prend leur place. Chaque fil qui franchissait le bord de la sélection devient un port, si bien que le flux fait ce qu'il faisait. La seule entrée est l'entrée unique du sous-flux, et chaque sortie qui allait ailleurs est une sortie du sous-flux. Si la sélection est reliée à deux nœuds différents, Flow le dit et ne change rien, car alimenter les deux depuis les deux serait un autre flux. Sélectionnez un groupe et il vient avec tout ce qu'il contient. Un nœud de configuration qui appartient au flux et que seule la sélection utilise entre dans le sous-flux avec elle. Ce vers quoi il pointe aussi. Celui qu'utilise aussi quelque chose resté derrière devient global. Les deux bouts continuent de partager la même connexion, si bien que le boîtier ne voit jamais une seconde connexion au broker. Les variables d'environnement que lisent les nœuds déplacés (typées comme env, sous la forme `${NAME}` ou `$(NAME)` dans une chaîne, ou `env.get`) et que le flux déclare deviennent des propriétés du sous-flux. Elles sont transmises au flux, si bien que la valeur vient toujours d'où elle venait, et l'instance peut la remplacer. Ctrl+Z annule le tout.

**Flux.** Double-cliquez sur un onglet, ou appuyez sur *Propriétés du flux*, pour le renommer ou le supprimer. La suppression demande d'abord, puis emporte chaque nœud du flux. Elle coupe aussi les fils et les liens que d'autres flux avaient vers lui, pour que le fichier ne pointe pas dans le vide. Elle retire aussi les nœuds supprimés de toute portée Catch, Status ou Complete qui les nommait. Un Catch ou un Status dont toute la liste a été supprimée garde son dernier id, car une liste vide veut dire tout le flux. Un nœud ne passe jamais de la surveillance d'une chose à la surveillance de tout dans votre dos. Ctrl+Z le rétablit tant que vous n'avez pas déployé. Le dernier flux ne peut pas être supprimé, car un environnement sans flux n'a nulle part où mettre un nœud.

**Les nœuds de configuration** sont dans la palette sous *configuration*. Ils ne sont sur aucun canevas : double-cliquez sur le type, remplissez la boîte de dialogue, et il s'ajoute à la liste sous *configuration in use*, où un double-clic le modifie et la croix le supprime. Un nœud encore utilisé par un autre ne se supprime pas, et dit combien l'utilisent. C'est là que vous envoie « Add one from the palette first » dans la boîte de dialogue d'un nœud.

**Supprimer une liaison.** Alt-clic. Un simple clic ne fait rien, si bien qu'effleurer une liaison en sélectionnant ne peut pas casser un flux. Ctrl+Z la remet.

**Liaisons durables.** Double-cliquez sur une liaison. Cochez *Durable* et elle est dessinée plus épaisse et en bleu, et le nœud dont elle part reçoit `ew_durable` dans le fichier. La marque est sur la paire de nœuds, elle vaut donc pour toutes les liaisons entre eux. C'est du câblage vers le runtime : marquer une liaison ne redémarre jamais le nœud.

**Groupes.** Ctrl+G enveloppe la sélection et Ctrl+Shift+G la défait, tandis qu'un double-clic sur la barre de titre la nomme et la colore. Faites glisser un groupe et tout ce qu'il contient suit. Faites glisser un nœud dans un groupe et il le rejoint, faites-le glisser dehors et il le quitte, et les groupes s'imbriquent. Supprimer un groupe supprime son contenu, et Ctrl+Z remet tout en place.

**La recherche** (Ctrl+F, ou le bouton) parcourt tous les flux et sous-flux à la fois. Elle couvre les noms, les types, les ids et chaque réglage, y compris une ligne au milieu du corps d'une fonction. Un résultat vous amène au bon onglet avec le nœud sélectionné et au milieu de la vue. Les nœuds de configuration apparaissent aussi, et leur résultat ouvre leur boîte de dialogue, puisqu'ils n'ont pas de place sur un canevas.

**Filtrage du debug.** Réduisez la barre latérale à un flux, aux nœuds sélectionnés, à un mot ou aux seules erreurs. Le filtre s'applique à ce qui est déjà dans le journal comme à ce qui arrive ensuite, si bien que réduire conserve la ligne que vous regardiez.

Chaque pull request fait tout cela au clic dans un vrai navigateur, contre le vrai binaire avec l'éditeur intégré. Cela comprend chaque boîte de dialogue de nœud que propose l'environnement. La liste vient de `GET /nodes`, si bien qu'un nœud ajouté le mois prochain est dans le test le mois prochain sans que personne ait à penser à l'ajouter. Écrire ces tests a révélé deux choses qui n'avaient jamais fonctionné dans Chromium : le double-clic sur un nœud pour ouvrir sa boîte de dialogue et le glissement d'un fil sur un nœud. Le canevas garde le pointeur pendant tout le glissement. La cible de l'événement était donc toujours le canevas, et un fil relâché au-dessus d'un nœud ne trouvait jamais le nœud. Deux bogues parmi les plus gênants qui soient dans un éditeur visuel. Tous deux corrigés.

## Les flux comme du code

Le dépôt est l'endroit où les flux sont revus, il devrait donc pouvoir les déployer. Gardez le fichier de flux dans git et configurez le pilote de diff ci-dessus pour que la pull request se lise comme une revue. Laissez ensuite la fusion le déployer :

```bash
hotloop-flow export -o flows.json          # the live file, byte for byte, to commit
hotloop-flow deploy -file flows.json -note "PR #12: line 3 pressure check"
```

`deploy` affiche le diff par rapport à ce qui tourne, le même texte que partout ailleurs. Il déploie ensuite contre la révision à partir de laquelle ce diff a été fait. Si quelqu'un déploie entre-temps, c'est un 409 et une pipeline rouge, pas un écrasement silencieux. `-expect-rev` le fixe à la révision pour laquelle un plan relu a été établi. `-dry-run` affiche le diff et ne déploie rien. Un fichier sans rien à changer ne déploie rien et n'ajoute rien à l'historique. Une fusion qui n'a pas touché aux flux laisse le journal propre. Un nœud qui échoue à démarrer se déploie et fait quand même échouer le job, car le reste du flux tourne et quelqu'un doit regarder. `export -deployment 41` ressort n'importe quel déploiement de l'historique.

**Un pipeline ne détient jamais de mot de passe d'administrateur.** Il reçoit un jeton d'API :

```bash
hotloop-flow token -name ci
```

affiche un jeton, une seule fois, pour le coffre de secrets de votre pipeline CI/CD, et le hachage à donner à l'environnement : `HOTLOOP_FLOW_DEPLOY_TOKEN_HASH` pour un jeton de déploiement, ou `auth.tokens` dans le fichier de configuration pour tout autre. L'environnement ne détient jamais que le hachage, comme pour un mot de passe. Un jeton de déploiement peut lire les flux et déployer, ce qui comprend le retour arrière. Il n'a ni paramètres, ni inject, ni éditeur. Les deux commandes lisent le jeton dans `HOTLOOP_FLOW_TOKEN` (ou `-token-file`) et l'instance dans `HOTLOOP_FLOW_URL` (ou `-url`). Un jeton sur la ligne de commande finirait dans la liste des processus et dans tout journal de pipeline CI/CD qui répète la commande. Il n'y va jamais. L'historique montre le jeton comme auteur du déploiement, `token:ci`, avec la note passée par la pipeline.

Les identifiants ne voyagent jamais ainsi. Ils ne sont pas dans le fichier de flux, si bien qu'un déploiement depuis git laisse chaque mot de passe de broker exactement là où il était.

## Un miroir git, si vous en voulez un

Le journal des déploiements vit sur le boîtier. Un dépôt est l'endroit où tout le monde regarde déjà. Il a une vue web, le blame, des sauvegardes et des gens qui savent le lire. Pointez Flow vers l'un d'eux et chaque déploiement devient un commit du fichier de flux. Le commit arrive sur une branche où seul Flow écrit. Il est **signé par celui qui l'a déployé**, à l'heure où il l'a déployé, avec sa note pour message :

```yaml
history:
  git:
    url: https://git.plant.example/line3/flows.git
    branch: main              # one nobody else pushes to
    path: flows.json
    emailDomain: plant.example  # service deploys, the commit is from service@plant.example
```

Le mot de passe est un jeton d'accès du serveur git. Il va dans `HOTLOOP_FLOW_GIT_PASSWORD` depuis un Secret et jamais dans le fichier (`HOTLOOP_FLOW_GIT_URL` et `HOTLOOP_FLOW_GIT_USERNAME` fonctionnent aussi). Une URL contenant un mot de passe est refusée au démarrage, si bien que l'URL peut toujours être journalisée. Flow n'accepte que `http://` et `https://`. L'image n'a pas de binaire git pour `file://` ni de clés pour `ssh://`, et refuser de démarrer vaut mieux qu'un miroir qui échoue à chaque push. Les retours arrière et les lignes de base au démarrage disent ce qu'ils sont dans le commit. Chaque commit porte un trailer `Flow-Deployment: N`, grâce auquel un processus redémarré, ou dont le clone a été effacé, reprend exactement là où le dépôt dit qu'il en était, sans doublon.

**Il ne retient jamais un déploiement.** Le push se fait dans sa propre goroutine. Un serveur git en panne, lent ou qui refuse le push ne coûte rien à un déploiement. Les commits attendent dans un clone local sous `data/git-mirror`. Ils partent au prochain push qui passe, réessayé chaque minute. `GET /deployments` indique jusqu'où le miroir est allé et la dernière erreur, et `hotloop_flow_git_mirror_behind_deployments` est le chiffre sur lequel alerter. Testé contre le propre serveur smart-HTTP de git derrière une authentification basique. Trois déploiements font trois commits de trois auteurs. Un push que le serveur refuse attend et rattrape son retard quand il cesse de refuser. Un déploiement avec un serveur git qui met dix secondes à dire non rend la main en quelques millisecondes.

C'est du Go pur (go-git), le binaire reste donc statique. Cela coûte environ 3.8 MB de binaire, ce qui est mesuré et non supposé. Le binaire faisait 48,083,106 octets avant les catalogues.
